/* 燃える演出 1/3：台本。画面にあるものを数えて、何がいつ燃えるかを決め、火が届く時刻の地図を作る。
   ここは計算だけ（画面にはさわらない）。同じ種（seed）なら、いつも同じ結果になる */
(() => {
'use strict';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G0 = 2400; // 重さの基準（px/秒²）
// 画面の数ごとの区切り。5枚が基本で、レポートや予定を消している時は、残りの画面で分ける
const WIN = { 5: [0, 13.4, 18.2, 22.3, 25.7, 28.4], 4: [0, 13.4, 18.2, 22.3, 28.4], 3: [0, 13.4, 22.3, 28.4], 2: [0, 13.4, 28.4], 1: [0, 28.4] };

// なめらかな折れ線（はみ出さない）
const pchip = P => { const n = P.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; } m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const s = (x - P[i][0]) / h[i], a = P[i][1], b = P[i + 1][1], u = 1 - s; return a * (1 + 2 * s) * u * u + m[i] * h[i] * s * u * u + b * s * s * (3 - 2 * s) - m[i + 1] * h[i] * s * s * u; }; };

/* ---------- ゆらぎ ---------- */
const NZ = (() => { const r = rng(7), a = new Float32Array(4096); for (let i = 0; i < 4096; i++) a[i] = r(); return a; })();
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = (i, j) => NZ[((i & 63) + (j & 63) * 64)]; return mix(mix(h(X, Y), h(X + 1, Y), u), mix(h(X, Y + 1), h(X + 1, Y + 1), u), v); };
const fbm = (x, y) => (vn(x, y) * 8 + vn(x * 2.03 + 11.3, y * 2.03 + 7.7) * 4 + vn(x * 4.1 + 3.1, y * 4.1 + 17.7) * 2 + vn(x * 8.3 + 31, y * 8.3 + 5)) / 15;

/* ---------- 画面にあるものを「燃える単位」に分ける ---------- */
function itemsOf(prims, bg, W, H) {
  const out = [], far = (f, a = 1) => f[3] * a * (Math.abs(f[0] - bg[0]) + Math.abs(f[1] - bg[1]) + Math.abs(f[2] - bg[2])) / 765, sat = f => (Math.max(f[0], f[1], f[2]) - Math.min(f[0], f[1], f[2])) / 255;
  const inn = (a, b) => a.x + a.w / 2 > b.x && a.x + a.w / 2 < b.x + b.w && a.y + a.h / 2 > b.y && a.y + a.h / 2 < b.y + b.h;
  const txt = prims.filter(p => p.t === 'text');
  for (const p of prims) {
    if (p.y >= H || p.y + p.h <= 0 || p.x >= W || p.x + p.w <= 0) continue;
    if (p.t === 'text') {
      if (p.size >= 50 && p.xs && p.str.length <= 8) { [...p.str].forEach((c, i) => out.push({ k: 'clock', x: p.xs[i], y: p.y + p.h * .16, w: (p.xs[i + 1] ?? p.x + p.w) - p.xs[i], h: p.h * .68, size: p.size, n: 1, s: c })); continue; }
      out.push({ k: p.size >= 22 && /\d/.test(p.str) ? 'num' : 'txt', x: p.x, y: p.y + p.h * .1, w: p.w, h: p.h * .8, size: p.size, bold: p.weight >= 600, n: p.str.length, s: p.str });
    } else if (p.t === 'ring') out.push({ k: 'ring', x: p.x, y: p.y, w: p.w, h: p.h, pct: p.pct });
    else if (p.t === 'shape') {
      const q = out.find(o => o.k === 'icon' && p.x < o.x + o.w + 5 && p.x + p.w > o.x - 5 && p.y < o.y + o.h + 5 && p.y + p.h > o.y - 5);
      if (q) { const x = Math.min(q.x, p.x), y = Math.min(q.y, p.y); q.w = Math.max(q.x + q.w, p.x + p.w) - x; q.h = Math.max(q.y + q.h, p.y + p.h) - y; q.x = x; q.y = y; }
      else out.push({ k: 'icon', x: p.x, y: p.y, w: p.w, h: p.h });
    } else if (p.t === 'box') {
      const c = far(p.fill), b = p.bw || [0, 0, 0, 0], line = !p.bc || far(p.bc) > .03, sides = line ? b.filter(v => v > 0).length : 0, hasT = txt.some(t => inn(t, p));
      if (c > .02 && p.w * p.h < W * H * .3 && !(hasT && p.h > 200)) { // 字の入った背の高い箱は、ボタンではなく、ただの入れ物
        if (hasT && p.h >= 24 && p.w > 30) out.push({ k: 'btn', x: p.x, y: p.y, w: p.w, h: p.h, solid: c > .2 || sat(p.fill) > .3 });
        else if (hasT) out.push({ k: 'chip', x: p.x, y: p.y, w: p.w, h: p.h });
        else if (p.w <= 7 || p.h <= 14 || p.w <= 60) out.push({ k: 'bar', x: p.x, y: p.y, w: p.w, h: p.h, v: p.h > p.w, solid: sat(p.fill) > .2 });
      } else if (sides === 4) { if (p.w < W * .99 && p.h < H * .4) out.push({ k: 'card', x: p.x, y: p.y, w: p.w, h: p.h }); }
      else if (sides) {
        if (b[0]) out.push({ k: 'line', x: p.x, y: p.y, w: p.w, h: 1 });
        if (b[2]) out.push({ k: 'line', x: p.x, y: p.y + p.h - 1, w: p.w, h: 1 });
        if ((b[1] || b[3]) && !b[0] && !b[2]) out.push({ k: 'line', x: b[3] ? p.x : p.x + p.w - 1, y: p.y, w: 1, h: p.h, v: 1 });
      }
    }
  }
  // ボタンや札の中の文字は、その一部として燃える
  const box = out.filter(o => o.k === 'btn' || o.k === 'chip');
  return out.filter(o => !box.some(b => b !== o && inn(o, b) && b.w * b.h > o.w * o.h && !(b.w > W * .8 && b.h > 90)));
}

/* ---------- 火が届く時刻を求める ---------- */
function heap(n) {
  const K = new Float32Array(n), V = new Int32Array(n); let c = 0;
  return {
    push(k, v) { let i = c++; while (i > 0) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; },
    pop() { const v = V[0], k = K[--c], w = V[c]; let i = 0; for (;;) { let l = 2 * i + 1; if (l >= c) break; if (l + 1 < c && K[l + 1] < K[l]) l++; if (K[l] >= k) break; K[i] = K[l]; V[i] = V[l]; i = l; } K[i] = k; V[i] = w; return v; },
    get size() { return c; },
  };
}
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
// 番号の集まり nodes（または全部）の中を、seeds から火が広がる。sp: 速さ px/秒、dir: 上・横・下の速さの倍率、no: 入れない所
function spread(G, P, sp, dir, no, seeds, cap) {
  const { w, h, g } = G, Q = heap(cap), done = new Uint8Array(w * h);
  const cost = NB.map(([x, y]) => g * Math.hypot(x / dir[1], y / (y < 0 ? dir[0] : dir[2])));
  for (const n of seeds) Q.push(P[n], n);
  while (Q.size) {
    const n = Q.pop(); if (done[n]) continue; done[n] = 1;
    const x = n % w, y = n / w | 0, t = P[n];
    for (let i = 0; i < 16; i++) {
      const a = x + NB[i][0], b = y + NB[i][1]; if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const m = b * w + a; if (done[m] || no[m]) continue;
      const u = t + cost[i] * 2 / (sp[n] + sp[m]); if (u < P[m]) { P[m] = u; Q.push(u, m); }
    }
  }
}

