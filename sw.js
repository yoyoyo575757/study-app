/* 開く時は index.html だけを確かめる。前と同じ版なら、残りは端末に覚えた分をすぐ使う（速い）。
   新しい版なら、全部をネットから読む。ネットが遅い・つながらない時は、覚えた版で開く。
   このため、何かを変えたら必ず index.html の SF_PWA_VER と、下の CACHE の番号を上げる */
const CACHE = 'studyflow-v17';
const FONTS = 'studyflow-fonts'; // 文字の形は版が変わっても残す
const WAIT = 2500; // これより待たせる時は、覚えた版で開く
const CORE = ['./', 'index.html', 'app1.js', 'app1.css', 'app2.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'pwa.css', 'bell.css', 'bell.js', 'place.js', 'update.js', 'design.css', 'design.js', 'updates-data.js', 'firebase-config.js',
  'snd-bell.txt', 'snd-digital.txt', 'snd-ding.txt', 'snd-echo.txt', 'snd-marimba.txt'];
const fromNet = new Set(); // 新しい版を読み込んでいる画面

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(async u => {
    const res = await fetch(u + '?v=' + CACHE, { cache: 'reload' }); // 配信の途中に残った古い分を受け取らないように、版の番号を付けて読む
    if (!res.ok) throw new Error(u + ' ' + res.status);
    await c.put(u, res);
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const saved = req => caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }));

async function openPage(e) {
  const old = await saved(e.request) || await saved('index.html');
  const net = fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }));
  if (!old) return net;
  const late = new Promise(r => setTimeout(r, WAIT, null));
  try {
    const res = await Promise.race([net.then(async r => (r.ok ? { r, text: await r.clone().text() } : null)), late]);
    if (res && res.text !== await old.clone().text()) {
      fromNet.add(e.resultingClientId);
      return res.r;
    }
  } catch (err) {}
  return old;
}
async function part(e) {
  const old = await saved(e.request);
  if (old && !fromNet.has(e.clientId)) return old;
  try {
    const res = await fetch(new Request(e.request, { cache: 'no-cache' }));
    return res.ok || !old ? res : old;
  } catch (err) {
    if (old) return old;
    throw err;
  }
}
async function font(e) {
  const c = await caches.open(FONTS), old = await c.match(e.request);
  if (old) return old;
  const res = await fetch(e.request);
  if (res.ok || res.type === 'opaque') e.waitUntil(c.put(e.request, res.clone()));
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) e.respondWith(req.mode === 'navigate' ? openPage(e) : part(e));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(font(e));
});
