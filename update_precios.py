#!/usr/bin/env python3
"""Actualiza precios_gasolineras.json.

Orden de fuentes:
1. API oficial del Ministerio (host nuevo y host antiguo).
2. Respaldo abierto de Gasolina hoy (preciosgasolina.es, CC BY 4.0,
   con datos del Ministerio), fusionado con el JSON existente para
   conservar horario, código postal y demás campos que el CSV no trae.

Si ninguna fuente responde, el script falla (exit != 0) para que el
workflow se marque en rojo en vez de dejar precios viejos en silencio.
"""
import csv
import datetime
import io
import json
import os
import re
import time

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
URL_RESPALDO = "https://preciosgasolina.es/datos/gasolineras-hoy.csv"
FICHERO_JSON = "precios_gasolineras.json"
HEADERS = {"User-Agent": "gasolina.eus (actualizacion de precios)"}

# Nombre de provincia en el CSV de respaldo -> nombre que usa el Ministerio
PROVINCIAS = {
    "Álava": "ARABA/ÁLAVA",
    "La Rioja": "RIOJA (LA)",
    "A Coruña": "CORUÑA (A)",
    "Balears (Illes)": "BALEARS (ILLES)",
    "Illes Balears": "BALEARS (ILLES)",
}

CAMPOS_PRECIO = {
    "gasolina_95_eur_l": "Precio Gasolina 95 E5",
    "gasolina_98_eur_l": "Precio Gasolina 98 E5",
    "gasoleo_a_eur_l": "Precio Gasoleo A",
    "gasoleo_premium_eur_l": "Precio Gasoleo Premium",
    "glp_eur_l": "Precio Gases licuados del petróleo",
    "gnc_eur_kg": "Precio Gas Natural Comprimido",
    "gnl_eur_kg": "Precio Gas Natural Licuado",
    "adblue_eur_l": "Precio Adblue",
    "gasoleo_b_eur_l": "Precio Gasoleo B",
    "hvo_eur_l": "Precio Diésel Renovable",
    "gasolina_95_e10_eur_l": "Precio Gasolina 95 E10",
    "gasolina_98_e10_eur_l": "Precio Gasolina 98 E10",
}


def sesion():
    s = requests.Session()
    s.mount("https://", SSLAdapter())
    return s


def descargar_oficial():
    ultimo_error = None
    for url in URLS_OFICIALES:
        for intento in range(1, 3):
            try:
                print(f"Descargando de la API oficial ({url.split('/')[2]}), intento {intento}/2...")
                r = sesion().get(url, timeout=60, headers=HEADERS)
                r.raise_for_status()
                datos = r.json()["ListaEESSPrecio"]
                if len(datos) < 5000:
                    raise ValueError(f"Solo {len(datos)} registros, sospechoso")
                print(f"Descarga oficial correcta. Registros: {len(datos)}")
                return datos, datetime.datetime.now().isoformat()
            except Exception as e:
                ultimo_error = e
                print(f"Error: {e}")
                if intento < 2:
                    time.sleep(15)
    raise ultimo_error


def precio_csv(valor):
    valor = (valor or "").strip()
    return valor.replace(".", ",") if valor else ""


def descargar_respaldo():
    print("Probando respaldo abierto de Gasolina hoy (preciosgasolina.es)...")
    r = requests.get(URL_RESPALDO, timeout=60, headers=HEADERS)
    r.raise_for_status()
    texto = r.text

    fecha = datetime.datetime.now().isoformat()
    m = re.search(r"Actualizado:\s*(\S+)", texto)
    if m:
        try:
            fecha = datetime.datetime.fromisoformat(m.group(1)).replace(tzinfo=None).isoformat()
        except ValueError:
            pass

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
            "Rótulo": fila["rotulo"].strip(),
            "Dirección": fila["direccion"].strip(),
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


def main():
    try:
        datos, fecha = descargar_oficial()
        fuente = "Ministerio"
    except Exception as e:
        print(f"API oficial no disponible ({e}).")
        datos, fecha = descargar_respaldo()  # si esto también falla, que falle el workflow
        fuente = "Gasolina hoy (respaldo)"

    # Solo los campos que usa la web: el JSON pasa de ~13 MB a ~2 MB
    campos = [
        "IDEESS", "Rótulo", "Dirección", "Municipio", "Provincia", "Horario",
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