/* ---------- 台本：1枚目（今日） ---------- */
function planToday(items, S) {
  const { W, H, flame: fl, nav } = S, seq = [], add = (o, t, u, e, x) => { o.t = t; o.u = u; o.e = e; if (x) Object.assign(o, x); seq.push(o); };
  const near = o => o.y < fl.y + 26 && o.y + o.h > fl.y - 22, vis = o => nav.top || o.y + o.h / 2 < nav.y + 4;
  const A = items.filter(o => near(o) && o.x > fl.x), D = items.filter(o => near(o) && o.x <= fl.x), up = items.filter(o => !near(o) && o.y < fl.y), dn = items.filter(o => !near(o) && o.y >= fl.y && vis(o));
  // 連続日数 → 日付 → 見出し
  let t = .55; A.sort((a, b) => a.x - b.x).forEach(o => { const u = o.k === 'num' ? .7 : .6; add(o, t, u, [[o.x, o.y + o.h * .7]]); t += u * .8; });
  t = 1.8; D.sort((a, b) => b.x - a.x).forEach(o => { add(o, t, .95, [[o.x + o.w, o.y + o.h * .5]]); t += .4; });
  t = 2.3; up.sort((a, b) => b.y - a.y).forEach(o => { add(o, Math.min(t, 2.85), .6, [[o.x + o.w * .4, o.y + o.h]]); t += .32; });
  // 下の行：線で区切られたまとまりごとに、上から
  const lines = dn.filter(o => o.k === 'line' && o.w > Math.min(W * .5, 400)).sort((a, b) => a.y - b.y), rows = []; let last = -1;
  for (const L of [...lines, { y: 1e9 }]) { const q = dn.filter(o => !lines.includes(o) && o.y + o.h / 2 > last && o.y + o.h / 2 <= L.y); if (q.length || L.k) rows.push({ q, L: L.k ? L : null }); last = L.y; }
  const isBig = o => o.k === 'btn' && o.solid && o.w > Math.min(W * .4, 280) && o.h > 30, ib = rows.findIndex(R => R.q.some(isBig)), wt = R => R.q.length >= 4 ? 1.7 : R.q.length ? 1.2 : .25;
  const run = (R, a, b, quick) => { // 1行ぶん：輪 → 名前 → 小さい字 → 数字 → 区切り線
    const len = b - a, q = R.q, ring = q.filter(o => o.k === 'ring'), nums = q.filter(o => o.x > W * .55 && !ring.includes(o)).sort((x, y) => x.x - y.x), rest = q.filter(o => !ring.includes(o) && !nums.includes(o)).sort((x, y) => x.y - y.y || x.x - y.x);
    const parts = [...ring.map(o => [o, 1.1]), ...rest.map(o => [o, .9]), ...nums.map(o => [o, .5])], S0 = parts.reduce((s, p) => s + p[1], 0) || 1; let c = a;
    for (const [o, w] of parts) { const u = len * .84 * w / S0; add(o, c, Math.max(u * 1.3, quick ? .42 : .5), [[o.x + (o.k === 'ring' ? o.w / 2 : -2), o.y + (o.k === 'ring' ? 0 : o.h * .6)]]); c += u; }
    if (R.L) add(R.L, a + len * .84, len * .16 + .14, [[R.L.x + R.L.w, R.L.y]]);
  };
  const span = (Q, a, b, quick) => { const s = Q.reduce((x, R) => x + wt(R), 0) || 1; let c = a; for (const R of Q) { const l = wt(R) / s * (b - a); run(R, c, c + l, quick); c += l; } };
  let big = null;
  if (ib < 0) span(rows, 3.1, 12.1);
  else { // 大きいボタンは、ひとりだけで燃える
    const a = ib ? 7.7 : 3.4, c = a + 2.35; span(rows.slice(0, ib), 3.1, a - .05); big = rows[ib].q.find(isBig);
    add(big, a + .22, 1.75, [[big.x + big.w * .22, big.y, 0], [big.x + big.w * .54, big.y, .16], [big.x + big.w * .83, big.y, .27]], { crack: c, pad: 1 });
    rows[ib].q.filter(o => o !== big).forEach(o => add(o, c - .3, .4, [[o.x, o.y]])); if (rows[ib].L) add(rows[ib].L, c + .35, .3, [[W / 2, rows[ib].L.y]]);
    span(rows.slice(ib + 1), c + .45, 11.75, 1);
  }
  return { seq, big };
}
/* 2枚目から：メニューのボタンから火が入り、上へ駆け上がる */
function planClimb(items, k, S) {
  const { W, H, nav } = S, [t0, t1] = S.win[k], top = nav.top, vis = o => top || o.y + o.h / 2 < nav.y + 8;
  const wt = o => ({ btn: o.solid && o.w > W * .5 ? 1.7 : .8, card: .9, num: .7, txt: .5, ring: .6, line: .3, bar: o.solid ? .45 : .25, chip: .25, icon: .3 })[o.k] || .4;
  const clock = items.filter(o => o.k === 'clock'), bars = items.filter(o => o.k === 'bar' && o.v && o.w >= 12 && o.h >= 8), base = bars.length ? Math.max(...bars.map(o => o.y + o.h)) : 0;
  const track = bars.filter(o => Math.abs(o.y + o.h - base) < 3), can = items.filter(o => o.k === 'bar' && track.some(b => Math.abs(b.x - o.x) < 2 && o.y >= b.y - 2 && o.y + o.h <= b.y + b.h + 2)), cols = [...new Set(can.map(o => Math.round(o.x)))], candles = cols.length >= 4 ? can : [];
  const hold = new Set([...clock, ...candles]), L = items.filter(o => !hold.has(o) && vis(o)).sort((a, b) => top ? a.y - b.y : (b.y + b.h) - (a.y + a.h)), rows = [];
  for (const o of L) { const R = rows[rows.length - 1], m = o.y + o.h / 2; if (R && m > R.y0 && m < R.y1 + 4 && o.h < 90) { R.q.push(o); R.y0 = Math.min(R.y0, o.y); R.y1 = Math.max(R.y1, o.y + o.h); } else rows.push({ q: [o], y0: o.y, y1: o.y + o.h }); }
  const seq = []; rows.forEach((R, i) => { R.q.sort((a, b) => a.x - b.x); if (i % 2) R.q.reverse(); R.q.forEach(o => { o.flip = i % 2; o.row = i; seq.push(o); }); });
  const S0 = seq.reduce((a, o) => a + wt(o), 0) || 1, end = clock.length ? t1 - 2.2 : candles.length ? t1 - 1.75 : t1 - .55, a = t0 + .14; let c = 0;
  for (const o of seq) { const f = c / S0; o.t = a + (end - a) * Math.pow(f, .9); o.u = cl(wt(o) / S0 * (end - a) * 3.4, .24, .85); o.e = [[o.flip ? o.x + o.w : o.x, top ? o.y : o.y + o.h]]; c += wt(o); }
  // 予定：1日ぶんが、どん、と一度に燃え上がる
  let hits = [];
  if (S.ids[k] === 'sch' && !top) {
    const cut = seq.filter(o => o.k === 'line' && o.w > W * .6).map(o => o.y).sort((x, y) => x - y), sec = [], ys = [-1, ...cut, 1e9]; for (let i = ys.length - 2; i >= 0; i--) { const q = seq.filter(o => o.y + o.h / 2 > ys[i] && o.y + o.h / 2 <= ys[i + 1]); if (q.length) sec.push(q); }
    // 見えている日が4日より少ない時は、いちばん背の高い日を分けて、いつも4回にする
    const ext = q => [Math.min(...q.map(o => o.y)), Math.max(...q.map(o => o.y + o.h))]; for (let z = 0; sec.length && sec.length < 4 && z < 8; z++) { const i = sec.reduce((b, q, j) => { const [a, c] = ext(q), [d, e] = ext(sec[b]); return c - a > e - d ? j : b; }, 0), [a, c] = ext(sec[i]), lo = sec[i].filter(o => o.y + o.h / 2 > (a + c) / 2), hi = sec[i].filter(o => o.y + o.h / 2 <= (a + c) / 2); if (!lo.length || !hi.length) break; sec.splice(i, 1, lo, hi); }
    const D = t1 - t0, T0 = D > 4 ? [.11, .45, .71, .83] : [.11, .33, .5, .61], n = Math.min(4, sec.length); sec.forEach((q, i) => { const j = i < n ? i : n - 1, h0 = t0 + D * T0[j] + (i >= n ? (i - n + 1) * .16 : 0), y1 = Math.max(...q.map(o => o.y + o.h)), y0 = Math.min(...q.map(o => o.y)); if (i < n) hits.push({ t: h0, x: W / 2, y: (y0 + y1) / 2, h: y1 - y0 }); q.forEach(o => { o.t = h0 + (y1 - o.y - o.h) / Math.max(60, y1 - y0) * .26 + (o.x / W) * .06; o.u = .34; }); });
  }
  if (clock.length) { clock.sort((x, y) => x.x - y.x).forEach((o, i, q) => { o.t = t1 - 1.42 + i * .13; o.u = .75; o.e = [[o.x + o.w / 2, o.y + o.h]]; o.pad = 15; o.hold = 1; seq.push(o); }); }
  if (candles.length) cols.sort((x, y) => x - y).forEach((x, i) => can.filter(o => Math.round(o.x) === x).sort((p, q) => p.y - q.y).forEach(o => { const hAll = base - Math.min(...can.map(q => q.y)), s = t1 - 1.6 + (i * 5 % cols.length) / cols.length * .75; o.t = s + (o.y + o.h - base + hAll - o.h) / hAll * .75; o.u = Math.max(.3, o.h / hAll * 1.0); o.e = [[o.x + o.w / 2, o.y]]; o.pad = 3; o.hold = 1; o.candle = i; seq.push(o); }));
  return { seq, clock, candles, hits, rows, lim: clock.length ? t1 - 1.9 : candles.length ? t1 - 1.45 : t1 - .1 };
}

