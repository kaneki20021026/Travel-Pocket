// Keep these URLs in sync with index.html; the version is the file's SHA-256 prefix.
const SHELL_ASSETS = [
  './assets/css/app.css?v=b058f41af8d5',
  './assets/js/home-screen.js?v=d3a264e9b0aa',
  './assets/js/app.js?v=cbfce84815a3',
  './assets/js/outline-frames.js?v=2d81192c5c7d'
];
const CACHE = 'cheapcom-shell:' + self.registration.scope + ':split-v1:' + SHELL_ASSETS.join('|');
const HOME = new URL('./index.html', self.registration.scope).href;
const ASSETS = SHELL_ASSETS.map(path => new URL(path, self.registration.scope).href);
const PDF_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
const PDF_CACHE = 'cheapcom-ticket-pdf:' + self.registration.scope + ':4.10.38';

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // addAll is atomic: a failed asset download must not install a partial shell.
  await cache.addAll([HOME, ...ASSETS].map(url => new Request(url, {cache: 'reload'})));
  await self.skipWaiting();
})()));

// Retain previous shells for rollback; never touch localStorage or IndexedDB.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;

  // Warm the pinned PDF runtime on use. CDN failures must never block the offline shell.
  if (url.href.startsWith(PDF_BASE) && !url.search &&
      /^(?:build\/pdf(?:\.worker)?\.mjs|cmaps\/[\w.-]+\.bcmap|standard_fonts\/[\w.-]+\.(?:pfb|ttf))$/.test(url.href.slice(PDF_BASE.length))) {
    event.respondWith((async () => {
      const cache = await caches.open(PDF_CACHE).catch(() => null);
      const cached = await cache?.match(request).catch(() => null);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && cache) await cache.put(request, response.clone()).catch(() => {});
      return response;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (ASSETS.includes(url.href)) {
    // Versioned CSS/JS are part of the shell, formerly embedded in its HTML.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
    return;
  }

  const scopePath = new URL(self.registration.scope).pathname;
  if (request.mode !== 'navigate' || !url.pathname.startsWith(scopePath) ||
      !['', 'index.html'].includes(url.pathname.slice(scopePath.length))) return;

  // Preserve network-first navigation and the existing index.html offline fallback.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) {
        const html = await response.clone().text();
        // A newer deployment can precede its worker. Keep the last complete
        // offline shell until that worker has installed its own dependencies.
        if (SHELL_ASSETS.every(path => html.includes('"' + path + '"'))) {
          await cache.put(HOME, response.clone());
        }
      }
      return response;
    } catch {
      return (await cache.match(HOME)) || Response.error();
    }
  })());
});
