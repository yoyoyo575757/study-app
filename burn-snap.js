/* 今の画面を、そのまま1枚の絵（canvas）に描き直す。部品（DOM）と計算ずみの見た目だけを読み、描くだけなら何も書きかえない。
   SFBurnSnap.paint({ roots, skip, W, H, scale, bg, canvas, rect }) → { canvas, prims }
     画面の見えている分を描く。rect { x, y, w, h } があれば、その四角だけの大きさの canvas にする
   SFBurnSnap.screens({ ids, scale, each(id, { canvas, prims, fonts }), roots, skip, W, H, bg }) → Promise（描けたら true）
     ほかの画面も、見せずに並べて描き、元に戻す。1つの仕事の中で終わる。今の画面が ids にあれば、最初に、今のスクロールのまま描く。
     fonts が false なら、字の形がまだ届いていない（届いてから、もう一度描く）
   SFBurnSnap.menu({ scale, id, W, H, pad }) → { canvas, prims, rect }   メニューだけを、id の画面を開いた時の姿で描く
   SFBurnSnap.warm({ ids }) → Promise   まだ開いていない画面の字の形を、ひまな時に読みこませておく
   prims は描いた順の部品の一覧。位置は CSS の px で、見えている範囲に切ってある。どれにも t x y w h el がある
     box    fill [r,g,b,a]、bw 枠の太さ [上,右,下,左]、border 枠の色、radius。あれば pseudo、shadow、image、ring { cx, cy, r, ri, a0, a1, fill, track }
     text   1行ずつ。str、size、weight、color、base 足もとの高さ、xs 1字ごとの左はしと最後の右はし。あれば node、pseudo、placeholder、dots（「…」）
     shape  svg の部品1つずつ。kind、fill、stroke、width 線の太さ。円には cx、cy、r、a0、a1（線の始まりと終わりの角度） */
