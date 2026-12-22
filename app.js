const TRAD = {
  eu: {
    subtitulo: "Gasolindegirik merkeenak zure inguruan",
    placeholder_ubicacion: "Non zaude?", btn_buscar_cerca: "Inguruan bilatu", divisor_viaje: "Bidaiara zoaz?", anadir_destino: "+ Helmuga gehitu (bidean)", mas_ruta: "+ Helmuga gehitu", cerca_de_ti: "Inguruan",
    btn_inicio: "Erakutsi gasolindegiak",
    btn_inicio_sub: "Gomendagarria da kokapena onartzea bilatzeko",
    localizando: "⏳ Kokapena bilatzen...",
    localizando_countdown: "⏳ Kokapena bilatzen... {s} segundo",
    localizando_countdown_plural: "⏳ Kokapena bilatzen... {s} segundo",
    escribe_muni: "Idatzi zure udalerria:",
    placeholder: "Bilatu...",
    btn_confirmar: "Bilatu",
    editar: "Aldatu", cancelar: "Utzi", buscar: "Bilatu", tu_zona: "Zure eremua",
    hasta_km: "{km} km arte", mismo_min: "Min. bera", sin_estaciones: "Estaziorik ez",
    titulo_buscar: "Bilatu",
    titulo_resultados: "{m} inguruko emaitzak",
    seleccione_municipio: "Hautatu udalerri bat.",
    error_con: "Konexio errorea.",
    navegar: "Nabigatu",
    distancia_fmt: "{d} km-ra",
    distancia_m_fmt: "{d} m-ra",
    minutos_fmt: "{min} min autoz",
    calculando_distancias: "⏳ Errepideko distantziak kalkulatzen...",
    sin_resultados: "Ez da gasolindegirik aurkitu hautatutako erradioan.",
    municipio_no_valido: "Aukeratu zerrendako udalerri bat.",
    ubicacion_no_disponible: "Ezin izan da kokapena lortu. Bilatu udalerria eskuz.",
    pwa_desc: "Instalatu aplikazioa esperientzia hobea izateko.",
    pwa_desc_ios: "Ukitu Partekatu ikonoa eta hautatu 'Gehitu hasierako pantailan' aplikazioa instalatzeko.",
    pwa_btn: "Instalatu",
    tab_cerca: "Nire inguruan",
    tab_itinerario: "Ibilbidea",
    pie_telegram: "🔔 Telegram alertak",
    pie_precios: "Prezioak udalerrika",
    pie_privacidad: "Pribatutasuna eta cookieak"
  },
  es: {
    subtitulo: "Las gasolineras más baratas cerca de ti",
    placeholder_ubicacion: "¿Dónde estás?", btn_buscar_cerca: "Buscar cerca de mí", divisor_viaje: "¿Sales de viaje?", anadir_destino: "+ Añadir destino (en ruta)", mas_ruta: "+ Añadir destino", cerca_de_ti: "Cerca de ti",
    btn_inicio: "Mostrar gasolineras",
    btn_inicio_sub: "Es recomendable permitir la ubicación para buscar",
    localizando: "⏳ Localizando...",
    localizando_countdown: "⏳ Localizando... {s} segundo",
    localizando_countdown_plural: "⏳ Localizando... {s} segundos",
    escribe_muni: "Escribe tu municipio:",
    placeholder: "Buscar...",
    btn_confirmar: "Buscar",
    editar: "Editar", cancelar: "Cancelar", buscar: "Buscar", tu_zona: "Tu zona",
    hasta_km: "Hasta {km} km", mismo_min: "Mismo mín.", sin_estaciones: "Sin estaciones",
    titulo_buscar: "Buscar",
    titulo_resultados: "Resultados cerca de {m}",
    seleccione_municipio: "Seleccione un municipio.",
    error_con: "Error de conexión.",
    navegar: "Navegar",
    distancia_fmt: "A {d} km",
    distancia_m_fmt: "A {d} m",
    minutos_fmt: "{min} min en coche",
    calculando_distancias: "⏳ Calculando distancias por carretera...",
    sin_resultados: "No se han encontrado gasolineras en el radio seleccionado.",
    municipio_no_valido: "Selecciona un municipio de la lista.",
    ubicacion_no_disponible: "No se ha podido obtener la ubicación. Busca el municipio manualmente.",
    pwa_desc: "Instala la aplicación para una mejor experiencia.",
    pwa_desc_ios: "Toca el icono de Compartir y selecciona Añadir a la pantalla de inicio para instalar la app.",
    pwa_btn: "Instalar",
    tab_cerca: "Cerca de mí",
    tab_itinerario: "Itinerario",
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
  return '<svg class="icono-svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
}

let datos = [];
let municipios = [];

let lang = "es";
let tipoCombustible = "Diésel";
let radioKm = 5;

try {
  const savedLang = localStorage.getItem("lang_gasolineras");
  if (savedLang === "eu" || savedLang === "es") {
    lang = savedLang;
  }
  tipoCombustible = localStorage.getItem("comb_gasolineras") || "Diésel";
  // El radio arranca siempre en 5 km; no se restaura el último elegido.
} catch (e) {
  console.warn("El acceso a localStorage está restringido.");
}

let latRef = null;
let lonRef = null;
let muniRef = null;
let origenGPS = false;
let hayResultadosCerca = false;
let formularioCercaAbierto = true;
let estadoCerca = null; // {lista20, colPrecio, precioMedio, anillos}
let mapaCerca = null;
let capaCerca = null;
let marcadoresCerca = [];
let selectedStationId = null;
let isStationZoomed = false;
let btnVerZona = null;
let tarjetaPromovidaCerca = false;
let circuloSeleccionCerca = null;
let etiquetasAnillo = [];
// Minutos y km por carretera ya calculados con OSRM, por referencia y gasolinera
const cacheMinutosSeg = new Map();
let tokenMinutos = 0;
let intervaloCuentaAtras = null;

const pantallaInicio = document.getElementById("pantalla-inicio");
const pantallaLocalizando = document.getElementById("pantalla-localizando");
const pantallaManual = document.getElementById("pantalla-manual");
const pantallaResultados = document.getElementById("pantalla-resultados");

const btnEu = document.getElementById("btn-eu");
const btnEs = document.getElementById("btn-es");
const subtitulo = document.getElementById("subtitulo");
const btnUbicacion = document.getElementById("btn-ubicacion");
const btnUbicacionText = document.getElementById("btn-ubicacion-text");
const btnUbicacionSub = document.getElementById("btn-ubicacion-sub");
const textoLocalizando = document.getElementById("texto-localizando");
const textoMunicipio = document.getElementById("texto-municipio");

const inputMunicipio = document.getElementById("input-municipio");
const sugerenciasMunicipio = document.getElementById("sugerencias-municipio");
const btnConfirmar = document.getElementById("btn-confirmar");

const tituloBuscar = document.getElementById("titulo-buscar");
const tituloResultados = document.getElementById("titulo-resultados");
const inputMunicipioAjustes = document.getElementById("input-municipio-ajustes");
const btnClearMuni = document.getElementById("btn-clear-muni");
const sugerenciasMunicipioAjustes = document.getElementById("sugerencias-municipio-ajustes");
const resultados = document.getElementById("resultados");
const barraResumenCerca = document.getElementById("barra-resumen-cerca");
const bloqueFormularioCerca = document.getElementById("bloque-formulario-cerca");
const anillosCerca = document.getElementById("anillos-cerca");
const mapaCercaEl = document.getElementById("mapa-cerca");
const btnBuscarAjustes = document.getElementById("btn-buscar-ajustes");
const btnCancelarCerca = document.getElementById("btn-cancelar-cerca");

const pwaBanner = document.getElementById("pwa-banner");
const pwaInstallBtn = document.getElementById("pwa-install-btn");
const pwaCloseBtn = document.getElementById("pwa-close-btn");
const pwaInstruction = document.getElementById("pwa-instruction");

function t() {
  return TRAD[lang];
}

// Función 100% blindada dividiendo las cadenas. 
// Esto evita que ningún procesador rompa el código JavaScript.
function escapeHtml(valor) {
  if (valor == null) return "";
  return String(valor)
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;")
    .replace(/'/g, "&" + "#39;");
}

function mostrarPantalla(nombre) {
  pantallaInicio.classList.add("hidden");
  pantallaLocalizando.classList.add("hidden");
  pantallaManual.classList.add("hidden");
  pantallaResultados.classList.add("hidden");

  if (nombre === "inicio") pantallaInicio.classList.remove("hidden");
  if (nombre === "localizando") pantallaLocalizando.classList.remove("hidden");
  if (nombre === "manual") pantallaInicio.classList.remove("hidden");
  if (nombre === "resultados") pantallaResultados.classList.remove("hidden");
}

let fechaDescargaDatos = null;

function pintarFechaDatos() {
  const fechaDatos = document.getElementById("fecha-datos");
  if (!fechaDatos || !fechaDescargaDatos) return;
  const f = new Date(fechaDescargaDatos);
  if (Number.isNaN(f.getTime())) return;
  const dd = String(f.getDate()).padStart(2, "0");
  const mm = String(f.getMonth() + 1).padStart(2, "0");
  const hh = String(f.getHours()).padStart(2, "0");
  const min = String(f.getMinutes()).padStart(2, "0");
  fechaDatos.textContent = dd + "/" + mm + " " + hh + ":" + min;
}

function aplicarIdioma() {
  pintarFechaDatos();
  document.documentElement.lang = lang;

  btnEu.classList.toggle("active", lang === "eu");
  btnEs.classList.toggle("active", lang === "es");

  const tabCerca = document.getElementById("tab-cerca");
  const tabItinerario = document.getElementById("tab-itinerario");
  if (tabCerca) tabCerca.innerHTML = iconoSvg("fuel", 18) + "<span>" + escapeHtml(t().tab_cerca) + "</span>";
  if (tabItinerario) tabItinerario.innerHTML = iconoSvg("route", 18) + "<span>" + escapeHtml(t().tab_itinerario) + "</span>";
  const pieTelegram = document.getElementById("pie-telegram");
  const piePrecios = document.getElementById("pie-precios");
  const piePrivacidad = document.getElementById("pie-privacidad");
  if (pieTelegram) pieTelegram.textContent = t().pie_telegram;
  if (piePrecios) piePrecios.textContent = t().pie_precios;
  if (piePrivacidad) piePrivacidad.textContent = t().pie_privacidad;
  document.querySelectorAll(".fuel-btn").forEach(btn => { if (btn.dataset.fuel === "Diésel") btn.textContent = lang === "eu" ? "Diesel" : "Diésel"; });
  subtitulo.textContent = t().subtitulo;
  inputMunicipio.placeholder = t().placeholder_ubicacion;
  btnConfirmar.textContent = t().btn_buscar_cerca;
  const divViaje = document.getElementById("divisor-viaje-texto");
  if (divViaje) divViaje.textContent = t().divisor_viaje;
  const btnAnadir = document.getElementById("btn-anadir-destino");
  if (btnAnadir) btnAnadir.innerHTML = iconoSvg("route", 18) + "<span>" + escapeHtml(t().anadir_destino) + "</span>";
  const btnMasRuta = document.getElementById("btn-mas-ruta");
  if (btnMasRuta) btnMasRuta.innerHTML = iconoSvg("route", 16) + "<span>" + escapeHtml(t().mas_ruta) + "</span>";

  if (tituloBuscar) tituloBuscar.textContent = t().titulo_buscar;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isAppInst = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  if (pwaInstruction) {
    if (isIOS && !isAppInst) {
      pwaInstruction.textContent = t().pwa_desc_ios;
      pwaInstruction.classList.add("ios-text");
    } else {
      pwaInstruction.textContent = t().pwa_desc;
      pwaInstruction.classList.remove("ios-text");
    }
  }
  if (pwaInstallBtn) {
    pwaInstallBtn.textContent = t().pwa_btn;
  }

  actualizarBarraResumenCerca();
  if (!pantallaResultados.classList.contains("hidden") && estadoCerca) {
    pintarVistaCerca(false);
  }
}

function normalizarTexto(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
}

function normalizarNumero(valor) {
  if (valor === null || valor === undefined) return NaN;

  const texto = String(valor).trim();

  if (
    texto === "" ||
    texto.toUpperCase() === "N/A" ||
    texto.toUpperCase() === "NA" ||
    texto.toUpperCase() === "NULL" ||
    texto === "-"
  ) {
    return NaN;
  }

  const numero = Number(texto.replace(",", "."));

  return Number.isFinite(numero) ? numero : NaN;
}

function calcularDistancia(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const rLat1 = lat1 * Math.PI / 180;
  const rLat2 = lat2 * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function prepararDatos(raw) {
  return raw.map(g => ({
    ...g,
    lat_num: normalizarNumero(g["Latitud"]),
    lon_num: normalizarNumero(g["Longitud (WGS84)"]),
    precio_diesel_num: normalizarNumero(g["Precio Gasoleo A"]),
    precio_g95_num: normalizarNumero(g["Precio Gasolina 95 E5"])
  }));
}

function prepararMunicipios() {
  municipios = [...new Set(datos.map(g => String(g["Municipio"] || "")).filter(Boolean))].sort();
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

  contenedor.innerHTML = sugerencias.map(m => `
    <div class="sugerencia-item" data-value="${escapeHtml(m)}">${escapeHtml(m)}</div>
  `).join("");

  contenedor.classList.remove("hidden");
}

function ocultarSugerencias() {
  sugerenciasMunicipio.classList.add("hidden");
  sugerenciasMunicipio.innerHTML = "";
  sugerenciasMunicipioAjustes.classList.add("hidden");
  sugerenciasMunicipioAjustes.innerHTML = "";
}

function buscarMunicipioValido(valor) {
  const q = normalizarTexto(valor);
  if (!q) return null;

  const exacto = municipios.find(m => normalizarTexto(m) === q);
  if (exacto) return exacto;

  const empieza = municipios.find(m => normalizarTexto(m).startsWith(q));
  if (empieza) return empieza;

  return null;
}

function municipioMasCercano(lat, lon) {
  let mejor = null;
  let mejorDistancia = Infinity;

  datos.forEach(g => {
    if (Number.isNaN(g.lat_num) || Number.isNaN(g.lon_num)) return;

    const d = calcularDistancia(lat, lon, g.lat_num, g.lon_num);
    if (d < mejorDistancia) {
      mejorDistancia = d;
      mejor = g["Municipio"];
    }
  });

  return mejor;
}

function obtenerCoordenadasMunicipio(municipio) {
  const filas = datos.filter(g => String(g["Municipio"]) === String(municipio));

  if (!filas.length) return null;

  const latitudes = filas.map(g => g.lat_num).filter(v => !Number.isNaN(v));
  const longitudes = filas.map(g => g.lon_num).filter(v => !Number.isNaN(v));

  if (!latitudes.length || !longitudes.length) return null;

  return {
    lat: latitudes.reduce((a, b) => a + b, 0) / latitudes.length,
    lon: longitudes.reduce((a, b) => a + b, 0) / longitudes.length
  };
}

function guardarEstado() {
  try {
    localStorage.setItem("comb_gasolineras", tipoCombustible);
    localStorage.setItem("radio_gasolineras", String(radioKm));
    localStorage.setItem("lang_gasolineras", lang);
  } catch (e) {
    // Silenciado por seguridad
  }
}

function sincronizarFiltrosUI() {
  if (muniRef && muniRef !== "GPS") {
    inputMunicipioAjustes.value = muniRef;
  } else {
    inputMunicipioAjustes.value = "";
  }

  document.querySelectorAll(".fuel-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.fuel === tipoCombustible);
  });
  actualizarBtnClearMuni();
}

function textoDistanciaMin(dato) {
  if (!dato) return "";
  const min = Math.round(dato.seg / 60);
  const km = dato.metros / 1000;
  const distancia = km < 1
    ? t().distancia_m_fmt.replace("{d}", Math.round(dato.metros / 10) * 10)
    : t().distancia_fmt.replace("{d}", km.toFixed(2).replace(".", ","));
  const minutos = t().minutos_fmt.replace("{min}", min === 0 ? "<1" : min);
  const bloque = (icono, txt) => `<span class="nowrap con-icono meta-icono">${iconoSvg(icono, 14)}<span>${escapeHtml(txt).replace(/ /g, "\u00A0")}</span></span>`;
  // Minutos en coche resaltados con suavidad (solo Cerca de mí):
  // «{N} min» en semibold oscuro y el resto («en coche»/«autoz») más suave.
  const mMin = minutos.match(/^(\S+\smin)\s+(.+)$/);
  const bloqueCoche = mMin
    ? `<span class="nowrap con-icono meta-icono meta-coche">${iconoSvg("car", 14)}<span><strong class="meta-coche-min">${escapeHtml(mMin[1]).replace(/ /g, "\u00A0")}</strong>\u00A0<span class="meta-coche-resto">${escapeHtml(mMin[2]).replace(/ /g, "\u00A0")}</span></span></span>`
    : bloque("car", minutos);
  return bloque("pin", distancia) + bloqueCoche;
}

// Tiempo y distancia por carretera de la referencia (ubicación actual o,
// sin geolocalización, municipio seleccionado) a cada gasolinera candidata,
// con la tabla de OSRM en tandas. Devuelve null si OSRM no responde.
async function obtenerDatosCarretera(lista) {
  if (latRef == null || lonRef == null) return null;
  const claveBase = latRef.toFixed(3) + "," + lonRef.toFixed(3) + "|";
  const datosCarretera = new Map();
  const pendientes = [];
  lista.forEach((g, idx) => {
    const clave = claveBase + g.lat_num.toFixed(5) + "," + g.lon_num.toFixed(5);
    if (cacheMinutosSeg.has(clave)) {
      datosCarretera.set(idx, cacheMinutosSeg.get(clave));
    } else {
      pendientes.push({ g, idx, clave });
    }
  });
  if (!pendientes.length) return datosCarretera;

  const tandas = [];
  for (let i = 0; i < pendientes.length; i += 50) {
    tandas.push(pendientes.slice(i, i + 50));
  }
  // Cada tanda con timeout propio: si OSRM se cuelga o limita, no se
  // bloquea la pantalla; se usa lo que responda y, si no responde
  // nada, el llamante pinta en línea recta.
  await Promise.all(tandas.map(async tanda => {
    try {
      const coordsEst = tanda.map(p => p.g.lon_num + "," + p.g.lat_num).join(";");
      const idxs = tanda.map((_, j) => j + 1).join(";");
      const url = "https://router.project-osrm.org/table/v1/driving/"
        + lonRef + "," + latRef + ";" + coordsEst
        + "?sources=0&destinations=" + idxs + "&annotations=duration,distance";
      const ctrl = new AbortController();
      const temporizador = setTimeout(() => ctrl.abort(), 7000);
      let res;
      try {
        res = await fetch(url, { signal: ctrl.signal });
      } finally {
        clearTimeout(temporizador);
      }
      if (!res.ok) return;
      const payload = await res.json();
      tanda.forEach((p, j) => {
        const seg = payload.durations && payload.durations[0] ? payload.durations[0][j] : null;
        const metros = payload.distances && payload.distances[0] ? payload.distances[0][j] : null;
        if (seg == null || metros == null) return;
        const dato = { seg, metros };
        cacheMinutosSeg.set(p.clave, dato);
        datosCarretera.set(p.idx, dato);
      });
    } catch (e) { /* tanda fallida: se sigue con el resto */ }
  }));
  return datosCarretera.size ? datosCarretera : null;
}

function etiquetaCombustibleCerca() {
  return tipoCombustible === "Diésel" ? (lang === "eu" ? "Diesel" : "Diésel") : "G95";
}

// Nombre real del pueblo/zona para la cabecera: no hay reverse-geocoder
// en el proyecto, así que con GPS se usa el municipio de la estación
// más cercana de los propios datos (muniRef ya lo guarda al localizar);
// «Tu zona»/«Zure eremua» solo si aún no hay estaciones cargadas.
function nombreZonaCerca() {
  if (muniRef && muniRef !== "GPS") return muniRef;
  if (estadoCerca && estadoCerca.lista20 && estadoCerca.lista20.length) {
    const cercana = estadoCerca.lista20.reduce((a, b) =>
      (Number.isFinite(b.distancia) && (!Number.isFinite(a.distancia) || b.distancia < a.distancia)) ? b : a);
    if (cercana && cercana["Municipio"]) return cercana["Municipio"];
  }
  if (latRef != null && lonRef != null && datos.length) {
    const muni = municipioMasCercano(latRef, lonRef);
    if (muni) return muni;
  }
  return t().tu_zona;
}

function actualizarBtnClearMuni() {
  if (btnClearMuni) btnClearMuni.classList.toggle("hidden", !inputMunicipioAjustes.value);
}

function actualizarBarraResumenCerca() {
  const texto = document.getElementById("barra-resumen-cerca-texto");
  const nombreZona = nombreZonaCerca();
  if (texto) {
    texto.textContent = nombreZona + " · " + etiquetaCombustibleCerca();
    texto.title = texto.textContent;
  }
  if (inputMunicipioAjustes) inputMunicipioAjustes.placeholder = nombreZona;
  actualizarBtnClearMuni();
  const btnMasRuta = document.getElementById("btn-mas-ruta");
  if (btnMasRuta) {
    const p = new URLSearchParams();
    if (!origenGPS && muniRef) p.set("origen", muniRef);
    p.set("combustible", tipoCombustible === "Diésel" ? "diesel" : "g95");
    btnMasRuta.href = "./itinerario.html?" + p.toString();
  }
  if (btnBuscarAjustes) btnBuscarAjustes.textContent = t().buscar;
  if (btnCancelarCerca) btnCancelarCerca.textContent = t().cancelar;
}

function mostrarFormularioCerca(abierto) {
  formularioCercaAbierto = abierto;
  // Con BUSCAR abierto sobre resultados, los escalones/mapa/lista se
  // ocultan: con el teclado virtual asomaban cortados por detrás.
  if (pantallaResultados) pantallaResultados.classList.toggle("buscando-cerca", abierto && hayResultadosCerca);
  actualizarBtnClearMuni();
  if (bloqueFormularioCerca) bloqueFormularioCerca.classList.toggle("hidden", !abierto);
  const partida = document.getElementById("barra-partida-cerca");
  if (partida) partida.classList.toggle("hidden", abierto || !hayResultadosCerca);
  if (barraResumenCerca) barraResumenCerca.setAttribute("aria-expanded", String(abierto));
  if (btnCancelarCerca) btnCancelarCerca.classList.toggle("hidden", !(abierto && hayResultadosCerca));
  actualizarBarraResumenCerca();
  if (mapaCerca) setTimeout(() => {
    mapaCerca.invalidateSize();
    if (!abierto && !isStationZoomed) encuadrarMapaCerca();
    actualizarPastillasCerca();
  }, 60);
}

function kmCarretera(g) {
  return g.carretera ? g.carretera.metros / 1000 : g.distancia;
}

// Pertenencia a un anillo: dentro del círculo en línea recta y con la
// distancia por carretera hasta un 15 % por encima del radio. El margen
// absorbe el ruido de OSRM al enganchar el origen GPS a una calle
// concreta (sentidos únicos / acceso a autovía): desde Tolosa, Eroski
// Txikierdi salía a 18,68 km por carretera unas veces y a más de 20 km
// otras según el punto exacto del GPS, y el corte duro a 20 km lo
// expulsaba del anillo de forma intermitente. La distancia que se
// muestra sigue siendo la real por carretera.
function dentroDeAnillo(g, km) {
  return g.distancia <= km && kmCarretera(g) <= km * 1.15;
}

function calcularAnillos(lista20, colPrecio) {
  return [5, 10, 20].map(km => {
    const dentro = lista20.filter(g => dentroDeAnillo(g, km) && Number.isFinite(g[colPrecio]));
    const mejor = dentro.length ? dentro.reduce((a, b) => b[colPrecio] < a[colPrecio] ? b : a) : null;
    return { km, mejor, precio: mejor ? mejor[colPrecio] : null };
  });
}

function pintarAnillos() {
  if (!anillosCerca || !estadoCerca) return;
  const anillos = estadoCerca.anillos;
  let precioPrevio = null;
  anillosCerca.innerHTML = anillos.map(a => {
    const titulo = t().hasta_km.replace("{km}", a.km);
    let cuerpo, atenuada = false;
    if (!a.mejor) {
      atenuada = true;
      cuerpo = `<span class="anillo-nota">${escapeHtml(t().sin_estaciones)}</span>`;
    } else if (precioPrevio !== null && !(a.precio < precioPrevio)) {
      atenuada = true;
      cuerpo = `<span class="anillo-nota">${escapeHtml(t().mismo_min)}</span><span class="anillo-precio anillo-precio-gris">${a.precio.toFixed(3).replace(".", ",")}\u00A0€</span>`;
    } else {
      const kmTxt = kmCarretera(a.mejor).toFixed(1).replace(".", ",");
      const min = a.mejor.carretera ? Math.max(1, Math.round(a.mejor.carretera.seg / 60)) : null;
      cuerpo = `<span class="anillo-precio">${a.precio.toFixed(3).replace(".", ",")}\u00A0€</span><span class="anillo-detalle">${kmTxt} km${min !== null ? " · " + min + " min" : ""}</span>`;
    }
    if (a.precio !== null && (precioPrevio === null || a.precio < precioPrevio)) precioPrevio = a.precio;
    const activa = radioKm === a.km;
    return `<button type="button" class="anillo-card${activa ? " activa" : ""}${atenuada ? " atenuada" : ""}" data-anillo="${a.km}" aria-pressed="${activa}"><span class="anillo-titulo">${escapeHtml(titulo)}</span>${cuerpo}</button>`;
  }).join("");
  anillosCerca.classList.remove("hidden");
  anillosCerca.querySelectorAll("[data-anillo]").forEach(btn => {
    btn.addEventListener("click", () => {
      radioKm = Number(btn.dataset.anillo);
      isStationZoomed = false; actualizarBotonVerZona();
      guardarEstado();
      pintarVistaCerca(true);
    });
  });
}

function idEstacion(g) {
  return [g.lat_num.toFixed(5), g.lon_num.toFixed(5), g["Rótulo"] || "", g["Municipio"] || ""].join("|");
}

const DIRECCIONES_PASTILLA = [
  { nombre: "arriba", dx: 0, dy: -22, anchor: [32, 36] },
  { nombre: "abajo", dx: 0, dy: 22, anchor: [32, -8] },
  { nombre: "derecha", dx: 40, dy: 0, anchor: [-8, 14] },
  { nombre: "izquierda", dx: -40, dy: 0, anchor: [72, 14] }
];

function iconoPrecioCerca(m, direccion) {
  const seleccionada = m.id === selectedStationId;
  const dir = DIRECCIONES_PASTILLA.find(d => d.nombre === direccion) || DIRECCIONES_PASTILLA[0];
  return L.divIcon({
    className: "marcador-precio con-precio" + (m.esMasBarata ? " destacada" : "") +
      (m.rank > 1 && m.rank <= 3 ? " top" : "") + (m.esMin5 && m.rank > 3 ? " min5" : "") + (seleccionada ? " seleccionada" : "") + " dir-" + direccion,
    html: `<span>${m.precio}</span>`, iconSize: [64, 28], iconAnchor: dir.anchor
  });
}
function iconoPuntoCerca() {
  return L.divIcon({ className: "marcador-punto", html: "<span></span>", iconSize: [30, 30], iconAnchor: [15, 15] });
}

// Colisión solo pastilla ↔ pastilla (margen ~4 px), probando 4
// direcciones (arriba/abajo/derecha/izquierda) antes de descartar.
// Prioridad estricta: seleccionada (forzada), #1, #2, #3 y resto por
// precio. Los puntos quedan por debajo por zIndexOffset.
function actualizarPastillasCerca() {
  if (!mapaCerca || !marcadoresCerca.length) return;
  if (!Number.isFinite(mapaCerca.getZoom())) return;
  const colocadas = [];
  // Las etiquetas 5/10/20 km NO son obstáculos: son texto plano que
  // se recoloca después, sin expulsar nunca a una pastilla del Top 3.
  const ancho = 68, alto = 32; // pastilla 64×28 + ~4px de margen
  const tam = mapaCerca.getSize();
  // Orden estricto: #1, #2, #3 siempre primero; después la
  // seleccionada (si es #4+) y por último la 4.ª opcional del
  // mínimo de 5 km, que solo se pinta si no colisiona con el Top 3.
  const prioridad = m => m.rank <= 3 ? m.rank : (m.id === selectedStationId ? 4 : (m.esMin5 ? 5 : 6));
  const orden = [...marcadoresCerca].sort((a, b) => prioridad(a) - prioridad(b) || a.rank - b.rank);
  orden.forEach(m => {
    // Tope duro: solo Top 3 del filtro activo (+ 4.ª si es el mínimo
    // de 5 km en vista 10/20 y no está ya en el Top 3). La
    // seleccionada siempre se muestra, saltándose el tope. El resto,
    // solo punto circular pulsable.
    const elegible = m.rank <= 3 || m.esMin5 || m.id === selectedStationId;
    if (!elegible) {
      if (m.firmaIcono !== "punto") { m.firmaIcono = "punto"; m.conPrecio = false; m.marker.setIcon(iconoPuntoCerca()); }
      m.marker.setZIndexOffset(0);
      return;
    }
    const p = mapaCerca.latLngToContainerPoint(m.marker.getLatLng());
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
      // Forzada (Top 3/seleccionada): dirección con menor solape.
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
      m.marker.setIcon(mostrar ? iconoPrecioCerca(m, elegida.dir.nombre) : iconoPuntoCerca());
    }
    m.marker.setZIndexOffset(m.id === selectedStationId ? 3000 :
      (m.rank === 1 ? 2000 : (mostrar && m.rank <= 3 ? 1500 : (mostrar ? 1000 : 0))));
  });
  if (circuloSeleccionCerca) {
    const sel = marcadoresCerca.find(m => m.id === selectedStationId);
    if (sel) {
      circuloSeleccionCerca.setLatLng(sel.marker.getLatLng());
      circuloSeleccionCerca.setStyle({ opacity: 1, fillOpacity: 1 });
    } else {
      circuloSeleccionCerca.setStyle({ opacity: 0, fillOpacity: 0 });
    }
  }
  // Etiquetas de radio como texto plano: se busca un ángulo libre
  // del círculo (12 h, 11 h, 1 h, 6 h…) que no pise pastillas ni
  // la atribución; si el anillo queda fuera, se oculta.
  if (latRef != null && lonRef != null) {
    const centro = mapaCerca.latLngToContainerPoint([latRef, lonRef]);
    const ocupadas = [...colocadas];
    const angulos = { 5: [-90, -60, -120, 90, 60], 10: [-120, -90, -150, 120, 90], 20: [-60, -90, -30, 60, 90, 120] };
    etiquetasAnillo.forEach(e => {
      const norte = mapaCerca.latLngToContainerPoint([latRef + (e.km * 1000) / 111320, lonRef]);
      const radioPx = Math.abs(centro.y - norte.y);
      let puesta = null;
      for (const grados of (angulos[e.km] || [-90, 90])) {
        const rad = grados * Math.PI / 180;
        const x = centro.x + radioPx * Math.cos(rad);
        const y = centro.y + radioPx * Math.sin(rad);
        const rect = { x1: x - 22, x2: x + 22, y1: y - 9, y2: y + 9 };
        if (rect.x1 < 2 || rect.y1 < 2 || rect.x2 > tam.x - 2 || rect.y2 > tam.y - 24) continue;
        if (ocupadas.some(r => rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1)) continue;
        puesta = { x, y, rect }; break;
      }
      if (puesta) {
        e.marker.setLatLng(mapaCerca.containerPointToLatLng(L.point(puesta.x, puesta.y)));
        e.marker.setOpacity(1);
        ocupadas.push({ ...puesta.rect, id: "anillo-" + e.km });
      } else {
        e.marker.setOpacity(0);
      }
    });
  }
}

function aplicarSeleccionTarjetasCerca() {
  resultados.querySelectorAll("[data-station-id]").forEach(card => {
    const activa = card.dataset.stationId === selectedStationId;
    card.classList.toggle("seleccionada", activa);
    card.setAttribute("aria-pressed", String(activa));
  });
}

// Promoción de la tarjeta seleccionada desde el mapa: sube a primera
// posición conservando el resto en su orden relativo (orden base en
// data-orden-base). Sin auto-scroll: mover el nodo no toca scrollY.
function registrarOrdenBaseCerca() {
  resultados.querySelectorAll("[data-station-id]").forEach((card, i) => {
    if (card.dataset.ordenBase === undefined) card.dataset.ordenBase = String(i);
  });
}
function restaurarOrdenTarjetasCerca() {
  registrarOrdenBaseCerca();
  [...resultados.querySelectorAll("[data-station-id]")]
    .sort((a, b) => Number(a.dataset.ordenBase) - Number(b.dataset.ordenBase))
    .forEach(card => resultados.appendChild(card));
}
function promocionarTarjetaSeleccionadaCerca() {
  if (!selectedStationId) return;
  registrarOrdenBaseCerca();
  restaurarOrdenTarjetasCerca();
  const card = [...resultados.querySelectorAll("[data-station-id]")]
    .find(c => c.dataset.stationId === selectedStationId);
  if (card) resultados.prepend(card);
}

function movimientoReducidoCerca() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
}
// Botón flotante para volver al anillo completo tras el zoom cercano.
function actualizarBotonVerZona() {
  if (!btnVerZona) return;
  btnVerZona.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg><span>' +
    (lang === "eu" ? "Eremua ikusi" : "Ver zona") + "</span>";
  btnVerZona.classList.toggle("hidden", !isStationZoomed);
}
function asegurarBotonVerZona() {
  if (!mapaCerca) return;
  if (btnVerZona && btnVerZona.isConnected) { actualizarBotonVerZona(); return; }
  btnVerZona = document.createElement("button");
  btnVerZona.type = "button";
  btnVerZona.className = "btn-ver-zona hidden";
  btnVerZona.addEventListener("click", e => {
    e.stopPropagation();
    selectedStationId = null;
    isStationZoomed = false;
    tarjetaPromovidaCerca = false;
    actualizarBotonVerZona();
    restaurarOrdenTarjetasCerca();
    aplicarSeleccionTarjetasCerca();
    encuadrarMapaCerca(true);
    actualizarPastillasCerca();
  });
  if (typeof L !== "undefined" && L.DomEvent) {
    L.DomEvent.disableClickPropagation(btnVerZona);
    L.DomEvent.disableScrollPropagation(btnVerZona);
  }
  mapaCerca.getContainer().appendChild(btnVerZona);
  actualizarBotonVerZona();
}