/* ---------- 地図：どこに、いつ火が届くか。どこが、いつ崩れて落ちるか ---------- */
function mapOf(k, seq, S, pieces, o = {}) {
  const { W, H, nav, seed } = S, [t0, t1] = S.win[k], g = S.g, w = Math.ceil(W / g) + 2, h = Math.ceil(H / g) + 2, G = { w, h, g }, N = w * h, r = rng(seed * 31 + 91 * k + 5);
  const P = new Float32Array(N).fill(1e9), own = new Int16Array(N).fill(-1), sp = new Float32Array(N), nx = r() * 50, ny = r() * 50, X = n => (n % w) * g, Y = n => (n / w | 0) * g;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = fbm(x * g / 74 + nx, y * g / 74 + ny), b = vn(x * g / 19 + ny, y * g / 19 + nx), c = vn(x * g / 43 + 9 + nx, y * g / 43); sp[y * w + x] = Math.exp((a - .5) * 2.9 + (b - .5) * .9) * (c > .80 ? .4 : 1); }
  const cx = v => cl(Math.round(v / g), 0, w - 1), cy = v => cl(Math.round(v / g), 0, h - 1), no = new Uint8Array(N).fill(1), Q = new Float32Array(N).fill(1e9);
  const wob = (x, y) => fbm(x / 21 + ny, y / 21 + nx);
  // 1. もの。入口から火が走り、決めた時刻にちょうど燃え終わる（細い線や輪は、インクだけが先に燃える）
  seq.forEach((it, i) => {
    if (it.k === 'line' || it.k === 'ring') return;
    const pad = it.pad ?? (it.k === 'num' ? 7 : it.k === 'btn' || it.k === 'card' ? 3 : 6), m = pad * 2 + 3, A = [];
    for (let y = cy(it.y - m); y <= cy(it.y + it.h + m); y++) for (let x = cx(it.x - m); x <= cx(it.x + it.w + m); x++) {
      const n = y * w + x; if (own[n] >= 0 && !(it.k === 'clock' && seq[own[n]].k !== 'clock')) continue;
      const dx = Math.max(it.x - x * g, x * g - it.x - it.w, 0), dy = Math.max(it.y - y * g, y * g - it.y - it.h, 0); if (Math.hypot(dx, dy) < pad * (.35 + wob(x * g, y * g) * 1.4)) A.push(n);
    }
    if (!A.length) return; for (const n of A) { own[n] = i; no[n] = 0; Q[n] = 1e9; }
    const sd = []; for (const [ex, ey, dt] of it.e) { let b = -1, bd = 1e9; for (const n of A) { const d = Math.hypot(X(n) - ex, Y(n) - ey); if (d < bd) { bd = d; b = n; } } Q[b] = (dt || 0) * 100; sd.push(b); }
    spread(G, Q, sp, [1.25, 1, .85], no, sd, A.length * 12 + 64); let mx = 0; for (const n of A) if (Q[n] < 1e8) mx = Math.max(mx, Q[n]);
    for (const n of A) { P[n] = it.t + (Q[n] < 1e8 ? Q[n] / (mx || 1) : 1) * it.u; no[n] = 1; }
  });
  // 2. あいだの紙。ものから燃え移る
  const seeds = [], fix = new Uint8Array(N); for (let n = 0; n < N; n++) if (own[n] >= 0) { fix[n] = 1; if (!seq[own[n]].hold) seeds.push(n); }
  const put = (x, y, t) => { const n = cy(y) * w + cx(x); if (t < P[n] && !fix[n]) { P[n] = t; seeds.push(n); } };
  for (const it of seq) {
    const lag = k ? .05 : .30;
    if (it.k === 'line') { const n = Math.max(2, Math.round((it.v ? it.h : it.w) / 7)), rev = it.e[0][0] > it.x + it.w / 2 || it.e[0][1] > it.y + it.h / 2; for (let i = 0; i <= n; i++) { const f = i / n; if (vn(i * .9 + it.y, it.x) < .5) put(it.x + it.w * f * (it.v ? 0 : 1), it.y + (it.v ? it.h * f : 0), it.t + (rev ? 1 - f : f) * it.u + lag); } }
    if (it.k === 'ring') { const R = it.w / 2 - 3; for (let i = 0; i < 40; i++) { const f = i / 40, a = f * 6.283 - 1.571; if (vn(i * .7 + it.y, 3) < .5) put(it.x + it.w / 2 + Math.cos(a) * R, it.y + it.h / 2 + Math.sin(a) * R, it.t + f * it.u + lag); } }
  }
  if (k) { const nv = nav.slots[k], sy = nav.top ? nav.y + nav.h + 6 : nav.y - 2; for (let i = -7; i <= 7; i++) put(nv.x + i * 5, sy + Math.abs(i) * 1.5, t0 + .02 + Math.abs(i) * .022); if (!nav.top) for (let i = -4; i <= 4; i++) put(nv.x + i * 9, H - 6, t0 + .30 + Math.abs(i) * .05); }
  else for (let i = -2; i <= 2; i++) put(S.flame.x + i * 5, S.flame.y + 4, .32 + Math.abs(i) * .05);
  const v0 = k ? Math.max(95, H * .62 / (t1 - t0) * .8) : 17, sp2 = sp.map(v => v * v0), bg = o.big, low = n => bg && Y(n) > bg.y + bg.h + 5 + (vn(X(n) / 23, 3) - .5) * 9 + Math.max(0, bg.x - X(n), X(n) - bg.x - bg.w) * (.15 + .9 * vn(X(n) / 90, 8)); if (!k) for (let n = 0; n < N; n++) { const d = Math.hypot(X(n) - S.flame.x, (Y(n) - S.flame.y) * 1.3); if (d < 150) sp2[n] *= mix(2.3, 1, d / 150); }
  // 時間内に必ず燃え終わるように、はみ出す分だけ縮める
  const flow = (part, dir, soft, lim) => { const no2 = new Uint8Array(N); for (let n = 0; n < N; n++) no2[n] = fix[n] || !part(n); spread(G, P, sp2, dir, no2, seeds.filter(part), N * 10); let mx = 0; for (let n = 0; n < N; n++) if (!no2[n] && P[n] < 1e8) mx = Math.max(mx, P[n]); for (let n = 0; n < N; n++) if (!no2[n]) { if (P[n] > 1e8) P[n] = lim; else if (mx > lim && P[n] > soft) P[n] = soft + (P[n] - soft) * (lim - soft) / (mx - soft); } };
  const lim = o.lim ?? (k ? t1 - .1 : 11.95), up = k ? (nav.top ? [.7, .95, 1.7] : [2.0, .95, .6]) : [1.45, 1, .75];
  if (bg) { flow(n => !low(n), up, 6.4, bg.crack - .15); for (let x = 3; x < W; x += 7) put(x, bg.y + bg.h + 13, bg.crack + .45 + vn(x / 40, 1) * .6); for (const n of [...seeds]) if (low(n) && P[n] < bg.crack + .3 && !fix[n]) P[n] = bg.crack + .3; sp2.forEach((v, n) => { if (low(n)) sp2[n] = v * 3.4; }); flow(low, [1, 1, 1.2], bg.crack + .9, 11.95); }
  else flow(() => true, up, k ? t0 + (lim - t0) * .45 : 8.2, lim);
  const E = new Float32Array(P);
  for (const it of seq) {
    if (it.k !== 'line' && it.k !== 'ring') continue; const c = 2.5 * g, rev = it.e[0][0] > it.x + it.w / 2 || it.e[0][1] > it.y + it.h / 2;
    for (let y = cy(it.y - c); y <= cy(it.y + it.h + c); y++) for (let x = cx(it.x - c); x <= cx(it.x + it.w + c); x++) {
      let f; if (it.k === 'ring') { const a = Math.atan2(x * g - it.x - it.w / 2, -(y * g - it.y - it.h / 2)); f = (a < 0 ? a + 6.283 : a) / 6.283; } else { f = it.v ? (y * g - it.y) / it.h : (x * g - it.x) / it.w; if (rev) f = 1 - f; }
      const n = y * w + x, t = it.t + cl(f) * it.u; if (t < E[n]) E[n] = t;
    }
  }
  // 3. 1px 進むのにかかる時間（こげの幅を決める）
  const S1 = new Float32Array(N), S2 = new Float32Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) S1[y * w + x] = Math.hypot(P[y * w + Math.min(w - 1, x + 1)] - P[y * w + Math.max(0, x - 1)], P[Math.min(h - 1, y + 1) * w + x] - P[Math.max(0, y - 1) * w + x]) / (2 * g);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < w && b < h) { s += Math.min(S1[b * w + a], .2); c++; } } S2[y * w + x] = cl(s / c, 1 / 520, 1 / 9); }
  // 4. 崩れて落ちるかけら（ふぞろいなひび割れ）
  const cs = k ? 38 : 44, cw = Math.ceil(W / cs) + 2, ch = Math.ceil(H / cs) + 2, C = []; for (let j = -1; j < ch - 1; j++) for (let i = -1; i < cw - 1; i++) C.push({ x: (i + .5 + (r() - .5) * .9) * cs, y: (j + .5 + (r() - .5) * .9) * cs, r: r(), q: r(), m: 0, n: 0, sh: 0 });
  for (const p of pieces) { p.id = C.length; C.push({ x: p.x + p.w / 2, y: p.y + p.h / 2, r: r(), q: r(), m: 0, n: 0, sh: 0, p }); }
  const id = new Int16Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = y * w + x, px = x * g, py = y * g, Xx = px + (vn(px / 13, py / 13) - .5) * 18, Yy = py + (vn(px / 13 + 40, py / 13 + 9) - .5) * 18, I = Math.floor(Xx / cs) + 1, J = Math.floor(Yy / cs) + 1; let a = 1e9, s = 0;
    for (let j = J - 2; j <= J + 2; j++) for (let i = I - 2; i <= I + 2; i++) { if (i < 0 || j < 0 || i >= cw || j >= ch) continue; const c = C[j * cw + i], d = (c.x - Xx) ** 2 + (c.y - Yy) ** 2; if (d < a) { a = d; s = j * cw + i; } }
    for (const p of pieces) if (px > p.x - 1 && py > p.y - 1 && px < p.x + p.w + 1 && py < p.y + p.h + 1 && (!p.cut || p.cut(px, py))) s = p.id;
    id[n] = s; const c = C[s]; c.m = Math.max(c.m, P[n]); c.n++; c.a = c.a || [1e9, 1e9, -1e9, -1e9]; c.a[0] = Math.min(c.a[0], px); c.a[1] = Math.min(c.a[1], py); c.a[2] = Math.max(c.a[2], px); c.a[3] = Math.max(c.a[3], py);
  }
  const n1 = nav.slots[Math.min(1, nav.slots.length - 1)], ly = nav.top ? 0 : H - 60;
  for (const c of C) c.D = c.p ? c.p.t : k ? Math.min(c.m + .20 + c.r * .5, t1 + .5 + c.r * .35) : S.win[1] ? 13.42 + Math.hypot((c.x - n1.x) * 1.2, c.y - ly) / Math.max(640, H * .8) + c.r * .24 : 1e9;
  return { G, P, E, S: S2, id, own, C, mid: (t0 + t1) / 2, seq, t0, t1 };
}

