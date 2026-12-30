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
{
  /* 連続日数の炎：線画をやめ、1コマずつ計算で描く。画面に出ている間だけ動かす */
  const KIND = 'heat'; // real=本物の火 / cel=アニメの火 / heat=続くほど熱い色
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 r; uniform float t, lv, bst, cel, pal, dark;
float h1(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.5); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*ns(p); p=p*2.03+vec2(11.3,7.7); a*=.5; } return v; }
vec3 ramp(float k){ // 0=ふち 1=芯
  vec3 a=vec3(.82,.11,.03),b=vec3(1.,.40,.04),c=vec3(1.,.77,.16),d=vec3(1.,.97,.80);
  if(pal>1.5){ a=vec3(.42,.08,.86); b=vec3(.78,.22,1.); c=vec3(1.,.62,.96); d=vec3(1.,.95,1.); }
  else if(pal>.5){ a=vec3(.05,.20,.88); b=vec3(.05,.48,1.); c=vec3(.35,.82,1.); d=vec3(.93,.99,1.); }
  return k<.38?mix(a,b,k/.38):k<.70?mix(b,c,(k-.38)/.32):mix(c,d,(k-.70)/.30);
}
void put(inout vec4 o, vec3 c, float a){ a=clamp(a,0.,1.); o=vec4(c*a+o.rgb*(1.-a), a+o.a*(1.-a)); }
// 炎の舌1本：根もとは丸く、上ほど細く、ゆらぎながら上がる。中が正、外が負
float tongue(vec2 p, float cx, float lean, float H, float W, float s, float sp){
  float y=p.y/H, x=(p.x-cx-lean*y*y)/W;
  float n1=fb(vec2(x*.9+s,y*1.2-t*1.15*sp)), n2=fb(vec2(x*2.2+s*3.1,y*2.4-t*2.2*sp)), up=smoothstep(.05,1.,y);
  float X=x+(n1-.47)*1.15*up+(n2-.47)*.55*up;
  float w=y<.30?.5*sqrt(max(0.,1.-pow((.30-y)/.30,2.))):.5*pow(max(0.,1.-(y-.30)/.72),.86)*(1.-.18*sin((y-.30)*4.4));
  if(y<0.||y>1.03) return -1.;
  return (w-abs(X)+(n2-.5)*.20*up)*W;
}
float smx(float a,float b,float k){ float h=clamp(.5+.5*(a-b)/k,0.,1.); return mix(b,a,h)+k*h*(1.-h); }
void main(){
  float Z=1.292; vec2 p=gl_FragCoord.xy/r.y*Z; p.x-=.5*Z*r.x/r.y; float px=Z/r.y; vec2 ed=min(gl_FragCoord.xy,r-gl_FragCoord.xy)/r.x; float mask=smoothstep(0.,.14,min(ed.x,ed.y)); vec4 o=vec4(0.);
  float base=.17;
  if(lv<.5 && cel<.5){ // 0日：くすぶる炭と、細い煙
    vec2 q=p-vec2(0.,base);
    float sm=0.; for(int i=0;i<2;i++){ float f=float(i); float y=q.y-.12; float cx=(fb(vec2(y*3.2-t*.42,f*9.))-.5)*.42*smoothstep(0.,.5,y)+(f-.5)*.07; float w=.010+y*.055; sm+=exp(-pow((q.x-cx)/w,2.))*smoothstep(.0,.10,y)*(1.-smoothstep(.22,.50,y))*(.55+.45*ns(vec2(y*7.-t*1.1,f*5.))); }
    put(o,mix(vec3(.42,.41,.40),vec3(.80,.79,.77),dark),sm*.42*mask);
    float pulse=.70+.30*sin(t*1.5)*sin(t*.63+1.);
    float gl=exp(-dot(q*vec2(3.4,6.5),q*vec2(3.4,6.5))); put(o,vec3(1.,.34,.06),gl*.34*pulse*mask);
    for(int i=0;i<4;i++){ float f=float(i); vec2 c=f<.5?vec2(-.125,.050):f<1.5?vec2(.120,.046):f<2.5?vec2(-.005,.056):vec2(.01,.130); vec2 s=f>2.5?vec2(.100,.052):vec2(.112,.058);
      float a0=(f-1.4)*.22; vec2 z=q-c; z=mat2(cos(a0),sin(a0),-sin(a0),cos(a0))*z; float e=pow(abs(z.x)/s.x,2.6)+pow(abs(z.y)/s.y,2.6); e+=(fb(z*26.+f*4.)-.5)*.45;
      float m=1.-smoothstep(.92,1.06,e); float n=fb(z*15.+vec2(f*3.,-t*.10)); float cr=1.-smoothstep(.0,.115,abs(n-.47)); float hot=cr*(.55+.45*ns(vec2(t*.8+f*7.,z.x*9.)))*pulse+smoothstep(.45,1.,e)*.30*pulse*step(z.y,.0);
      vec3 col=mix(vec3(.17,.14,.13)+.10*smoothstep(0.,.05,z.y),vec3(1.,.30,.04),clamp(hot,0.,1.)); col=mix(col,vec3(1.,.80,.30),smoothstep(.72,1.,hot)); put(o,col,m); }
    for(int i=0;i<3;i++){ float f=float(i); float l=fract(t*.23+f*.37); vec2 c=vec2((f-1.)*.09+sin(t*1.3+f*4.)*.03*l,base+.14+l*.36); put(o,vec3(1.,.52,.12),(1.-smoothstep(.004,.013*(1.-l*.5),length(p-c)))*(1.-l)*step(.05,l)); }
    gl_FragColor=o; return;
  }
  float pilot=step(lv,.5), k=clamp(lv,0.,4.), H=mix(mix(.455,.57,(k-1.)/3.),.30,pilot)*(1.+.16*bst), W=mix(mix(.40,.50,(k-1.)/3.),.21,pilot)*(1.+.20*bst);
  float y=(p.y-base)/H, x=p.x/W, sp=1.; vec2 q=p-vec2(0.,base);
  float n2=fb(vec2(x*2.6+9.,y*2.2-t*2.0*sp)), beat=ns(vec2(t*1.3,2.)), be2=ns(vec2(t*1.1,7.));
  float d=tongue(q,.0,.04*sin(t*.9),H*(.94+.14*beat),W*.86,3.,sp);
  if(pilot<.5){ d=smx(d,tongue(q,-W*.19,-W*.20,H*(.50+.26*be2),W*.60,21.,sp),W*.10); d=smx(d,tongue(q,W*.20,W*.22,H*(.70-.24*be2),W*.56,37.,sp),W*.10); }
  d/=W;
  float P=pilot>.5?1.:pal; vec3 c0=ramp(.30);
  float g=exp(-pow(length((p-vec2(0.,base+H*.34))*vec2(1.,.80))/(W*.62),2.)); put(o,c0,g*mask*(cel>.5?.10:.20+.14*dark)*(1.+bst));
  float heat=clamp(d*1.75+(1.-y)*.26+(n2-.5)*.22,0.,1.);
  if(cel>.5){
    float e=px*1.4/W, a=smoothstep(-e,e,d);
    vec3 c=ramp(.12); float z=1.-y;
    c=mix(c,ramp(.44),smoothstep(-e,e,d-.055-.05*y)); c=mix(c,ramp(.72),smoothstep(-e,e,d-.165-.16*y)); c=mix(c,ramp(1.),smoothstep(-e,e,d-.275-.40*y));
    put(o,c,a);
  } else { float a=smoothstep(-.005,.085,d)*(1.-.35*smoothstep(.55,1.15,y)); put(o,ramp(heat),a); }
  for(int i=0;i<7;i++){ float f=float(i); if(f>=2.+k*1.3+bst*4.||pilot>.5) break; float s=.42+.22*h1(vec2(f,3.)), q=t*s+h1(vec2(f,8.))*7., l=fract(q), id=floor(q);
    vec2 c=vec2((h1(vec2(id,f))-.5)*W*.85+sin(l*6.+f*2.+id)*.035+(h1(vec2(f,id))-.5)*.20*l,base+H*(.42+.30*h1(vec2(id,f+2.)))+l*(.26+.10*bst));
    float R=(cel>.5?.019:.0125)*(1.-l*.75); vec2 z=p-c; float m=cel>.5?1.-smoothstep(R-px,R+px,abs(z.x)*1.25+abs(z.y)*.72):1.-smoothstep(R*.35,R,length(z*vec2(1.25,.75)));
    put(o,ramp(mix(.62,.18,l)),m*(1.-l*l)*smoothstep(0.,.12,l)); }
  gl_FragColor=o*(1.-smoothstep(.70,.80,p.y))*mix(1.,smoothstep(0.,.05,ed.x),1.);
}`;
  const cv = document.createElement('canvas'), PXW = 156, PXH = 186;
  cv.className = 'fl-gl';
  cv.setAttribute('aria-hidden', 'true');
  let gl = null, U = {}, ok = false, lv = 0, pal = 0, bst = 0, raf = 0, last = 0, clock = 3, box = null, seen = 0, size = 0;
  const init = () => {
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const pr = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.SF_DEMO) console.log(gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ['r', 't', 'lv', 'bst', 'cel', 'pal', 'dark']) U[n] = gl.getUniformLocation(pr, n);
    return true;
  };
  const still = () => reduceMotion() || document.documentElement.getAttribute('data-motion') === 'off';
  const draw = () => {
    const q = Math.min(3, window.devicePixelRatio || 1), w = Math.round(PXW * q), h = Math.round(PXH * q);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.r, w, h); gl.uniform1f(U.t, KIND === 'cel' ? Math.floor(clock * 15) / 15 : clock); gl.uniform1f(U.lv, lv); gl.uniform1f(U.bst, bst);
    gl.uniform1f(U.cel, KIND === 'cel' ? 1 : 0); gl.uniform1f(U.pal, pal); gl.uniform1f(U.dark, curTheme() === 'dark' || (curTheme() === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let inView = true;
  const covered = () => !inView || !!document.querySelector('dialog[open]'); // 下へ送って見えない時と、ほかの画面が上にある時
  const loop = now => {
    raf = 0;
    if (!ok || !cv.isConnected || document.hidden || !cv.offsetParent || covered()) return; // 見えていない間は止める
    if (still()) { bst = 0; draw(); return; }
    if (now - last >= 31) { // 1秒に約30コマ
      clock = (clock + Math.min(.1, (now - last) / 1000) * (1 + .8 * bst)) % 600; last = now;
      bst = Math.max(0, bst - .034);
      draw();
    }
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    if (!ok || !cv.isConnected) return;
    if (still()) { bst = 0; draw(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  const flare = () => { if (still() || lv < 1) return; bst = 1; run(); };
  const mount = () => {
    const b = $('#hero .hw-streak'), fl = b && b.querySelector('.hw-fl');
    if (!fl || !ok) return;
    const n = parseInt(FLP.n ?? b.querySelector('b').textContent, 10) || 0;
    lv = n <= 0 ? 0 : n < 7 ? 1 : n < 30 ? 2 : n < 100 ? 3 : 4;
    pal = KIND === 'heat' ? (n >= 30 ? 2 : n >= 7 ? 1 : 0) : KIND === 'cel' && !lv ? 1 : 0;
    b.classList.add('fl-on', 'fl-p' + pal);
    if (cv.parentElement !== fl) fl.append(cv);
    // その日の勉強で育つ：まだの日は小さく、復習と勉強時間が進むほど大きい
    const hp = [...document.querySelectorAll('#hero .hz-o')].slice(0, 2).map(e => parseFloat(e.style.getPropertyValue('--hp')) || 0);
    const z = studyDays().has(TD) ? .84 + .26 * (hp.length ? hp.reduce((x, y) => x + y, 0) / hp.length / 100 : 0) : .70;
    if (size && z > size + .004) setTimeout(flare, 60);
    size = z; cv.style.transform = `scale(${z.toFixed(3)})`;
    if (box !== b) { box = b; if (b.classList.contains('fl-rise')) flare(); else if (!seen) { seen = 1; bst = .6; } b.addEventListener('pointerdown', flare); }
    run();
  };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; if (box) box.classList.remove('fl-on'); }); // 描けない間は、前の線画に戻す
  cv.addEventListener('webglcontextrestored', () => { ok = init(); box = null; mount(); });
  ok = init();
  new MutationObserver(mount).observe($('#hero'), { childList: true });
  new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-theme'] });
  document.addEventListener('visibilitychange', run);
  document.addEventListener('close', () => { if (cv.offsetParent) run(); }, true); // 上の画面を閉じたら、続きから動かす
  if (window.IntersectionObserver) new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; if (inView) run(); }).observe(cv);
  { const sw = switchTab; switchTab = function () { const r = sw.apply(this, arguments); run(); setTimeout(run, 60); return r; }; }
  mount();
}
{
  /* 予定の月：復習の数を、色の濃さで見せる */
  const old = rSchMonth;
  rSchMonth = function () {
    const t = document.createElement('template');
    t.innerHTML = old();
    const q = s => t.content.querySelector(s), byN = (a, b) => a.label.localeCompare(b.label, 'ja', { numeric: true });
    t.content.querySelectorAll('.sc-d').forEach(c => {
      const iso = c.dataset.id, sm = c.querySelector('small'), n = sm ? +sm.textContent.slice(1) : 0;
      if (sm) sm.remove();
      if (n) { c.dataset.n = n; c.style.setProperty('--n', Math.min(n, 6)); }
      const w = c.querySelector('.ex') ? ['ex', '試験'] : c.querySelector('.sc-dots i') ? ['', '予定'] : null;
      if (w) c.insertAdjacentHTML('beforeend', `<span class="mk ${w[0]}">${w[1]}</span>`);
      if (n) c.setAttribute('aria-label', c.getAttribute('aria-label') + `・復習${n}問`);
    });
    // 選んだ日は、週の予定と同じく章の名前を出す
    const box = q('.sc-list'), rev = q('.sc-list .sc-rev'), past = selD < TD;
    const list = S.items.filter(i => past ? i.hist.some(h => h.d === selD) : !i.done && !isFresh(i) && (selD === TD ? isDue(i) : i.next === selD)).sort(byN);
    if (rev) rev.remove();
    if (list.length) {
      const none = q('.sc-none'), tag = selD === TD ? 'button' : 'div';
      if (none) none.remove();
      box.insertAdjacentHTML('beforeend', `<${tag} class="wn-rev"${selD === TD ? ' type="button" data-act="godue"' : ''}><small>${past ? '解いた' : '復習'} ${list.length}問</small>${list.map(i => `<span><i style="background:${esc(sub(i.sid).color)}"></i>${esc(i.label)}</span>`).join('')}</${tag}>`);
    }
    q('.sc-add').textContent = '＋ 予定';
    q('.sc-add').setAttribute('aria-label', 'この日に予定を追加');
    box.parentElement.querySelector('.ch').append(q('.sc-add')); // 章が多い日でも隠れないよう、日付の右に置く
    return t.innerHTML;
  };
}
{
  /* 章を押した時：名前、メモ、A・B・C を先に出し、ほかは1行ずつにする */
  const old = rQuick;
  rQuick = function () {
    old();
    const b = $('#qBody'), q = s => b.querySelector(s), acts = q('.q-acts');
    if (!acts) return;
    q('.meta').remove();
    q('.q-hint').remove();
    const h = q('.hist'), n = q('.q-next'), g = q('.gr');
    if (g) q('.q-memo, .q-lb:last-of-type') && (q('.q-memo') || q('.q-lb')).after(g);
    if (n) acts.before(n);
    if (h) { const r = document.createElement('div'); r.className = 'q-his'; r.innerHTML = '<span>解いた記録</span>'; r.append(h); acts.before(r); h.scrollLeft = h.scrollWidth; }
    acts.classList.add('q-tx');
    const f = q('.q-full');
    f.className = 'btn sm';
    f.querySelector('span').textContent = '編集';
    acts.append(f);
    acts.querySelectorAll('svg').forEach(x => x.remove());
  };
}
{
  /* 目標の画面：追加の欄は「＋ 試験を追加」を押した時だけ出す */
  const f = $('#gF'), d = document.createElement('details');
  d.className = 'g-new';
  d.innerHTML = '<summary>＋ 試験を追加</summary>';
  $('#goalList').after(d);
  d.append(f);
  new MutationObserver(() => { if (d.open && !$('#gName').value) d.open = false; }).observe($('#goalList'), { childList: true }); // 追加し終えたら、閉じる
}
{
  /* 予定の年：予定のある月だけを並べ、来年の分も続けて出す */
  const old = rSchYear, cy = () => new Date().getFullYear();
  const months = y => {
    const keep = calY, t = document.createElement('template');
    calY = y; t.innerHTML = old(); calY = keep;
    t.content.querySelectorAll('.sc-year .sc-day').forEach(d => {
      if (y !== calY) d.querySelectorAll('[data-act="ymon"]').forEach(b => { b.dataset.act = 'ymnext'; });
      if (d.querySelector('.sc-none') && !d.classList.contains('td')) d.remove();
    });
    return t;
  };
  A.ymnext = m => { calY = cy() + 1; A.ymon(m); };
  rSchYear = function () {
    const t = months(calY), box = t.content.querySelector('.sc-year');
    if (calY === cy()) {
      const n = [...months(calY + 1).content.querySelectorAll('.sc-year .sc-day')];
      if (n.length) { const h = document.createElement('div'); h.className = 'yr-n'; h.textContent = `${calY + 1}年`; box.append(h, ...n); }
    }
    if (!box.children.length) box.innerHTML = '<div class="sc-none">予定なし</div>';
    return t.innerHTML;
  };
}
{
  /* 進捗表が空の時：残っている科目へ、1回押すだけで移る */
  const old = emptyText;
  A.nextsub = id => A.sub(id);
  emptyText = function () {
    const words = findWords(), due = curFltObj().rule === 'due';
    if (!words.length && !due) return old();
    const list = S.subj.filter(x => x.id !== sid).map(x => [x, S.items.filter(i => i.sid === x.id && (words.length ? findHit(i, words) : isDue(i))).length]).filter(x => x[1]);
    if (!list.length) return old();
    const here = words.length ? S.items.filter(i => i.sid === sid && findHit(i, words)).length : 0;
    return `<b class="nx-t">${words.length ? (here ? `この科目のほかの絞り込みに${here}問` : `${esc(sub(sid).name)}にはありません`) : `${esc(sub(sid).name)}${S.items.some(i => i.sid === sid && i.hist.some(h => h.d === TD)) ? 'は終わりました' : 'は、今日はありません'}`}</b>` +
      list.map(([x, n]) => `<button type="button" class="nx" data-act="nextsub" data-id="${esc(x.id)}"><i style="background:${x.color}"></i><span>${esc(x.name)}へ</span><small>${n}問</small>${SVG.right || '›'}</button>`).join('');
  };
}
{
  /* 絞り込み・並び替え：並び順を先に見せ、上のボタンの変更は押した時だけ出す */
  const b = $('#dFlt .sh-b'), sort = $('#sortOpts').closest('.calc'), d = document.createElement('details');
  d.className = 'ft-more';
  d.innerHTML = '<summary>絞り込みボタンを変える</summary>';
  const rest = [...b.children].filter(x => x !== sort);
  sort.after(d);
  d.append(...rest);
  d.querySelector(':scope > b').remove();
  const old = A.fltedit;
  A.fltedit = function () { d.open = false; return old.apply(this, arguments); };
}
{
  /* 今日：やることを「復習」と「勉強時間」の2行だけにする（予定がある日は3行目）。章の一覧は進捗表で見る */
  const prev = rDash;
  rDash = function () {
    prev();
    const hero = $('#hero');
    if (!hero || !S.items.length || !hero.querySelector('.td-top')) return;
    const q = c => hero.querySelector(c), st = q('.hw-streak'), cta = q('.main-cta'), nx = q('.td-nx');
    const due = applyFocus(S.items.filter(isDue).sort(byNext)), done = S.items.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length, tot = due.length + done;
    const min = studySum((S.study || []).filter(x => x.d === TD)), goal = stGoal(TD), pr = tot ? done / tot : 1, pt = goal ? Math.min(1, min / goal) : 0;
    const T = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return (h ? `<b>${h}</b><span>時間</span>` : '') + (r || !h ? `<b>${r}</b><span>分</span>` : ''); };
    const box = document.createElement('div');
    box.className = 'hz';
    const ring = p => `<i class="hz-o${p >= 1 ? ' on' : ''}" style="--hp:${Math.round(p * 100)}%">${p >= 1 ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9"/></svg>' : ''}</i>`;
    const names = [...new Set(due.map(i => sub(i.sid).name))].map(n => `${esc(n)} ${due.filter(i => sub(i.sid).name === n).length}`).join('・');
    const row = (act, id, p, t, s, v) => `<button type="button" class="hz-l" data-act="${act}" data-id="${id}">${ring(p)}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><em>${v}</em></button>`;
    const ev = [...S.sch.filter(x => x.day === dow(TD)), ...S.ev.filter(e => e.date === TD)];
    box.innerHTML = `<div class="hz-t"><span>${jpDate(TD)}</span></div>` + row('godue', '', due.length ? pr : 1, '復習', due.length ? names : nx ? nx.textContent : '', due.length ? `あと<b>${due.length}</b>問` : tot ? '終わり' : 'なし')
      + row('tab', 'time', goal ? pt : min ? 1 : 0, '勉強時間', goal ? `${fmtMin(min)} / ${fmtMin(goal)}` : '', goal && min >= goal ? '達成' : goal ? `あと${T(goal - min)}` : T(min))
      + (ev.length ? row('tab', 'sch', 0, '予定', esc(ev[0].t || ''), `<b>${ev.length}</b>件`) : '');
    if (st) box.firstChild.append(st);
    box.append(cta);
    hero.replaceChildren(box);
  };
}
{
  /* 進捗表の「…」：カードと表の切り替えを、ほかと同じ1行のボタンにする */
  const more = $('#lhMore'), pop = more.querySelector('.lh-pop'), b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn sm';
  b.dataset.act = 'view';
  const IC = { table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 15h17M9.5 10v9.5"/>', card: '<rect x="4" y="4.5" width="16" height="6" rx="2"/><rect x="4" y="13.5" width="16" height="6" rx="2"/>' };
  const sync = () => {
    const to = $('#viewSeg .on')?.dataset.id === 'table' ? 'card' : 'table';
    if (b.dataset.id === to) return;
    b.dataset.id = to;
    b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[to]}</svg><span>${to === 'table' ? '表で見る' : 'カードで見る'}</span>`;
  };
  $('#viewSeg').hidden = true;
  pop.prepend(b);
  $('#restBtnRev span').textContent = '今日の分を明日へ送る';
  sync();
  more.querySelector('summary').addEventListener('click', sync);
}
{
  /* 記録を直す・足す：いちばんよく直す「勉強した時間」を先頭に置く */
  const b = $('#dStudy .sh-b');
  b.prepend($('#stWhl'));
  b.querySelector('.fl > span').textContent = '科目';
  $('#stMemo').placeholder = 'なし';
}
{
  /* 記録するの「目標と設定」：1行ずつにし、ポモドーロの4つは押した時だけ出す */
  const dl = $('#dTmSet'), g = dl.querySelector('.tm-set-g'), old = g.closest('.sh-b > .fl'), d = document.createElement('details');
  d.className = 'ts-po';
  d.innerHTML = '<summary><span>ポモドーロ</span><b></b></summary>';
  old.replaceWith(d);
  d.append(g);
  dl.querySelector('.tgl .mut').textContent = '電池は早く減ります';
  const snd = dl.querySelector('[data-act="sndopen"]');
  snd.innerHTML = '<span>アラームの音</span><b></b>';
  const val = () => {
    const o = stOpt();
    d.querySelector('summary b').textContent = `${o.pf}分・休けい${o.pb}分`;
    snd.querySelector('b').textContent = (TM_SNDS.find(x => x[0] === tmSndId()) || ['', ''])[1];
  };
  const prev = rTmSet;
  rTmSet = function () { prev.apply(this, arguments); val(); };
  const open = A.tmset;
  A.tmset = function () { d.open = false; return open.apply(this, arguments); };
  g.addEventListener('change', () => setTimeout(val));
  dl.addEventListener('focusin', val);
  document.addEventListener('close', () => { if (dl.open) val(); }, true);
}
{
  /* レポート：学習カレンダー（解いた数で色が濃くなるマス）は、本人がいらないので出さない。部品は元の処理が使うので残す */
  $('#anaHeat').closest('.card').classList.add('an-gone');
  heatHtml = () => '';
  rHeatCtl = () => {};
}
{
  /* 進捗表の表：行を低くして見わたせるようにする。押すと、カードと同じ A・B・C の画面が出る */
  const t = $('#tbl');
  const fix = () => t.querySelectorAll('tbody td[data-act="edit"]').forEach(c => { c.dataset.act = 'tdq'; c.removeAttribute('title'); });
  new MutationObserver(fix).observe(t, { childList: true, subtree: true });
  /* どの章もまだの回の列は出さない。次回の日付がすぐ見える */
  const trim = () => {
    const rows = [...t.rows]; if (rows.length < 2) return;
    const n = rows[0].cells.length;
    if (n < 5 || rows.some(r => r.cells.length !== n)) return;
    for (let c = 2; c < n - 2; c++) {
      const none = rows.slice(1).every(r => !r.cells[c].querySelector('.tcell'));
      rows.forEach(r => { r.cells[c].hidden = none; });
    }
  };
  new MutationObserver(trim).observe(t, { childList: true, subtree: true });
  fix(); trim();
}
{
  /* 明日へ送る確認：何問を、いつへ。章の名前とボタンだけにする */
  const open0 = openRestConfirm;
  openRestConfirm = targets => {
    open0(targets);
    const d = addD(TD, 1);
    $('#dRest .sh-h b').textContent = `${targets.length}問を ${md(d)}（${'日月火水木金土'[new Date(d + 'T00:00').getDay()]}）へ送る`;
    $('#restGo').textContent = '明日へ送る';
  };
}
{
  /* PDF出力・印刷：形式は1行ずつ。向きとタイトルはたたみ、ボタンのすぐ下に見本を出す */
  const b = $('#dPrint .sh-b'), more = document.createElement('details');
  more.className = 'pd-more';
  more.innerHTML = '<summary>向き・タイトル</summary>';
  more.append(b.querySelector('.fr'));
  b.querySelector('.row').before(more);
  b.querySelector('[data-act="png"]').textContent = '画像';
  const print0 = A.print;
  A.print = () => { more.open = false; print0(); };
}
{
  /* バックアップ：保存だけを出しておき、戻す・同期・CSV は1行ずつたたむ */
  const box = $('#ms-data'), cards = [...box.children], first = cards[0];
  const fold = (name, ...els) => {
    const d = document.createElement('details'), s = document.createElement('summary');
    d.className = 'bk-f'; s.textContent = name; d.append(s, ...els); box.append(d);
    return d;
  };
  const folds = [fold('前の状態に戻す', $('#snapList'), first.querySelector('[data-act="bkload"]')), ...['ほかの端末と同期', 'CSV', 'サンプル'].map((n, k) => fold(n, cards[k + 1]))];
  first.querySelector('[data-act="bknow"]').textContent = 'ファイルに保存';
  const sect0 = showMenuSect;
  showMenuSect = id => { if (id === 'data') folds.forEach(d => { d.open = false; }); return sect0(id); };
}
{
  /* 進捗表：章ごとの「…」をなくす。行のどこを押しても、同じことができる画面が出る */
  $('#cardList').addEventListener('click', e => {
    const c = e.target.closest('[data-item-id]');
    if (c && !e.defaultPrevented && !e.target.closest('[data-act], button, a, input, .drag-h')) openQuick(c.dataset.itemId);
  });
}
{
  /* 炎で遊ぶ：「今日」の炎を押すと、画面はそのままで、下から炎が燃え上がって静まる。
     続けて押すほど高く、横へなぞるとなびき、長押しで力をためて離すと噴き上がる。燃えている間だけ動かし、下のボタンもそのまま押せる */
  /* 炎の音。Stable Audio 3 で作った flame-c.mp3 から、場面ごとに切り出して鳴らす。
     消音モードでは鳴らない。ほかのアプリの音楽は止めない */
  const Snd = (() => {
    const CUT = {"ig0": [0.0, 2.5], "ig1": [2.65, 2.5], "ig2": [5.3, 2.5], "ig3": [7.95, 2.3725], "sw0": [10.4725, 1.4], "sw1": [12.0224, 1.4], "charge": [13.5724, 2.25], "boom": [15.9724, 5.6], "chime": [21.7224, 4.0], "glow": [25.8724, 3.7], "crackle": [29.7224, 9.74], "roar": [39.6124, 9.74]};
    let ac = null, buf = null, raw = null, out, L = {}, hold = null, last = null, zz = 0, sw0 = 0, turn = 0, on = 0, test = 0;
    const get = () => raw || (raw = fetch('flame-c.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { raw = null; return null; }));
    const build = c => {
      ac = c;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 10; lim.ratio.value = 4; lim.attack.value = .006; lim.release.value = .2;
      out = c.createGain(); out.gain.value = .85; out.connect(lim); lim.connect(c.destination);
    };
    const play = (k, o = {}) => {
      if (!buf || (!test && ac.state !== 'running')) return null; // 止まっている間にためると、後でまとめて鳴ってしまう
      const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null, [a, n] = CUT[k];
      s.buffer = buf; s.playbackRate.setValueAtTime(o.rate || 1, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g ?? 1, t + (o.att || .004));
      s.connect(g); if (p) { p.pan.value = o.pan || 0; g.connect(p); p.connect(out); } else g.connect(out);
      if (o.loop) { s.loop = true; s.loopStart = a + .12; s.loopEnd = a + n - .12; s.start(t, a + .12 + Math.random() * (n - .3)); } else s.start(t, a, n);
      return { s, g, p };
    };
    const off = (x, d) => { if (!x) return; const t = ac.currentTime; try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, d / 3); x.s.stop(t + d * 1.6); } catch (e) {} };
    const sess = v => { try { if (navigator.audioSession) navigator.audioSession.type = v; } catch (e) {} };
    return {
      CUT, get, // 指を離した時に呼ぶ（iPhone は、この時だけ音を始められる）
      unlock() {
        clearTimeout(zz);
        sess('ambient');
        try { if (!ac) build(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== 'running') ac.resume(); } catch (e) { return Promise.resolve(false); }
        if (buf) return Promise.resolve(true);
        return get().then(b => b && new Promise((ok, ng) => ac.decodeAudioData(b.slice(0), ok, ng))).then(b => { buf = b || null; return !!buf; }).catch(() => false);
      },
      offline(c, b) { build(c); buf = b; test = 1; },
      state: () => ({ ac: ac && ac.state, buf: !!buf, on }),
      warm() { if (ac) this.unlock(); },
      tap(n, pan) { // 4つの着火の音を順に使う。続けて押すと、少しずつ大きく明るくなる
        const k = Math.min(n, 8); off(last, .5);
        last = play('ig' + turn++ % 4, { g: .62 + .03 * k, rate: .97 + .02 * k + Math.random() * .04, pan: pan * .5 });
      },
      charge() { off(hold, .05); hold = play('charge', { g: .75, rate: 1.55 }); },
      full() { play('glow', { g: .5 }); },
      blast(p) {
        off(hold, .12); hold = null; off(last, .3); last = null;
        if (p < .5) { last = play('ig' + turn++ % 4, { g: .85, rate: .92 }); return; }
        play('boom', { g: .6 + .35 * p, rate: 1.08 - .08 * p });
        if (p > .9) play('chime', { g: .5, at: .32 });
      },
      drop() { off(hold, .15); hold = null; },
      sway(v, pan) { const t = ac ? ac.currentTime : 0; if (!buf || v < .35 || t - sw0 < .24) return; sw0 = t; play('sw' + turn++ % 2, { g: Math.min(.6, .2 + v * .2), rate: .92 + Math.min(.35, v * .14), pan }); },
      tick(h, pan, bst, ch) { // 炎の高さに合わせて、燃える音と、はぜる音の大きさを変える
        if (!buf) return;
        if (!on && (h > .03 || ch > .3)) { on = 1; L.r = play('roar', { g: 0, loop: 1 }); L.c = play('crackle', { g: 0, loop: 1 }); if (!L.r || !L.c) { off(L.r, .1); off(L.c, .1); on = 0; } }
        if (!on) return;
        const t = ac.currentTime, m = Math.min(1.2, h);
        L.r.g.gain.setTargetAtTime(.85 * m * (1 + .25 * bst) + .5 * Math.max(0, ch - .35), t, .09);
        L.c.g.gain.setTargetAtTime(.9 * Math.pow(m, .6), t, .12);
        if (L.r.p) L.r.p.pan.setTargetAtTime(pan * .6, t, .1);
      },
      rest() { off(hold, .1); hold = null; last = null; if (on) { off(L.r, .6); off(L.c, 1); on = 0; } clearTimeout(zz); if (ac && ac.suspend) zz = setTimeout(() => { try { ac.suspend(); } catch (e) {} sess('auto'); }, 4500); },
    };
  })();
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 r; uniform float t,pw,ch,ln,bst,rb; uniform vec3 ex; uniform vec4 w; uniform vec3 o0;
float h1(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.5); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*ns(p); p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(11.3,7.7); a*=.5; } return v; }
float fl(vec2 p){ float v=0.,a=.5; for(int i=0;i<3;i++){ v+=a*ns(p); p=p*2.03+vec2(3.1,7.7); a*=.5; } return v; }
void main(){
  float asp=r.x/r.y; vec2 p=vec2(gl_FragCoord.x/r.y-.5*asp,gl_FragCoord.y/r.y);
  vec2 dv=p-w.xy; float dl=length(dv)+1e-4, ring=exp(-pow((dl-w.z*1.25)/(.035+w.z*.05),2.))*w.w; p-=dv/dl*ring*.07;
  float y=p.y, x=p.x-ln*.42*pow(max(y,0.),1.35)-(fl(vec2(y*1.3-t*.55,3.))-.44)*.30*smoothstep(.08,.8,y);
  float h=y/max(pw,.05);
  // 上へ行くほど速く、細く引きのばされる流れ
  vec2 q=vec2(x*5.6,y*2.5-t*2.1);
  vec2 k=vec2(fl(q*.9+vec2(1.7,9.2-t*.3)),fl(q*.9+vec2(8.3,2.8+t*.2)))-.44;
  float n=fb(q+k*2.1), n2=fb(q*vec2(2.1,1.25)+k*3.0+vec2(5.,-t*1.1)), rd=1.-abs(2.*n2-1.);
  float wd=.40*pow(max(0.,1.-h*.86),.72)*(.55+.45*smoothstep(0.,.20,h))+.02, xx=(x+(n-.48)*.34*smoothstep(.02,.45,h))/wd;
  float f=.80-pow(abs(xx),1.5)*.80-h*h*.42+(n-.50)*1.75*smoothstep(-.15,.4,h)+(rd-.70)*.85;
  float g=1.15-y/(.13+.17*fl(vec2(x*7.,t*.9))+.05*pw)+(n-.5)*1.1+(rd-.7)*.5; // 足もとに広がる火
  f=max(f,g*.62*smoothstep(.1,.5,pw)); f*=smoothstep(1.22,.80,h+(n-.5)*.35);
  float bl=exp(-dot(p-o0.xy,p-o0.xy)/(.0005+.0013*ch))*ch; // ためた力の玉
  f=clamp(f,0.,1.16)*(.44+.76*rd)*(1.+.16*bst)*(1.-.18*smoothstep(.25,.0,h)*n2)+bl*1.6;
  vec3 e=mix(ex,2.1+1.6*sin(6.283*(y*.62-t*.30+x*.55+n*.35+vec3(0.,.33,.67)))+vec3(0.,.9,0.),rb); e=max(e,vec3(.62))*mix(1.18,1.,o0.z);
  float fk=f<.66?f:.66+mix(.26,.36,o0.z)*(1.-exp(-(f-.66)/.34)); vec3 c=pow(vec3(fk),e)*1.5+bl*bl*.8;
  float ha=exp(-pow(length((p-vec2(0.,pw*.30))*vec2(1.25,.72))/(.30+.22*pw),2.)); c+=pow(vec3(.34),e)*ha*smoothstep(.02,.4,pw)*(.16+.2*bst)*(.8+.2*ns(vec2(t*5.,1.)));
  c+=pow(vec3(.55),e)*ring*1.3;
  float hb=y/max(pw*1.16,.05), xb=(x-.06*sin(t*.6))/(.36*pow(max(0.,1.-hb*.84),.6)+.03), fbk=.66-xb*xb*.62-hb*hb*.40+(fl(vec2(x*3.6+9.,y*1.8-t*1.25)+k*1.2)-.44)*2.7*smoothstep(-.1,.4,hb);
  fbk=clamp(fbk,0.,.8)*smoothstep(1.2,.7,hb)*smoothstep(.0,.12,pw); c+=pow(vec3(fbk*.74),e)*.8*(1.-smoothstep(.1,.6,f));
  vec2 z0=p-o0.xy; float fr=bst*bst; c+=pow(vec3(.80),e)*fr*(1.5*exp(-abs(z0.x)*7.-abs(z0.y)*150.)+1.1*exp(-abs(z0.y)*13.-abs(z0.x)*190.)+.9*exp(-dot(z0,z0)*130.)); // 光の筋
  // 舞い上がる火の粉
  for(int i=0;i<4;i++){ float s=float(i), sc=9.+s*5.; vec2 z=vec2((p.x-ln*.3*y+(fl(vec2(y*3.-t*.8,s*7.))-.44)*.16)*sc,y*sc*.62-t*(2.3+s*.9)); vec2 id=floor(z), u=fract(z)-.5; float a=h1(id+s*17.);
    if(a>.80-.20*bst-.06*pw){ vec2 o=vec2(h1(id+3.3),h1(id+7.1))-.5; float d=length((u-o*.6)*vec2(1.,.55)); float tw=.55+.45*sin(t*9.+a*60.); c+=pow(vec3(.86),e)*2.2*smoothstep(.085,.0,d)*tw*smoothstep(1.35*pw+.1,.15,y); } }
  
  c=1.-exp(-c*1.45); float al=max(c.r,max(c.g,c.b)); al=max(al,smoothstep(.10,.55,f)*.92*o0.z)*.94; c*=.94; float sc=min(.40,pw*.45)*(1.-.45*clamp(y,0.,1.))*o0.z; gl_FragColor=vec4(c,al+sc*(1.-al));
}`;
  const PV = 'attribute vec4 a;attribute float s;uniform vec2 r;varying float v;varying float q;void main(){gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0.,1.);gl_PointSize=s;v=a.z;q=a.w;}';
  const PF = 'precision mediump float;uniform vec3 ex;uniform float rb;varying float v;varying float q;void main(){float d=length(gl_PointCoord-.5)*2.;float m=smoothstep(1.,.0,d);vec3 e=mix(ex,max(vec3(.75),2.6+2.2*sin(6.283*(q+vec3(0.,.33,.67)))),rb);vec3 c=pow(vec3(clamp(.45+v*.6,0.,1.)),e);gl_FragColor=vec4((c*1.4+pow(max(0.,1.-d*2.2),2.)*v)*m*min(1.,v*2.),m*min(1.,v*2.));}';
  const EX = [[.80, 2.7, 6.5], [6, 2.2, .85], [1.6, 5.5, .85]]; // 赤・青・紫
  const cv = document.createElement('canvas');
  cv.id = 'fireUp';
  cv.hidden = true;
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  let gl = null, pg, pp, U, V, buf, pbuf, raf = 0, last = 0, t0 = 0, res = 1, slow = 0, cnt = 0, days = 0, pal = 0, up = 0, pop = 0, popv = 0, ox = 0, oy = 0, hx = 0, tn = 0, tt = 0, fu = 0, ld = 0, dark = 0, el = null;
  let T = 0, pw = 0, pv = 0, base = 1, ch = 0, ln = 0, lv = 0, bst = 0, rb = 0, sw = [0, 0, 9, 0], dn = null, W = 1, H = 1, P = [];
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.SF_DEMO) console.log(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 's');
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const uni = (p, l) => Object.fromEntries(l.map(n => [n, gl.getUniformLocation(p, n)]));
  const init = () => {
    gl = gl || cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || gl.isContextLost()) return false;
    pg = prog(VS, FS); pp = prog(PV, PF);
    if (!pg || !pp) return false;
    U = uni(pg, ['r', 't', 'pw', 'ch', 'ln', 'bst', 'rb', 'ex', 'w', 'o0']); V = uni(pp, ['r', 'ex', 'rb']);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    pbuf = gl.createBuffer();
    gl.enableVertexAttribArray(0);
    return true;
  };
  const still = () => reduceMotion() || document.documentElement.getAttribute('data-motion') === 'off';
  const draw = () => {
    W = innerWidth; H = innerHeight;
    const w = Math.round(W * res), h = Math.round(H * res);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND); gl.useProgram(pg);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U.r, w, h); gl.uniform1f(U.t, T); gl.uniform1f(U.pw, Math.max(.02, pw)); gl.uniform1f(U.ch, ch); gl.uniform1f(U.ln, ln); gl.uniform1f(U.bst, Math.min(1.4, bst)); gl.uniform1f(U.rb, Math.min(1, rb));
    gl.uniform3fv(U.ex, EX[pal]); gl.uniform4fv(U.w, sw); gl.uniform3f(U.o0, (ox - W / 2) / H, 1 - oy / H, dark);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!P.length) return;
    const Q = 8, d = new Float32Array(P.length * 5 * Q);
    P.forEach((o, i) => {
      const f = o.l / o.m;
      for (let q = 0; q < Q; q++) { const a = (i * Q + q) * 5; d[a] = o.x - o.vx * .0055 * q; d[a + 1] = o.y - o.vy * .0055 * q; d[a + 2] = Math.max(0, f * (1 - q * .12)); d[a + 3] = o.h; d[a + 4] = o.s * res * (.35 + .65 * f) * (1 - q * .09); }
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pp);
    gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.uniform2f(V.r, W, H); gl.uniform3fv(V.ex, EX[pal]); gl.uniform1f(V.rb, Math.min(1, rb));
    gl.drawArrays(gl.POINTS, 0, P.length * Q);
  };
  const spark = (x, y, n, v) => {
    for (let i = 0; i < n && P.length < 520; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * (v > 700 ? 2.2 : 5.2), s = v * (.25 + Math.random() * .75), m = .7 + Math.random() * 1.3;
      P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: m, m, s: 5 + Math.random() * 11, h: Math.random() });
    }
  };
  const step = d => {
    const c0 = ch;
    T = (T + d * (1 + .55 * Math.min(1, bst))) % 900;
    if (dn && !dn.mv && performance.now() - dn.t > 260) ch = Math.min(1, ch + d / 1.25); else if (!dn) ch = Math.max(0, ch - d * 5);
    up = tab === 'dash' ? Math.max(0, up - d * (.20 + up * .22)) : 0;
    pv += ((up * base - pw) * 34 - pv * 7) * d; pw = Math.max(0, Math.min(1.7, pw + pv * d)); // 高さは、ばねで追いかける
    const tl = dn && dn.mv ? Math.max(-1, Math.min(1, (dn.x - dn.x0) / 90)) : 0;
    lv += ((tl - ln) * 55 - lv * 5) * d; ln = Math.max(-1.4, Math.min(1.4, ln + lv * d));
    popv += ((-.34 * ch - pop) * 190 - popv * 11) * d; pop = Math.max(-.6, Math.min(.9, pop + popv * d));
    bst = Math.max(0, bst - d * .9); rb = Math.max(0, rb - d * .5);
    sw[2] += d; sw[3] = Math.max(0, sw[3] - d * 1.5);
    if (ch > .02 && c0 <= .02 && dn) Snd.charge();
    if (ch >= 1 && !fu) { fu = 1; Snd.full(); vib(18); }
    Snd.tick(pw, ln, Math.min(1, bst), dn ? ch : 0);
    if (ch > .1 && dn && Math.random() < .8) { // 火の粉を吸いこむ
      const a = Math.random() * 6.283, R = 110 + Math.random() * 130, x = ox + Math.cos(a) * R, y = oy + Math.sin(a) * R;
      if (P.length < 520) P.push({ x, y, vx: (ox - x) * 2.4, vy: (oy - y) * 2.4, l: .42, m: .42, s: 7, h: Math.random(), z: 1 });
    }
    if (hx > 0) { // ためきった時は、火の粉が渦を巻いて昇る
      hx -= d;
      for (let i = 0; i < 5 && P.length < 520; i++) { const m = 1.1 + Math.random() * .5; P.push({ x: W / 2, y: H + 6 + Math.random() * 30, vx: 0, vy: -H * (.75 + Math.random() * .35), l: m, m, s: 9 + Math.random() * 9, h: Math.random(), a: T * 7 + (i % 2) * Math.PI + Math.random() * .5, r: .10 + Math.random() * .05 }); }
    }
    for (const o of P) {
      if (o.r) { o.l -= d; o.a += 7.5 * d; const x = W * (.5 + ln * .3) + Math.cos(o.a) * W * (o.r + .30 * (1 - o.l / o.m)); o.vx = (x - o.x) / d; if (o.go) o.x = x; else { o.x = x; o.vx = 0; o.go = 1; } o.y += o.vy * d; continue; }
      o.l -= d; o.x += o.vx * d; o.y += o.vy * d;
      if (!o.z) { o.vx += Math.sin(o.y * .021 + T * 3 + o.h * 6) * 260 * d; o.vx *= 1 - 1.1 * d; o.vy += 520 * d; if (o.y > H - 8 && o.vy > 0) { o.y = H - 8; o.vy *= -.42; o.vx *= .8; } }
    }
    P = P.filter(o => o.l > 0);
    if (el && el.isConnected) { el.style.scale = (1 + pop + (ch > .1 ? (Math.random() - .5) * .07 * ch : 0)).toFixed(3); el.style.rotate = (ln * 24).toFixed(1) + 'deg'; }
  };
  const quiet = () => !dn && pw < .012 && up < .01 && !P.length && ch < .01 && Math.abs(ln) < .01 && Math.abs(pop) < .006 && Math.abs(popv) < .05;
  const loop = now => {
    raf = 0;
    if (document.hidden || !pg) return;
    const d = Math.min(.04, (now - last) / 1000); last = now;
    if (++cnt > 20) { slow = slow * .92 + d * .08; if (slow > .027 && res > .5) { res = Math.max(.5, res * .82); slow = .016; cnt = 0; } } // 重い端末では、細かさを下げて動きをなめらかに保つ
    step(d);
    if (quiet()) { Snd.rest(); cv.hidden = true; cv.width = cv.height = 1; pw = pv = 0; if (el) el.style.scale = el.style.rotate = ''; return; } // 静まったら止める
    draw();
    raf = requestAnimationFrame(loop);
  };
  const run = () => { if (raf || cv.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); };
  const wake = b => {
    if (still() || !(gl && pg && !gl.isContextLost() || init())) return false;
    el = b.querySelector('.fl-gl');
    const r = (el || b).getBoundingClientRect(), n = days = parseInt(FLP.n ?? b.querySelector('b').textContent, 10) || 0;
    W = innerWidth; H = innerHeight; ox = r.left + r.width / 2; oy = r.top + r.height * .68;
    pal = n >= 30 ? 2 : n >= 7 ? 1 : 0; base = n < 7 ? .85 : n < 30 ? .95 : n < 100 ? 1.05 : 1.2;
    dark = curTheme() === 'dark' || (curTheme() === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 1 : 0;
    if (cv.hidden) { cv.hidden = false; res = 1; cnt = 0; slow = .016; sw = [0, .1, 9, 0]; rb = 0; }
    run();
    return true;
  };
  const burst = p => { // p: 0=軽く押した / 1=ためきった
    sw = [(ox - W / 2) / H, 1 - oy / H, 0, .55 + .6 * p]; bst = Math.max(bst, .5 + .9 * p); popv += 5 + 7 * p;
    spark(ox, oy, 24 + Math.round(230 * p), 380 + 800 * p);
    if (days > 0) up = p > .12 ? Math.max(up, .55 + .85 * p) : Math.min(1.15, Math.max(up, .30) + .16); // 続けて押すほど高く
    if (p > .9) rb = 2.6;
    vib(p > .4 ? [30, 40, 60] : 10);
    const now = performance.now(), pan = (ox / W - .5) * .8;
    tn = p > .12 || now - tt > 1500 ? 0 : tn + 1; tt = now;
    if (p > .9) hx = 1.1;
    Snd.unlock().then(ok => { if (!ok || performance.now() - now > 700) return; if (p > .12) Snd.blast(p); else Snd.tap(days > 0 ? tn : 0, pan); });
  };
  const hero = $('#hero');
  hero.addEventListener('pointerdown', e => {
    const b = e.target.closest('.hw-streak');
    if (!b || !wake(b)) return;
    dn = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), mv: 0 }; ld = performance.now(); fu = 0; Snd.warm();
    try { b.setPointerCapture(e.pointerId); } catch (x) {}
  });
  hero.addEventListener('pointermove', e => {
    if (!dn || e.pointerId !== dn.id) return;
    const v = Math.abs(e.clientX - dn.x) / Math.max(4, performance.now() - ld); ld = performance.now(); dn.x = e.clientX;
    if (!dn.mv && ch < .12 && Math.abs(dn.x - dn.x0) > 10) { dn.mv = 1; if (days > 0) up = Math.max(up, .34); }
    if (dn.mv) { if (days > 0) up = Math.max(up, .30); spark(e.clientX, e.clientY, 1, 160); Snd.sway(v, Math.max(-1, Math.min(1, ln))); }
  });
  hero.addEventListener('pointerup', e => {
    if (!dn || e.pointerId !== dn.id) return;
    const o = dn, c = ch; dn = null;
    if (!o.mv) burst(c > .12 ? c : 0); else { Snd.drop(); Snd.unlock(); }
    ch = 0;
  });
  hero.addEventListener('pointercancel', () => { dn = null; Snd.drop(); });
  hero.addEventListener('click', e => { if (e.target.closest('.hw-streak') && !still()) Snd.unlock(); });
  hero.addEventListener('contextmenu', e => { if (e.target.closest('.hw-streak')) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { dn = null; if (document.hidden) Snd.rest(); run(); });
  setTimeout(Snd.get, 4000); // 初めて触った時にすぐ鳴るように、先に読んでおく
  if (window.SF_DEMO) window.fireSnd = Snd;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pg = null; cv.hidden = true; });
}
{
  /* 予定：日付を左に大きく1行で。前後へは、右の矢印か、中身を横になぞって動く */
  const head = f => function () {
    const t = document.createElement('template');
    t.innerHTML = f.apply(this, arguments);
    const nav = t.content.querySelector('.sc-nav'), ttl = nav && nav.querySelector('.sc-ttl');
    if (ttl) {
      const b = ttl.querySelector('b'), sm = ttl.querySelector('small');
      b.textContent = b.textContent.replace(/（.）/g, '');
      if (ttl.disabled) sm.remove(); // 今の週・月・年にいる時は、何も出さない
      nav.prepend(ttl);
    }
    return t.innerHTML;
  };
  rSchWeek = head(rSchWeek); rSchMonth = head(rSchMonth); rSchYear = head(rSchYear);
  const box = $('#schBody');
  let x = null, y = 0;
  box.addEventListener('touchstart', e => {
    const p = e.touches[0];
    x = e.touches.length === 1 && p.clientX > 24 && !e.target.closest('.swr') ? p.clientX : null; y = p.clientY;
  }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x === null) return;
    const p = e.changedTouches[0], dx = p.clientX - x, dy = p.clientY - y;
    x = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    const b = box.querySelectorAll('.sc-nav .ib')[dx < 0 ? 1 : 0];
    if (b) { e.preventDefault(); b.click(); }
  });
  box.addEventListener('click', e => { // 動いた向きから、中身が入ってくる
    const b = e.target.closest('.sc-nav .ib');
    if (!b || document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const d = +b.dataset.id;
    setTimeout(() => {
      const c = box.querySelector('.sc-week, .pk-grid, .sc-year');
      if (c) c.animate([{ transform: `translateX(${d * 28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  });
  box.addEventListener('touchcancel', () => { x = null; });
}
{
  /* 設定の通知：オンの時だけ時刻とテストを出す。ホーム画面のアプリとして使っている時は、追加のしかたを出さない */
  const prev = rApp, page = $('#ms-app'), info = $('#notifInfo');
  page.querySelector('.tgl .mut').remove();
  page.querySelector('.fl > span').textContent = '時刻';
  page.querySelector('[data-act="ntest"]').textContent = 'テスト通知を送る';
  info.previousElementSibling.after(info);
  rApp = function () {
    prev.apply(this, arguments);
    const on = !!nGet().on;
    page.classList.toggle('nt-off', !on);
    page.classList.toggle('nt-home', !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone));
    if (/開いている間だけ/.test(info.textContent)) info.textContent = 'アプリを開いている間だけ届きます。';
  };
  rApp();
}
{
  /* 画面の中のお知らせ：どの画面でも、題のすぐ下に上から出す。印で「できた」と「できない」を分け、長い文は長く出す */
  const OK = '<path d="m5 12.5 4.5 4.5L19 7.5"/>', NG = '<path d="M12 6v7.5M12 17.6v.1"/>', BELL = '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5ZM10.3 20.5a2 2 0 0 0 3.4 0"/>';
  const t = $('#toast'), prev = toast;
  let bye = 0, go = null;
  const kind = m => /しました/.test(m) ? 'ok' : /中…$|やる問題はありません/.test(m) ? '' : /ません|でした|ください|必要です|までです/.test(m) ? 'ng' : 'ok';
  const close = () => {
    clearTimeout(tT);
    clearTimeout(bye);
    if (t.hidden) return;
    t.classList.add('bye');
    bye = setTimeout(() => { t.hidden = true; t.classList.remove('bye'); undoFn = null; go = null; }, 200);
  };
  const put = (k, html, ms) => {
    clearTimeout(tT);
    clearTimeout(bye);
    t.classList.remove('bye');
    t.classList.toggle('ng', k === 'ng');
    t.innerHTML = (k ? `<svg class="tn-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${k === 'ok' ? OK : k === 'ng' ? NG : BELL}</svg>` : '') + html;
    tT = setTimeout(close, ms);
  };
  toast = function (msg, undo) {
    prev(msg, undo);
    if (t.hidden) return;
    go = null;
    put(kind(String(msg)), `<span>${esc(msg)}</span>`, Math.min(6000, 1600 + String(msg).length * 70));
  };
  /* 時刻の知らせとタイマー：題と中身を2行で出し、押すとその画面へ動く */
  notice = function (title, body, to) {
    prev(title);
    if (t.hidden) return;
    go = to;
    put('bell', `<span><b>${esc(title)}</b>${body ? `<small>${esc(body)}</small>` : ''}</span>`, 8000);
  };
  let y0 = 0;
  t.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  t.addEventListener('touchmove', e => { if (e.touches[0].clientY - y0 < -10) close(); }, { passive: true });
  t.addEventListener('click', () => { const g = go; close(); if (g) notifGo(g); });
}
{
  /* 検索：科目の段と入れかわりに出す。× で検索をやめて、元の段に戻る */
  const inp = $('#qIn'), name = () => { inp.placeholder = `${sub(sid).name}から探す`; };
  const t0 = A.qtoggle;
  A.qtoggle = function () { name(); return t0.apply(this, arguments); };
  A.qclr = () => {
    qTxt = '';
    inp.value = '';
    inp.blur();
    $('#qBar').dataset.open = '0';
    render();
  };
  $('#qClr').setAttribute('aria-label', '検索をやめる');
}
/* レポート：今週のグラフの、棒の上の数字を「時間:分」にする（210 → 3:30） */
{
  const old = rTmWeek;
  rTmWeek = function () {
    old();
    document.querySelectorAll('#tmWeek .rp-bars em').forEach(e => {
      const m = +e.textContent;
      if (m > 0) e.textContent = Math.floor(m / 60) + ':' + String(Math.round(m % 60)).padStart(2, '0');
    });
  };
}
/* 予定（週）：今週の過ぎた日を1行にまとめる。押すと、その場で開く */
{
  const old = rSchWeek;
  let open = false;
  rSchWeek = function () {
    const t = document.createElement('template');
    t.innerHTML = old();
    const td = t.content.querySelector('.sc-week .sc-day.td');
    if (!td) return t.innerHTML;
    const past = [...t.content.querySelectorAll('.sc-week .sc-day')].filter(e => e.querySelector('.sc-dh').dataset.id < TD);
    if (past.length < 2) return t.innerHTML;
    const day = e => e.querySelector('.sc-dh').dataset.id, a = day(past[0]), z = day(past[past.length - 1]);
    const n = S.items.reduce((s, i) => s + new Set(i.hist.filter(h => h.d >= a && h.d <= z).map(h => h.d)).size, 0);
    if (!open) past.forEach(e => e.remove());
    t.content.querySelector('.sc-week').insertAdjacentHTML('afterbegin', `<button type="button" class="wp-b" data-act="wpast" aria-expanded="${open}"><b>${+a.slice(8)}〜${+z.slice(8)}日</b><span>解いた問題 ${n}問</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`);
    return t.innerHTML;
  };
  A.wpast = () => { open = !open; render(); };
}
/* 設定の目標：1日の目標問題数を1行にし、押したらホイールで選ぶ。決定で保存する */
{
  const card = $('#dgIn').closest('.card'), old = rMenu, unit = n => n ? `${n}問` : 'なし';
  card.className = 'dg-c';
  card.innerHTML = '<button type="button" class="dg-l" data-act="dgpick"><span>1日の目標問題数</span><b></b></button>';
  const draw = () => { card.querySelector('b').textContent = unit(S.dailyGoal); };
  rMenu = function () { old(); draw(); };
  A.dgpick = () => {
    const v = S.dailyGoal || 0, list = Array.from({ length: Math.max(50, v) + 1 }, (_, k) => k);
    PK.el = null;
    PKX = n => {
      if (n === (S.dailyGoal || 0)) return;
      S.dailyGoal = n;
      commit();
      draw();
    };
    $('#pkTtl').textContent = '1日の目標問題数';
    $('#pkBody').innerHTML = owlHtml('1日の目標問題数') + '<div class="whl-btns one"><button type="button" class="btn p" data-act="pkowl">決定</button></div>';
    openD('dPk');
    owlInit($('#pkBody .owl-col'), list.map(unit), v);
  };
  draw();
}
/* 設定の音：鳴らすかどうかを先に置き、オンの時だけ音を並べる。振動の命令が無い端末（iPhone）では、振動を出さない */
{
  const page = $('#ms-snd'), card = $('#sndList').closest('.card'), old = rMenu, noVib = !navigator.vibrate;
  card.prepend($('#tmSw-snd').closest('.tgl'));
  card.querySelector(':scope > b').remove();
  card.querySelector('.tgl b').textContent = 'タイマーの終わりの音';
  card.querySelectorAll(':scope > .mut').forEach(e => e.remove());
  if (noVib) {
    $('#hapSw').closest('.card').hidden = true;
    page.classList.add('sl-iph');
    SECT_TITLES.snd = '音';
    $('#msSubSnd').previousElementSibling.textContent = '音';
  }
  const draw = () => {
    const on = !!stOpt().snd, name = (TM_SNDS.find(x => x[0] === tmSndId()) || TM_SNDS[0])[1];
    $('#sndList').hidden = !on;
    $('#msSubSnd').textContent = (on ? name : noVib ? 'オフ' : '音オフ') + (noVib ? '' : `・振動${S.feat.haptic !== false ? 'オン' : 'オフ'}`);
  };
  rMenu = function () { old(); draw(); };
  const opt = A.tmopt;
  A.tmopt = (k, b) => { opt(k, b); if (k === 'snd') draw(); };
  draw();
}
/* 最近の操作：A・B・C を付けた時は、どの章かを先に出す */
{
  const old = grade;
  grade = function (id, g) {
    const top = UNDO[0], it = S.items.find(x => x.id === id);
    old(id, g);
    if (it && UNDO[0] && UNDO[0] !== top) UNDO[0].who = { lb: it.label, g };
  };
  rUndoList = function () {
    const list = UNDO.filter(u => u.pid === R.active);
    $('#undoList').innerHTML = list.map(u => `<div class="un-r"><span><b>${esc(u.who ? u.who.lb || '（名前なし）' : u.msg)}</b><small>${u.who ? `<i class="hg${u.who.g}">${u.who.g}</i>を記録・` : ''}${agoTxt(u.at)}</small></span><button type="button" data-act="undoone" data-id="${UNDO.indexOf(u)}" aria-label="${esc(u.who ? u.who.lb : u.msg)}を取り消す">戻す</button></div>`).join('') || '<div class="empty">元に戻せる操作はありません</div>';
  };
}
/* 設定の科目とアカウント：追加の欄は、一覧の下の「＋ …を追加」を押した時だけ出す（目標の画面と同じ形） */
for (const [form, list, name] of [['#sF2', '#subjList2', '科目'], ['#acF', '#acList', 'アカウント']]) {
  const f = $(form), box = $(list), d = document.createElement('details');
  d.className = 'ad-new';
  d.innerHTML = `<summary>＋ ${name}を追加</summary>`;
  box.after(d);
  d.append(f);
  new MutationObserver(() => { if (d.open && !f.querySelector('input').value) d.open = false; }).observe(box, { childList: true }); // 追加し終えたら、閉じる
}
$('#ms-subj > .swr-hint').textContent = '左へスワイプで削除できます。';
/* 問題を追加：先に出来を選び、解いた時だけ日付とミスの札を出す */
$('#addF .addx-mode').after($('#addF .agr'));
/* 予定（週）：「ほか◯問」を押すと、その場で残りの章も出す。残りが1問だけなら、初めから出す */
{
  const old = rSchWeek, open = new Set();
  rSchWeek = function () {
    const t = document.createElement('template');
    t.innerHTML = old();
    t.content.querySelectorAll('.sc-day .wn-rev').forEach(box => {
      const more = box.querySelector('small:last-child');
      if (!more || !box.querySelector('span:nth-of-type(4)')) return;
      const d = box.closest('.sc-day').querySelector('.sc-dh').dataset.id;
      const rest = S.items.filter(i => !i.done && !isFresh(i) && (d === TD ? isDue(i) : i.next === d)).sort(byNext).slice(4);
      more.remove();
      if (rest.length === 1 || open.has(d)) box.insertAdjacentHTML('beforeend', rest.map(i => `<span><i style="background:${esc(sub(i.sid).color)}"></i>${esc(i.label)}</span>`).join(''));
      if (rest.length > 1) box.insertAdjacentHTML('afterend', `<button type="button" class="wa-b" data-act="wkall" data-id="${d}" aria-expanded="${open.has(d)}">${open.has(d) ? 'たたむ' : `ほか${rest.length}問`}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`);
    });
    return t.innerHTML;
  };
  A.wkall = d => { if (!open.delete(d)) open.add(d); render(); };
}
/* 進捗表の表：右端は、次にいつやるかだけを出す。まだ解いていない章には、日付ではなく「未実施」と出す */
{
  const old = table;
  table = function (L, iv) {
    const t = document.createElement('table');
    t.innerHTML = old(L, iv);
    const rows = t.tBodies[0].rows;
    if (!L.length || rows.length !== L.length) return t.innerHTML;
    const hd = t.tHead.rows[0].cells;
    hd[hd.length - 2].textContent = '次回';
    L.forEach((i, k) => {
      if (i.done) return;
      const c = rows[k].cells, x = c[c.length - 2];
      x.innerHTML = isFresh(i) ? '<small class="tn-f">未実施</small>' : `<b class="${isDue(i) ? 'tn-t' : ''}">${isDue(i) ? '今日' : md(i.next)}</b><small class="tn-s">段階${i.stage}</small>`;
    });
    return t.innerHTML;
  };
}
/* 手で記録する時：いま終わった勉強とみて、始めた時刻をさかのぼって入れる。0時をまたぐ時は、日付も前の日にする。
   自分で選んだ時刻と日付は動かさない（日付を選んでいない時だけ、先の時刻なら前の日とみる） */
{
  const now = () => fmtHM(Date.now()), back = m => fmtHM(Date.now() - m * 60000), day = at => at > now() ? addD(TD, -1) : TD;
  const put = (el, v) => { if (el && el.value !== v) el.value = v; };
  /* 記録する → 後から手で記録する */
  let mAt = true, mD = true;
  const man = force => {
    const el = $('#tmManAt'), dt = el && el.closest('.tm-dt');
    if (!tmMan.at) mAt = true;
    if (!tmMan.d) mD = true;
    if (!el || (dt.hidden && !force)) return;
    if (mAt) tmMan.at = back(WH.man.v);
    if (mD) tmMan.d = day(tmMan.at);
    put(el, tmMan.at);
    put($('#tmManD'), tmMan.d);
  };
  const line = () => {
    const l = $('.tq-dt span'), m = WH.man.v, at = back(m);
    if (!l) return;
    const t = m ? `${day(at) === TD ? '' : '昨日の '}${at}〜${now()}` : 'いま終わった勉強';
    if (l.textContent !== t) l.textContent = t;
  };
  const main = rTmMain, ch = whlChanged, rec = A.tmmanrec;
  const names = () => { for (const id of ['#tmManAt', '#stAt']) { const s = $(id) && $(id).closest('.fl').querySelector('span'); if (s && s.textContent !== '始めた時刻') s.textContent = '始めた時刻'; } };
  rTmMain = function (run) { main(run); names(); man(); line(); };
  A.tmmanrec = () => { if (WH.man.v) man(true); rec(); };
  /* 記録を足す */
  let sAt = false, sD = false;
  const st = () => {
    if (!$('#dStudy').open || stEdId) return;
    if (sAt) put($('#stAt'), back(WH.ed.v));
    if (sD) put($('#stDate'), day($('#stAt').value));
  };
  const open = openStudy, save = A.stsave;
  openStudy = function (id, f) {
    open(id, f);
    sAt = !stEdId && !(f && f.at);
    sD = !stEdId && !(f && f.d !== TD);
    if (sAt) V41.stAuto = false;
    st();
    if (!f) stWas = JSON.stringify(stForm());
  };
  A.stsave = () => { st(); save(); };
  whlChanged = function (k) { ch(k); if (k === 'man') { man(); line(); } if (k === 'ed') st(); };
  document.addEventListener('input', e => {
    const id = e.target && e.target.id;
    if (id === 'tmManAt') { mAt = false; man(); }
    if (id === 'tmManD') mD = false;
    if (id === 'stAt') { sAt = false; st(); }
    if (id === 'stDate') sD = false;
  });
  setInterval(() => { man(); line(); st(); }, 1000);
  names();
}
/* 試験の編集：1行ずつにし、まだ入れていない所は「未定」と薄く出す */
{
  const box = $('#goalList'), fix = () => box.querySelectorAll('.gl-ed .pkb-t').forEach(e => {
    const none = ['--:--', '日付を選ぶ', '未定'].includes(e.textContent);
    if (none && e.textContent !== '未定') e.textContent = '未定';
    if (e.classList.contains('gl-no') !== none) e.classList.toggle('gl-no', none);
  });
  new MutationObserver(fix).observe(box, { childList: true, subtree: true, characterData: true });
  fix();
}
/* レポート：今週は途中なので、先週の同じ曜日・同じ時刻までと比べる。過ぎた週は7日間どうしで比べる */
{
  const old = rTmWeek;
  rTmWeek = function () {
    old();
    const c = $('#tmWeek .rp-cmp');
    if (!c || tmWk) return;
    const all = (S.study || []).filter(x => anaSid === 'all' || x.sid === anaSid), mon = addD(TD, -((dow(TD) + 6) % 7)), same = addD(TD, -7), now = fmtHM(Date.now());
    const n = studySum(all.filter(x => x.d >= mon && x.d <= TD)), p = studySum(all.filter(x => x.d >= addD(mon, -7) && (x.d < same || (x.d === same && (!x.st || x.st <= now))))), diff = n - p;
    c.className = 'rp-cmp' + (diff ? diff > 0 ? ' up' : ' dn' : '');
    c.innerHTML = diff ? `${diff > 0 ? RP_AR.up : RP_AR.dn}先週の今ごろより ${fmtMin(Math.abs(diff))}` : '先週の今ごろと同じ';
  };
}
/* 進捗表の「今日」：20問に絞った日は、ホームと同じ20問だけを並べ、残りは下の1行で出す。検索中は絞らない */
{
  let keep = null;
  const hit = matchFltRule, meta = lMetaHtml, empty = emptyText, rev = rRev, go = A.godue, cnt = dueOfSubj;
  matchFltRule = (i, rule) => rule === 'due' && keep ? keep.has(i.id) : hit(i, rule);
  dueOfSubj = id => { // 科目を選ぶ所の「今日◯問」
    const k = keep || (findWords().length ? null : focusKeep());
    return k ? S.items.filter(i => i.sid === id && k.has(i.id)).length : cnt(id);
  };
  lMetaHtml = (scope, L) => {
    const h = meta(scope, L);
    return keep && curFltObj().rule === 'due' ? h.replace(/残り<b>\d+/, `残り<b>${scope.filter(i => keep.has(i.id)).length}`) : h;
  };
  emptyText = function () { // 残りの科目の数も、先に解く分だけで数える
    const all = S.items, k = keep;
    if (!k) return empty();
    S.items = all.filter(i => !isDue(i) || k.has(i.id));
    try { return empty(); } finally { S.items = all; }
  };
  rRev = function () {
    keep = findWords().length ? null : focusKeep();
    try { rev.apply(this, arguments); } finally {
      if (keep && $('#fbMiniN')) $('#fbMiniN').textContent = dueOfSubj(sid);
      const n = keep && curFltObj().rule === 'due' ? S.items.filter(i => i.sid === sid && isDue(i) && !keep.has(i.id)).length : 0;
      let b = $('#foMore');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'foMore'; b.className = 'td-more'; b.dataset.act = 'focusoff'; $('#tblWrap').after(b); }
      b.hidden = !n;
      b.textContent = `ほか${n}問も表示`;
      keep = null;
    }
  };
  A.godue = function () { // 先に解く分が残っている科目から開く
    go.apply(this, arguments);
    const k = focusKeep(), at = k && S.subj.find(s => S.items.some(i => i.sid === s.id && k.has(i.id)));
    if (at && at.id !== sid) { sid = at.id; render(); }
  };
}
/* 今日：問題が多い日の案内の枠をなくし、「20問に絞る」「数日に分ける」を復習の行のすぐ下に置く */
{
  const dash = rDash, bnr = rBanners;
  const put = () => {
    const old = document.querySelector('#dashBnr [data-act="spopen"]')?.closest('.bnr'), row = document.querySelector('#hero .hz-l[data-act="godue"]');
    if (!row) return; // 復習の行がない時は、今の案内のまま
    const box = $('#dashBnr'), many = old && S.items.filter(isDue).length >= 30 && !focusOn();
    let a = $('#hero .hz-a');
    if (!old) { if (a) a.remove(); return; }
    old.remove();
    box.hidden = !box.children.length;
    if (!a) { a = document.createElement('div'); a.className = 'hz-a'; row.after(a); }
    a.innerHTML = `${many ? '<button type="button" data-act="focuson">20問に絞る</button>' : ''}<button type="button" data-act="spopen">数日に分ける</button>`;
  };
  rBanners = function () { bnr.apply(this, arguments); put(); };
  rDash = function () { dash.apply(this, arguments); rBanners(); };
}
/* 予定の月：月末の空いたますに、来月の初めの日もうすく出す。今日がいちばん下の段の時は、次の週も出す */
{
  const old = rSchMonth, day = A.cday;
  rSchMonth = function () {
    const t = document.createElement('template');
    t.innerHTML = old();
    const g = t.content.querySelector('.pk-grid');
    if (!g) return t.innerHTML;
    const y = calY, m = calM, days = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const last = `${y}-${p2(m)}-${p2(days)}`, used = off + days, end = Math.ceil(used / 7) * 7;
    const more = TD <= last && dd(TD, last) < (used - 1) % 7 + 1 ? 7 : 0; // 今日が、その月のいちばん下の段
    const due = new Map();
    for (const i of S.items) if (!i.done && !isFresh(i) && i.next) due.set(i.next, (due.get(i.next) || 0) + 1);
    [...g.children].slice(used).forEach(c => c.remove());
    for (let k = 1; k <= end + more - used; k++) {
      const iso = addD(last, k), n = iso >= TD ? due.get(iso) || 0 : 0;
      const ex = S.goals.some(x => x.date === iso), ev = !ex && S.ev.some(x => x.date === iso), mk = ex ? '試験' : ev ? '予定' : '';
      g.insertAdjacentHTML('beforeend', `<button type="button" class="pk-d sc-d nm" data-act="cday" data-id="${iso}"${n ? ` data-n="${n}" style="--n:${Math.min(n, 6)}"` : ''} aria-label="${md(iso)}${mk ? '・' + mk : ''}${n ? `・復習${n}問` : ''}">${k === 1 ? md(iso) : +iso.slice(8)}<span class="sc-dots"></span>${mk ? `<span class="mk ${ex ? 'ex' : ''}">${mk}</span>` : ''}</button>`);
    }
    return t.innerHTML;
  };
  A.cday = function (id) { // 来月の日を押したら、その月に移って選ぶ
    if (isISO(id)) { calY = +id.slice(0, 4); calM = +id.slice(5, 7); }
    return day.apply(this, arguments);
  };
}
tmSig = '';
render();