// Zoom cercano reutilizable (~1 km) al seleccionar desde el mapa.
function zoomCercanoEstacionCerca(m) {
  if (!m || !mapaCerca) return;
  isStationZoomed = true;
  asegurarBotonVerZona();
  try {
    mapaCerca.fitBounds(m.marker.getLatLng().toBounds(900), {
      // 900 m (no 1000): con la altura real del mapa y el padding,
      // 1000 m caería a z13; 900 m aterriza en z14 (~1 km de vista).
      maxZoom: 15, paddingTopLeft: [24, 40], paddingBottomRight: [24, 24],
      animate: !movimientoReducidoCerca(), duration: 0.35
    });
  } catch (e) {}
}
function seleccionarEstacionCerca(id, origen) {
  if (origen === "mapa" && selectedStationId === id && !isStationZoomed) {
    tarjetaPromovidaCerca = true;
    promocionarTarjetaSeleccionadaCerca();
    const m0 = marcadoresCerca.find(x => x.id === id);
    if (m0) zoomCercanoEstacionCerca(m0);
    return;
  }
  // Segundo clic en la misma estación: deselecciona (o recentra
  // arriba), nunca navega. Navegar es solo el botón explícito.
  selectedStationId = (selectedStationId === id) ? null : id;
  tarjetaPromovidaCerca = origen === "mapa" && !!selectedStationId;
  aplicarSeleccionTarjetasCerca();
  if (tarjetaPromovidaCerca) promocionarTarjetaSeleccionadaCerca();
  else restaurarOrdenTarjetasCerca();
  actualizarPastillasCerca();
  if (!selectedStationId) return;
  const m = marcadoresCerca.find(x => x.id === selectedStationId);
  if (origen === "tarjeta" && mapaCercaEl) {
    const rect = mapaCercaEl.getBoundingClientRect();
    const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
    if (rect.top < 0 || visible < rect.height / 2) {
      window.scrollTo({ top: window.scrollY + rect.top - 8, behavior: "smooth" });
    }
  }
  if (m && mapaCerca && origen === "mapa") {
    zoomCercanoEstacionCerca(m);
  } else if (m && mapaCerca) {
    try { mapaCerca.panTo(m.marker.getLatLng(), { animate: !movimientoReducidoCerca() }); } catch (e) {}
  }
  // Sin auto-scroll al seleccionar desde el mapa: la página no se mueve.
}

