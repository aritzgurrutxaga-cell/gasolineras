#!/usr/bin/env python3
"""Genera recomendacion.json (consejo de repostaje) sin intervención manual.

Lee precios_gasolineras.json, calcula medias/mínimos de diésel y G95
(España y Euskadi), mantiene historico_precios.json (una entrada por día)
y decide el consejo según la tendencia de 7 días.

Descarga titulares RSS públicos de Google News (sin claves) sobre
carburante/petróleo, filtra los recientes (<48 h) y relevantes y añade
solo 1 (el más relevante/reciente) como punto extra con su fuente. Si la descarga falla, sigue sin
noticias. Un noticias.json manual reciente tiene prioridad si existe.
"""
import json
import statistics
import os
import tempfile
import re
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

BASE = os.path.dirname(os.path.abspath(__file__))
PRECIOS = os.path.join(BASE, "precios_gasolineras.json")
HISTORICO = os.path.join(BASE, "historico_precios.json")
NOTICIAS = os.path.join(BASE, "noticias.json")
SALIDA = os.path.join(BASE, "recomendacion.json")

PROVINCIAS_EUSKADI = {"BIZKAIA", "GIPUZKOA", "ARABA/ÁLAVA"}

TITULOS = {
    "espera": {
        "es": "Nuestro consejo: Espera unos días",
        "eu": "Gure aholkua: Itxaron egun batzuk",
    },
    "reposta_hoy": {
        "es": "Nuestro consejo: Reposta cuanto antes",
        "eu": "Gure aholkua: Bete lehenbailehen",
    },
    "neutro": {
        "es": "Nuestro consejo: Reposta cuando lo necesites",
        "eu": "Gure aholkua: Behar duzunean bete",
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
        "diesel_maximo": round(max(diesel), 3) if diesel else None,
        "diesel_mediana": round(statistics.median(diesel), 3) if diesel else None,
        "diesel_n": len(diesel),
        "g95_media": round(sum(g95) / len(g95), 3) if g95 else None,
        "g95_minima": round(min(g95), 3) if g95 else None,
        "g95_maxima": round(max(g95), 3) if g95 else None,
        "g95_mediana": round(statistics.median(g95), 3) if g95 else None,
        "g95_n": len(g95),
    }


def mas_barata(gasolineras, campo):
    """(precio, rótulo, municipio, empates) de la más barata; None si no hay."""
    candidatas = []
    for g in gasolineras:
        p = precio(g.get(campo))
        if p:
            candidatas.append((p, g))
    if not candidatas:
        return None
    minimo = min(p for p, _ in candidatas)
    ganadoras = [g for p, g in candidatas if p == minimo]
    g = ganadoras[0]
    return minimo, (g.get("Rótulo") or "").strip(), (g.get("Municipio") or "").strip(), len(ganadoras) - 1


def donde(ganadora, idioma):
    """« (Rótulo, Municipio)» y, si hay empate, cuántas más comparten precio."""
    if not ganadora or not ganadora[1]:
        return ""
    _, rotulo, municipio, empates = ganadora
    sitio = f"{rotulo}, {municipio}" if municipio else rotulo
    if empates:
        sitio += f" y {empates} más" if idioma == "es" else f" eta beste {empates}"
    return f" ({sitio})"


def cargar_json(ruta, defecto):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return defecto


def fmt(valor):
    """Formatea un precio o indica que no hay datos."""
    if valor is None:
        return "sin datos"
    return f"{valor:.3f}".replace(".", ",")


def guardar_json_atomico(ruta, contenido, indent=None):
    """Sustituye el JSON solo cuando el fichero temporal está completo."""
    directorio = os.path.dirname(ruta) or "."
    temporal = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=directorio,
                                         prefix=".tmp-", suffix=".json", delete=False) as f:
            temporal = f.name
            json.dump(contenido, f, ensure_ascii=False, indent=indent)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temporal, ruta)
    finally:
        if temporal and os.path.exists(temporal):
            os.unlink(temporal)


def noticia_es_reciente(fecha_texto, ahora=None):
    """Admite ISO naive (interpretado como UTC) y fechas con zona horaria.
    Rechaza noticias antiguas y fechas futuras.
    """
    try:
        fecha = datetime.fromisoformat(str(fecha_texto))
    except (TypeError, ValueError):
        return False
    if fecha.tzinfo is None:
        fecha = fecha.replace(tzinfo=timezone.utc)
    if ahora is None:
        ahora = datetime.now(timezone.utc)
    elif ahora.tzinfo is None:
        ahora = ahora.replace(tzinfo=timezone.utc)
    edad = ahora.astimezone(timezone.utc) - fecha.astimezone(timezone.utc)
    return timedelta(0) <= edad < timedelta(hours=48)


