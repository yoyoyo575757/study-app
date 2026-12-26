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
  const reload = document.getElementById('updReload');
  const hm = at => at.slice(11).replace(/^0/, '');
  function day(at) {
    const iso = at.slice(0, 10), [y, m, d] = iso.split('-').map(Number);
    const near = iso === TD ? '今日 ' : iso === addD(TD, -1) ? '昨日 ' : '';
    return `${near}${m}月${d}日（${'日月火水木金土'[new Date(y, m - 1, d).getDay()]}）`;
  }
  const first = t => (/^.*?。/.exec(t || '') || [t || ''])[0]; // 閉じている時は、最初の1文だけ
  const isNew = '<em class="upd-new">新着</em>';
  const row = (k, v) => v ? `<div class="upd-r"><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  function rows(us, seen) {
    let last = '';
    return us.map(u => {
      const d = day(u.at), head = d === last ? '' : `<h3 class="upd-d">${d}</h3>`, items = u.items || [];
      last = d;
      return `${head}<details class="upd"><summary><time>${esc(hm(u.at))}${u.at > seen ? isNew : ''}</time><b>${esc(u.title)}</b><span class="upd-s">${esc(first((items[0] || {}).now))}</span></summary>
        ${items.map(i => `<section><h4>${esc(i.t)}</h4><dl>${row('前', i.was)}${row('今', i.now)}${row('理由', i.why)}${row('使い方', i.how)}</dl></section>`).join('')}</details>`;
    }).join('');
  }
  const more = (name, us, seen) => us.length ? `<details class="upd-m"><summary><span>${name} ${us.length}件${us.some(u => u.at > seen) ? isNew : ''}</span></summary></details>` : '';
  // たたんだ所の中身は、開く時に作る（履歴が増えても、ベルがすぐ開くように）
  let folds = [];
  function fill(d) {
    const f = d && !d.dataset.full && folds[[...body.querySelectorAll('.upd-m')].indexOf(d)];
    if (!f) return;
    d.dataset.full = '1';
    d.insertAdjacentHTML('beforeend', rows(...f));
  }
  body.addEventListener('click', e => { const s = e.target.closest('.upd-m > summary'); if (s) fill(s.parentElement); }, true);
  body.addEventListener('toggle', e => { if (e.target.matches('.upd-m')) fill(e.target); }, true);
  // 見た目や使い方が変わったものを先に出し、不具合の直し（fix: 1）は下にまとめる
  function render(seen) {
    const key = list.filter(u => !u.fix), fix = list.filter(u => u.fix);
    folds = [key.slice(5), fix].filter(us => us.length).map(us => [us, seen]);
    body.innerHTML = rows(key.slice(0, 5), seen) + more('前の更新', key.slice(5), seen) + more('不具合の直し', fix, seen) || '<p class="mut">まだ更新はありません。</p>';
    body.append(reload);
    body.scrollTop = 0;
  }
  btn.addEventListener('click', () => {
    render(getSeen());
    if (list.length) setSeen(list[0].at);
    mark();
    openD('dUpd');
  });
  reload.addEventListener('click', () => location.reload());
  mark();
})();