let intentandoLeaflet = false;
let capaTilesCerca = null;
let tilesConRespaldo = false;

// Zoom de reserva por radio, por si el encuadre por límites fallara:
// el mapa nunca debe quedarse sin vista (gris, sin tiles ni capas).
function zoomReservaCerca() {
  return radioKm <= 5 ? 11 : (radioKm <= 10 ? 10 : 9);
}

// Límites del anillo activo calculados a mano desde el centro, sin
// depender de circle.getBounds() ni de la proyección del mapa.
function limitesAnilloCerca() {
  const dLat = radioKm / 111.32;
  const dLon = radioKm / (111.32 * Math.max(0.2, Math.cos(latRef * Math.PI / 180)));
  return [[latRef - dLat, lonRef - dLon], [latRef + dLat, lonRef + dLon]];
}

// Encuadra el anillo activo sin animación. Si el tamaño del contenedor
// aún no es válido, fitBounds calcularía un zoom NaN y el mapa se
// quedaría gris para siempre: en ese caso, vista directa centro+zoom.
function encuadrarMapaCerca(animar) {
  if (!mapaCerca || latRef == null) return;
  try { mapaCerca.invalidateSize(); } catch (e) {}
  const tam = mapaCerca.getSize();
  if (tam && tam.x > 50 && tam.y > 50) {
    try {
      mapaCerca.fitBounds(limitesAnilloCerca(), { padding: [16, 16], animate: !!animar && !movimientoReducidoCerca(), duration: 0.45 });
    } catch (e) { /* cae a la vista directa de abajo */ }
  }
  if (!Number.isFinite(mapaCerca.getZoom())) {
    mapaCerca.setView([latRef, lonRef], zoomReservaCerca(), { animate: false });
  }
}

