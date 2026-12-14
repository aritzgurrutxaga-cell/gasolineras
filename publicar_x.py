#!/usr/bin/env python3
"""Publica en X la gasolinera con el diésel más barato de cada territorio vasco.

Claves por variables de entorno (secretos de GitHub Actions):
X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET
"""
import base64
import hashlib
import hmac
import json
import os
import time
import urllib.parse
import urllib.request
import uuid

TERRITORIOS = [("BIZKAIA", "🔵 Bizkaia"), ("GIPUZKOA", "🟢 Gipuzkoa"), ("ARABA/ÁLAVA", "⚪ Araba")]


def precio(valor):
    try:
        return float(str(valor).replace(",", "."))
    except (ValueError, AttributeError):
        return None


def texto_publicacion(datos):
    lineas = ["⛽ Diésel más barato hoy en Euskadi"]
    for prov, etiqueta in TERRITORIOS:
        candidatas = [g for g in datos if g.get("Provincia") == prov and precio(g.get("Precio Gasoleo A"))]
        if not candidatas:
            continue
        mejor = min(candidatas, key=lambda g: precio(g["Precio Gasoleo A"]))
        lineas.append(f"{etiqueta}: {mejor['Rótulo']} ({mejor['Municipio']}) {mejor['Precio Gasoleo A']} €")
    lineas.append("Compara cerca de ti 👉 https://www.gasolina.eus")
    return "\n".join(lineas)


def cabecera_oauth(metodo, url, claves):
    params = {
        "oauth_consumer_key": claves[0],
        "oauth_nonce": uuid.uuid4().hex,
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_token": claves[2],
        "oauth_version": "1.0",
    }
    base = "&".join([
        metodo,
        urllib.parse.quote(url, safe=""),
        urllib.parse.quote("&".join(f"{k}={urllib.parse.quote(v, safe='')}" for k, v in sorted(params.items())), safe=""),
    ])
    clave_firma = f"{urllib.parse.quote(claves[1], safe='')}&{urllib.parse.quote(claves[3], safe='')}"
    firma = base64.b64encode(hmac.new(clave_firma.encode(), base.encode(), hashlib.sha1).digest()).decode()
    params["oauth_signature"] = firma
    return "OAuth " + ", ".join(f'{k}="{urllib.parse.quote(v, safe="")}"' for k, v in sorted(params.items()))


def main():
    claves = [os.environ[n] for n in ("X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_SECRET")]
    with open("precios_gasolineras.json", encoding="utf-8") as f:
        datos = json.load(f).get("datos", [])
    texto = texto_publicacion(datos)
    print(texto)
    url = "https://api.x.com/2/tweets"
    peticion = urllib.request.Request(
        url,
        data=json.dumps({"text": texto}).encode(),
        headers={"Authorization": cabecera_oauth("POST", url, claves), "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        print(respuesta.status, respuesta.read().decode())


if __name__ == "__main__":
    main()
