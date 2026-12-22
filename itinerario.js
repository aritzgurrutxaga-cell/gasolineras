const TRAD_RUTA = {
  eu: {
    tab_cerca: "Nire inguruan",
    tab_itinerario: "Ibilbidea",
    subtitulo: "Gasolindegi merkeenak bidean.",
    origen: "Jatorria",
    destino: "Helmuga",
    placeholder: "Bilatu...", placeholder_destino: "Nora zoaz?", quitar_destino: "Kendu helmuga eta itzuli ingurura", ultimo_trayecto: "Azken ibilbidea",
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
    resumen: "{km} km · {h} · {n} gasolind.", hasta_min: "≤ {min} min", desvio_maximo: "GEHIENEZKO DESBIDERATZEA", mismo_min: "Min. bera", sin_estaciones: "Estaziorik ez", sin_en_margen: "Ez dago gasolindegirik desbideratze-muga horretan.",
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
    placeholder: "Buscar...", placeholder_destino: "¿A dónde vas?", quitar_destino: "Quitar destino y volver a cerca de ti", ultimo_trayecto: "Último trayecto",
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
    resumen: "{km} km · {h} · {n} est.", hasta_min: "≤ {min} min", desvio_maximo: "DESVÍO MÁXIMO", mismo_min: "Mismo mín.", sin_estaciones: "Sin estaciones", sin_en_margen: "No hay gasolineras dentro de ese margen de desvío.",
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
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  car: '<path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11"/><path d="M4 11h16a1 1 0 0 1 1 1v5h-2.5"/><path d="M3 12v5h2.5"/><path d="M7.5 17h9"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>'
};
function iconoSvg(nombre, size) {
  return '<svg class="icono-svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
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
let margenDesvioMin = null; // escalón activo +2/+5/+10
let estadoRuta = null;
let tokenRenderRuta = 0;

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
  const fechaTxt = f.toLocaleDateString(lang === "eu" ? "eu-ES" : "es-ES", { day: "2-digit", month: "2-digit" });
  const horaTxt = f.toLocaleTimeString(lang === "eu" ? "eu-ES" : "es-ES", { hour: "2-digit", minute: "2-digit" });
  el.textContent = fechaTxt + " " + horaTxt;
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
  if (datos.length) pintarChipsRuta();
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

function convertirRutaOSRM(ruta) {
  const coords = ruta.geometry.coordinates;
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

function rutaClaramenteDistinta(candidata, principal) {
  const coords = candidata.geometry.coordinates;
  if (!coords || coords.length < 10) return false;
  const paso = Math.max(1, Math.floor(coords.length / 60));
  let muestras = 0, separadas = 0, maxima = 0;
  for (let i = 0; i < coords.length; i += paso) {
    const [lon, lat] = coords[i];
    let minima = Infinity;
    for (let j = 0; j < principal.puntos.length - 1; j += 2) {
      const d = distanciaASegmento(lat, lon, principal.puntos[j], principal.puntos[j + 1]).distancia;
      if (d < minima) minima = d;
      if (minima < 0.4) break;
    }
    muestras++;
    if (minima > 2.5) separadas++;
    if (minima > maxima) maxima = minima;
  }
  // Evita mostrar variantes cosméticas: el trazado debe separarse varios km
  // durante una parte apreciable del viaje, no solo en una salida o enlace.
  return muestras >= 8 && separadas >= Math.max(8, Math.ceil(muestras * 0.18)) && maxima >= 5;
}

async function obtenerRuta(origen, destino) {
  const url = "https://router.project-osrm.org/route/v1/driving/"
    + origen.lon + "," + origen.lat + ";" + destino.lon + "," + destino.lat
    + "?overview=full&geometries=geojson&alternatives=2";
  // Evitar que una petición a OSRM deje la interfaz cargando indefinidamente.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  let payload;
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("OSRM " + res.status);
    payload = await res.json();
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw new Error("Tiempo de espera agotado al calcular la ruta");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  if (!payload.routes || !payload.routes.length) throw new Error("Sin ruta");
  const rutasOSRM = payload.routes;
  const principal = convertirRutaOSRM(rutasOSRM[0]);
  const alternativas = rutasOSRM.slice(1)
    .filter(r => rutaClaramenteDistinta(r, principal))
    .slice(0, 2)
    .map(convertirRutaOSRM);
  return { ...principal, rutas: [principal, ...alternativas], indiceRuta: 0 };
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
let selectedStationId = null;
let isStationZoomed = false;
let btnVerRuta = null;
let tarjetaPromovidaRuta = false;
let limitesRutaCompleta = null;
let circuloSeleccionRuta = null;

function idEstacion(g) {
  return [g.lat_num.toFixed(5), g.lon_num.toFixed(5), g["Rótulo"] || "", g["Municipio"] || ""].join("|");
}

const DIRECCIONES_PASTILLA = [
  { nombre: "arriba", dx: 0, dy: -22, anchor: [32, 36] },
  { nombre: "abajo", dx: 0, dy: 22, anchor: [32, -8] },
  { nombre: "derecha", dx: 40, dy: 0, anchor: [-8, 14] },
  { nombre: "izquierda", dx: -40, dy: 0, anchor: [72, 14] }
];

function iconoPrecio(m, direccion) {
  const seleccionada = m.id === selectedStationId;
  const dir = DIRECCIONES_PASTILLA.find(d => d.nombre === direccion) || DIRECCIONES_PASTILLA[0];
  return L.divIcon({
    className: "marcador-precio con-precio" + (m.esMasBarata ? " destacada" : "") +
      (m.rank > 1 && m.rank <= 3 ? " top" : "") + (seleccionada ? " seleccionada" : "") + " dir-" + direccion,
    html: `<span>${m.precio}</span>`,
    iconSize: [64, 28],
    iconAnchor: dir.anchor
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

// Anticolisión pastilla ↔ pastilla probando 4 direcciones antes de
// descartar. Prioridad estricta: seleccionada (forzada), #1, #2, #3 y
// resto por precio. NO contra puntos circulares: quedan por debajo.
function actualizarPastillasMapa() {
  if (!mapa || !marcadoresRuta.length) return;
  if (!Number.isFinite(mapa.getZoom())) return;
  const colocadas = [];
  const ancho = 68, alto = 32;
  const tam = mapa.getSize();
  // La atribución Leaflet/OSM es obstáculo: ninguna pastilla encima.
  try {
    const atrib = mapa.getContainer().querySelector(".leaflet-control-attribution");
    if (atrib) {
      const cr = mapa.getContainer().getBoundingClientRect();
      const ar = atrib.getBoundingClientRect();
      colocadas.push({ id: "__atribucion", x1: ar.left - cr.left - 4, x2: ar.right - cr.left + 4, y1: ar.top - cr.top - 4, y2: ar.bottom - cr.top + 4 });
    }
  } catch (e) {}
  const prioridad = m => m.rank <= 3 ? m.rank : (m.id === selectedStationId ? 4 : 5);
  const orden = [...marcadoresRuta].sort((a, b) => prioridad(a) - prioridad(b) || a.rank - b.rank);
  orden.forEach(m => {
    // Tope duro: solo Top 3 del margen activo; la seleccionada siempre
    // se muestra. El resto, solo punto circular pulsable.
    const elegible = m.rank <= 3 || m.id === selectedStationId;
    if (!elegible) {
      if (m.firmaIcono !== "punto") { m.firmaIcono = "punto"; m.conPrecio = false; m.marker.setIcon(iconoPunto()); }
      m.marker.setZIndexOffset(0);
      return;
    }
    const p = mapa.latLngToContainerPoint(m.marker.getLatLng());
    let elegida = null;
    for (const dir of DIRECCIONES_PASTILLA) {
      const cx = p.x + dir.dx, cy = p.y + dir.dy;
      const rect = { x1: cx - ancho / 2, x2: cx + ancho / 2, y1: cy - alto / 2, y2: cy + alto / 2 };
      const dentro = rect.x1 >= 2 && rect.y1 >= 2 && rect.x2 <= tam.x - 2 && rect.y2 <= tam.y - 2;
      if (!dentro) continue;
      const choca = colocadas.some(r => r.id !== m.id && rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1);
      if (!choca) { elegida = { dir, rect }; break; }
    }
    const forzada = m.id === selectedStationId || m.rank <= 3;
    if (!elegida && forzada) {
      // Forzada (Top 3/seleccionada): dirección con menor solape,
      // para no montarse sobre la atribución ni otras pastillas.
      let mejorSolape = Infinity;
      for (const dir of DIRECCIONES_PASTILLA) {
        const cx = p.x + dir.dx, cy = p.y + dir.dy;
        const rect = { x1: cx - ancho / 2, x2: cx + ancho / 2, y1: cy - alto / 2, y2: cy + alto / 2 };
        if (!(rect.x1 >= 2 && rect.y1 >= 2 && rect.x2 <= tam.x - 2 && rect.y2 <= tam.y - 2)) continue;
        const solape = colocadas.filter(o => o.id !== m.id).reduce((s, o) => {
          const ox = Math.max(0, Math.min(rect.x2, o.x2) - Math.max(rect.x1, o.x1));
          const oy = Math.max(0, Math.min(rect.y2, o.y2) - Math.max(rect.y1, o.y1));
          return s + ox * oy;
        }, 0);
        if (solape < mejorSolape) { mejorSolape = solape; elegida = { dir, rect }; if (!solape) break; }
      }
      if (!elegida) {
        const dir = DIRECCIONES_PASTILLA[0];
        elegida = { dir, rect: { x1: p.x - ancho / 2, x2: p.x + ancho / 2, y1: p.y + dir.dy - alto / 2, y2: p.y + dir.dy + alto / 2 } };
      }
    }
    const mostrar = !!elegida;
    if (mostrar) colocadas.push({ ...elegida.rect, id: m.id });
    const firma = mostrar ? elegida.dir.nombre + "|" + (m.id === selectedStationId) + "|" + m.rank : "punto";
    if (m.firmaIcono !== firma) {
      m.firmaIcono = firma;
      m.conPrecio = mostrar;
      m.marker.setIcon(mostrar ? iconoPrecio(m, elegida.dir.nombre) : iconoPunto());
    }
    m.marker.setZIndexOffset(m.id === selectedStationId ? 3000 :
      (m.rank === 1 ? 2000 : (mostrar && m.rank <= 3 ? 1500 : (mostrar ? 1000 : 0))));
  });
  if (circuloSeleccionRuta) {
    const sel = marcadoresRuta.find(m => m.id === selectedStationId);
    if (sel) {
      circuloSeleccionRuta.setLatLng(sel.marker.getLatLng());
      circuloSeleccionRuta.setStyle({ opacity: 1, fillOpacity: 1 });
    } else {
      circuloSeleccionRuta.setStyle({ opacity: 0, fillOpacity: 0 });
    }
  }
}

function aplicarSeleccionTarjetasRuta() {
  resultadosRuta.querySelectorAll("[data-station-id]").forEach(card => {
    const activa = card.dataset.stationId === selectedStationId;
    card.classList.toggle("seleccionada", activa);
    card.setAttribute("aria-pressed", String(activa));
  });
}

// Promoción de la tarjeta seleccionada desde el mapa: sube a primera
// posición conservando el resto en su orden relativo (orden base en
// data-orden-base). Sin auto-scroll: mover el nodo no toca scrollY.
function registrarOrdenBaseRuta() {
  resultadosRuta.querySelectorAll("[data-station-id]").forEach((card, i) => {
    if (card.dataset.ordenBase === undefined) card.dataset.ordenBase = String(i);
  });
}
function restaurarOrdenTarjetasRuta() {
  registrarOrdenBaseRuta();
  [...resultadosRuta.querySelectorAll("[data-station-id]")]
    .sort((a, b) => Number(a.dataset.ordenBase) - Number(b.dataset.ordenBase))
    .forEach(card => resultadosRuta.appendChild(card));
}
function promocionarTarjetaSeleccionadaRuta() {
  if (!selectedStationId) return;
  registrarOrdenBaseRuta();
  restaurarOrdenTarjetasRuta();
  const card = [...resultadosRuta.querySelectorAll("[data-station-id]")]
    .find(c => c.dataset.stationId === selectedStationId);
  if (card) resultadosRuta.prepend(card);
}

function movimientoReducidoRuta() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
}
function actualizarBotonVerRuta() {
  if (!btnVerRuta) return;
  btnVerRuta.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg><span>' +
    (lang === "eu" ? "Ibilbidea ikusi" : "Ver ruta") + "</span>";
  btnVerRuta.classList.toggle("hidden", !isStationZoomed);
}
function asegurarBotonVerRuta() {
  if (!mapa) return;
  if (btnVerRuta && btnVerRuta.isConnected) { actualizarBotonVerRuta(); return; }
  btnVerRuta = document.createElement("button");
  btnVerRuta.type = "button";
  btnVerRuta.className = "btn-ver-zona hidden";
  btnVerRuta.addEventListener("click", e => {
    e.stopPropagation();
    selectedStationId = null;
    isStationZoomed = false;
    tarjetaPromovidaRuta = false;
    actualizarBotonVerRuta();
    restaurarOrdenTarjetasRuta();
    aplicarSeleccionTarjetasRuta();
    if (mapa && limitesRutaCompleta) {
      try { mapa.fitBounds(limitesRutaCompleta, { paddingTopLeft: [30, 30], paddingBottomRight: [30, 58], animate: !movimientoReducidoRuta(), duration: 0.35 }); } catch (err) {}
    }
    actualizarPastillasMapa();
  });
  if (typeof L !== "undefined" && L.DomEvent) {
    L.DomEvent.disableClickPropagation(btnVerRuta);
    L.DomEvent.disableScrollPropagation(btnVerRuta);
  }
  mapa.getContainer().appendChild(btnVerRuta);
  actualizarBotonVerRuta();
}

function zoomCercanoEstacionRuta(m) {
  if (!m || !mapa) return;
  isStationZoomed = true;
  asegurarBotonVerRuta();
  try {
    mapa.fitBounds(m.marker.getLatLng().toBounds(900), {
      // 900 m (no 1000): con la altura real del mapa y el padding,
      // 1000 m caería a z13; 900 m aterriza en z14 (~1 km de vista).
      maxZoom: 15, paddingTopLeft: [24, 40], paddingBottomRight: [24, 24],
      animate: !movimientoReducidoRuta(), duration: 0.35
    });
  } catch (e) {}
}
function seleccionarEstacionRuta(id, origen) {
  if (origen === "mapa" && selectedStationId === id && !isStationZoomed) {
    tarjetaPromovidaRuta = true;
    promocionarTarjetaSeleccionadaRuta();
    const m0 = marcadoresRuta.find(x => x.id === id);
    if (m0) zoomCercanoEstacionRuta(m0);
    return;
  }
  // Segundo clic en la misma estación: deselecciona (o recentra
  // arriba), nunca navega. Navegar es solo el botón explícito.
  selectedStationId = (selectedStationId === id) ? null : id;
  tarjetaPromovidaRuta = origen === "mapa" && !!selectedStationId;
  aplicarSeleccionTarjetasRuta();
  if (tarjetaPromovidaRuta) promocionarTarjetaSeleccionadaRuta();
  else restaurarOrdenTarjetasRuta();
  actualizarPastillasMapa();
  if (!selectedStationId) return;
  const m = marcadoresRuta.find(x => x.id === selectedStationId);
  if (origen === "tarjeta") {
    const contenedor = $("mapa-ruta");
    if (contenedor) {
      const rect = contenedor.getBoundingClientRect();
      const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      if (rect.top < 0 || visible < rect.height / 2) {
        window.scrollTo({ top: window.scrollY + rect.top - 8, behavior: "smooth" });
      }
    }
  }
  if (m && mapa && origen === "mapa") {
    zoomCercanoEstacionRuta(m);
  } else if (m && mapa) {
    try { mapa.panTo(m.marker.getLatLng(), { animate: !movimientoReducidoRuta() }); } catch (e) {}
  }
  // Sin auto-scroll al seleccionar desde el mapa: la página no se mueve.
}

function seleccionarRutaAlternativa(indice) {
  if (!ultimaRuta || !ultimaRuta.rutas || !ultimaRuta.rutas[indice] || indice === ultimaRuta.indiceRuta) return;
  const rutas = ultimaRuta.rutas;
  const datosRuta = rutas[indice];
  ultimaRuta.puntos = datosRuta.puntos;
  ultimaRuta.distanciaKm = datosRuta.distanciaKm;
  ultimaRuta.duracionSeg = datosRuta.duracionSeg;
  ultimaRuta.indiceRuta = indice;
  selectedStationId = null;
  tarjetaPromovidaRuta = false;
  isStationZoomed = false;
  pintarResultadosRuta();
}

function pintarSelectorRutas() {
  const cont = $("selector-rutas-alternativas");
  if (!cont || !ultimaRuta) return;
  const rutas = ultimaRuta.rutas || [ultimaRuta];
  cont.classList.toggle("hidden", rutas.length < 2);
  if (rutas.length < 2) { cont.innerHTML = ""; return; }
  cont.innerHTML = rutas.map((ruta, idx) => {
    const activa = idx === (ultimaRuta.indiceRuta || 0);
    const nombre = idx === 0 ? (lang === "eu" ? "Nagusia" : "Principal") : (lang === "eu" ? "Alternatiba " : "Alternativa ") + idx;
    const deltaKm = Math.round(ruta.distanciaKm - rutas[0].distanciaKm);
    const deltaMin = Math.round((ruta.duracionSeg - rutas[0].duracionSeg) / 60);
    const detalle = idx === 0 ? Math.round(ruta.distanciaKm) + " km · " + formatoDuracion(ruta.duracionSeg)
      : (deltaKm >= 0 ? "+" : "") + deltaKm + " km · " + (deltaMin >= 0 ? "+" : "") + deltaMin + " min";
    return '<button type="button" class="ruta-opcion' + (activa ? ' activa' : '') + '" data-ruta="' + idx + '" aria-pressed="' + activa + '"><span class="ruta-opcion-color ' + (idx === (ultimaRuta.indiceRuta || 0) ? 'seleccionada' : 'alternativa') + '"></span><span class="ruta-opcion-texto"><strong>' + nombre + '</strong><small>' + detalle + '</small></span></button>';
  }).join("");
  cont.querySelectorAll("[data-ruta]").forEach(btn => btn.addEventListener("click", () => seleccionarRutaAlternativa(Number(btn.dataset.ruta))));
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

  const rutas = ultimaRuta.rutas || [ultimaRuta];
  let linea = null;
  rutas.forEach((ruta, idx) => {
    const activa = idx === (ultimaRuta.indiceRuta || 0);
    const puntosRuta = ruta.puntos.map(p => [p.lat, p.lon]);
    const trazo = L.polyline(puntosRuta, {
      color: activa ? "#ef4444" : "#2563eb",
      weight: activa ? 5 : 4, opacity: activa ? 0.9 : 0.72,
      dashArray: activa ? null : "8 7", lineJoin: "round"
    }).addTo(capaRuta);
    if (activa) linea = trazo;
  });
  const puntos = ultimaRuta.puntos;
  pintarSelectorRutas();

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

  marcadoresRuta = lista.map((g, idx) => {
    const precio = Number.isFinite(g[colPrecio])
      ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€" : "—";
    const esMasBarata = g[colPrecio] === precioMin;
    const id = idEstacion(g);
    const marker = L.marker([g.lat_num, g.lon_num], { icon: iconoPunto(), zIndexOffset: esMasBarata ? 2000 : 0 })
      .addTo(capaRuta)
      .on("click", () => seleccionarEstacionRuta(id, "mapa"));
    return { marker, precio, esMasBarata, conPrecio: false, id, rank: idx + 1, firmaIcono: "punto",
      nombre: g["Rótulo"] || "", municipio: g["Municipio"] || "",
      precioL: Number.isFinite(g[colPrecio]) ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L" : "—",
      kmEnRuta: g.kmEnRuta, desvioMin: g.desvioMin,
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}` };
  });

  circuloSeleccionRuta = L.circleMarker([inicio.lat, inicio.lon], {
    radius: 8, color: "#1f2937", weight: 2.5, fillColor: "#ffffff",
    fillOpacity: 0, opacity: 0, interactive: false
  }).addTo(capaRuta);
  limitesRutaCompleta = L.latLngBounds([]);
  rutas.forEach(ruta => ruta.puntos.forEach(p => limitesRutaCompleta.extend([p.lat, p.lon])));
  asegurarBotonVerRuta();
  if (!isStationZoomed) mapa.fitBounds(limitesRutaCompleta, { paddingTopLeft: [30, 30], paddingBottomRight: [30, 58] });
  actualizarPastillasMapa();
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
  return texto.split(" · ").map((parte, i) => {
    if (i === 0) return `<span class="nowrap con-icono meta-icono">${iconoSvg("pin", 14)}<span>${escapeHtml(parte).replace(/ /g, "\u00A0")}</span></span>`;
    const m = parte.match(/^(.*?)(\+?\d+\smin)(.*)$/);
    const contenido = m
      ? `${m[1] ? `<span class="meta-desvio-resto">${escapeHtml(m[1].trim()).replace(/ /g, "\u00A0")}</span>\u00A0` : ""}<strong class="meta-desvio-valor">${escapeHtml(m[2]).replace(/ /g, "\u00A0")}</strong>${m[3] ? `\u00A0<span class="meta-desvio-resto">${escapeHtml(m[3].trim()).replace(/ /g, "\u00A0")}</span>` : ""}`
      : `<span class="meta-desvio-resto">${escapeHtml(parte).replace(/ /g, "\u00A0")}</span>`;
    return `<span class="nowrap con-icono meta-desvio">${iconoSvg("route", 14)}<span class="meta-desvio-texto">${contenido}</span></span>`;
  }).join("");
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
  const esc = $("escalones-ruta");
  if (esc) esc.classList.toggle("hidden", abierto || !hayResultadosRuta);
  const etq = $("etiqueta-desvio-maximo");
  if (etq) { etq.textContent = t().desvio_maximo; etq.classList.toggle("hidden", abierto || !hayResultadosRuta); }
  if (mapa) {
    setTimeout(() => { mapa.invalidateSize(); actualizarPastillasMapa(); }, 60);
  }
}


function fechaTextoRuta() {
  if (!fechaDescargaDatos) return "";
  const f = new Date(fechaDescargaDatos);
  if (Number.isNaN(f.getTime())) return "";
  const fechaTxt = f.toLocaleDateString(lang === "eu" ? "eu-ES" : "es-ES", { day: "2-digit", month: "2-digit" });
  const horaTxt = f.toLocaleTimeString(lang === "eu" ? "eu-ES" : "es-ES", { hour: "2-digit", minute: "2-digit" });
  return fechaTxt + " " + horaTxt;
}

// Minutos extra TOTALES de desvío por gasolinera:
// (origen→gasolinera + gasolinera→destino) − ruta directa (OSRM table).
// Se calcula para todo el corredor (5 km en recta junto a la ruta) en
// tandas, con caché por ruta. Devuelve Map id -> entero redondeado, el
// MISMO entero que se pinta (+X min) y que filtra los escalones.
async function obtenerDesviosMin(lista) {
  const resultado = new Map();
  if (!ultimaRuta || !ultimaRuta.origenCoord || !ultimaRuta.destinoCoord) return resultado;
  const claveBase = (ultimaRuta.origenNombre || "") + "|" + (ultimaRuta.destinoNombre || "") + "|";
  const pendientes = [];
  lista.forEach(g => {
    const clave = claveBase + g.lat_num.toFixed(5) + "," + g.lon_num.toFixed(5);
    if (cacheDesvioSeg.has(clave)) resultado.set(idEstacion(g), Math.round(cacheDesvioSeg.get(clave) / 60));
    else pendientes.push({ g, clave });
  });
  const o = ultimaRuta.origenCoord, d = ultimaRuta.destinoCoord;
  const tandas = [];
  for (let i = 0; i < pendientes.length; i += 60) tandas.push(pendientes.slice(i, i + 60));
  await Promise.all(tandas.map(async tanda => {
    try {
      const coordsEst = tanda.map(p => p.g.lon_num + "," + p.g.lat_num).join(";");
      const idxs = tanda.map((_, i) => i + 1).join(";");
      const base = "https://router.project-osrm.org/table/v1/driving/";
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const [ida, vuelta] = await Promise.all([
        fetch(base + o.lon + "," + o.lat + ";" + coordsEst + "?sources=0&destinations=" + idxs + "&annotations=duration", { signal: ctrl.signal }).then(r => { if (!r.ok) throw new Error("OSRM " + r.status); return r.json(); }),
        fetch(base + d.lon + "," + d.lat + ";" + coordsEst + "?sources=" + idxs + "&destinations=0&annotations=duration", { signal: ctrl.signal }).then(r => { if (!r.ok) throw new Error("OSRM " + r.status); return r.json(); })
      ]);
      clearTimeout(timer);
      tanda.forEach((p, i) => {
        const tIda = ida.durations && ida.durations[0] ? ida.durations[0][i] : null;
        const tVuelta = vuelta.durations && vuelta.durations[i] ? vuelta.durations[i][0] : null;
        if (tIda == null || tVuelta == null) return;
        const extraSeg = Math.max(0, tIda + tVuelta - ultimaRuta.duracionSeg);
        cacheDesvioSeg.set(p.clave, extraSeg);
        resultado.set(idEstacion(p.g), Math.round(extraSeg / 60));
      });
    } catch (e) { /* tanda caída: esas quedan sin minuto y fuera de escalones */ }
  }));
  return resultado;
}

function pintarEscalonesRuta() {
  const cont = $("escalones-ruta");
  if (!cont || !estadoRuta) return;
  cont.innerHTML = estadoRuta.escalones.map(e => {
    const activa = e.min === margenDesvioMin;
    const atenuada = !e.ganadora || !e.mejora;
    let cuerpo;
    if (!e.ganadora) {
      cuerpo = `<span class="anillo-nota">${escapeHtml(t().sin_estaciones)}</span>`;
    } else if (!e.mejora) {
      cuerpo = `<span class="anillo-nota">${escapeHtml(t().mismo_min)}</span><span class="anillo-precio anillo-precio-gris">${e.precio.toFixed(3).replace(".", ",")}\u00A0€</span>`;
    } else {
      cuerpo = `<span class="anillo-precio">${e.precio.toFixed(3).replace(".", ",")}\u00A0€</span><span class="anillo-detalle">km ${Math.round(e.ganadora.kmEnRuta)} · +${e.desvioMin} min</span>`;
    }
    const titulo = t().hasta_min.replace("{min}", e.min);
    return `<button type="button" class="anillo-card${activa ? " activa" : ""}${atenuada ? " atenuada" : ""}" data-escalon="${e.min}" aria-pressed="${activa}"><span class="anillo-titulo">${escapeHtml(titulo)}</span>${cuerpo}</button>`;
  }).join("");
  cont.classList.toggle("hidden", formularioRutaAbierto || !hayResultadosRuta);
  const etq = $("etiqueta-desvio-maximo");
  if (etq) { etq.textContent = t().desvio_maximo; etq.classList.toggle("hidden", formularioRutaAbierto || !hayResultadosRuta); }
  cont.querySelectorAll("[data-escalon]").forEach(btn => {
    btn.addEventListener("click", () => {
      margenDesvioMin = Number(btn.dataset.escalon);
      isStationZoomed = false; actualizarBotonVerRuta();
      pintarResultadosRuta();
    });
  });
}

async function pintarResultadosRuta(colapsar, resetMargen) {
  guardarEstado();
  const token = ++tokenRenderRuta;
  const lista = gasolinerasEnRuta();
  const colPrecio = tipoCombustible === "Diésel" ? "precio_diesel_num" : "precio_g95_num";
  const desvios = await obtenerDesviosMin(lista);
  if (token !== tokenRenderRuta) return;
  const conMin = lista.map(g => ({ ...g, desvioMin: desvios.has(idEstacion(g)) ? desvios.get(idEstacion(g)) : null }));
  const escalones = [2, 5, 10].map(min => {
    const ganadora = conMin.find(g => g.desvioMin !== null && g.desvioMin <= min && Number.isFinite(g[colPrecio])) || null;
    return { min, ganadora, precio: ganadora ? ganadora[colPrecio] : null, desvioMin: ganadora ? ganadora.desvioMin : null, mejora: true };
  });
  escalones.forEach((e, i) => {
    if (i === 0) { e.mejora = !!e.ganadora; return; }
    const prev = [...escalones.slice(0, i)].reverse().find(x => x.ganadora);
    e.mejora = !!e.ganadora && (!prev || e.precio < prev.precio);
  });
  if (resetMargen || margenDesvioMin === null) {
    const primero = escalones.find(e => e.ganadora);
    margenDesvioMin = primero ? primero.min : 10;
  }
  estadoRuta = { lista: conMin, colPrecio, escalones };
  const filtrada = conMin.filter(g => g.desvioMin !== null && g.desvioMin <= margenDesvioMin);

  resumenRuta.textContent = t().resumen
    .replace("{km}", Math.round(ultimaRuta.distanciaKm))
    .replace("{h}", formatoDuracion(ultimaRuta.duracionSeg))
    .replace("{n}", filtrada.length);
  const fechaEl = $("fecha-datos-ruta");
  if (fechaEl) fechaEl.textContent = fechaTextoRuta();
  $("contexto-ruta").classList.remove("hidden");
  hayResultadosRuta = true;
  actualizarBarraResumen();
  if (colapsar) mostrarFormularioRuta(false);
  else mostrarFormularioRuta(formularioRutaAbierto);
  pintarEscalonesRuta();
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

  const precioMin = filtrada.length
    ? Math.min(...filtrada.map(g => Number.isFinite(g[colPrecio]) ? g[colPrecio] : Infinity))
    : Infinity;
  // Ahorro frente a la media de toda la ruta (corredor completo), no
  // del escalón, para que no baile al cambiar de margen.
  const preciosRuta = lista.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
  const precioMedio = preciosRuta.length
    ? preciosRuta.reduce((s, p) => s + p, 0) / preciosRuta.length
    : -Infinity;

  if (selectedStationId && !filtrada.some(g => idEstacion(g) === selectedStationId)) {
    selectedStationId = null;
    tarjetaPromovidaRuta = false;
  }
  pintarMapa(filtrada, precioMin, colPrecio);

  if (!filtrada.length) {
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().sin_en_margen)}</div>`;
    return;
  }

  const listaVisible = filtrada.slice(0, 50);
  resultadosRuta.innerHTML = listaVisible.map((g, idx) => {
    const diesel = Number.isFinite(g.precio_diesel_num) && g["Precio Gasoleo A"]
      ? `${escapeHtml(g["Precio Gasoleo A"])}\u00A0€` : "N/A";
    const g95 = Number.isFinite(g.precio_g95_num) && g["Precio Gasolina 95 E5"]
      ? `${escapeHtml(g["Precio Gasolina 95 E5"])}\u00A0€` : "N/A";
    const esMasBarata = g[colPrecio] === precioMin;
    const ahorro = Number.isFinite(g[colPrecio]) && precioMedio > g[colPrecio]
      ? ((precioMedio - g[colPrecio]) * 60).toFixed(2).replace(".", ",")
      : null;
    const plantilla = g.desvioMin === 0 ? t().desde_salida_sin : t().desde_salida_min;
    const detalle = plantilla
      .replace("{km}", Math.round(g.kmEnRuta))
      .replace("{min}", g.desvioMin);
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}`;
    const precioGrande = Number.isFinite(g[colPrecio])
      ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L"
      : "N/A";
    return `
      <article class="gasolinera-card${esMasBarata ? " destacada" : ""}${idEstacion(g) === selectedStationId ? " seleccionada" : ""}" data-station-id="${escapeHtml(idEstacion(g))}" tabindex="0" aria-pressed="${idEstacion(g) === selectedStationId}">
        <div>
          <h3><span class="nombre-gas">${escapeHtml(g["Rótulo"] || "")}</span></h3>
          <p class="municipio meta-linea"><span>${escapeHtml(g["Municipio"] || "")}</span><span class="meta-detalle">${formatearDetalleRuta(detalle)}</span></p>
          <p class="otros-precios">${lang === "eu" ? "Diesel" : "Diésel"} ${diesel} · G95 ${g95}</p>
          ${ahorro ? `<p class="ahorro">${lang === "eu" ? `${ahorro} € aurrezten duzu<br><span class="nowrap ahorro-l2">betetze bakoitzean (batez beste)</span>` : `Ahorras ${ahorro} €<br><span class="nowrap ahorro-l2">por repostaje frente a la media</span>`}</p>` : ""}
        </div>
        <div class="col-precio">
          ${esMasBarata ? `<span class="badge-barata">${escapeHtml(t().mas_barata)}</span>` : `<span class="badge-hueco"></span>`}
          <div class="precio-grande">${precioGrande}</div>
          <a class="btn-navegar" href="${mapsUrl}" target="_blank" rel="noopener noreferrer"><svg class="icono-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(t().navegar)}</span></a>
        </div>
      </article>
    `;
  }).join("");
  if (tarjetaPromovidaRuta && selectedStationId) promocionarTarjetaSeleccionadaRuta();
}

async function buscarRuta() {
  isStationZoomed = false; actualizarBotonVerRuta();
  tarjetaPromovidaRuta = false;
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
  const escCarga = $("escalones-ruta"); if (escCarga) escCarga.classList.add("hidden");
  const etqCarga = $("etiqueta-desvio-maximo"); if (etqCarga) etqCarga.classList.add("hidden");
  resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().cargando)}</div>`;

  try {
    const origen = obtenerCoordenadasMunicipio(muniOrigen);
    const destino = obtenerCoordenadasMunicipio(muniDestino);
    ultimaRuta = await obtenerRuta(origen, destino);
    ultimaRuta.origenNombre = muniOrigen;
    ultimaRuta.destinoNombre = muniDestino;
    ultimaRuta.origenCoord = origen;
    ultimaRuta.destinoCoord = destino;
    pintarResultadosRuta(true, true);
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
    // Sin destino en la URL NO se auto-lanza el último trayecto:
    // queda como chip clicable arriba del formulario (pintarChipsRuta).
    if (params.get("origen") && params.get("destino")) {
      inputOrigen.value = params.get("origen");
      inputDestino.value = params.get("destino");
      if (params.get("combustible") === "g95") tipoCombustible = "G95";
      if (params.get("combustible") === "diesel") tipoCombustible = "Diésel";
      document.querySelectorAll(".fuel-btn").forEach(b =>
        b.classList.toggle("active", b.dataset.fuel === tipoCombustible));
      buscarRuta();
    } else {
      if (params.get("origen")) inputOrigen.value = params.get("origen");
      if (params.get("combustible") === "g95") tipoCombustible = "G95";
      if (params.get("combustible") === "diesel") tipoCombustible = "Diésel";
      document.querySelectorAll(".fuel-btn").forEach(b =>
        b.classList.toggle("active", b.dataset.fuel === tipoCombustible));
      inputDestino.value = "";
      setTimeout(() => { try { inputDestino.focus({ preventScroll: true }); } catch (e) { inputDestino.focus(); } }, 80);
      if (!inputOrigen.value && navigator.geolocation) {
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
    }
  } catch (e) {
    resultadosRuta.innerHTML = `<div class="mensaje">${escapeHtml(t().error_con)}</div>`;
  }
}

resultadosRuta.addEventListener("click", e => {
  if (e.target.closest(".btn-navegar")) { e.stopPropagation(); return; }
  const card = e.target.closest("[data-station-id]");
  if (card) seleccionarEstacionRuta(card.dataset.stationId, "tarjeta");
});
resultadosRuta.addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest("[data-station-id]");
  if (card && !e.target.closest(".btn-navegar")) {
    e.preventDefault();
    seleccionarEstacionRuta(card.dataset.stationId, "tarjeta");
  }
});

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
    isStationZoomed = false; actualizarBotonVerRuta();
    if (ultimaRuta) pintarResultadosRuta(false, true); else guardarEstado();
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
  const valida = guardada && typeof guardada.origen === "string" && typeof guardada.destino === "string"
    && guardada.origen.trim() && guardada.destino.trim()
    && normalizarTexto(guardada.origen) !== normalizarTexto(guardada.destino);
  contenedor.innerHTML = "";
  if (!valida) { contenedor.classList.add("hidden"); return; }
  contenedor.classList.remove("hidden");
  // Último trayecto primero, visible pero NO seleccionado ni lanzado;
  // la inversa va como ruta rápida. Sin duplicados.
  const vistos = new Set();
  [[guardada.origen, guardada.destino, true], [guardada.destino, guardada.origen, false]].forEach(([o, d, esUltimo]) => {
    const clave = normalizarTexto(o) + "→" + normalizarTexto(d);
    if (vistos.has(clave)) return;
    vistos.add(clave);
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip-ruta" + (esUltimo ? " chip-ultimo" : "");
    if (esUltimo) {
      chip.title = t().ultimo_trayecto;
      chip.setAttribute("aria-label", t().ultimo_trayecto + ": " + o + " → " + d);
      chip.innerHTML = iconoSvg("reloj", 14) + "<span>" + escapeHtml(t().ultimo_trayecto) + " · " + escapeHtml(o) + " → " + escapeHtml(d) + "</span>";
    } else {
      chip.textContent = o + " → " + d;
    }
    chip.addEventListener("click", () => {
      contenedor.querySelectorAll(".chip-ruta").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      inputOrigen.value = o;
      inputDestino.value = d;
      buscarRuta(); // con el combustible activo actual
    });
    contenedor.appendChild(chip);
  });
}