function pintarMapaCerca(lista) {
  if (!mapaCercaEl || latRef == null) {
    if (mapaCercaEl) mapaCercaEl.classList.add("hidden");
    return;
  }
  if (typeof L === "undefined") {
    // Leaflet no cargó (CDN caído o bloqueado): reintento desde otro
    // CDN y, si llega, se pinta el mapa sin tocar la lista.
    mapaCercaEl.classList.remove("hidden");
    mapaCercaEl.style.display = "block";
    if (!intentandoLeaflet) {
      intentandoLeaflet = true;
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(css);
      const js = document.createElement("script");
      js.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
      js.onload = () => { intentandoLeaflet = false; if (estadoCerca) pintarVistaCerca(true); };
      js.onerror = () => { intentandoLeaflet = false; };
      document.body.appendChild(js);
    }
    return;
  }
  mapaCercaEl.classList.remove("hidden");
  mapaCercaEl.style.display = "block";
  mapaCercaEl.style.height = "clamp(190px, 26vh, 220px)";
  mapaCercaEl.style.minHeight = "190px";
  if (!mapaCerca) {
    // El mapa nace ya con vista (centro + zoom). Antes nacía sin vista
    // y dependía de un fitBounds posterior: si ese encuadre fallaba o
    // calculaba un zoom inválido, Leaflet nunca cargaba las capas y el
    // mapa se quedaba gris, sin tiles, sin anillos y sin marcadores,
    // solo con los controles. Con vista desde el inicio, tiles y
    // capas se pintan aunque cualquier paso posterior falle.
    mapaCerca = L.map("mapa-cerca", {
      scrollWheelZoom: false,
      center: [latRef, lonRef],
      zoom: zoomReservaCerca()
    });
    capaTilesCerca = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19
    }).addTo(mapaCerca);
    // Si los tiles de OpenStreetMap fallan en este móvil/red, se cambia
    // una sola vez a la base clara de CARTO (mismos datos OSM) en vez
    // de dejar el fondo gris.
    let erroresTiles = 0;
    capaTilesCerca.on("tileerror", () => {
      erroresTiles += 1;
      if (erroresTiles < 3 || tilesConRespaldo || !mapaCerca) return;
      tilesConRespaldo = true;
      try { capaTilesCerca.remove(); } catch (e) {}
      capaTilesCerca = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd", maxZoom: 19
      }).addTo(mapaCerca);
    });
    mapaCerca.on("zoomend moveend", actualizarPastillasCerca);
  }
  asegurarBotonVerZona();
  // Vista válida antes de pintar capas; si hay zoom cercano a una
  // estación, el repintado no debe reencuadrar el anillo encima.
  if (!isStationZoomed) encuadrarMapaCerca();
  if (capaCerca) capaCerca.remove();
  capaCerca = L.layerGroup().addTo(mapaCerca);
  etiquetasAnillo = [];

  let circuloActivo = null;
  [20, 10, 5].forEach(km => {
    const activo = km === radioKm;
    const circulo = L.circle([latRef, lonRef], {
      radius: km * 1000, color: activo ? "#ef4444" : "#94a3b8",
      weight: activo ? 1.5 : 1.25, opacity: activo ? 0.55 : 0.38, dashArray: "6 6",
      fillColor: activo ? "#ef4444" : "#64748b", fillOpacity: 0.03
    }).addTo(capaCerca);
    if (activo) circuloActivo = circulo;
    const latEtiqueta = latRef + (km * 1000) / 111320;
    const etiqueta = L.marker([latEtiqueta, lonRef], {
      interactive: false, zIndexOffset: 100,
      icon: L.divIcon({
        className: "etiqueta-anillo" + (activo ? " activa" : ""),
        html: `<span>${km} km</span>`, iconSize: [44, 20], iconAnchor: [22, 10]
      })
    }).addTo(capaCerca);
    etiquetasAnillo.push({ marker: etiqueta, km });
  });

  // Centro de búsqueda
  L.circleMarker([latRef, lonRef], {
    radius: 6, color: "#ffffff", weight: 2, fillColor: "#0f172a", fillOpacity: 1
  }).addTo(capaCerca);

  const colPrecio = estadoCerca.colPrecio;
  const precios = lista.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
  const precioMin = precios.length ? Math.min(...precios) : null;
  // La lista ya viene ordenada por precio: el índice es el rango (#1, #2…)
  const lista5 = (radioKm > 5 && estadoCerca && estadoCerca.lista20)
    ? estadoCerca.lista20.filter(g => dentroDeAnillo(g, 5)) : [];
  const min5 = lista5.length ? Math.min(...lista5.map(g => g[colPrecio]).filter(p => Number.isFinite(p))) : null;
  const idMin5 = min5 == null ? null : idEstacion(lista5.find(g => g[colPrecio] === min5));
  marcadoresCerca = lista.map((g, idx) => {
    const precio = Number.isFinite(g[colPrecio]) ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€" : "—";
    const esMasBarata = g[colPrecio] === precioMin;
    const id = idEstacion(g);
    const marker = L.marker([g.lat_num, g.lon_num], { icon: iconoPuntoCerca(), zIndexOffset: esMasBarata ? 2000 : 0 })
      .addTo(capaCerca)
      .on("click", () => seleccionarEstacionCerca(id, "mapa"));
    const minCoche = g.carretera ? Math.max(1, Math.round(g.carretera.seg / 60)) : null;
    return { marker, precio, esMasBarata, conPrecio: false, id, rank: idx + 1, firmaIcono: "punto", esMin5: idx >= 3 && id === idMin5,
      nombre: g["Rótulo"] || "", municipio: g["Municipio"] || "",
      precioL: Number.isFinite(g[colPrecio]) ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L" : "—",
      detalle: kmCarretera(g).toFixed(1).replace(".", ",") + " km" + (minCoche !== null ? " · " + minCoche + " min" : ""),
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}` };
  });

  circuloSeleccionCerca = L.circleMarker([latRef, lonRef], {
    radius: 8, color: "#1f2937", weight: 2.5, fillColor: "#ffffff",
    fillOpacity: 0, opacity: 0, interactive: false
  }).addTo(capaCerca);
  if (!isStationZoomed) encuadrarMapaCerca();
  actualizarPastillasCerca();
  [50, 300, 800].forEach(ms => setTimeout(() => {
    try {
      if (ms === 300 && !isStationZoomed) encuadrarMapaCerca();
      else mapaCerca.invalidateSize();
      actualizarPastillasCerca();
    } catch (e) {}
  }, ms));
}

function tarjetaCercaHtml(g, precioMin, precioMedio, colPrecio) {
  const esMasBarata = g[colPrecio] === precioMin;
  const precioGrande = Number.isFinite(g[colPrecio]) ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L" : "N/A";
  const ahorro = Number.isFinite(g[colPrecio]) && precioMedio > g[colPrecio]
    ? ((precioMedio - g[colPrecio]) * 60).toFixed(2).replace(".", ",") : null;
  const diesel = Number.isFinite(g.precio_diesel_num) && g["Precio Gasoleo A"] ? `${escapeHtml(g["Precio Gasoleo A"])}\u00A0€` : "N/A";
  const g95 = Number.isFinite(g.precio_g95_num) && g["Precio Gasolina 95 E5"] ? `${escapeHtml(g["Precio Gasolina 95 E5"])}\u00A0€` : "N/A";
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}`;
  return `
    <article class="gasolinera-card${esMasBarata ? " destacada" : ""}${idEstacion(g) === selectedStationId ? " seleccionada" : ""}" data-station-id="${escapeHtml(idEstacion(g))}" tabindex="0" aria-pressed="${idEstacion(g) === selectedStationId}">
      <div>
        <h3><span class="nombre-gas">${escapeHtml(g["Rótulo"] || "")}</span></h3>
        <p class="municipio meta-linea"><span>${escapeHtml(g["Municipio"] || "")}</span>${textoDistanciaMin(g.carretera)}</p>
        <p class="otros-precios">${lang === "eu" ? "Diesel" : "Diésel"} ${diesel} · G95 ${g95}</p>
        ${ahorro ? `<p class="ahorro">${lang === "eu" ? `${ahorro} € aurrezten duzu<br><span class="nowrap ahorro-l2">betetze bakoitzean (batez beste)</span>` : `Ahorras ${ahorro} €<br><span class="nowrap ahorro-l2">por repostaje frente a la media</span>`}</p>` : ""}
      </div>
      <div class="col-precio">
        ${esMasBarata ? `<span class="badge-barata">${lang === "eu" ? "Merkeena" : "La más barata"}</span>` : `<span class="badge-hueco"></span>`}
        <div class="precio-grande">${precioGrande}</div>
        <a class="btn-navegar" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${iconoSvg("pin", 15)}<span>${escapeHtml(t().navegar)}</span></a>
      </div>
    </article>`;
}

function pintarVistaCerca(reencuadrar) {
  if (!estadoCerca) return;
  const franja = document.getElementById("recomendacion");
  if (franja) franja.classList.remove("hidden");
  actualizarBarraResumenCerca();
  pintarFechaDatos();
  if (tituloResultados) {
    tituloResultados.textContent = t().cerca_de_ti;
  }
  try { pintarAnillos(); } catch (e) { /* los anillos no bloquean la lista */ }
  const { lista20, colPrecio, precioMedio } = estadoCerca;
  const lista = lista20.filter(g => dentroDeAnillo(g, radioKm));
  // Ámbito del banner histórico: Euskadi si la mayoría de estaciones
  // del conjunto de 20 km están en Bizkaia/Gipuzkoa/Araba; si no, España.
  try {
    const provEuskadi = new Set(["BIZKAIA", "GIPUZKOA", "ARABA/ÁLAVA"]);
    const enEuskadi = lista20.filter(g => provEuskadi.has(g.Provincia)).length;
    document.dispatchEvent(new CustomEvent("gasolina-zona", { detail: {
      ambito: lista20.length && enEuskadi * 2 >= lista20.length ? "euskadi" : "espana",
      combustible: tipoCombustible === "Diésel" ? "diesel" : "g95",
      radio: radioKm,
      fechaDatos: fechaDescargaDatos || null
    } }));
  } catch (e) {}
  if (selectedStationId && !lista.some(g => idEstacion(g) === selectedStationId)) {
    selectedStationId = null;
    tarjetaPromovidaCerca = false;
  }
  // La mini franja de espectro vive fuera de #resultados (sobre la
  // 1.ª tarjeta), así que repintar la lista no la destruye.
  if (!lista.length) {
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().sin_resultados)}</div>`;
  } else {
    const precios = lista.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
    const precioMin = Math.min(...precios);
    resultados.innerHTML = lista.map(g => tarjetaCercaHtml(g, precioMin, precioMedio, colPrecio)).join("");
    if (tarjetaPromovidaCerca && selectedStationId) promocionarTarjetaSeleccionadaCerca();
  }
  // El mapa va después de la lista y protegido: si Leaflet falla o
  // tarda, los resultados ya están en pantalla.
  try {
    pintarMapaCerca(lista);
  } catch (e) {
    // No ocultar el mapa: destruir la instancia rota y reintentar una vez.
    try { if (mapaCerca) mapaCerca.remove(); } catch (e2) {}
    mapaCerca = null;
    capaCerca = null;
    capaTilesCerca = null;
    tilesConRespaldo = false;
    marcadoresCerca = [];
    etiquetasAnillo = [];
    if (mapaCercaEl) {
      mapaCercaEl.innerHTML = "";
      mapaCercaEl.classList.remove("hidden");
      mapaCercaEl.style.display = "block";
      setTimeout(() => { try { pintarMapaCerca(lista); } catch (e3) {} }, 350);
    }
  }
  if (reencuadrar && mapaCerca) {
    setTimeout(() => { try { mapaCerca.invalidateSize(); actualizarPastillasCerca(); } catch (e) {} }, 60);
  }
}

// Consulta siempre el radio máximo (20 km por carretera) y deriva los
// 3 escalones en el cliente. La media de «frente a la media» es la del
// conjunto de 20 km, única para los tres anillos.
async function pintarResultados(opciones) {
  isStationZoomed = false; actualizarBotonVerZona();
  const resetAnillo = !opciones || opciones.resetAnillo !== false;
  const token = ++tokenMinutos;
  guardarEstado();
  actualizarBarraResumenCerca();

  if (!muniRef) {
    hayResultadosCerca = false;
    estadoCerca = null;
    mostrarFormularioCerca(true);
    if (anillosCerca) anillosCerca.classList.add("hidden");
    if (mapaCercaEl) mapaCercaEl.classList.add("hidden");
    if (tituloResultados) tituloResultados.textContent = lang === "eu" ? "Emaitzak" : "Resultados";
    const franjaSinMuni = document.getElementById("recomendacion");
    if (franjaSinMuni) franjaSinMuni.classList.add("hidden");
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().seleccione_municipio)}</div>`;
    return;
  }

  const colPrecio = tipoCombustible === "Diésel" ? "precio_diesel_num" : "precio_g95_num";
  const candidatas = datos
    .filter(g => !Number.isNaN(g.lat_num) && !Number.isNaN(g.lon_num))
    .map(g => ({ ...g, distancia: calcularDistancia(latRef, lonRef, g.lat_num, g.lon_num) }))
    .filter(g => !Number.isNaN(g.distancia) && g.distancia <= 20)
    .sort((a, b) => {
      const pa = Number.isFinite(a[colPrecio]) ? a[colPrecio] : Number.POSITIVE_INFINITY;
      const pb = Number.isFinite(b[colPrecio]) ? b[colPrecio] : Number.POSITIVE_INFINITY;
      if (pa !== pb) return pa - pb;
      return a.distancia - b.distancia;
    });

  if (candidatas.length === 0) {
    if (resetAnillo) radioKm = 5;
    hayResultadosCerca = true;
    estadoCerca = { lista20: [], colPrecio, precioMedio: 0, anillos: calcularAnillos([], colPrecio) };
    mostrarFormularioCerca(false);
    pintarVistaCerca(false);
    return;
  }

  const claveBase = latRef.toFixed(3) + "," + lonRef.toFixed(3) + "|";
  const hayPendientes = candidatas.some(g =>
    !cacheMinutosSeg.has(claveBase + g.lat_num.toFixed(5) + "," + g.lon_num.toFixed(5)));
  if (hayPendientes) {
    // Resultados provisionales en línea recta al instante (con mapa);
    // cuando OSRM responda se repinta con km/min por carretera.
    const prov = candidatas.map(g => ({ ...g, carretera: null }));
    const preciosProv = prov.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
    estadoCerca = {
      lista20: prov, colPrecio,
      precioMedio: preciosProv.length ? preciosProv.reduce((s, p) => s + p, 0) / preciosProv.length : 0,
      anillos: calcularAnillos(prov, colPrecio)
    };
    hayResultadosCerca = true;
    if (resetAnillo) radioKm = 5;
    mostrarFormularioCerca(false);
    pintarVistaCerca(false);
  }
  const datosCarretera = await obtenerDatosCarretera(candidatas);
  if (token !== tokenMinutos) return;

  let lista20 = candidatas.map((g, idx) => ({
    ...g, carretera: datosCarretera ? datosCarretera.get(idx) || null : null
  }));
  if (datosCarretera) {
    // Fuera solo las que no entran en el anillo de 20 km (ver
    // dentroDeAnillo: recta <= 20 y carretera <= 23 con el margen);
    // las de tandas fallidas se quedan con distancia en línea recta,
    // no desaparecen.
    lista20 = lista20.filter(g => dentroDeAnillo(g, 20));
  }
  // Si OSRM no responde, lista en línea recta sin distancia pintada.

  const preciosValidos = lista20.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
  const precioMedio = preciosValidos.length
    ? preciosValidos.reduce((s, p) => s + p, 0) / preciosValidos.length : 0;
  const anillos = calcularAnillos(lista20, colPrecio);
  estadoCerca = { lista20, colPrecio, precioMedio, anillos };
  hayResultadosCerca = true;

  if (resetAnillo) {
    // Por defecto se muestra el radio de 5 km, aunque más lejos haya
    // una gasolinera más barata (se ve en su tarjeta de anillo).
    radioKm = 5;
    guardarEstado();
  }
  mostrarFormularioCerca(false);
  pintarVistaCerca(false);
}