def centimos(delta):
    return f"{abs(delta) * 100:.1f}".replace(".", ",")


CONSULTAS_NOTICIAS = [
    "precio gasolina diésel España",
    "Brent petróleo",
    "impuesto carburantes España",
]
# Titulares que no aportan: listados de precios del día, listas locales, comparativas.
EXCLUIR = [
    "precio de la gasolina", "precios de la gasolina hoy", "gasolineras más baratas",
    "cuánto cuesta llenar", "cotización en tiempo real", "coche de gasolina",
    "precio del crudo brent hoy", "precio del petróleo hoy",
]
RELEVANTES = [
    "brent", "petróleo", "petroleo", "opep", "impuesto", "rebaja", "céntimos",
    "centimos", "carburante", "gasolina", "diésel", "diesel", "depósito",
    "deposito", "sube", "baja", "dispar", "desploma", "barril", "ormuz",
    "oferta", "demanda", "2027", "navidad", "fin de año",
]


def _norm(texto):
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if unicodedata.category(c) != "Mn")


def descargar_noticias(maximo=1):
    """Titulares RSS recientes y relevantes; [] si algo falla."""
    ahora = datetime.now(timezone.utc)
    candidatos = []
    vistos = set()
    for consulta in CONSULTAS_NOTICIAS:
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode(
            {"q": consulta + " when:2d", "hl": "es", "gl": "ES", "ceid": "ES:es"}
        )
        try:
            peticion = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (gasolina.eus)"})
            with urllib.request.urlopen(peticion, timeout=15) as respuesta:
                raiz = ET.fromstring(respuesta.read())
        except Exception:
            continue
        for item in raiz.findall(".//item"):
            titulo = (item.findtext("title") or "").strip()
            fuente = (item.findtext("source") or "").strip()
            enlace = (item.findtext("link") or "").strip()
            if fuente and titulo.endswith(" - " + fuente):
                titulo = titulo[: -len(fuente) - 3].strip()
            clave = _norm(re.sub(r"[^a-z0-9 ]", "", _norm(titulo)))[:80]
            if not titulo or clave in vistos or len(titulo) > 140:
                continue
            try:
                fecha = parsedate_to_datetime(item.findtext("pubDate") or "")
            except (TypeError, ValueError):
                continue
            if fecha.tzinfo is None:
                fecha = fecha.replace(tzinfo=timezone.utc)
            if not (timedelta(0) <= ahora - fecha < timedelta(hours=48)):
                continue
            bajo = _norm(titulo)
            if any(e in bajo for e in [_norm(x) for x in EXCLUIR]):
                continue
            puntos = sum(1 for r in RELEVANTES if _norm(r) in bajo)
            if puntos < 2:
                continue
            vistos.add(clave)
            candidatos.append((puntos, fecha, titulo, fuente, enlace))
    candidatos.sort(key=lambda c: (c[0], c[1]), reverse=True)
    elegidos, fuentes_vistas = [], set()
    for _, _, titulo, fuente, enlace in candidatos:
        if fuente in fuentes_vistas:
            continue
        fuentes_vistas.add(fuente)
        elegidos.append((titulo, fuente, enlace))
        if len(elegidos) >= maximo:
            break
    return elegidos


def puntos_noticias():
    """Puntos bilingües desde titulares RSS; ([], [], []) si no hay."""
    try:
        titulares = descargar_noticias()
    except Exception:
        return [], [], []
    es, eu, fuentes = [], [], []
    for titulo, fuente, enlace in titulares:
        sufijo = f" ({fuente})" if fuente else ""
        es.append(f"En las noticias: «{titulo}»{sufijo}.")
        eu.append(f"Albisteetan: «{titulo}»{sufijo}.")
        if enlace:
            fuentes.append(enlace)
    return es, eu, fuentes


