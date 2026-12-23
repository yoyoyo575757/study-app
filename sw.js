/* オフラインでも開けるようにする。ネットにつながる時は新しい版を取りに行き、つながらない時は前に覚えた版を使う */
const CACHE = 'studyflow-v7';
const CORE = ['./', 'index.html', 'app1.js', 'app1.css', 'app2.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'pwa.css', 'bell.css', 'bell.js', 'updates-data.js',
  'snd-bell.txt', 'snd-digital.txt', 'snd-ding.txt', 'snd-echo.txt', 'snd-marimba.txt'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  e.respondWith(
    fetch(same ? (req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' })) : req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