function buscarPorMunicipio(valor) {
  const municipio = buscarMunicipioValido(valor);

  if (!municipio) {
    mostrarPantalla("manual");
    textoMunicipio.textContent = t().municipio_no_valido;
    return;
  }

  const coords = obtenerCoordenadasMunicipio(municipio);

  if (!coords) {
    mostrarPantalla("manual");
    textoMunicipio.textContent = t().municipio_no_valido;
    return;
  }

  muniRef = municipio;
  origenGPS = false;
  latRef = coords.lat;
  lonRef = coords.lon;

  ocultarSugerencias();
  mostrarPantalla("resultados");
  sincronizarFiltrosUI();
  pintarResultados();
}

function iniciarCuentaAtras() {
  if (intervaloCuentaAtras) {
    clearInterval(intervaloCuentaAtras);
  }

  let segundos = 5;
  textoLocalizando.textContent = t().localizando_countdown_plural.replace("{s}", segundos);

  intervaloCuentaAtras = setInterval(() => {
    segundos -= 1;

    if (segundos <= 0) {
      clearInterval(intervaloCuentaAtras);
      intervaloCuentaAtras = null;
      textoLocalizando.textContent = t().localizando;
      return;
    }

    const clave = segundos === 1 ? "localizando_countdown" : "localizando_countdown_plural";
    textoLocalizando.textContent = t()[clave].replace("{s}", segundos);
  }, 1000);
}