/* ---------- 炎・煙・火の粉を、いつどこに出すか ---------- */
// 炎の札の種類: 0〜3 ひと筋の炎、4〜5 着火のかたまり、6〜7 横に広い炎
function emit(plan) {
  const { S, maps } = plan, { W, H, nav, flame } = S, K = plan.K, r = rng(S.seed * 13 + 7), card = [], sp = [], smoke = [], end = S.win[K - 1][1], wide = W / 390, vast = ss(1.5, 2.6, wide), big = Math.pow(W * H / 310830, .35) * (1 + .12 * vast);
  const lifeOf = h => 1.6 * Math.sqrt(Math.max(h, 12) / 190); // 小さい炎ほど、せわしなくゆれる
  const LICK = 0, BURST = 4, WALL = 6;
  // 札: x,y,時刻,寿命 | 高さ,種類,左右と幅,濃さ | 傾き,くっつくかけら,手前か（と、見え始める所）,登る速さ
  const C = (kind, x, y, t, h, o = {}) => t < 29.8 && card.push([x, y, t, Math.min(29.96 - t, o.life || lifeOf(h) * (.86 + r() * .28)), h, kind + (kind ? Math.floor(r() * 2) : Math.floor(r() * 4)), (r() < .5 ? -1 : 1) * (o.w || .84 + r() * .34), o.s ?? .92 + r() * .3, o.lean || 0, o.pc || 0, (o.front ? 1 : 0) + (o.cut ? 2 * Math.round(o.cut * 100) : 0), o.vy || 0]);
  // 火の玉：ふくらみ始めの丸い形を飛ばして、いきなり弾ける
  const POP = (x, y, t, h, o = {}) => { const life = o.life || 1.1, cut = o.cut ?? .15; C(BURST, x, y, t - life * cut, h, { ...o, life, cut }); };
  // 火の粉: x,y,時刻,寿命 | vx,vy,空気の重さ,落ちる力 | 大きさ,ゆれ,乱数,熱さ（2は黒いかけら）
  const P = (x, y, t, o = {}) => sp.push([x, y, t, o.life || .7 + r() * .9, o.vx ?? (r() - .5) * 60, o.vy ?? -40 - r() * 120, o.k || 2.2, o.g ?? -260, o.z || 1.3 + r() * 1.3, o.am ?? 6 + r() * 16, r(), o.hot ?? .75 + r() * .25]);
  const burst = (x, y, t, n, v, o = {}) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (.08 + .84 * r()), q = v * (.04 + 1.2 * Math.pow(r(), 1.6)); P(x + (r() - .5) * (o.w || 14), y, t + r() * .05, { vx: Math.cos(a) * q, vy: Math.sin(a) * q, k: 1.5, g: 700 + r() * 500, life: .35 + r() * .75, am: 0, hot: .9, z: 1.2 + r() * 1.7, ...o.p }); } };
  const chips = (x, y, t, n, v, w = 20) => { for (let i = 0; i < n; i++) { const a = -Math.PI * r(), q = v * (.2 + r()); sp.push([x + (r() - .5) * w, y, t, .7 + r() * .8, Math.cos(a) * q, Math.sin(a) * q, 1.2, 1300, 2.2 + r() * r() * 5, 0, r(), 2]); } };
  // 横に広い炎を並べる。根元がまっすぐな線に見えないよう、高さをばらして、小さい炎をまぜる
  const row = (x0, x1, y0, t, h, o = {}) => { const s = h * (o.gap || .62), n = Math.max(1, Math.round((x1 - x0) / s)), j = o.jit ?? .16; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5 + (r() - .5) * .4) / n, y = y0 + (o.wave ? (vn(x / (64 + 34 * wide) + y0 * .37, 5) - .5) * 2 * o.wave : 0), dt = o.sweep ? Math.abs((i + .5) / n - (o.from ?? .5)) * o.sweep : 0; C(WALL, x, y + (r() - .5) * h * j, t + dt + r() * .07, h * (.78 + r() * .44), o); for (let q = 0; q < 2; q++) C(LICK, x + (r() - .5) * s, y + (r() - .3) * h * j * 1.3, t + dt + r() * .3, h * (.34 + r() * .3), { front: o.front }); } };

  // はじまり：小さな炎が、いちど身をちぢめてから、ふくれ上がる
  const fx = flame.x, fy = flame.y + 5; POP(fx, fy + 2, .245, 172 * big, { life: 1.02, s: 1, cut: .03 }); C(LICK, fx, fy, .02, 158 * big, { life: 1.4, s: 1.15, lean: .10 }); C(LICK, fx + 10, fy, .12, 128 * big, { lean: .16 }); C(LICK, fx - 12, fy, .16, 116 * big, { lean: .12 }); C(LICK, fx + 3, fy + 3, .42, 142 * big, { lean: .20 });
  burst(fx, flame.y - 10, .27, 34, 420, { w: 30 });
  const lh = pchip([[.2, 132], [.9, 146], [1.9, 122], [3.0, 86], [4.2, 42], [6, 24]]), ln = pchip([[.2, 0], [.9, .34], [1.7, .26], [2.2, -.46], [2.9, -.42], [3.6, 0]]);
  for (let t = .55; t < 5.2; t += t < 3 ? .125 : .22) C(LICK, fx + (r() - .5) * 46 * (t < 3 ? 1 : .6), fy + (r() - .3) * 8, t + r() * .06, lh(t) * (.62 + r() * .5) * big, { lean: ln(t + .4) * (.7 + r() * .6) });

  const hOf = k0 => ({ num: 80, btn: 92, card: 54, chip: 48, clock: 150, icon: 38, bar: 46 })[k0], hv = v => { const a = r(); return a < .2 + .16 * v ? 1.2 + .15 * v + r() * (.5 + .6 * v) : .5 + .24 * v + r() * (.55 - .1 * v); }; // 大きい炎はたまに、ふつうは小さめに
  const sheet = (m, k) => {
    const { G, P: A, seq, own, t0, t1 } = m, D = t1 - t0, last = k === K - 1, N = G.w * G.h, hits = m.pl.hits || [], live = [], n0 = card.length, join = last ? vast : Math.max(vast, .42);
    // 火が届いた順に見ていき、近くに若い炎がない所にだけ、新しい炎を立てる。2枚目からは、燃える縁といっしょに登る
    const ord = Float64Array.from(A, (v, n) => v < 1e8 ? Math.round(v * 1e6) * 65536 + n : 1e18).sort().subarray(0, A.reduce((c, v) => c + (v < 1e8), 0)).map(v => v % 65536);
    const vyAt = n => { const x = n % G.w, y = n / G.w | 0, d = 3, g = (a, b) => A[cl(b, 0, G.h - 1) * G.w + cl(a, 0, G.w - 1)], gx = (g(x + d, y) - g(x - d, y)) / (2 * d * G.g), gy = (g(x, y + d) - g(x, y - d)) / (2 * d * G.g), q = gx * gx + gy * gy; return q > 1e-9 ? cl(gy / q, -150, 60) : 0; };
    for (const n of ord) {
      const x = (n % G.w) * G.g, y = (n / G.w | 0) * G.g, t = A[n], it = seq[own[n]]; if (x > W + 6 || y > H + 10 || it && (it.k === 'line' || it.k === 'ring')) continue; let h, R, s, vy = 0;
      if (!k) { // 今日：主役の火がひとつ。ほかは、縁をはう小さな火だけ
        if (!nav.top && y > nav.y + nav.h * .5) continue;
        if (!it) { if (t < 2.2 || vn(x / 46 + 9, y / 46) < .54) continue; h = 22 + r() * r() * 46; R = 40; s = .8; }
        else { h = it.k === 'btn' && it.solid ? 112 : hOf(it.k) || (it.bold ? 70 : 54); h *= hv(0) * (it.k === 'btn' ? 1.06 : mix(1.06, 1.5, ss(2.4, 3.4, t))); R = h * (it.k === 'btn' ? .32 : .44); }
      } else {
        const f = cl((t - t0) / D), b = [158, 166, 178, 200][Math.min(3, k - 1 + Math.max(0, 5 - K))] || 166, q = !it ? .82 : it.k === 'clock' ? .95 : it.candle != null ? .56 : it.k === 'btn' ? 1.05 : it.k === 'num' ? 1 : it.k === 'txt' ? .86 : .84;
        h = b * q * hv(join) * (last ? .8 + .35 * f : .92 + .16 * f); R = h * (it ? it.k === 'clock' ? .26 : it.candle != null ? .24 : .34 : .44); if (!it || it.k === 'txt' || it.k === 'card') vy = vyAt(n) * .62;
      }
      h *= big; R *= big; if (k) { const q = ss(.28, .62, vn(x / (110 + 45 * wide) + k * 7, y / (110 + 25 * wide) + k * 3)); R *= 1 + .5 * join * (1 - q); h *= 1 + join * (.55 * q - .38); } if (k && nav.top && !last && !it) h *= 1 - .62 * ss(t1 - 1.9, t1 - .8, t); const under = k && !nav.top && y > nav.y - 4; if (under) h = Math.min(h, (92 - 44 * ss(t0 + .8, t0 + 1.8, t)) * big); const life = lifeOf(h); let ok = 1; // よく燃える所と、そうでない所の差をつける。下のメニューの裏は、わけもなく大きく燃えないように抑える
      for (let i = live.length - 1; i >= 0; i--) { const q = live[i], u = t - q[2]; if (u > q[3]) { live.splice(i, 1); continue; } if ((q[0] - x) ** 2 + ((q[1] + q[5] * u - y) * .9) ** 2 < Math.min(R, q[4] * 1.4) ** 2) { ok = 0; const z = live.length - 1; live[i] = live[z]; live[z] = q; break; } } // 当たった炎を、次は最初に見る（となりの場所も、たいてい同じ炎に当たる）
      if (!ok) continue; const w = k && r() < .55 * join && !under && !(it && (it.k === 'clock' || it.candle != null)), tt = Math.max(t - life * (it ? .16 : .12), k ? t0 + .04 + Math.abs(x - nav.slots[k].x) / 1500 : 0); if (w) R *= 1.45; /* 火が届く前には立たない */ live.push([x, y, t, life * (k ? .50 : .58), R, vy]); C(w ? WALL : LICK, x, y + 3, tt, h * (w ? 1.12 : 1), { s, vy });
      if (w) for (const e of [-.52, -.29, .31, .50]) C(LICK, x + e * h * (.9 + r() * .3), y + 3 + (r() - .35) * h * .12, tt + r() * .16, h * (1.02 - Math.abs(e) * 1.05) * (.75 + r() * .4), { s, vy, lean: -e * .3 }); // つながった炎をまぜる。両わきは低くして、四角く切れて見えないように
    }
    seq.forEach(it => {
      // 今日：見出しと数字は、火がつくたびに、ひとつずつはっきり燃え上がる
      if (!k && it.t > 2.6 && it.t < 11 && (it.k === 'num' || it.k === 'txt' && it.bold)) for (const [e, q] of [[.30, .10], [.70, .45]]) C(LICK, it.x + it.w * (e + (r() - .5) * .12), it.y + it.h + 3, it.t + it.u * q, (it.k === 'num' ? 124 : 104) * (.82 + r() * .36) * big, { s: 1.05 });
      // 輪は、ガスこんろのように、ぐるりと小さな火がつく
      if (it.k === 'ring') { const R = it.w / 2 - 3, q = it.pct > 0 ? 1 : .55, n = Math.round((k ? 7 : 13) * q); for (let i = 0; i < n; i++) { const f = (i + r() * .5) / n, a = f * 6.283 - 1.571; C(LICK, it.x + it.w / 2 + Math.cos(a) * R, it.y + it.h / 2 + Math.sin(a) * R + 2, it.t + f * it.u - .05, (24 + r() * 14) * big * (k ? 1.6 : 1), { life: .5 + r() * .25 }); } }
      // 大きいボタンは、上のふちから横に広く燃え上がる
      if (it.k === 'btn' && it.solid && it.w > 90) { const h = (k ? 168 : 124) * big; if (k) row(it.x + 6, it.x + it.w - 6, it.y + it.h * .75, it.t + it.u * .2, h, { sweep: it.u * .7, from: it.flip ? 1 : 0, jit: .06 }); else for (const [e, q] of [[.22, .05], [.54, .35], [.83, .62], [.38, .95], [.70, 1.15]]) C(WALL, it.x + it.w * e, it.y + it.h * .8, it.t + q, h * (.84 + r() * .3), { s: .9 }); }
      const n = Math.round((it.k === 'btn' ? 9 : it.k === 'num' ? 6 : it.k === 'clock' ? 9 : it.k === 'txt' ? 2.2 : it.k === 'line' ? 2 : 1) * (k ? .7 : 1) * (.6 + r() * .8)); for (let i = 0; i < n; i++) P(it.x + it.w * r(), it.y + it.h * r(), it.t + it.u * r(), { life: .8 + r() * 1.3, z: 1.1 + r() * 1.2 });
    });
    // 崩れる時の火の粉
    m.C.forEach(c => { if (c.n > 20 && !c.p && r() < (k ? .5 : .8)) P(c.x, c.y, c.D, { life: .6 + r() * 1.2, vy: -60 * r(), z: 1.2 + r() * 1.4 }); });
    // 落ちるかけらに、火がついている
    m.pieces.forEach((p, i) => { p.no = plan.pcs.length + 1; plan.pcs.push(p); const T1 = p.kind === 1 ? p.t + p.th + p.f : p.t + p.f, h0 = (p.kind === 1 ? 78 : 92) * big, n = Math.max(2, Math.round(p.w / (h0 * .36))); for (let t = p.t - .45, j = 0; t < T1 - .12; t += .16 / n * 2, j++) C(LICK, p.x + 6 + (p.w - 12) * ((j * .618 + r() * .2) % 1), p.y + p.h * (.25 + r() * .45), t, h0 * (.7 + r() * .5), { pc: p.no, front: p.kind === 1 ? 0 : 1, life: Math.min(.95, T1 - t + .10) }); const x1 = p.kind === 1 ? p.x + p.w / 2 - p.side * 20 : p.x1, y1 = nav.top ? H - 20 : nav.y + 5; burst(x1, y1, T1, 30, 520, { w: p.w * .5 }); chips(x1, y1, T1, 16, 330, p.w * .6); POP(x1, y1 + 10, T1, 130 * big, { front: 1, life: .95 }); C(LICK, x1 + 14, y1 + 6, T1 + .03, 84 * big, { front: 1 }); plan.lands.push([T1, p.kind === 1 ? 3.4 : 2.4]); });
    // 次の画面のボタンに燃え移る
    if (k) { const x = nav.slots[k].x, y = nav.top ? nav.y + nav.h * .6 : nav.y + nav.h * .74; burst(x, y - 14, t0, 34, 560, { w: 26 }); chips(x, y - 16, t0, 12, 300); POP(x, y, t0, 168 * big, { front: 1, life: 1.1 }); for (let i = 0; i < 4; i++) C(LICK, x + (i - 1.5) * 15 + (r() - .5) * 8, y + (r() - .5) * 10, t0 - .02 + r() * .2, (84 + r() * 56) * big, { front: 1 }); for (let t = t0 + .35; t < t0 + 1.7; t += .22) C(LICK, x + (r() - .5) * 54, y + (r() - .5) * 14, t + r() * .1, (44 + r() * 30) * (1 - (t - t0) / 3) * big, { front: 1 }); if (k > 1 || !nav.badge) plan.lands.push([t0, 2.6]); }
    // 予定：1日ずつ、どん、と燃え上がる。だんだん高く
    hits.forEach((q, i) => { const y = Math.min(q.y + q.h / 2, H - 4) + 6, h = Math.min((230 + 60 * i) * big, y * 1.5 + 60); row(-10, W + 10, y, q.t - .20, h, { sweep: .12, s: 1.05, life: Math.min(lifeOf(h) * .92, end + .12 - q.t), gap: .74, jit: .22, wave: h * .34, vy: -26 * i * big }); for (let j = 0; j < 2 * wide; j++) POP(W * ((.2 + .53 * j / wide + .22 * r() + .31 * i) % 1), y - r() * 34, q.t + r() * .09, (130 + 26 * i) * (.6 + r() * .9) * big, { life: 1.0 + r() * .3 }); burst(W / 2, y, q.t, 26, 640, { w: W * .8 }); });
    // 紙がなくなった後に、炎だけが宙に残らないように、早めに燃えつきさせる（時計がひとりで燃える前、画面が替わる時、さいご）
    { const cut = (b, q, y = 1e9) => { for (let i = n0; i < card.length; i++) { const c = card[i]; if (c[1] < y && c[2] < b && c[2] + c[3] > q) c[3] = q - c[2]; } }; if (m.pl.clock?.length) cut(t1 - 1.75, t1 - 1.3); if (last) cut(end + .1, end + .22); else cut(t1 - .1, t1 + .3, H * .8); }
  };
  const finish = () => {
  // 予定が燃えている間は、下からも途切れずに燃え上がる
  if (maps[K - 1].pl.hits?.length) for (let t = maps[K - 1].pl.hits[0].t + .5, i = 0; t < end - .9; t += .24 / wide, i++) C(WALL, W * ((i * .618 + .4 + r() * .12) % 1), H + 10 - r() * H * .06, t, H * (.26 + r() * .14), { s: .85 });
  // いちばん激しい所：床からの高い炎と、まん中で燃える炎を重ねて、画面いっぱいにする（途中に黒い帯が残らないように）
  for (let t = end - 1.42, i = 0; t < end - .3; t += .09 / wide, i++) { const f = Math.sqrt(cl((t - end + 1.42) / 1.1)), h = H * (.27 + r() * .16) * (.8 + .2 * f); C(WALL, W * ((i * .618 + .7 + r() * .16) % 1), H * (.80 - .33 * f * ((i * .755 + .2 * r()) % 1) - .03 * r()), t, h, { life: Math.min(1 + r() * .25, end + .16 - t), s: .82, vy: -H * .05 }); }
  for (let t = end - 1.75, i = 0; t < end - .2; t += .21 / wide, i++) C(WALL, W * ((i * .618 + .2 + r() * .12) % 1), H + 16 - r() * Math.min(H * .16, 80), t, H * (.50 + r() * .22) * (.72 + .28 * ss(end - 1.7, end - .8, t)), { life: 1.45 + r() * .3, s: .9 });
  for (let t = end - 1.6; t < end + .2; t += .022) P(W * r(), H * (.35 + .65 * r()), t, { life: .9 + r() * 1.2, vy: -160 - r() * 260, g: -420, z: 1.3 + r() * 1.7, am: 12 + r() * 26 });
  // 枠が燃える。さいごの火は、ひと息で消える
  for (let t = end - .10, i = 0; t < 29.6; t += .055 / wide, i++) { const f = cl((t - end) / 1.3), x = nav.x + nav.w * ((i * .618 + r() * .1) % 1), h = (98 - 40 * f) * (.6 + r() * .7) * big; const g = nav.top ? plan.tiles.find(q => q.i === nav.slots.reduce((b, s, j) => Math.abs(s.x - x) < Math.abs(nav.slots[b].x - x) ? j : b, 0)).t - Math.sqrt(2 * (H - 73 - nav.y) / G0) + .12 - t : 9; if (g > .12) C(LICK, x, nav.y + nav.h * (.35 + .6 * r()), t, h, { front: 1, life: Math.min(lifeOf(h), 29.99 - t, g) }); }
  S.icons.forEach((q, i) => { for (let j = 0; j < 3; j++) { const t = end - .02 + j * .07 + (S.icons.length - i) * .08, h = (34 + r() * 18) * big; C(LICK, q.x + q.w * (.2 + .3 * j), q.y + q.h, t, h, { front: 1, life: Math.min(lifeOf(h), end + .60 + (S.icons.length - 1 - i) * .17 - t) }); } }); /* 絵が落ちる時（burn-scene.js の mI.C）に、炎も消す */
  plan.tiles.forEach(q => { const x = nav.slots[q.i].x, y = nav.top ? H - 60 : nav.y + nav.h * .8; burst(x, y, q.t, 22, 380, { w: 50 }); chips(x, y, q.t, 9, 220, 50); });
  // 静けさ：赤く残る火から、細い煙（x,y,始まり,終わり,長さ,濃さ）と、ときどき立つ粉
  if (S.win[1]) { for (let i = 0; i < 9; i++) P(W * (.1 + .8 * r()), H * (.2 + .6 * r()), 11.9 + r() * 1.0, { life: .7 + r() * .6, z: 1.2, vy: -22 - r() * 30, g: -60, hot: .8 }); }
  { const L = (maps[0].seq || []).filter(o => o.k === 'num' || o.bold || o.k === 'btn').sort((a, b) => a.t - b.t); let last = 0; for (const o of L) { const t = o.t + o.u + .5; if (t > last + .7 && t < 12.4) { last = t; smoke.push([o.x + o.w * (.25 + .5 * r()), o.y + o.h * .6, t, Math.min(13.9, t + 3 + r() * 2.2), (190 + r() * 130) * big, .55 + r() * .3]); } } if (S.win[1]) for (const [a, b, t] of [[.24, .76, 11.5], [.71, .60, 11.8], [.47, .85, 12.0]]) smoke.push([W * a, H * b, t, 14.1, (230 + r() * 120) * big, .8]); }
  // おわり：灰の山から、煙がひと筋。待っている間も、ずっと昇る
  smoke.push([W * .21, H - 84, 29.7, 1e9, 300 * big, 1]);
  const pack = (A, i) => { A.sort((a, b) => a[2] - b[2]); return { d: new Float32Array(A.flat()), t: A.map(a => a[2]), n: A.length, max: A.reduce((m, a) => Math.max(m, a[3]), 0) }; };
  return { cards: pack(card), sparks: pack(sp), smoke };
  };
  return { sheet, finish };
}

