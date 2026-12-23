#!/usr/bin/env python3
"""Actualiza precios_gasolineras.json.

Orden de fuentes:
1. API oficial del Ministerio (host nuevo y host antiguo).
2. Fichero XLS oficial horario del Geoportal de Gasolineras
   (geoportalgasolineras.es, Ministerio), fusionado con el JSON
   existente por coordenadas para conservar IDEESS y el formato
   de municipio/dirección/r\u00f3tulo que ya usa la web.
Solo se usan fuentes del Ministerio; no hay respaldo de terceros.

Frescura obligatoria: solo se acepta una fuente cuya fecha de datos
sea HOY (Europe/Madrid). Una fuente con datos de ayer o anteriores
se descarta y se prueba la siguiente; si ninguna trae datos de hoy,
el script falla (exit != 0) sin tocar el JSON, para que el workflow
se marque en rojo en vez de publicar precios viejos como \u00e9xito.
Pas\u00f3 el 20-21/12/2026: la API no respond\u00eda y un respaldo de terceros qued\u00f3
congelado el 19/12 y el workflow sali\u00f3 verde con datos de dos d\u00edas.
"""
import datetime
import json
import os
import re
import sys
import tempfile
import time
import socket
import shutil
import subprocess
import ssl
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import requests
URLS_OFICIALES = [
    "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/EstacionesTerrestres/",
    "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/",
]
URLS_XLS_GEOPORTAL = [
    # Ruta nueva publicada en el catálogo oficial de datos abiertos del MITECO.
    "https://geoportalgasolineras.es/geoportal/resources/files/preciosEESS_es.xls",
    # Compatibilidad con la ruta histórica.
    "https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls",
]
FICHERO_JSON = "precios_gasolineras.json"
HEADERS = {"User-Agent": "gasolina.eus (actualizacion de precios)"}
ZONA = ZoneInfo("Europe/Madrid")

# Cabecera del XLS del Geoportal -> campo del JSON de la web
CAMPOS_XLS = {
    "Precio gasolina 95 E5": "Precio Gasolina 95 E5",
    "Precio gasolina 98 E5": "Precio Gasolina 98 E5",
    "Precio gas\u00f3leo A": "Precio Gasoleo A",
    "Precio gas\u00f3leo Premium": "Precio Gasoleo Premium",
}


def hoy_madrid():
    return datetime.datetime.now(ZONA).date()


def exigir_hoy(fecha_iso, fuente):
    """Rechaza datos que no sean de hoy: nada de publicar precios viejos."""
    try:
        dia = datetime.datetime.fromisoformat(fecha_iso).date()
    except (ValueError, TypeError):
        raise ValueError(f"{fuente}: fecha de datos no v\u00e1lida ({fecha_iso!r})")
    if dia != hoy_madrid():
        raise ValueError(
            f"{fuente}: datos del {dia.isoformat()}, no de hoy "
            f"({hoy_madrid().isoformat()}); se descartan"
        )


def sesion():
    # Mantener la validación TLS predeterminada de Requests/certifi.
    return requests.Session()



def diagnosticar_red(url):
    destino = urlparse(url)
    host, puerto = destino.hostname, destino.port or 443
    print(f"Diagnóstico de red {host}:{puerto}")
    try:
        inicio = time.monotonic()
        direcciones = socket.getaddrinfo(host, puerto, type=socket.SOCK_STREAM)
        ips = sorted({x[4][0] for x in direcciones})
        print(f"  DNS OK en {time.monotonic() - inicio:.2f}s; IP: {', '.join(ips)}")
    except Exception as e:
        print(f"  DNS ERROR ({type(e).__name__}): {e}")
        return
    try:
        inicio = time.monotonic()
        conexion = socket.create_connection((host, puerto), timeout=8)
        print(f"  TCP OK en {time.monotonic() - inicio:.2f}s; IP remota: {conexion.getpeername()[0]}")
        try:
            inicio = time.monotonic()
            with ssl.create_default_context().wrap_socket(conexion, server_hostname=host) as tls:
                print(f"  TLS OK en {time.monotonic() - inicio:.2f}s; versión: {tls.version()}")
        except Exception as e:
            print(f"  TLS ERROR ({type(e).__name__}): {e}")
            conexion.close()
    except Exception as e:
        print(f"  TCP ERROR ({type(e).__name__}): {e}")