function pararCuentaAtras() {
  if (intervaloCuentaAtras) {
    clearInterval(intervaloCuentaAtras);
    intervaloCuentaAtras = null;
  }
}

function iniciarGeolocalizacion() {
  mostrarPantalla("localizando");
  iniciarCuentaAtras();

  if (!navigator.geolocation) {
    pararCuentaAtras();
    textoMunicipio.textContent = t().ubicacion_no_disponible;
    mostrarPantalla("manual");
    return;
  }

  setTimeout(() => {
    navigator.geolocation.getCurrentPosition(
      pos => {
        pararCuentaAtras();

        latRef = pos.coords.latitude;
        lonRef = pos.coords.longitude;
        origenGPS = true;
        muniRef = municipioMasCercano(latRef, lonRef) || "GPS";

        mostrarPantalla("resultados");
        sincronizarFiltrosUI();
        pintarResultados();
      },
      () => {
        pararCuentaAtras();

        textoMunicipio.textContent = t().ubicacion_no_disponible;
        mostrarPantalla("manual");
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      }
    );
  }, 600);
}

async function iniciarSegunPermisoUbicacion() {
  if (!navigator.geolocation) {
    mostrarPantalla("inicio");
    return;
  }

  if (!navigator.permissions || !navigator.permissions.query) {
    mostrarPantalla("inicio");
    return;
  }

  try {
    const permiso = await navigator.permissions.query({ name: "geolocation" });

    if (permiso.state === "granted") {
      iniciarGeolocalizacion();
    } else {
      mostrarPantalla("inicio");
    }
  } catch (e) {
    mostrarPantalla("inicio");
  }
}

