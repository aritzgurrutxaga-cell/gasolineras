#!/usr/bin/env python3
"""Genera páginas SEO por municipio y provincia desde precios_gasolineras.json."""
import json
import os
import re
import unicodedata
from collections import defaultdict
from datetime import datetime
from html import escape

PROVINCIAS = {
    "ALBACETE": "Albacete", "ALICANTE": "Alicante", "ALMERÍA": "Almería",
    "ARABA/ÁLAVA": "Araba", "ASTURIAS": "Asturias", "ÁVILA": "Ávila",
    "BADAJOZ": "Badajoz", "BALEARS (ILLES)": "Illes Balears",
    "BARCELONA": "Barcelona", "BIZKAIA": "Bizkaia", "BURGOS": "Burgos",
    "CÁCERES": "Cáceres", "CÁDIZ": "Cádiz", "CANTABRIA": "Cantabria",
    "CASTELLÓN": "Castellón", "CASTELLÓN / CASTELLÓ": "Castellón",
    "CEUTA": "Ceuta", "CIUDAD REAL": "Ciudad Real", "CÓRDOBA": "Córdoba",
    "CORUÑA (A)": "A Coruña", "CUENCA": "Cuenca", "GIPUZKOA": "Gipuzkoa",
    "GIRONA": "Girona", "GRANADA": "Granada", "GUADALAJARA": "Guadalajara",
    "HUELVA": "Huelva", "HUESCA": "Huesca", "JAÉN": "Jaén",
    "LAS PALMAS": "Las Palmas", "PALMAS (LAS)": "Las Palmas",
    "LEÓN": "León", "LLEIDA": "Lleida", "LUGO": "Lugo", "MADRID": "Madrid",
    "MÁLAGA": "Málaga", "MELILLA": "Melilla", "MURCIA": "Murcia",
    "NAVARRA": "Navarra", "OURENSE": "Ourense", "PALENCIA": "Palencia",
    "PONTEVEDRA": "Pontevedra", "RIOJA (LA)": "La Rioja",
    "SALAMANCA": "Salamanca", "SANTA CRUZ DE TENERIFE": "Santa Cruz de Tenerife",
    "SEGOVIA": "Segovia", "SEVILLA": "Sevilla", "SORIA": "Soria",
    "TARRAGONA": "Tarragona", "TERUEL": "Teruel", "TOLEDO": "Toledo",
    "VALENCIA": "Valencia", "VALENCIA / VALÈNCIA": "Valencia",
    "VALLADOLID": "Valladolid", "ZAMORA": "Zamora", "ZARAGOZA": "Zaragoza",
}
BASE = "https://www.gasolina.eus"


def slug(texto):
    texto = unicodedata.normalize("NFD", str(texto))
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", texto.lower()).strip("-")


def precio(valor):
    try:
        return float(str(valor).replace(",", "."))
    except (ValueError, AttributeError):
        return None


def fmt(valor):
    return f"{valor:.3f}".replace(".", ",") + " €" if valor is not None else "—"


def cabecera(titulo, descripcion, ruta):
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-adsense-account" content="ca-pub-4561237649685966">
<title>{escape(titulo)}</title>
<meta name="description" content="{escape(descripcion)}">
<link rel="canonical" href="{BASE}{ruta}">
<meta property="og:title" content="{escape(titulo)}">
<meta property="og:description" content="{escape(descripcion)}">
<meta property="og:type" content="website">
<link rel="icon" href="/icono.svg" type="image/svg+xml">
<link rel="icon" href="/icon-192.png" type="image/png">
<link rel="shortcut icon" href="/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#ef4444">
<link rel="stylesheet" href="/styles.css?v=70">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4561237649685966" crossorigin="anonymous"></script>
</head>
<body>
<main class="app">
<nav class="tabs">
<a class="tab" href="/"><svg class="icono-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5"/></svg><span>Cerca de mí</span></a>
<a class="tab" href="/itinerario.html"><svg class="icono-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg><span>Itinerario</span></a>
</nav>
<h1 class="titulo">gasolina<span>.eus</span></h1>
"""


PIE = """
<footer class="pie">
<p>Datos oficiales del Ministerio para la Transición Ecológica y el Reto Demográfico.</p>
<a href="/privacidad.html">Privacidad y cookies</a>
</footer>
</main>
</body>
</html>
"""


def tarjeta(g, destacada=False, diesel_medio=None):
    diesel = precio(g.get("Precio Gasoleo A"))
    g95 = precio(g.get("Precio Gasolina 95 E5"))
    # Coordenadas proceden de una fuente externa y se insertan en un atributo HTML.
    lat = escape(str(g.get("Latitud", "")).replace(",", "."), quote=True)
    lon = escape(str(g.get("Longitud (WGS84)", "")).replace(",", "."), quote=True)
    badge = '<span class="badge-barata">La más barata</span>' if destacada else '<span class="badge-hueco"></span>'
    # Ahorro frente a la media, no frente a la más cara: contra el
    # máximo la cifra salía inflada.
    ahorro = ""
    if diesel and diesel_medio and diesel_medio > diesel:
        ahorro = f'<p class="ahorro">Ahorras {(diesel_medio - diesel) * 60:.2f} € por repostaje frente a la media</p>'.replace(".", ",")
    return f"""<article class="gasolinera-card{' destacada' if destacada else ''}">
