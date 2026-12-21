#!/usr/bin/env python3
"""Actualiza precios_gasolineras.json.

Orden de fuentes:
1. API oficial del Ministerio (host nuevo y host antiguo).
2. Fichero XLS oficial horario del Geoportal de Gasolineras
   (geoportalgasolineras.es, Ministerio), fusionado con el JSON
   existente por coordenadas para conservar IDEESS y el formato
   de municipio/dirección/r\u00f3tulo que ya usa la web.
3. Respaldo abierto de Gasolina hoy (preciosgasolina.es, CC BY 4.0,
   con datos del Ministerio), fusionado con el JSON existente para
   conservar horario, c\u00f3digo postal y dem\u00e1s campos que el CSV no trae.

Frescura obligatoria: solo se acepta una fuente cuya fecha de datos
sea HOY (Europe/Madrid). Una fuente con datos de ayer o anteriores
se descarta y se prueba la siguiente; si ninguna trae datos de hoy,
el script falla (exit != 0) sin tocar el JSON, para que el workflow
se marque en rojo en vez de publicar precios viejos como \u00e9xito.
Pas\u00f3 el 20-21/12/2026: la API no respond\u00eda, el respaldo qued\u00f3
congelado el 19/12 y el workflow sali\u00f3 verde con datos de dos d\u00edas.
"""
import csv
import datetime
import io
import json
import os
import re
import sys
from zoneinfo import ZoneInfo

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.ssl_ import create_urllib3_context


class SSLAdapter(HTTPAdapter):
    def init_poolmanager(self, *args, **kwargs):
        context = create_urllib3_context()
        context.check_hostname = False
        context.set_ciphers("DEFAULT@SECLEVEL=1")
        kwargs["ssl_context"] = context
        return super(SSLAdapter, self).init_poolmanager(*args, **kwargs)


URLS_OFICIALES = [
    "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/EstacionesTerrestres/",
    "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/",
]
URL_XLS_GEOPORTAL = "https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls"
URL_RESPALDO = "https://preciosgasolina.es/datos/gasolineras-hoy.csv"
FICHERO_JSON = "precios_gasolineras.json"
HEADERS = {"User-Agent": "gasolina.eus (actualizacion de precios)"}
ZONA = ZoneInfo("Europe/Madrid")

# Nombre de provincia en el CSV de respaldo -> nombre que usa el Ministerio
PROVINCIAS = {
    "\u00c1lava": "ARABA/\u00c1LAVA",
    "La Rioja": "RIOJA (LA)",
    "A Coru\u00f1a": "CORU\u00d1A (A)",
    "Balears (Illes)": "BALEARS (ILLES)",
    "Illes Balears": "BALEARS (ILLES)",
}

CAMPOS_PRECIO = {
    "gasolina_95_eur_l": "Precio Gasolina 95 E5",
    "gasolina_98_eur_l": "Precio Gasolina 98 E5",
    "gasoleo_a_eur_l": "Precio Gasoleo A",
    "gasoleo_premium_eur_l": "Precio Gasoleo Premium",
    "glp_eur_l": "Precio Gases licuados del petr\u00f3leo",
    "gnc_eur_kg": "Precio Gas Natural Comprimido",
    "gnl_eur_kg": "Precio Gas Natural Licuado",
    "adblue_eur_l": "Precio Adblue",
    "gasoleo_b_eur_l": "Precio Gasoleo B",
    "hvo_eur_l": "Precio Di\u00e9sel Renovable",
    "gasolina_95_e10_eur_l": "Precio Gasolina 95 E10",
    "gasolina_98_e10_eur_l": "Precio Gasolina 98 E10",
}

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
    s = requests.Session()
    s.mount("https://", SSLAdapter())
    return s


