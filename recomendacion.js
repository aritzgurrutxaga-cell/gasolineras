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
    var titulo = (datos.titulo && datos.titulo[lang]) || "";
    var puntos = (datos.puntos && datos.puntos[lang]) || [];
    var clase = "recomendacion-" + (datos.estado || "neutro");
    contenedor.className = "recomendacion " + clase;
    contenedor.innerHTML =
      '<button type="button" class="recomendacion-btn" aria-expanded="' + abierto + '">' +
      "<span>" + titulo + "</span>" +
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
