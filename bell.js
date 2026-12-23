/* 更新のお知らせ（ベル）。内容は updates-data.js。押した時だけ開き、自動では出さない */
(() => {
  const LS = 'sf_upd_seen';
  const list = Array.isArray(window.SF_UPDATES) ? window.SF_UPDATES : [];
  const btn = document.getElementById('bellBtn'), dlg = document.getElementById('dUpd'), body = document.getElementById('updBody');
  if (!btn || !dlg || !body) return;
  const getSeen = () => { try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } };
  const setSeen = at => { try { localStorage.setItem(LS, at); } catch (e) {} };
  const unread = seen => list.filter(u => u.at > seen).length; // at は桁がそろっているので、文字のまま比べられる
  function mark() {
    const n = unread(getSeen());
    btn.classList.toggle('has-new', n > 0);
    btn.setAttribute('aria-label', n ? `更新のお知らせ（まだ見ていない更新 ${n}件）` : '更新のお知らせ');
  }
  function when(at) {
    const m = /^(\d+)-(\d+)-(\d+) (\d+):(\d+)$/.exec(at);
    if (!m) return at;
    const wd = '日月火水木金土'[new Date(+m[1], m[2] - 1, +m[3]).getDay()];
    return `${+m[1]}年${+m[2]}月${+m[3]}日（${wd}） ${+m[4]}:${m[5]}`;
  }
  const row = (k, v) => v ? `<div class="upd-r"><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  function render(seen) {
    body.innerHTML = list.map(u => `<article class="upd">
      <p class="upd-at"><time>${esc(when(u.at))}</time>${u.at > seen ? '<span class="upd-new">新着</span>' : ''}</p>
      <h3>${esc(u.title)}</h3>
      ${(u.items || []).map(i => `<section><h4>${esc(i.t)}</h4><dl>${row('前', i.was)}${row('今', i.now)}${row('理由', i.why)}${row('使い方', i.how)}</dl></section>`).join('')}
    </article>`).join('') || '<p class="mut">まだ更新はありません。</p>';
  }
  btn.addEventListener('click', () => {
    render(getSeen());
    if (list.length) setSeen(list[0].at);
    mark();
    openD('dUpd');
  });
  document.getElementById('updReload').addEventListener('click', () => location.reload());
  mark();
})();
