// Network first, with a saved app shell for repeat visits.
const cacheKey = 'fitforge-journal-dec20';
const files = [
  './',
  'app.css',
  'premium.css',
  'training.js',
  'insights.js',
  'journal.js',
  'workout0.webp',
  'workout1.webp',
  'workout2.webp',
  'workout3.webp',
  'icons.js',
  'data.js',
  'app.js',
  'dm.woff2',
  'strength.webp',
  'meals.webp',
  'mark.svg',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(cacheKey).then((c) => c.addAll(files))));
self.addEventListener('activate', (e) =>
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys.filter((k) => k.startsWith('fitforge-') && k !== cacheKey).map((k) => caches.delete(k)),
          ),
        ),
    ]),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== 'GET' ||
    url.origin !== location.origin ||
    !files.some((f) => new URL(f, self.location).pathname === url.pathname)
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then(async (r) => {
        if (r.ok && !r.redirected) {
          const cache = await caches.open(cacheKey);
          await cache.put(e.request, r.clone());
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