async function cargarDatos() {
  try {
    const res = await fetch("./precios_gasolineras.json?v=" + Date.now(), { cache: "no-store" });

    if (!res.ok) {
      throw new Error("No se encuentra precios_gasolineras.json");
    }

    const payload = await res.json();

    let lista = [];

    if (Array.isArray(payload)) {
      lista = payload;
    } else if (payload && Array.isArray(payload.datos)) {
      lista = payload.datos;
    } else if (payload && Array.isArray(payload.ListaEESSPrecio)) {
      lista = payload.ListaEESSPrecio;
    } else {
      throw new Error("Formato JSON no reconocido");
    }

    datos = prepararDatos(lista);
    prepararMunicipios();

    if (payload && payload.fecha_descarga) {
      fechaDescargaDatos = payload.fecha_descarga;
      pintarFechaDatos();
    }

    if (!datos.length || !municipios.length) {
      throw new Error("JSON sin datos válidos");
    }

    iniciarSegunPermisoUbicacion();
  } catch (e) {
    pantallaInicio.innerHTML = `
      <div class="mensaje">${escapeHtml(t().error_con)}</div>
      <div class="mensaje">${escapeHtml(e.message)}</div>
    `;
    mostrarPantalla("inicio");
  }
}

resultados.addEventListener("click", e => {
  if (e.target.closest(".btn-navegar")) { e.stopPropagation(); return; }
  const card = e.target.closest("[data-station-id]");
  if (card) seleccionarEstacionCerca(card.dataset.stationId, "tarjeta");
});
resultados.addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest("[data-station-id]");
  if (card && !e.target.closest(".btn-navegar")) {
    e.preventDefault();
    seleccionarEstacionCerca(card.dataset.stationId, "tarjeta");
  }
});

