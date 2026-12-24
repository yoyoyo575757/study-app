/* 新しい版の受け取り。裏から戻った時に確かめ、じゃまにならない時だけ読み直す */
(() => {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, had = !!sw.controller;
  let waiting = false, touched = false, last = Date.now();
  // 入力中、画面を開いている間、計測中は読み直さない
  const busy = () => {
    const f = document.activeElement;
    if (document.querySelector('dialog[open]') || (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) return true;
    try { return !!swId || !!stRun(); } catch (e) { return false; }
  };
  async function apply() {
    if (!waiting || touched || busy()) return; // だめな時は、次に戻ってきた時にもう一度
    try {
      const t = await (await fetch('index.html')).text();
      if (t.includes(`SF_PWA_VER='${window.SF_PWA_VER}'`)) { waiting = false; return; }
    } catch (e) { return; }
    if (!touched && !busy()) location.reload();
  }
  sw.addEventListener('controllerchange', () => { if (had) { waiting = true; apply(); } });
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { touched = true; }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { touched = false; return; }
    if (waiting) { apply(); return; }
    if (Date.now() - last < 60000) return;
    last = Date.now();
    sw.getRegistration().then(r => r && r.update()).catch(() => {});
  });
})();
