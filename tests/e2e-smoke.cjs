const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const results = [];
  const context = await browser.newContext();
  await context.route("https://router.project-osrm.org/**", async route => {
    const url = new URL(route.request().url());
    const coordsText = url.pathname.split("/").pop();
    const coords = coordsText.split(";").map(pair => pair.split(",").map(Number));
    if (url.pathname.includes("/table/")) {
      const sources = (url.searchParams.get("sources") || "").split(";");
      const destinations = (url.searchParams.get("destinations") || "").split(";");
      const durations = sources.length === 1
        ? [destinations.map(() => 800)]
        : sources.map(() => [800]);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ code: "Ok", durations })
      });
    }
    const [origin, destination] = coords;
    const midpoint = [(origin[0] + destination[0]) / 2, (origin[1] + destination[1]) / 2];
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        code: "Ok",
        routes: [{
          distance: 25000,
          duration: 1500,
          geometry: { type: "LineString", coordinates: [origin, midpoint, destination] }
        }]
      })
    });
  });

  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfailed", request => {
      if (new URL(request.url()).hostname === "127.0.0.1") {
        errors.push("Solicitud local fallida: " + request.url());
      }
    });

    const response = await page.goto("http://127.0.0.1:8000/", { waitUntil: "domcontentloaded" });
    if (!response || !response.ok()) throw new Error("La portada no responde correctamente");
    await page.waitForFunction(() => document.querySelector("#fecha-datos")?.textContent.trim(), null, { timeout: 15000 });
    results.push("Portada y carga de precios: OK");

    await page.locator("#btn-eu").click();
    if (await page.locator("html").getAttribute("lang") !== "eu") throw new Error("No cambia al euskera");
    await page.locator("#btn-es").click();
    await page.locator("#input-municipio").fill("Tolo");
    await page.locator("#sugerencias-municipio .sugerencia-item").filter({ hasText: "Tolosa" }).first().click();
    await page.locator("#pantalla-resultados").waitFor({ state: "visible" });
    await page.locator("#resultados .gasolinera-card").first().waitFor({ timeout: 15000 });
    const dieselCards = await page.locator("#resultados .gasolinera-card").count();
    if (!dieselCards) throw new Error("La búsqueda de Tolosa no devuelve gasolineras");
    results.push("Autocomplete y resultados de Tolosa (diésel): " + dieselCards + " tarjetas");

    // Los filtros quedan plegados tras buscar; abrir el resumen antes de cambiarlos.
    await page.locator("#barra-resumen-cerca").click();
    await page.locator("#pantalla-resultados .fuel-btn[data-fuel='G95']").click();
    await page.locator("#resultados .gasolinera-card").first().waitFor();
    const g95Cards = await page.locator("#resultados .gasolinera-card").count();
    if (!g95Cards) throw new Error("El filtro G95 no devuelve resultados");
    results.push("Cambio a G95: " + g95Cards + " tarjetas");

    const routePage = await context.newPage();
    routePage.on("pageerror", error => errors.push("itinerario: " + error.message));
    const routeResponse = await routePage.goto("http://127.0.0.1:8000/itinerario.html", { waitUntil: "domcontentloaded" });
    if (!routeResponse || !routeResponse.ok()) throw new Error("La página de itinerario no responde");
    await routePage.waitForFunction(() => document.querySelector("#fecha-datos-ruta")?.textContent.trim(), null, { timeout: 15000 });
    await routePage.locator("#input-origen").fill("Tolo");
    await routePage.locator("#sugerencias-origen .sugerencia-item").filter({ hasText: "Tolosa" }).first().click();
    await routePage.locator("#input-destino").fill("Donos");
    await routePage.locator("#sugerencias-destino .sugerencia-item").filter({ hasText: "Donostia" }).first().click();
    await routePage.locator("#btn-ruta").click();
    await routePage.locator("#resultados-ruta .gasolinera-card").first().waitFor({ timeout: 15000 });
    const routeCards = await routePage.locator("#resultados-ruta .gasolinera-card").count();
    if (!routeCards) throw new Error("La ruta no muestra gasolineras");
    results.push("Itinerario Tolosa–Donostia con OSRM simulado: " + routeCards + " tarjetas");

    await page.waitForFunction(async () => {
      const registration = await navigator.serviceWorker?.getRegistration();
      return !!registration?.active;
    }, null, { timeout: 15000 });
    results.push("Registro del service worker PWA: OK");

    if (errors.length) throw new Error(errors.join("\\n"));
    console.log(results.join("\\n"));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
