/**
 * Release note: `CACHE_VERSION` MUST be bumped whenever the built assets change.
 * The precache list is derived from the generated `index.html`, so a new build
 * with new hashed filenames requires a new cache name to avoid serving a stale
 * application shell after a release.
 */

const CACHE_PREFIX = 'mc-tracker-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const SHELL_URLS = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const indexResponse = await fetch('/index.html', { cache: 'no-cache' });

      if (!indexResponse.ok) {
        throw new Error(
          `Unable to precache the application shell: ${indexResponse.status}`,
        );
      }

      const html = await indexResponse.clone().text();
      const assetUrls = Array.from(
        html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
        (match) => match[1],
      );

      await cache.put('/', indexResponse.clone());
      await cache.put('/index.html', indexResponse.clone());
      await cache.addAll([...SHELL_URLS, ...new Set(assetUrls)]);
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      const obsoleteCaches = cacheNames.filter(
        (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
      );

      await Promise.all(obsoleteCaches.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

async function handleNavigation(request) {
  if (!self.navigator.onLine) {
    return (await caches.match('/index.html')) || Response.error();
  }

  try {
    // The cached shell is owned by the install step of the worker that owns
    // this cache. Overwriting it from a navigation could mix a new index.html
    // with assets that are not cached yet, leaving a blank offline shell.
    return await fetch(request);
  } catch {
    return (await caches.match('/index.html')) || Response.error();
  }
}

async function handleAsset(request) {
  const cachedResponse = await caches.match(request);

  if (cachedResponse) {
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  event.respondWith(handleAsset(request));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
