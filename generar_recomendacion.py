#!/usr/bin/env python3
"""Genera recomendacion.json (consejo de repostaje) sin intervención manual.

Lee precios_gasolineras.json, calcula medias/mínimos de diésel y G95
(España y Euskadi), mantiene historico_precios.json (una entrada por día)
y decide el consejo según la tendencia de 7 días.

Si existe noticias.json reciente (<48 h) con puntos extra bilingües,
los añade a la explicación; si no, funciona igual.
"""
import json
import os
from datetime import date, datetime, timedelta

BASE = os.path.dirname(os.path.abspath(__file__))
PRECIOS = os.path.join(BASE, "precios_gasolineras.json")
HISTORICO = os.path.join(BASE, "historico_precios.json")
NOTICIAS = os.path.join(BASE, "noticias.json")
SALIDA = os.path.join(BASE, "recomendacion.json")

PROVINCIAS_EUSKADI = {"BIZKAIA", "GIPUZKOA", "ARABA/ÁLAVA"}

TITULOS = {
    "espera": {
        "es": "💡 Nuestro consejo: Espera unos días",
        "eu": "💡 Gure aholkua: Itxaron egun batzuk",
    },
    "reposta_hoy": {
        "es": "💡 Nuestro consejo: Reposta cuanto antes",
        "eu": "💡 Gure aholkua: Bete lehenbailehen",
    },
    "neutro": {
        "es": "💡 Nuestro consejo: Reposta cuando lo necesites",
        "eu": "💡 Gure aholkua: Bete behar duzunean",
    },
}


def precio(valor):
    try:
        return float(str(valor).replace(",", "."))
    except (TypeError, ValueError):
        return None


def estadisticas(gasolineras):
    diesel = [p for p in (precio(g.get("Precio Gasoleo A")) for g in gasolineras) if p]
    g95 = [p for p in (precio(g.get("Precio Gasolina 95 E5")) for g in gasolineras) if p]
    return {
        "diesel_medio": round(sum(diesel) / len(diesel), 3) if diesel else None,
        "diesel_minimo": round(min(diesel), 3) if diesel else None,
        "g95_media": round(sum(g95) / len(g95), 3) if g95 else None,
        "g95_minima": round(min(g95), 3) if g95 else None,
    }


def cargar_json(ruta, defecto):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return defecto


def fmt(valor):
    return f"{valor:.3f}".replace(".", ",")


def centimos(delta):
    return f"{abs(delta) * 100:.1f}".replace(".", ",")


