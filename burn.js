/* 燃える演出：「今日」の炎を1回押すと、アプリが端から1つずつ燃え広がり、さいごに「時間を巻き戻す」で元に戻る。
   記録にも画面の中身にも、いっさいさわらない。上にかぶせた1枚の絵だけで見せるので、途中で止まっても、外せば元のまま。
   burn-plan.js = 何がいつ燃えるか ／ burn-scene.js = 絵 ／ burn-fire.js と burn-fire*.webp = 炎（流れを計算して作った） ／ burn-snap.js = 今の画面を絵に写す ／ burn-snd.js = 音 */
{
  const PARTS = ['burn-plan.js', 'burn-fire.js', 'burn-scene.js', 'burn-snap.js', 'burn-snd.js'], END = 33; // END: 輪が描き終わる時刻
  // 巻き戻しの速さ。押してからの秒 → フィルムの時刻。音も同じ形で作ってある
  const RW = [[0, 30], [.35, 30], [1.2, 28.4], [3.3, 13.4], [5.7, 1.9], [6.6, 0]];
  let master = null; // 折れ線をなめらかにしたもの（burn-plan.js を読んだ後に作る）
  const inv = F => { let a = .35, b = 6.6; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; master(c) > F ? a = c : b = c; } return (a + b) / 2; };
  const left = F => F >= 29.99 ? 6.6 : 6.6 - inv(F) + .5; // 押してから終わるまでの秒
  const film = (F, r) => F >= 29.99 ? (r < .35 ? Math.max(30, F - (F - 30) * r / .3) : master(r)) : r < .3 ? F : Math.min(F, master(inv(F) + (r < .7 ? (r - .3) * (r - .3) / .8 : r - .5)));
  const still = () => reduceMotion() || document.documentElement.getAttribute('data-motion') === 'off';
  const dark = () => curTheme() === 'dark' || (curTheme() === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const wait = ms => new Promise(ok => setTimeout(ok, ms)), frame = () => new Promise(ok => requestAnimationFrame(ok));

  /* ---- 部品をそろえる。アプリが落ち着いてから、裏で静かに用意しておく ---- */
  let got = null, eng = null, cv = null, bad = 0;
  const script = u => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = u; s.async = false; s.onload = ok; s.onerror = () => { s.remove(); ng(Error(u)); }; document.head.append(s); });
  const parts = () => got || (got = Promise.all(PARTS.map(p => script(p).catch(e => { if (p !== 'burn-snd.js') throw e; }))).then(() => { master = SFBurnPlan.pchip(RW); }).catch(e => { got = null; throw e; }));
  const Snd = () => window.SFBurnSnd || null; // 音の部品。無ければ、音なしで動く
  // 使い終わった絵の道具を片づけて、場所を空ける（大きさが変わった時・しばらく使わない時・画面を閉じた時）
  const drop = () => { const e = eng; eng = cv = null; if (e) try { e.gl.getExtension('WEBGL_lose_context').loseContext(); } catch (x) {} };
  let making = null, near = 0; // making: 用意の途中（2つ同時に作らない）、near: 読み込みは済んで、あとは組み立てだけ
  const engine = async (w, h) => {
    while (making) await making.catch(() => {});
    if (eng && !eng.lost() && (!w || cv.width === 1 || (cv.width === w && cv.height === h))) return eng;
    const p = making = make(); try { return await p; } finally { making = null; }
  };
  const make = async () => {
    near = 0; await parts(); drop();
    const c = document.createElement('canvas'); c.width = c.height = 1; c.setAttribute('aria-hidden', 'true');
    let e; try { e = await SFBurnScene.engine(c, 0); } catch (x) { try { c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); } catch (y) {} throw x; } /* 炎の絵が届かなかった時は、道具を返す */ if (!e) { bad = 1; throw Error('webgl2'); } near = 1;
    c.addEventListener('webglcontextlost', () => { if (eng === e) eng = null; if (cv === c) stop(); });
    while (!e.ready()) await wait(60);
    cv = c; return eng = e;
  };
  const flame = () => tab === 'dash' && document.querySelector('#hero .hw-streak .hw-fl');
  let later = 0; const soon = ms => { clearTimeout(later); later = setTimeout(warm, ms); };
  const warm = async () => {
    if (bad || st !== 'idle') return;
    if (document.hidden || still() || !flame()) { soon(8000); return; }
    try { await engine(); hire(); glyphs(); if (Snd()) Snd().load(); } catch (e) {}
  };
  // 台本づくりは、裏の作業場（Worker）で、画面を写すそばから進める。だめなら、さいごにここで作る
  let wk = null, no = 0; const hire = () => wk || (wk = new Worker('burn-plan.js'), wk.postMessage({ dry: 1 }), wk);
  const writer = S0 => {
    const me = ++no, all = []; let w = null, plan = null, wake = null;
    const lost = () => { if (w) { w.terminate(); if (wk === w) wk = null; } w = null; if (wake) wake(); };
    try { w = hire(); w.onerror = lost; w.onmessage = e => { if (e.data.no !== me) return; if (e.data.p) { plan = e.data.p; if (wake) wake(); } else lost(); }; w.postMessage({ no: me, open: S0 }); } catch (e) { w = null; }
    return {
      add(prims) { all.push(prims); if (w) w.postMessage({ no: me, add: prims }); },
      async done() {
        if (w) { w.postMessage({ no: me, done: 1 }); if (!plan) { const t = setTimeout(lost, 4000); await new Promise(ok => { wake = ok; }); clearTimeout(t); } }
        if (plan) return plan; const f = SFBurnPlan.film(S0); all.forEach(f.add); return f.done();
      },
    };
  };
  // ほかの画面で使う字の形を、先に読んでおく（まだ開いていない画面を写す時に、待たなくてすむ）
  const glyphs = () => { try { const t = [...new Set('進捗表記録するレポート予定今日あと問件時間分秒回日月火水木金土曜前次週年合計平均連続目標達成科目段階未実施完了数学英語国理社会情報始め終わり休けい集中タイマーストップウォッチポモドーロ手で後から過去勉強復習テスト模試午前後追加検索絞り込み並べ替え絞条件正解不正解できたあいまい忘れたＡＢＣABC0123456789:/%+−-・〜（）' + S.subj.map(s => s.name).join('') + (S.items || []).map(i => i.label).join(''))].join(''), f = getComputedStyle(document.body).fontFamily; for (const w of [400, 500, 700, 900]) document.fonts.load(w + ' 16px ' + f, t).catch(() => {}); } catch (e) {} };

  /* ---- 今の画面を写し取る ---- */
  const box = r => ({ x: r.left, y: r.top, w: r.width, h: r.height }), seen = e => !!e && !e.hidden && e.getClientRects().length > 0;
  const plain = P => P.map(p => { // 裏の作業場へ渡せる形にする
    const q = { t: p.t, x: p.x, y: p.y, w: p.w, h: p.h };
    if (p.t === 'box') { const cs = p.el && getComputedStyle(p.el); if (cs && cs.backgroundImage.includes('conic-gradient')) return { ...q, t: 'ring', pct: parseFloat(cs.getPropertyValue('--hp')) || 0 }; return { ...q, fill: p.fill, bw: p.bw, bc: p.border }; }
    return p.t === 'text' ? { ...q, str: p.str, size: p.size, weight: p.weight, xs: p.xs } : { ...q, kind: p.kind };
  });
  // ほかの画面は、アプリ自身に裏で組み立ててもらって写し、すぐ元の画面に戻す（1つの仕事の中で終わるので、画面には出ない）。その間は、何も保存させず、タイマーの終わりも進めない（保存できない時に終わると、同じ記録を何度も足してしまう。すぐ後の、いつもの見回りで進む）
  const hush = async f => { const P = Storage.prototype, o = P.setItem, c = tmCheck, d = TD, was = savedNow; P.setItem = () => {}; tmCheck = () => false; try { return await f(); } finally { P.setItem = o; tmCheck = c; if (TD !== d) { savedNow = was; saveLocal(); } /* この間に日付が変わり、アプリが書きこもうとした分。savedNow は、止めている間に「保存した」と思いこんだ分を戻す（端末がいっぱいの時に、保存のやり直しが働くように） */ } };
  // その画面の字の形が、もう全部そろっているか。足りなければ、太さごとの字の並びを返す
  const lacks = P => { const m = new Map(), f = getComputedStyle(document.body).fontFamily; for (const p of P) if (p.t === 'text') m.set(p.weight, (m.get(p.weight) || '') + p.str); return [...m].map(([w, t]) => [w + ' 16px ' + f, t]).filter(([k, t]) => { try { return !document.fonts.check(k, t); } catch (e) { return false; } }); };
  // 部品の中の、見えている絵と文字の範囲
  const ink = e => { const R = [...e.querySelectorAll('svg')].filter(seen).map(s => s.getBoundingClientRect()), g = document.createRange(), t = document.createTreeWalker(e, 4); while (t.nextNode()) if (t.currentNode.data.trim()) { g.selectNodeContents(t.currentNode); R.push(...g.getClientRects()); } const q = R.filter(r => r.width > 1 && r.height > 1); if (!q.length) return null; const x = Math.min(...q.map(r => r.left)), y = Math.min(...q.map(r => r.top)); return { x, y, w: Math.max(...q.map(r => r.right)) - x, h: Math.max(...q.map(r => r.bottom)) - y }; };
  const shoot = async (W, H, sc, fr, alive, shots) => {
    const nav = seen($('#bnav')) ? $('#bnav') : $('#top-desktop-nav'), act = $('.hdr-actions'), bg = getComputedStyle(document.body).backgroundColor;
    const L = [...nav.querySelectorAll('[data-act="tab"]')].filter(seen).sort((a, b) => (b.dataset.id === 'dash') - (a.dataset.id === 'dash')), ids = L.map(b => b.dataset.id);
    const bd = nav.querySelector('.bdg:not([hidden]), .tbdg:not([hidden])'), nr = box(nav.getBoundingClientRect()), icons = act ? [...act.querySelectorAll('button, a')].filter(seen).map(ink).filter(Boolean) : [];
    const S0 = { W, H, ids, dark: dark() ? 1 : 0, days: parseInt(FLP.n ?? $('#hero .hw-streak b').textContent, 10) || 0, seed: window.SF_DEMO && window.SF_SEED || 1 + Math.floor(Math.random() * 9999), bg: bg.match(/[\d.]+/g).slice(0, 3).map(Number), flame: { x: fr.x + fr.w / 2, y: fr.y + fr.h * .8, h: fr.h }, ring: { x: W / 2, y: Math.round(Math.min(H * .66, H - 196)), r: 38 }, icons,
      nav: { ...nr, top: nr.y < H / 2, slots: L.map(b => { const q = box(b.getBoundingClientRect()); return { x: q.x + q.w / 2, w: q.w }; }), badge: seen(bd) ? box(bd.getBoundingClientRect()) : null } };
    const pen = writer(S0), pics = {}, prims = {}, skip = q => q === nav || q === act || (q.classList && q.classList.contains('fl-gl')); let late = [], sent = 0; const need = [];
    const send = () => { while (sent < ids.length && prims[ids[sent]] && !late.includes(ids[sent])) pen.add(prims[ids[sent++]]); };
    const take = async (L, end) => {
      await frame(); if (!alive()) return false; if (today() !== TD) throw Error('day');
      await hush(() => SFBurnSnap.screens({ ids: L, scale: sc, W, H, bg, skip, each: (k, r) => { if (pics[k]) pics[k].width = pics[k].height = 1; shots.push(pics[k] = r.canvas); prims[k] = plain(r.prims); const q = end ? [] : lacks(r.prims); if (q.length) { late.push(k); need.push(...q); } else { late = late.filter(q => q !== k); send(); } } }));
      if (L.some(k => !pics[k])) throw Error('screens'); return alive();
    };
    if (!await take(ids.slice(0, 2)) || ids.length > 2 && !await take(ids.slice(2))) return null;
    if (late.length) { await Promise.race([Promise.all(need.map(([k, t]) => document.fonts.load(k, t).catch(() => {}))), wait(700)]); if (!await take([...late], 1)) return null; } // 字の形がまだ届いていなかった画面だけ、写し直す
    try { clearTimeout(whSaveT); } catch (e) {} // 「記録する」を組み立てた時の、あとからの保存も止める
    const menu = ids.map(id => SFBurnSnap.menu({ scale: sc, id, W, H })); shots.push(...menu.map(m => m.canvas)); let icon = null;
    if (icons.length) { const g = (v, f) => f(v * sc) / sc, x = g(Math.min(...icons.map(i => i.x)) - 14, Math.floor), y = Math.max(0, g(Math.min(...icons.map(i => i.y)) - 16, Math.floor)); icon = { at: { x, y, w: Math.min(W, g(Math.max(...icons.map(i => i.x + i.w)) + 14, Math.ceil)) - x, h: g(Math.max(...icons.map(i => i.y + i.h)) + 14, Math.ceil) - y } }; icon.canvas = SFBurnSnap.paint({ roots: [act], W, H, scale: sc, bg: null, rect: icon.at }).canvas; shots.push(icon.canvas); }
    return { imgs: ids.map(id => pics[id]), menu, icon, plan: await pen.done() };
  };

  /* ---- 進行：idle 待っている → prep 息を吸う → run 燃える → end 輪が待つ → rew 巻き戻る → idle ---- */
  let st = 'idle', root = null, back = null, show = null, raf = 0, T = 0, t0 = 0, F = 0, r0 = 0, ask = 0, lock = null, held = [], squat = null, tick = 0, sync = 0, last = 0, gen = 0;

  /* ---- 描く細かさ：端末の速さに合わせる ---- */
  // はじめに、いちばん重い場面を試しに描いて、1コマの時間をはかり、場面ごとの細かさを決める（2回目からは、前にはかった値を使う）。
  // それでも遅い時は、その場でさらに下げる。beat: その端末のもともとのコマの間隔（省電力の時は1秒30コマなので、遅いのとまちがえないように）
  let tune = null, q = 1, beats = [], beat = 0, slow = 0, n = 0, fix = 0;
  const probe = k => {
    const was = tune && tune.k === k ? tune : null; q = was ? Math.min(1, q / .85) : 1; // 前の回に下げていたら、1段だけ戻してみる
    if (was && was.b >= show.base) return; // 前に十分速いとわかっている
    show.cost(28.1, 1); // はじめの1回は、道具の用意がまじって遅く出るので、数えない
    const b = Math.min(show.cost(28.1, 1.75), was ? was.ms[1] : 1e9), a = Math.min(show.cost(28.1, 1), was ? was.ms[0] : 1e9, b), m = Math.max((b - a) / 2.0625, b / 12), v = Math.sqrt(Math.max(0, 20 - Math.max(0, a - m)) / m); // 休んでいた直後の道具は遅めに出るので、少し多めに見積もる
    tune = { k, a: v * 1.5, b: v, ms: [a, b] };
  };
  const fine = t => {
    const b = show.base, lo = Math.min(1.25, b), a = Math.min(b, tune ? tune.a : b), z = Math.min(b, tune ? tune.b : b), v = q * (t < 6 ? b : t < 10.5 ? b + (a - b) * (t - 6) / 4.5 : a + (z - a) * Math.min(1, (t - 10.5) / 15.5));
    return fix || Math.max(lo, v >= b ? b : b * Math.pow(.9, Math.ceil(Math.log(v / b) / Math.log(.9) - .01)));
  };
  const pace = dt => {
    if (dt > 200) return;
    if (!beat) { beats.push(dt); if (beats.length > 8) { beat = Math.max(16.7, beats.sort((a, b) => a - b)[4]); slow = beat; n = 0; } return; }
    slow = slow * .88 + Math.min(dt, beat * 2.2) * .12; if (++n > 16 && slow > beat * 1.28 && show.px > 1.26) { q *= .85; n = 0; slow = beat; } // 1回だけの引っかかりでは下げない
  };
  const cover = () => {
    root = document.createElement('div'); root.id = 'burn';
    back = document.createElement('button'); back.type = 'button'; back.id = 'burnBack'; back.hidden = true;
    back.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M33.5 9.6A17 17 0 1 0 41 23.5"/><path d="M35.6 28.6 41.2 22.4l4.9 6.6"/></svg><span>時間を巻き戻す</span>';
    root.append(back); document.body.append(root);
    for (const ev of ['touchmove', 'wheel']) root.addEventListener(ev, e => e.preventDefault(), { passive: false });
    root.addEventListener('contextmenu', e => e.preventDefault()); root.addEventListener('click', e => { e.stopPropagation(); tap(); });
    // 燃えている間は、下の画面を押したり読み上げたりできないようにする（タイマーの知らせなどの窓は、出たらすぐ使えるように、そのまま）
    held = [...document.body.children].filter(e => e !== root && !e.inert && !/^(DIALOG|SCRIPT|STYLE|LINK)$/.test(e.tagName)); held.forEach(e => { e.inert = true; });
  };
  // 上の絵ですっかり隠れている間は、下の小さい炎を休ませる
  let hid = false; const veil = v => { if (v !== hid) { hid = window.SFBurnOn = v; document.dispatchEvent(new Event('sfburn')); } };
  // iPhone の上の帯（時計や電池の所）も、紙といっしょに焦がす。終わったら、アプリの色に戻す
  let bar = null, bar0 = 0; const band = t => { const m = document.querySelector('meta[name="theme-color"]'), now = performance.now(); if (!m || now - bar0 < 140) return; const c = show.tint(t); if (bar && c.every((v, i) => Math.abs(v - bar[i]) < 5)) return; bar = c; bar0 = now; m.content = `rgb(${c})`; };
  const tap = () => {
    if (st === 'end' || T >= 30) { if (T > 32.2) rewind(); return; }
    if (st !== 'run' || T < 1) return;
    const now = performance.now(); if (now < ask) { rewind(); return; } // 途中で押すと3秒だけ印が出て、もう一度押すと巻き戻る
    ask = now + 3000; back.className = 'mid'; back.hidden = false;
  };
  const rewind = () => {
    if (st !== 'run' && st !== 'end') return;
    F = Math.min(T, END); st = 'rew'; r0 = performance.now(); ask = 0; back.hidden = true; vib(12);
    try { if (Snd()) Snd().rewind(Math.min(F, 30)); } catch (e) {}
  };
  const stop = done => { // どこで止めても、ここだけを通って元に戻る
    if (st === 'idle') return;
    st = 'idle'; gen++; cancelAnimationFrame(raf); raf = 0; T = 0;
    try { if (Snd()) Snd().stop(done === 1 ? 0 : .12); } catch (e) {}
    try { if (show) show.free(); } catch (e) {}
    show = null; held.forEach(e => { e.inert = false; }); held = [];
    if (root) root.remove(); root = back = null;
    if (squat) { squat.cancel(); squat = null; }
    if (lock) { lock.release().catch(() => {}); lock = null; }
    veil(false); if (bar) { bar = null; try { syncBarColor(); } catch (e) {} } clearTimeout(later); later = setTimeout(() => { if (st === 'idle') { drop(); warm(); } }, 60000); // 続けて遊ぶ時のために1分だけとっておき、その後は片づけて、軽い用意だけに戻す
    _noClickUntil = Math.max(_noClickUntil, Date.now() + 350);
    if (today() !== TD) render(true);
  };
  const loop = now => {
    raf = requestAnimationFrame(loop);
    try {
      if (document.querySelector('dialog[open]')) { stop(); return; } // タイマーの終わりなど、ほかの窓が出たら、すぐゆずる
      const dt = now - last; last = now;
      if (st === 'run') {
        T = Math.min(END, .25 + Math.max(0, now - t0) / 1000);
        if (T < 30 ? now - sync > 1000 : sync) { sync = T < 30 ? now : 0; if (Snd()) Snd().setNow(T); }
        if (ask && now > ask) { ask = 0; back.hidden = true; }
        if (T > 32.2 && back.hidden) { back.className = ''; back.hidden = false; back.focus({ preventScroll: true }); }
        if (T >= END) st = 'end';
      } else if (st === 'end') { if (now - tick < 45) return; tick = now; if (lock && now - t0 > 93000) { lock.release().catch(() => {}); lock = null; } } // 待っている間は、ゆっくり描いて電池を使わない。1分たっても押されなければ、いつもどおり画面が暗くなってよい
      else if (st === 'rew') { const r = (now - r0) / 1000; if (r >= left(F)) { vib(10); stop(1); return; } T = Math.max(0, film(F, r)); }
      if (st !== 'end') pace(dt);
      const v = fine(T); if (v !== show.px) show.scale(v);
      { const s = Math.min(999, T * 1000); if (squat && squat.currentTime !== s) squat.currentTime = s; }
      veil(T > 2.7); band(T);
      show.draw(T, now / 1000);
    } catch (e) { if (window.SF_DEMO) console.error(e); stop(); }
  };
  const start = async () => {
    if (st !== 'idle' || bad || still() || !R.onbDone || !flame() || document.querySelector('dialog[open]')) return;
    st = 'prep'; const me = ++gen, alive = () => me === gen && st === 'prep', p0 = performance.now(), fl = $('#hero .hw-streak .fl-gl') || $('#hero .hw-fl'), fr = box(fl.getBoundingClientRect());
    try { if (Snd()) { Snd().unlock(); Snd().inhale(); } } catch (e) {}
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (me !== gen) l.release(); else lock = l; }).catch(() => {}); } catch (e) {}
    cover(); vib(10); // 炎が、いちど身をちぢめて息を吸う
    const stand = getComputedStyle(fl).transform, down = (stand === 'none' ? '' : stand) + ' scale(1.12, .60)', easing = 'cubic-bezier(.3, 0, .3, 1)'; squat = fl.animate([{ transform: stand }, { transform: down }], { duration: 260, easing, fill: 'forwards' });
    const shots = [], wipe = () => { for (const c of shots.splice(0)) c.width = c.height = 1; }; // 写した絵の場所を空ける
    try {
      const mark = n => { if (window.SF_DEMO) (window.__m = window.__m || []).push([n, Math.round(performance.now() - p0)]); }; if (window.SF_DEMO) window.__m = [];
      const W = root.clientWidth, H = root.clientHeight, sc = Math.min(3, window.devicePixelRatio || 1, Math.sqrt(4.6e6 / (W * H)));
      const e = await Promise.race([engine(Math.round(W * sc), Math.round(H * sc)), wait(3000).then(() => near && wait(6000)).then(() => 0)]); if (!alive()) return;
      if (!e) { stop(); toast('少し待ってから、もう一度押すと燃えます。炎の絵を読み込み中…'); return; } /* 電波が弱い時に、押したまま固まって見えないように */ cv.style.width = Math.round(W * sc) / sc + 'px'; cv.style.height = Math.round(H * sc) / sc + 'px'; root.prepend(cv); await frame(); if (!alive()) return; mark('engine'); // 画面の点とぴったり合わせて、にじませない
      const q = await shoot(W, H, sc, fr, alive, shots); if (!q || !alive()) return; mark('shoot');
      const { plan } = q, days = plan.S.days; show = e.load({ plan, px: sc, pal: days >= 30 ? 2 : days >= 7 ? 1 : 0, imgs: q.imgs, menu: q.menu.map(m => m.canvas), menuAt: q.menu[0].rect, icons: q.icon && q.icon.canvas, iconsAt: q.icon && q.icon.at });
      wipe(); // 写しは絵の道具に渡した
      mark('load');
      // どの道具も、はじめて使う時は組み立てに手間取る。燃えている途中で引っかからないように、先に1回ずつ使い、終わるまで待つ（この後すぐ描き直すので、画面には出ない）
      if (!e.hot) { e.hot = 1; for (const t of [28.1, 12.8]) show.draw(t, 0); show.scale(show.base * .98); show.draw(12.8, 0); show.scale(show.base); show.cost(12.8, 1); } mark('hot');
      try { probe(W + 'x' + H); } catch (x) { tune = null; } mark('probe');
      show.draw(.2, performance.now() / 1000); await wait(Math.max(0, 250 - (performance.now() - p0))); await frame(); if (!alive()) return;
      { const a = fl.animate([{ transform: stand, opacity: 1, easing }, { transform: down, opacity: 1, offset: .25 }, { transform: down, opacity: 0, offset: .4 }, { transform: down, opacity: 0 }], { duration: 1000, fill: 'both' }); a.pause(); a.currentTime = 250; squat.cancel(); squat = a; } // ここからは、フィルムの時刻に合わせて動かす：大きな炎と入れ替わりに消え、巻き戻すと現れる
      mark('go'); st = 'run'; T = .25; t0 = last = sync = performance.now(); beats = []; beat = 0; vib([30, 40, 60]); try { if (Snd()) Snd().start(plan); } catch (x) {}
      raf = requestAnimationFrame(loop);
    } catch (x) { if (window.SF_DEMO) console.error(x); if (me === gen) { stop(); if (!eng && !bad) toast('少し待ってから、もう一度押すと燃えます。炎の絵を読み込み中…'); } }
    finally { wipe(); }
  };

  const hero = $('#hero');
  hero.addEventListener('click', e => { if (e.target.closest('.hw-streak') && !$('#fireUp')) start(); }); // #fireUp: 前の版の炎。読み込み直しで新旧がまじった時は、2つ同時に燃えないよう、次に開くまで前のまま
  hero.addEventListener('contextmenu', e => { if (e.target.closest('.hw-streak')) e.preventDefault(); });
  // 画面を閉じた・向きが変わった・明るさの設定が変わった時は、すぐ元に戻す
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (cv && cv.width > 1) drop(); } else soon(3000); });
  window.addEventListener('pagehide', stop);
  let size = innerWidth + 'x' + innerHeight; window.addEventListener('resize', () => { const s = innerWidth + 'x' + innerHeight; if (s !== size) { size = s; stop(); } });
  new MutationObserver(stop).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-theme'] });
  window.addEventListener('keydown', e => {
    if (st === 'idle') return;
    e.stopImmediatePropagation();
    if (root) root.classList.add('key'); if (/^(Tab|Arrow|Page|Home|End)/.test(e.key)) e.preventDefault();
    if (/^(Escape|Enter| )$/.test(e.key)) { e.preventDefault(); if (st === 'run' && e.key === 'Escape' && T > 1 && T < 30) rewind(); else tap(); }
  }, true);
  { const say = notice; notice = function () { stop(); return say.apply(this, arguments); }; } // タイマーの終わりや時刻の知らせが出たら、演出をやめて見せる
  soon(5000);
  if (window.SF_DEMO) window.SFBurn = { plan: () => { const { K, W, H, sheets, events } = show.plan; return { K, W, H, sheets, events }; }, marks: () => window.__m, start, stop, tap, warm, engine, state: () => ({ st, T, px: show && show.px, slow, beat, q, tune }), film: (a, b) => film(a, b), left: a => left(a), fix: v => { fix = v; }, glerr: () => show.gl.getError(), jump(t) { t0 = performance.now() - (t - .25) * 1000; }, solid(v) { show.O.solid = v; }, go(t) { st = 'run'; last = performance.now(); t0 = last - (t - .25) * 1000; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, hold(t) { if (!show) return false; cancelAnimationFrame(raf); raf = 0; st = 'end'; T = t; const v = fine(t); if (v !== show.px) show.scale(v); if (squat) squat.currentTime = Math.min(999, t * 1000); let k = 4; const again = () => { if (k-- && show && st === 'end' && T === t) { show.draw(t, t); requestAnimationFrame(again); } }; again(); return true; } };
}
