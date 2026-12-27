// Offline support: keep every file of the game on the device.
// Serves the saved copy first and refreshes it in the background when online,
// so an update shows up the next time the game is opened.
const CACHE = 'little-generals-v4';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'js/models.js', 'js/scene3d.js', 'js/animations.js', 'js/banqi-rules.js', 'js/banqi.js',
  'vendor/three.min.js', 'vendor/gsap.min.js', 'vendor/tailwindcss.min.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  }));
});
