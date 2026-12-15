#!/usr/bin/env python3
"""Publica en el canal de Telegram la gasolinera más barata de cada territorio.

Variables de entorno (secretos de GitHub): TELEGRAM_BOT_TOKEN, TELEGRAM_CANAL
"""
import json
import os
import urllib.parse
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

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


def api(metodo, campos):
    cuerpo = urllib.parse.urlencode(campos).encode()
    peticion = urllib.request.Request(
        f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/{metodo}",
        data=cuerpo,
        method="POST",
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        return json.loads(respuesta.read().decode())


def ya_publicado_hoy(canal):
    """El mensaje del día queda fijado; si el fijado es de hoy, no repetir.

    Permite programar varios intentos diarios (GitHub se salta horarios)
    sin publicar duplicados. Si la comprobación falla, se publica igual.
    """
    try:
        chat = api("getChat", {"chat_id": canal}).get("result", {})
        fijado = chat.get("pinned_message") or {}
        fecha = fijado.get("date")
        if not fecha:
            return False
        zona = ZoneInfo("Europe/Madrid")
        dia_fijado = datetime.fromtimestamp(fecha, zona).date()
        return dia_fijado == datetime.now(zona).date()
    except Exception as error:  # noqa: BLE001 - no bloquear la publicación
        print("No se pudo comprobar el mensaje fijado:", error)
        return False


def main():
    canal = os.environ["TELEGRAM_CANAL"]
    if ya_publicado_hoy(canal):
        print("Ya hay mensaje de hoy en el canal; no se repite.")
        return
    with open("precios_gasolineras.json", encoding="utf-8") as f:
        datos = json.load(f).get("datos", [])
    texto = texto_publicacion(datos)
    print(texto)
    enviado = api("sendMessage", {
        "chat_id": canal,
        "text": texto,
        "parse_mode": "HTML",
        "disable_web_page_preview": "true",
    })
    print(enviado.get("ok"), str(enviado)[:200])
    mensaje_id = (enviado.get("result") or {}).get("message_id")
    if mensaje_id:
        try:
            api("pinChatMessage", {
                "chat_id": canal,
                "message_id": mensaje_id,
                "disable_notification": "true",
            })
            print("Mensaje fijado como el de hoy.")
        except Exception as error:  # noqa: BLE001 - el mensaje ya salió
            print("Publicado, pero no se pudo fijar:", error)


if __name__ == "__main__":
    main()