def descargar_con_curl(url):
    """Cliente alternativo: curl usa una pila TLS distinta a Requests."""
    if not shutil.which("curl"):
        raise RuntimeError("curl no está instalado")
    orden = ["curl", "-sS", "--fail", "--location", "--max-time", "60",
             "-H", "Accept: application/json", "-H", f"User-Agent: {HEADERS['User-Agent']}", url]
    salida = subprocess.run(orden, capture_output=True, check=True, timeout=65)
    return json.loads(salida.stdout)


def descargar_por_proxy():
    """Consulta la API oficial a través del Worker autenticado de Cloudflare."""
    proxy = os.environ.get("GASOLINERAS_PROXY_URL", "").strip()
    token = os.environ.get("GASOLINERAS_PROXY_TOKEN", "").strip()
    if not proxy or not token:
        raise RuntimeError("Proxy Cloudflare no configurado; se omite")
    print("Consultando API oficial mediante proxy Cloudflare...")
    r = requests.get(proxy, headers={
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        **HEADERS,
    }, timeout=(12, 45))
    print(f"Proxy HTTP {r.status_code}; {len(r.content)} bytes")
    r.raise_for_status()
    payload = r.json()
    datos = payload["ListaEESSPrecio"]
    if len(datos) < 5000:
        raise ValueError(f"Proxy devolvió solo {len(datos)} estaciones")
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})\s+(\d{1,2}):(\d{2})",
                  str(payload.get("Fecha", "")))
    if not m:
        raise ValueError("Proxy: falta una fecha de datos válida")
    d, mes, a, h, mi = (int(x) for x in m.groups())
    fecha = datetime.datetime(a, mes, d, h, mi).isoformat()
    exigir_hoy(fecha, "API oficial vía Cloudflare")
    print(f"Proxy correcto: {len(datos)} estaciones; datos de {fecha}")
    return datos, fecha


def descargar_oficial():
    ultimo_error = None
    for url in URLS_OFICIALES:
        # Alternar clientes: una conexión TLS rechazada por Requests puede
        # funcionar con curl, que presenta una huella TLS diferente.
        metodos = [("requests", lambda: sesion().get(
            url, timeout=(12, 30), headers=HEADERS).json())]
        if shutil.which("curl"):
            metodos.append(("curl", lambda: descargar_con_curl(url)))
        for nombre, obtener in metodos:
            try:
                print(f"Descargando API oficial con {nombre} ({url.split('/')[2]})...")
                inicio = time.monotonic()
                payload = obtener()
                datos = payload["ListaEESSPrecio"]
                print(f"Cliente {nombre}: respuesta JSON en {time.monotonic() - inicio:.2f}s; registros={len(datos)}")
                if len(datos) < 5000:
                    raise ValueError(f"Solo {len(datos)} registros, sospechoso")
                m = re.search(r"(\d{2})/(\d{2})/(\d{4})\s+(\d{1,2}):(\d{2})",
                              str(payload.get("Fecha", "")))
                if not m:
                    raise ValueError("API oficial: falta una fecha de datos válida en el payload")
                d, mes, a, h, mi = (int(x) for x in m.groups())
                fecha = datetime.datetime(a, mes, d, h, mi).isoformat()
                exigir_hoy(fecha, "API oficial")
                print(f"Descarga oficial correcta con {nombre}. Registros: {len(datos)} (datos de {fecha})")
                return datos, fecha
            except Exception as e:
                ultimo_error = e
                print(f"Error API con {nombre} ({type(e).__name__}): {e}")
                diagnosticar_red(url)
    raise ultimo_error