def main():
    payload = cargar_json(PRECIOS, {})
    if not isinstance(payload, dict):
        raise SystemExit("precios_gasolineras.json no contiene un objeto JSON válido")
    datos = payload.get("datos", [])
    if not isinstance(datos, list) or not datos or not all(isinstance(g, dict) for g in datos):
        raise SystemExit("precios_gasolineras.json sin datos; no se genera consejo")

    try:
        hoy = datetime.fromisoformat(str(payload.get("fecha_descarga", ""))).date()
    except (TypeError, ValueError):
        raise SystemExit("fecha_descarga ausente o inválida; no se actualiza el histórico")
    espana = estadisticas(datos)
    euskadi = estadisticas([g for g in datos if g.get("Provincia") in PROVINCIAS_EUSKADI])

    # Histórico: una entrada por día, sin duplicar; se conserva todo.
    historico = cargar_json(HISTORICO, [])
    if not isinstance(historico, list):
        historico = []
    # Descarta entradas corruptas antes de ordenar.
    historico_valido = []
    for h in historico:
        if not isinstance(h, dict) or not isinstance(h.get("fecha"), str):
            continue
        try:
            date.fromisoformat(h["fecha"])
        except ValueError:
            continue
        if not isinstance(h.get("espana"), dict):
            continue
        historico_valido.append(h)
    historico = historico_valido
    entrada = {"fecha": hoy.isoformat(), "espana": espana, "euskadi": euskadi}
    historico = [h for h in historico if h.get("fecha") != entrada["fecha"]]
    historico.append(entrada)
    historico.sort(key=lambda h: h["fecha"])
    guardar_json_atomico(HISTORICO, historico, indent=1)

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

    gasolineras_euskadi = [g for g in datos if g.get("Provincia") in PROVINCIAS_EUSKADI]
    diesel_barata = mas_barata(gasolineras_euskadi, "Precio Gasoleo A")
    g95_barata = mas_barata(gasolineras_euskadi, "Precio Gasolina 95 E5")
    puntos_es.append(
        f"La gasolinera más barata de Euskadi tiene el diésel a {fmt(euskadi['diesel_minimo'])} €/l{donde(diesel_barata, 'es')} y la 95 a {fmt(euskadi['g95_minima'])} €/l{donde(g95_barata, 'es')}."
    )
    puntos_eu.append(
        f"Euskadiko gasolindegi merkeenak diesela {fmt(euskadi['diesel_minimo'])} €/l du{donde(diesel_barata, 'eu')} eta 95a {fmt(euskadi['g95_minima'])} €/l{donde(g95_barata, 'eu')}."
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

    # Noticias: manual reciente si existe; si no, titulares RSS automáticos.
    fuentes = ["Precios oficiales del Ministerio vía precios_gasolineras.json de gasolina.eus"]
    extras_es, extras_eu, fuentes_extra = [], [], []
    noticias = cargar_json(NOTICIAS, None)
    if isinstance(noticias, dict):
        reciente = noticia_es_reciente(noticias.get("fecha", ""))
        if reciente:
            puntos = noticias.get("puntos")
            if isinstance(puntos, dict):
                es_manual, eu_manual = puntos.get("es", []), puntos.get("eu", [])
                if isinstance(es_manual, list):
                    extras_es = [x for x in es_manual if isinstance(x, str) and x.strip()][:1]
                if isinstance(eu_manual, list):
                    extras_eu = [x for x in eu_manual if isinstance(x, str) and x.strip()][:1]
            fuentes_manual = noticias.get("fuentes", [])
            if isinstance(fuentes_manual, list):
                fuentes_extra = [x for x in fuentes_manual if isinstance(x, str) and x.strip()]
    if not extras_es:
        extras_es, extras_eu, fuentes_extra = puntos_noticias()
    # El consejo manda: puntos base (3) + solo 1 de noticias.
    for extra in extras_es:
        if extra not in puntos_es:
            puntos_es.append(extra)
    for extra in extras_eu:
        if extra not in puntos_eu:
            puntos_eu.append(extra)
    fuentes += fuentes_extra if isinstance(fuentes_extra, list) else []

    recomendacion = {
        "estado": estado,
        "fecha": hoy.isoformat(),
        "titulo": TITULOS[estado],
        "puntos": {"es": puntos_es[:4], "eu": puntos_eu[:4]},
        "datos": {"espana": espana, "euskadi": euskadi},
        "fuentes": fuentes,
    }
    guardar_json_atomico(SALIDA, recomendacion, indent=1)
    print(f"Consejo {hoy}: {estado} (histórico: {len(historico)} días)")


if __name__ == "__main__":
    main()
