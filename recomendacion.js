// Mini franja de espectro «Zona: En su precio habitual» sobre la
// 1.ª tarjeta de Cerca de mí, con panel desplegable anclado.
//
// Histórico persistente en el repo (historico_precios.json, generado
// por generar_recomendacion.py en el workflow de precios): snapshot
// idempotente por día con medias/mínimos diésel/G95 de España y
// Euskadi. Serie real desde el 15/12/2026 (la entrada del 08/12 es
// estimada y se excluye); sigue acumulándose sin reiniciar.
//
// Media de hoy frente a media de las medias diarias anteriores
// (ventana hasta 30 días), mismo combustible y ámbito agregado
// (Euskadi si la zona está en Bizkaia/Gipuzkoa/Araba; si no, España).
// Con menos de 7 días anteriores comparables la franja se muestra
// centrada en «En su precio habitual» / «Ohiko prezioan» (marcador
// al 50 %) y el panel solo enseña datos reales de hoy, sin inventar
// media ni rango históricos.
(function () {
  var contenedor = document.getElementById("recomendacion");
  if (!contenedor) return;
  var historico = null;
  var abierto = false;
  var zona = { ambito: "espana", combustible: "diesel", radio: 20, fechaDatos: null };
  var claveZona = "";

  var ESTADOS = {
    muy_bajo: { es: "Más barato de lo habitual", eu: "Ohi baino merkeago", icono: "baja" },
    algo_bajo: { es: "Algo más barato de lo habitual", eu: "Ohi baino apur bat merkeago", icono: "baja" },
    habitual: { es: "En su precio habitual", eu: "Ohiko prezioan", icono: "plano" },
    algo_alto: { es: "Algo más caro de lo habitual", eu: "Ohi baino apur bat garestiago", icono: "sube" },
    muy_alto: { es: "Más caro de lo habitual", eu: "Ohi baino garestiago", icono: "sube" }
  };

  var TEXTOS = {
    es: {
      cerrar: "Cerrar detalle del precio",
      prefijo: "Zona:", barato: "Barato", caro: "Caro",
      diesel: "Diésel", g95: "Gasolina 95",
      espana: "España", euskadi: "Euskadi",
      mediaHoy: "Media hoy",
      mediaUltimos: function (n) { return "Media últimos " + n + " días"; },
      rangoDias: function (n) { return "Rango " + n + " días"; },
      rangoHoy: "Rango hoy en la zona",
      ambitoPie: "Ámbito", actualizado: "Actualizado",
      dia: "día", dias: "días",
      resumenInsuficiente: "Referencia actual de tu zona con los datos disponibles.",
      resumen: function (pct, n) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",") + " %";
        if (Math.abs(pct) < 0.05) return "La media hoy en tu zona está en línea con su media de los últimos " + n + " días.";
        return "La media hoy en tu zona está un " + x + (pct < 0 ? " por debajo" : " por encima") +
          " de su media de los últimos " + n + " días.";
      }
    },
    eu: {
      cerrar: "Itxi prezioaren xehetasuna",
      prefijo: "Eremua:", barato: "Merke", caro: "Garesti",
      diesel: "Diesel", g95: "95 gasolina",
      espana: "Espainia", euskadi: "Euskadi",
      mediaHoy: "Gaurko batez bestekoa",
      mediaUltimos: function (n) { return "Azken " + n + " egunetako batez bestekoa"; },
      rangoDias: function (n) { return n + " egunetako tartea"; },
      rangoHoy: "Gaurko tartea eremuan",
      ambitoPie: "Eremua", actualizado: "Eguneratua",
      dia: "egun", dias: "egun",
      resumenInsuficiente: "Uneko erreferentzia zure eremuan eskuragarri dauden datuekin.",
      resumen: function (pct, n) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",") + " %";
        if (Math.abs(pct) < 0.05) return "Gaurko batez bestekoa zure eremuan azken " + n + " egunetako batez bestekoaren parean dago.";
        return "Gaurko batez bestekoa zure eremuan azken " + n + " egunetako batez bestekotik " + x +
          (pct < 0 ? " beherago" : " gorago") + " dago.";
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
  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : null;
  }
  function precio(v) {
    var n = num(v);
    return n == null ? null : n.toFixed(3).replace(".", ",") + " €/L";
  }
  function precioSinL(v) {
    var n = num(v);
    return n == null ? null : n.toFixed(3).replace(".", ",") + " €";
  }
  function fechaDM(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? m[3] + "/" + m[2] : null;
  }
  function actualizadoTxt(fechaSnapshot) {
    if (zona.fechaDatos) {
      var f = new Date(zona.fechaDatos);
      if (!isNaN(f.getTime())) {
        var dd = String(f.getDate()).padStart(2, "0");
        var mm = String(f.getMonth() + 1).padStart(2, "0");
        var hh = String(f.getHours()).padStart(2, "0");
        var min = String(f.getMinutes()).padStart(2, "0");
        return dd + "/" + mm + " " + hh + ":" + min;
      }
    }
    return fechaDM(fechaSnapshot);
  }
  function iconoSvg(nombre) {
    var paths = {
      baja: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
      sube: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
      plano: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'
    };
    return '<svg class="icono-svg recomendacion-icono" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[nombre] || paths.plano) + "</svg>";
  }
  function campos() {
    return zona.combustible === "g95"
      ? { media: "g95_media", minimo: "g95_minima", maximo: "g95_maxima" }
      : { media: "diesel_medio", minimo: "diesel_minimo", maximo: "diesel_maximo" };
  }
  function serie() {
    if (!Array.isArray(historico)) return [];
    var c = campos();
    var porFecha = {};
    historico.forEach(function (h) {
      if (!h || !h.fecha || h.origen) return;
      var datos = h[zona.ambito] || {};
      var v = num(datos[c.media]);
      if (v != null) porFecha[h.fecha] = { fecha: h.fecha, media: v, minimo: num(datos[c.minimo]), maximo: num(datos[c.maximo]) };
    });
    return Object.keys(porFecha).sort().map(function (f) { return porFecha[f]; });
  }
  function calcular() {
    var s = serie();
    if (!s.length) return null;
    var hoy = s[s.length - 1];
    var limite = new Date(hoy.fecha + "T00:00:00Z").getTime() - 30 * 86400000;
    var previos = s.slice(0, -1).filter(function (d) {
      return new Date(d.fecha + "T00:00:00Z").getTime() >= limite;
    }).slice(-30);
    var r = { hoy: hoy, previos: previos, totalDias: s.length, suficiente: previos.length >= 7,
      estado: "habitual", mediaHistorica: null, delta: null, deltaPct: null,
      rangoMin: null, rangoMax: null, pos: 50 };
    if (!r.suficiente) return r;
    var medias = previos.map(function (d) { return d.media; });
    r.mediaHistorica = medias.reduce(function (a, b) { return a + b; }, 0) / medias.length;
    r.delta = hoy.media - r.mediaHistorica;
    r.deltaPct = (r.delta / r.mediaHistorica) * 100;
    r.rangoMin = Math.min.apply(null, medias);
    r.rangoMax = Math.max.apply(null, medias);
    var p = r.deltaPct;
    r.estado = p <= -4 ? "muy_bajo" : p <= -1.5 ? "algo_bajo"
      : p < 1.5 ? "habitual" : p < 4 ? "algo_alto" : "muy_alto";
    r.pos = Math.min(1, Math.max(0, (p + 5) / 10)) * 100;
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
      var resumen, filas, pie;
      var act = actualizadoTxt(r.hoy.fecha);
      if (!r.suficiente) {
        resumen = t.resumenInsuficiente;
        filas = fila(t.mediaHoy + " · " + combustibleNombre, precio(r.hoy.media));
        if (r.hoy.minimo != null && r.hoy.maximo != null) {
          filas += fila(t.rangoHoy, precioSinL(r.hoy.minimo) + " – " + precio(r.hoy.maximo));
        }
        pie = t.ambitoPie + ": " + ambitoNombre +
          (r.totalDias >= 1 ? " · " + r.totalDias + " " + (r.totalDias === 1 ? t.dia : t.dias) : "") +
          (act ? " · " + t.actualizado + " " + act : "");
      } else {
        var n = r.previos.length;
        var signo = r.delta > 0 ? "+" : r.delta < 0 ? "−" : "";
        resumen = t.resumen(r.deltaPct, n);
        filas =
          fila(t.mediaHoy + " · " + combustibleNombre, precio(r.hoy.media)) +
          fila(t.mediaUltimos(n), precio(r.mediaHistorica) + " (" + signo +
            Math.abs(r.delta).toFixed(3).replace(".", ",") + " €)") +
          fila(t.rangoDias(n), precioSinL(r.rangoMin) + " – " + precio(r.rangoMax));
        pie = t.ambitoPie + ": " + ambitoNombre + (act ? " · " + t.actualizado + " " + act : "");
      }
      panel =
        '<section class="recomendacion-panel" id="recomendacion-panel" aria-label="' + esc(titulo) + '">' +
        '<div class="recomendacion-panel-cabecera"><strong>' + esc(titulo) + "</strong>" +
        '<button type="button" class="recomendacion-cerrar" aria-label="' + esc(t.cerrar) + '">×</button></div>' +
        '<p class="recomendacion-explicacion">' + esc(resumen) + "</p>" +
        '<dl class="recomendacion-datos">' + filas + "</dl>" +
        '<p class="recomendacion-nota">' + esc(pie) + "</p>" +
        "</section>";
    }
    contenedor.className = "recomendacion recomendacion-" + r.estado + (contenedor.classList.contains("hidden") ? " hidden" : "");
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn franja-espectro' + (abierto ? " abierta" : "") +
      '" aria-expanded="' + abierto + '" aria-controls="recomendacion-panel">' +
      '<span class="franja-fila">' + iconoSvg(estado.icono) +
      '<span class="franja-prefijo">' + esc(t.prefijo) + "</span>" +
      '<span class="franja-estado">' + esc(titulo) + "</span>" +
      '<svg class="recomendacion-chevron' + (abierto ? " abierto" : "") + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
      "</span>" +
      '<span class="franja-fila franja-espectro-fila">' +
      '<span class="franja-extremo franja-barato">' + esc(t.barato) + "</span>" +
      '<span class="franja-barra"><span class="franja-centro"></span>' +
      '<span class="franja-marcador" style="left:' + r.pos.toFixed(1) + '%"></span></span>' +
      '<span class="franja-extremo franja-caro">' + esc(t.caro) + "</span>" +
      "</span></button>" + panel;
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
      radio: d.radio || 20,
      fechaDatos: d.fechaDatos || zona.fechaDatos
    };
    var clave = nueva.ambito + "|" + nueva.combustible + "|" + nueva.radio;
    zona = nueva;
    if (clave === claveZona) return;
    claveZona = clave;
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
