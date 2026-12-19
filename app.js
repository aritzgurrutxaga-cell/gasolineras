const TRAD = {
  eu: {
    subtitulo: "Konparatu prezioak eta aurreztu depositua betetzean.",
    btn_inicio: "Erakutsi gasolindegiak",
    btn_inicio_sub: "Gomendagarria da kokapena onartzea bilatzeko",
    localizando: "⏳ Kokapena bilatzen...",
    localizando_countdown: "⏳ Kokapena bilatzen... {s} segundo",
    localizando_countdown_plural: "⏳ Kokapena bilatzen... {s} segundo",
    escribe_muni: "Idatzi zure udalerria:",
    placeholder: "Bilatu...",
    btn_confirmar: "🔍 Bilatu",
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
    subtitulo: "Compara precios en tiempo real y ahorra en cada repostaje.",
    btn_inicio: "Mostrar gasolineras",
    btn_inicio_sub: "Es recomendable permitir la ubicación para buscar",
    localizando: "⏳ Localizando...",
    localizando_countdown: "⏳ Localizando... {s} segundo",
    localizando_countdown_plural: "⏳ Localizando... {s} segundos",
    escribe_muni: "Escribe tu municipio:",
    placeholder: "Buscar...",
    btn_confirmar: "✅ Confirmar selección",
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
  return '<svg class="icono-svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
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
  const savedRadio = localStorage.getItem("radio_gasolineras");
  if (savedRadio) {
    radioKm = Number(savedRadio);
  }
} catch (e) {
  console.warn("El acceso a localStorage está restringido.");
}

let latRef = null;
let lonRef = null;
let muniRef = null;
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
  if (nombre === "manual") pantallaManual.classList.remove("hidden");
  if (nombre === "resultados") pantallaResultados.classList.remove("hidden");
}

let fechaDescargaDatos = null;

function pintarFechaDatos() {
  const fechaDatos = document.getElementById("fecha-datos");
  if (!fechaDatos || !fechaDescargaDatos) return;
  const f = new Date(fechaDescargaDatos);
  if (Number.isNaN(f.getTime())) return;
  const fechaTxt = f.toLocaleDateString(lang === "eu" ? "eu-ES" : "es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
  const horaTxt = f.toLocaleTimeString(lang === "eu" ? "eu-ES" : "es-ES", { hour: "2-digit", minute: "2-digit" });
  fechaDatos.textContent = (lang === "eu" ? "Datuak: " : "Datos del ") + fechaTxt + " " + horaTxt;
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
  btnUbicacionText.innerHTML = iconoSvg("pin", 18) + "<span>" + escapeHtml(t().btn_inicio) + "</span>";
  btnUbicacionSub.textContent = t().btn_inicio_sub;
  textoMunicipio.innerHTML = iconoSvg("pin", 14) + "<span>" + escapeHtml(t().escribe_muni) + "</span>";
  inputMunicipio.placeholder = t().placeholder;
  btnConfirmar.textContent = t().btn_confirmar;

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

  if (!pantallaResultados.classList.contains("hidden")) {
    pintarResultados();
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

  document.querySelectorAll(".radio-btn").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.radio) === radioKm);
  });

  document.querySelectorAll(".fuel-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.fuel === tipoCombustible);
  });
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
  return bloque("pin", distancia) + bloque("car", minutos);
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
  try {
    await Promise.all(tandas.map(async tanda => {
      const coordsEst = tanda.map(p => p.g.lon_num + "," + p.g.lat_num).join(";");
      const idxs = tanda.map((_, j) => j + 1).join(";");
      const url = "https://router.project-osrm.org/table/v1/driving/"
        + lonRef + "," + latRef + ";" + coordsEst
        + "?sources=0&destinations=" + idxs + "&annotations=duration,distance";
      const res = await fetch(url);
      if (!res.ok) throw new Error("OSRM " + res.status);
      const payload = await res.json();
      tanda.forEach((p, j) => {
        const seg = payload.durations && payload.durations[0] ? payload.durations[0][j] : null;
        const metros = payload.distances && payload.distances[0] ? payload.distances[0][j] : null;
        if (seg == null || metros == null) return;
        const dato = { seg, metros };
        cacheMinutosSeg.set(p.clave, dato);
        datosCarretera.set(p.idx, dato);
      });
    }));
  } catch (e) {
    return null;
  }
  return datosCarretera;
}

