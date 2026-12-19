// MurcheiFit — service worker.
// - Páginas e arquivos do app: rede primeiro (sempre a versão mais nova),
//   com cópia em cache para abrir offline.
// - Ilustrações e fotos externas: cache primeiro (mudam raramente).
// - Chamadas ao Supabase e a outras APIs NUNCA passam pelo cache.
const VERSION = 'murcheifit-v1';
const APP_CACHE = VERSION + '-app';
const MEDIA_CACHE = VERSION + '-media';
const MEDIA_HOSTS = ['cdn.jsdelivr.net', 'images.unsplash.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(['./', './manifest.webmanifest'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (MEDIA_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return; // Supabase e demais APIs: sem cache.

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) caches.open(APP_CACHE).then((cache) => cache.put(request, response.clone()));
        return response;
      })
      .catch(async () => (await caches.match(request)) || (request.mode === 'navigate' ? caches.match('./') : Response.error()))
  );
});
