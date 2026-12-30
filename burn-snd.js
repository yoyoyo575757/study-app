/* 燃える演出の音。土台（burn-bed.mp3）に、画面のどこが燃えたかに合わせた音（burn-one.mp3）を重ね、巻き戻しでは burn-rew.mp3 を鳴らす。
   音は Stable Audio 3 で作った。消音モードでは鳴らない。ほかのアプリの音楽は止めない。何が起きても、映像を待たせない */
window.SFBurnSnd = (() => {
  const CUT = {L:[[0.0,1.75],[1.81,1.75],[3.62,1.75],[5.43,1.75],[7.24,1.75],[9.05,1.75]],M:[[10.86,1.0026],[11.9226,0.9604],[12.943,1.0552],[14.0582,0.5802],[14.6984,0.9739],[15.7323,1.25],[17.0423,1.1734],[18.2758,0.7808],[19.1166,0.8741]],S:[[20.0507,0.7783],[20.8891,0.6696],[21.6187,0.6347],[22.3134,0.7923],[23.1657,0.8776],[24.1033,0.709],[24.8723,0.6087],[25.541,0.7444],[26.3454,0.8841],[27.2895,0.6172]],ash:[[27.9667,1.9],[29.9267,2.1128],[32.0995,1.9],[34.0595,2.241]],fuse:[[36.3604,0.9415],[37.3619,0.9505],[38.3724,0.9599],[39.3923,0.9739]],gas:[[40.4262,1.5],[41.9862,1.0633]],crack:[[43.1095,0.5579],[43.7274,0.4587],[44.2461,0.5324],[44.8385,0.5414],[45.4399,0.3423],[45.8422,1.3256]],plate:[[47.2278,1.7],[48.9878,1.8],[50.8478,1.6],[52.5078,1.7],[54.2678,1.8]],pop:[[56.1278,0.1742],[56.362,0.2211],[56.6431,0.4212],[57.1244,0.3793],[57.5636,0.1872],[57.8108,0.2495],[58.1203,0.2361],[58.4165,0.2576]],leap:[[58.734,1.8005],[60.5945,1.6124],[62.267,1.827]],thud:[[64.1539,0.5107],[64.7247,0.6756],[65.4603,0.5096],[66.0299,0.5907],[66.6806,0.5111],[67.2517,0.5096]],hit:[[67.8214,2.4]],wind:[[70.2814,2.2]],metal:[[72.5414,1.6]],glow:[[74.2014,2.15]],smold:[[76.4114,11.6]]}, F = { in: 'burn-in.mp3', bed: 'burn-bed.mp3', one: 'burn-one.mp3', rew: 'burn-rew.mp3' };
  const RW = [[0, 30], [.35, 30], [1.2, 28.4], [3.3, 13.4], [5.7, 1.9], [6.6, 0]]; // burn.js と同じ
  let raw = {}, buf = {}, lead = {}, ac = null, film = null, ember = null, back = null, out = null, plan = null, mode = '', p0 = 0, k = 0, tm = 0, zz = 0, live = [], bed = null, breath = null, pend = 0, gen = 0, off = 0, bags = {}, inv = null, now = null;
  const clock = () => now ? now() : performance.now() / 1000, sess = v => { try { if (navigator.audioSession) navigator.audioSession.type = v; } catch (e) {} };
  const get = n => raw[n] || (raw[n] = fetch(F[n]).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete raw[n]; return null; }));
  const dec = async n => {
    if (buf[n]) return buf[n]; const g = gen, b = await get(n); if (!b || (n !== 'in' && g !== gen)) return null;
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, x = await new Promise((ok, ng) => { const q = new C(1, 1, 44100).decodeAudioData(b.slice(0), ok, ng); if (q && q.catch) q.catch(ng); });
    if (n !== 'in' && g !== gen) return null;
    const d = x.getChannelData(0); let i = 0; while (i < 13000 && Math.abs(d[i]) < .3) i++; lead[n] = (i < 13000 ? i - 4 : 2205) / x.sampleRate + .15; return buf[n] = x; // 頭の印から数える
  };
  const T = () => .25 + clock() - p0, run = () => ac && (now || ac.state === 'running');
  const build = c => {
    ac = c; out = c.createGain(); out.gain.value = .92; const w = c.createWaveShaper(), n = 4097, a = new Float32Array(n), e = .66; // 重なって大きくなりすぎた所だけ、丸くおさえる
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, m = Math.abs(x); a[i] = Math.sign(x) * (m < e ? m : e + (.9 - e) * Math.tanh((m - e) / (.9 - e))); } w.curve = a;
    const h = c.createGain(); h.gain.value = .5; out.connect(h); h.connect(w); w.connect(c.destination); // 曲線は ±2 まで見る
    film = c.createGain(); film.connect(out); ember = c.createGain(); ember.connect(out); back = c.createGain(); back.connect(out);
  };
  const cutoff = (x, t, d) => { try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, d / 4); x.s.stop(t + d * 1.5); } catch (e) {} };
  const db = v => Math.pow(10, v / 20);
  const rnd = () => (off = (off * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pick = g => { let b = bags[g]; if (!b || !b.length) { const l = b && b.last; b = CUT[g].map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1] === l) b.reverse(); bags[g] = b; } const i = b.pop(); b.last = i; return i; }; // 同じ音を続けて使わない
  // 1つ鳴らす。t: 鳴る時刻、o: g 大きさ(dB)、pan、rate、dur、fade、from、to（横の動き）、cut 頭から飛ばす秒、dest
  const one = (g, t, o = {}) => {
    if (!buf.one) return null; const n = ac.currentTime; if (t < n) { if (n - t > .09) return null; t = n; }
    live = live.filter(v => v.e > t); if (live.length > 26 && !o.must) return null;
    const [a, len] = CUT[g][o.i ?? pick(g)], r = o.rate || .95 + rnd() * .1, c = o.cut || 0, d = Math.min((len - c) / r, o.dur || 99), s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    s.buffer = buf.one; s.playbackRate.setValueAtTime(r, t); const G = db(o.g || 0), at = o.att || .002; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(G, t + at); if (o.dur && d > at + .02) { const f = Math.min(o.fade || .15, d - at); v.gain.setValueAtTime(G, t + d - f); v.gain.linearRampToValueAtTime(0, t + d); }
    s.connect(v); if (p) { const q = x => Math.max(-.8, Math.min(.8, x)); p.pan.setValueAtTime(q(o.pan || 0), t); if (o.to != null) p.pan.linearRampToValueAtTime(q(o.to), t + d); v.connect(p); p.connect(o.dest || film); } else v.connect(o.dest || film);
    s.start(t, lead.one + a + c, d * r + .01); const x = { s, g: v, e: t + d }; live.push(x); return x;
  };
  /* 出来事 → 音。z は大きさ（0-1）。混んでいる場面ほど、1つずつは控えめにする */
  const play = (e, t) => {
    const W = plan.W, pan = (e.x / W * 2 - 1) * .7, z = e.size, late = e.sheet > 0, L = [0, -2.5, -2.5, -3, -5][e.sheet] || 0, q = 20 * Math.log10(.55 + .45 * Math.min(1, z / .55));
    switch (e.type) {
      case 'ig': if (z >= .7) { one('L', t, { g: 1 + L, pan: pan * .5 }); one('M', t + .05, { g: -5 + L, pan, rate: .82 }); } else if (z >= .3) { one('M', t, { g: -1 + q + L, pan }); if (z > .45) one('S', t + .07 + rnd() * .05, { g: -5 + L, pan: pan + .2 }); } else one('S', t, { g: -1 + q + L, pan, rate: .98 + rnd() * .16 - z * .2 }); break;
      case 'ash': one('ash', t, { g: -1 + q + (late ? -8 : 0), pan, dur: .5 + 1.1 * z, fade: .3, att: .02 }); break;
      case 'gas': one('gas', t, { g: z > .3 ? 0 : -9, pan, dur: z > .3 ? 0 : .5 }); break;
      case 'fuse': one('fuse', t, { g: (late ? -7 : -3), pan, to: ((e.x1 ?? e.x) / W * 2 - 1) * .8, cut: .16, dur: (e.dur || .3) + .16, fade: .14, rate: 1.02 + rnd() * .16, att: .02 }); break;
      case 'pop': one('pop', t, { g: z > .3 ? 6 : 0, pan, must: 1 }); if (z > .3) { one('pop', t + .012, { g: 2, pan: pan - .3, rate: .7 }); one('S', t + .02, { g: 0, pan }); } break;
      case 'crack': one('crack', t, { i: 0, g: z > .7 ? 4 : -3, pan, rate: .92, must: 1 }); if (z > .7) { one('crack', t + .004, { i: 3, g: -2, pan: -.35, must: 1 }); one('thud', t + .006, { g: 2, rate: .85, must: 1 }); one('crack', t + .21, { i: 5, g: -7, pan: .3 }); } break;
      case 'drop': one('crack', t, { g: -5 + q, pan, rate: .86 + rnd() * .1 }); break;
      case 'land': one('plate', t, { g: -1 + q, pan: pan * .7, rate: .94, must: 1 }); one('thud', t, { g: 1 + q, rate: .88, must: 1 }); break;
      case 'leap': { const i = Math.max(0, e.sheet - 1) % 3; one('leap', t - .30, { i, g: -4, pan: pan * .4, att: .12, rate: .97, must: 1 }); one('thud', t, { g: 2, pan: pan * .3, rate: .9, must: 1 }); one('pop', t, { i: 7, g: 4, pan, must: 1 }); one('L', t + .02, { g: 0, pan, must: 1 }); break; }
      case 'thud': { const n = plan.events.filter(x => x.type === 'thud' && x.t < e.t).length; one('hit', t, { g: -11 + n * 2.4, rate: .96 - n * .03, dur: 1.5, fade: .9, must: 1 }); one('thud', t, { g: -1.5 + n * 1.4, rate: .86, must: 1 }); one('L', t + .015, { g: -6 + n, pan: n % 2 ? .4 : -.4, must: 1 }); break; }
      case 'draught': one('wind', t - .25, { g: 0, pan: -.4, to: .5, att: .1, rate: 1.05 }); break;
      case 'creak': one('metal', t, { g: 0, pan, dur: 1.4, fade: .3, att: .05, rate: .94 }); break;
      case 'tile': { const last = e.t > 29.7; one('plate', t, { g: (last ? 0 : -5), pan: pan * .8, rate: last ? .82 : .9 + rnd() * .1, must: 1 }); one('thud', t, { g: last ? 4 : -1, rate: last ? .74 : .86, must: 1 }); if (last) one('hit', t, { g: -2, rate: .9, must: 1 }); break; }
    }
  };
  const at = x => ac.currentTime + (x - T()); // 映像の時刻 → 音の時計
  const startBed = () => {
    if (!buf.bed || !run() || bed || mode !== 'run') return; const o = Math.max(0, T() - .25); if (o > 29.7) return;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf.bed; g.gain.setValueAtTime(o > .03 ? 0 : 1, t); g.gain.linearRampToValueAtTime(1, t + .04); s.connect(g); g.connect(film); s.start(t, lead.bed + (o > .03 ? o : 0), 29.75 - o); bed = { s, g, e: 1e9 };
  };
  const gate = () => { const t = Math.max(ac.currentTime, at(30)); film.gain.cancelScheduledValues(0); film.gain.setValueAtTime(1, t); film.gain.linearRampToValueAtTime(0, t + .012); }; // 30秒ちょうどで、すべて止まる
  const tick = until => {
    if (mode !== 'run' || !run()) return; startBed(); if (!buf.one) return; const E = plan.events, n = T();
    while (k < E.length && E[k].t - .32 < n + until) { const e = E[k++]; if (e.t > n - .09 && e.t < 30) play(e, at(e.t)); }
    if (k === E.length && n + until > 31.5 && !pend) { pend = 1; if (n < 32) one('glow', at(31.5), { dest: ember, g: -3, att: .3, rate: .95, must: 1 }); const [a, l] = CUT.smold[0], s = ac.createBufferSource(), g = ac.createGain(), t = Math.max(ac.currentTime, at(33)); s.buffer = buf.one; s.loop = true; s.loopStart = lead.one + a; s.loopEnd = lead.one + a + l; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + 1.5); s.connect(g); g.connect(ember); s.start(t, lead.one + a); live.push({ s, g, e: 1e9 }); }
  };
  const close = () => { clearInterval(tm); clearTimeout(zz); const c = ac; ac = null; bed = breath = null; live = []; buf = buf.in ? { in: buf.in } : {}; gen++; mode = ''; if (c && c.close && !now) { try { c.close().catch(() => {}); } catch (e) {} sess('auto'); } }; // 場所を空ける
  const safe = f => (...a) => { try { return f(...a); } catch (e) { if (window.SF_DEMO) console.error(e); } };
  const need = () => { for (const n of ['bed', 'one', 'rew']) dec(n).then(b => { if (!b || !ac) return; if (n === 'bed') startBed(); if (n === 'rew' && mode === 'rew') return; }).catch(() => {}); };
  return {
    load: safe(() => { for (const n in F) get(n); dec('in').catch(() => {}); }),
    unlock: safe(() => { // 指を離した時に呼ぶ（iPhone は、この時だけ音を始められる）
      if (ac) close(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; sess('ambient'); try { build(new A()); } catch (e) { ac = null; sess('auto'); return; } mode = 'prep'; const c = ac; if (c.state !== 'running') { const q = c.resume(); if (q && q.catch) q.catch(() => {}); }
      c.onstatechange = safe(() => { if (c !== ac) return; if (c.state === 'interrupted') close(); else tick(.3); }); need(); // 電話などで止められたら、鳴らすのをやめる
    }),
    inhale: safe(() => { const go = () => { if (mode !== 'prep' || !ac || !buf.in || breath) return; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf.in; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .06); s.connect(g); g.connect(out); s.start(t, lead.in); breath = { s, g }; }; if (buf.in) go(); else dec('in').then(safe(go)).catch(() => {}); }),
    start: safe(P => {
      if (!ac) return; plan = P; mode = 'run'; k = 0; pend = 0; p0 = clock(); off = ((P.S && P.S.seed) || 7) * 7919 >>> 0; bags = {}; if (breath) { const t = ac.currentTime; try { breath.g.gain.cancelScheduledValues(t); breath.g.gain.setValueAtTime(.7, t); breath.g.gain.linearRampToValueAtTime(0, t + .008); breath.s.stop(t + .02); } catch (e) {} }
      if (run()) { gate(); tick(now ? 99 : .3); } clearInterval(tm); if (!now) tm = setInterval(safe(() => tick(.3)), 70);
    }),
    setNow: safe(t => { if (mode !== 'run' || !run() || Math.abs(t - T()) < .06) return; p0 += T() - t; const c = ac.currentTime; if (bed) { cutoff(bed, c, .05); bed = null; } live.forEach(v => { if (v.e < 1e8) cutoff(v, c, .15); }); k = plan.events.findIndex(e => e.t > t); if (k < 0) k = plan.events.length; gate(); tick(.3); }), // 映像がつかえた時に、合わせ直す
    rewind: safe(f => {
      if (!ac || mode !== 'run') return; mode = 'rew'; clearInterval(tm); const t = ac.currentTime, r0 = clock(), end = f >= 29.99;
      for (const v of [...live, bed]) if (v) { try { v.s.playbackRate.cancelScheduledValues(t); v.s.playbackRate.setValueAtTime(v.s.playbackRate.value, t); v.s.playbackRate.linearRampToValueAtTime(.3, t + .3); v.s.stop(t + .5); } catch (e) {} } // すべてが、重く止まる
      for (const g of [film, ember]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g === film && end ? 0 : 1, t); g.gain.linearRampToValueAtTime(0, t + .32); }
      const go = b => { if (!b || mode !== 'rew' || !ac) return; if (!inv) { const M = window.SFBurnPlan.pchip(RW); inv = F => { let a = .35, z = 6.6; for (let i = 0; i < 40; i++) { const c = (a + z) / 2; M(c) > F ? a = c : z = c; } return (a + z) / 2; }; }
        const d = clock() - r0, r = end ? d : Math.max(.34, d), o = end ? r : inv(f) - .5 + r, T1 = t + r; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.setValueAtTime(0, T1); g.gain.linearRampToValueAtTime(1, T1 + (end ? .02 : .25)); s.connect(g); g.connect(back); s.start(T1, lead.rew + Math.max(0, o)); live.push({ s, g, e: 1e9 }); };
      if (buf.rew) go(buf.rew); else dec('rew').then(safe(go)).catch(() => {});
    }),
    stop: safe(f => { // f が 0 の時は、巻き戻しが終わった時。着地の余韻は、さいごまで鳴らす
      clearInterval(tm); if (!ac) return; if (mode === 'rew' && !f) { mode = 'tail'; const c = ac; zz = setTimeout(() => { if (ac === c) close(); }, 4300); return; }
      mode = 'off'; const t = ac.currentTime, c = ac, d = f || .05; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + d); zz = setTimeout(() => { if (ac === c) close(); }, d * 1000 + 60);
    }),
    state: () => ({ mode, ac: ac && ac.state, buf: Object.keys(buf), T: mode === 'run' ? T() : null, live: live.length, lead }),
    // 点検用：同じ道具で、最初から最後までを1本の音に書き出す
    async test(P, sec, rew, sr = 48000) { let v = 0; const C = new OfflineAudioContext(2, Math.ceil(sec * sr), sr); gen++; for (const n of ['in', 'bed', 'one', 'rew']) await dec(n).catch(() => {}); now = () => v; build(C); mode = 'prep'; this.start(P); if (rew != null) { film.gain.cancelScheduledValues(0); } const b = await C.startRendering(); now = null; close(); return b; },
  };
})();
