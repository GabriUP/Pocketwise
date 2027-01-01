const CACHE_NAME = 'pocketwise-app-v3';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.0/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@5.0.8/dist/jspdf.plugin.autotable.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS_TO_CACHE.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('pocketwise-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Prima la rete (così arrivano gli aggiornamenti), la cache se sei offline o la rete è lenta
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const network = fetch(request, { cache: 'no-cache' }).then(async (response) => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    });
    event.waitUntil(network.catch(() => {}));

    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    const fresh = await Promise.race([network.catch(() => null), timeout]);
    if (fresh && fresh.ok) return fresh;
    return (await cache.match(request)) || network;
  })());
});