def descargar_oficial():
    ultimo_error = None
    for url in URLS_OFICIALES:
        try:
            print(f"Descargando de la API oficial ({url.split('/')[2]})...")
            r = sesion().get(url, timeout=30, headers=HEADERS)
            r.raise_for_status()
            payload = r.json()
            datos = payload["ListaEESSPrecio"]
            if len(datos) < 5000:
                raise ValueError(f"Solo {len(datos)} registros, sospechoso")
            # La API trae su propia fecha ("21/12/2026 7:10"): es la que manda.
            fecha = datetime.datetime.now(ZONA).replace(tzinfo=None).isoformat()
            m = re.search(r"(\d{2})/(\d{2})/(\d{4})\s+(\d{1,2}):(\d{2})",
                          str(payload.get("Fecha", "")))
            if m:
                d, mes, a, h, mi = (int(x) for x in m.groups())
                fecha = datetime.datetime(a, mes, d, h, mi).isoformat()
            exigir_hoy(fecha, "API oficial")
            print(f"Descarga oficial correcta. Registros: {len(datos)} (datos de {fecha})")
            return datos, fecha
        except Exception as e:
            ultimo_error = e
            print(f"Error: {e}")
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

    # El fichero se regenera cada hora en punto y durante la
    # regeneraci\u00f3n puede venir solo con las cabeceras (visto el
    # 21/12/2026 a las 10:00: 7 KB, 0 estaciones). Reintentar.
    import time
    hoja = None
    for intento in range(1, 6):
        r = requests.get(URL_XLS_GEOPORTAL, timeout=90, headers=HEADERS)
        r.raise_for_status()
        hoja = xlrd.open_workbook(file_contents=r.content).sheet_by_index(0)
        if hoja.nrows > 5000:
            break
        print(f"XLS Geoportal incompleto ({hoja.nrows} filas), "
              f"intento {intento}/5...")
        if intento < 5:
            time.sleep(30)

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
        raise ValueError("XLS Geoportal: no se encontr\u00f3 la fecha del fichero")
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
        # Si hay varias en el mismo punto (sentidos opuestos), la m\u00e1s
        # cercana en coordenadas exactas.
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
                "R\u00f3tulo": celda(fila, "R\u00f3tulo").title(),
                "Direcci\u00f3n": celda(fila, "Direcci\u00f3n").title(),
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


def precio_csv(valor):
    valor = (valor or "").strip()
    return valor.replace(".", ",") if valor else ""


def descargar_respaldo():
    print("Probando respaldo abierto de Gasolina hoy (preciosgasolina.es)...")
    r = requests.get(URL_RESPALDO, timeout=60, headers=HEADERS)
    r.raise_for_status()
    texto = r.text

    fecha = None
    m = re.search(r"Actualizado:\s*(\S+)", texto)
    if m:
        try:
            fecha = datetime.datetime.fromisoformat(m.group(1)).replace(tzinfo=None).isoformat()
        except ValueError:
            pass
    if not fecha:
        raise ValueError("Respaldo: sin fecha de datos, no se acepta a ciegas")
    exigir_hoy(fecha, "Respaldo Gasolina hoy")

    # Campos que el CSV no trae (horario, C.P., etc.) se heredan del JSON actual
    anteriores = {}
    if os.path.exists(FICHERO_JSON):
        with open(FICHERO_JSON, encoding="utf-8") as f:
            for g in json.load(f).get("datos", []):
                anteriores[str(g.get("IDEESS"))] = g

    lineas = [l for l in texto.splitlines() if not l.startswith("#")]
    datos = []
    for fila in csv.DictReader(io.StringIO("\n".join(lineas))):
        ideess = fila["id_ministerio"].strip()
        g = dict(anteriores.get(ideess, {}))
        provincia = fila["provincia"].strip()
        g.update({
            "IDEESS": ideess,
            "R\u00f3tulo": fila["rotulo"].strip(),
            "Direcci\u00f3n": fila["direccion"].strip(),
            "Municipio": fila["municipio"].strip(),
            "Provincia": g.get("Provincia") or PROVINCIAS.get(provincia, provincia.upper()),
            "Latitud": fila["latitud"].strip().replace(".", ","),
            "Longitud (WGS84)": fila["longitud"].strip().replace(".", ","),
        })
        if not g.get("Horario"):
            g["Horario"] = "L-D: 24H" if fila["abierta_24h"].strip() == "si" else ""
        for campo_csv, campo_json in CAMPOS_PRECIO.items():
            g[campo_json] = precio_csv(fila.get(campo_csv))
        datos.append(g)

    if len(datos) < 5000:
        raise ValueError(f"Respaldo con solo {len(datos)} registros, sospechoso")
    print(f"Respaldo correcto. Registros: {len(datos)} (datos de {fecha})")
    return datos, fecha


FUENTES = [
    ("Ministerio", descargar_oficial),
    ("Ministerio (Geoportal XLS)", descargar_xls_geoportal),
    ("Gasolina hoy (respaldo)", descargar_respaldo),
]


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

    # Solo los campos que usa la web: el JSON pasa de ~13 MB a ~2 MB
    campos = [
        "IDEESS", "R\u00f3tulo", "Direcci\u00f3n", "Municipio", "Provincia", "Horario",
        "Latitud", "Longitud (WGS84)", "Precio Gasoleo A", "Precio Gasolina 95 E5",
        "Precio Gasolina 98 E5", "Precio Gasoleo Premium",
    ]
    datos = [{c: g.get(c, "") for c in campos} for g in datos]

    payload = {"fecha_descarga": fecha, "fuente": fuente, "datos": datos}
    with open(FICHERO_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)
    print(f"{FICHERO_JSON} actualizado correctamente desde {fuente}.")


if __name__ == "__main__":
    main()