def _num(valor):
    try:
        return float(str(valor).replace(",", "."))
    except (ValueError, TypeError):
        return None


def _clave_coords(lat, lon):
    la, lo = _num(lat), _num(lon)
    if la is None or lo is None:
        return None
    return (round(la, 5), round(lo, 5))


def _anteriores_por_coords():
    """JSON actual indexado por coordenadas (5 decimales) para heredar
    IDEESS y el formato de municipio/direcci\u00f3n/r\u00f3tulo de la web."""
    indice = {}
    if os.path.exists(FICHERO_JSON):
        with open(FICHERO_JSON, encoding="utf-8") as f:
            for g in json.load(f).get("datos", []):
                clave = _clave_coords(g.get("Latitud"), g.get("Longitud (WGS84)"))
                if clave:
                    indice.setdefault(clave, []).append(g)
    return indice


def descargar_xls_geoportal():
    print("Probando XLS oficial horario del Geoportal de Gasolineras...")
    try:
        import xlrd
    except ImportError:
        # El workflow instala xlrd; esto cubre ejecuciones manuales.
        import subprocess
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "--quiet", "xlrd"])
        import xlrd

    import time
    hoja = None
    ultima_url = None
    ultimo_error = None

    # Probar primero la ruta nueva publicada por MITECO y después la histórica.
    # En cada ruta se reintenta porque el XLS puede estar regenerándose.
    for url in URLS_XLS_GEOPORTAL:
        ultima_url = url
        print(f"Descargando XLS desde {url}...")
        for intento in range(1, 4):
            try:
                r = requests.get(url, timeout=(12, 45), headers=HEADERS)
                print(f"Respuesta XLS HTTP {r.status_code}; {len(r.content)} bytes; tipo={r.headers.get('Content-Type')!r}; longitud={r.headers.get('Content-Length')!r}; last-modified={r.headers.get('Last-Modified')!r}; etag={r.headers.get('ETag')!r}; age={r.headers.get('Age')!r}; URL final={r.url}")
                print(f"Primeros 48 bytes hex: {r.content[:48].hex()}")
                r.raise_for_status()
                libro = xlrd.open_workbook(file_contents=r.content)
                resumen = ", ".join(
                    f"{s.name} ({s.nrows}x{s.ncols})" for s in libro.sheets()
                )
                print(f"XLS descargado: {len(r.content)} bytes; hojas: {resumen}")
                candidata = libro.sheet_by_index(0)
                if candidata.nrows > 5000:
                    hoja = candidata
                    break
                ultimo_error = ValueError(
                    f"XLS incompleto: {candidata.nrows} filas en {url}"
                )
                print(f"{ultimo_error}; intento {intento}/3")
            except Exception as e:
                ultimo_error = e
                print(f"Error descargando XLS ({url}): {e}")
            if intento < 3:
                time.sleep(30)
        if hoja is not None:
            break

    if hoja is None:
        raise ValueError(
            f"Ninguna ruta XLS oficial devolvió un catálogo completo. "
            f"Último error: {ultimo_error}"
        )

    # Fila 0: "Fecha:" | "21/12/2026 09:00"; fila 3: cabeceras.
    fecha = None
    for fila in range(min(3, hoja.nrows)):
        for col in range(min(3, hoja.ncols)):
            m = re.search(r"(\d{2})/(\d{2})/(\d{4})\s+(\d{1,2}):(\d{2})",
                          str(hoja.cell_value(fila, col)))
            if m:
                d, mes, a, h, mi = (int(x) for x in m.groups())
                fecha = datetime.datetime(a, mes, d, h, mi).isoformat()
    if not fecha:
        raise ValueError("XLS Geoportal: no se encontró la fecha del fichero")
    exigir_hoy(fecha, "XLS Geoportal")

    cabeceras = [str(hoja.cell_value(3, c)).strip() for c in range(hoja.ncols)]
    col = {nombre: i for i, nombre in enumerate(cabeceras)}

    def celda(fila, nombre):
        i = col.get(nombre)
        return str(hoja.cell_value(fila, i)).strip() if i is not None else ""

    anteriores = _anteriores_por_coords()
    datos = []
    casadas = 0
    for fila in range(4, hoja.nrows):
        lat, lon = celda(fila, "Latitud"), celda(fila, "Longitud")
        if not lat or not lon:
            continue
        candidatas = anteriores.get(_clave_coords(lat, lon), [])
        anterior = None
        if candidatas:
            la, lo = _num(lat), _num(lon)
            anterior = min(
                candidatas,
                key=lambda g: abs(_num(g.get("Latitud")) - la)
                + abs(_num(g.get("Longitud (WGS84)")) - lo),
            )
            casadas += 1
        g = dict(anterior or {})
        if not anterior:
            g.update({
                "IDEESS": f"xls-{lat}-{lon}",
                "Rótulo": celda(fila, "Rótulo").title(),
                "Dirección": celda(fila, "Dirección").title(),
                "Municipio": celda(fila, "Municipio").title(),
                "Provincia": celda(fila, "Provincia"),
            })
        g.update({
            "Latitud": lat,
            "Longitud (WGS84)": lon,
            "Horario": celda(fila, "Horario") or g.get("Horario", ""),
        })
        for campo_xls, campo_json in CAMPOS_XLS.items():
            g[campo_json] = celda(fila, campo_xls)
        datos.append(g)

    if len(datos) < 5000:
        raise ValueError(f"XLS Geoportal con solo {len(datos)} registros, sospechoso")
    print(f"XLS Geoportal correcto. Registros: {len(datos)} "
          f"({casadas} casadas con el JSON anterior, datos de {fecha})")
    return datos, fecha

