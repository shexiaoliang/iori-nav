// Minimal PWA Service Worker — caches ONLY static assets.
// Strictly bypasses /admin, /api/, and dynamic HTML so private data is never cached.
const CACHE_NAME = 'iori-nav-static-v6';
const STATIC_PREFIXES = ['/css/', '/js/', '/custom/'];
const STATIC_EXACT = ['/favicon.svg', '/manifest.json'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_EXACT)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isCacheableStaticRequest(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  const p = url.pathname;
  // Never cache admin, API, or HTML routes
  if (p === '/' || p.startsWith('/admin') || p.startsWith('/api/') || p.endsWith('.html')) {
    return false;
  }
  if (STATIC_EXACT.includes(p)) return true;
  return STATIC_PREFIXES.some((prefix) => p.startsWith(prefix));
}

self.addEventListener('fetch', (event) => {
  if (!isCacheableStaticRequest(event.request)) return;
  const url = new URL(event.request.url);

  // features.json 采用网络优先，确保开关修改即时生效
  if (url.pathname === '/custom/features.json') {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        fetch(event.request)
          .then((response) => {
            if (response && response.ok && response.type === 'basic') {
              cache.put(event.request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cache.match(event.request))
      )
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      const networkPromise = fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            cache.put(event.request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkPromise;
    })
  );
});
