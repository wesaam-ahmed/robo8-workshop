/* ============ Service Worker – ورشة الروبوت (العمل دون اتصال) ============ */
const CACHE_NAME = 'robo8-cache-v12';
const ASSETS = [
  './',
  './index.html',
  './teacher.html',
  './manifest.json',
  './icon.svg',
  './favicon.ico',
  './css/style.css',
  './js/data.js',
  './js/engine.js',
  './js/missions.js',
  './js/app.js',
  './js/teacher.js',
  './assets/vendor/lz-string.min.js',
  './assets/vendor/xlsx.full.min.js',
  './assets/fonts/changa-arabic-600-normal.woff2',
  './assets/fonts/changa-arabic-700-normal.woff2',
  './assets/fonts/changa-latin-700-normal.woff2',
  './assets/fonts/tajawal-arabic-400-normal.woff2',
  './assets/fonts/tajawal-arabic-700-normal.woff2',
  './assets/fonts/tajawal-latin-400-normal.woff2',
  './assets/fonts/tajawal-latin-700-normal.woff2',
  './book/index.html',
  './book/book-core.css',
  './book/theme.css',
  './book/book-engine.js',
  './book/pages.js',
  './book/fonts/changa-arabic-600-normal.woff2',
  './book/fonts/changa-arabic-700-normal.woff2',
  './book/fonts/changa-latin-700-normal.woff2',
  './book/fonts/tajawal-arabic-400-normal.woff2',
  './book/fonts/tajawal-arabic-700-normal.woff2',
  './book/fonts/tajawal-latin-400-normal.woff2',
  './book/fonts/tajawal-latin-700-normal.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const isCode = /\.(?:html|css|js)(?:\?|$)/.test(e.request.url) || e.request.mode === 'navigate';
  if (isCode) {
    e.respondWith(fetch(e.request).then((resp) => {
      if (resp && resp.status === 200 && resp.type === 'basic') {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
      }
      return resp;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return resp;
      }).catch(() => cached);
    })
  );
});