def main():
    payload = cargar_json(PRECIOS, {})
    datos = payload.get("datos", [])
    if not datos:
        raise SystemExit("precios_gasolineras.json sin datos; no se genera consejo")

    hoy = date.today()
    espana = estadisticas(datos)
    euskadi = estadisticas([g for g in datos if g.get("Provincia") in PROVINCIAS_EUSKADI])

    # Histórico: una entrada por día, sin duplicar; se conserva todo.
    historico = cargar_json(HISTORICO, [])
    if not isinstance(historico, list):
        historico = []
    entrada = {"fecha": hoy.isoformat(), "espana": espana, "euskadi": euskadi}
    historico = [h for h in historico if h.get("fecha") != entrada["fecha"]]
    historico.append(entrada)
    historico.sort(key=lambda h: h["fecha"])
    with open(HISTORICO, "w", encoding="utf-8") as f:
        json.dump(historico, f, ensure_ascii=False, indent=1)

    # Tendencia: entrada más cercana a hace 7 días (mínimo 3 días atrás).
    referencia = None
    for h in historico:
        try:
            f = date.fromisoformat(h["fecha"])
        except (KeyError, ValueError):
            continue
        if f <= hoy - timedelta(days=3):
            if referencia is None or abs((hoy - timedelta(days=7) - f).days) < abs(
                (hoy - timedelta(days=7) - date.fromisoformat(referencia["fecha"])).days
            ):
                referencia = h

    delta_diesel = delta_g95 = None
    dias = None
    if referencia:
        dias = (hoy - date.fromisoformat(referencia["fecha"])).days
        ref = referencia.get("espana", {})
        if ref.get("diesel_medio") and espana["diesel_medio"]:
            delta_diesel = espana["diesel_medio"] - ref["diesel_medio"]
        if ref.get("g95_media") and espana["g95_media"]:
            delta_g95 = espana["g95_media"] - ref["g95_media"]

    # Decisión: ±1 céntimo de media en el periodo marca tendencia.
    deltas = [d for d in (delta_diesel, delta_g95) if d is not None]
    if deltas and all(d <= -0.01 for d in deltas):
        estado = "espera"
    elif deltas and all(d >= 0.01 for d in deltas):
        estado = "reposta_hoy"
    else:
        estado = "neutro"

    # Puntos sencillos por plantilla.
    puntos_es, puntos_eu = [], []
    if delta_diesel is not None and dias:
        if delta_diesel <= -0.005:
            puntos_es.append(
                f"Los precios están bajando: el diésel medio ha caído {centimos(delta_diesel)} céntimos en {dias} días (ahora {fmt(espana['diesel_medio'])} €/l)."
            )
            puntos_eu.append(
                f"Prezioak jaisten ari dira: batez besteko dieselak {centimos(delta_diesel)} zentimo egin du behera {dias} egunetan (orain {fmt(espana['diesel_medio'])} €/l)."
            )
        elif delta_diesel >= 0.005:
            puntos_es.append(
                f"Los precios están subiendo: el diésel medio ha subido {centimos(delta_diesel)} céntimos en {dias} días (ahora {fmt(espana['diesel_medio'])} €/l)."
            )
            puntos_eu.append(
                f"Prezioak igotzen ari dira: batez besteko dieselak {centimos(delta_diesel)} zentimo egin du gora {dias} egunetan (orain {fmt(espana['diesel_medio'])} €/l)."
            )
        else:
            puntos_es.append(
                f"Los precios están estables: el diésel medio lleva {dias} días en torno a {fmt(espana['diesel_medio'])} €/l."
            )
            puntos_eu.append(
                f"Prezioak egonkor daude: batez besteko diesela {dias} egun daramatza {fmt(espana['diesel_medio'])} €/l inguruan."
            )
    else:
        puntos_es.append(
            f"Hoy el diésel medio está a {fmt(espana['diesel_medio'])} €/l y la gasolina 95 a {fmt(espana['g95_media'])} €/l."
        )
        puntos_eu.append(
            f"Gaur batez besteko diesela {fmt(espana['diesel_medio'])} €/l dago eta 95 gasolina {fmt(espana['g95_media'])} €/l."
        )

    puntos_es.append(
        f"La gasolinera más barata de Euskadi tiene el diésel a {fmt(euskadi['diesel_minimo'])} €/l y la 95 a {fmt(euskadi['g95_minima'])} €/l."
    )
    puntos_eu.append(
        f"Euskadiko gasolindegi merkeenak diesela {fmt(euskadi['diesel_minimo'])} €/l du eta 95a {fmt(euskadi['g95_minima'])} €/l."
    )

    if estado == "espera":
        puntos_es.append("Si no vas justo, espera unos días: todo apunta a que seguirá bajando un poco.")
        puntos_eu.append("Estu ez bazabiltza, itxaron egun batzuk: badirudi pixka bat jaisten jarraituko duela.")
    elif estado == "reposta_hoy":
        puntos_es.append("Si puedes, llena hoy: todo apunta a que seguirá subiendo un poco.")
        puntos_eu.append("Ahal baduzu, bete gaur: badirudi pixka bat igotzen jarraituko duela.")
    else:
        puntos_es.append("Sin una tendencia clara, reposta cuando lo necesites y elige la gasolinera más barata.")
        puntos_eu.append("Joera argirik gabe, bete behar duzunean eta aukeratu gasolindegi merkeena.")

    # Puntos extra de noticias, solo si el archivo es reciente (<48 h).
    fuentes = ["Precios oficiales del Ministerio vía precios_gasolineras.json de gasolina.eus"]
    noticias = cargar_json(NOTICIAS, None)
    if isinstance(noticias, dict):
        try:
            fecha_n = datetime.fromisoformat(str(noticias.get("fecha", "")))
            reciente = datetime.now() - fecha_n < timedelta(hours=48)
        except ValueError:
            reciente = False
        if reciente:
            for lang, puntos in (("es", puntos_es), ("eu", puntos_eu)):
                for extra in noticias.get("puntos", {}).get(lang, [])[:2]:
                    if extra not in puntos:
                        puntos.append(extra)
            fuentes += noticias.get("fuentes", [])

    recomendacion = {
        "estado": estado,
        "fecha": hoy.isoformat(),
        "titulo": TITULOS[estado],
        "puntos": {"es": puntos_es[:4], "eu": puntos_eu[:4]},
        "datos": {"espana": espana, "euskadi": euskadi},
        "fuentes": fuentes,
    }
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump(recomendacion, f, ensure_ascii=False, indent=1)
    print(f"Consejo {hoy}: {estado} (histórico: {len(historico)} días)")


if __name__ == "__main__":
    main()
