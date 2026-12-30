/**
 * Service Worker Terisolasi - eTiket Cuti TMK Reg Kaltim 2
 * Menggunakan prefix cache khusus agar TIDAK pernah menghapus cache milik PWA lain di domain yang sama.
 */
const CACHE_PREFIX = 'tmk-etiket-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest-etiket.json',
  './icon-etiket-192.png',
  './icon-etiket-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          // HANYA hapus cache lama milik aplikasi eTiket ini; JANGAN sentuh cache PWA lain!
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan pernah intercept / cache request ke Google Apps Script atau origin eksternal
  if (url.origin !== self.location.origin) return;

  // Pastikan hanya menangani file di dalam scope folder PWA eTiket ini
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
