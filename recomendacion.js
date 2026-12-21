// Franja de histórico real: no se muestran niveles, tendencias ni curvas
// hasta disponer de al menos siete días previos comparables.
(function () {
  var contenedor = document.getElementById("recomendacion");
  if (!contenedor) return;
  var historico = null;
  var abierto = false;
  var zona = { ambito: "espana", combustible: "diesel", radio: 20, fechaDatos: null };
  var claveZona = "";

  var TEXTOS = {
    es: {
      cerrar: "Cerrar detalle del precio",
      insuficiente: "Histórico insuficiente",
      barato: "barato", caro: "caro",
      diesel: "Diésel", g95: "Gasolina 95",
      espana: "España", euskadi: "Euskadi",
      mediaHoy: "Media hoy",
      mediaUltimos: function (n) { return "Media últimos " + n + " días"; },
      tendencia7: "Tendencia 7 días",
      rangoDias: function (n) { return "Rango " + n + " días"; },
      rangoHoy: "Rango hoy en la zona",
      ambitoPie: "Ámbito", actualizado: "Actualizado",
      dia: "día", dias: "días", sieteDias: "7 días",
      nivel: { barato: "Barato", habitual: "Habitual", caro: "Caro" },
      tendencia: { baja: "Bajando", estable: "Estable", sube: "Subiendo" },
      pctNivel: function (nivel, pct) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",");
        if (nivel === "barato") return "(−" + x + " %)";
        if (nivel === "caro") return "(+" + x + " %)";
        return "(±" + x + " %)";
      },
      resumenInsuficiente: "Aún no hay siete días previos de datos reales para comparar. No se calcula una tendencia ni un nivel de precio.",
      resumen: function (pct, n, tendTxt) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",") + " %";
        var base;
        if (Math.abs(pct) < 0.05) base = "La media hoy en tu zona está en línea con su media de los últimos " + n + " días";
        else base = "La media hoy en tu zona está un " + x + (pct < 0 ? " por debajo" : " por encima") +
          " de su media de los últimos " + n + " días";
        return base + (tendTxt ? ", y en los últimos 7 días va " + tendTxt + "." : ".");
      },
      tendResumen: { baja: "bajando", estable: "estable", sube: "subiendo" }
    },
    eu: {
      cerrar: "Itxi prezioaren xehetasuna",
      insuficiente: "Historia nahikorik ez",
      barato: "merke", caro: "garesti",
      diesel: "Diesel", g95: "95 gasolina",
      espana: "Espainia", euskadi: "Euskadi",
      mediaHoy: "Gaurko batez bestekoa",
      mediaUltimos: function (n) { return "Azken " + n + " egunetako batez bestekoa"; },
      tendencia7: "7 eguneko joera",
      rangoDias: function (n) { return n + " egunetako tartea"; },
      rangoHoy: "Gaurko tartea eremuan",
      ambitoPie: "Eremua", actualizado: "Eguneratua",
      dia: "egun", dias: "egun", sieteDias: "7 egun",
      nivel: { barato: "Merke", habitual: "Ohikoa", caro: "Garesti" },
      tendencia: { baja: "Jaisten", estable: "Egonkor", sube: "Igotzen" },
      pctNivel: function (nivel, pct) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",");
        if (nivel === "barato") return "(−% " + x + ")";
        if (nivel === "caro") return "(+% " + x + ")";
        return "(±% " + x + ")";
      },
      resumenInsuficiente: "Oraindik ez dago zazpi eguneko benetako daturik alderatzeko. Ez da prezio-mailarik edo joerarik kalkulatzen.",
      resumen: function (pct, n, tendTxt) {
        var x = Math.abs(pct).toFixed(1).replace(".", ",") + " %";
        var base;
        if (Math.abs(pct) < 0.05) base = "Gaurko batez bestekoa zure eremuan azken " + n + " egunetako batez bestekoaren parean dago";
        else base = "Gaurko batez bestekoa zure eremuan azken " + n + " egunetako batez bestekotik " + x +
          (pct < 0 ? " beherago" : " gorago") + " dago";
        return base + (tendTxt ? ", eta azken 7 egunetan " + tendTxt + "." : ".");
      },
      tendResumen: { baja: "jaisten ari da", estable: "egonkor dago", sube: "igotzen ari da" }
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
  function conSigno(v, dec) {
    var s = v > 0 ? "+" : v < 0 ? "−" : "";
    return s + Math.abs(v).toFixed(dec).replace(".", ",");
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
  function iconoSvg(nombre, px) {
    var paths = {
      baja: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
      sube: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
      estable: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
      etiqueta: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>'
    };
    return '<svg class="icono-svg franja-icono" viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[nombre] || paths.estable) + "</svg>";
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
  function posDe(pct) {
    return Math.min(1, Math.max(0, (pct + 5) / 10)) * 100;
  }
  function calcular() {
    var s = serie();
    if (!s.length) return null;
    var hoy = s[s.length - 1];
    var hoyMs = new Date(hoy.fecha + "T00:00:00Z").getTime();
    var limite = hoyMs - 30 * 86400000;
    var previos = s.slice(0, -1).filter(function (d) {
      return new Date(d.fecha + "T00:00:00Z").getTime() >= limite;
    }).slice(-30);
    var r = { hoy: hoy, previos: previos, totalDias: s.length, suficiente: previos.length >= 7,
      provisional: false,
      nivel: "habitual", mediaHistorica: null, delta: null, deltaPct: null,
      rangoMin: null, rangoMax: null, pos: 50,
      hace7: null, delta7: null, delta7Pct: null, tendencia: null, pos7: null,
      spark: [] };
    var medias = previos.map(function (d) { return d.media; });
    r.mediaHistorica = medias.reduce(function (a, b) { return a + b; }, 0) / medias.length;
    r.delta = hoy.media - r.mediaHistorica;
    r.deltaPct = (r.delta / r.mediaHistorica) * 100;
    r.rangoMin = Math.min.apply(null, medias);
    r.rangoMax = Math.max.apply(null, medias);
    r.nivel = r.deltaPct <= -1.5 ? "barato" : r.deltaPct >= 1.5 ? "caro" : "habitual";
    r.pos = posDe(r.deltaPct);
    // Snapshot de hace 7 días: el día real más cercano entre 5 y 8 atrás.
    var mejor = null;
    s.slice(0, -1).forEach(function (d) {
      var dias = Math.round((hoyMs - new Date(d.fecha + "T00:00:00Z").getTime()) / 86400000);
      if (dias >= 5 && dias <= 8 && (!mejor || Math.abs(dias - 7) < Math.abs(mejor.dias - 7))) {
        mejor = { datos: d, dias: dias };
      }
    });
    if (mejor) {
      r.hace7 = mejor.datos;
      r.delta7 = hoy.media - mejor.datos.media;
      r.delta7Pct = (r.delta7 / mejor.datos.media) * 100;
      r.tendencia = r.delta7Pct <= -0.5 ? "baja" : r.delta7Pct >= 0.5 ? "sube" : "estable";
      r.pos7 = posDe(((mejor.datos.media - r.mediaHistorica) / r.mediaHistorica) * 100);
      r.spark = s.filter(function (d) {
        return new Date(d.fecha + "T00:00:00Z").getTime() >= hoyMs - 7 * 86400000;
      }).slice(-8);
      if (r.spark.length < 2) r.spark = [];
    }
    return r;
  }
  function sparklineSvg(r) {
    if (!r.spark.length) return "";
    var vals = r.spark.map(function (d) { return d.media; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var rango = max - min || 0.001;
    var W = 44, H = 16, pad = 2;
    var pts = vals.map(function (v, i) {
      var x = pad + (W - pad * 2) * (vals.length === 1 ? 0.5 : i / (vals.length - 1));
      var y = pad + (H - pad * 2) * (1 - (v - min) / rango);
      return [x, y];
    });
    var linea = pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    var area = "M" + pts[0][0].toFixed(1) + "," + H + " L" +
      pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" L") +
      " L" + pts[pts.length - 1][0].toFixed(1) + "," + H + " Z";
    var color = r.tendencia === "baja" ? "#2f8f63" : r.tendencia === "sube" ? "#c27d2c" : "#64748b";
    return '<svg class="franja-spark" viewBox="0 0 44 16" width="44" height="16" aria-hidden="true">' +
      '<path d="' + area + '" fill="' + color + '" fill-opacity="0.10" stroke="none"/>' +
      '<polyline points="' + linea + '" fill="none" stroke="' + color +
      '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function fila(clave, valor, clase) {
    if (!valor) return "";
    return '<div class="recomendacion-fila' + (clase ? " " + clase : "") + '"><dt>' + esc(clave) + "</dt><dd>" + esc(valor) + "</dd></div>";
  }
  function pintar() {
    var r = calcular();
    if (!r) { contenedor.innerHTML = ""; return; }
    var lang = idioma();
    var t = TEXTOS[lang];
    if (!r.suficiente) {
      var area = zona.ambito === "euskadi" ? t.euskadi : t.espana;
      var fuel = zona.combustible === "g95" ? t.g95 : t.diesel;
      var fecha = actualizadoTxt(r.hoy.fecha);
      var detalle = t.resumenInsuficiente;
      var panelInsuficiente = abierto
        ? '<section class="recomendacion-panel" id="recomendacion-panel" aria-label="' + esc(t.insuficiente) + '">' +
          '<div class="recomendacion-panel-cabecera"><strong>' + esc(t.insuficiente) + '</strong>' +
          '<button type="button" class="recomendacion-cerrar" aria-label="' + esc(t.cerrar) + '">×</button></div>' +
          '<p class="recomendacion-explicacion">' + esc(detalle) + '</p>' +
          '<dl class="recomendacion-datos">' + fila(t.mediaHoy + " · " + fuel, precio(r.hoy.media)) + '</dl>' +
          '<p class="recomendacion-nota">' + esc(t.ambitoPie + ": " + area + (fecha ? " · " + t.actualizado + " " + fecha : "")) + '</p></section>'
        : "";
      contenedor.className = "recomendacion";
      contenedor.innerHTML =
        '<button type="button" class="recomendacion-btn franja-espectro' + (abierto ? " abierta" : "") +
        '" aria-expanded="' + abierto + '" aria-controls="recomendacion-panel">' +
        '<span class="franja-fila franja-fila-superior"><span class="franja-pastilla franja-tend-estable">' +
        esc(t.insuficiente) + '</span><svg class="recomendacion-chevron' + (abierto ? " abierto" : "") +
        '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></button>' +
        panelInsuficiente;
      contenedor.querySelector(".recomendacion-btn").addEventListener("click", function (e) {
        e.stopPropagation(); abierto = !abierto; pintar();
      });
      var cerrarInsuficiente = contenedor.querySelector(".recomendacion-cerrar");
      if (cerrarInsuficiente) cerrarInsuficiente.addEventListener("click", function (e) {
        e.stopPropagation(); abierto = false; pintar();
      });
      return;
    }
    var ambitoNombre = zona.ambito === "euskadi" ? t.euskadi : t.espana;
    var combustibleNombre = zona.combustible === "g95" ? t.g95 : t.diesel;
    var nivelTxt = t.nivel[r.nivel] + " " + t.pctNivel(r.nivel, r.deltaPct);
    var panel = "";
    if (abierto) {
      var resumen, filas, pie;
      var act = actualizadoTxt(r.hoy.fecha);
      var n = r.previos.length;
      resumen = t.resumen(r.deltaPct, n, r.tendencia ? t.tendResumen[r.tendencia] : null);
      filas =
        fila(t.mediaHoy + " · " + combustibleNombre, precio(r.hoy.media)) +
        fila(t.mediaUltimos(n), precio(r.mediaHistorica) + " (" + conSigno(r.delta, 3) +
          " € · " + conSigno(r.deltaPct, 1) + " %)");
      if (r.tendencia) {
        filas += fila(t.tendencia7,
          t.tendencia[r.tendencia] + " (" + conSigno(r.delta7, 3) + " € · " +
          conSigno(r.delta7Pct, 1) + " %)",
          "recomendacion-fila-tend-" + r.tendencia);
      }
      filas += fila(t.rangoDias(n), precioSinL(r.rangoMin) + " – " + precio(r.rangoMax));
      pie = t.ambitoPie + ": " + ambitoNombre + (act ? " · " + t.actualizado + " " + act : "");
      panel =
        '<section class="recomendacion-panel" id="recomendacion-panel" aria-label="' + esc(nivelTxt) + '">' +
        '<div class="recomendacion-panel-cabecera"><strong>' + esc(nivelTxt) + "</strong>" +
        '<button type="button" class="recomendacion-cerrar" aria-label="' + esc(t.cerrar) + '">×</button></div>' +
        '<p class="recomendacion-explicacion">' + esc(resumen) + "</p>" +
        '<dl class="recomendacion-datos">' + filas + "</dl>" +
        '<p class="recomendacion-nota">' + esc(pie) + "</p>" +
        "</section>";
    }
    // Fila superior: solo tendencia + sparkline + chevron. La pastilla
    // de nivel (Barato/Habitual/Caro con %) se quitó el 20/12/2026 a
    // petición de Aritz; el nivel sigue en el panel desplegable.
    var pastillas = "";
    if (r.tendencia) {
      pastillas += '<span class="franja-pastilla franja-tend-' + r.tendencia + '">' +
        iconoSvg(r.tendencia, 12) + esc(t.tendencia[r.tendencia]) + "</span>";
    }
    var derecha = "";
    if (r.spark.length) {
      derecha = '<span class="franja-spark-wrap"><span class="franja-spark-label">' +
        esc(t.sieteDias) + "</span>" + sparklineSvg(r) + "</span>";
    }
    // Estela de movimiento de pos7 a posHoy, solo si se mueve de verdad.
    var estela = "";
    if (r.pos7 != null && Math.abs(r.delta7Pct) >= 0.5 &&
        Math.abs(r.pos - r.pos7) >= 3) {
      var izq = Math.min(r.pos, r.pos7), ancho = Math.abs(r.pos - r.pos7);
      var dir = r.pos < r.pos7 ? "baja" : "sube";
      estela =
        '<span class="franja-estela franja-estela-' + dir + '" style="left:' +
        izq.toFixed(1) + "%;width:" + ancho.toFixed(1) + '%"></span>' +
        '<span class="franja-origen franja-origen-' + dir + '" style="left:' +
        r.pos7.toFixed(1) + '%"></span>' +
        '<span class="franja-punta franja-punta-' + dir + '" style="left:' +
        r.pos.toFixed(1) + '%"></span>';
    }
    contenedor.className = "recomendacion recomendacion-nivel-" + r.nivel +
      (contenedor.classList.contains("hidden") ? " hidden" : "");
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn franja-espectro' + (abierto ? " abierta" : "") +
      '" aria-expanded="' + abierto + '" aria-controls="recomendacion-panel">' +
      '<span class="franja-fila franja-fila-superior">' + pastillas + derecha +
      '<svg class="recomendacion-chevron' + (abierto ? " abierto" : "") + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
      "</span>" +
      '<span class="franja-fila franja-espectro-fila">' +
      '<span class="franja-extremo franja-barato">' + esc(t.barato) + "</span>" +
      '<span class="franja-barra"><span class="franja-centro"></span>' + estela +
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
