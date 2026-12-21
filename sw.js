const CACHE_NAME = 'gasolina-v36';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=99',
  './app.js?v=70',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Solo mismo origen: los tiles del mapa, Leaflet (CDN), OSRM y demás
  // peticiones externas van directas a la red. Interceptarlas con
  // caché-primero puede servir respuestas opacas viejas o rotas y
  // dejar el mapa sin tiles.
  if (url.origin !== self.location.origin) return;
  const esPagina = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const esPrecios = url.pathname.endsWith('/precios_gasolineras.json');
  // app.js añade un parámetro aleatorio para evitar caché HTTP. No debemos
  // guardar cada URL única: el JSON pesa varios MB y acabaría duplicándose
  // en Cache Storage en cada visita. Usar una única clave sin query string.
  const clavePrecios = new Request(url.origin + url.pathname);

  // Red primero para páginas y precios: siempre la versión nueva, caché solo sin conexión
  if (esPagina || esPrecios) {
    event.respondWith(
      fetch(event.request)
        .then(networkResponse => {
          if (networkResponse.ok) {
            const copia = networkResponse.clone();
            const clave = esPrecios ? clavePrecios : event.request;
            // Mantener viva la escritura: sin waitUntil el navegador puede
            // cerrar el evento antes de terminar de guardar la respuesta.
            event.waitUntil(
              caches.open(CACHE_NAME)
                .then(cache => cache.put(clave, copia))
                .catch(error => console.warn("No se pudo actualizar la caché:", error))
            );
          }
          return networkResponse;
        })
        .catch(() => {
          const clave = esPrecios ? clavePrecios : event.request;
          return caches.match(clave).then(r => r || (esPagina ? caches.match('./index.html') : undefined));
        })
    );
    return;
  }

  // Caché primero para el resto (css, js, iconos con versión en la URL)
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
