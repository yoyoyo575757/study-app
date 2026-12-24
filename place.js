/* 開き直した時に、直前に見ていた画面へ戻す（10分以内で、日付が同じ時だけ）。記録には触れない */
(() => {
  const KEY = 'sf_place', KEEP = 10 * 60 * 1000;
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), day: today(), acct: R.active, tab, sid, flt, smode, top: Math.round(scr.scrollTop) })); } catch (e) {}
  };
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const age = p ? Date.now() - p.at : -1;
  if (!p || !(age >= 0 && age < KEEP) || p.day !== today() || p.acct !== R.active) return;
  if (S.subj.some(s => s.id === p.sid)) sid = p.sid;
  if (S.flts.some(f => f.id === p.flt && f.on)) flt = p.flt;
  if (['w', 'm', 'y'].includes(p.smode)) smode = p.smode;
  if (p.tab !== tab) switchTab(p.tab);
  else render();
  if (p.top > 0) requestAnimationFrame(() => requestAnimationFrame(() => { scr.scrollTop = p.top; }));
})();
