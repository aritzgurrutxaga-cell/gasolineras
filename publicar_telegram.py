#!/usr/bin/env python3
"""Publica en el canal de Telegram la gasolinera más barata de cada territorio.

Variables de entorno (secretos de GitHub): TELEGRAM_BOT_TOKEN, TELEGRAM_CANAL
"""
import json
import os
import urllib.parse
import urllib.request

TERRITORIOS = [("BIZKAIA", "🔵 Bizkaia", "bizkaia"), ("GIPUZKOA", "🟢 Gipuzkoa", "gipuzkoa"), ("ARABA/ÁLAVA", "⚪ Araba", "araba")]


def precio(valor):
    try:
        return float(str(valor).replace(",", "."))
    except (ValueError, AttributeError):
        return None


def texto_publicacion(datos):
    lineas = ["⛽ <b>Carburante más barato hoy en Euskadi</b>"]
    for prov, etiqueta, slug_prov in TERRITORIOS:
        candidatas_d = [g for g in datos if g.get("Provincia") == prov and precio(g.get("Precio Gasoleo A"))]
        candidatas_g = [g for g in datos if g.get("Provincia") == prov and precio(g.get("Precio Gasolina 95 E5"))]
        if candidatas_d:
            mejor = min(candidatas_d, key=lambda g: precio(g["Precio Gasoleo A"]))
            lineas.append(f"{etiqueta} diésel: {mejor['Rótulo']} ({mejor['Municipio']}) <b>{mejor['Precio Gasoleo A']} €</b>")
        if candidatas_g:
            mejor = min(candidatas_g, key=lambda g: precio(g["Precio Gasolina 95 E5"]))
            lineas.append(f"{etiqueta} gasolina 95: {mejor['Rótulo']} ({mejor['Municipio']}) <b>{mejor['Precio Gasolina 95 E5']} €</b>")
    lineas.append('Compara cerca de ti 👉 <a href="https://www.gasolina.eus">gasolina.eus</a>')
    lineas.append('🛣️ ¿Viajas? <a href="https://www.gasolina.eus/itinerario.html">Gasolineras baratas por el camino</a>')
    return "\n".join(lineas)


def main():
    with open("precios_gasolineras.json", encoding="utf-8") as f:
        datos = json.load(f).get("datos", [])
    texto = texto_publicacion(datos)
    print(texto)
    cuerpo = urllib.parse.urlencode({
        "chat_id": os.environ["TELEGRAM_CANAL"],
        "text": texto,
        "parse_mode": "HTML",
        "disable_web_page_preview": "true",
    }).encode()
    peticion = urllib.request.Request(
        f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/sendMessage",
        data=cuerpo,
        method="POST",
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        print(respuesta.status, respuesta.read().decode()[:200])


if __name__ == "__main__":
    main()
