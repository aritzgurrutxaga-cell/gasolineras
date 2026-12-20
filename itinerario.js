const TRAD_RUTA = {
  eu: {
    tab_cerca: "Nire inguruan",
    tab_itinerario: "Ibilbidea",
    subtitulo: "Gasolindegi merkeenak bidean.",
    origen: "Jatorria",
    destino: "Helmuga",
    placeholder: "Bilatu...", placeholder_destino: "Nora zoaz?", quitar_destino: "Kendu helmuga eta itzuli ingurura",
    btn_ruta: "Bilatu bidean",
    editar: "Aldatu",
    cancelar: "Utzi",
    titulo_resultados: "Emaitzak",
    cargando: "⏳ Ibilbidea kalkulatzen...",
    elige_ambos: "Aukeratu jatorria eta helmuga zerrendatik.",
    mismo_municipio: "Jatorria eta helmuga desberdinak izan behar dira.",
    sin_resultados: "Ez da gasolindegirik aurkitu ibilbidetik hurbil.",
    error_ruta: "Ezin izan da ibilbidea kalkulatu. Saiatu berriro.",
    error_con: "Konexio errorea.",
    resumen: "{km} km · {h} · {n} gasolindegi",
    desde_salida: "Irteeratik {km} km-ra · {d} km-ko desbideratzea",
    desde_salida_min: "Irteeratik {km} km-ra · +{min} min-ko desbideratzea",
    desde_salida_sin: "Irteeratik {km} km-ra · desbideratzerik gabe",
    navegar: "Nabigatu",
    mas_barata: "Merkeena",
    pie_telegram: "🔔 Telegram alertak",
    pie_precios: "Prezioak udalerrika",
    pie_privacidad: "Pribatutasuna eta cookieak"
  },
  es: {
    tab_cerca: "Cerca de mí",
    tab_itinerario: "Itinerario",
    subtitulo: "Las gasolineras más baratas por el camino.",
    origen: "Origen",
    destino: "Destino",
    placeholder: "Buscar...", placeholder_destino: "¿A dónde vas?", quitar_destino: "Quitar destino y volver a cerca de ti",
    btn_ruta: "Buscar por el camino",
    editar: "Editar",
    cancelar: "Cancelar",
    titulo_resultados: "Resultados",
    cargando: "⏳ Calculando la ruta...",
    elige_ambos: "Elige origen y destino de la lista.",
    mismo_municipio: "El origen y el destino deben ser distintos.",
    sin_resultados: "No se han encontrado gasolineras cerca de la ruta.",
    error_ruta: "No se ha podido calcular la ruta. Inténtalo de nuevo.",
    error_con: "Error de conexión.",
    resumen: "{km} km · {h} · {n} gasolineras",
    desde_salida: "A {km} km de la salida · desvío de {d} km",
    desde_salida_min: "A {km} km de la salida · desvío de +{min} min",
    desde_salida_sin: "A {km} km de la salida · sin desvío",
    navegar: "Navegar",
    mas_barata: "La más barata",
    pie_telegram: "🔔 Alertas en Telegram",
    pie_precios: "Precios por municipio",
    pie_privacidad: "Privacidad y cookies"
  }
};

const ICONOS = {
  fuel: '<path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  car: '<path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11"/><path d="M4 11h16a1 1 0 0 1 1 1v5h-2.5"/><path d="M3 12v5h2.5"/><path d="M7.5 17h9"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>'
};
function iconoSvg(nombre, size) {
  return '<svg class="icono-svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
}

let datos = [];
let municipios = [];
let lang = "es";
let tipoCombustible = "Diésel";
// Corredor interno de búsqueda junto a la ruta (sin filtro visible:
// el desvío que se muestra y cuenta es el de minutos extra)
const desvioKm = 5;
let ultimaRuta = null; // { puntos: [{lat, lon, km}], distanciaKm, duracionSeg, origen, destino }
// Minutos extra de desvío ya calculados con OSRM, por ruta y gasolinera (segundos)
const cacheDesvioSeg = new Map();
let tokenDesvio = 0;
let fechaDescargaDatos = null;
let hayResultadosRuta = false;
let formularioRutaAbierto = true;

