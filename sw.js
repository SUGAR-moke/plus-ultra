const CACHE = 'plus-ultra-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/fonts.css',
  './css/app.css',
  './js/icons.js',
  './js/store.js',
  './js/ui.js',
  './js/dashboard.js',
  './js/budget.js',
  './js/nutrition.js',
  './js/chores.js',
  './js/planner.js',
  './js/calendar.js',
  './js/notes.js',
  './js/study.js',
  './js/settings.js',
  './js/app.js',
  './assets/emblem.png',
  './assets/hero-card.jpg',
  './assets/hero-banner.jpg',
  './assets/fonts/manrope-400-cyrillic.woff2',
  './assets/fonts/manrope-400-latin.woff2',
  './assets/fonts/manrope-600-cyrillic.woff2',
  './assets/fonts/manrope-600-latin.woff2',
  './assets/fonts/manrope-800-cyrillic.woff2',
  './assets/fonts/manrope-800-latin.woff2',
  './assets/fonts/unbounded-500-cyrillic.woff2',
  './assets/fonts/unbounded-500-latin.woff2',
  './assets/fonts/unbounded-700-cyrillic.woff2',
  './assets/fonts/unbounded-700-latin.woff2',
  './assets/fonts/unbounded-900-cyrillic.woff2',
  './assets/fonts/unbounded-900-latin.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-64.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) await cache.put(url, res);
      } catch (err) {
        /* один недоступный файл не должен ломать установку */
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'cache-status') {
    caches.open(CACHE).then((c) => c.keys()).then((keys) => {
      if (e.source) e.source.postMessage({ type: 'cache-status', cache: CACHE, count: keys.length });
    });
  }
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => hit || caches.match('./index.html'));
      return hit || net;
    })
  );
});
