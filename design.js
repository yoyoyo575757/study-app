/* 本人が選んだデザインの変更（2026-12-24）。app1.js のあとに読み、画面の作り方だけを差しかえる。記録には触れない */
{
  /* 今日：数は1回だけ言い、今日やる章をそのまま並べる */
  const prev = rDash, MAX = 6;
  let all = false;
  rDash = function () {
    prev();
    const hero = $('#hero');
    if (!hero || !S.items.length) return;
    const due = applyFocus(S.items.filter(isDue).sort(byNext)), done = S.items.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length, tot = due.length + done;
    const st = hero.querySelector('.hw-streak');
    // 科目ごとにまとめる（並びは進捗表の科目の順。科目の中は今までの順）
    const ord = S.subj.flatMap(s => due.filter(i => sub(i.sid).id === s.id)), many = new Set(ord.map(i => i.sid)).size > 1;
    // 多い日は6問までにしぼる。科目ごとに順番に1つずつ取り、どの科目も必ず見えるようにする
    const by = S.subj.map(s => ord.filter(i => sub(i.sid).id === s.id)).filter(l => l.length), take = by.map(() => 0);
    for (let n = Math.min(MAX, ord.length); n > 0;) by.forEach((l, k) => { if (n > 0 && take[k] < l.length) { take[k]++; n--; } });
    const few = by.flatMap((l, k) => l.slice(0, take[k])), cnt = id => ord.filter(i => sub(i.sid).id === id).length;
    let last = '';
    const rows = (all ? ord : few).map(i => {
      const s = sub(i.sid), head = many && s.id !== last ? `<h3 class="td-sj"><i style="background:${esc(s.color)}"></i>${esc(s.name)}${ord.length > MAX ? `<small>${cnt(s.id)}問</small>` : ""}</h3>` : '';
      last = s.id;
      const g = i.hist.length ? i.hist[i.hist.length - 1].g : '';
      return head + `<button type="button" class="td-row" data-act="tdq" data-id="${esc(i.id)}"><span><b>${esc(i.label) || '（名前なし）'}</b>${i.memo ? `<small>${esc(i.memo)}</small>` : ''}</span>${g ? `<em class="hg${g}" >前回 ${g}</em>` : ''}</button>`;
    }).join('');
    // 終わった日は、次の復習がいつ何問あるかを出す
    const nx = due.length ? '' : S.items.filter(i => !i.done && !isFresh(i) && i.next > TD).map(i => i.next).sort()[0];
    const nxt = nx ? `<p class="td-nx">次の復習は${dd(TD, nx) === 1 ? '明日' : md(nx)}、${S.items.filter(i => !i.done && !isFresh(i) && i.next === nx).length}問</p>` : '';
    hero.innerHTML = `<div class="td-top"><div class="big">${due.length ? `<span>残り</span><b>${due.length}</b><span>問</span>` : `<b class="td-ok">${tot ? '今日の分は終わり' : '今日の復習なし'}</b>`}</div></div>
      ${tot ? `<div class="td-bar" role="img" aria-label="${tot}問のうち${done}問おわり"><i style="width:${Math.round(done / tot * 100)}%"></i></div>` : ''}
      ${nxt}${rows ? `<div class="td-list">${rows}</div>` : ''}
      ${!all && due.length > MAX ? `<button type="button" class="td-more" data-act="tdall">ほか${due.length - MAX}問</button>` : ''}
      <button type="button" class="btn ${due.length ? 'p' : ''} main-cta" data-act="godue">${due.length ? '復習を始める' : '進捗表を開く'}</button>`;
    if (st) hero.querySelector('.td-top').appendChild(st);
  };
  A.tdq = id => { const i = S.items.find(x => x.id === id); if (i) openQuick(id); };
  A.tdall = () => { all = true; render(); };
}
{
  /* 進捗表：まだ解いていない章は1行だけにし、押した時だけ A・B・C を出す */
  const prev = card;
  let open = '';
  card = function (i, iv) {
    if (!isFresh(i) || open === i.id) return prev(i, iv);
    const id = esc(i.id);
    return `<article class="pc swr slim fs-row" data-item-id="${id}"><div class="swr-in"><button type="button" class="fs-b" data-act="fsopen" data-id="${id}" aria-expanded="false" aria-label="${esc(i.label)} 未実施。初回を記録"><span>${esc(i.label) || '（名前なし）'}</span><small>未実施</small></button>${moreBtn(i)}</div>${swDel('idel', i.id)}</article>`;
  };
  /* 未実施が4章以上つづく所は、次に解く1章だけ見せて、残りをまとめる。検索中はまとめない */
  const shown = new Set(), box = $('#cardList');
  const fold = () => {
    if (box.querySelector('.fs-more') || qTxt.trim()) return;
    const runs = [];
    let run = null, other = 0;
    for (const e of box.querySelectorAll('.pc')) {
      if (!e.classList.contains('fs-row')) { run = null; other++; continue; }
      if (!run) runs.push(run = []);
      run.push(e);
    }
    let spare = Math.max(0, 8 - other - runs.length); // 一覧がすかすかにならないよう、全部で8行くらいは見せる
    for (const r of runs) {
      const n = 1 + Math.min(spare, r.length - 1);
      spare -= n - 1;
      const rest = r.slice(n);
      if (rest.length < 3 || shown.has(rest[0].dataset.itemId)) continue;
      rest.forEach(e => e.classList.add('fs-hide'));
      r[n - 1].insertAdjacentHTML('afterend', `<button type="button" class="fs-more" data-act="fsall" data-id="${esc(rest[0].dataset.itemId)}">未実施をあと${rest.length}章見る</button>`);
    }
  };
  new MutationObserver(fold).observe(box, { childList: true });
  A.fsall = (id, b) => {
    shown.add(id);
    for (let e = b.nextElementSibling; e && e.classList.contains('fs-hide'); e = e.nextElementSibling) e.classList.remove('fs-hide');
    b.remove();
  };
  A.fsopen = id => { open = id; render(); };
}
{
  /* 予定（週）：空の日は低い1行にし、復習は「何問」ではなく章の名前を出す */
  const prev = rSchWeek;
  rSchWeek = function () {
    const t = document.createElement('template');
    t.innerHTML = prev();
    t.content.querySelectorAll('.sc-day').forEach(el => {
      const d = el.querySelector('.sc-dh').dataset.id, none = el.querySelector('.sc-none'), rev = el.querySelector('.sc-rev');
      if (none) { el.classList.add('wn-empty'); if (d < TD) el.classList.add('wn-past'); none.remove(); }
      // 過ぎた日は、その日に解いた章を1行で出す
      const did = d < TD ? S.items.filter(i => i.hist.some(h => h.d === d)).sort((a, b) => a.label.localeCompare(b.label, 'ja', { numeric: true })) : [];
      if (did.length) el.querySelector('.sc-list').insertAdjacentHTML('beforeend', `<p class="wn-did"><small>${did.length}問</small>${esc(did.map(i => i.label).join('、'))}</p>`);
      if (!rev) return;
      const list = S.items.filter(i => !i.done && !isFresh(i) && (d === TD ? isDue(i) : i.next === d)).sort(byNext), tag = d === TD ? 'button' : 'div';
      if (!list.length) return;
      rev.outerHTML = `<${tag} class="wn-rev"${d === TD ? ' type="button" data-act="godue"' : ''}><small>復習 ${list.length}問</small>${list.slice(0, 4).map(i => `<span><i style="background:${esc(sub(i.sid).color)}"></i>${esc(i.label)}</span>`).join('')}${list.length > 4 ? `<small>ほか${list.length - 4}問</small>` : ''}</${tag}>`;
    });
    if (!t.content.querySelector('.sc-day .swr')) { const h = t.content.querySelector('.swr-hint'); if (h) h.remove(); }
    return t.innerHTML;
  };
}
{
  /* 進捗表：上の3段を2段に。検索と「…」を科目の横へ移し、カード／表の切り替えは「…」の中へ */
  const chips = $('#subjChips'), more = $('#lhMore'), row = document.createElement('div');
  row.className = 'rt-row';
  chips.before(row);
  row.append(chips, $('#qBtn'), more);
  more.querySelector('.lh-pop').prepend($('#viewSeg'));
  row.after($('#qBar')); // 検索の欄は、押したボタンのすぐ下に開く
  A.view = (f => (id, b, e) => { f(id, b, e); more.open = false; })(A.view);
}
{
  /* レポート：今週の勉強時間と、勉強時間のまとめだけを出し、残りは「くわしい数字」にまとめる（中身は減らさない） */
  const rec = $('#repRec'), body = document.createElement('div'), top = id => { let e = $('#' + id); while (e.parentElement !== rec) e = e.parentElement; return e; };
  const keep = ['tmWeek', 'anaStudy'].map(top), first = ['anaSubj', 'anaFc', 'anaHeat'].map(top), rest = [...rec.children].filter(e => !keep.includes(e) && !first.includes(e));
  const box = document.createElement('details'), sum = document.createElement('summary');
  box.className = 'rc-more'; body.className = 'stack'; sum.textContent = 'くわしい数字';
  body.append(...first, ...rest); box.append(sum, body); rec.append(...keep, box);
  box.addEventListener('toggle', () => { if (box.open) render(); }); // 閉じている間は幅がないので、開いた時に描き直す
  const ana = rAna;
  rAna = function () {
    anaSid = 'all'; // レポートはいつも全科目
    ana.apply(this, arguments);
    $('#v-ana').style.setProperty('--sn', $$('#anaStudy .st-sub-r').length);
  };
  const week = rTmWeek;
  rTmWeek = function () {
    week.apply(this, arguments);
    const gl = $('#tmWeek .rp-gl'), px = gl && /^([\d.]+)px$/.exec(gl.style.bottom);
    if (px) gl.style.bottom = `calc(28px + var(--bh) * ${((px[1] - 28) / 104).toFixed(4)})`; // 目標の線を、棒の高さに合わせる
  };
}
{
  /* レポートのタイムライン：枠と、くり返す日付をなくす。日付の見出しは、動かしても上に残る */
  const prev = rTimeline;
  rTimeline = function () {
    prev();
    const box = $('#tlBody'), hint = box.querySelector('.swr-hint');
    if (hint) { hint.textContent = '左へスワイプで削除'; box.append(hint); } // 消し方はほかに書かれていないので、いちばん下に残す
    box.querySelectorAll('.tl-t small').forEach(e => e.remove());
    box.querySelectorAll('.tl-day').forEach(d => { if (d.querySelectorAll('.tl-row').length < 2) d.querySelector('.tl-dh em').remove(); }); // 1件だけの日は、合計が同じ数のくり返しになる
    const bar = $('#v-ana').firstElementChild; // 上に残る切り替えの段のすぐ下に、日付を止める
    box.style.setProperty('--tl-top', bar.offsetHeight + (parseFloat(getComputedStyle(bar).top) || 0) + 'px');
  };
}
{
  /* 進捗表：枠をなくして線だけで区切り、A・B・Cのボタンがある章の「今日」と、ボタンの中の「次回」を省く */
  const prev = card;
  card = function () {
    return prev.apply(this, arguments).replace('<span class="tag due">今日</span>', '').replaceAll('<small>次回 ', '<small>');
  };
}
{
  /* 問題を追加：問題名をいちばん上に置き、枠をなくして下線だけにする */
  const f = $('#addF');
  f.querySelector('.addx-mode').after(f.querySelector('.addx-top'));
  for (const [id, t] of [['aLabel', '問題名・番号'], ['aMemo', 'メモ']]) {
    const e = $('#' + id);
    e.placeholder = t;
    e.setAttribute('aria-label', t);
    e.previousElementSibling.remove();
  }
  $('#aSubj').closest('.fl').querySelector('span').className = 'al-sr'; // 色と科目名で分かるので、見出しは読み上げ用だけ残す
}
{
  /* 記録する：計り方の切り替えをなくし、長さを選ぶだけにする */
  const prev = rTmMain, box = $('#tmBody');
  let made = null;
  const fix = run => {
    const m = run ? run.mode : tmUi.mode;
    $('#v-time').classList.add('to-on');
    const back = (id, t) => `<button type="button" class="to-l" data-act="tomode" data-id="${id}">${t}</button>`;
    if (run) return;
    if (m === 'man') { box.insertAdjacentHTML('beforeend', back('sw', '時計で計る')); return; }
    const v = WH.cd.v, cd = m === 'cd', q = [['sw', '決めない', m === 'sw'], ['25', '25分', cd && v === 25], ['50', '50分', cd && v === 50], ['etc', cd && v !== 25 && v !== 50 ? fmtMin(v) : 'ほか', cd && v !== 25 && v !== 50], ['pomo', 'ポモドーロ', m === 'pomo']];
    box.querySelector('.tm-face').insertAdjacentHTML('afterend', `<div class="to-q" role="group" aria-label="計る長さ">${q.map(x => `<button type="button" class="${x[2] ? 'on' : ''}" data-act="tomode" data-id="${x[0]}" aria-pressed="${x[2]}">${x[1]}</button>`).join('')}</div>`);
    if (m === 'sw') $('#tmSub').textContent = '';
  };
  rTmMain = function (run) {
    prev(run);
    if (box.firstElementChild === made) return; // 作り直されていない時は、そのまま
    fix(run);
    made = box.firstElementChild;
  };
  A.tomode = id => {
    if (stRun()) return;
    if (+id) { whlSet('cd', +id); whlRedraw('cd'); id = 'cd'; }
    const etc = id === 'etc';
    if (etc) id = 'cd';
    if (id === 'cd' || id === 'pomo') tmUi.tk = id;
    tmUi.mode = id;
    tmUiSave();
    tmSig = '';
    render();
    if (etc) box.querySelector('.tm-face').click();
  };
}
{
  /* 手入力：長さをボタンで選び、日付と時刻は1行にたたむ */
  const prev = rTmMain, box = $('#tmBody');
  let made = null;
  let open = false;
  const paint = () => {
    const v = WH.man.v, b = box.querySelector('[data-act="tmmanrec"] span');
    box.querySelectorAll('.tq button').forEach(e => { const on = +e.dataset.id === v; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
    if (b) b.textContent = v ? `${fmtMin(v)}を記録する` : '記録する';
  };
  const fix = run => {
    const dt = box.querySelector('.tm-dt'), row = box.querySelector('.whl-row');
    if (!dt) return;
    const set = tmMan.d || tmMan.at;
    row.insertAdjacentHTML('beforebegin', `<div class="tq" role="group" aria-label="勉強した時間">${[15, 30, 45, 60, 90, 120].map(m => `<button type="button" data-act="tqset" data-id="${m}">${fmtMin(m)}</button>`).join('')}</div>`);
    row.querySelector('span').textContent = 'ほかの長さ';
    if (!set && !open) {
      dt.hidden = true;
      box.querySelector('.tm-go').insertAdjacentHTML('beforebegin', '<button type="button" class="tq-dt" data-act="tqdt"><span>今日の、いまの時刻で記録</span><em>変える</em></button>');
    }
    box.querySelector('.tm-go').before(...box.querySelectorAll('.tm-dt'));
    paint();
  };
  rTmMain = function (run) {
    prev(run);
    if (box.firstElementChild === made) return; // 作り直されていない時は、そのまま
    fix(run);
    made = box.firstElementChild;
  };
  A.tqset = m => { whlSet('man', WH.man.v === +m ? 0 : m); whlRedraw('man'); };
  A.tqdt = () => { open = true; tmSig = ''; render(); };
  const ch = whlChanged, rec = A.tmmanrec;
  whlChanged = function (k) { ch(k); if (k === 'man') paint(); };
  A.tmmanrec = () => { if (WH.man.v) open = false; rec(); };
}
{
  /* 記録する：前にやったことの続きを、1回で始める */
  const prev = rTmToday, host = document.createElement('div');
  host.id = 'tmAgain';
  $('#tmToday').before(host);
  rTmToday = function () {
    prev();
    const seen = new Set(), list = [];
    if (!stRun() && tmUi.mode !== 'man') for (const x of (S.study || []).map((x, i) => ({ x, i })).sort((a, b) => b.x.d.localeCompare(a.x.d) || (b.x.st || '').localeCompare(a.x.st || '') || b.i - a.i).map(o => o.x)) {
      const k = x.sid + '|' + (x.t || '');
      if (seen.has(k) || !S.subj.some(s => s.id === x.sid)) continue;
      seen.add(k);
      list.push(x);
      if (list.length === 2) break;
    }
    host.innerHTML = list.length ? `<h2>続きから</h2>${list.map(x => { const s = sub(x.sid); return `<button type="button" data-act="stagain" data-id="${esc(x.id)}" aria-label="${esc(s.name)} ${esc(x.t || '')}の続きを始める"><i style="background:${esc(s.color)}"></i><span><b>${esc(x.t || s.name)}</b><small>${x.t ? esc(s.name) + '・' : ''}${x.d === TD ? '今日' : x.d === addD(TD, -1) ? '昨日' : md(x.d)} ${fmtMin(x.min)}</small></span>${TM_IC.go}</button>`; }).join('')}` : '';
    if (!stRun() && tmUi.mode !== 'man') host.insertAdjacentHTML('beforeend', '<button type="button" class="to-l" data-act="tomode" data-id="man">後から手で記録する</button>');
  };
}
{
  /* 設定：絵と矢印をなくし、名前と今の値だけの1行にする。似たものを近くに寄せる */
  const box = $('#ms-home'), at = k => box.querySelector(`[data-id="${k}"]`) || box.querySelector(`[data-act="${k}"]`);
  const nm = { goal: '目標', view: '表示', iv: '復習間隔', data: 'バックアップ', acct: 'アカウント', app: '通知' };
  for (const k in nm) box.querySelector(`[data-id="${k}"] b`).textContent = nm[k];
  for (const k of ['subj', 'goal', 'iv', 'view', 'snd', 'app', 'data', 'acct', 'guide', 'onb', 'whatsnew']) box.append(at(k));
  for (const k of ['view', 'data', 'guide']) at(k).classList.add('gp');
  for (const k of ['guide', 'onb', 'whatsnew']) at(k).querySelector('span span').remove();
  const val = () => { const iv = IV(); $('#msSubIv').textContent = [iv.s1, iv.s2, iv.s3, iv.s4, iv.s5].join('・') + '日'; };
  const old = rMenu; rMenu = function () { old.apply(this, arguments); val(); };
  val();
}
{
  /* 問題の編集：よく直す名前、メモ、次回だけを出し、残りは2行にたたむ */
  const lab = q => $(q).closest('.fl'), bd = $('#dEdit .sh-b'), box = $('#eDoneBtn').closest('.row'), hist = $('#eHist').parentElement;
  const wrap0 = lab('#eSubj').parentElement;
  for (const q of ['#eSubj', '#eStage', '#eNext']) lab(q).classList.add('er');
  lab('#eMemo').querySelector('span').textContent = 'メモ';
  lab('#eNext').querySelector('span').textContent = '次回';
  hist.classList.add('eh');
  hist.querySelector('b').textContent = '解いた記録';
  box.removeAttribute('style');
  box.className = 'er';
  box.querySelector('b').remove();
  const fold = (t, ...e) => { const d = document.createElement('details'); d.className = 'ef'; d.innerHTML = `<summary><span>${t}</span></summary>`; d.append(...e); return d; };
  const fh = fold('解いた記録', hist), fo = fold('科目・段階・完了', lab('#eSubj'), lab('#eStage'), box);
  bd.append(lab('#eLabel'), lab('#eMemo'), $('#dEdit .preset-row'), lab('#eNext'), fh, fo);
  wrap0.hidden = true;
  const old = openEdit; openEdit = function (id) { old(id); fh.open = fo.open = false; };
  const rn = renum; renum = function () { rn(); const n = $('#eHist').children.length; fh.querySelector('summary span').textContent = n ? `解いた記録 ${n}回` : '解いた記録'; };
}
tmSig = '';
render();