window.SFBurnSnap = (() => {
  'use strict';
  const WK = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent); // iPhone・iPad・Safari
  const TAU = Math.PI * 2, px = v => parseFloat(v) || 0, { min, max, abs, round, floor, ceil } = Math;
  const memo = f => { const m = new Map(), g = k => { let v = m.get(k); if (v === undefined) { if (m.size > 3000) m.clear(); m.set(k, v = f(k)); } return v; }; g.clear = () => m.clear(); return g; };
  let c, K, G, U, W, H, out, skip, A, AN, OX = 0, OY = 0, PX = 0, PY = 0; // 描いている間だけ使う：描く先、倍率、部品のふちをそろえる細かさ、文字の高さを丸める細かさ、広さ、一覧、除く部品、透けぐあい、動きの付いた部品、位置のずれ、描く先の左上
  const rg = document.createRange();

  const rectOf = r => ({ x: r.x + OX, y: r.y + OY, w: r.width, h: r.height });
  // 部品のふちがそろう細かさ。本物の画面は画面の点、Chrome の「画面のまね」は CSS の px
  const grids = {};
  const grid = () => {
    const d = window.devicePixelRatio || 1; let g = grids[d] || d;
    if (!WK && d !== 1 && !grids[d]) { // 高さの端数が 1/64 px きざみなら、まねの画面（大きさを変えてある所は数えない）
      const bent = e => { const m = AN.has(e) && linear(getComputedStyle(e)); return m && abs(m[0] - 1) + abs(m[3] - 1) > 1e-4; }, w = document.createTreeWalker(document.body, 1, e => bent(e) ? 2 : 1);
      let on = 0, off = 0; for (let e; (e = w.nextNode());) { const h = e instanceof HTMLElement ? e.getBoundingClientRect().height * 64 : 0; if (h % 64) { if (abs(h - round(h)) > 0.03) off++; else on++; } }
      if (off * 8 < on) g = 1; // 本物の細かい画面（2倍など）でも、半分くらいは 1/64 きざみになる
      if (on + off > 20) grids[d] = g;
    }
    U = WK ? 1 : g;
    return abs(K / g - round(K / g)) < 1e-6 ? g : K;
  };

  /* ---- CSS の値を読む ---- */
  const split = memo(k => { // かっこの外の , だけで分ける
    const o = []; let d = 0, q = '';
    for (const h of k) { if (h === '(') d++; else if (h === ')') d--; if (h === ',' && !d) { o.push(q.trim()); q = ''; } else q += h; }
    o.push(q.trim());
    return o;
  });
  let dot;
  const rgba = memo(s => {
    let m = /^rgba?\(([^)]+)\)$/.exec(s), v;
    if (m) { v = m[1].split(/[\s,/]+/).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; }
    if ((m = /^color\(srgb ([^)]+)\)$/.exec(s))) { v = m[1].split(/[\s/]+/).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1]; }
    if (!s || s === 'transparent' || s === 'none') return [0, 0, 0, 0];
    dot = dot || Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    dot.clearRect(0, 0, 1, 1); dot.fillStyle = '#000'; dot.fillStyle = s; dot.fillRect(0, 0, 1, 1);
    v = dot.getImageData(0, 0, 1, 1).data;
    return [v[0], v[1], v[2], v[3] / 255];
  });
  const ink = cs => cs.webkitTextFillColor || cs.color, words = s => s.match(/calc\([^)]*\)|\S+/g) || [], nums = t => t.slice(t.indexOf('(') + 1).split(',').map(parseFloat); // 字の色、空白で分けた値、matrix(…) の数
  const css = v => `rgba(${v[0]},${v[1]},${v[2]},${v[3]})`;
  const len = (s, base, z = 1) => { // 10px、50%、calc(100% - 1px)
    let v = 0;
    for (const m of s.matchAll(/([+-]?)\s*(-?[\d.]+)(px|%)/g)) v += (m[1] === '-' ? -1 : 1) * m[2] * (m[3] === '%' ? base / 100 : z);
    return v;
  };
  const shadows = memo(s => s === 'none' ? [] : split(s).map(t => {
    const m = /^(.*?\)|\w+)?\s*(-?[\d.]+)px (-?[\d.]+)px(?: (-?[\d.]+)px)?(?: (-?[\d.]+)px)?( inset)?/.exec(t);
    return m ? { c: m[1], x: +m[2], y: +m[3], b: +(m[4] || 0), s: +(m[5] || 0), i: !!m[6] } : null;
  }).filter(q => q && rgba(q.c)[3] > 0));

  /* ---- 拡大・回転・文字の大きさ（zoom）の積み重ね。f = 部品の中の長さ → 画面の長さ ---- */
  const linear = cs => {
    const t = cs.transform, s = cs.scale, r = cs.rotate;
    let m = null;
    const by = (a, b, q, d) => { m = m ? [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * q + m[2] * d, m[1] * q + m[3] * d] : [a, b, q, d]; };
    if (r && r !== 'none') { const g = px(r.split(' ').pop()) * Math.PI / 180; if (g && !/[xy] /.test(r)) by(Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g)); }
    if (s && s !== 'none' && s !== '1') { const v = s.split(' ').map(Number); by(v[0], 0, 0, v[1] ?? v[0]); }
    if (t !== 'none') { const v = nums(t); if (v.length > 6) by(v[0], v[1], v[4], v[5]); else by(v[0], v[1], v[2], v[3]); }
    return m;
  };
  const frame = (f, m, z) => {
    let { a, b, c, d } = f;
    if (m) [a, b, c, d] = [a * m[0] + c * m[1], b * m[0] + d * m[1], a * m[2] + c * m[3], b * m[2] + d * m[3]];
    const ax = abs(b) < 1e-5 && abs(c) < 1e-5 && a > 0 && d > 0; return { z: f.z * z, a, b, c, d, ax, nx: ax && abs(a - 1) < 1e-4 && abs(d - 1) < 1e-4 };
  };
  /* 部品の四角を描く場所。まっすぐなら画面の px のまま、回っている時は真ん中を原点にして回す */
  const place = (f, r, cs, draw) => {
    if (f.ax) return draw({ x: r.x, y: r.y, w: r.w, h: r.h, sx: f.a * f.z, sy: f.d * f.z, f });
    const n = cs.boxSizing !== 'border-box', w = r.lw ?? (px(cs.width) + (n ? px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth) : 0)) * f.z,
      h = r.lh ?? (px(cs.height) + (n ? px(cs.paddingTop) + px(cs.paddingBottom) + px(cs.borderTopWidth) + px(cs.borderBottomWidth) : 0)) * f.z;
    c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); c.transform(f.a, f.b, f.c, f.d, 0, 0);
    draw({ x: -w / 2, y: -h / 2, w: sn(w), h: sn(h), sx: f.z, sy: f.z });
    c.restore();
  };

  /* ---- 角の丸い四角 ---- */
  const sn = v => floor(v * G + 0.502) / G, f32 = Math.fround, near = v => round(v * 64) / 64, cut64 = v => Math.trunc(v * 64 + (v < 0 ? -0.02 : 0.02)) / 64, c4 = v => WK ? cut64(v) : v; // Safari の長さは 1/64 px きざみ（0 の方へ切りすてる）
  // 点のふちにそろえる（i：0 = 横、1 = 縦）。大きさを変えてある所（f.r）は、変える前の大きさでそろえてから変える
  const inside = (f, v, i) => (v - f.r[i]) / (i ? f.d : f.a) + f.r[i + 4], sf = (f, v, i) => f.r ? f.r[i + 2] + (i ? f.d : f.a) * sn(near(inside(f, v, i))) : sn(v);
  // 文字の足もと。Safari は足もとを、Chrome は行の上はしをそろえる（u = 行の上はし〜足もと）
  const foot = (f, y, u) => { const d = f.r ? f.d : 1, t = f.r ? inside(f, y - u, 1) : y - u, b = WK ? sn(cut64(t + u / d)) : sn(f.r ? near(t) : t) + u / d; return f.r ? f.r[3] + d * b : b; };
  const snap = b => { const f = b.f; if (!f) return { x: b.x, y: b.y, w: b.w, h: b.h }; const x = sf(f, b.x, 0), y = sf(f, b.y, 1); return { x, y, w: sf(f, b.x + b.w, 0) - x, h: sf(f, b.y + b.h, 1) - y }; };
  const tight = (r, w, h) => [w / (r[0][0] + r[1][0] || 1e-9), w / (r[2][0] + r[3][0] || 1e-9), h / (r[1][1] + r[2][1] || 1e-9), h / (r[0][1] + r[3][1] || 1e-9)]; // 角の丸みが、辺に入りきるか（1より小さければ、入らない）
  const scaled = f => f && f.r ? [f.a, f.d] : [1, 1], raw = (f, v, i, g) => { const k = scaled(f)[i]; return g(v / k) * k; }; // 大きさを変えてある層の倍率。長さの切りすてや丸めは、変える前の大きさで行われる
  const radii = (cs, b, u = b) => { // b = もとの大きさ、u = 入りきるかを見る大きさ。大きすぎる角は、入る所まで縮める
    const v = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
    if (v.every(s => s === '0px')) return null;
    const [A, D] = scaled(b.f), r = v.map(s => { const q = s.split(' '); return [c4(len(q[0], b.w, b.sx) / A), c4(len(q[1] || q[0], b.h, b.sy) / D)]; }), k = min(1, ...tight(r, u.w / A, u.h / D));
    return r.map(q => q.map((v, i) => (k < 1 ? WK ? Math.trunc(f32(v * f32(k)) * 64) / 64 : v * k : v) * (i ? D : A)));
  };
  const grow = (q, t, r, b, l) => ({ x: q.x - l, y: q.y - t, w: max(0, q.w + l + r), h: max(0, q.h + t + b),
    r: q.r && [[l, t], [r, t], [r, b], [l, b]].map(([x, y], i) => q.r[i][0] && q.r[i][1] ? [max(0, q.r[i][0] + x), max(0, q.r[i][1] + y)] : [0, 0]) });
  // Safari の形の決め方：もとの四角 b（角の丸み r）を、上 右 下 左 に広げてから、ふちをそろえる。丸みは、そろえた大きさに合わせる
  const fit = (b, r, by) => { const u = grow({ ...b, r }, ...by), v = snap({ ...u, f: b.f }); v.r = null; if (!u.r || !u.w || !u.h) return v;
    const [A, D] = scaled(b.f), at = (i, p, n) => { p = near(b.f && b.f.r ? inside(b.f, p, i) : p) % 1; return f32(f32(sn(p + n)) - f32(sn(p))); }, w = at(0, u.x, u.w / A), h = at(1, u.y, u.h / D), kx = f32(w / u.w), ky = f32(h / u.h), r2 = u.r.map(([x, y]) => [f32(x * kx), f32(y * ky)]);
    const over = f32(r2[0][0] + r2[1][0]) > w || f32(r2[2][0] + r2[3][0]) > w || f32(r2[1][1] + r2[2][1]) > h || f32(r2[0][1] + r2[3][1]) > h; // 32ビットの数のわずかな誤差で入りきらなくなると、点1つ分だけ丸みが小さくなる
    v.r = r2.map(([x, y]) => [max(0, x - over / G) * A, max(0, y - over / G) * D]); return v; };
  const inset = (cs, b, by) => { if (WK) return fit(b, radii(cs, b), by); const q = snap(b); q.r = radii(cs, b, q); return grow(q, ...by); }; // 角の丸い部品の、内がわの形
  const add = (p, q) => { if (q.r) p.roundRect(q.x, q.y, q.w, q.h, q.r.map(v => ({ x: v[0], y: v[1] }))); else p.rect(q.x, q.y, q.w, q.h); return p; };
  const fill = q => { if (q.r) c.fill(add(new Path2D(), q)); else c.fillRect(q.x, q.y, q.w, q.h); };

  /* ---- 影 ---- */
  const FAR = 6000;
  const cast = (p, s, b, rule, dx = 0, dy = 0) => { // 形は画面の外に置き、影だけを画面に落とす
    const m = c.getTransform(), X = FAR + dx; c.save(); c.translate(-FAR, 0); // 影のずれは、canvas では回転や拡大に付いてこないので、自分で掛ける
    c.shadowColor = s.c; c.shadowBlur = s.b * b.sx * Math.sqrt(abs(m.a * m.d - m.b * m.c)); c.shadowOffsetX = X * m.a + dy * m.c; c.shadowOffsetY = X * m.b + dy * m.d;
    c.fillStyle = '#000'; c.fill(p, rule || 'nonzero'); c.restore();
  };
  const dropShadow = (q, s, b, r, solid, own) => { // own：地の色そのものが影を落とす（Safari。影が1つで広がりが無く、地の色が透けない時）
    const e = raw(b.f, s.s * b.sx, 0, c4), m = (s.b * 1.5 + abs(s.s) + abs(s.x) + abs(s.y)) * b.sx + 4, o = own ? { ...q } : WK ? fit(b, r, [e, e, e, e]) : grow(q, e, e, e, e), dx = s.x * b.sx, dy = s.y * b.sy;
    if (WK && b.f && !own) { o.x = sf(b.f, b.x - e + raw(b.f, dx, 0, cut64), 0); o.y = sf(b.f, b.y - e + raw(b.f, dy, 1, cut64), 1); } else if (!own) { o.x += dx; o.y += dy; }
    c.save();
    const k = new Path2D(); k.rect(q.x - m, q.y - m, q.w + m * 2, q.h + m * 2); c.clip(add(k, WK && solid && (G * (b.f ? b.f.a : 1) !== 1 || own) ? grow(q, -1, -1, -1, -1) : q), 'evenodd'); // 部品の下には影を敷かない（Safari は、地の色が透けない時、1px 内がわまで敷く）
    if (s.b || own) cast(add(new Path2D(), o), s, b, '', own ? dx : 0, own ? dy : 0); else { c.fillStyle = s.c; fill(o); }
    c.restore();
  };
  const innerShadow = (q, s, b, r, bw, Q) => { // Safari：穴の位置は、そろえた外がわのふちから点の数で数え、角の丸みは、もとの大きさから出す
    const to = (v, i) => raw(b.f, v, i, t => sn(cut64(t))), e = -raw(b.f, s.s * b.sx, 0, c4), m = (s.b * 1.5 + abs(s.s) + abs(s.x) + abs(s.y)) * b.sx + 4, o = WK ? grow({ ...Q, r: null }, ...bw.map((v, k) => -raw(b.f, v, 1 - k % 2, sn) - raw(b.f, -e, 1 - k % 2, sn))) : grow(q, e, e, e, e), p = new Path2D(); if (WK) o.r = fit(b, r, bw.map(v => e - v)).r;
    o.x += WK ? to(s.x * b.sx, 0) : s.x * b.sx; o.y += WK ? to(s.y * b.sy, 1) : s.y * b.sy;
    c.save();
    if (s.b) c.clip(add(new Path2D(), q)); // ぼかしの無い時は、ふちの形をそのまま塗る
    if (WK && b.f) { // 影を落とす板の大きさ（ぼかしが無くずれだけの時、板が足りずに、はしの1列が塗られないことがある）
      const g = ceil(f32(s.b * b.sx * 1.4)) + max(0, e), x = raw(b.f, s.x * b.sx, 0, cut64), y = raw(b.f, s.y * b.sy, 1, cut64), u = fit({ ...b, x: b.x - max(0, x), y: b.y - max(0, y), w: b.w + abs(x), h: b.h + abs(y) }, null, bw.map(v => g - v));
      p.rect(u.x + raw(b.f, x, 0, sn), u.y + raw(b.f, y, 1, sn), u.w, u.h); if (s.b) cast(add(p, o), s, b, 'evenodd'); else { c.clip(add(new Path2D(), q)); c.fillStyle = s.c; c.fill(add(p, o), 'evenodd'); }
    }
    else if (s.b) { p.rect(q.x - m, q.y - m, q.w + m * 2, q.h + m * 2); cast(add(p, o), s, b, 'evenodd'); }
    else if (!s.x && !s.y) { c.fillStyle = s.c; c.fill(add(add(p, q), o), 'evenodd'); }
    else { c.clip(add(new Path2D(), q)); p.rect(q.x - m, q.y - m, q.w + m * 2, q.h + m * 2); c.fillStyle = s.c; c.fill(add(p, o), 'evenodd'); }
    c.restore();
  };

  /* ---- グラデーション ---- */
  const stopsOf = (list, unit) => {
    const o = [];
    for (const t of list) {
      const m = /^(.*\)|[a-z]+|#\w+)?\s*(.*)$/.exec(t), p = (m[2].match(/-?[\d.e-]+(%|px|deg|turn|rad)?/g) || []).map(unit);
      if (!m[1]) continue;
      const v = rgba(m[1]);
      if (p.length) p.forEach(q => o.push({ c: v, p: q })); else o.push({ c: v, p: null });
    }
    if (o[0].p === null) o[0].p = 0;
    if (o[o.length - 1].p === null) o[o.length - 1].p = 1;
    let hi = -1e9;
    for (const s of o) if (s.p !== null) s.p = hi = max(hi, s.p);
    for (let i = 1; i < o.length; i++) if (o[i].p === null) { let j = i; while (o[j].p === null) j++; for (let k = i; k < j; k++) o[k].p = o[i - 1].p + (o[j].p - o[i - 1].p) * (k - i + 1) / (j - i + 1); i = j; }
    return o;
  };
  const colorStops = (g, o, len2 = 1, at = 0) => { // CSS は「透けぐあいを掛けた色」で混ぜるので、透ける所は細かく刻む
    const put = (p, v) => g.addColorStop(min(1, max(0, p * len2 + at)), css(v));
    o.forEach((s, i) => {
      const n = o[i + 1];
      put(s.p, s.c);
      if (!n || n.p <= s.p || s.c[3] === n.c[3]) return;
      const N = s.c[3] && n.c[3] ? 8 : 1;
      for (let k = N > 1 ? 1 : 0; k <= (N > 1 ? N - 1 : 1); k++) {
        const t = N > 1 ? k / N : k, a = s.c[3] * (1 - t) + n.c[3] * t, mix = j => N > 1 ? (s.c[j] * s.c[3] * (1 - t) + n.c[j] * n.c[3] * t) / a : (s.c[3] ? s.c[j] : n.c[j]);
        put(s.p + (n.p - s.p) * t, [mix(0), mix(1), mix(2), a]);
      }
    });
    return g;
  };
  const cut = memo(s => { const i = s.indexOf('('); return { t: s.slice(0, i), a: split(s.slice(i + 1, -1)) }; });
  const ang = s => px(s) * (/turn/.test(s) ? 360 : /grad/.test(s) ? 0.9 : /rad/.test(s) ? 180 / Math.PI : 1);
  const posOf = (s, w, h, z) => { // at 50% 50%
    const v = words(s.replace(/left|top/g, '0%').replace(/right|bottom/g, '100%').replace(/center/g, '50%'));
    return [len(v[0] || '50%', w, z), len(v[1] || '50%', h, z)];
  };
  // 1枚分のグラデーションを、x y w h に塗る
  const gradFill = (s, x, y, w, h, z, shape) => {
    const { t, a } = cut(s), L = a.slice(), again = (o, hi = 1) => { // repeating-…：同じ色の並びを、はしまでくり返す
      const d = o[o.length - 1].p - o[0].p, r = []; if (!/^rep/.test(t) || d < 0.002) return o;
      for (let k = floor(-o[0].p / d); o[0].p + k * d < hi; k++) for (const s of o) r.push({ c: s.c, p: s.p + k * d });
      return r;
    };
    let g, tr = null;
    if (/linear/.test(t)) {
      let d = 180, u = null;
      if (/^to /.test(L[0])) { const k = L.shift(), sx = /right/.test(k) - /left/.test(k), sy = /bottom/.test(k) - /top/.test(k); if (sx && sy) { const n = Math.hypot(w, h); u = [sx * h / n, sy * w / n]; } else u = [sx, sy]; }
      else if (/^-?[\d.]+(deg|turn|rad|grad)$/.test(L[0])) d = ang(L.shift());
      if (!u) u = [Math.sin(d * Math.PI / 180), -Math.cos(d * Math.PI / 180)];
      const n = abs(w * u[0]) + abs(h * u[1]) || 1, X = x + w / 2, Y = y + h / 2;
      g = c.createLinearGradient(X - u[0] * n / 2, Y - u[1] * n / 2, X + u[0] * n / 2, Y + u[1] * n / 2);
      colorStops(g, again(stopsOf(L, v => /%/.test(v) ? px(v) / 100 : px(v) * z / n)));
    } else if (/conic/.test(t)) {
      let from = 0, p = [w / 2, h / 2];
      if (/^(from|at) /.test(L[0])) { const k = L.shift(), m = /from (\S+)/.exec(k), q = /at (.+)$/.exec(k); if (m) from = ang(m[1]); if (q) p = posOf(q[1], w, h, z); }
      g = c.createConicGradient((from - 90) * Math.PI / 180, x + p[0], y + p[1]);
      colorStops(g, again(stopsOf(L, v => /%/.test(v) ? px(v) / 100 : ang(v) / 360)));
    } else if (/radial/.test(t)) {
      let p = [w / 2, h / 2], k = '';
      if (!/^(rgb|color|#)/.test(L[0]) && /circle|ellipse|side|corner|at |^[\d.]+(px|%)/.test(L[0])) k = L.shift();
      const q = /at (.+)$/.exec(k); if (q) p = posOf(q[1], w, h, z);
      k = k.replace(/at .+$/, '').trim();
      const dx = [abs(p[0]), abs(w - p[0])], dy = [abs(p[1]), abs(h - p[1])], near = /closest/.test(k), f = near ? min : max, l = k.match(/calc\([^)]*\)|[\d.]+(px|%)/g);
      let rx, ry;
      if (l) { rx = len(l[0], w, z); ry = l[1] ? len(l[1], h, z) : rx; }
      else if (/circle/.test(k)) rx = ry = /side/.test(k) ? f(...dx, ...dy) : Math.hypot(f(...dx), f(...dy));
      else { rx = f(...dx); ry = f(...dy); if (!/side/.test(k)) { rx *= Math.SQRT2; ry *= Math.SQRT2; } }
      g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      const st = again(stopsOf(L, v => /%/.test(v) ? px(v) / 100 : px(v) * z / rx), Math.hypot(w / rx, h / ry)), far = max(1, st[st.length - 1].p);
      g = c.createRadialGradient(0, 0, 0, 0, 0, far);
      colorStops(g, st, 1 / far);
      tr = [rx || 1e-3, ry || 1e-3, x + p[0], y + p[1]];
    } else return;
    c.save();
    c.fillStyle = g;
    if (tr) { c.clip(add(new Path2D(), shape || { x, y, w, h })); c.translate(tr[2], tr[3]); c.scale(tr[0], tr[1]); c.fillRect((x - 1 - tr[2]) / tr[0], (y - 1 - tr[3]) / tr[1], (w + 2) / tr[0], (h + 2) / tr[1]); }
    else if (shape) fill(shape); else c.fillRect(x, y, w, h);
    c.restore();
  };

  /* ---- 点線 ---- */
  const dashed = (x, y, n, wd, vert, col, dots, t, gone) => { // wd = そろえた太さ、t = もとの太さ（点の長さは、こちらで決まる）
    const R = (o, l) => { if (l > 0) vert ? c.fillRect(x, y + o, wd, l) : c.fillRect(x + o, y, l, wd); };
    c.fillStyle = col;
    if (WK) { // Safari：両はしに角を置き、間を同じ長さの点と空きで分ける
      if (gone) { R(0, t); return; }
      const co = dots ? t : min(2 * t, max(t, n / 3)), l = n - co * 2, p = dots ? t : min(3 * t, max(t, l / 3)); // l は角の間
      R(0, co); R(n - co, co); if (l <= p + 1) return;
      const k = floor(l / p), rem = l - k * p;
      let o = p;
      if (k % 2 && rem) o -= rem / 2; else if (!(k % 2)) o += rem ? o - (p + rem) / 2 : p / 2;
      for (let s = -o; s < l; s += p * 2) R(co + max(0, s), min(l, s + p) - max(0, s));
      return;
    }
    const u = t * (G === 1 ? 1 : G) >= 3, d = dots ? t : t * (u ? 2 : 3), g = dots ? t : t * (u ? 1 : 2), a = max(1, floor((n + g) / (d + g))), g0 = a > 1 ? (n - a * d) / (a - 1) : 1e9, g1 = (n - (a + 1) * d) / a;
    const e = g1 <= 0 || abs(g0 - g) < abs(g1 - g) ? g0 : g1;
    if (dots && t * G < 3.01) { R(0, t); for (let s = t * 2 + Math.sign(round((n % (t * 2) - t) * G)) / G; s < n - t * 1.5; s += t * 2) R(s, t); R(n - t, t); return; } // 細い点は、同じ間で並べ、両はしに必ず1つずつ置く
    for (let s = 0; s < n - 0.01; s += d + e) if (dots) { c.beginPath(); c.arc(vert ? x + t / 2 : x + s + t / 2, vert ? y + s + t / 2 : y + t / 2, t / 2, 0, TAU); c.fill(); } else R(s, min(d, n - s));
  };

  // 角の丸い点線：ふちに沿って、同じ長さの点と空きで線を引く。はみ出す分は、枠の形に切る
  const band = (q, pad) => { c.clip(add(new Path2D(), q)); const k = new Path2D(); k.rect(q.x - 9, q.y - 9, q.w + 18, q.h + 18); c.clip(add(k, pad), 'evenodd'); }; // 枠の帯だけに描く（外がわのふちと内がわのふちで、2回切り抜く）
  const curved = (q, t, pad, col, dots) => {
    const arc = r => { const v = r * G, n = v > 26.5 ? 8 : v > 7.1 ? 4 : v > 2.4 ? 2 : 1; return WK ? Math.PI * r / 2 : 2 * n * r * Math.sin(Math.PI / 4 / n); }; // Chrome は、丸みを数本の直線にして測り、長さを整数に切り下げる
    let d, g, o = 0, L = q.r.reduce((s, [x, y]) => s - x - y + arc((x + y) / 2), 2 * (q.w + q.h));
    if (WK) { d = g = o = t * (dots ? 1 : 3); const n = L / d; if (n < 4) d = 0; else if (floor(n) % 2 && n % 1) g += d * 2 / n; }
    else { L = floor(L * G) / G; const u = t * (G === 1 ? 1 : G) >= 3; d = dots ? t : t * (u ? 2 : 3); g = dots ? t : t * (u ? 1 : 2); const a = max(1, floor(L / (d + g))), g0 = (L - a * d) / a, g1 = (L - (a + 1) * d) / (a + 1); g = g1 <= 0 || abs(g0 - g) < abs(g1 - g) ? g0 : g1; }
    c.save(); band(q, pad); c.strokeStyle = col; c.lineWidth = t * 2.2; if (d) { c.setLineDash([d, g]); c.lineDashOffset = o; } c.stroke(add(new Path2D(), q)); c.restore();
  };

  /* ---- 部品の四角：影、地の色、グラデーション、枠 ---- */
  const SIDE = ['Top', 'Right', 'Bottom', 'Left'], edge = (cs, s) => px(cs['padding' + s]) + px(cs[`border${s}Width`]), bwid = v => WK && v ? cut64(max(1, floor(v * G + 0.01)) / G) : v; // Safari の枠の太さは、画面の点の数に切り下げる
  const paintBox = (cs, i, b) => {
    const q = snap(b), R = WK && radii(cs, b);
    q.r = WK ? fit(b, R, [0, 0, 0, 0]).r : radii(cs, b, q);
    const z = b.f ? b.f.z : b.sx, thin = WK && i.bn && !R && i.col[3] < 1 && !i.bw.every(Boolean) ? 1 / 64 : 0, w0 = i.bw.map((v, k) => { const t = bwid(v * z); return (t + (k % 3 && t * G % 1 ? thin : 0)) * (k % 2 ? b.sx : b.sy) / z; }); // 透ける色の、下と右の枠は、太さの端数を切り上げて数える（Safari）
    let bw = w0, pad = grow(q, -bw[0], -bw[1], -bw[2], -bw[3]);
    if (WK && i.bn) { pad = fit(b, R, bw.map(v => -v)); bw = [pad.y - q.y, q.x + q.w - pad.x - pad.w, q.y + q.h - pad.y - pad.h, pad.x - q.x]; }
    const own = WK && i.bg[3] === 1 && !(R && (i.bn || i.im)) && i.sh.filter(s => !s.i).length === 1 && !i.sh.some(s => !s.i && s.s) && /border-box$/.test(cs.backgroundClip);
    for (let k = i.sh.length; k--;) if (!i.sh[k].i) dropShadow(q, i.sh[k], b, R, i.bg[3] === 1, own);
    if (i.bg[3] || i.im) {
      const cl = split(cs.backgroundClip), same = i.bw[0] && q.r && i.bc && i.bc[3] === 1; // 枠の下に地の色がはみ出さないように、半分だけ内側に塗る
      const area = k => { const v = cl[k % cl.length]; return v === 'padding-box' ? pad : v === 'content-box' ? grow(pad, ...SIDE.map((s, n) => -px(cs['padding' + s]) * (n % 2 ? b.sx : b.sy))) : same ? grow(q, ...bw.map(v => -v / 2)) : q; };
      const im = i.im ? split(cs.backgroundImage) : [];
      if (i.bg[3]) { c.fillStyle = css(i.bg); fill(area(max(0, im.length - 1))); }
      if (im.length) {
        const sz = split(cs.backgroundSize), po = split(cs.backgroundPosition), re = split(cs.backgroundRepeat), og = split(cs.backgroundOrigin);
        for (let k = im.length; k--;) {
          if (!/gradient/.test(im[k])) continue;
          const ar = area(k), e = og[k % og.length] === 'border-box' ? [0, 0, 0, 0] : bw, o = grow({ ...b, w: WK ? cut64(q.w) : b.w, h: WK ? cut64(q.h) : b.h, r: null }, -e[0], -e[1], -e[2], -e[3]), s = words(sz[k % sz.length]), r = re[k % re.length];
          const w = s[0] === 'auto' || /cover|contain/.test(s[0]) ? o.w : c4(len(s[0], o.w, b.sx)), h = !s[1] || s[1] === 'auto' ? o.h : c4(len(s[1], o.h, b.sy));
          if (!(w > 0 && h > 0)) continue;
          const p = words(po[k % po.length]), x = o.x + c4(len(p[0], o.w - w, b.sx)), y = o.y + c4(len(p[1] || '50%', o.h - h, b.sy)); // Safari は、そろえる前の左上から、そろえた大きさで数える
          if (abs(w - o.w) < 0.01 && abs(h - o.h) < 0.01) { const f = grow(q, -e[0], -e[1], -e[2], -e[3]); gradFill(im[k], f.x, f.y, c4(f.w), c4(f.h), b.sx, ar); continue; }
          const X = [], Y = [], rx = !/^no-repeat|repeat-y/.test(r), ry = !/^no-repeat|repeat-x/.test(r) || /^no-repeat repeat/.test(r);
          for (let v = rx ? x - ceil((x - ar.x) / w) * w : x; v < ar.x + ar.w && X.length < 300; v += w) { X.push(v); if (!rx) break; }
          for (let v = ry ? y - ceil((y - ar.y) / h) * h : y; v < ar.y + ar.h && Y.length < 300; v += h) { Y.push(v); if (!ry) break; }
          c.save(); c.clip(add(new Path2D(), ar));
          for (const v of Y) for (const u of X) { const t = snap({ x: u, y: v, w, h, f: b.f }); gradFill(im[k], t.x, t.y, WK || abs(w - o.w) < 0.01 ? t.w : w, WK || abs(h - o.h) < 0.01 ? t.h : h, b.sx); }
          c.restore();
        }
      }
    }
    for (let k = i.sh.length; k--;) if (i.sh[k].i) innerShadow(pad, i.sh[k], b, R, w0, q);
    if (i.bn) {
      const st = SIDE.map(s => cs[`border${s}Style`]), cl = SIDE.map(s => cs[`border${s}Color`]), done = [];
      for (let k = 0; k < 4; k++) {
        if (!bw[k] || done[k] || !rgba(cl[k])[3]) continue;
        const dash = /dashed|dotted/.test(st[k]), m = [0, 1, 2, 3].filter(n => bw[n] && cl[n] === cl[k] && st[n] === st[k]), all = [0, 1, 2, 3].every(n => !bw[n] || m.includes(n)), ring = add(add(new Path2D(), q), q.r || WK ? pad : grow(q, -bw[0], -bw[1], -bw[2], -bw[3]));
        c.fillStyle = cl[k];
        if (dash && q.r && all) { curved(q, sn(w0[k]), pad, cl[k], st[k] === 'dotted'); break; }
        if (dash) {
          const v = k % 2, t = bw[k], T = w0[k], at = u => f32(sn(near(b.f && b.f.r ? inside(b.f, u, 0) : u))), xl = k === 1 ? b.x + b.w - T : b.x; // Safari の癖：たてかどうかを「左はし + 太さ = 右はし」で見分けるので、わずかな誤差でちがう数になると、角の1点しか描かれない
          dashed(k === 1 ? q.x + q.w - t : q.x, k === 2 ? q.y + q.h - t : q.y, v ? q.h : q.w, t, v, cl[k], st[k] === 'dotted', WK ? T : t, v && f32(at(xl) + T) !== at(xl + T));
          continue;
        }
        m.forEach(n => { done[n] = 1; });
        const X = q.x + q.w, Y = q.y + q.h;
        const side = n => [n === 1 ? X - bw[1] : q.x, n === 2 ? Y - bw[2] : q.y, n % 2 ? bw[n] : q.w, n % 2 ? q.h : bw[n]];
        if (m.length === 4) { c.fill(ring, 'evenodd'); continue; }
        if (all && !q.r) { const u = new Path2D(), solid = WK && rgba(cl[k])[3] === 1; for (const n of m) if (solid) c.fillRect(...side(n)); else u.rect(...side(n)); c.fill(u); continue; } // 辺ごとに塗る。Safari は、角も重ねて塗る
        if (all) { c.save(); band(q, pad); c.fillRect(q.x, q.y, q.w, q.h); c.restore(); continue; }
        const p = new Path2D(), poly = v => { p.moveTo(v[0], v[1]); for (let n = 2; n < v.length; n += 2) p.lineTo(v[n], v[n + 1]); p.closePath(); };
        if (!q.r && m.length === 1 && !bw[(k + 1) % 4] && !bw[(k + 3) % 4]) { c.fillRect(...side(k)); continue; }
        const O = [[q.x, q.y], [X, q.y], [X, Y], [q.x, Y]], I = [[q.x + bw[3], q.y + bw[0]], [X - bw[1], q.y + bw[0]], [X - bw[1], Y - bw[2]], [q.x + bw[3], Y - bw[2]]], iw = I[1][0] - I[0][0], ih = I[2][1] - I[0][1];
        const deep = n => { const [x, y] = I[n], a = abs(x - O[n][0]), d = abs(y - O[n][1]), t = 1 / (a / (iw || 1) + d / (ih || 1) || 1); return q.r ? [x + (n % 3 ? -1 : 1) * a * t, y + (n < 2 ? 1 : -1) * d * t] : I[n]; }; // 角が丸い時は、内がわの丸みを全部含むように、角の対角線までのばす
        for (const n of m) poly([...O[n], ...O[(n + 1) % 4], ...deep((n + 1) % 4), ...deep(n)]);
        if (q.r) { c.save(); band(q, pad); c.fill(p); c.restore(); } else c.fill(p);
      }
    }
    if (i.ol) { const e = (px(cs.outlineOffset) + i.ol) * b.sx, w = i.ol * b.sx, o = grow(q, e, e, e, e); c.fillStyle = cs.outlineColor; c.fill(add(add(new Path2D(), o), grow(o, -w, -w, -w, -w)), 'evenodd'); }
  };
  /* 塗る物があるか先に調べる。無ければ null */
  const clipText = cs => /text/.test(cs.webkitBackgroundClip || cs.backgroundClip); // 地の色や模様を、字の形に切り抜く指定
  const boxInfo = cs => {
    const bw = SIDE.map(s => px(cs[`border${s}Width`])), bn = bw[0] || bw[1] || bw[2] || bw[3], tx = clipText(cs), bg = tx ? [0, 0, 0, 0] : rgba(cs.backgroundColor), sh = shadows(cs.boxShadow), im = !tx && cs.backgroundImage !== 'none', ol = /none|auto|hidden/.test(cs.outlineStyle) ? 0 : px(cs.outlineWidth);
    const i = { bw, bn, bg, sh, im, ol, bc: null, any: !!(bg[3] || sh.length || im || ol) };
    if (bn) {
      const col = SIDE.map((s, k) => bw[k] ? rgba(cs[`border${s}Color`]) : null);
      i.col = col.find(v => v && v[3]); if (i.col) i.any = true;
      if (bw.every(Boolean) && col.every(v => v[3] === 1) && !/dash|dot|double/.test(cs.borderTopStyle)) i.bc = col[0];
      if (!i.col) i.bn = 0;
    }
    return i;
  };
  const boxPrim = (cs, i, r, f, el, pe) => {
    const u = f.z * Math.sqrt(abs(f.a * f.d - f.b * f.c)), v = radii(cs, { w: r.w, h: r.h, sx: u, sy: u });
    const p = { t: 'box', x: r.x, y: r.y, w: r.w, h: r.h, el, fill: i.bg.slice(), bw: i.bw.map(q => q * u), border: i.col ? i.col.slice() : [0, 0, 0, 0], radius: v ? max(...v.map(q => q[0])) : 0 };
    if (pe) p.pseudo = pe;
    if (i.sh.length) p.shadow = true;
    if (i.im) {
      const im = split(cs.backgroundImage), cg = im.find(s => /^conic/.test(s)), st = s => cut(s).a.filter(t => !/^(to |from |at |-?[\d.]+(deg|turn)$|circle|ellipse|closest|farthest)/.test(t)).map(t => { const m = /^(.*\)|\w+)\s*(-?[\d.]+)?(%|deg|turn)?/.exec(t); return { c: rgba(m[1]), p: m[2] === undefined ? null : m[3] === '%' ? +m[2] / 100 : ang(m[2] + (m[3] || '')) / 360 }; });
      p.image = true;
      if (cg) { // 輪（円グラフ）：色の付いた角度と、輪の太さ
        const s = st(cg), rd = im.find(t => /^radial/.test(t)), hole = rd ? st(rd)[0] : null, R = min(r.w, r.h) / 2, k = s[0].p === null ? 0 : s[0].p;
        p.ring = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: R, ri: hole && hole.p !== null ? R * hole.p : 0, a0: -TAU / 4, a1: -TAU / 4 + TAU * k, fill: s[0].c.slice(), track: s[s.length - 1].c.slice() };
        p.fill = p.ring.track.slice();
      } else if (!p.fill[3]) { const g = im.find(t => /gradient/.test(t)); if (g) p.fill = st(g)[0].c.slice(); }
    }
    return p;
  };

  /* ---- 文字 ---- */
  const rn = v => floor(v + 0.5005); // 14.5 が 14.4999 になっていても 15 にする
  const face = memo(k => { c.letterSpacing = '0px'; c.font = k.replace('@', '1000px'); const m = c.measureText('あ'); return { a: m.fontBoundingBoxAscent / 1000, d: m.fontBoundingBoxDescent / 1000 }; });
  const fonts = memo(k => { // 書体と大きさごとに1つ：字の幅の表、足もとまでの高さ（a d はそのままの長さ、A D は並べる時に使われる丸めた長さ。丸め方は端末で違うので、canvas に聞く）
    const [z, ls, w, t] = k.split('|'), s = +z, m = face(t), f = t.replace('@', s + 'px'), tab = new Map(); c.letterSpacing = '0px'; c.font = f;
    const e = c.measureText('あ'), F = { s, f, ls: +ls, w: +w, a: m.a * s, d: m.d * s, A: rn(U === 1 ? e.fontBoundingBoxAscent : m.a * s * U) / U, D: rn(U === 1 ? e.fontBoundingBoxDescent : m.d * s * U) / U,
      adv(h) { let v = tab.get(h); if (v === undefined) { c.font = f; c.letterSpacing = '0px'; tab.set(h, v = c.measureText(h).width); } return v; },
      len(v) { let t = 0; for (const h of v) t += F.adv(h) + F.ls; return t; },
      // 行の四角の高さ h から、上のふち〜文字の足もとの長さを出す（文字の高さは、CSS の px か画面の点で丸められている）
      up(h) { if (abs(F.A + F.D - h) < 0.1) return F.A; for (const g of [1, window.devicePixelRatio]) for (const r of [rn, ceil]) if (abs(r(F.a * g) + r(F.d * g) - h * g) < 0.1) return r(F.a * g) / g; return h * m.a / (m.a + m.d); } };
    return F;
  });
  const fontOf = (cs, z) => fonts(`${px(cs.fontSize) * z}|${cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing) * z}|${cs.fontWeight}|${cs.fontStyle === 'normal' ? '' : cs.fontStyle + ' '}${cs.fontWeight} @ ${cs.fontFamily}`);
  const LS = 'letterSpacing' in CanvasRenderingContext2D.prototype; // 字の間を開ける指定が canvas に無い Safari では、1字ずつ置く
  let had; // 書体が後から届いたら（丸め方が変わった時も）、測った幅と高さを捨てて測り直す
  const fresh = () => { let n = U; if (document.fonts) document.fonts.forEach(f => { if (f.status === 'loaded') n += 9; }); if (n !== had) { had = n; face.clear(); fonts.clear(); } };
  const NARROW = /[（「『【［〈《｛“‘]/;
  // 1行を描く部品を作る。x = 左はし、w = 画面での幅（分からなければ null）、y = 足もと、u = 行の上はし〜足もと
  const line = (str, F, x, y, w, col, q, extra, u = 0) => {
    const ch = Array.from(str), xs = [x], f = q.f, s = f.ax ? f.a : 1;
    let v = 0, one = !F.ls || LS;
    for (const h of ch) { v += F.adv(h) + F.ls; xs.push(x + v * s); }
    if (w === null ? /[!-~]/.test(str) : abs(v * s - w) > 0.05) { // 字の組み合わせで間がつまる（英数字）：頭からの長さを測り直す
      c.font = F.f; c.letterSpacing = F.ls + 'px';
      const n = c.measureText(str).width * s;
      if (w !== null) one = abs(n - w) < 0.02 * ch.length + 0.1;
      if (abs(n - v * s) > 0.2 || !one) { let t = ''; const k = one ? s : w / (n || 1) * s; ch.forEach((h, i) => { t += h; const e = c.measureText(t).width; xs[i + 1] = x + e * k; if (i && one) xs[i] = min(xs[i], x + (e - F.adv(h) - F.ls) * k); }); }
    }
    const h = F.a + F.d, op = {
      k: q.k, x0: xs[0] - F.s * 0.2, x1: xs[ch.length] + F.s * 0.2, y0: y - F.a * s - 2, y1: y + F.d * s + 2,
      p: { t: 'text', x: xs[0], y: y - F.a * s, w: xs[ch.length] - xs[0], h: h * s, el: q.el, str, size: F.s * s, weight: F.w, color: rgba(col).slice(), base: y, xs, ...extra },
      draw() {
        c.font = F.f; c.letterSpacing = F.ls + 'px'; c.fillStyle = col;
        const t = q.sh;
        if (t) { c.shadowColor = t.c; c.shadowBlur = t.b * K; c.shadowOffsetX = t.x * K; c.shadowOffsetY = t.y * K; }
        if (!f.nx) { c.save(); c.translate(x, f.ax ? op.p.base = foot(f, y, u) : y); c.transform(f.a, f.b, f.c, f.d, 0, 0); c.fillText(str, 0, 0); c.restore(); }
        else {
          const Y = op.p.base = foot(f, y, u);
          if (one) c.fillText(str, x, Y);
          else ch.forEach((t, i) => { if (t !== ' ') c.fillText(t, xs[i] - (NARROW.test(t) ? max(0, F.adv(t) - (xs[i + 1] - xs[i])) : 0), Y); });
        }
        if (t) { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0; }
        if (q.deco) for (const d of ['underline', 'line-through', 'overline']) if (q.deco.l.includes(d)) {
          const u = q.deco.t || max(1, F.s / 10), o = d === 'underline' ? max(1, ceil(u / 2)) + q.deco.o : d === 'overline' ? -F.a : -F.a / 3;
          c.fillStyle = q.deco.c; c.fillRect(xs[0], sn(y + o), xs[ch.length] - xs[0], round(u));
        }
      }
    };
    return op;
  };
  const far = r => r.y + r.h <= 0 || r.y >= H || r.x + r.w <= 0 || r.x >= W;
  const text = (n, q, L) => {
    const s = n.data;
    if (!/[^\s]/.test(s)) return;
    rg.selectNodeContents(n);
    const rs = [];
    for (const v of rg.getClientRects()) { const o = rs[rs.length - 1], r = rectOf(v); if (r.w && !(o && abs(o.y - r.y) < 1 && abs(o.x - r.x) < 0.1)) rs.push(r); } // 「…」で切れた行は、Chrome では2つ返る
    if (!rs.length || rs.every(far)) return;
    const cs = q.cs, f = q.f, F = q.F || (q.F = fontOf(cs, f.z)), col = !rgba(ink(cs))[3] && q.tc || ink(cs), pre = /pre|break-spaces/.test(cs.whiteSpace), E = q.ell, N = rs.length;
    if (!rgba(col)[3] || !F.s) return;
    if (q.sh === undefined) { const t = cs.textShadow; q.sh = t && t !== 'none' ? shadows(t)[0] : null; }
    const rects = i => { rg.setStart(n, i); rg.setEnd(n, i + 1); return rg.getClientRects(); }, wide = i => { const r = rects(i)[0]; return r && r.width > 0; };
    const first = (a, b, is) => { while (a < b) { const m = (a + b) >> 1; let j = m, t; while (j < b && !(t = rects(j)).length) j++; if (j === b || is(t)) b = m; else a = j + 1; } return b; }; // is が成り立つ、最初の字
    if (/^(vert|side)/.test(cs.writingMode)) { // 縦書き：1字ずつ、本物の場所に置く
      for (let i = 0; i < s.length; i++) if (/\S/.test(s[i]) && wide(i)) { const r = rectOf(rects(i)[0]); L.inl.push(line(s[i], F, r.x + (r.w - F.adv(s[i])) / 2, r.y + (r.h + F.a - F.d) / 2, null, col, q, { node: n })); }
      return;
    }
    let from = 0;
    rs.forEach((r, i) => {
      const st = from, mid = i < N - 1 ? (r.y + r.h / 2 + rs[i + 1].y + rs[i + 1].h / 2) / 2 - OY : 0, en = from = i < N - 1 ? first(st, s.length, t => t[0].top + t[0].height / 2 > mid) : s.length;
      if (far(r) || E && (E.cut && abs(E.cut - r.y) < 2 || E.n && i >= E.n)) return;
      let v = s.slice(st, en), dots = false;
      if (E && (E.n ? i === E.n - 1 && N > E.n : r.x + r.w > E.r + 0.02)) { // 入りきらず「…」で切れる行：見えている字だけにする
        const k = first(st, en, t => WK ? !t[0].width : t.length < 2);
        if (k < en && (WK || k > st)) { v = s.slice(st, k); dots = true; }
      }
      if (!pre) { v = v.replace(/[ \t\n\r\f]+/g, ' '); if (v[0] === ' ' && (i || !wide(st))) v = v.slice(1); if (v[v.length - 1] === ' ' && !dots && (i < N - 1 || !wide(en - 1))) v = v.slice(0, -1); }
      const tt = cs.textTransform; if (tt === 'uppercase') v = v.toUpperCase(); else if (tt === 'lowercase') v = v.toLowerCase();
      if (!v && !dots) return;
      const sy = f.ax ? f.d : 1, u = F.up(r.h / sy) * sy, y = r.y + u;
      if (!f.ax) { const X = -F.len(v) / 2, Y = (F.a - F.d) / 2; L.inl.push(line(v, F, r.x + r.w / 2 + f.a * X + f.c * Y, r.y + r.h / 2 + f.b * X + f.d * Y, null, col, q)); return; }
      const o = line(v, F, r.x, y, dots ? null : r.w, col, q, { node: n }, u);
      if (v) L.inl.push(o);
      if (dots) { const x = o.p.xs[o.p.xs.length - 1]; E.cut = r.y; E.x = x; L.inl.push(line('…', E.F, x, y, null, E.c, { ...q, sh: null }, { node: n, dots }, u)); }
    });
  };

  /* ---- 絵（svg） ---- */
  const path2d = memo(d => new Path2D(d));
  const unit = (v, base) => /%/.test(v) ? px(v) * base / 100 : px(v);
  const GEO = (e, cs, n, b = 0) => { const v = cs[n]; return v !== undefined && v !== '' && v !== 'auto' ? unit(v, b) : e[n] && e[n].baseVal ? e[n].baseVal.value : px(e.getAttribute(n)); };
  const shapeOf = (e, cs, t, vw, vh) => {
    if (t === 'path') { const d = e.getAttribute('d'); return d ? path2d(d) : null; }
    const p = new Path2D(), D = Math.hypot(vw, vh) / Math.SQRT2;
    if (t === 'circle') { const r = GEO(e, cs, 'r', D); if (r <= 0) return null; p.arc(GEO(e, cs, 'cx', vw), GEO(e, cs, 'cy', vh), r, 0, TAU); p.closePath(); }
    else if (t === 'ellipse') { p.ellipse(GEO(e, cs, 'cx', vw), GEO(e, cs, 'cy', vh), GEO(e, cs, 'rx', vw), GEO(e, cs, 'ry', vh), 0, 0, TAU); p.closePath(); }
    else if (t === 'rect') {
      const x = GEO(e, cs, 'x', vw), y = GEO(e, cs, 'y', vh), w = GEO(e, cs, 'width', vw), h = GEO(e, cs, 'height', vh); let rx = GEO(e, cs, 'rx', vw), ry = GEO(e, cs, 'ry', vh);
      if (!(w > 0 && h > 0)) return null;
      rx = min(rx || ry, w / 2); ry = min(ry || rx, h / 2);
      if (rx) p.roundRect(x, y, w, h, { x: rx, y: ry }); else p.rect(x, y, w, h);
    } else if (t === 'line') { const g = n => px(e.getAttribute(n)); p.moveTo(g('x1'), g('y1')); p.lineTo(g('x2'), g('y2')); }
    else if (t === 'polyline' || t === 'polygon') { const v = (e.getAttribute('points') || '').match(/-?[\d.]+(e-?\d+)?/g) || []; for (let i = 0; i + 1 < v.length; i += 2) p.lineTo(+v[i], +v[i + 1]); if (t === 'polygon') p.closePath(); }
    else return null;
    return p;
  };
  const server = (v, e) => { // 塗り：色か、svg の中のグラデーション
    const m = /url\("?#([^")]+)"?\)/.exec(v);
    if (!m) return rgba(v)[3] ? v : null;
    const g = document.getElementById(m[1]);
    if (!g) return null;
    const box = g.getAttribute('gradientUnits') !== 'userSpaceOnUse' && e.getBBox(), at = (n, d) => { const a = g.getAttribute(n) ?? d; return /%/.test(a) ? px(a) / 100 : px(a); };
    const X = v => box ? box.x + v * box.width : v, Y = v => box ? box.y + v * box.height : v;
    const r = g.tagName === 'radialGradient' ? c.createRadialGradient(X(at('fx', g.getAttribute('cx') ?? '50%')), Y(at('fy', g.getAttribute('cy') ?? '50%')), 0, X(at('cx', '50%')), Y(at('cy', '50%')), at('r', '50%') * (box ? max(box.width, box.height) : 1)) : c.createLinearGradient(X(at('x1', '0%')), Y(at('y1', '0%')), X(at('x2', '100%')), Y(at('y2', '0%')));
    for (const s of g.querySelectorAll('stop')) { const q = getComputedStyle(s), o = s.getAttribute('offset') || '0', k = rgba(q.stopColor); r.addColorStop(min(1, max(0, /%/.test(o) ? px(o) / 100 : px(o))), css([k[0], k[1], k[2], k[3] * +(q.stopOpacity || 1)])); }
    return r;
  };
  const svg = (el, cs, r, q, L) => {
    const vb = el.viewBox && el.viewBox.baseVal, f = q.f, inset = SIDE.map(s => edge(cs, s) * f.z), pa = el.preserveAspectRatio && el.preserveAspectRatio.baseVal, al = pa ? pa.align : 6;
    let w = r.w, h = r.h, x = r.x, y = r.y;
    if (!f.ax) { w = px(cs.width) * f.z; h = px(cs.height) * f.z; x = -w / 2; y = -h / 2; } // 回っている時は、真ん中を原点にする
    const ax = f.ax ? f.a : 1, ay = f.ax ? f.d : 1;
    x += inset[3] * ax; y += inset[0] * ay; w -= (inset[1] + inset[3]) * ax; h -= (inset[0] + inset[2]) * ay;
    if (!(w > 0 && h > 0)) return;
    let sx = f.z * ax, sy = f.z * ay, vx = 0, vy = 0, vw = w / sx, vh = h / sy, tx = x, ty = y;
    if (vb && vb.width && vb.height) {
      vx = vb.x; vy = vb.y; vw = vb.width; vh = vb.height; sx = w / vw; sy = h / vh;
      if (al !== 1) { const s = pa && pa.meetOrSlice === 2 ? max(sx, sy) : min(sx, sy); tx += (w - vw * s) * ((al - 2) % 3) / 2; ty += (h - vh * s) * floor((al - 2) / 3) / 2; sx = sy = s; }
    }
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, go = m => { // この中の座標 → 画面
      if (!f.ax) { c.translate(cx, cy); c.transform(f.a, f.b, f.c, f.d, 0, 0); }
      else c.translate(sf(f, r.x, 0) - r.x, sf(f, r.y, 1) - r.y); // 絵の左上は、いつも点のふちにそろう
      c.translate(tx, ty); c.scale(sx, sy); c.translate(-vx, -vy); if (m) c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    };
    const u = Math.sqrt(abs(f.a * f.d - f.b * f.c)) * (f.ax ? 1 / Math.sqrt(ax * ay) : 1), k = cs.overflowX === 'visible' || !f.ax ? q.k : { p: q.k, q: { x, y, w, h, f } };
    const each = (e, rel, L) => {
      for (const s of e.children) {
        const t = s.tagName.toLowerCase();
        if (/^(defs|title|desc|clippath|mask|symbol|marker|style|script|metadata|lineargradient|radialgradient|pattern|filter)$/.test(t)) continue;
        try {
          const z = getComputedStyle(s), o = +z.opacity;
          if (z.display === 'none' || !o) continue;
          const m = rel || s.hasAttribute('transform') || (z.transform && z.transform !== 'none') || linear(z);
          if (t === 'g' || t === 'svg' || t === 'a' || t === 'switch') { if (o < 1) { const N = { inl: [], fx: { o } }; L.inl.push(N); each(s, m, N); } else each(s, m, L); continue; }
          if (z.visibility === 'hidden') continue;
          const M = m ? el.getScreenCTM().inverse().multiply(s.getScreenCTM()) : null, j = M ? Math.sqrt(abs(M.a * M.d - M.b * M.c)) : 1, S = sqrtS * j;
          const bb = rectOf(s.getBoundingClientRect()), op = { k, a: o };
          if (t === 'text') {
            const F = fontOf(z, 1), str = s.textContent.replace(/\s+/g, ' ').trim(), an = z.textAnchor, w = F.len(str), X = (s.x.baseVal.length ? s.x.baseVal[0].value : 0) - (an === 'middle' ? w / 2 : an === 'end' ? w : 0), Y = s.y.baseVal.length ? s.y.baseVal[0].value : 0, xs = [0];
            for (const h of str) xs.push(xs[xs.length - 1] + F.adv(h));
            op.draw = () => { c.save(); go(M); c.font = F.f; c.letterSpacing = '0px'; c.fillStyle = z.fill; c.fillText(str, X, Y); c.restore(); };
            op.p = { t: 'text', ...bb, el: s, str, size: F.s * S, weight: F.w, color: rgba(z.fill).slice(), base: bb.y + bb.h * F.a / (F.a + F.d), xs: xs.map(v => bb.x + v * S) };
            op.x0 = bb.x - 2; op.x1 = bb.x + bb.w + 2; op.y0 = bb.y - 2; op.y1 = bb.y + bb.h + 2; L.inl.push(op); continue;
          }
          const p = shapeOf(s, z, t, vw, vh); if (!p) continue;
          const fl = t === 'line' ? null : server(z.fill, s), sk = server(z.stroke, s), sw = unit(z.strokeWidth, vw), fo = +z.fillOpacity, so = +z.strokeOpacity;
          if (!fl && !(sk && sw)) continue;
          const pl = +s.getAttribute('pathLength') || 0, tot = z.strokeDasharray !== 'none' || pl ? s.getTotalLength() : 0, pk = pl ? tot / pl : 1;
          const ds = z.strokeDasharray === 'none' ? [] : z.strokeDasharray.split(/[\s,]+/).map(v => px(v) * pk), od = px(z.strokeDashoffset) * pk, fr = z.fillRule, ns = z.vectorEffect === 'non-scaling-stroke';
          op.draw = () => {
            const a = c.globalAlpha; c.save(); go(M);
            if (fl && fo) { c.globalAlpha = a * fo; c.fillStyle = fl; c.fill(p, fr); }
            if (sk && sw && so) { c.globalAlpha = a * so; c.strokeStyle = sk; c.lineWidth = ns ? sw * f.z / S : sw; c.lineCap = z.strokeLinecap; c.lineJoin = z.strokeLinejoin; c.miterLimit = px(z.strokeMiterlimit) || 4; if (ds.length) { c.setLineDash(ds); c.lineDashOffset = od; } c.stroke(p); }
            c.restore();
          };
          const g = sk && sw ? sw * S / 2 : 0, al = (v, a) => { const w = rgba(v).slice(); w[3] *= a; return w; };
          op.x0 = bb.x - g - 1; op.x1 = bb.x + bb.w + g + 1; op.y0 = bb.y - g - 1; op.y1 = bb.y + bb.h + g + 1;
          op.p = { t: 'shape', kind: t, x: bb.x - g, y: bb.y - g, w: bb.w + g * 2, h: bb.h + g * 2, el: s, fill: fl ? (typeof fl === 'string' ? al(z.fill, fo) : [128, 128, 128, 1]) : [0, 0, 0, 0], stroke: sk && sw ? (typeof sk === 'string' ? al(z.stroke, so) : [128, 128, 128, 1]) : [0, 0, 0, 0], width: g * 2 };
          if (t === 'circle') {
            const R = GEO(s, z, 'r', vw), C = TAU * R, turn = Math.atan2((M ? M.b : 0) * f.a + (M ? M.d : 1) * 0, M ? M.a : 1) + Math.atan2(f.b, f.a);
            Object.assign(op.p, { cx: bb.x + bb.w / 2, cy: bb.y + bb.h / 2, r: R * S, a0: turn, a1: turn + TAU });
            if (ds.length) { const P = ds[0] + (ds[1] ?? ds[0]); let b = ((-od % P) + P) % P, e = b + ds[0]; if (e > P && b >= C) { b -= P; e -= P; } if (b + ds[0] > P && e - P > 0 && b >= C) { b = 0; e -= P; } op.p.a0 = turn + max(0, b) / R; op.p.a1 = turn + max(max(0, b), min(C, e)) / R; }
          }
          L.inl.push(op);
        } catch (x) {}
      }
    }, sqrtS = Math.sqrt(sx * sy) * u;
    each(el, false, L);
  };

  /* ---- 入力らんなど、中身を外から読めない部品 ---- */
  const field = (el, cs, r, q, L) => {
    const t = el.tagName, ty = el.type, f = q.f, ed = SIDE.map((s, i) => (c4(px(cs['padding' + s]) * f.z) + bwid(px(cs[`border${s}Width`]) * f.z)) * (i % 2 ? f.a : f.d));
    const X = r.x + ed[3], w = r.w - ed[1] - ed[3], Y = r.y + ed[0], h = r.h - ed[0] - ed[2], box = (x0, y0, x1, y1, draw) => L.inl.push({ k: q.k, x0, y0, x1, y1, draw });
    const ac = /\(/.test(cs.accentColor) ? cs.accentColor : '#0075ff';
    if (/checkbox|radio/.test(ty)) {
      if (cs.appearance === 'none') return;
      const on = el.checked, s = min(r.w, r.h), R = ty === 'radio' ? s / 2 : s * 0.2; r = { x: r.x + (r.w - s) / 2, y: r.y + (r.h - s) / 2, w: s, h: s };
      box(r.x, r.y, r.x + r.w, r.y + r.h, () => {
        c.fillStyle = on ? ac : '#fff'; c.beginPath(); c.roundRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, R); c.fill();
        c.strokeStyle = on ? ac : '#767676'; c.lineWidth = 1; c.stroke();
        if (on && ty === 'radio') { c.fillStyle = '#fff'; c.beginPath(); c.arc(r.x + R, r.y + R, R * 0.4, 0, TAU); c.fill(); }
        else if (on) { c.strokeStyle = '#fff'; c.lineWidth = r.w * 0.13; c.beginPath(); c.moveTo(r.x + r.w * 0.24, r.y + r.h * 0.52); c.lineTo(r.x + r.w * 0.43, r.y + r.h * 0.72); c.lineTo(r.x + r.w * 0.78, r.y + r.h * 0.3); c.stroke(); }
      });
      return;
    }
    if (ty === 'range') {
      if (cs.appearance === 'none') return;
      const k = (el.value - (el.min || 0)) / ((el.max || 100) - (el.min || 0) || 1), y = r.y + r.h / 2, x = r.x + 8 + (r.w - 16) * k;
      box(r.x, y - 9, r.x + r.w, y + 9, () => { for (const [a, b, o] of [[r.x, r.w, '#cfcfcf'], [r.x, x - r.x, ac]]) { c.fillStyle = o; c.beginPath(); c.roundRect(a, y - 2, max(0, b), 4, 2); c.fill(); } c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); });
      return;
    }
    if (/^(file|image|color|hidden|submit|button|reset)$/.test(ty) && t === 'INPUT' && !/submit|button|reset/.test(ty)) return;
    const sel = t === 'SELECT', str = sel ? (el.selectedOptions[0] ? el.selectedOptions[0].textContent.trim() : '') : el.value || '', ph = !str && el.placeholder;
    let ps = cs;
    if (ph) { const v = getComputedStyle(el, '::placeholder'); if (v && v.color) ps = v; }
    const s = ph || (ty === 'password' ? '•'.repeat(str.length) : str);
    if (!s) return;
    const F = fontOf(ps.fontSize ? ps : cs, f.z), A1 = F.A, D1 = F.D, lh = cs.lineHeight === 'normal' ? A1 + D1 : px(cs.lineHeight) * f.z, o = ph && ps !== cs ? +ps.opacity || 1 : 1;
    const lines = t === 'TEXTAREA' ? [] : [s.replace(/\s+/g, ' ')];
    if (!lines.length) for (const p of s.split('\n')) { let u = '', n = 0; for (const g of p) { const a = F.adv(g) + F.ls; if (n + a > w + 0.1) { lines.push(u); u = ''; n = 0; } u += g; n += a; } lines.push(u); }
    const top = t === 'TEXTAREA' ? Y : Y + (h - lh) / 2, al = cs.textAlign, k = { p: q.k, q: { x: X, y: r.y, w, h: r.h, f: f.ax && f } }, half = (lh - A1 - D1) / 2;
    const N = o < 1 ? { inl: [], fx: { o } } : L; if (N !== L) L.inl.push(N);
    lines.forEach((v, i) => {
      const n = F.len(v), x = X + (sel && !ed[3] ? 4 : 0) + (al === 'center' ? max(0, (w - n) / 2) : /right|end/.test(al) ? max(0, w - n) : 0) - (el.scrollLeft || 0);
      N.inl.push(line(v, F, x, top + i * lh + (WK ? half : floor(half * U) / U) + A1, null, ink(ps), { ...q, k }, ph ? { placeholder: true } : null));
    });
  };

  /* ---- 画像と、ほかの canvas ---- */
  const media = (el, cs, r, q, L) => {
    const nw = el.naturalWidth || el.videoWidth || el.width, nh = el.naturalHeight || el.videoHeight || el.height;
    if (!nw || !nh || (el.tagName === 'IMG' && (!el.complete || (!/^(data|blob):/.test(el.currentSrc) && new URL(el.currentSrc || '/', location).origin !== location.origin)))) return;
    L.inl.push({ k: q.k, x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h, p: { t: 'box', x: r.x, y: r.y, w: r.w, h: r.h, el, fill: [128, 128, 128, 1], bw: [0, 0, 0, 0], border: [0, 0, 0, 0], radius: 0, image: true }, draw: () => place(q.f, r, cs, b => {
      const by = SIDE.map((s, i) => -c4(edge(cs, s) * (i % 2 ? b.sx : b.sy))), o = snap({ ...grow({ ...b, r: null }, ...by), f: b.f }), q = inset(cs, b, by), of = cs.objectFit, k = of === 'cover' ? max(o.w / nw, o.h / nh) : of === 'contain' || of === 'scale-down' ? min(o.w / nw, o.h / nh) : 0;
      c.save(); if (q.r) c.clip(add(new Path2D(), q)); if (k) c.clip(add(new Path2D(), o));
      if (k) c.drawImage(el, o.x + (o.w - nw * k) / 2, o.y + (o.h - nh * k) / 2, nw * k, nh * k); else c.drawImage(el, o.x, o.y, o.w, o.h);
      c.restore();
    }) });
  };

  /* ---- 部品を、重なりの順に集める ----
     集める先 L：neg=下に置く層 blk=地と枠 inl=文字や絵 pos=重ねる物 hi=上に置く層 */
  const list = () => ({ neg: [], blk: [], inl: [], pos: [], hi: [] });
  const boxOp = (cs, i, r, f, k, el, pe) => {
    let e = 1; for (const s of i.sh) if (!s.i) e = max(e, (s.b * 1.2 + s.s + max(abs(s.x), abs(s.y))) * f.z + 2);
    if (i.ol) e = max(e, i.ol + px(cs.outlineOffset) + 1);
    return { k, x0: r.x - e, y0: r.y - e, x1: r.x + r.w + e, y1: r.y + r.h + e, p: boxPrim(cs, i, r, f, el, pe), draw: () => place(f, r, cs, b => paintBox(cs, i, b)) };
  };
  // 部品の中で使う決まり：拡大、切り取り、重ねる時の親
  const inner = (el, cs, r, p, k) => {
    r = { ...r };
    const lin = linear(cs), z = px(cs.zoom) || 1, pos = cs.position, wc = cs.willChange, ct = cs.contain, cv = cs.contentVisibility, dis = cs.display;
    const q = { f: lin || z !== 1 ? frame(p.f, lin, z) : p.f, k, ka: p.ka, kf: p.kf, cb: p.cb, el, cs, r, item: /flex|grid/.test(dis), show: cs.visibility === 'visible', deco: p.deco, ell: p.ell, inline: dis === 'inline', tc: clipText(cs) ? (/(rgba?|color)\([^)]*\)/.exec(cs.backgroundImage) || [cs.backgroundColor])[0] : p.tc };
    const hold = !!lin || cs.transform !== 'none' || cs.filter !== 'none' || (cs.translate || 'none') !== 'none' || /transform|filter|persp|translate|scale|rotate/.test(wc) || /paint|layout|strict|content/.test(ct) || cv === 'auto' || (cs.perspective || 'none') !== 'none';
    // 別の層になる部品（動きが付いている、変形の指定がある、上にはり付く、など）は、その左上をまず点にそろえ、中はそこから数え直す。Safari の、はり付く物と動きの途中の物は、点の左上に切り下げる
    const live = AN.get(el), f = q.f, own = f.ax && lin && !(abs(lin[0] - 1) < 1e-4 && abs(lin[3] - 1) < 1e-4);
    if (f.ax && (own || live & 1 || WK && (pos === 'sticky' || cs.transform !== 'none') || !WK && (cv === 'auto' || /content|strict/.test(ct)))) {
      const u = p.f.z * z, o = cs.transformOrigin.split(' '), m = cs.transform === 'none' ? [] : nums(cs.transform), tl = cs.translate && cs.translate !== 'none' ? cs.translate.split(' ') : [], ref = [];
      for (const i of [0, 1]) {
        const n = i ? 'y' : 'x', a0 = i ? p.f.d : p.f.a, k = lin ? lin[i * 3] : 1, t = (m.length > 6 ? m[12 + i] : m[4 + i] || 0) * u + (tl[i] ? len(tl[i], (i ? r.h / f.d : r.w / f.a), u) : 0);
        const l = r[n] - a0 * (px(o[i]) * u * (1 - k) + t), w = p.f.r, v = w ? near(inside(p.f, l, i)) : l, b = WK && (pos === 'sticky' || live === 3) ? floor(v * G + 0.01) / G : sn(v), S = w ? w[i + 2] + a0 * b : b, D = WK ? a0 * (v - cut64(b)) : 0; // l = 動かす前の位置、v = それを外がわの層の中で数えた物
        const d = S - l + k * D; ref[i + 2] = r[n] + S - l; ref[i + 4] = D / a0; ref[i] = r[n] += d; if (i) OY += d; else OX += d;
      }
      if (own || WK) q.f = { ...f, r: ref };
    } else if (f !== p.f && p.f.r) q.f = { ...f, r: p.f.r };
    const back = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
    q.sc = hold || pos === 'fixed' || pos === 'sticky' || cs.isolation === 'isolate' || /opacity/.test(wc) || back !== 'none' || cs.mixBlendMode !== 'normal';
    if (!q.inline) {
      const ox = cs.overflowX, oy = cs.overflowY, cx = ox !== 'visible' || cv === 'auto' || /paint|strict|content/.test(ct), cy = oy !== 'visible' || cx;
      const bw = () => q.bw || (q.bw = SIDE.map((s, i) => bwid(px(cs[`border${s}Width`]) * q.f.z) * (i % 2 ? q.f.a : q.f.d)));
      if ((cx || cy) && q.f.ax) q.k = { p: k, q: { x: r.x + bw()[3], y: r.y + bw()[0], w: r.w - bw()[1] - bw()[3], h: r.h - bw()[0] - bw()[2], f: q.f }, cs, r, sx: q.f.a * q.f.z, sy: q.f.d * q.f.z, bw: bw() };
      const lc = cs.webkitLineClamp, n = lc && lc !== 'none' ? +lc : 0;
      if ((cx && cs.textOverflow === 'ellipsis') || (n && cy)) { const F = fontOf(cs, q.f.z); q.ell = { n, F, c: ink(cs), r: r.x + r.w - bw()[1] - px(cs.paddingRight) * q.f.z * q.f.a }; } else q.ell = null;
      if (pos !== 'static' || hold) { q.ka = q.k; q.cb = { x: r.x + bw()[3], y: r.y + bw()[0], w: r.w - bw()[1] - bw()[3], h: r.h - bw()[0] - bw()[2], f: q.f }; }
      if (hold) q.kf = q.k;
      q.pad = bw;
    }
    const tl = cs.textDecorationLine;
    if (tl && tl !== 'none') q.deco = { l: tl, c: cs.textDecorationColor, t: px(cs.textDecorationThickness) * q.f.z, o: px(cs.textUnderlineOffset) * q.f.z }; else if (pos === 'absolute' || /inline-/.test(dis)) q.deco = null;
    return q;
  };
  const walk = (el, p, L, root) => { const x = OX, y = OY; try { step(el, p, L, root); } finally { OX = x; OY = y; } };
  const REPL = /^(svg|img|canvas|input|select|textarea|video)$/i;
  const step = (el, p, L, root) => {
    if (skip && skip(el)) return;
    const cs = getComputedStyle(el), dis = cs.display;
    if (dis === 'none') return;
    if (dis === 'contents') { kids(el, { ...p, cs, el, F: null, sh: undefined }, L); return; }
    const o = +cs.opacity; if (!o && !root) return;
    let r = rectOf(el.getBoundingClientRect()); const pos = cs.position, M = 48;
    if (!root && r.w && r.h && (r.y + r.h < -M || r.y > H + M || r.x + r.w < -M || r.x > W + M)) return;
    if (cs.clipPath !== 'none' && /^inset\((5\d|[6-9]\d|100)%\)/.test(cs.clipPath)) return; // 読み上げ用に隠してある
    if (cs.clip !== 'auto' && /rect\(0px,? 0px,? 0px,? 0px\)/.test(cs.clip)) return;
    const q = inner(el, cs, r, p, pos === 'fixed' ? p.kf : pos === 'absolute' ? p.ka : p.k), zi = cs.zIndex; r = q.r; const posd = pos !== 'static', z = zi === 'auto' ? 0 : +zi;
    const sc = root || q.sc || o < 1 || (zi !== 'auto' && (posd || p.item)), atom = !sc && (posd || p.item || /^inline-/.test(dis) || (dis === 'inline' && REPL.test(el.tagName)));
    let T = L;
    if (sc || atom) {
      T = sc ? list() : { neg: L.neg, blk: [], inl: [], pos: L.pos, hi: L.hi };
      if (o < 1 || cs.mixBlendMode !== 'normal') T.fx = { o, b: cs.mixBlendMode };
      T.z = z;
      (root ? L.pos : sc && z < 0 ? L.neg : sc && z > 0 ? L.hi : posd || sc ? L.pos : L.inl).push(T);
      T.own = !sc;
    }
    const tag = el.tagName;
    if (q.show) {
      const i = boxInfo(cs);
      if (i.any && !(tag === 'INPUT' && /checkbox|radio|range/.test(el.type) && cs.appearance !== 'none')) { // 端末まかせの見た目の部品は、地の色や枠を使わない
        if (dis === 'inline' && !REPL.test(tag)) { for (const v of el.getClientRects()) T.inl.push(boxOp(cs, i, rectOf(v), q.f, q.k, el)); }
        else { const b = boxOp(cs, i, r, q.f, p === q ? q.k : pos === 'fixed' ? p.kf : pos === 'absolute' ? p.ka : p.k, el); if (T === L) T.blk.push(b); else T.box = b; }
      }
    }
    if (tag === 'svg') { if (q.show) svg(el, cs, r, q, T); return; }
    if (/^(IMG|CANVAS|VIDEO)$/.test(tag)) { if (q.show) media(el, cs, r, q, T); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) { if (q.show) field(el, cs, r, q, T); return; }
    if (/^(IFRAME|OBJECT|EMBED|AUDIO|SCRIPT|STYLE)$/.test(tag) || cs.contentVisibility === 'hidden') return;
    kids(el, q, T);
  };
  const kids = (el, q, L) => {
    pseudo(el, q, L, '::before');
    const shut = el.tagName === 'DETAILS' && !el.open;
    for (let n = el.firstChild; n; n = n.nextSibling) {
      try {
        if (n.nodeType === 1) { if (!shut || n.tagName === 'SUMMARY') walk(n, q, L); if (shut && n.tagName === 'SUMMARY') break; }
        else if (n.nodeType === 3 && q.show && !shut) text(n, q, L);
      } catch (e) { if (api.debug) console.warn(n, e); }
    }
    pseudo(el, q, L, '::after');
  };

  /* ---- ::before と ::after。位置は直接読めないので、計算ずみの値と、となりの部品の位置から出す ---- */
  const pseudo = (el, q, L, pe) => {
    const cs = getComputedStyle(el, pe), ct = cs.content;
    if (ct === 'none' || ct === 'normal' || !ct || cs.display === 'none' || cs.visibility !== 'visible') return;
    const o = +cs.opacity; if (!o) return;
    const lin = linear(cs), z = px(cs.zoom) || 1, u = q.f.z * z, sx = u * q.f.a, sy = u * q.f.d, n = cs.boxSizing !== 'border-box', v = s => px(cs[s]);
    const m = SIDE.map((s, i) => v('margin' + s) * (i % 2 ? sx : sy)), e = SIDE.map((s, i) => edge(cs, s) * (i % 2 ? sx : sy));
    let w = c4(v('width') * sx) + (n ? e[1] + e[3] : 0), h = c4(v('height') * sy) + (n ? e[0] + e[2] : 0), x, y;
    const str = (/^"((?:[^"\\]|\\.)*)"/.exec(ct) || [, ''])[1].replace(/\\(.)/g, '$1'), F = str ? fontOf(cs, u) : null, lh = F && (cs.lineHeight === 'normal' ? F.A + F.D : px(cs.lineHeight) * u), hf = F && (lh - F.A - F.D) / 2, fall = F && e[0] + (WK ? hf : floor(hf * U) / U) + F.A, r = q.r, bw = q.pad ? q.pad() : [0, 0, 0, 0];
    const tw = str ? F.len(str) * q.f.a : 0, abso = /absolute|fixed/.test(cs.position);
    let base = null;
    if (abso) {
      const b = cs.position === 'fixed' ? { x: 0, y: 0, w: W, h: H } : q.cb;
      x = b.x + (cs.left === 'auto' ? b.w - v('right') * sx - w - m[1] : v('left') * sx + m[3]); y = b.y + (cs.top === 'auto' ? b.h - v('bottom') * sy - h - m[2] : v('top') * sy + m[0]);
    } else {
      const pc = q.cs, X0 = r.x + bw[3] + px(pc.paddingLeft) * q.f.z * q.f.a, X1 = r.x + r.w - bw[1] - px(pc.paddingRight) * q.f.z * q.f.a, Y0 = r.y + bw[0] + px(pc.paddingTop) * q.f.z * q.f.d, Y1 = r.y + r.h - bw[2] - px(pc.paddingBottom) * q.f.z * q.f.d, first = pe === '::before';
      if (cs.display === 'inline') { w = tw + e[1] + e[3]; h = F ? F.A + F.D : 0; }
      // 中身（となりの部品）の範囲
      let l = 1e9, t = 1e9, R = -1e9, B = -1e9, tb = null, seen = 0, N = 0;
      const mark = (b, a, d) => { if (b.w || b.h) { l = min(l, b.x - a); R = max(R, b.x + b.w + d); t = min(t, b.y); B = max(B, b.y + b.h); seen++; } };
      for (const k of el.childNodes) {
        if (k.nodeType === 1) { const s = getComputedStyle(k); if (s.display !== 'none' && !/absolute|fixed/.test(s.position)) { N++; mark(rectOf(k.getBoundingClientRect()), px(s.marginLeft) * q.f.z, px(s.marginRight) * q.f.z); } }
        else if (k.nodeType === 3 && k.data.trim()) { N++; rg.selectNodeContents(k); const a = [...rg.getClientRects()].filter(b => b.width).map(rectOf); if (a.length) { const b = a[first ? 0 : a.length - 1], PF = fontOf(pc, q.f.z); mark(b, 0, 0); if (tb === null || !first) tb = b.y + PF.up(b.h); if (!first) { R = b.x + b.w; } } }
      }
      const gap = px(q.item ? pc.columnGap : 0) * q.f.z, rgap = px(q.item ? pc.rowGap : 0) * q.f.z, jc = pc.justifyContent, ai = cs.alignSelf === 'auto' ? pc.alignItems : cs.alignSelf, col = /column/.test(pc.flexDirection) && /flex/.test(pc.display);
      const mid = (a, b, s, p1, p2, how) => /center/.test(how) ? a + c4((b - a - s - p1 - p2) / 2) + p1 : /end|right/.test(how) ? b - s - p2 : a + p1; // 両はしの間に置く
      if (/grid/.test(pc.display)) { // 置かれるます目を、列と行の幅から出す
        const V = s => (s.match(/[\d.]+px/g) || []).map(px), C = V(pc.gridTemplateColumns), D = V(pc.gridTemplateRows), b4 = first ? null : getComputedStyle(el, '::before'), n = first ? 0 : N + (b4.content !== 'none' && b4.content !== 'normal' && b4.display !== 'none' && !/absolute|fixed/.test(b4.position)), by = /column/.test(pc.gridAutoFlow), g0 = parseInt(cs.gridColumnStart), g1 = parseInt(cs.gridRowStart);
        const cell = (T, i, g, a, b, how, k, s, p1, p2, own) => { // i 番目のますの中の位置
          if (!T.length) return mid(a, b, s, p1, p2, own);
          const free = b - a - T.reduce((u, v) => u + v * k, 0) - g * (T.length - 1), e = /between/.test(how) && T.length > 1 ? free / (T.length - 1) : 0; a += /center/.test(how) ? free / 2 : /end|right/.test(how) ? free : 0;
          for (let j = 0; j < i; j++) a += (T[j] ?? 0) * k + g + e;
          return mid(a, a + (T[i] ?? s) * k, s, p1, p2, own);
        };
        x = cell(C, g0 > 0 ? g0 - 1 : by ? floor(n / (D.length || 1)) : n % (C.length || 1), gap * q.f.a, X0, X1, jc, q.f.z * q.f.a, w, m[3], m[1], cs.justifySelf === 'auto' ? pc.justifyItems : cs.justifySelf);
        y = cell(D, g1 > 0 ? g1 - 1 : by ? n % (D.length || 1) : floor(n / (C.length || 1)), rgap * q.f.d, Y0, Y1, pc.alignContent, q.f.z * q.f.d, h, m[0], m[2], ai);
      } else if (q.item) {
        const main = (a, b, s, p1, p2, lo, hi, g) => !seen ? mid(a, b, s, p1, p2, jc) : first ? (/between/.test(jc) ? a + p1 : lo - g - p2 - s) : (/between/.test(jc) ? b - p2 - s : hi + g + p1);
        if (col) { y = main(Y0, Y1, h, m[0], m[2], t, B, rgap); x = mid(X0, X1, w, m[3], m[1], ai); } else { x = main(X0, X1, w, m[3], m[1], l, R, gap); y = /baseline/.test(ai) && tb !== null && F ? tb - fall : mid(Y0, Y1, h, m[0], m[2], ai); }
      } else if (/^inline/.test(cs.display)) {
        x = seen ? (first ? l - m[1] - w : R + m[3]) : mid(X0, X1, w, m[3], m[1], pc.textAlign);
        if (tb !== null) base = tb; else { const PF = fontOf(pc, q.f.z), lh = pc.lineHeight === 'normal' ? PF.A + PF.D : px(pc.lineHeight) * q.f.z; base = Y0 + (lh - PF.A - PF.D) / 2 + PF.A; }
        const va = cs.verticalAlign; if (/px$/.test(va)) base -= px(va) * u;
        y = cs.display === 'inline' && F ? base - F.A : /middle/.test(va) ? base - q.F?.s * 0.25 - h / 2 : base - h - m[2];
      } else { x = X0 + m[3]; y = first ? Y0 + m[0] : Y1 - m[2] - h; }
    }
    const f = lin || z !== 1 ? frame(q.f, lin, z) : q.f, k = cs.position === 'fixed' ? q.kf : abso ? q.ka : q.k, i = boxInfo(cs), T = { neg: L.neg, blk: [], inl: [], pos: L.pos, hi: L.hi, own: true };
    let b = { x, y, w, h };
    if (lin) { // 回した後の外わく（回す中心は transform-origin）。もとの左上を点にそろえ、四角のふちもその中でそろえてから回す
      const at = (l, s) => { const S = sn(l), D = WK ? l - cut64(S) : 0, p = sn(D); return [S, S + p, sn(D + s) - p, WK && s ? sn(s) / s : 1]; }, [Sx, x1, w1, kx] = at(x, w), [Sy, y1, h1, ky] = at(y, h); x = x1; y = y1; w = w1; h = h1;
      const g = cs.transformOrigin.split(' '), ox = Sx + px(g[0]) * sx * kx, oy = Sy + px(g[1]) * sy * ky, t = cs.transform !== 'none' ? nums(cs.transform) : null, dx = x + w / 2 - ox, dy = y + h / 2 - oy, X = ox + lin[0] * dx + lin[2] * dy + (t ? (t.length > 6 ? t[12] : t[4]) * sx : 0), Y = oy + lin[1] * dx + lin[3] * dy + (t ? (t.length > 6 ? t[13] : t[5]) * sy : 0), bw2 = abs(lin[0]) * w + abs(lin[2]) * h, bh = abs(lin[1]) * w + abs(lin[3]) * h;
      b = { x: X - bw2 / 2, y: Y - bh / 2, w: bw2, h: bh, lw: w, lh: h };
    }
    if (o < 1) T.fx = { o };
    if (i.any) T.box = boxOp(cs, i, b, f, k, el, pe);
    if (str) {
      const al = cs.textAlign, cw = w - e[1] - e[3];
      T.inl.push(line(str, F, b.x + e[3] + (/center/.test(al) ? (cw - tw) / 2 : /right|end/.test(al) ? cw - tw : 0), base !== null && cs.display === 'inline' ? base : b.y + fall, null, ink(cs), { f, k, el, cs, deco: null, sh: null }, { pseudo: pe }));
    }
    if (!T.box && !T.inl.length) return;
    const zi = cs.zIndex === 'auto' ? 0 : +cs.zIndex, up = abso || cs.position === 'relative' || q.item;
    T.z = zi;
    (up && zi < 0 ? L.neg : up && zi > 0 ? L.hi : abso || cs.position === 'relative' ? L.pos : L.inl).push(T);
  };

  /* 動きが付いている（または終わった姿で止まっている）部品。位置や大きさの動き = 1、その動きの途中 = 3、ほか = 2 */
  const moving = () => {
    const m = new Map();
    for (const a of document.getAnimations()) try {
      const e = a.effect, t = e.target; if (!t || e.pseudoElement || a.playState === 'idle' || (!WK && a.playState === 'finished' && a.timeline === document.timeline)) continue;
      const g = e.getComputedTiming().progress, v = !e.getKeyframes().some(k => k.transform || k.scale || k.rotate || k.translate) ? 2 : g > 0 && g < 1 ? 3 : 1, o = m.get(t);
      if (!o || o === 2 || v === 3) m.set(t, v);
    } catch (x) {}
    return m;
  };

  /* ---- 集めた物を、順に描く ---- */
  const flat = (n, o) => {
    if (n.draw) { o.push(n); return o; }
    const t = n.fx ? [] : o, go = a => { if (a) for (const k of a) flat(k, t); };
    if (n.box) flat(n.box, t);
    if (!n.own && n.neg) go(n.neg.sort((a, b) => a.z - b.z));
    go(n.blk); go(n.inl);
    if (!n.own) { go(n.pos); if (n.hi) go(n.hi.sort((a, b) => a.z - b.z)); }
    if (n.fx && t.length) o.push({ fx: n.fx, ops: t, x0: min(...t.map(v => v.x0)), y0: min(...t.map(v => v.y0)), x1: max(...t.map(v => v.x1)), y1: max(...t.map(v => v.y1)) });
    return o;
  };
  // 切り取りの四角と、角の丸い分をまとめる
  const clipOf = k => {
    if (!k) return { x0: 0, y0: 0, x1: W, y1: H, rr: [] };
    if (k.done) return k.done;
    const u = clipOf(k.p), q = snap(k.q), o = { x0: max(u.x0, q.x), y0: max(u.y0, q.y), x1: min(u.x1, q.x + q.w), y1: min(u.y1, q.y + q.h), rr: u.rr };
    if (k.cs) { const b = inset(k.cs, { ...k.r, f: k.q.f, sx: k.sx, sy: k.sy }, k.bw.map(v => -v)); if (b.r) o.rr = u.rr.concat(b); }
    return (k.done = o);
  };
  const clear = (o, k) => o.x0 >= k.x0 && o.y0 >= k.y0 && o.x1 <= k.x1 && o.y1 <= k.y1 && k.rr.every(q => [[q.x, q.y, 1, 1], [q.x + q.w, q.y, -1, 1], [q.x + q.w, q.y + q.h, -1, -1], [q.x, q.y + q.h, 1, -1]].every(([x, y, a, b], i) => { const X = x + a * q.r[i][0], Y = y + b * q.r[i][1]; return o.x1 <= min(x, X) || o.x0 >= max(x, X) || o.y1 <= min(y, Y) || o.y0 >= max(y, Y); }));
  const run = ops => {
    let cur = null;
    const set = k => { if (k === cur) return; if (cur) c.restore(); cur = k; if (k) { c.save(); c.beginPath(); c.rect(k.x0, k.y0, max(0, k.x1 - k.x0), max(0, k.y1 - k.y0)); c.clip(); for (const q of k.rr) c.clip(add(new Path2D(), q)); } };
    for (const o of ops) {
      if (o.fx) {
        set(null);
        const a = A, x = o.fx, n = o.ops, apart = (u, v) => u.x1 <= v.x0 || v.x1 <= u.x0 || u.y1 <= v.y0 || v.y1 <= u.y0;
        if ((!x.b || x.b === 'normal') && n.length < 12 && n.every((u, i) => !u.fx && n.every((v, j) => j <= i || apart(u, v)))) { A = a * x.o; run(n); A = a; continue; } // 重ならないなら、1つずつ透かせば同じ
        const X = max(0, floor(o.x0 * K)), Y = max(0, floor(o.y0 * K)), w = min(W * K, ceil(o.x1 * K)) - X, h = min(H * K, ceil(o.y1 * K)) - Y;
        if (w < 1 || h < 1) continue;
        const m = c, ox = PX, oy = PY, cv = document.createElement('canvas'); cv.width = w; cv.height = h; // 重なるなら、別の紙に描いてから透かして重ねる
        c = cv.getContext('2d'); PX = X; PY = Y; c.setTransform(K, 0, 0, K, -X, -Y);
        const from = out.length; A = 1; run(n); A = a; c = m; PX = ox; PY = oy;
        for (let i = from; i < out.length; i++) for (const k of ['fill', 'border', 'color', 'stroke']) if (out[i][k]) out[i][k][3] *= a * x.o;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a * x.o; if (x.b && x.b !== 'normal') c.globalCompositeOperation = x.b; c.drawImage(cv, X - PX, Y - PY); c.restore();
        cv.width = cv.height = 0;
        continue;
      }
      const k = clipOf(o.k);
      if (o.x1 <= k.x0 || o.x0 >= k.x1 || o.y1 <= k.y0 || o.y0 >= k.y1) continue;
      set(clear(o, k) ? null : k);
      const a = A * (o.a ?? 1);
      try { c.globalAlpha = a; o.draw(); } catch (e) { if (api.debug) console.warn(o.p && o.p.el, e); }
      const p = o.p;
      if (!p) continue;
      const x = max(p.x, k.x0), y = max(p.y, k.y0), X = min(p.x + p.w, k.x1), Y = min(p.y + p.h, k.y1);
      if (X <= x || Y <= y) continue;
      p.x = x; p.y = y; p.w = X - x; p.h = Y - y;
      if (a !== 1) for (const n of ['fill', 'border', 'color', 'stroke']) if (p[n]) p[n][3] *= a;
      out.push(p);
    }
    set(null);
    c.globalAlpha = A;
  };

  /* ---- ほかの画面へ行って、戻る ----
     アプリの変数（tab・scr・TD）と render を使う。動きは「オフ」のふりをさせて、終わった姿にする */
  const IDS = ['dash', 'rev', 'time', 'ana', 'sch'], byId = i => document.getElementById(i), seen = new Set();
  const calm = old => { // 新しく始まった動きを終わらせる（終わりの無い動きは、そのまま）。親の色が変わると子の色が動き出すので、無くなるまでくり返す
    for (let i = 0, n = 1; n && i < 8; i++) { n = 0; for (const a of document.getAnimations()) if (!old.has(a) && a.timeline === document.timeline && a.playState !== 'finished') try { a.finish(); n++; } catch (e) {} }
  };
  const classes = roots => { // 今の class を覚えて、あとで元に戻す
    const m = roots.flatMap(r => r ? [r, ...r.querySelectorAll('*')] : []).map(e => [e, e.getAttribute('class')]);
    return () => m.forEach(([e, s]) => { if (e.getAttribute('class') !== s) s === null ? e.removeAttribute('class') : e.setAttribute('class', s); });
  };
  let lay, rows; // content-visibility: auto の行は、見えると決まるまで中身が並ばない。そういう行がある画面を描く間だけ、ふつうに並べる
  const layout = pane => {
    if (lay === undefined) {
      const s = [], dig = L => { for (const r of L) { if (r.style && r.style.contentVisibility === 'auto') s.push(r.selectorText); if (r.cssRules && !r.selectorText) dig(r.cssRules); } };
      for (const d of document.styleSheets) try { dig(d.cssRules); } catch (e) {}
      lay = null; rows = `${s}`; if (rows) try { lay = new CSSStyleSheet(); lay.replaceSync(`${rows}{content-visibility:visible!important;contain:content!important}`); } catch (e) {}
    }
    const was = lay && document.adoptedStyleSheets && pane.querySelector(rows) && [...document.adoptedStyleSheets]; if (was) document.adoptedStyleSheets = [...was, lay];
    return was && (() => { document.adoptedStyleSheets = was; });
  };
  // スクロールに合わせて動く物（animation-timeline: view()）は、次のコマまで進み具合が決まらない。今の位置での姿を、同じ動きの写しを止めて作る
  const linked = old => {
    const box = scr.getBoundingClientRect(), V = box.height, y = scr.scrollTop, made = [];
    for (const a of document.getAnimations()) try {
      const e = a.effect, t = e.target, pe = e.pseudoElement || undefined; if (old.has(a) || !a.timeline || a.timeline === document.timeline || !a.animationName) continue;
      const cs = getComputedStyle(t, pe), i = cs.animationName.split(', ').indexOf(a.animationName), r = t.getBoundingClientRect(), o = r.y - box.y + y, end = o + r.height, lo = min(o, end - V), hi = max(o, end - V), at = (v, d) => {
        const m = /^([a-z]*)-?[a-z]*\s*(.*)$/.exec(split(v)[i] || ''), q = { contain: [lo, hi], entry: [o - V, lo], exit: [hi, end] }[m[1]] || [o - V, end]; return q[0] + len(m[2] || d, q[1] - q[0]); };
      const from = at(cs.animationRangeStart, '0%'), to = at(cs.animationRangeEnd, '100%'), n = t.animate(e.getKeyframes(), { duration: 1000, fill: 'both', easing: e.getTiming().easing, pseudoElement: pe });
      n.pause(); n.currentTime = 1000 * min(1, max(0, (y - from) / (to - from || 1))); made.push(n);
    } catch (x) { if (api.debug) console.warn(x); }
    return () => made.forEach(n => n.cancel());
  };
  // 画面を作る間だけ、端末への書きこみを止める（「記録する」の画面は、作るだけで開き方を書きこむ。0.4秒後に書く分も）
  const quiet = f => {
    const P = Storage.prototype, { setItem, removeItem } = P, later = window.setTimeout;
    P.setItem = P.removeItem = () => {}; window.setTimeout = (g, ms, ...a) => later(typeof g === 'function' ? () => quiet(() => g(...a)) : g, ms);
    try { return f(); } finally { P.setItem = setItem; P.removeItem = removeItem; window.setTimeout = later; }
  };
  let busy = null; // 同じ仕事の中で続けて呼ばれたら、前の分が終わってから始める
  const visit = async (ids, see) => {
    while (busy) await busy;
    let end; busy = new Promise(ok => { end = ok; });
    try { return await go(ids, see); } finally { busy = null; end(); }
  };
  const go = async (ids, see) => {
    if (today() !== TD) return false; // 日付が変わった後の render は、記録を書きかえることがある
    const here = tab, y = scr.scrollTop, pane = byId('v-' + here), pcs = window._pc || (window._pc = {}), kept = { ...pcs }, still = window.curMotion, fx = typeof FXN === 'object' ? [...FXN] : null;
    if (ids.includes(here)) see(here);
    ids = ids.filter(id => id !== here && byId('v-' + id));
    if (!ids.length) return true;
    const old = new Map(document.getAnimations().map(a => [a, { el: a.effect && a.effect.target, pe: a.effect && a.effect.pseudoElement, n: a.animationName, s: a.startTime, t: a.currentTime }]));
    const back = classes([byId('hdr'), byId('bnav'), pane]), rolls = [...pane.querySelectorAll('*')].filter(e => e.scrollLeft || e.scrollTop).map(e => [e, e.scrollLeft, e.scrollTop]); let plain;
    const settle = async () => { for (let i = 0; i < 4; i++) await null; }; // 作り直しを見張っている部品（MutationObserver）を、先に働かせる
    try {
      window.curMotion = () => 'off';
      for (const id of ids) {
        tab = id; quiet(() => render(true)); await settle();
        if (tab !== id) continue; // 使わない設定の画面
        scr.scrollTop = 0; document.querySelectorAll('#hdr.sh').forEach(e => e.classList.remove('sh')); document.querySelectorAll('.stuck').forEach(e => e.classList.remove('stuck')); // 上から離れている時だけの影
        plain = plain || layout(byId('v-' + id)); calm(old); const off = linked(old); try { see(id); } finally { off(); }
      }
    } finally {
      back(); tab = here; if (kept[here]) pcs[here] = { ...kept[here], ds: window._ds, at: Date.now() }; // 今の画面は作り直させない
      quiet(() => render(true)); await settle();
      for (const k in pcs) delete pcs[k]; Object.assign(pcs, kept);
      if (fx) { FXN.clear(); for (const [k, v] of fx) FXN.set(k, v); }
      if (plain) plain(); back(); scr.scrollTop = y; for (const [e, l, t] of rolls) { e.scrollLeft = l; e.scrollTop = t; }
      for (const a of document.getAnimations()) if (!old.has(a) && a.animationName && a.timeline === document.timeline) for (const o of old.values()) if (o.n === a.animationName && o.el === a.effect.target && o.pe === a.effect.pseudoElement) { try { if (o.s === null) a.currentTime = o.t; else a.startTime = o.s; old.set(a, o); } catch (e) {} break; } // 動きの途中だった物は、続きから
      for (const [a, o] of old) if (a.transitionProperty && a.playState === 'idle' && o.el.isConnected) try { a.play(); if (o.s === null) a.currentTime = o.t; else a.startTime = o.s; } catch (e) {} // 色や大きさの移り変わり（transition）は、隠した時に止まっている
      calm(old);
      window.curMotion = still;
    }
    return true;
  };

  const api = {
    paint({ roots, skip: sk, W: w = innerWidth, H: h = innerHeight, scale = window.devicePixelRatio || 1, bg = null, canvas, rect }) {
      const cv = canvas || document.createElement('canvas');
      W = w; H = h; K = scale; skip = sk; out = []; A = 1; OX = OY = 0; AN = moving(); G = grid(); fresh();
      const R = rect || { x: 0, y: 0, w: W, h: H }; PX = round(R.x * K); PY = round(R.y * K);
      cv.width = round(R.w * K); cv.height = round(R.h * K);
      c = cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      c.clearRect(0, 0, cv.width, cv.height);
      if (bg) { c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); }
      c.setTransform(K, 0, 0, K, -PX, -PY);
      const all = [];
      for (const el of roots) {
        if (!el || !el.isConnected) continue;
        OX = OY = 0;
        const up = []; for (let e = el.parentElement; e; e = e.parentElement) up.unshift(e);
        let p = { f: { z: 1, a: 1, b: 0, c: 0, d: 1, ax: true, nx: true }, k: null, ka: null, kf: null, cb: { x: 0, y: 0, w: W, h: H }, deco: null, ell: null }, o = 1;
        for (const e of up) {
          const s = getComputedStyle(e), pos = s.position, root = e === document.documentElement || e === document.body, r = rectOf(e.getBoundingClientRect());
          if (s.display === 'none') { o = 0; break; }
          o *= +s.opacity;
          const q = inner(e, s, r, p, pos === 'fixed' ? p.kf : pos === 'absolute' ? p.ka : p.k);
          if (root) q.k = q.ka = q.kf = null; // 全体の切り取りは、画面のふちと同じ
          p = q;
        }
        if (!o) continue;
        const L = list(); if (o < 1) L.fx = { o };
        try { walk(el, p, L, true); } catch (e) { if (api.debug) console.warn(el, e); }
        flat(L, all);
      }
      run(all);
      c.setTransform(1, 0, 0, 1, 0, 0);
      const res = { canvas: cv, prims: out };
      c = out = skip = AN = null;
      return res;
    },

    /* ほかの画面も、見せずに並べて描く。1つの仕事（task）の中で終わるので、途中の姿は画面に出ない。
       待つ時は await で。each(id, { canvas, prims, fonts }) の中で受け取る。日付が変わっていて描けない時は false */
    async screens({ ids = IDS, scale, each, roots, skip, W, H, bg }) {
      const o = { roots: roots || ['hdr', 'scr', 'fab'].map(byId), skip, W, H, scale, bg: bg === undefined ? getComputedStyle(document.body).backgroundColor : bg };
      return visit(ids, id => { const r = api.paint(o); r.fonts = !document.fonts || document.fonts.status === 'loaded'; each(id, r); });
    },
    /* まだ開いていない画面の字の形（書体の一部分ずつ）を、先に読んでおく。ひまな時に呼ぶ */
    async warm({ ids = IDS } = {}) {
      for (const id of ids) if (id !== tab && !(window._pc || {})[id] && !seen.has(id)) {
        await new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 60));
        if (await visit([id], () => {})) seen.add(id);
      }
      if (document.fonts) await document.fonts.ready;
    },
    /* 画面の切り替え（下のメニュー。広い画面では上のタブ）だけを、id の画面を選んだ姿で描く → { canvas, prims, rect } rect は canvas が写している所 */
    menu({ scale = window.devicePixelRatio || 1, id = tab, W, H, pad = 26 }) {
      const nav = ['bnav', 'top-desktop-nav'].map(byId).find(e => e && e.getClientRects().length);
      if (!nav) return null;
      const bs = [...nav.querySelectorAll('[data-act="tab"]')], old = new Set(document.getAnimations()), back = classes([nav]), still = window.curMotion;
      const sync = () => { if (typeof syncPill === 'function') syncPill(nav); calm(old); }, turn = bs.some(b => b.dataset.id === id && !b.classList.contains('on'));
      const b = nav.getBoundingClientRect(), x = max(0, floor((b.x - pad) * scale)) / scale, y = max(0, floor((b.y - pad) * scale)) / scale, up = v => ceil(v * scale - 1e-6) / scale, rect = { x, y, w: up(min(W || innerWidth, b.right + pad) - x), h: up(min(H || innerHeight, b.bottom + pad) - y) };
      try {
        window.curMotion = () => 'off';
        if (turn) { bs.forEach(b => b.classList.toggle('on', b.dataset.id === id)); sync(); }
        return { ...api.paint({ roots: [nav], W, H, scale, bg: null, rect }), rect };
      } finally {
        if (turn) { back(); sync(); back(); }
        window.curMotion = still;
      }
    },
    debug: false
  };
  return api;
})();
