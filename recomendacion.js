// Banner «Nuestro consejo» con panel desplegable tipo tooltip.
// Datos reales de recomendacion.json (generar_recomendacion.py):
// estado, fecha, titulo{es,eu}, puntos{es,eu} (tendencia, más barata
// de Euskadi, recomendación y 1 noticia), datos{espana,euskadi} con
// diesel_medio/diesel_minimo/g95_media/g95_minima, y fuentes[].
(function () {
  var contenedor = document.getElementById("recomendacion");
  if (!contenedor) return;
  var datos = null;
  var abierto = false;

  var TEXTOS = {
    es: {
      cerrar: "Cerrar detalle del consejo",
      fecha: "Fecha del consejo",
      espana: "España",
      euskadi: "Euskadi",
      dieselMedio: "Diésel medio",
      dieselMinimo: "Diésel mínimo",
      g95Media: "Gasolina 95 media",
      g95Minima: "Gasolina 95 mínima",
      fuentes: "Fuentes",
      fuenteMinisterio: "Precios oficiales del Ministerio",
      noticia: "Noticia citada"
    },
    eu: {
      cerrar: "Itxi aholkuaren xehetasuna",
      fecha: "Aholkuaren data",
      espana: "Espainia",
      euskadi: "Euskadi",
      dieselMedio: "Batez besteko diesela",
      dieselMinimo: "Diesel merkeena",
      g95Media: "Batez besteko 95 gasolina",
      g95Minima: "95 gasolina merkeena",
      fuentes: "Iturriak",
      fuenteMinisterio: "Ministerioaren prezio ofizialak",
      noticia: "Aipatutako albistea"
    }
  };

  function idioma() {
    try {
      return localStorage.getItem("lang_gasolineras") === "eu" ? "eu" : "es";
    } catch (e) {
      return "es";
    }
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function precio(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    return n.toFixed(3).replace(".", ",") + "\u00A0€/L";
  }

  function fechaCorta(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? m[3] + "/" + m[2] + "/" + m[1] : null;
  }

  function fila(clave, valor) {
    if (!valor) return "";
    return '<div class="recomendacion-fila"><dt>' + esc(clave) + "</dt><dd>" + esc(valor) + "</dd></div>";
  }

  function bloqueDatos(nombre, d, t) {
    if (!d) return "";
    var filas =
      fila(t.dieselMedio, precio(d.diesel_medio)) +
      fila(t.dieselMinimo, precio(d.diesel_minimo)) +
      fila(t.g95Media, precio(d.g95_media)) +
      fila(t.g95Minima, precio(d.g95_minima));
    if (!filas) return "";
    return '<h4 class="recomendacion-ambito">' + esc(nombre) + '</h4><dl class="recomendacion-datos">' + filas + "</dl>";
  }

  function pintar() {
    if (!datos) return;
    var lang = idioma();
    var t = TEXTOS[lang];
    var tituloPlano = ((datos.titulo && datos.titulo[lang]) || "").replace(/^💡\s*/, "");
    if (!tituloPlano) { contenedor.innerHTML = ""; return; }
    var titulo = esc(tituloPlano).replace("Behar duzunean bete", '<span class="nowrap">Behar duzunean bete</span>');
    var puntos = ((datos.puntos && datos.puntos[lang]) || []).filter(Boolean);
    var clase = "recomendacion-" + (datos.estado || "neutro");

    var panel = "";
    if (abierto) {
      var fuentes = (datos.fuentes || []).filter(Boolean).map(function (f) {
        if (/^https?:\/\//.test(f)) {
          return '<li><a href="' + esc(f) + '" target="_blank" rel="noopener noreferrer">' + esc(t.noticia) + "</a></li>";
        }
        return "<li>" + esc(t.fuenteMinisterio) + "</li>";
      }).join("");
      panel =
        '<section class="recomendacion-panel" id="recomendacion-panel" aria-label="' + esc(tituloPlano) + '">' +
        '<div class="recomendacion-panel-cabecera"><strong>' + titulo + "</strong>" +
        '<button type="button" class="recomendacion-cerrar" aria-label="' + esc(t.cerrar) + '">×</button></div>' +
        (puntos.length ? '<ul class="recomendacion-puntos">' + puntos.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "") +
        bloqueDatos(t.espana, datos.datos && datos.datos.espana, t) +
        bloqueDatos(t.euskadi, datos.datos && datos.datos.euskadi, t) +
        '<dl class="recomendacion-datos">' + fila(t.fecha, fechaCorta(datos.fecha)) + "</dl>" +
        (fuentes ? '<h4 class="recomendacion-ambito">' + esc(t.fuentes) + '</h4><ul class="recomendacion-fuentes">' + fuentes + "</ul>" : "") +
        "</section>";
    }

    contenedor.className = "recomendacion " + clase;
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn" aria-expanded="' + abierto + '" aria-controls="recomendacion-panel">' +
      '<span class="recomendacion-titulo"><svg class="icono-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5a6 6 0 1 0-12 0c0 1.3.5 2.6 1.5 3.5.8.8 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg><span>' + titulo + "</span></span>" +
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

  // Cambiar anillo, combustible, búsqueda/ubicación o modo cierra el
  // detalle para no dejar información desactualizada abierta.
  document.addEventListener("click", function (e) {
    if (!abierto) return;
    if (e.target.closest("[data-anillo], .fuel-btn, #btn-buscar-ajustes, #btn-mas-ruta, .btn-secundario-ruta, #btn-gps, #btn-ubicacion")) {
      cerrarSiAbierto();
    }
  }, true);

  fetch("./recomendacion.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (json) {
      if (!json) return;
      datos = json;
      pintar();
    })
    .catch(function () { /* sin recomendación, no se muestra nada */ });

  ["btn-eu", "btn-es"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", function () { setTimeout(pintar, 0); });
  });
})();