<div>
<h3>{escape(g.get('Rótulo') or '')}</h3>
<p class="municipio">{escape(g.get('Municipio') or '')} · {escape(g.get('Dirección') or '')}</p>
<p class="otros-precios">Diésel {fmt(diesel)} · G95 {fmt(g95)}</p>
{ahorro}
</div>
<div class="col-precio">
{badge}
<div class="precio-grande">{fmt(diesel)}</div>
<a class="btn-navegar" href="https://www.google.com/maps/dir/?api=1&destination={lat},{lon}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg><span>Navegar</span></a>
</div>
</article>
"""


def main():
    with open("precios_gasolineras.json", encoding="utf-8") as f:
        payload = json.load(f)
    datos = [g for g in payload.get("datos", []) if g.get("Provincia") in PROVINCIAS]
    fecha_raw = payload.get("fecha_descarga", "")
    try:
        fecha = datetime.strptime(str(fecha_raw)[:10], "%Y-%m-%d").strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        raise SystemExit("fecha_descarga ausente o inválida; no se generan páginas SEO")
    fecha_txt = datetime.strptime(fecha, "%Y-%m-%d").strftime("%d/%m/%Y")

    por_municipio = defaultdict(list)
    por_provincia = defaultdict(list)
    registros_sin_municipio = 0
    for g in datos:
        provincia = g.get("Provincia")
        municipio = str(g.get("Municipio") or "").strip()
        if provincia not in PROVINCIAS or not municipio:
            registros_sin_municipio += 1
            continue
        por_municipio[(PROVINCIAS[provincia], municipio)].append(g)
        por_provincia[PROVINCIAS[provincia]].append(g)
    if not por_municipio:
        raise SystemExit("No hay registros válidos para generar páginas SEO")
    if registros_sin_municipio:
        print(f"Aviso: {registros_sin_municipio} registros sin provincia o municipio se excluyen del SEO")

    os.makedirs("precios", exist_ok=True)
    urls = ["/", "/itinerario.html", "/precios/"]

    # Páginas de municipio
    enlaces_provincia = defaultdict(list)
    for (prov, muni), lista in sorted(por_municipio.items()):
        lista.sort(key=lambda g: precio(g.get("Precio Gasoleo A")) or 99)
        nombre_prov = prov
        ruta = f"/precios/{slug(nombre_prov)}/{slug(muni)}.html"
        os.makedirs(f"precios/{slug(nombre_prov)}", exist_ok=True)
        mas_barata = lista[0]
        diesel_min = precio(mas_barata.get("Precio Gasoleo A"))
        g95 = [precio(g.get("Precio Gasolina 95 E5")) for g in lista]
        g95_min = min([v for v in g95 if v], default=None)
        titulo = f"Gasolinera más barata en {muni} hoy | gasolina.eus"
        desc = (f"Precios de diésel y gasolina 95 en {muni} ({nombre_prov}) actualizados el {fecha_txt}. "
                f"Diésel desde {fmt(diesel_min)} y gasolina 95 desde {fmt(g95_min)} en {len(lista)} gasolineras.")
        html = cabecera(titulo, desc, ruta)
        html += f"""<section class="screen">
