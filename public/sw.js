/* Only these public, account-independent files may enter the offline cache. */
const CACHE_PREFIX = 'diu-connect-public-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const PUBLIC_FILES = [
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(PUBLIC_FILES);
      await self.skipWaiting();
    }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (PUBLIC_FILES.includes(url.pathname) && !url.search) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => (await cache.match(request)) || fetch(request)),
    );
    return;
  }

  // Never cache authenticated HTML, RSC payloads, API responses or uploaded media.
  if (request.mode !== 'navigate' || /^\/(api|oauth|mcp)(\/|$)/.test(url.pathname)) return;
  event.respondWith(
    fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (
        (await cache.match('/offline.html')) ||
        new Response('You are offline. Reconnect to open DIU Connect.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      );
    }),
  );
});
