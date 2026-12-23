#!/usr/bin/env python3
"""Diagnóstico de solo lectura de los endpoints oficiales del Ministerio.

Ejecución aislada de comprobación; nunca escribe en el catálogo.

No modifica precios_gasolineras.json ni publica datos. Genera informe.json.
"""
import datetime as dt
import json
import os
import socket
import ssl
import time
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import requests

MADRID = ZoneInfo("Europe/Madrid")
API_URLS = [
    ("api_principal", "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"),
    ("api_antigua", "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"),
]
XLS_URLS = [
    ("xls_geoportal", "https://geoportalgasolineras.es/geoportal/resources/files/preciosEESS_es.xls"),
    ("xls_ruta_historica", "https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls"),
]
HEADERS = {"User-Agent": "gasolina.eus diagnostico tecnico/1.0", "Accept": "application/json,application/vnd.ms-excel,*/*"}
TIMEOUT = (12, 45)


def now_iso():
    return dt.datetime.now(MADRID).isoformat(timespec="seconds")


def parse_date(value):
    if not value:
        return None
    value = str(value).strip()
    for fmt in ("%d/%m/%Y %H:%M", "%d/%m/%Y %H:%M:%S"):
        try:
            return dt.datetime.strptime(value, fmt).replace(tzinfo=MADRID)
        except ValueError:
            pass
    try:
        parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.replace(tzinfo=MADRID) if parsed.tzinfo is None else parsed.astimezone(MADRID)
    except ValueError:
        return None


def network_probe(url):
    parsed = urlparse(url)
    host, port = parsed.hostname, parsed.port or 443
    result = {"host": host, "port": port}
    try:
        started = time.monotonic()
        infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        ips = sorted({item[4][0] for item in infos})
        result["dns"] = {"ok": True, "seconds": round(time.monotonic() - started, 3), "ips": ips}
    except Exception as exc:
        result["dns"] = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        return result
    try:
        started = time.monotonic()
        with socket.create_connection((host, port), timeout=10) as conn:
            peer = conn.getpeername()[0]
            result["tcp"] = {"ok": True, "seconds": round(time.monotonic() - started, 3), "peer_ip": peer}
            started = time.monotonic()
            with ssl.create_default_context().wrap_socket(conn, server_hostname=host) as tls:
                result["tls"] = {"ok": True, "seconds": round(time.monotonic() - started, 3), "version": tls.version()}
    except Exception as exc:
        result.setdefault("tcp", {"ok": False, "error": f"{type(exc).__name__}: {exc}"})
        if result.get("tcp", {}).get("ok"):
            result["tls"] = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
    return result


def baseline_stats():
    path = Path("precios_gasolineras.json")
    if not path.exists():
        return {"available": False}
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        rows = payload.get("datos", [])
        ids = [str(row.get("IDEESS", "")).strip() for row in rows if str(row.get("IDEESS", "")).strip()]
        return {
            "available": True,
            "fecha_descarga": payload.get("fecha_descarga"),
            "rows": len(rows),
            "unique_ideess": len(set(ids)),
            "duplicate_rows": len(ids) - len(set(ids)),
        }
    except Exception as exc:
        return {"available": False, "error": f"{type(exc).__name__}: {exc}"}