<h2 style="text-align:center">Gasolineras en {escape(muni)} ({escape(nombre_prov)})</h2>
<p class="subtitulo">Diésel desde {fmt(diesel_min)} · Gasolina 95 desde {fmt(g95_min)} · Actualizado el {fecha_txt}</p>
"""
        precios_diesel = [v for v in (precio(g.get("Precio Gasoleo A")) for g in lista) if v]
        diesel_medio = sum(precios_diesel) / len(precios_diesel) if precios_diesel else None
        for i, g in enumerate(lista):
            html += tarjeta(g, destacada=(i == 0), diesel_medio=diesel_medio)
        html += f"""<p class="texto-centro">¿Vas de viaje? Mira las <a href="/itinerario.html">gasolineras más baratas por el camino</a> o busca <a href="/">cerca de ti</a>.</p>
<p class="texto-centro"><a href="/precios/{slug(nombre_prov)}/">Todas las gasolineras de {escape(nombre_prov)}</a></p>
</section>"""
        html += PIE
        with open(ruta.lstrip("/"), "w", encoding="utf-8") as f:
            f.write(html)
        urls.append(ruta)
        enlaces_provincia[prov].append((muni, ruta, diesel_min))

    # Páginas de provincia
    for prov, lista in por_provincia.items():
        nombre_prov = prov
        ruta = f"/precios/{slug(nombre_prov)}/"
        os.makedirs(ruta.strip("/"), exist_ok=True)
        ordenadas = sorted(lista, key=lambda g: precio(g.get("Precio Gasoleo A")) or 99)[:20]
        titulo = f"Gasolineras más baratas en {nombre_prov} hoy | gasolina.eus"
        desc = f"Las 20 gasolineras con el diésel más barato de {nombre_prov}, actualizadas el {fecha_txt}, y precios por municipio."
        html = cabecera(titulo, desc, ruta)
        html += f"""<section class="screen">
<h2 style="text-align:center">Gasolineras más baratas en {escape(nombre_prov)}</h2>
<p class="subtitulo">Actualizado el {fecha_txt}</p>
"""
        precios_diesel = [v for v in (precio(g.get("Precio Gasoleo A")) for g in lista) if v]
        diesel_medio = sum(precios_diesel) / len(precios_diesel) if precios_diesel else None
        for i, g in enumerate(ordenadas):
            html += tarjeta(g, destacada=(i == 0), diesel_medio=diesel_medio)
        html += '<div class="cabecera-resultados"><span>Precios por municipio</span></div><p class="texto-centro">'
        html += " · ".join(
            f'<a href="{r}">{escape(m)}</a>' for m, r, _ in sorted(enlaces_provincia[prov])
        )
        html += "</p></section>" + PIE
        with open(ruta.strip("/") + "/index.html", "w", encoding="utf-8") as f:
            f.write(html)
        urls.append(ruta)

    # Índice de precios
    html = cabecera(
        "Precios de gasolina y diésel por municipio | gasolina.eus",
        "Consulta el precio del diésel y la gasolina 95 por municipio y provincia, actualizado a diario con datos oficiales.",
        "/precios/",
    )
    html += '<section class="screen"><h2 style="text-align:center">Precios por provincia</h2><p class="subtitulo">Actualizado el ' + fecha_txt + '</p><p class="texto-centro">'
    html += " · ".join(
        f'<a href="/precios/{slug(p)}/">{escape(p)}</a>'
        for p in sorted(por_provincia)
    )
    html += "</p></section>" + PIE
    with open("precios/index.html", "w", encoding="utf-8") as f:
        f.write(html)

    # Sitemap y robots
    hoy = fecha or datetime.now().strftime("%Y-%m-%d")
    with open("sitemap.xml", "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u in urls:
            f.write(f"<url><loc>{BASE}{u}</loc><lastmod>{hoy}</lastmod></url>\n")
        f.write("</urlset>\n")
    with open("robots.txt", "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n")

    print(f"Páginas generadas: {len(urls)}")


if __name__ == "__main__":
    main()