async function pintarResultados() {
  const token = ++tokenMinutos;
  guardarEstado();

  if (!muniRef) {
    if (tituloResultados) tituloResultados.textContent = lang === "eu" ? "Emaitzak" : "Resultados";
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().seleccione_municipio)}</div>`;
    return;
  }

  if (tituloResultados) {
    if (muniRef === "GPS") {
      tituloResultados.textContent = lang === "eu" ? "Zure kokapenetik gertuko emaitzak" : "Resultados cerca de tu ubicación";
    } else {
      tituloResultados.textContent = t().titulo_resultados.replace("{m}", muniRef);
    }
  }

  const colPrecio = tipoCombustible === "Diésel" ? "precio_diesel_num" : "precio_g95_num";

  // Candidatas en línea recta dentro del radio: la distancia por carretera
  // nunca es menor, así que ninguna que cumpla el radio por carretera queda fuera
  const candidatas = datos
    .filter(g => !Number.isNaN(g.lat_num) && !Number.isNaN(g.lon_num))
    .map(g => ({
      ...g,
      distancia: calcularDistancia(latRef, lonRef, g.lat_num, g.lon_num)
    }))
    .filter(g => !Number.isNaN(g.distancia) && g.distancia <= radioKm)
    .sort((a, b) => {
      const pa = Number.isFinite(a[colPrecio]) ? a[colPrecio] : Number.POSITIVE_INFINITY;
      const pb = Number.isFinite(b[colPrecio]) ? b[colPrecio] : Number.POSITIVE_INFINITY;
      if (pa !== pb) return pa - pb;
      return a.distancia - b.distancia;
    });

  if (candidatas.length === 0) {
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().sin_resultados)}</div>`;
    return;
  }

  // Distancia y minutos por carretera (OSRM); el radio también se aplica
  // sobre los km por carretera, no sobre la línea recta
  const claveBase = latRef.toFixed(3) + "," + lonRef.toFixed(3) + "|";
  const hayPendientes = candidatas.some(g =>
    !cacheMinutosSeg.has(claveBase + g.lat_num.toFixed(5) + "," + g.lon_num.toFixed(5)));
  if (hayPendientes) {
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().calculando_distancias)}</div>`;
  }
  const datosCarretera = await obtenerDatosCarretera(candidatas);
  if (token !== tokenMinutos) return; // ya hay resultados más nuevos en pantalla

  let filtradas = candidatas.map((g, idx) => ({
    ...g,
    carretera: datosCarretera ? datosCarretera.get(idx) || null : null
  }));
  if (datosCarretera) {
    filtradas = filtradas.filter(g => g.carretera && g.carretera.metros / 1000 <= radioKm);
  }
  // Si OSRM no responde se muestran las candidatas sin distancia,
  // nunca con la distancia en línea recta

  if (filtradas.length === 0) {
    resultados.innerHTML = `<div class="mensaje">${escapeHtml(t().sin_resultados)}</div>`;
    return;
  }

  const preciosValidos = filtradas.map(g => g[colPrecio]).filter(p => Number.isFinite(p));
  const precioMin = Math.min(...preciosValidos);
  // Ahorro frente a la media de la lista, no frente a la más cara:
  // contra el máximo la cifra salía inflada.
  const precioMedio = preciosValidos.reduce((s, p) => s + p, 0) / preciosValidos.length;

  resultados.innerHTML = filtradas.map(g => {
    const esMasBarata = g[colPrecio] === precioMin;
    const precioGrande = Number.isFinite(g[colPrecio])
      ? g[colPrecio].toFixed(3).replace(".", ",") + "\u00A0€/L"
      : "N/A";
    const ahorro = Number.isFinite(g[colPrecio]) && precioMedio > g[colPrecio]
      ? ((precioMedio - g[colPrecio]) * 60).toFixed(2).replace(".", ",")
      : null;
    const diesel = Number.isFinite(g.precio_diesel_num) && g["Precio Gasoleo A"]
      ? `${escapeHtml(g["Precio Gasoleo A"])}\u00A0€`
      : "N/A";
    const g95 = Number.isFinite(g.precio_g95_num) && g["Precio Gasolina 95 E5"]
      ? `${escapeHtml(g["Precio Gasolina 95 E5"])}\u00A0€`
      : "N/A";
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${g.lat_num},${g.lon_num}`;

    return `
      <article class="gasolinera-card${esMasBarata ? " destacada" : ""}">
        <div>
          <h3><span class="nombre-gas">${escapeHtml(g["Rótulo"] || "")}</span></h3>
          <p class="municipio meta-linea"><span>${escapeHtml(g["Municipio"] || "")}</span>${textoDistanciaMin(g.carretera)}</p>
          <p class="otros-precios">${lang === "eu" ? "Diesel" : "Diésel"} ${diesel} · G95 ${g95}</p>
          ${ahorro ? `<p class="ahorro">${lang === "eu" ? `${ahorro} € aurrezten duzu betetze bakoitzean <span class="nowrap">(batez bestekoaren aldean)</span>` : `Ahorras ${ahorro} € por repostaje <span class="nowrap">frente a la media</span>`}</p>` : ""}
        </div>
        <div class="col-precio">
          ${esMasBarata ? `<span class="badge-barata">${lang === "eu" ? "Merkeena" : "La más barata"}</span>` : `<span class="badge-hueco"></span>`}
          <div class="precio-grande">${precioGrande}</div>
          <a class="btn-navegar" href="${mapsUrl}" target="_blank" rel="noopener noreferrer"><svg class="icono-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(t().navegar)}</span></a>
        </div>
      </article>
    `;
  }).join("");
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
  textoMunicipio.innerHTML = iconoSvg("pin", 14) + "<span>" + escapeHtml(t().escribe_muni) + "</span>";
  pintarSugerencias(inputMunicipio, sugerenciasMunicipio);
});

