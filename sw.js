const CACHE_NAME = 'gasolina-v5';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=47',
  './app.js?v=32',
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
  const esPagina = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const esPrecios = url.pathname.includes('precios_gasolineras.json');

  // Red primero para páginas y precios: siempre la versión nueva, caché solo sin conexión
  if (esPagina || esPrecios) {
    event.respondWith(
      fetch(event.request)
        .then(networkResponse => {
          const copia = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copia));
          return networkResponse;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Caché primero para el resto (css, js, iconos con versión en la URL)
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