def inspect_api(name, url, baseline):
    result = {"name": name, "url": url, "network": network_probe(url)}
    try:
        started = time.monotonic()
        response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        elapsed = round(time.monotonic() - started, 3)
        result["http"] = {
            "status": response.status_code,
            "seconds": elapsed,
            "bytes": len(response.content),
            "content_type": response.headers.get("Content-Type"),
            "content_length": response.headers.get("Content-Length"),
            "last_modified": response.headers.get("Last-Modified"),
            "final_url": response.url,
        }
        response.raise_for_status()
        payload = response.json()
        rows = payload.get("ListaEESSPrecio") if isinstance(payload, dict) else None
        if not isinstance(rows, list):
            raise ValueError("JSON sin ListaEESSPrecio de tipo lista")
        status = payload.get("ResultadoConsulta")
        source_date_raw = payload.get("Fecha")
        source_date = parse_date(source_date_raw)
        ids = [str(row.get("IDEESS", "")).strip() for row in rows if str(row.get("IDEESS", "")).strip()]
        unique_ids = len(set(ids))
        duplicate_rows = len(ids) - unique_ids
        recent = bool(source_date and (dt.datetime.now(MADRID) - source_date).total_seconds() <= 36 * 3600 and source_date <= dt.datetime.now(MADRID) + dt.timedelta(hours=1))
        baseline_ok = not baseline.get("available") or not baseline.get("unique_ideess") or unique_ids >= baseline["unique_ideess"] * 0.90
        result["data"] = {
            "resultado_consulta": status,
            "fecha_ministerio_raw": source_date_raw,
            "fecha_ministerio_iso": source_date.isoformat() if source_date else None,
            "rows": len(rows),
            "rows_with_ideess": len(ids),
            "unique_ideess": unique_ids,
            "duplicate_rows": duplicate_rows,
            "baseline_unique_ideess": baseline.get("unique_ideess"),
            "volume_vs_baseline_ok": baseline_ok,
            "date_recent_within_36h": recent,
            "sample_keys": sorted(list(rows[0].keys())) if rows else [],
        }
        result["catalogue_validated"] = (
            str(status).strip().upper() == "OK"
            and unique_ids > 11000
            and recent
            and baseline_ok
        )
    except Exception as exc:
        result["error"] = f"{type(exc).__name__}: {exc}"
        result["catalogue_validated"] = False
    return result


def inspect_xls(name, url):
    result = {"name": name, "url": url, "network": network_probe(url)}
    try:
        import xlrd
        started = time.monotonic()
        response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        result["http"] = {
            "status": response.status_code,
            "seconds": round(time.monotonic() - started, 3),
            "bytes": len(response.content),
            "content_type": response.headers.get("Content-Type"),
            "content_length": response.headers.get("Content-Length"),
            "last_modified": response.headers.get("Last-Modified"),
            "etag": response.headers.get("ETag"),
            "age": response.headers.get("Age"),
            "final_url": response.url,
            "magic_hex": response.content[:8].hex(),
        }
        response.raise_for_status()
        book = xlrd.open_workbook(file_contents=response.content)
        sheets = [{"name": sh.name, "rows": sh.nrows, "columns": sh.ncols} for sh in book.sheets()]
        result["sheets"] = sheets
        sheet = book.sheet_by_index(0)
        headers = [str(sheet.cell_value(3, col)).strip() for col in range(sheet.ncols)] if sheet.nrows > 3 else []
        date_candidates = [str(sheet.cell_value(r, c)).strip() for r in range(min(3, sheet.nrows)) for c in range(min(3, sheet.ncols))]
        parsed_dates = [parse_date(v) for v in date_candidates]
        parsed_dates = [v for v in parsed_dates if v]
        source_date = max(parsed_dates) if parsed_dates else None
        rows_with_coords = 0
        for row in range(4, sheet.nrows):
            lat = str(sheet.cell_value(row, headers.index("Latitud"))).strip() if "Latitud" in headers else ""
            lon_header = "Longitud" if "Longitud" in headers else ("Longitud (WGS84)" if "Longitud (WGS84)" in headers else None)
            lon = str(sheet.cell_value(row, headers.index(lon_header))).strip() if lon_header else ""
            if lat and lon:
                rows_with_coords += 1
        result["data"] = {
            "fecha_ministerio_iso": source_date.isoformat() if source_date else None,
            "rows_including_headers": sheet.nrows,
            "data_rows_after_header": max(0, sheet.nrows - 4),
            "rows_with_coordinates": rows_with_coords,
            "headers": headers,
            "has_ideess_column": any("IDEESS" in h.upper() for h in headers),
            "note": "El XLS no se considera validado como catálogo con IDEESS si no contiene esa columna.",
        }
        result["catalogue_validated"] = False
    except Exception as exc:
        result["error"] = f"{type(exc).__name__}: {exc}"
        result["catalogue_validated"] = False
    return result


