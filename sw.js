// Offline: pages, code and tickets come from the network when online (so updates show), from the cache when not.
// Photos are cached on first view, or all at once with the download button in arcade.html.
const CACHE = 'td-v1';
const SHELL = ['index.html', 'patrol.html', 'quiz.html', 'arcade.html', 'tickets.json', 'manifest.webmanifest', 'icon.svg', 'theme.css',
  'app.js', 'arcade.js', 'dashcam.js', 'draw.js', 'drive.js', 'game.js', 'games.js', 'patrol.js', 'progress.js', 'rules.js', 'signs.js', 'wheel.js', 'srs.js', 'ticket.js', 'traffic.js', 'kernel.js', 'view3d.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (url.pathname.includes('/img/')) { const hit = await c.match(e.request); if (hit) return hit; }
    try {
      const r = await fetch(e.request, { cache: 'no-cache' }); // revalidate, so old and new modules never mix after an update
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  }));
});
