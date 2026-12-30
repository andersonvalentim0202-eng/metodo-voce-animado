/* Lab Prompt — service worker básico (PWA instalável) */
const CACHE = 'labprompt-v14';
const ASSETS = [
  '/animalab/',
  '/animalab/manifest.webmanifest',
  '/animalab/icon-192.png',
  '/animalab/icon-512.png',
  '/animalab/icon-maskable-512.png',
  '/animalab/apple-touch-icon.png',
  '/animalab/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/animalab/')) return;

  // HTML: network-first (nunca prende versão velha), cache só como reserva offline
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('/animalab/', copy));
          return res;
        })
        .catch(() => caches.match('/animalab/'))
    );
    return;
  }

  // Ícones/manifest: cache-first, atualiza em segundo plano
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

/* banner de nova versão: só ativa quando a pessoa toca em Atualizar */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