def inspect_proxy(baseline):
    url = os.environ.get("GASOLINERAS_PROXY_URL", "").strip()
    token = os.environ.get("GASOLINERAS_PROXY_TOKEN", "").strip()
    if not url or not token:
        return {"name": "proxy_cloudflare", "skipped": True, "reason": "Faltan secrets GASOLINERAS_PROXY_URL/GASOLINERAS_PROXY_TOKEN"}
    # Nunca se incluye URL ni token en el informe para evitar filtrar secretos.
    result = {"name": "proxy_cloudflare", "configured": True}
    try:
        started = time.monotonic()
        response = requests.get(url, headers={**HEADERS, "Authorization": f"Bearer {token}"}, timeout=TIMEOUT)
        result["http"] = {"status": response.status_code, "seconds": round(time.monotonic() - started, 3), "bytes": len(response.content), "content_type": response.headers.get("Content-Type")}
        response.raise_for_status()
        payload = response.json()
        rows = payload.get("ListaEESSPrecio") if isinstance(payload, dict) else None
        if not isinstance(rows, list):
            raise ValueError("Respuesta del proxy sin ListaEESSPrecio")
        status = payload.get("ResultadoConsulta")
        source_date_raw = payload.get("Fecha")
        source_date = parse_date(source_date_raw)
        ids = [str(row.get("IDEESS", "")).strip() for row in rows if str(row.get("IDEESS", "")).strip()]
        unique_ids = len(set(ids))
        recent = bool(source_date and (dt.datetime.now(MADRID) - source_date).total_seconds() <= 36 * 3600 and source_date <= dt.datetime.now(MADRID) + dt.timedelta(hours=1))
        baseline_ok = not baseline.get("available") or not baseline.get("unique_ideess") or unique_ids >= baseline["unique_ideess"] * 0.90
        result["data"] = {
            "resultado_consulta": status,
            "fecha_ministerio_raw": source_date_raw,
            "fecha_ministerio_iso": source_date.isoformat() if source_date else None,
            "rows": len(rows),
            "rows_with_ideess": len(ids),
            "unique_ideess": unique_ids,
            "duplicate_rows": len(ids) - unique_ids,
            "baseline_unique_ideess": baseline.get("unique_ideess"),
            "volume_vs_baseline_ok": baseline_ok,
            "date_recent_within_36h": recent,
            "sample_keys": sorted(list(rows[0].keys())) if rows else [],
        }
        result["catalogue_validated"] = str(status).strip().upper() == "OK" and unique_ids > 11000 and recent and baseline_ok
    except Exception as exc:
        result["error"] = f"{type(exc).__name__}: {exc}"
        result["catalogue_validated"] = False
    return result


def main():
    baseline = baseline_stats()
    report = {
        "generated_at": now_iso(),
        "environment": {
            "github_actions": os.environ.get("GITHUB_ACTIONS"),
            "runner_os": os.environ.get("RUNNER_OS"),
            "runner_arch": os.environ.get("RUNNER_ARCH"),
            "github_ref": os.environ.get("GITHUB_REF"),
            "github_run_id": os.environ.get("GITHUB_RUN_ID"),
        },
        "baseline": baseline,
        "tests": [],
        "catalogue_replacement_authorized": False,
        "safety": "Diagnóstico de solo lectura: no modifica ni publica precios_gasolineras.json.",
    }
    for name, url in API_URLS:
        report["tests"].append(inspect_api(name, url, baseline))
    report["tests"].append(inspect_proxy(baseline))
    for name, url in XLS_URLS:
        report["tests"].append(inspect_xls(name, url))
    Path("informe.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print("\nInforme guardado en informe.json. No se ha modificado el catálogo.")


if __name__ == "__main__":
    main()
