// Rooted Vitality Co. — lightweight service worker (app-shell + runtime cache).
// Hand-rolled so the build stays dependency-free and never blocks on a network call.
const CACHE = 'rooted-vitality-v5';
const SHELL = [
  '/',
  '/assets/css/styles.css',
  '/assets/js/site.js',
  '/assets/js/tools.js',
  '/tools/label-scanner/',
  '/assets/data/swap_registry.json',
  '/assets/img/brand-wordmark.png',
  '/assets/manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clientsClaim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Network-first for navigations (fresh HTML, offline fallback to cached shell).
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match(req).then((r) => r || caches.match('/').then((r2) => r2 || Response.error()))
      )
    );
    return;
  }

  // Cache-first for static assets, with background refresh.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