/* ---------- 全体の台本 ---------- */
// S = { W, H, dark, days, seed, flame:{x,y,h}, nav:{x,y,w,h,top,slots:[{x,w}],badge}, icons:[{x,y,w,h}], bg:[r,g,b], sheets:[{id,prims}] }
// 画面を1枚ずつ受け取って（add）、さいごにまとめる（done）。写すそばから計算を進められるように、分けてある
function film(S) {
  const K = S.ids.length, b = WIN[K]; S.win = b.slice(0, -1).map((v, i) => [v, b[i + 1]]); S.g = Math.max(3, Math.sqrt(S.W * S.H / 36000)); S.seed = S.seed || 3;
  const r = rng(S.seed * 77 + 1), { W, H, nav } = S, ev = [], sheets = [], put = (t, type, x, y, size, sheet, more) => ev.push({ t: Math.round(t * 1000) / 1000, type, x: Math.round(x), y: Math.round(y), size: Math.round(cl(size, .05, 1) * 100) / 100, sheet, ...more });
  const shelf = nav.top ? H - 24 : nav.y + 6;
  const film = { K, W, H, maps: sheets, tiles: [], S, pcs: [], lands: [] }, fire = emit(film);
  const add = prims => {
    const k = sheets.length, items = itemsOf(prims, S.bg, W, H), [t0, t1] = S.win[k], pieces = [], pl = k ? planClimb(items, k, S) : planToday(items, S), seq = pl.seq, nx = nav.slots[Math.min(k + 1, K - 1)].x;
    const drop = (rect, t, x1, land, more) => { const d = Math.max(40, shelf - rect.y - rect.h), f = Math.sqrt(2 * d / G0); pieces.push({ ...rect, kind: 2, t: land ? land - f : t, x1, f, dy: d, sheet: k, spin: (r() - .5) * 2.4, ...more }); };
    if (!k && pl.big) { // 大きいボタンは、ひびが入って半分ずつ、端を軸に垂れてから落ちる
      const o = pl.big, m = o.x + o.w * (.44 + r() * .12), jag = y => m + (vn(y / 5, 7) - .5) * 26, f = Math.sqrt(2 * Math.max(30, shelf - o.y - o.h) / G0), th = .36;
      pieces.push({ x: o.x - 3, y: o.y - 3, w: o.w / 2 + 34, h: o.h + 6, cut: (x, y) => x < jag(y), kind: 1, t: o.crack + .10, th, f, side: -1, sheet: 0, amax: .62, m }, { x: o.x + o.w / 2 - 34, y: o.y - 3, w: o.w / 2 + 37, h: o.h + 6, cut: (x, y) => x >= jag(y), kind: 1, t: o.crack + .22, th: th * 1.1, f, side: 1, sheet: 0, amax: .54, m });
      put(o.crack, 'crack', m, o.y + o.h / 2, 1, 0); for (const p of pieces) { put(p.t + p.th, 'drop', p.x + p.w / 2, p.y, .8, 0); put(p.t + p.th + p.f, 'land', p.x + p.w / 2, shelf, .8, 0); }
    }
    if (k && k < K - 1) { // 燃えているかけらが1つ外れて、次のメニューのボタンに落ちる
      let o = pl.clock?.length ? pl.clock[pl.clock.length - 1] : null, bar = 0;
      if (!o && pl.candles?.length) { const near = [...pl.candles].filter(c => c.solid).sort((a, c) => Math.abs(a.x + a.w / 2 - nx) - Math.abs(c.x + c.w / 2 - nx))[0]; if (near) { o = near; bar = 1; } }
      if (!o) { const f = q => Math.sqrt(2 * Math.max(40, shelf - q.y - q.h) / G0); o = seq.filter(q => (q.k === 'btn' || q.k === 'chip' || q.k === 'txt' || q.k === 'num') && q.t < t1 - f(q) - .12 && q.t > t1 - f(q) - 1.4).sort((a, c) => (Math.abs(a.x + a.w / 2 - nx) - (a.k === 'btn' ? 60 : 0)) - (Math.abs(c.x + c.w / 2 - nx) - (c.k === 'btn' ? 60 : 0)))[0]; }
      if (o) { const wd = Math.min(o.w + 8, 118), x = o.w + 8 > 118 ? cl(nx - wd / 2, o.x - 3, o.x + o.w - wd + 3) : o.x - 4; drop({ x, y: o.y - 4, w: wd, h: o.h + 8 }, 0, nx, t1, { cut: (a, c) => { const e = 5 * vn(a / 6 + 3, c / 6); return a > x + e && a < x + wd - e && c > o.y - 4 + e * .6 && c < o.y + o.h + 4 - e * .6; } }); const p = pieces[pieces.length - 1]; put(p.t, 'drop', x + wd / 2, o.y, .45, k); }
    }
    const m = mapOf(k, seq, S, pieces, { big: pl.big, lim: pl.lim }); m.pieces = pieces; m.pl = pl; sheets.push(m); fire.sheet(m, k);
    // 音のための出来事
    const nItem = seq.length, big = o => cl(({ btn: o.solid && o.w > W * .5 ? 1 : .5, card: .55, num: .35, clock: .6, txt: .1 + o.w / W * .4, ring: .4, line: .2, bar: .25, chip: .14, icon: .14 })[o.k] || .2);
    seq.forEach(o => {
      const x = o.x + o.w / 2, y = o.y + o.h / 2, z = big(o);
      if (o.k === 'ring') { put(o.t, 'gas', x, y, o.pct > 0 ? .5 : .2, k); put(o.t + .02, 'fuse', o.x, y, .3, k, { x1: o.x + o.w, dur: o.u }); }
      else if (o.k === 'line' && o.w > W * .3) put(o.t, 'fuse', o.e[0][0], o.y, .25, k, { x1: o.e[0][0] > x ? o.x : o.x + o.w, dur: o.u });
      else if (o.k === 'bar' && !o.v && o.solid) put(o.t, 'fuse', o.x, y, .3, k, { x1: o.x + o.w, dur: o.u });
      else if (o.k === 'chip') { if (nItem < 60 || o.w > 30) put(o.t, 'pop', x, y, z, k); }
      else if (o.k !== 'line' && !(nItem > 70 && z < .16)) { put(o.t, 'ig', x, y, z, k); if (z > .2) put(o.t + o.u + .3 + r() * .6, 'ash', x, y, z, k); }
    });
    (pl.hits || []).forEach(h => put(h.t, 'thud', h.x, h.y, 1, k));
    if (pl.candles?.length) put(t1 - .62, 'draught', W / 2, 260, .7, k, { dur: .6 });
    if (k + 1 < K) put(S.win[k + 1][0], 'leap', nx, nav.y + nav.h / 2, 1, k + 1);
    return m;
  };
  const done = () => {
  // さいごに、枠（上の印と下のメニュー）
  put(28.55, 'creak', W - 70, 30, .5, K - 1, { dur: .9 }); if (nav.badge) put(S.win[1]?.[0] ?? 28.6, 'pop', nav.badge.x + nav.badge.w / 2, nav.badge.y + nav.badge.h / 2, .5, 1);
  const n = nav.slots.length, ord = nav.slots.map((s, i) => i).sort((a, c) => (a * 7 + 3) % n - (c * 7 + 3) % n), tiles = ord.map((i, j) => ({ i, t: 29.2 + .55 * (n > 1 ? j / (n - 1) : 1) })); tiles.forEach((q, j) => put(q.t, 'tile', nav.slots[q.i].x, H - 40, j === n - 1 ? 1 : .6 + r() * .2, K - 1));
  // 音が鳴る出来事は、大事なものから選んで間引く（近すぎる小さいものは1つにまとめる）
  const must = /drop|land|leap|crack|thud|draught|creak|tile|gas/, keep = []; ev.sort((a, c) => (must.test(c.type) - must.test(a.type)) || c.size - a.size || a.t - c.t);
  for (const e of ev) { const same = keep.filter(q => q.sheet === e.sheet); if (!must.test(e.type)) { const gap = e.type === 'ash' ? .5 : .16 - e.size * .1; if (same.length >= (e.sheet ? 30 : 48) || same.some(q => q.type === e.type && Math.abs(q.t - e.t) < gap)) continue; } keep.push(e); }
  ev.length = 0; ev.push(...keep.sort((a, c) => a.t - c.t));
  const P = { K, W, H, sheets: S.ids.map((id, k) => ({ id, t0: S.win[k][0], t1: S.win[k][1], x: Math.round(nav.slots[k].x) })), events: ev, maps: sheets, tiles, S, pcs: film.pcs, lands: film.lands }; film.tiles = tiles; P.F = fire.finish(); { const m = sheets[0]; P.top = Array.from(m.P.subarray(0, m.G.w)).sort((a, c) => a - c)[m.G.w >> 1]; } /* top: 1枚目のいちばん上のふちが燃える時刻 */ sheets.forEach(m => m.pieces.forEach(q => { delete q.cut; })); return P;
  };
  return { add, done };
}
function plan(S) { S.ids = S.sheets.map(s => s.id); const f = film(S); S.sheets.forEach(s => f.add(s.prims)); return f.done(); }
// 地図を、そのまま絵の材料にできる数字の並びにしておく
function pack(m) {
  const { G, P, E, S, id, own, seq, C, mid } = m, N = G.w * G.h, A = new Float32Array(N * 4), Z = new Float32Array(N * 4);
  for (let n = 0; n < N; n++) { const c = C[id[n]], o = seq && seq[own[n]], x = (G.x || 0) + (n % G.w) * G.g, y = (G.y || 0) + (n / G.w | 0) * G.g; A[n * 4] = P[n] - mid; A[n * 4 + 1] = S[n]; A[n * 4 + 2] = E[n] - mid; A[n * 4 + 3] = o && o.k === 'btn' && o.solid && x > o.x + 1 && x < o.x + o.w - 1 && y > o.y + 1 && y < o.y + o.h - 1 ? 1 : 0; Z[n * 4] = id[n]; Z[n * 4 + 1] = c.D - mid; Z[n * 4 + 2] = c.r; }
  return { A, Z };
}
const api = { plan, film, pack, itemsOf, rng, cl, mix, ss, vn, fbm, pchip, G0, WIN };
if (typeof window !== 'undefined') window.SFBurnPlan = api; if (typeof module !== 'undefined') module.exports = api;
// 裏の作業場（Worker）で動く時：画面を1枚ずつ受け取り、台本を返す。no は何回目の頼みか（途中でやめた分と、まちがえないように）
if (typeof WorkerGlobalScope !== 'undefined') {
  let f = null, no = 0;
  self.onmessage = e => { const d = e.data; try {
    if (d.dry) { // 計算の道具を温める（はじめの1回は遅いので、見本で先に動かしておく）
      const c = [240, 240, 240, 1], P = []; for (let i = 0; i < 16; i++) P.push({ t: 'text', x: 20, y: 60 + i * 38, w: 120 + i * 9 % 70, h: 24, str: '見本', size: i % 5 ? 16 : 26, weight: i % 2 ? 700 : 500 }, { t: 'box', x: 230, y: 58 + i * 38, w: 90, h: 30, fill: c, bw: [0, 0, 1, 0] }); P.push({ t: 'box', x: 20, y: 610, w: 350, h: 42, fill: [40, 120, 70, 1] }, { t: 'text', x: 150, y: 620, w: 90, h: 24, str: '見本', size: 16, weight: 700 });
      plan({ W: 390, H: 797, bg: [255, 255, 255], seed: 1, flame: { x: 280, y: 290, h: 60 }, nav: { x: 20, y: 720, w: 350, h: 62, slots: [0, 1, 2, 3, 4].map(i => ({ x: 60 + i * 67, w: 62 })), badge: null }, icons: [], sheets: ['dash', 'rev', 'time', 'ana', 'sch'].map(id => ({ id, prims: P })) }).maps.forEach(pack); return;
    }
    if (d.open) { f = film(d.open); no = d.no; return; } if (d.no !== no || !f) return;
    if (d.add) { const m = f.add(d.add); m.tex = pack(m); return; }
    const p = f.done(), T = [p.F.cards.d.buffer, p.F.sparks.d.buffer]; f = null; for (const m of p.maps) { T.push(m.tex.A.buffer, m.tex.Z.buffer); m.P = m.E = m.S = m.id = m.own = null; m.pl = null; } postMessage({ no, p }, T);
  } catch (x) { f = null; postMessage({ no: d.no, e: String(x && x.stack || x) }); } };
}
})();
