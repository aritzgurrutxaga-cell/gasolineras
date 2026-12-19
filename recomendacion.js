// Indicador «¿Repostar hoy o esperar?» — carga recomendacion.json
(function () {
  var contenedor = document.getElementById("recomendacion");
  if (!contenedor) return;
  var datos = null;
  var abierto = false;

  function idioma() {
    try {
      return localStorage.getItem("lang_gasolineras") === "eu" ? "eu" : "es";
    } catch (e) {
      return "es";
    }
  }

  function pintar() {
    if (!datos) return;
    var lang = idioma();
    var titulo = ((datos.titulo && datos.titulo[lang]) || "").replace(/^💡\s*/, "");
    titulo = titulo.replace("Behar duzunean bete", '<span class="nowrap">Behar duzunean bete</span>');
    var puntos = (datos.puntos && datos.puntos[lang]) || [];
    var clase = "recomendacion-" + (datos.estado || "neutro");
    contenedor.className = "recomendacion " + clase;
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn" aria-expanded="' + abierto + '">' +
      '<span class="recomendacion-titulo"><svg class="icono-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5a6 6 0 1 0-12 0c0 1.3.5 2.6 1.5 3.5.8.8 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg><span>' + titulo + "</span></span>" +
      '<span class="recomendacion-flecha" aria-hidden="true">' + (abierto ? "▴" : "▾") + "</span>" +
      "</button>" +
      (abierto && puntos.length ? '<ul class="recomendacion-puntos">' + puntos.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" : "");
    contenedor.querySelector(".recomendacion-btn").addEventListener("click", function () {
      abierto = !abierto;
      pintar();
    });
  }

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