btnEu.addEventListener("click", () => {
  lang = "eu";
  aplicarIdioma();
  guardarEstado();
});

btnEs.addEventListener("click", () => {
  lang = "es";
  aplicarIdioma();
  guardarEstado();
});

btnUbicacion.addEventListener("click", iniciarGeolocalizacion);

inputMunicipio.addEventListener("input", () => {
  pintarSugerencias(inputMunicipio, sugerenciasMunicipio);
});

inputMunicipioAjustes.addEventListener("input", () => {
  actualizarBtnClearMuni();
  pintarSugerencias(inputMunicipioAjustes, sugerenciasMunicipioAjustes);
});

btnClearMuni.addEventListener("click", () => {
  inputMunicipioAjustes.value = "";
  actualizarBtnClearMuni();
  ocultarSugerencias();
  inputMunicipioAjustes.focus({ preventScroll: true });
});

sugerenciasMunicipio.addEventListener("click", e => {
  const item = e.target.closest(".sugerencia-item");
  if (!item) return;

  inputMunicipio.value = item.dataset.value;
  buscarPorMunicipio(item.dataset.value);
});

sugerenciasMunicipioAjustes.addEventListener("click", e => {
  const item = e.target.closest(".sugerencia-item");
  if (!item) return;

  const municipioElegido = item.dataset.value;
  const coords = obtenerCoordenadasMunicipio(municipioElegido);

  if (coords) {
    muniRef = municipioElegido;
    origenGPS = false;
    latRef = coords.lat;
    lonRef = coords.lon;
  }

  ocultarSugerencias();
  sincronizarFiltrosUI();
  pintarResultados();
});

btnConfirmar.addEventListener("click", () => {
  if (inputMunicipio.value.trim()) buscarPorMunicipio(inputMunicipio.value);
  else iniciarGeolocalizacion();
});

inputMunicipio.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    buscarPorMunicipio(inputMunicipio.value);
  }
});

function buscarDesdeFormularioCerca() {
  const municipioElegido = buscarMunicipioValido(inputMunicipioAjustes.value);
  if (municipioElegido) {
    const coords = obtenerCoordenadasMunicipio(municipioElegido);
    if (coords) {
      muniRef = municipioElegido;
      origenGPS = false;
      latRef = coords.lat;
      lonRef = coords.lon;
    }
  } else if (!origenGPS || !muniRef) {
    inputMunicipioAjustes.focus({ preventScroll: true });
    return;
  }
  ocultarSugerencias();
  sincronizarFiltrosUI();
  pintarResultados();
}

inputMunicipioAjustes.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    buscarDesdeFormularioCerca();
  }
});

if (btnBuscarAjustes) btnBuscarAjustes.addEventListener("click", buscarDesdeFormularioCerca);
if (barraResumenCerca) barraResumenCerca.addEventListener("click", () => mostrarFormularioCerca(true));
if (btnCancelarCerca) btnCancelarCerca.addEventListener("click", () => mostrarFormularioCerca(false));

document.querySelectorAll(".fuel-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    tipoCombustible = btn.dataset.fuel;
    sincronizarFiltrosUI();
    actualizarBarraResumenCerca();
    if (!pantallaResultados.classList.contains("hidden") && muniRef) {
      pintarResultados();
    }
  });
});

document.addEventListener("click", e => {
  if (!e.target.closest(".autocomplete")) {
    ocultarSugerencias();
  }
});

// --- NUEVOS CONTROLADORES DE INSTALACIÓN PWA ---
let deferredPrompt = null;

function isAppInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
}

const isIOS_PWA = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

if (isIOS_PWA && !isAppInstalled()) {
  if (pwaInstallBtn) {
    pwaInstallBtn.style.display = "none";
  }
  if (pwaBanner) {
    setTimeout(() => pwaBanner.classList.remove("hidden"), 1500);
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  
  if (!isIOS_PWA && !isAppInstalled() && pwaBanner) {
    setTimeout(() => pwaBanner.classList.remove("hidden"), 1500);
  }
});

if (pwaInstallBtn) {
  pwaInstallBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`Resultado de instalación: ${outcome}`);
    deferredPrompt = null;
    pwaBanner.classList.add("hidden");
  });
}

if (pwaCloseBtn) {
  pwaCloseBtn.addEventListener('click', () => {
    pwaBanner.classList.add("hidden");
  });
}

window.addEventListener('appinstalled', () => {
  console.log('Aplicación instalada correctamente.');
  deferredPrompt = null;
  if (pwaBanner) {
    pwaBanner.classList.add("hidden");
  }
});

// Registro del Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(registration => {
        registration.update();
        console.log('ServiceWorker registrado con éxito:', registration.scope);
      })
      .catch(err => {
        console.log('Error al registrar el ServiceWorker:', err);
      });
  });
}

aplicarIdioma();
cargarDatos();