try {
  const savedLang = localStorage.getItem("lang_gasolineras");
  if (savedLang === "eu" || savedLang === "es") lang = savedLang;
  tipoCombustible = localStorage.getItem("comb_gasolineras") || "Diésel";
} catch (e) {
  console.warn("El acceso a localStorage está restringido.");
}

const $ = id => document.getElementById(id);
const btnEu = $("btn-eu"), btnEs = $("btn-es");
const inputOrigen = $("input-origen"), inputDestino = $("input-destino");
const sugOrigen = $("sugerencias-origen"), sugDestino = $("sugerencias-destino");
const resultadosRuta = $("resultados-ruta"), resumenRuta = $("resumen-ruta");

function t() { return TRAD_RUTA[lang]; }

function escapeHtml(valor) {
  if (valor == null) return "";
  return String(valor)
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;")
    .replace(/'/g, "&" + "#39;");
}

function normalizarTexto(valor) {
  return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase();
}

function normalizarNumero(valor) {
  if (valor === null || valor === undefined) return NaN;
  const texto = String(valor).trim();
  if (texto === "" || texto.toUpperCase() === "N/A" || texto === "-") return NaN;
  const numero = Number(texto.replace(",", "."));
  return Number.isFinite(numero) ? numero : NaN;
}

function calcularDistancia(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const rLat1 = lat1 * Math.PI / 180;
  const rLat2 = lat2 * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Distancia de un punto a un segmento de ruta, en km (aprox. equirectangular)
function distanciaASegmento(lat, lon, a, b) {
  const kx = 111.32 * Math.cos(lat * Math.PI / 180);
  const ky = 110.57;
  const px = lon * kx, py = lat * ky;
  const ax = a.lon * kx, ay = a.lat * ky;
  const bx = b.lon * kx, by = b.lat * ky;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let s = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  s = Math.max(0, Math.min(1, s));
  const cx = ax + s * dx, cy = ay + s * dy;
  return { distancia: Math.hypot(px - cx, py - cy), fraccion: s };
}

function pintarFechaDatos() {
  const el = $("fecha-datos-ruta");
  if (!el || !fechaDescargaDatos) return;
  const f = new Date(fechaDescargaDatos);
  if (Number.isNaN(f.getTime())) return;
  const fechaTxt = f.toLocaleDateString(lang === "eu" ? "eu-ES" : "es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
  const horaTxt = f.toLocaleTimeString(lang === "eu" ? "eu-ES" : "es-ES", { hour: "2-digit", minute: "2-digit" });
  el.textContent = (lang === "eu" ? "Datuak: " : "Datos del ") + fechaTxt + " " + horaTxt;
}

function aplicarIdioma() {
  pintarFechaDatos();
  document.documentElement.lang = lang;
  btnEu.classList.toggle("active", lang === "eu");
  btnEs.classList.toggle("active", lang === "es");
  const btnQuitar = $("btn-quitar-destino");
  if (btnQuitar) { btnQuitar.setAttribute("aria-label", t().quitar_destino); btnQuitar.title = t().quitar_destino; }
  $("pie-telegram").textContent = t().pie_telegram;
  $("pie-precios").textContent = t().pie_precios;
  $("pie-privacidad").textContent = t().pie_privacidad;
  document.querySelectorAll(".fuel-btn").forEach(btn => { if (btn.dataset.fuel === "Diésel") btn.textContent = lang === "eu" ? "Diesel" : "Diésel"; });
  $("subtitulo-itinerario").textContent = t().subtitulo;
  $("label-origen").textContent = t().origen;
  $("label-destino").textContent = t().destino;
  inputOrigen.placeholder = t().placeholder;
  inputDestino.placeholder = t().placeholder_destino;
  $("btn-ruta").innerHTML = iconoSvg("route", 18) + "<span>" + escapeHtml(t().btn_ruta) + "</span>";
  $("btn-cancelar-ruta").textContent = t().cancelar;
  if (ultimaRuta) pintarResultadosRuta();
}

function guardarEstado() {
  try {
    localStorage.setItem("lang_gasolineras", lang);
    localStorage.setItem("comb_gasolineras", tipoCombustible);
  } catch (e) { /* silenciado */ }
}

function obtenerSugerencias(valor) {
  const q = normalizarTexto(valor);
  if (!q) return [];
  return municipios.filter(m => normalizarTexto(m).startsWith(q)).slice(0, 8);
}

function pintarSugerencias(input, contenedor) {
  const sugerencias = obtenerSugerencias(input.value);
  if (!sugerencias.length) {
    contenedor.classList.add("hidden");
    contenedor.innerHTML = "";
    return;
  }
  contenedor.innerHTML = sugerencias.map(m =>
    `<div class="sugerencia-item" data-value="${escapeHtml(m)}">${escapeHtml(m)}</div>`
  ).join("");
  contenedor.classList.remove("hidden");
}

function ocultarSugerencias() {
  [sugOrigen, sugDestino].forEach(c => { c.classList.add("hidden"); c.innerHTML = ""; });
}

function buscarMunicipioValido(valor) {
  const q = normalizarTexto(valor);
  if (!q) return null;
  return municipios.find(m => normalizarTexto(m) === q)
      || municipios.find(m => normalizarTexto(m).startsWith(q))
      || null;
}

function obtenerCoordenadasMunicipio(municipio) {
  const filas = datos.filter(g => String(g["Municipio"]) === String(municipio));
  if (!filas.length) return null;
  const lats = filas.map(g => g.lat_num).filter(v => !Number.isNaN(v));
  const lons = filas.map(g => g.lon_num).filter(v => !Number.isNaN(v));
  if (!lats.length || !lons.length) return null;
  return {
    lat: lats.reduce((a, b) => a + b, 0) / lats.length,
    lon: lons.reduce((a, b) => a + b, 0) / lons.length
  };
}

async function obtenerRuta(origen, destino) {
  const url = "https://router.project-osrm.org/route/v1/driving/"
    + origen.lon + "," + origen.lat + ";" + destino.lon + "," + destino.lat
    + "?overview=full&geometries=geojson";
  const res = await fetch(url);
  if (!res.ok) throw new Error("OSRM " + res.status);
  const payload = await res.json();
  if (!payload.routes || !payload.routes.length) throw new Error("Sin ruta");
  const ruta = payload.routes[0];
  const coords = ruta.geometry.coordinates; // [lon, lat]
  const puntos = [];
  let acumulado = 0;
  for (let i = 0; i < coords.length; i++) {
    const [lon, lat] = coords[i];
    if (i > 0) {
      const [lonAnt, latAnt] = coords[i - 1];
      acumulado += calcularDistancia(latAnt, lonAnt, lat, lon);
    }
    puntos.push({ lat, lon, km: acumulado });
  }
  return { puntos, distanciaKm: ruta.distance / 1000, duracionSeg: ruta.duration };
}

function gasolinerasEnRuta() {
  const puntos = ultimaRuta.puntos;
  // Caja envolvente de la ruta ampliada con el desvío, para prefiltar
  const margenLat = desvioKm / 110.57;
  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  puntos.forEach(p => {
    minLat = Math.min(minLat, p.lat); maxLat = Math.max(maxLat, p.lat);
    minLon = Math.min(minLon, p.lon); maxLon = Math.max(maxLon, p.lon);
  });
  const margenLon = desvioKm / (111.32 * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180));

  const colPrecio = tipoCombustible === "Diésel" ? "precio_diesel_num" : "precio_g95_num";

  const encontradas = [];
  datos.forEach(g => {
    if (Number.isNaN(g.lat_num) || Number.isNaN(g.lon_num)) return;
    if (g.lat_num < minLat - margenLat || g.lat_num > maxLat + margenLat) return;
    if (g.lon_num < minLon - margenLon || g.lon_num > maxLon + margenLon) return;

    let mejor = Infinity, kmEnRuta = 0;
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[i], b = puntos[i + 1];
      // Salto rápido: si el segmento está lejos en latitud, no puede acercarse
      if (Math.min(a.lat, b.lat) - margenLat > g.lat_num) continue;
      if (Math.max(a.lat, b.lat) + margenLat < g.lat_num) continue;
      const { distancia, fraccion } = distanciaASegmento(g.lat_num, g.lon_num, a, b);
      if (distancia < mejor) {
        mejor = distancia;
        kmEnRuta = a.km + fraccion * (b.km - a.km);
        if (mejor < 0.05) break;
      }
    }
    if (mejor <= desvioKm) {
      encontradas.push({ ...g, desvio: mejor, kmEnRuta });
    }
  });

  return encontradas.sort((a, b) => {
    const pa = Number.isFinite(a[colPrecio]) ? a[colPrecio] : Number.POSITIVE_INFINITY;
    const pb = Number.isFinite(b[colPrecio]) ? b[colPrecio] : Number.POSITIVE_INFINITY;
    if (pa !== pb) return pa - pb;
    return a.desvio - b.desvio;
  });
}

let mapa = null;
let capaRuta = null;
let marcadoresRuta = [];

function iconoPrecio(precio, destacada) {
  return L.divIcon({
    className: "marcador-precio con-precio" + (destacada ? " destacada" : ""),
    html: `<span>${precio}</span>`,
    iconSize: [64, 28],
    iconAnchor: [32, 14]
  });
}

function iconoPunto() {
  return L.divIcon({
    className: "marcador-punto",
    html: "<span></span>",
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

// Anticolisión ligera pastilla ↔ pastilla: la más barata siempre; el
// resto, por precio ascendente (la lista ya viene ordenada así), solo si
// su rectángulo no pisa ninguna pastilla ya puesta. NO se comprueba
// contra los puntos circulares: en una ruta densa toda pastilla tapa
// algún punto vecino y solo quedaba la más barata. Los puntos quedan
// por debajo por zIndexOffset, que basta para que no molesten.
function actualizarPastillasMapa() {
  if (!mapa || !marcadoresRuta.length) return;
  const colocadas = [];
  const ancho = 68, alto = 32; // pastilla 64×28 + ~4px de margen
  marcadoresRuta.forEach(m => {
    const p = mapa.latLngToContainerPoint(m.marker.getLatLng());
    const rect = { x1: p.x - ancho / 2, x2: p.x + ancho / 2, y1: p.y - alto / 2, y2: p.y + alto / 2 };
    const choca = colocadas.some(r => rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1);
    const mostrar = m.esMasBarata && !colocadas.length ? true : !choca;
    if (mostrar) colocadas.push(rect);
    if (m.conPrecio !== mostrar) {
      m.conPrecio = mostrar;
      m.marker.setIcon(mostrar ? iconoPrecio(m.precio, m.esMasBarata) : iconoPunto());
    }
    // Pastillas siempre por encima de los puntos; la más barata, la primera
    m.marker.setZIndexOffset(m.esMasBarata ? 2000 : (mostrar ? 1000 : 0));
  });
}

function pintarMapa(lista, precioMin, colPrecio) {
  const contenedor = $("mapa-ruta");
  if (typeof L === "undefined") { contenedor.classList.add("hidden"); return; }
  contenedor.classList.remove("hidden");

  if (!mapa) {
    mapa = L.map("mapa-ruta", { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(mapa);
    mapa.on("zoomend moveend", actualizarPastillasMapa);
  }
  if (capaRuta) capaRuta.remove();
  capaRuta = L.layerGroup().addTo(mapa);

  const puntos = ultimaRuta.puntos;
  const linea = L.polyline(puntos.map(p => [p.lat, p.lon]), {
    color: "#ef4444", weight: 5, opacity: 0.85, lineJoin: "round"
  }).addTo(capaRuta);
  L.polyline(puntos.map(p => [p.lat, p.lon]), {
    color: "#ffffff", weight: 9, opacity: 0.35, lineJoin: "round"
  }).addTo(capaRuta).bringToBack();

  const inicio = puntos[0], fin = puntos[puntos.length - 1];
  // Inicio/destino con el mismo punto oscuro discreto: el destino en
  // rojo se leía como una gasolinera suelta sin etiqueta.
  [inicio, fin].forEach((punto, i) => {
    L.circleMarker([punto.lat, punto.lon], {
      radius: 6, color: "#ffffff", weight: 2, fillColor: "#0f172a", fillOpacity: 1
    }).addTo(capaRuta).bindTooltip(
      escapeHtml((i === 0 ? ultimaRuta.origenNombre : ultimaRuta.destinoNombre) || ""),
      { direction: "top" });
  });

  marcadoresRuta = lista.map(g => {
    const precio = Number.isFinite(g[colPrecio])
      ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€" : "—";
    const esMasBarata = g[colPrecio] === precioMin;
    const marker = L.marker([g.lat_num, g.lon_num], { icon: iconoPunto(), zIndexOffset: esMasBarata ? 2000 : 0 })
      .addTo(capaRuta)
      .bindPopup(`<b>${escapeHtml(g["Rótulo"] || "")}</b> · ${escapeHtml(g["Municipio"] || "")}<br><span class="con-icono meta-icono">${iconoSvg("fuel", 14)}<span>${precio}</span></span><br><a href="https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}" target="_blank" rel="noopener noreferrer"><svg class="icono-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(t().navegar)}</span></a>`);
    return { marker, precio, esMasBarata, conPrecio: false };
  });

  mapa.fitBounds(linea.getBounds(), { padding: [30, 30] });
  setTimeout(() => { mapa.invalidateSize(); actualizarPastillasMapa(); }, 50);
}

function formatoDuracion(seg) {
  const h = Math.floor(seg / 3600);
  const m = Math.round((seg % 3600) / 60);
  return h > 0 ? h + " h " + String(m).padStart(2, "0") : m + " min";
}

// Cada tramo (pin/distancia y desvío) baja entero de línea:
// ni el ni el separador quedan colgados al final.
function formatearDetalleRuta(texto) {
  return texto.split(" · ").map((parte, i) => i === 0
    ? `<span class="nowrap con-icono meta-icono">${iconoSvg("pin", 14)}<span>${escapeHtml(parte).replace(/ /g, "\u00A0")}</span></span>`
    : `<span class="nowrap">${escapeHtml(parte).replace(/ /g, "\u00A0")}</span>`
  ).join("");
}

function etiquetaCombustible() {
  return tipoCombustible === "Diésel" ? (lang === "eu" ? "Diesel" : "Diésel") : "G95";
}

function actualizarBarraResumen() {
  if (!ultimaRuta) return;
  $("barra-resumen-texto").textContent =
    (ultimaRuta.origenNombre || "") + " → " + (ultimaRuta.destinoNombre || "") + " · " + etiquetaCombustible();
}

// Formulario abierto para configurar; con resultados se colapsa en la
// barra resumen para que mapa y primera tarjeta entren de un vistazo.
function mostrarFormularioRuta(abierto) {
  formularioRutaAbierto = abierto;
  $("bloque-formulario").classList.toggle("hidden", !abierto);
  const partidaRuta = $("barra-partida-ruta");
  if (partidaRuta) partidaRuta.classList.toggle("hidden", abierto || !hayResultadosRuta);
  $("barra-resumen").setAttribute("aria-expanded", String(abierto));
  $("btn-cancelar-ruta").classList.toggle("hidden", !(abierto && hayResultadosRuta));
  if (mapa) {
    setTimeout(() => { mapa.invalidateSize(); actualizarPastillasMapa(); }, 60);
  }
}

function pintarResultadosRuta(colapsar) {
  guardarEstado();
  const lista = gasolinerasEnRuta();

  resumenRuta.textContent = t().resumen
    .replace("{km}", Math.round(ultimaRuta.distanciaKm))
    .replace("{h}", formatoDuracion(ultimaRuta.duracionSeg))
    .replace("{n}", lista.length);
  $("contexto-ruta").classList.remove("hidden");
  hayResultadosRuta = true;
  actualizarBarraResumen();
  if (colapsar) mostrarFormularioRuta(false);
  else mostrarFormularioRuta(formularioRutaAbierto);
  const params = new URLSearchParams({
    origen: ultimaRuta.origenNombre || "",
    destino: ultimaRuta.destinoNombre || "",
    combustible: tipoCombustible === "Diésel" ? "diesel" : "g95"
  });
  history.replaceState(null, "", location.pathname + "?" + params.toString());
  try {
    localStorage.setItem("ultima_ruta_gasolineras", JSON.stringify({
      origen: ultimaRuta.origenNombre, destino: ultimaRuta.destinoNombre,
      combustible: tipoCombustible
    }));
  } catch (e) { /* silenciado */ }

  const colPrecio = tipoCombustible === "Diésel" ? "precio_diesel_num" : "precio_g95_num";
  const precioMin = lista.length
    ? Math.min(...lista.map(g => Number.isFinite(g[colPrecio]) ? g[colPrecio] : Infinity))
    : Infinity;
  // Ahorro frente a la media de la ruta, no frente a la más cara:
  // contra el máximo la cifra salía inflada.
  const preciosRuta = lista.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
  const precioMedio = preciosRuta.length
    ? preciosRuta.reduce((s, p) => s + p, 0) / preciosRuta.length
    : -Infinity;

  pintarMapa(lista, precioMin, colPrecio);

  if (!lista.length) {
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().sin_resultados)}</div>`;
    return;
  }

  const listaVisible = lista.slice(0, 50);
  resultadosRuta.innerHTML = listaVisible.map((g, idx) => {
    const diesel = Number.isFinite(g.precio_diesel_num) && g["Precio Gasoleo A"]
      ? `${escapeHtml(g["Precio Gasoleo A"])}\u00A0€` : "N/A";
    const g95 = Number.isFinite(g.precio_g95_num) && g["Precio Gasolina 95 E5"]
      ? `${escapeHtml(g["Precio Gasolina 95 E5"])}\u00A0€` : "N/A";
    const esMasBarata = g[colPrecio] === precioMin;
    const ahorro = Number.isFinite(g[colPrecio]) && precioMedio > g[colPrecio]
      ? ((precioMedio - g[colPrecio]) * 60).toFixed(2).replace(".", ",")
      : null;
    const detalle = t().desde_salida
      .replace("{km}", Math.round(g.kmEnRuta))
      .replace("{d}", g.desvio.toFixed(1).replace(".", ","));
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}`;

    const precioGrande = Number.isFinite(g[colPrecio])
      ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L"
      : "N/A";

    return `
      <article class="gasolinera-card${esMasBarata ? " destacada" : ""}">
        <div>
          <h3><span class="nombre-gas">${escapeHtml(g["Rótulo"] || "")}</span></h3>
          <p class="municipio meta-linea"><span>${escapeHtml(g["Municipio"] || "")}</span><span class="meta-detalle" data-desvio-idx="${idx}">${formatearDetalleRuta(detalle)}</span></p>
          <p class="otros-precios">${lang === "eu" ? "Diesel" : "Diésel"} ${diesel} · G95 ${g95}</p>
          ${ahorro ? `<p class="ahorro">${lang === "eu" ? `${ahorro} € aurrezten duzu betetze bakoitzean <span class="nowrap">(batez beste)</span>` : `Ahorras ${ahorro} € por repostaje <span class="nowrap">frente a la media</span>`}</p>` : ""}
        </div>
        <div class="col-precio">
          ${esMasBarata ? `<span class="badge-barata">${escapeHtml(t().mas_barata)}</span>` : `<span class="badge-hueco"></span>`}
          <div class="precio-grande">${precioGrande}</div>
          <a class="btn-navegar" href="${mapsUrl}" target="_blank" rel="noopener noreferrer"><svg class="icono-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(t().navegar)}</span></a>
        </div>
      </article>
    `;
  }).join("");

  // El desvío en km se sustituye por minutos extra en cuanto OSRM responde;
  // si OSRM falla, queda el desvío en km como hasta ahora.
  calcularDesviosMin(listaVisible);
}

function aplicarDesvioMin(idx, g, extraSeg) {
  const el = resultadosRuta.querySelector(`[data-desvio-idx="${idx}"]`);
  if (!el) return;
  const min = Math.round(extraSeg / 60);
  const plantilla = min === 0 ? t().desde_salida_sin : t().desde_salida_min;
  el.innerHTML = formatearDetalleRuta(plantilla
    .replace("{km}", Math.round(g.kmEnRuta))
    .replace("{min}", min));
}

// Minutos extra de trayecto al parar en cada gasolinera visible:
// (origen→gasolinera + gasolinera→destino) − ruta directa, con la tabla de OSRM.
async function calcularDesviosMin(listaVisible) {
  if (!ultimaRuta || !ultimaRuta.origenCoord || !ultimaRuta.destinoCoord) return;
  const token = ++tokenDesvio;
  const claveBase = (ultimaRuta.origenNombre || "") + "|" + (ultimaRuta.destinoNombre || "") + "|";
  const pendientes = [];
  listaVisible.forEach((g, idx) => {
    const clave = claveBase + g.lat_num.toFixed(5) + "," + g.lon_num.toFixed(5);
    if (cacheDesvioSeg.has(clave)) {
      aplicarDesvioMin(idx, g, cacheDesvioSeg.get(clave));
    } else {
      pendientes.push({ g, idx, clave });
    }
  });
  if (!pendientes.length) return;

  try {
    const o = ultimaRuta.origenCoord, d = ultimaRuta.destinoCoord;
    const coordsEst = pendientes.map(p => p.g.lon_num + "," + p.g.lat_num).join(";");
    const idxs = pendientes.map((_, i) => i + 1).join(";");
    const base = "https://router.project-osrm.org/table/v1/driving/";
    const urlIda = base + o.lon + "," + o.lat + ";" + coordsEst
      + "?sources=0&destinations=" + idxs + "&annotations=duration";
    const urlVuelta = base + d.lon + "," + d.lat + ";" + coordsEst
      + "?sources=" + idxs + "&destinations=0&annotations=duration";
    const [ida, vuelta] = await Promise.all([
      fetch(urlIda).then(r => { if (!r.ok) throw new Error("OSRM " + r.status); return r.json(); }),
      fetch(urlVuelta).then(r => { if (!r.ok) throw new Error("OSRM " + r.status); return r.json(); })
    ]);
    if (token !== tokenDesvio) return; // ya hay resultados más nuevos en pantalla
    pendientes.forEach((p, i) => {
      const tIda = ida.durations && ida.durations[0] ? ida.durations[0][i] : null;
      const tVuelta = vuelta.durations && vuelta.durations[i] ? vuelta.durations[i][0] : null;
      if (tIda == null || tVuelta == null) return;
      const extraSeg = Math.max(0, tIda + tVuelta - ultimaRuta.duracionSeg);
      cacheDesvioSeg.set(p.clave, extraSeg);
      aplicarDesvioMin(p.idx, p.g, extraSeg);
    });
  } catch (e) {
    // Sin respuesta de OSRM se queda el desvío en km ya pintado
  }
}

async function buscarRuta() {
  const muniOrigen = buscarMunicipioValido(inputOrigen.value);
  const muniDestino = buscarMunicipioValido(inputDestino.value);

  if (!muniOrigen || !muniDestino) {
    mostrarFormularioRuta(true);
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().elige_ambos)}</div>`;
    return;
  }
  if (muniOrigen === muniDestino) {
    mostrarFormularioRuta(true);
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().mismo_municipio)}</div>`;
    return;
  }

  inputOrigen.value = muniOrigen;
  inputDestino.value = muniDestino;
  ocultarSugerencias();
  $("contexto-ruta").classList.add("hidden");
  resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().cargando)}</div>`;

  try {
    const origen = obtenerCoordenadasMunicipio(muniOrigen);
    const destino = obtenerCoordenadasMunicipio(muniDestino);
    ultimaRuta = await obtenerRuta(origen, destino);
    ultimaRuta.origenNombre = muniOrigen;
    ultimaRuta.destinoNombre = muniDestino;
    ultimaRuta.origenCoord = origen;
    ultimaRuta.destinoCoord = destino;
    pintarResultadosRuta(true);
  } catch (e) {
    mostrarFormularioRuta(true);
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().error_ruta)}</div>`;
  }
}