inputMunicipioAjustes.addEventListener("input", () => {
  pintarSugerencias(inputMunicipioAjustes, sugerenciasMunicipioAjustes);
});

btnClearMuni.addEventListener("click", () => {
  inputMunicipioAjustes.value = "";
  muniRef = null;
  latRef = null;
  lonRef = null;
  ocultarSugerencias();
  sincronizarFiltrosUI();
  pintarResultados();
  inputMunicipioAjustes.focus();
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
    latRef = coords.lat;
    lonRef = coords.lon;
  }

  ocultarSugerencias();
  sincronizarFiltrosUI();
  pintarResultados();
});

btnConfirmar.addEventListener("click", () => {
  buscarPorMunicipio(inputMunicipio.value);
});

inputMunicipio.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    buscarPorMunicipio(inputMunicipio.value);
  }
});

inputMunicipioAjustes.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    const municipioElegido = buscarMunicipioValido(inputMunicipioAjustes.value);

    if (municipioElegido) {
      const coords = obtenerCoordenadasMunicipio(municipioElegido);
      if (coords) {
        muniRef = municipioElegido;
        latRef = coords.lat;
        lonRef = coords.lon;
      }
    }
    ocultarSugerencias();
    sincronizarFiltrosUI();
    pintarResultados();
  }
});

document.querySelectorAll(".radio-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    radioKm = Number(btn.dataset.radio);
    sincronizarFiltrosUI();
    pintarResultados();
  });
});

document.querySelectorAll(".fuel-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    tipoCombustible = btn.dataset.fuel;
    sincronizarFiltrosUI();
    pintarResultados();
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
