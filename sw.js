/* 開く時は index.html だけを確かめる。前と同じ版なら、残りは端末に覚えた分をすぐ使う（速い）。
   新しい版なら、全部をネットから読む。ネットが遅い・つながらない時は、覚えた版で開く。
   このため、何かを変えたら必ず index.html の SF_PWA_VER と、下の CACHE の番号を上げる */
const CACHE = 'studyflow-v92';
const KEEP = 'studyflow-keep-1'; // 音とアイコンと炎の絵。めったに変わらないので、版が変わっても取り直さない。同じ名前のまま中身を変えた時だけ番号を上げる
const FONTS = 'studyflow-fonts'; // 文字の形は版が変わっても残す
const WAIT = 800; // これより待たせる時は、覚えた版で開く。新しい版は裏で受け取り、update.js がじゃまにならない時に入れ替える
const CORE = ['./', 'index.html', 'app1.js', 'app1.css', 'app2.css', 'manifest.webmanifest', 'pwa.css', 'bell.css', 'bell.js', 'place.js', 'update.js', 'design.css', 'design.js', 'burn.js', 'burn-plan.js', 'burn-scene.js', 'burn.css', 'burn-snap.js', 'burn-fire.json', 'burn-fire.js', 'burn-snd.js', 'updates-data.js', 'firebase-config.js'];
const BIG = ['icon-180.png', 'icon-192.png', 'icon-512.png', 'snd-bell.txt', 'snd-digital.txt', 'snd-ding.txt', 'snd-echo.txt', 'snd-marimba.txt', 'burn-fire-a.webp', 'burn-fire-b.webp', 'burn-fire-m.webp', 'burn-bed.mp3', 'burn-in.mp3', 'burn-one.mp3', 'burn-rew.mp3'];
const fromNet = new Set(); // 新しい版を読み込んでいる画面

// 配信の途中に残った古い分を受け取らないように、版の番号を付けて読む
const take = async (name, u) => {
  const res = await fetch(u + '?v=' + name, { cache: 'reload' });
  if (!res.ok) throw new Error(u + ' ' + res.status);
  await (await caches.open(name)).put(u, res.clone());
  return res;
};
const taking = new Map(); // 読んでいる途中の音や絵。同じものを2回読まない
const takeBig = u => {
  if (!taking.has(u)) taking.set(u, take(KEEP, u).finally(() => taking.delete(u)));
  return taking.get(u).then(r => r.clone());
};
/* 音とアイコンと炎の絵は大きいので、新しい版の受け取りを待たせない。足りない分だけを裏で読み、読めなければ次に開いた時にもう一度読む */
const fillBig = async () => {
  const c = await caches.open(KEEP);
  await Promise.all(BIG.map(async u => { if (!await c.match(u)) await takeBig(u).catch(() => {}); }));
};

// 使わなくなった音や絵を消す
const tidy = async () => {
  const c = await caches.open(KEEP);
  for (const q of await c.keys()) if (!BIG.includes(new URL(q.url).pathname.split('/').pop())) await c.delete(q);
};

self.addEventListener('install', e => {
  fillBig().catch(() => {});
  e.waitUntil(Promise.all(CORE.map(u => take(CACHE, u))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![CACHE, KEEP, FONTS].includes(k)).map(k => caches.delete(k)))).then(() => tidy().catch(() => {})).then(() => self.clients.claim()));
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
  const big = await caches.open(KEEP).then(c => c.match(e.request, { ignoreSearch: true }));
  if (big) return big;
  const name = new URL(e.request.url).pathname.split('/').pop();
  if (BIG.includes(name)) return takeBig(name);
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
  if (url.origin === location.origin) {
    e.respondWith(req.mode === 'navigate' ? openPage(e) : part(e));
    if (req.mode === 'navigate') e.waitUntil(fillBig().catch(() => {}));
  }
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(font(e));
});

/* 通知を押した時：開いているアプリがあれば前に出し、無ければ開く */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = (e.notification.data || {}).to || 'due';
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = ws.find(x => x.visibilityState === 'visible') || ws[0];
    if (w) { try { await w.focus(); w.postMessage({ sfGo: to }); return; } catch (err) {} }
    await self.clients.openWindow('./#go=' + to);
  })());
});
