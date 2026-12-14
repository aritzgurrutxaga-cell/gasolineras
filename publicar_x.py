#!/usr/bin/env python3
"""Publica en X la gasolinera con el diésel más barato de cada territorio vasco.

OAuth 2.0 con token de actualización. Variables de entorno (secretos de GitHub):
X_CLIENT_ID, X_CLIENT_SECRET, X_REFRESH_TOKEN
Escribe el nuevo token de actualización en nuevo_refresh_token.txt para que el
workflow lo guarde como secreto (X rota el token en cada uso).
"""
import base64
import json
import os
import urllib.parse
import urllib.request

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


def renovar_token():
    credenciales = base64.b64encode(
        f"{os.environ['X_CLIENT_ID']}:{os.environ['X_CLIENT_SECRET']}".encode()
    ).decode()
    cuerpo = urllib.parse.urlencode({
        "grant_type": "refresh_token",
        "refresh_token": os.environ["X_REFRESH_TOKEN"],
    }).encode()
    peticion = urllib.request.Request(
        "https://api.x.com/2/oauth2/token",
        data=cuerpo,
        headers={
            "Authorization": f"Basic {credenciales}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        datos = json.loads(respuesta.read().decode())
    if datos.get("refresh_token"):
        with open("nuevo_refresh_token.txt", "w", encoding="utf-8") as f:
            f.write(datos["refresh_token"])
    return datos["access_token"]


def main():
    with open("precios_gasolineras.json", encoding="utf-8") as f:
        datos = json.load(f).get("datos", [])
    texto = texto_publicacion(datos)
    print(texto)
    token = renovar_token()
    peticion = urllib.request.Request(
        "https://api.x.com/2/tweets",
        data=json.dumps({"text": texto}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        print(respuesta.status, respuesta.read().decode())


if __name__ == "__main__":
    main()
