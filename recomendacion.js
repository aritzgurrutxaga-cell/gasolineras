// Banner «Más barato de lo habitual» entre la 1.ª y la 2.ª tarjeta,
// con panel desplegable tipo tooltip.
//
// Auditoría 20/12/2026: ya existe histórico persistente en el repo
// (historico_precios.json, generado por generar_recomendacion.py en el
// workflow de precios): un snapshot idempotente por día con medias y
// mínimos de diésel/G95 para España y Euskadi. Serie real desde el
// 15/12/2026 (la entrada del 08/12 es estimada y se excluye).
//
// Definición: media de hoy (último snapshot) frente a la media de las
// medias diarias anteriores (ventana de hasta 30 días), mismo
// combustible y mismo ámbito agregado (Euskadi si la zona de búsqueda
// está en Bizkaia/Gipuzkoa/Araba; si no, España). Nunca se compara el
// mínimo de una estación contra la media histórica. Con menos de 7
// días anteriores comparables se muestra el estado honesto de
// histórico insuficiente, sin inventar veredicto.
//
// La media de «frente a la media» de la tarjeta de ahorro es otra: la
// del conjunto de 20 km de la búsqueda. El tooltip lo aclara.
(function () {
  var contenedor = document.getElementById("recomendacion");
  if (!contenedor) return;
  var historico = null;
  var abierto = false;
  var zona = { ambito: "espana", combustible: "diesel", radio: 20 };
  var claveZona = "";

  var ESTADOS = {
    muy_bajo: { es: "Más barato de lo habitual", eu: "Ohi baino merkeago", icono: "baja" },
    algo_bajo: { es: "Algo más barato de lo habitual", eu: "Ohi baino apur bat merkeago", icono: "baja" },
    habitual: { es: "En su precio habitual", eu: "Ohiko prezioan", icono: "plano" },
    algo_alto: { es: "Algo más caro de lo habitual", eu: "Ohi baino apur bat garestiago", icono: "sube" },
    muy_alto: { es: "Más caro de lo habitual", eu: "Ohi baino garestiago", icono: "sube" },
    insuficiente: { es: "Reuniendo histórico para comparar", eu: "Historikoa osatzen alderatzeko", icono: "info" }
  };

  var TEXTOS = {
    es: {
      cerrar: "Cerrar detalle del precio",
      diesel: "Diésel", g95: "Gasolina 95",
      espana: "España", euskadi: "Euskadi",
      ambito: "Combustible y ámbito",
      mediaHoy: "Media de hoy",
      mediaHistorica: "Media histórica",
      diferencia: "Diferencia",
      rango: "Rango histórico (medias diarias)",
      ventana: "Ventana analizada",
      dias: "días",
      actualizacion: "Última actualización",
      diasGuardados: "Días comparables guardados",
      notaAhorro: "La media de la tarjeta de ahorro es la de las gasolineras a 20 km de tu búsqueda; esta comparación usa la media de todo el ámbito.",
      explicacionInsuficiente: function (n, desde) {
        return "Llevamos " + n + " de 7 días comparables" + (desde ? " desde el " + desde : "") +
          ". Con 7 días empezaremos a decir si está más barato o más caro de lo habitual.";
      },
      explicacion: function (ambito, combustible, pct) {
        var dir = pct < 0 ? "por debajo" : pct > 0 ? "por encima" : "igual que";
        return "La media de hoy de " + combustible.toLowerCase() + " en " + ambito + " está " +
          (pct === 0 ? dir + " su media histórica." : Math.abs(pct).toFixed(1).replace(".", ",") + " % " + dir + " de su media histórica.");
      }
    },
    eu: {
      cerrar: "Itxi prezioaren xehetasuna",
      diesel: "Diesel", g95: "95 gasolina",
      espana: "Espainia", euskadi: "Euskadi",
      ambito: "Erregaia eta eremua",
      mediaHoy: "Gaurko batez bestekoa",
      mediaHistorica: "Batez besteko historikoa",
      diferencia: "Aldea",
      rango: "Tarte historikoa (eguneko batez bestekoak)",
      ventana: "Aztertutako tartea",
      dias: "egun",
      actualizacion: "Azken eguneratzea",
      diasGuardados: "Gordetako egun alderagarriak",
      notaAhorro: "Aurrezpen-txarteleko batez bestekoa zure bilaketatik 20 km-ra dauden gasolindegiena da; alderaketa honek eremu osoko batez bestekoa erabiltzen du.",
      explicacionInsuficiente: function (n, desde) {
        return n + " egun alderagarri ditugu 7tik" + (desde ? ", " + desde + "tik" : "") +
          ". 7 egunekin hasiko gara ohikoa baino merkeago edo garestiago dagoen esaten.";
      },
      explicacion: function (ambito, combustible, pct) {
        return "Gaurko " + combustible.toLowerCase() + " batez bestekoa " + ambito + "n " +
          (pct === 0 ? "bere batez besteko historikoaren parean dago."
            : Math.abs(pct).toFixed(1).replace(".", ",") + " % " + (pct < 0 ? "beherago" : "gorago") + " dago bere batez besteko historikotik.");
      }
    }
  };

  function idioma() {
    try { return localStorage.getItem("lang_gasolineras") === "eu" ? "eu" : "es"; }
    catch (e) { return "es"; }
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function precio(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    return n.toFixed(3).replace(".", ",") + " €/L";
  }
  function fechaCorta(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? m[3] + "/" + m[2] + "/" + m[1] : null;
  }
  function iconoSvg(nombre) {
    var paths = {
      baja: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
      sube: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
      plano: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
      info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
    };
    return '<svg class="icono-svg recomendacion-icono" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[nombre] || paths.info) + "</svg>";
  }
  function campoMedia() {
    return zona.combustible === "g95" ? "g95_media" : "diesel_medio";
  }
  function serie() {
    if (!Array.isArray(historico)) return [];
    var campo = campoMedia();
    var porFecha = {};
    historico.forEach(function (h) {
      if (!h || !h.fecha || h.origen) return;
      var v = h[zona.ambito] && Number(h[zona.ambito][campo]);
      if (isFinite(v) && v > 0) porFecha[h.fecha] = v;
    });
    return Object.keys(porFecha).sort().map(function (f) {
      return { fecha: f, media: porFecha[f] };
    });
  }
  function calcular() {
    var s = serie();
    if (!s.length) return null;
    var hoy = s[s.length - 1];
    var limite = new Date(hoy.fecha + "T00:00:00Z").getTime() - 30 * 86400000;
    var previos = s.slice(0, -1).filter(function (d) {
      return new Date(d.fecha + "T00:00:00Z").getTime() >= limite;
    }).slice(-30);
    var r = { hoy: hoy, previos: previos, estado: "insuficiente",
      mediaHistorica: null, delta: null, deltaPct: null, rangoMin: null, rangoMax: null };
    if (previos.length < 7) return r;
    var medias = previos.map(function (d) { return d.media; });
    r.mediaHistorica = medias.reduce(function (a, b) { return a + b; }, 0) / medias.length;
    r.delta = hoy.media - r.mediaHistorica;
    r.deltaPct = (r.delta / r.mediaHistorica) * 100;
    r.rangoMin = Math.min.apply(null, medias);
    r.rangoMax = Math.max.apply(null, medias);
    var p = r.deltaPct;
    r.estado = p <= -4 ? "muy_bajo" : p <= -1.5 ? "algo_bajo"
      : p < 1.5 ? "habitual" : p < 4 ? "algo_alto" : "muy_alto";
    return r;
  }
  function fila(clave, valor) {
    if (!valor) return "";
    return '<div class="recomendacion-fila"><dt>' + esc(clave) + "</dt><dd>" + esc(valor) + "</dd></div>";
  }
  function pintar() {
    var r = calcular();
    if (!r) { contenedor.innerHTML = ""; return; }
    var lang = idioma();
    var t = TEXTOS[lang];
    var estado = ESTADOS[r.estado];
    var titulo = estado[lang];
    var ambitoNombre = zona.ambito === "euskadi" ? t.euskadi : t.espana;
    var combustibleNombre = zona.combustible === "g95" ? t.g95 : t.diesel;
    var panel = "";
    if (abierto) {
      var explicacion, filas;
      if (r.estado === "insuficiente") {
        explicacion = t.explicacionInsuficiente(r.previos.length,
          r.previos.length ? fechaCorta(r.previos[0].fecha) : fechaCorta(r.hoy.fecha));
        filas =
          fila(t.ambito, combustibleNombre + " · " + ambitoNombre) +
          fila(t.mediaHoy, precio(r.hoy.media)) +
          fila(t.diasGuardados, r.previos.length + " / 7") +
          fila(t.actualizacion, fechaCorta(r.hoy.fecha));
      } else {
        var signo = r.delta > 0 ? "+" : r.delta < 0 ? "−" : "";
        var dif = signo + Math.abs(r.delta).toFixed(3).replace(".", ",") + " €/L · " +
          signo + Math.abs(r.deltaPct).toFixed(1).replace(".", ",") + " %";
        explicacion = t.explicacion(ambitoNombre, combustibleNombre, r.deltaPct);
        filas =
          fila(t.ambito, combustibleNombre + " · " + ambitoNombre) +
          fila(t.mediaHoy, precio(r.hoy.media)) +
          fila(t.mediaHistorica, precio(r.mediaHistorica)) +
          fila(t.diferencia, dif) +
          fila(t.rango, precio(r.rangoMin) + " – " + precio(r.rangoMax)) +
          fila(t.ventana, r.previos.length + " " + t.dias + " · " +
            fechaCorta(r.previos[0].fecha) + " – " + fechaCorta(r.previos[r.previos.length - 1].fecha)) +
          fila(t.actualizacion, fechaCorta(r.hoy.fecha));
      }
      panel =
        '<section class="recomendacion-panel" id="recomendacion-panel" aria-label="' + esc(titulo) + '">' +
        '<div class="recomendacion-panel-cabecera"><strong>' + esc(titulo) + "</strong>" +
        '<button type="button" class="recomendacion-cerrar" aria-label="' + esc(t.cerrar) + '">×</button></div>' +
        '<p class="recomendacion-explicacion">' + esc(explicacion) + "</p>" +
        '<dl class="recomendacion-datos">' + filas + "</dl>" +
        '<p class="recomendacion-nota">' + esc(t.notaAhorro) + "</p>" +
        "</section>";
    }
    contenedor.className = "recomendacion recomendacion-" + r.estado;
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn" aria-expanded="' + abierto + '" aria-controls="recomendacion-panel">' +
      '<span class="recomendacion-titulo">' + iconoSvg(estado.icono) + "<span>" + esc(titulo) + "</span></span>" +
      '<svg class="recomendacion-chevron' + (abierto ? " abierto" : "") + '" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
      "</button>" + panel;
    contenedor.querySelector(".recomendacion-btn").addEventListener("click", function (e) {
      e.stopPropagation();
      abierto = !abierto;
      pintar();
    });
    var cerrar = contenedor.querySelector(".recomendacion-cerrar");
    if (cerrar) cerrar.addEventListener("click", function (e) {
      e.stopPropagation();
      abierto = false;
      pintar();
    });
  }
  function cerrarSiAbierto() {
    if (abierto) { abierto = false; pintar(); }
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") cerrarSiAbierto();
  });
  document.addEventListener("click", function (e) {
    if (!abierto) return;
    if (e.target.closest("[data-anillo], .fuel-btn, #btn-buscar-ajustes, #btn-mas-ruta, .btn-secundario-ruta, #btn-gps, #btn-ubicacion")) {
      cerrarSiAbierto();
    }
  }, true);
  document.addEventListener("gasolina-zona", function (e) {
    var d = e.detail || {};
    var nueva = {
      ambito: d.ambito === "euskadi" ? "euskadi" : "espana",
      combustible: d.combustible === "g95" ? "g95" : "diesel",
      radio: d.radio || 20
    };
    var clave = nueva.ambito + "|" + nueva.combustible + "|" + nueva.radio;
    if (clave === claveZona) return;
    claveZona = clave;
    zona = nueva;
    abierto = false;
    pintar();
  });
  try {
    if (localStorage.getItem("comb_gasolineras") === "G95") zona.combustible = "g95";
  } catch (e) {}
  fetch("./historico_precios.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (json) {
      if (!json) return;
      historico = json;
      pintar();
    })
    .catch(function () {});
  ["btn-eu", "btn-es"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", function () { setTimeout(pintar, 0); });
  });
})();
