// Zmień numer po każdej aktualizacji plików.
const WERSJA = 'v2';
const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const PLIKI = ['./', 'index.html', 'app.css', 'app.js', 'dane.json', 'manifest.webmanifest',
  'ikona-180.png', 'ikona-192.png', 'ikona-512.png', 'ksiazka.pdf', CDN + 'pdf.min.mjs', CDN + 'pdf.worker.min.mjs'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(WERSJA).then((c) => c.addAll(PLIKI.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n !== WERSJA).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