async function cargarDatosRuta() {
  try {
    const res = await fetch("./precios_gasolineras.json?v=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("No se encuentra precios_gasolineras.json");
    const payload = await res.json();
    if (payload && payload.fecha_descarga) {
      fechaDescargaDatos = payload.fecha_descarga;
      pintarFechaDatos();
    }
    let lista = [];
    if (Array.isArray(payload)) lista = payload;
    else if (payload && Array.isArray(payload.datos)) lista = payload.datos;
    else if (payload && Array.isArray(payload.ListaEESSPrecio)) lista = payload.ListaEESSPrecio;
    else throw new Error("Formato JSON no reconocido");

    datos = lista.map(g => ({
      ...g,
      lat_num: normalizarNumero(g["Latitud"]),
      lon_num: normalizarNumero(g["Longitud (WGS84)"]),
      precio_diesel_num: normalizarNumero(g["Precio Gasoleo A"]),
      precio_g95_num: normalizarNumero(g["Precio Gasolina 95 E5"])
    }));
    municipios = [...new Set(datos.map(g => String(g["Municipio"] || "")).filter(Boolean))].sort();

    pintarChipsRuta();

    const params = new URLSearchParams(location.search);
    if (!params.get("origen") || !params.get("destino")) {
      try {
        const guardada = JSON.parse(localStorage.getItem("ultima_ruta_gasolineras") || "null");
        if (guardada && guardada.origen && guardada.destino) {
          params.set("origen", guardada.origen);
          params.set("destino", guardada.destino);
          params.set("combustible", guardada.combustible === "G95" ? "g95" : "diesel");
        }
      } catch (e) { /* silenciado */ }
    }
    if (params.get("origen") && params.get("destino")) {
      inputOrigen.value = params.get("origen");
      inputDestino.value = params.get("destino");
      if (params.get("combustible") === "g95") tipoCombustible = "G95";
      if (params.get("combustible") === "diesel") tipoCombustible = "Diésel";
      document.querySelectorAll(".fuel-btn").forEach(b =>
        b.classList.toggle("active", b.dataset.fuel === tipoCombustible));
      buscarRuta();
    } else if (!inputOrigen.value && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        let mejor = null;
        let mejorDist = Infinity;
        for (const g of datos) {
          if (Number.isNaN(g.lat_num) || Number.isNaN(g.lon_num)) continue;
          const d = (g.lat_num - latitude) ** 2 + (g.lon_num - longitude) ** 2;
          if (d < mejorDist) { mejorDist = d; mejor = g; }
        }
        if (mejor && !inputOrigen.value) inputOrigen.value = mejor["Municipio"] || "";
      }, () => { /* sin ubicación, se deja vacío */ }, { timeout: 8000 });
    }
  } catch (e) {
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().error_con)}</div>`;
  }
}

btnEu.addEventListener("click", () => { lang = "eu"; aplicarIdioma(); guardarEstado(); });
btnEs.addEventListener("click", () => { lang = "es"; aplicarIdioma(); guardarEstado(); });

inputOrigen.addEventListener("input", () => pintarSugerencias(inputOrigen, sugOrigen));
inputDestino.addEventListener("input", () => pintarSugerencias(inputDestino, sugDestino));

[[sugOrigen, inputOrigen], [sugDestino, inputDestino]].forEach(([contenedor, input]) => {
  contenedor.addEventListener("click", e => {
    const item = e.target.closest(".sugerencia-item");
    if (!item) return;
    input.value = item.dataset.value;
    ocultarSugerencias();
  });
});

$("btn-intercambiar").addEventListener("click", () => {
  const tmp = inputOrigen.value;
  inputOrigen.value = inputDestino.value;
  inputDestino.value = tmp;
  ocultarSugerencias();
});

$("btn-ruta").addEventListener("click", buscarRuta);
$("barra-resumen").addEventListener("click", () => mostrarFormularioRuta(true));
$("btn-cancelar-ruta").addEventListener("click", () => mostrarFormularioRuta(false));
[inputOrigen, inputDestino].forEach(input => {
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); buscarRuta(); }
  });
});

document.querySelectorAll(".fuel-btn").forEach(btn => {
  btn.classList.toggle("active", btn.dataset.fuel === tipoCombustible);
  btn.addEventListener("click", () => {
    tipoCombustible = btn.dataset.fuel;
    document.querySelectorAll(".fuel-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.fuel === tipoCombustible));
    if (ultimaRuta) pintarResultadosRuta(); else guardarEstado();
  });
});

document.addEventListener("click", e => {
  if (!e.target.closest(".autocomplete")) ocultarSugerencias();
});

aplicarIdioma();
cargarDatosRuta();

function pintarChipsRuta() {
  const contenedor = document.getElementById("chips-ruta");
  if (!contenedor) return;
  let guardada = null;
  try {
    guardada = JSON.parse(localStorage.getItem("ultima_ruta_gasolineras") || "null");
  } catch (e) { /* silenciado */ }
  if (!guardada || !guardada.origen || !guardada.destino) return;
  contenedor.classList.remove("hidden");
  contenedor.innerHTML = "";
  [[guardada.origen, guardada.destino], [guardada.destino, guardada.origen]].forEach(([o, d]) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip-ruta";
    chip.textContent = o + " → " + d;
    chip.addEventListener("click", () => {
      contenedor.querySelectorAll(".chip-ruta").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      inputOrigen.value = o;
      inputDestino.value = d;
      buscarRuta();
    });
    contenedor.appendChild(chip);
  });
}