FUENTES = [
    ("Ministerio vía Cloudflare", descargar_por_proxy),
    ("Ministerio", descargar_oficial),
    ("Ministerio (Geoportal XLS)", descargar_xls_geoportal),
]


def exigir_volumen(datos, fichero=FICHERO_JSON, minimo_relativo=0.90):
    """Evita sustituir el catálogo por una descarga oficial manifiestamente parcial.

    Una caída superior al 10 % respecto al último JSON válido requiere revisión:
    las altas/bajas normales de estaciones no explican una pérdida tan brusca.
    """
    if not os.path.exists(fichero):
        return
    try:
        with open(fichero, encoding="utf-8") as f:
            anteriores = json.load(f).get("datos", [])
    except (OSError, ValueError, TypeError) as e:
        raise ValueError(f"No se puede comprobar el volumen contra el JSON anterior: {e}")
    total_anterior = len(anteriores)
    total_nuevo = len(datos)
    if total_anterior >= 5000 and total_nuevo < total_anterior * minimo_relativo:
        porcentaje = total_nuevo / total_anterior * 100
        raise ValueError(
            f"Descarga sospechosa: {total_nuevo} estaciones frente a "
            f"{total_anterior} anteriores ({porcentaje:.1f} %). "
            f"Se exige al menos el {minimo_relativo:.0%}; se conserva el JSON anterior."
        )


