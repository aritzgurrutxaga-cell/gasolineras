export default {
  async fetch(request, env) {
    const cors = { "Content-Type": "application/json", "Cache-Control": "no-store" };
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    const auth = request.headers.get("Authorization") || "";
    if (!env.AUTH_TOKEN || auth !== "Bearer " + env.AUTH_TOKEN) {
      return new Response("Unauthorized", { status: 401 });
    }
    const url = env.API_URL ||
      "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";
    try {
      const upstream = await fetch(url, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "gasolina.eus (actualizacion de precios)"
        },
        cf: { cacheTtl: 0, cacheEverything: false }
      });
      if (!upstream.ok) {
        return new Response("Ministerio HTTP " + upstream.status, {
          status: 502, headers: cors
        });
      }
      const body = await upstream.text();
      let payload;
      try { payload = JSON.parse(body); }
      catch { return new Response("Respuesta no JSON del Ministerio", { status: 502, headers: cors }); }
      if (!Array.isArray(payload.ListaEESSPrecio) || payload.ListaEESSPrecio.length < 5000) {
        return new Response("Catálogo oficial incompleto", { status: 502, headers: cors });
      }
      return new Response(JSON.stringify(payload), { status: 200, headers: cors });
    } catch (error) {
      return new Response("Error consultando Ministerio: " + error.message, {
        status: 502, headers: cors
      });
    }
  }
};