def comparar_catalogo_incremental(datos_nuevos, fichero=FICHERO_JSON):
    """Compara el catálogo completo recibido con el último válido por IDEESS.

    La fuente sigue siendo un snapshot completo: se usa para detectar altas,
    cambios y bajas. Solo se consideran modificados los registros cuyo
    contenido realmente ha cambiado; no se inventan altas ni se mezclan
    estaciones por coordenadas.
    """
    if not os.path.exists(fichero):
        return datos_nuevos, {
            "nuevas": len(datos_nuevos), "modificadas": 0,
            "sin_cambios": 0, "bajas": 0,
        }

    with open(fichero, encoding="utf-8") as f:
        anteriores = json.load(f).get("datos", [])

    def indexar(registros, origen, tolerar_duplicados=False):
        indice = {}
        duplicados = 0
        for registro in registros:
            ideess = str(registro.get("IDEESS", "")).strip()
            if not ideess:
                raise ValueError(f"{origen}: estación sin IDEESS; se cancela la comparación")
            if ideess in indice:
                if not tolerar_duplicados:
                    raise ValueError(f"{origen}: IDEESS duplicado {ideess}; se cancela la comparación")
                duplicados += 1
                # El catálogo anterior ya contiene duplicados históricos. Para
                # comparar, conservamos la fila más completa de cada IDEESS.
                # El catálogo nuevo íntegro y validado será el que se publique.
                anterior = indice[ideess]
                calidad_nueva = sum(v not in (None, "") for v in registro.values())
                calidad_anterior = sum(v not in (None, "") for v in anterior.values())
                if calidad_nueva > calidad_anterior:
                    indice[ideess] = registro
            else:
                indice[ideess] = registro
        if duplicados:
            print(f"{origen}: {duplicados} filas duplicadas históricas agrupadas por IDEESS.")
        return indice

    # Solo se toleran duplicados en el catálogo viejo: es precisamente el
    # defecto que impedía aprovisionar. El snapshot nuevo debe ser único.
    previos = indexar(anteriores, "Catálogo anterior", tolerar_duplicados=True)
    actuales = indexar(datos_nuevos, "Catálogo nuevo")

    nuevas = sum(i not in previos for i in actuales)
    modificadas = sum(
        i in previos and actuales[i] != previos[i] for i in actuales
    )
    sin_cambios = sum(
        i in previos and actuales[i] == previos[i] for i in actuales
    )
    bajas = sum(i not in actuales for i in previos)

    print(
        "Comparación incremental por IDEESS: "
        f"{nuevas} nuevas, {modificadas} modificadas, "
        f"{sin_cambios} sin cambios, {bajas} ausentes."
    )
    return datos_nuevos, {
        "nuevas": nuevas, "modificadas": modificadas,
        "sin_cambios": sin_cambios, "bajas": bajas,
    }


def main():
    errores = []
    for fuente, descargar in FUENTES:
        try:
            datos, fecha = descargar()
            break
        except Exception as e:
            print(f"{fuente} no disponible: {e}")
            errores.append(f"{fuente}: {e}")
    else:
        # Ninguna fuente trae datos de hoy: fallar en rojo sin tocar
        # el JSON, nunca publicar precios viejos como \u00e9xito.
        raise SystemExit(
            "Sin datos de hoy en ninguna fuente. " + " | ".join(errores))

    exigir_volumen(datos)

    # Solo los campos que usa la web: el JSON pasa de ~13 MB a ~2 MB
    campos = [
        "IDEESS", "R\u00f3tulo", "Direcci\u00f3n", "Municipio", "Provincia", "Horario",
        "Latitud", "Longitud (WGS84)", "Precio Gasoleo A", "Precio Gasolina 95 E5",
        "Precio Gasolina 98 E5", "Precio Gasoleo Premium",
    ]
    datos = [{c: g.get(c, "") for c in campos} for g in datos]
    datos, cambios = comparar_catalogo_incremental(datos)

    payload = {"fecha_descarga": fecha, "fuente": fuente, "datos": datos}
    # Escritura atómica: el JSON anterior permanece íntegro ante interrupciones.
    temporal = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=".",
                                         prefix=".precios-", suffix=".tmp",
                                         delete=False) as f:
            temporal = f.name
            json.dump(payload, f, ensure_ascii=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temporal, FICHERO_JSON)
    finally:
        if temporal and os.path.exists(temporal):
            os.unlink(temporal)
    print(f"{FICHERO_JSON} actualizado correctamente desde {fuente}.")


if __name__ == "__main__":
    main()
