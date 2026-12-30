'use strict';
/* ==========================================================================
   1. ユーティリティ ＆ SVGアイコン定義（絵文字ゼロ）
   ========================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => isoOf(new Date());
const isISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && (() => {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getMonth() === m - 1 && t.getDate() === d;
})();
const addD = (s, n) => {
  const [y, m, d] = s.split('-').map(Number);
  return isoOf(new Date(y, m - 1, d + (+n || 0)));
};
const dd = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5);
const md = s => {
  if (!isISO(s)) return s || '-';
  const [, m, d] = s.split('-');
  return `${+m}/${+d}`;
};
const dow = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DN = ['日', '月', '火', '水', '木', '金', '土'], ORDER = [1, 2, 3, 4, 5, 6, 0];
const DEF_IV = { s1: 1, s2: 3, s3: 7, s4: 14, s5: 30, c: 1 }, IVK = ['s1', 's2', 's3', 's4', 's5', 'c'];
const SUBJ_COLORS = ['#3b6ef5', '#1f9d6b', '#e0663a', '#9b59e6', '#0e9cad', '#c58a00', '#d9467f', '#6366f1', '#dc2626', '#65a30d', '#8b5e3c', '#64748b'];
const SUBJ_COLOR_NAMES = ['ブルー', 'グリーン', 'オレンジ', 'パープル', 'ティール', 'ゴールド', 'ピンク', 'インディゴ', 'レッド', 'ライム', 'ブラウン', 'グレー'];
const DEF_FLTS = [
  { id: 'all', label: 'すべて', rule: 'all', bdg: 'num', on: true },
  { id: 'due', label: '今日', rule: 'due', bdg: 'warn', on: true },
  { id: 'weak', label: 'B・C', rule: 'weak', bdg: 'num', on: true },
  { id: 'done', label: '完了', rule: 'done', bdg: 'num', on: true }
];
const FLT_RULES = [
  ['all', 'すべて（全問題）'],
  ['active', '進行中（完了以外）'],
  ['due', '今日やる問題'],
  ['weak', '直近が B・C'],
  ['c_only', '直近が C のみ'],
  ['b_only', '直近が B のみ'],
  ['a_only', '直近が A のみ'],
  ['unstarted', '未実施（初回待ち）'],
  ['st1_2', '段階 1〜2'],
  ['st3_4', '段階 3〜4'],
  ['st5', '段階 5（毎月周期）'],
  ['done', '完了のみ']
];
const FLT_BDGS = [
  ['num', '数字のみ'],
  ['warn', '赤バッジ強調'],
  ['none', '件数非表示']
];
const LS = 'studyflow_v9', LS_V8 = 'studyflow_v8', LS_V7 = 'studyflow_v7', LS_TH = 'sf_theme', LS_VIEW = 'sf_view';
const ACCOUNTS_INDEX_KEY_V7 = 'studyflow_accounts_index_v7', ACCOUNT_DATA_PREFIX_V7 = 'studyflow_acct_data_v7_';
const LEGACY_KEYS = ['studyflow_persistent_v6', 'studyflow_landscape_v5', 'studyflow_clean_schedule_v4'];

const mq = matchMedia('(max-width: 1100px)');
const mob = () => mq.matches;
const nd = d => d === 1 ? '翌日' : d === 3 ? '3日後' : d === 7 ? '1週間後' : d === 14 ? '2週間後' : d === 30 ? '1ヶ月後' : `${d}日後`;
const safeName = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60);

const SVG = {
  check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="ck-p" pathLength="1" d="m5 12.5 4.5 4.5L19 7"/></svg>',
  undo: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h10a5 5 0 0 1 0 10H7"/><path d="M8 5 4 9l4 4"/></svg>',
  edit: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  sync: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20.5V16h-4.5"/></svg>',
  flag: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v18"/><path d="M5 4h12l-2.5 4.5L17 13H5"/></svg>',
  x: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  tune: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  up: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
  down: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  timer: '<svg class="ic" style="width:13px;height:13px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>'
};
const fmtSec = s => {
  s = Math.max(0, Math.round(+s || 0));
  return `${Math.floor(s / 60)}:${p2(s % 60)}`;
};

/* 目標試験の、空でもよい項目。入っている時だけ持つので、前からの記録はそのまま */
const isHM = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s), hmS = s => s.replace(/^0/, '');
const goalEx = x => ({ ...(isHM(x.t) ? { t: x.t } : {}), ...(isISO(x.ap) ? { ap: x.ap } : {}), ...(x.apd === true ? { apd: true } : {}) });
function fixD(v) {
  const s = String(v ?? '').trim().replace(/[年月.]/g, '/').replace(/日/g, '').replace(/\//g, '-');
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const r = `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
    return isISO(r) ? r : '';
  }
  m = s.match(/^(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const y = new Date().getFullYear();
    let r = `${y}-${p2(m[1])}-${p2(m[2])}`;
    if (!isISO(r)) return '';
    if (dd(today(), r) > 62) r = `${y - 1}-${p2(m[1])}-${p2(m[2])}`;
    return isISO(r) ? r : '';
  }
  return '';
}
const sortH = h => h.map((x, k) => [x, k]).sort((a, b) => a[0].d.localeCompare(b[0].d) || a[1] - b[1]).map(x => x[0]);

/* ==========================================================================
   2. 復習スケジュール計算 ＆ 当日未実施分の自動1日繰り越し
      - 復習予定日当日にやらなかった場合、自動的に1日ずつ後ろ（当日）へズレる
      - 1回目＝初回実施日 → 問答無用で翌日(s1日後)に2回目 (stage: 1)
      - 翌日の2回目: A・Bなら段階2へ進み、s2日後(3日後)
      - 3回目以降 A: 段階進行 (s2 -> s3 -> s4 -> s5)
      - 6回目(段階5)以降でA: 完了にせず、ずっと1ヶ月(s5日後)周期で繰り返す
      - B: 段階そのまま、s2日後(3日後)に再復習
      - C: 段階を1つ下げて（いちばん下は段階1）、c日後(翌日)に再復習
      - 完了(i.done): ユーザーが「完了」ボタンを押した時のみ完了に切り替わる
   ========================================================================== */
function IV() {
  const v = (S && S.iv) || {};
  const f = k => Math.max(1, Math.min(365, Math.round(+v[k] || DEF_IV[k])));
  return { s1: f('s1'), s2: f('s2'), s3: f('s3'), s4: f('s4'), s5: f('s5'), c: f('c') };
}
function step(stage, d, g, iv) {
  const L = [iv.s1, iv.s2, iv.s3, iv.s4, iv.s5];
  if (!(stage >= 1)) return { stage: 1, next: addD(d, iv.s1) };
  if (g === 'A') {
    const n = Math.min(5, stage + 1);
    return { stage: n, next: addD(d, L[n - 1]) };
  }
  // C：段階を1つ下げて（いちばん下は段階1）、翌日（c日後）にもう一度
  if (g === 'C') return { stage: Math.max(1, Math.min(5, stage) - 1), next: addD(d, iv.c) };
  // B：翌日の2回目（段階1）は段階2へ。以降は段階そのまま。どちらも s2日後
  const st = Math.min(5, Math.max(2, stage));
  return { stage: st, next: addD(d, iv.s2) };
}
function compute(hist, iv, base) {
  const t = today();
  let r = { stage: 0, next: base || t };
  for (const h of hist) r = step(r.stage, h.d, h.g, iv);
  if (r.next && r.next < t) r.next = t;
  return r;
}
function syncOverdueRollover(st) {
  if (!st || !Array.isArray(st.items)) return false;
  const t = today();
  let changed = false;
  for (const i of st.items) {
    if (!i.done && isISO(i.next) && i.next < t) {
      i.next = t;
      changed = true;
    }
  }
  return changed;
}
function stLabel(st, iv, isDone) {
  if (isDone) return '完了';
  iv = iv || IV();
  if (!(st >= 1)) return '初回待ち';
  if (st === 1) return `段階1（${nd(iv.s1)}）`;
  if (st >= 5) return `段階5（${nd(iv.s5)}周期）`;
  return `段階${st}（${nd([0, 0, iv.s2, iv.s3, iv.s4, iv.s5][st])}）`;
}

/* ==========================================================================
   3. データ構造 ＆ 旧バージョンからの完全引き継ぎ
   ========================================================================== */
function blank() {
  return {
    subj: [{ id: 's1', name: 'メイン科目', color: SUBJ_COLORS[0] }],
    items: [],
    sch: [],
    ev: [],
    yp: [],
    goals: [],
    tasks: [],
    guide: [],
    study: [],
    stGoal: 0,
    stOpt: { pf: 25, pb: 5, pl: 15, pn: 4, snd: true, wake: false },
    titles: {},
    iv: { ...DEF_IV },
    cols: 8,
    pori: 'land',
    print: { def: 'grid', last: '', oris: {} },
    sort: 'name',
    flts: DEF_FLTS.map(x => ({ ...x })),
    feat: { count: false, pace: false, streak: false, rest: false, timer: false, week: false, todo: false, haptic: true, dgoal: false, dayrev: false, suggest: false, photo: false, memo: false, bulk: false, swipe: false, reorder: false, undo: false, grad: false, table: false, sched: false, ana: false },
    syncId: '',
    dailyGoal: 0,
    isSample: false,
    upd: 0
  };
}
function sample() {
  const t = today(), now = new Date();
  const ym = k => { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; };
  const mk = (id, sid, label, hd, memo = '', lastSec = 0, done = false, imgs = []) => {
    const hist = hd.map(([o, g]) => ({ d: addD(t, o), g }));
    const r = hist.length ? compute(hist, DEF_IV) : { stage: 0, next: t };
    return { id, sid, label, memo, lastSec, imgs, hist, stage: r.stage, next: r.next, done };
  };
  /* ① 1問ずつ追加した例（数学）：段階・メモ・タイマー・写真・完了・初回待ち */
  const math = [
    mk('m1', 's1', '二次関数の最大・最小', [[-12, 'C'], [-11, 'B'], [-8, 'A'], [-5, 'C']], '計算ミス・場合分け', 330, false, ['sample_img2']),
    mk('m2', 's1', '三角比の相互関係', [[-52, 'B'], [-51, 'A'], [-48, 'A'], [-41, 'A'], [-27, 'A']], '公式を要暗記', 145),
    mk('m3', 's1', '場合の数（順列・組合せ）', [[-10, 'C'], [-9, 'A'], [-6, 'C']], '読解ミス・重複の数え方', 210),
    mk('m4', 's1', '条件付き確率', [[-3, 'B']], '知識不足', 180),
    mk('m5', 's1', '等差数列・等比数列の和', [[-14, 'C'], [-13, 'C'], [-12, 'B'], [-9, 'B'], [0, 'A']], '計算ミス', 260),
    mk('m6', 's1', '微分（接線の方程式）', [[-30, 'B'], [-29, 'A'], [-26, 'A'], [-19, 'A']], '', 120, true),
    mk('m7', 's1', 'ベクトルの内積', [], '', 0)
  ];
  /* ② 連番一括（前に文字つき）で追加した例：英語 Unit 1〜Unit 6 */
  const engP = [[[-25, 'A'], [-24, 'A'], [-21, 'B'], [-18, 'A']], [[-16, 'C'], [-15, 'B'], [-12, 'A']], [[-8, 'B'], [-7, 'C']], [[-4, 'A'], [-3, 'A']], [[-1, 'C']], []];
  const engM = ['', '単語を要暗記', '読解ミス・時間切れ', '', '知識不足', ''];
  const eng = engP.map((p, k) => mk('e' + (k + 1), 's2', `Unit ${k + 1}`, p, engM[k], [180, 220, 310, 160, 280, 0][k]));
  /* ③ 連番一括（数字）で追加した例：情報 問1〜問12 */
  const pat = [
    [[-40, 'B'], [-39, 'A'], [-36, 'A'], [-29, 'A'], [-15, 'A']],
    [[-30, 'A'], [-29, 'A'], [-26, 'B'], [-19, 'A']],
    [[-21, 'C'], [-20, 'C'], [-19, 'B'], [-16, 'A'], [-9, 'C']],
    [[-12, 'B'], [-11, 'A'], [0, 'A']],
    [[-9, 'C'], [-8, 'A']],
    [[-6, 'A'], [-5, 'A'], [-2, 'A']],
    [[-3, 'B'], [0, 'B']],
    [[-2, 'C']],
    [[-1, 'A']],
    [[-18, 'A'], [-17, 'A'], [-14, 'A'], [-7, 'A']],
    [], []
  ];
  const memo3 = ['', '', '計算ミス・2進数の変換', '', '時間切れ', '', '読解ミス', '知識不足', '', '', '', ''];
  const sec3 = [90, 75, 240, 130, 300, 80, 150, 200, 60, 70, 0, 0];
  const info = pat.map((p, k) => mk('i' + (k + 1), 's3', `問${k + 1}`, p, memo3[k], sec3[k]));
  /* ④ 社会：一問一答の例 */
  const soc = [
    mk('c1', 's4', '大日本帝国憲法の特色', [[-11, 'B'], [-10, 'C'], [-9, 'A'], [-6, 'B']], '要暗記', 140),
    mk('c2', 's4', '産業革命と社会の変化', [[-7, 'A'], [-6, 'A'], [-3, 'A']], '', 85),
    mk('c3', 's4', '第一次世界大戦の原因', [[-5, 'C'], [-4, 'B']], '知識不足・年号', 200),
    mk('c4', 's4', '需要と供給（価格の決まり方）', [[-20, 'A'], [-19, 'A'], [-16, 'A'], [-9, 'A']], '', 95)
  ];
  const a = ym(0), b = ym(1), c = ym(2);
  return Object.assign(blank(), {
    subj: [
      { id: 's1', name: '数学', color: '#3b6ef5' },
      { id: 's2', name: '英語', color: '#e0663a' },
      { id: 's3', name: '情報', color: '#1f9d6b' },
      { id: 's4', name: '社会', color: '#9b59e6' }
    ],
    items: [...math, ...eng, ...info, ...soc],
    sch: [
      { id: 'w1', day: 1, s: '19:30', e: '21:00', sid: 's1', t: '数学の問題集（二次関数）' },
      { id: 'w2', day: 2, s: '07:00', e: '07:30', sid: 's2', t: '英単語（朝の30分）' },
      { id: 'w3', day: 2, s: '19:30', e: '20:30', sid: 's3', t: '情報 問1〜問6' },
      { id: 'w4', day: 3, s: '19:30', e: '20:30', sid: 's4', t: '歴史総合の一問一答' },
      { id: 'w5', day: 4, s: '19:30', e: '21:00', sid: 's2', t: '長文読解＋音読' },
      { id: 'w6', day: 5, s: '20:00', e: '21:00', sid: 's3', t: '情報 問7〜問12' },
      { id: 'w7', day: 6, s: '10:00', e: '12:00', sid: 's1', t: '模試の解き直し' },
      { id: 'w8', day: 0, s: '15:00', e: '16:00', sid: 's4', t: '1週間の総復習' }
    ],
    ev: [
      { id: 'e1', date: addD(t, 3), t: '英単語 小テスト' },
      { id: 'e2', date: addD(t, 14), t: '定期テスト' },
      { id: 'e3', date: addD(t, -5), t: '全国模試（実施済み）' }
    ],
    yp: [
      { id: 'y1', y: a.y, m: a.m, t: '数学Ⅰ・Aの問題集を1周' },
      { id: 'y2', y: b.y, m: b.m, t: '情報Ⅰの過去問を3回分' },
      { id: 'y3', y: c.y, m: c.m, t: '模試で7割をとる' }
    ],
    goals: [
      { id: 'g1', name: '共通テスト', date: addD(t, 90), imp: 3 },
      { id: 'g2', name: '定期テスト', date: addD(t, 14), imp: 2 },
      { id: 'g3', name: '英検2級', date: addD(t, 24), imp: 1 }
    ],
    tasks: [
      { id: 't1', t: '数学ワーク p.40〜45', done: false },
      { id: 't2', t: '情報の教科書 3章を読む', done: true },
      { id: 't3', t: '英単語を1日20語', done: false }
    ],
    guide: [{ id: 'h1', t: '自分ルール（サンプル）', d: 'Cが2回続いた問題は、ノートに解き方をまとめる。\n週末にB・Cだけを解き直す。' }],
    dailyGoal: 10,
    study: [[0, 's1', 45, '二次関数'], [0, 's2', 30, '長文読解'], [-1, 's3', 60, ''], [-1, 's1', 40, ''], [-2, 's2', 50, '単語'], [-3, 's4', 35, ''], [-4, 's1', 70, '模試の解き直し'], [-5, 's2', 25, ''], [-6, 's3', 45, '']]
      .map(([o, sid, min, tt], k) => ({ id: 'm' + k, d: addD(t, o), sid, min, t: tt })),
    isSample: true,
    upd: 0
  });
}
/* v40: 1年以上使い続けた人のサンプル。
   ・1問ごとの記録は、復習の決まり（step）どおりに、始めた日から今日まで進めて作る。だから段階や次の日は本物と同じ計算になる
   ・乱数は決まった並び（seed）なので、いつ作っても同じ人の記録になる（日付だけ今日に合わせてずれる）
   ・勉強時間は約14か月ぶん。定期テストの前は多く、テストの直後と、途中の2週間（やる気が落ちた時期）は少ない */
function sampleLong() {
  const t = today(), now = new Date();
  let seed = 20251205, n = 0;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const p2 = v => String(v).padStart(2, '0');
  const ym = k => { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; };
  const MEMO = ['計算ミス', '読解ミス', '知識不足', '時間切れ', '要暗記', '公式の確認', '図をかいて考える', '問題文の読み落とし'];
  /* start＝始めた日（今日から何日前か。負の数）、skill＝最初から A が出る割合 */
  const mk = (sid, label, start, skill) => {
    const hist = [], lim = rnd() < 0.5 ? -ri(2, 5) : -1; // 半分の問題は、ここ数日ぶんの復習をためている
    let d = start, stage = 0, cnt = 0;
    while (d <= lim && cnt < 60) {
      const p = Math.min(0.8, skill - 0.14 + stage * 0.04 + cnt * 0.005), x = rnd(), g = x < p ? 'A' : x < p + (1 - p) * 0.62 ? 'B' : 'C', day = addD(t, d);
      hist.push({ d: day, g });
      const r = step(stage, day, g, DEF_IV);
      stage = r.stage;
      d += Math.max(1, gap(day, r.next)) + (rnd() < 0.3 ? ri(1, 4) : 0);
      cnt++;
    }
    let r = hist.length ? compute(hist, DEF_IV) : { stage: 0, next: t };
    // 今日やる分のうち3割ほどは、もう今日解いたことにする
    if (hist.length && r.next <= t && hist[hist.length - 1].d < t && rnd() < 0.3) { hist.push({ d: t, g: rnd() < 0.7 ? 'A' : 'B' }); r = compute(hist, DEF_IV); }
    const cs =hist.filter(h => h.g === 'C').length, done = hist.length >= 7 && r.stage >= 5 && hist.slice(-3).every(h => h.g === 'A') && rnd() < 0.55;
    return { id: 'L' + (++n), sid, label, memo: cs >= 2 && rnd() < 0.7 ? pick(MEMO) : '', lastSec: hist.length && rnd() < 0.6 ? ri(6, 40) * 10 : 0, imgs: [], hist, stage: r.stage, next: r.next, done };
  };
  const items = [];
  const add = (sid, labels, from, to, skill) => labels.forEach((lb, k) => items.push(mk(sid, lb, Math.min(-1, Math.round(from + (to - from) * k / Math.max(1, labels.length - 1)) + ri(-3, 3)), skill)));
  const seq = (pre, a, b) => Array.from({ length: b - a + 1 }, (_, k) => `${pre}${a + k}`);
  add('s1', ['数と式（因数分解）', '二次関数の最大・最小', '二次不等式', '三角比の相互関係', '正弦定理・余弦定理', '場合の数（順列・組合せ）', '条件付き確率', '整数の性質', '図形と方程式', '三角関数の合成', '指数・対数', '微分（接線の方程式）', '積分（面積）', '等差数列・等比数列の和', 'ベクトルの内積', '漸化式'], -425, -40, 0.5);
  add('s1', seq('例題 ', 1, 30), -380, -8, 0.52);
  add('s2', seq('Unit ', 1, 20), -420, -15, 0.6);
  add('s2', seq('長文 ', 1, 10), -200, -4, 0.55);
  add('s3', seq('問', 1, 24), -300, -6, 0.68);
  add('s4', ['大日本帝国憲法の特色', '産業革命と社会の変化', '第一次世界大戦の原因', '世界恐慌と各国の対応', '第二次世界大戦と日本', '戦後改革', '冷戦のはじまり', '高度経済成長', '需要と供給（価格の決まり方）', '国会・内閣・裁判所', '地方自治', '国際連合のしくみ', '為替と貿易', '社会保障制度'], -400, -10, 0.55);
  add('s5', ['物質量（mol）の計算', '化学反応式と量的関係', '酸と塩基', '中和滴定', '酸化還元反応', '電池と電気分解', '熱化学', '気体の状態方程式', '溶液の濃度', '化学平衡', '有機化合物の分類', '芳香族化合物'], -260, -5, 0.5);
  for (const [sid, lb] of [['s1', '例題 31'], ['s1', '例題 32'], ['s2', '長文 11'], ['s5', '高分子化合物']]) items.push(mk(sid, lb, 1, 0.5));
  /* 今日やる分を、いつ作っても15問前後にそろえる：復習が近い16問は、記録をまるごと数日前へずらして、今日（か、少し遅れ）に当てる。4問に1問は、もう今日解いたことにする */
  items.filter(i => !i.done && i.hist.length && i.next > t).sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : 0)).slice(0, 16).forEach((i, k) => {
    const back = gap(t, i.next) + k % 3;
    i.hist = i.hist.map(h => ({ d: addD(h.d, -back), g: h.g }));
    if (k % 4 === 3) i.hist.push({ d: t, g: k % 8 === 3 ? 'B' : 'A' });
    const r = compute(i.hist, DEF_IV);
    i.stage = r.stage;
    i.next = r.next;
  });
  /* 勉強時間 */
  const SW = [['s1', 30], ['s2', 26], ['s3', 14], ['s4', 16], ['s5', 14]];
  const psub = () => { let x = rnd() * 100; for (const [id, w] of SW) { if ((x -= w) < 0) return id; } return 's1'; };
  const NOTE = { s1: ['例題の解き直し', '模試の解き直し', '二次関数', '確率', '数列', 'ベクトル', ''], s2: ['単語', '長文読解', '音読', '文法', 'リスニング', ''], s3: ['過去問', 'プログラミングの問題', ''], s4: ['一問一答', '年号の確認', '資料の読み取り', ''], s5: ['計算問題', '暗記', '教科書の例題', ''] };
  const EX = [-400, -300, -200, -110, -20], study = [];
  for (let o = -430; o <= 0; o++) {
    const day = addD(t, o), near = EX.some(e => o <= e && o > e - 14), after = EX.some(e => o > e && o <= e + 3), slump = o >= -212 && o <= -198, wd = dow(day), wkend = wd === 0 || wd === 6;
    if (o < 0 && rnd() < (slump ? 0.75 : after ? 0.5 : near ? 0.02 : 0.1)) continue;
    const k = o === 0 ? 1 : near ? ri(2, 4) : wkend ? ri(1, 3) : ri(1, 2);
    let hour = o === 0 ? Math.max(5, now.getHours() - 2) : wkend ? ri(9, 10) : rnd() < 0.3 ? 6 : ri(18, 19);
    for (let j = 0; j < k; j++) {
      const sid = psub(), kind = rnd(), min = o === 0 ? 40 : kind < 0.25 ? 25 * ri(1, 3) : ri(4, near ? 22 : 16) * 5;
      const e = { id: 'LS' + study.length, d: day, sid, min, t: pick(NOTE[sid]), st: p2(hour) + ':' + p2(o === 0 ? 0 : ri(0, 5) * 10) };
      if (kind < 0.25) e.k = 'pomo'; else if (kind < 0.55) e.k = 'sw'; else if (kind < 0.7) e.k = 'cd';
      study.push(e);
      hour = Math.min(22, hour + Math.ceil(min / 60) + (rnd() < 0.5 ? 1 : 0));
    }
  }
  const YP = ['数学Ⅰ・Aの教科書を終える', '英単語帳を1周', '情報Ⅰの教科書を読む', '数学Ⅰ・Aの例題を1周', '夏の模試で5割', '英語の長文を週2本', '数学Ⅱ・Bに入る', '化学基礎を終える', '秋の模試で6割', '社会の一問一答を1周', '過去問をはじめる', '例題の2周目を終える', '過去問を5年分', '共通テスト本番', '二次試験の対策'];
  return Object.assign(blank(), {
    subj: [
      { id: 's1', name: '数学', color: '#3b6ef5' },
      { id: 's2', name: '英語', color: '#e0663a' },
      { id: 's3', name: '情報', color: '#1f9d6b' },
      { id: 's4', name: '社会', color: '#9b59e6' },
      { id: 's5', name: '化学', color: '#d9a400' }
    ],
    items,
    sch: [
      { id: 'w1', day: 1, s: '19:30', e: '21:00', sid: 's1', t: '例題の解き直し' },
      { id: 'w2', day: 2, s: '06:30', e: '07:00', sid: 's2', t: '英単語（朝の30分）' },
      { id: 'w3', day: 2, s: '19:30', e: '20:30', sid: 's5', t: '化学の計算問題' },
      { id: 'w4', day: 3, s: '19:30', e: '20:30', sid: 's4', t: '一問一答' },
      { id: 'w5', day: 4, s: '19:30', e: '21:00', sid: 's2', t: '長文読解＋音読' },
      { id: 'w6', day: 5, s: '20:00', e: '21:00', sid: 's3', t: '情報の過去問' },
      { id: 'w7', day: 6, s: '09:30', e: '12:00', sid: 's1', t: '過去問（数学）' },
      { id: 'w8', day: 6, s: '14:00', e: '16:00', sid: 's2', t: '過去問（英語）' },
      { id: 'w9', day: 0, s: '10:00', e: '11:30', sid: 's5', t: '1週間の解き直し' },
      { id: 'w10', day: 0, s: '15:00', e: '16:00', sid: 's4', t: '1週間の総復習' }
    ],
    ev: [
      ...EX.map((o, k) => ({ id: 'le' + k, date: addD(t, o), t: '定期テスト（実施済み）' })),
      ...[-330, -240, -150, -60].map((o, k) => ({ id: 'lm' + k, date: addD(t, o), t: '全国模試（実施済み）' })),
      { id: 'ln1', date: addD(t, 4), t: '英単語 小テスト' },
      { id: 'ln2', date: addD(t, 12), t: '全国模試' },
      { id: 'ln3', date: addD(t, 42), t: '共通テスト' }
    ],
    yp: YP.map((tt, k) => { const x = ym(k - 12); return { id: 'ly' + k, y: x.y, m: x.m, t: tt }; }),
    goals: [
      { id: 'g1', name: '共通テスト', date: addD(t, 42), imp: 3 },
      { id: 'g2', name: '全国模試', date: addD(t, 12), imp: 2 },
      { id: 'g3', name: '二次試験', date: addD(t, 82), imp: 3 },
      { id: 'g4', name: '英検2級（合格）', date: addD(t, -120), imp: 1 }
    ],
    tasks: [
      { id: 't1', t: '過去問 2022年度（数学）', done: false },
      { id: 't2', t: '模試の解き直しノートを作る', done: true },
      { id: 't3', t: '英単語を1日30語', done: false },
      { id: 't4', t: '化学の反応式をまとめる', done: false }
    ],
    guide: [
      { id: 'h1', t: '自分ルール（サンプル）', d: 'Cが2回続いた問題は、ノートに解き方をまとめる。\n週末にB・Cだけを解き直す。' },
      { id: 'h2', t: 'テスト前の2週間', d: '新しい問題は増やさない。たまっている復習を先に終わらせる。' }
    ],
    dailyGoal: 15,
    stGoal: 150,
    study,
    feat: { ...blank().feat, ...Object.fromEntries([...FEAT_STD, 'timer', 'week', 'todo', 'grad'].map(k => [k, true])) },
    isSample: true,
    upd: 0
  });
}
const MEMO_MAX = 1000; // 問題のメモの長さ。保存・読み込み・編集で同じ値を使う
function norm(s) {
  if (!s || typeof s !== 'object') return null;
  const o = blank(), A = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const sj = A(s.subj).filter(x => x.id != null).map((x, k) => ({ id: String(x.id), name: String(x.name || '科目'), color: SUBJ_COLORS.includes(x.color) ? x.color : SUBJ_COLORS[k % SUBJ_COLORS.length] }));
  const seen = new Set();
  o.subj = sj.filter(x => !seen.has(x.id) && seen.add(x.id));
  if (!o.subj.length) o.subj = [{ id: 's1', name: 'メイン科目', color: SUBJ_COLORS[0] }];
  if (s.iv && typeof s.iv === 'object') {
    for (const k of IVK) if (+s.iv[k] >= 1) o.iv[k] = Math.min(365, Math.round(+s.iv[k]));
  }
  const sids = new Set(o.subj.map(x => x.id)), f0 = o.subj[0].id, ids = new Set(), t = today();
  o.items = A(s.items).map(i => {
    let id = String(i.id || uid('i'));
    if (ids.has(id)) id = uid('i');
    ids.add(id);
    const hist = A(i.hist).filter(h => isISO(h.d)).map(h => {
      const r = { d: h.d, g: ['A', 'B', 'C'].includes(h.g) ? h.g : 'A' };
      if (h.ps !== undefined) { r.ps = h.ps; r.pn = h.pn; r.pd = h.pd; }
      return r;
    });
    const rawStage = Math.max(0, Math.min(6, Math.round(+i.stage || 0)));
    const done = typeof i.done === 'boolean' ? i.done : rawStage >= 6;
    const stage = rawStage >= 6 ? 5 : rawStage;
    const calc = hist.length ? compute(sortH(hist), o.iv) : { stage: 0, next: t };
    let nextDate = isISO(i.next) ? i.next : (hist.length ? calc.next : t);
    if (!done && nextDate < t) nextDate = t;
    return {
      id,
      sid: sids.has(String(i.sid)) ? String(i.sid) : f0,
      label: String(i.label ?? ''),
      memo: String(i.memo ?? '').slice(0, MEMO_MAX),
      lastSec: Math.max(0, Math.round(+i.lastSec || 0)),
      imgs: Array.isArray(i.imgs) ? i.imgs.filter(x => typeof x === 'string' && x).slice(0, 30) : [],
      hist,
      stage: hist.length && stage === 0 ? calc.stage : stage,
      next: nextDate,
      done
    };
  });
  o.sch = A(s.sch).map(x => ({
    id: String(x.id || uid('w')),
    day: Math.max(0, Math.min(6, Math.round(+x.day || 0))),
    s: String(x.s || '19:30'),
    e: String(x.e || '21:00'),
    sid: sids.has(String(x.sid)) ? String(x.sid) : f0,
    t: String(x.t || '予定')
  }));
  o.ev = A(s.ev).filter(x => isISO(x.date)).map(x => ({ id: String(x.id || uid('e')), date: x.date, t: String(x.t || '予定') }));
  o.yp = A(s.yp).map(x => ({
    id: String(x.id || uid('y')),
    y: Math.round(+x.y) || new Date().getFullYear(),
    m: Math.max(1, Math.min(12, Math.round(+x.m) || 1)),
    t: String(x.t || '予定')
  }));
  o.goals = A(s.goals).map(x => ({ id: String(x.id || uid('g')), name: String(x.name || '試験'), date: isISO(x.date) ? x.date : '', imp: [1, 2, 3].includes(+x.imp) ? +x.imp : 2, ...goalEx(x) }));
  o.tasks = A(s.tasks).map(x => ({ id: String(x.id || uid('t')), t: String(x.t || ''), done: !!x.done }));
  o.guide = A(s.guide).map(x => ({ id: String(x.id || uid('h')), t: String(x.t || ''), d: String(x.d || '') }));
  // 勉強時間の記録：日付・科目・分・メモ
  o.study = A(s.study).filter(x => isISO(x.d) && +x.min >= 1).map(x => ({
    id: String(x.id || uid('m')),
    d: x.d,
    sid: sids.has(String(x.sid)) ? String(x.sid) : f0,
    min: Math.min(1440, Math.round(+x.min)),
    t: String(x.t ?? '').slice(0, 60),
    ...(/^\d{2}:\d{2}$/.test(x.st) ? { st: x.st } : {}),
    ...(['sw', 'cd', 'pomo'].includes(x.k) ? { k: x.k } : {})
  }));
  // 勉強時間の目標（分）と、ポモドーロの長さ・音などの設定
  o.stGoal = Math.max(0, Math.min(1440, Math.round(+s.stGoal || 0)));
  // 休日（土・日）の目標（分）。未設定なら平日と同じ
  if (s.stGoalWe != null && s.stGoalWe !== '' && +s.stGoalWe >= 0) o.stGoalWe = Math.max(0, Math.min(1440, Math.round(+s.stGoalWe)));
  {
    const q = s.stOpt && typeof s.stOpt === 'object' ? s.stOpt : {}, num = (v, d, lo, hi) => (+v >= lo && +v <= hi ? Math.round(+v) : d);
    o.stOpt = { pf: num(q.pf, 25, 1, 180), pb: num(q.pb, 5, 1, 60), pl: num(q.pl, 15, 1, 120), pn: num(q.pn, 4, 2, 12), snd: q.snd !== false, wake: q.wake === true, tone: typeof q.tone === 'string' && q.tone ? q.tone.slice(0, 20) : 'bell' };
  }
  if (s.titles && typeof s.titles === 'object') {
    for (const k of Object.keys(s.titles)) if (typeof s.titles[k] === 'string') o.titles[k] = s.titles[k];
  }
  o.cols = Math.max(1, Math.min(20, Math.round(+s.cols || 8)));
  o.pori = s.pori === 'port' ? 'port' : 'land';
  if (s.print && typeof s.print === 'object') {
    const okF = ['grid', 'list', 'due', 'report'];
    o.print = { def: okF.includes(s.print.def) ? s.print.def : 'grid', last: okF.includes(s.print.last) ? s.print.last : '', oris: {} };
    if (s.print.oris && typeof s.print.oris === 'object') for (const k of okF) if (s.print.oris[k] === 'port' || s.print.oris[k] === 'land') o.print.oris[k] = s.print.oris[k];
  }
  o.sort = ['reg', 'name', 'next', 'c_desc', 'stage_asc'].includes(s.sort) ? s.sort : 'reg';
  const validRules = new Set(FLT_RULES.map(r => r[0]));
  const validBdgs = new Set(FLT_BDGS.map(b => b[0]));
  if (Array.isArray(s.flts) && s.flts.length) {
    const fseen = new Set();
    const fl = A(s.flts).map(x => {
      let id = String(x.id || uid('f'));
      if (fseen.has(id)) id = uid('f');
      fseen.add(id);
      const rule = validRules.has(x.rule) ? x.rule : (validRules.has(id) ? id : 'all');
      return {
        id,
        label: String(x.label || 'フィルタ').slice(0, 16),
        rule,
        bdg: validBdgs.has(x.bdg) ? x.bdg : (rule === 'due' ? 'warn' : 'num'),
        on: x.on !== false
      };
    });
    if (fl.length) o.flts = fl;
  }
  if (s.feat && typeof s.feat === 'object') {
    for (const k of Object.keys(o.feat)) if (typeof s.feat[k] === 'boolean') o.feat[k] = s.feat[k];
  }
  o.syncId = typeof s.syncId === 'string' ? s.syncId.trim() : '';
  o.dailyGoal = Math.max(0, Math.min(500, Math.round(+s.dailyGoal || 0)));
  o.isSample = !!s.isSample;
  o.upd = +s.upd || 0;
  return o;
}
function fromV7(o) {
  if (!o || !Array.isArray(o.items)) return null;
  const st = norm({
    subj: o.subj,
    items: o.items.map(i => ({ id: i.id, sid: i.sid, label: i.label, stage: i.stage, next: i.next, done: i.stage >= 6, hist: (i.hist || []).map(h => ({ d: h.d, g: h.g })) })),
    sch: o.sch,
    tasks: o.tasks,
    goals: o.exam && o.exam.date ? [{ name: o.exam.name || '試験', date: o.exam.date }] : [],
    cols: o.cols
  });
  if (st) st.upd = 1;
  return st;
}
function convOld(o) {
  if (o && o.accountState) o = o.accountState;
  if (!o || !Array.isArray(o.subjects) || !Array.isArray(o.reviewItems)) return null;
  const ri = o.reviewIntervals, ef = o.enabledFeatures || {};
  const goals = Array.isArray(o.examGoals)
    ? o.examGoals.map(g => ({ id: g.id, name: g.name, date: fixD(g.date) }))
    : (o.goals && o.goals.examName && o.goals.examDate ? [{ name: o.goals.examName, date: fixD(o.goals.examDate) }] : []);
  return norm({
    subj: o.subjects.map(s => ({ id: s.id, name: s.name })),
    titles: o.customUnitTitles,
    items: o.reviewItems.map(r => ({
      id: r.id,
      sid: r.subjectId,
      label: r.label,
      stage: r.stage,
      next: r.nextReviewDate,
      done: r.stage >= 6,
      hist: (r.history || []).map(h => ({ d: fixD(h.date) || fixD(h.shortDate) || today(), g: String(h.grade || 'A').toUpperCase() }))
    })),
    sch: (o.schedules || []).map(x => ({ id: x.id, day: x.day, s: x.start, e: x.end, sid: x.subjectId, t: x.title })),
    ev: (o.dateEvents || []).map(x => ({ id: x.id, date: fixD(x.date), t: x.title })),
    yp: (o.yearlyPlans || []).map(x => ({ id: x.id, y: x.year, m: x.month, t: x.title })),
    goals,
    tasks: (o.tasks || []).map(t => ({ id: t.id, t: t.title, done: t.completed })),
    guide: (o.guideItems || []).filter(g => g && g.isCustom).map(g => ({ id: g.id, t: g.title, d: g.detail })),
    iv: ri ? { s1: ri.step1Days, s2: ri.step2Days, s3: ri.step3Days, s4: ri.step4Days, s5: ri.step5Days, c: ri.cGradeDays } : DEF_IV,
    cols: o.maxAttemptsDisplay,
    feat: { count: ef.countdown !== false, week: true, todo: ef.todo !== false },
    syncId: o.cloudSyncId || ''
  });
}
function pack(st) {
  const o = Object.assign({}, st);
  delete o.upd;
  o.items = st.items.map(i => [i.id, i.sid, i.label, i.stage, i.next || '', i.hist.map(h => h.d.replace(/-/g, '') + h.g).join(','), i.done ? 1 : 0, i.memo || '', i.lastSec || 0, (i.imgs || []).join(',')]);
  return o;
}
function unpack(o) {
  if (o && Array.isArray(o.items)) {
    o.items = o.items.map(a => Array.isArray(a) ? {
      id: a[0], sid: a[1], label: a[2], stage: a[3], next: a[4],
      hist: a[5] ? String(a[5]).split(',').map(x => ({ d: `${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6, 8)}`, g: x.slice(8, 9) })) : [],
      done: !!a[6] || a[3] >= 6,
      memo: a[7] || '',
      lastSec: +a[8] || 0,
      imgs: a[9] ? String(a[9]).split(',').filter(Boolean) : []
    } : a);
  }
  return o;
}

let recLost = false;
function loadRoot() {
  for (const key of [LS, LS_V8]) {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    if (r && Array.isArray(r.profiles) && r.profiles.length && r.data && typeof r.data === 'object') {
      r.profiles = r.profiles.filter(p => p && p.id).map(p => ({ id: String(p.id), name: String(p.name || 'アカウント') }));
      if (r.profiles.length) {
        const d = {};
        for (const p of r.profiles) d[p.id] = norm(r.data[p.id]) || blank();
        r.data = d;
        if (!r.profiles.some(p => p.id === r.active)) r.active = r.profiles[0].id;
        r.idxUpd = +r.idxUpd || 0;
        return r;
      }
    }
  }
  try {
    const idxRaw = localStorage.getItem(ACCOUNTS_INDEX_KEY_V7);
    if (idxRaw) {
      const idxObj = JSON.parse(idxRaw);
      if (idxObj && Array.isArray(idxObj.accounts) && idxObj.accounts.length) {
        const profiles = [], data = {};
        for (const a of idxObj.accounts) {
          const pid = String(a.id || uid('p'));
          profiles.push({ id: pid, name: String(a.name || 'アカウント') });
          const rawAcct = localStorage.getItem(ACCOUNT_DATA_PREFIX_V7 + a.id);
          data[pid] = (rawAcct && convOld(JSON.parse(rawAcct))) || sample();
        }
        return { v: 9, active: idxObj.activeAccountId || profiles[0].id, profiles, data, idxUpd: Date.now() };
      }
    }
  } catch (e) {}
  let st = null;
  try { st = fromV7(JSON.parse(localStorage.getItem(LS_V7))); } catch (e) {}
  if (!st) {
    for (const k of LEGACY_KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) { st = convOld(JSON.parse(raw)); if (st) break; }
      } catch (e) {}
    }
  }
  const d0 = st || sample(), root = { v: 9, active: 'p1', profiles: [{ id: 'p1', name: 'メイン' }], data: { p1: d0 }, idxUpd: 0 };
  // この端末に記録が無かった印。クラウドの記録を1度読み終わるまでは、ここの中身（サンプル）でクラウドを上書きしない
  recLost = !st; // はじめて開いた時か、端末の記録が消えた時
  if (!st) root.fresh = { i: d0.items.map(x => x.id), s: (d0.study || []).map(x => x.id) };
  return root;
}

let R = loadRoot(), S = R.data[R.active];
/* 一度だけの初期登録（簿記1級の試験日・勉強時間の目標・CPAの章立てカード）
   クラウド同期の最初の読み込みが終わってから、今のアカウントに足す。何度呼んでも重複しない */
let seedsRan = false;
function runSeeds() {
  if (seedsRan || !S) return;
  seedsRan = true;
  const done = k => { try { return !!localStorage.getItem(k); } catch (e) { return true; } };
  const mark = k => { try { localStorage.setItem(k, '1'); } catch (e) {} };
  let changed = false;
  try {
    // 2027年6月の簿記1級（第176回・2027-06-13）を目標に
    if (!done('sf_seed2_boki176')) {
      if (Array.isArray(S.goals) && !S.goals.some(g => g.date === '2027-06-13' && /簿記/.test(g.name || ''))) {
        S.goals.push({ id: uid('g'), name: '日商簿記1級（第176回）', date: '2027-06-13', imp: 2 });
        changed = true;
      }
      mark('sf_seed2_boki176');
    }
    // 勉強時間の目標：平日2時間・休日（土日）5時間（まだ休日の目標が無い時だけ）
    if (!done('sf_seed2_stgoal')) {
      if (S.stGoalWe == null) { S.stGoal = 120; S.stGoalWe = 300; changed = true; }
      mark('sf_seed2_stgoal');
    }
    // CPAの章立て（工業簿記・商業簿記）をカードとして追加。今あるカードと記録はそのまま
    if (!done('sf_seed2_cpa') && Array.isArray(S.subj) && Array.isArray(S.items)) {
      const KOU = ["原価計算総論", "材料費会計", "労務費会計", "経費会計", "製造間接費会計", "部門別計算", "個別原価計算", "単純総合原価計算", "工程別総合原価計算", "組別総合原価計算", "等級別総合原価計算", "連産品", "標準原価計算", "直接原価計算"], SHO = ["簿記の全体像", "企業会計原則", "現金預金", "有形固定資産", "無形固定資産・投資その他の資産・繰延資産", "引当金", "商品売買", "棚卸資産", "経過勘定", "有価証券", "債権債務・貸倒引当金", "デリバティブ（金融商品会計）", "リース会計", "研究開発費・ソフトウェア", "減損会計", "税金及び税効果会計", "外貨建取引", "社債", "退職給付会計", "資産除去債務", "純資産", "会計方針の開示、会計上の変更及び誤謬の訂正", "四半期財務諸表", "収益認識", "本支店会計", "連結会計Ⅰ", "連結会計Ⅱ", "連結会計Ⅲ", "連結会計Ⅳ", "持分法会計", "包括利益", "連結退職給付", "在外支店", "在外子会社", "個別キャッシュ・フロー計算書", "連結キャッシュ・フロー計算書", "セグメント情報", "企業結合会計", "事業分離会計", "1株当たり情報", "分配可能額"], t = today();
      const subjOf = (name, alt) => {
        let x = S.subj.find(v => v.name === name);
        if (!x && alt) { x = S.subj.find(v => v.name === alt); if (x) x.name = name; }
        if (!x) { x = { id: uid('s'), name, color: SUBJ_COLORS[S.subj.length % SUBJ_COLORS.length] }; S.subj.push(x); }
        return x;
      };
      const add = (sj, list) => {
        const have = new Set(S.items.filter(i => i.sid === sj.id).map(i => { const m = String(i.label || '').match(/^\s*(\d+)\s*[.．、]/); return m ? +m[1] : 0; }));
        list.forEach((n, k) => {
          if (have.has(k + 1)) return;
          S.items.push({ id: uid('i'), sid: sj.id, label: `${k + 1}.${n}`, memo: '', lastSec: 0, imgs: [], hist: [], stage: 0, next: t, done: false });
        });
      };
      add(subjOf('工業簿記', '簿記'), KOU);
      add(subjOf('商業簿記'), SHO);
      changed = true;
      mark('sf_seed2_cpa');
    }
    // 進捗表は、カード名の先頭の番号順（1, 2, … 10）に並べる
    if (!done('sf_seed3_sort')) {
      if ((S.sort || 'reg') === 'reg') { S.sort = 'name'; changed = true; }
      mark('sf_seed3_sort');
    }
  } catch (e) {}
  if (changed) commit();
}
let tab = 'dash', sid = S.subj[0].id, flt = 'all', aMode = 'one', aGrade = 'B', smode = 'w', sday = new Date().getDay();
let calY = new Date().getFullYear(), calM = new Date().getMonth() + 1, selD = today(), edId = null, edDone = false, menuSect = 'home', TD = today();
let qTxt = '', swId = null, swStart = 0, swSec = 0, swT = 0;
const mem = {};
const sub = id => S.subj.find(s => s.id === id) || S.subj[0];
// まだ一度も解いていない（記録が無い）カード。今日の問題や予定には入れず、初回を記録した時から復習に乗る
const isFresh = i => !i.done && !(i.hist && i.hist.length);
const isDue = i => !i.done && !isFresh(i) && !!i.next && i.next <= TD;
const byNext = (a, b) => (a.next || '').localeCompare(b.next || '') || a.label.localeCompare(b.label, 'ja', { numeric: true });
const bySt = (a, b) => a.s.localeCompare(b.s);
const pname = () => (R.profiles.find(p => p.id === R.active) || { name: 'メイン' }).name;
let savedNow = ''; // この画面が最後に保存した（受け取った）記録の文
let lastSave = '', saveBad = false; // saveBad: 直前の保存に失敗している

function saveLocal() {
  window._ds = (window._ds || 0) + 1; // v27: 記録が変わった印（画面の作り直しが要るかの判断に使う）
  try {
    const text = JSON.stringify(R);
    localStorage.setItem(LS, text);
    savedNow = text;
    lastSave = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    saveBad = false;
    return true;
  } catch (e) {
    lastSave = '';
    saveBad = true;
    return false;
  }
}
/* 科目を消した後に、その科目の問題・予定・勉強時間を取り消しで戻した時は、いちばん上の科目に入れる（開き直した時の norm と同じ）。
   元の科目は覚えておき、科目の削除を取り消した時に戻す */
const strays = new Map();
function keepSubj() {
  const ids = new Set(S.subj.map(s => s.id)), to = S.subj[0].id;
  for (const x of [...S.items, ...S.sch, ...(S.study || [])]) if (!ids.has(x.sid)) { strays.set(x.id, x.sid); x.sid = to; }
}
function commit() {
  keepSubj();
  syncOverdueRollover(S);
  S.upd = Math.max(Date.now(), (S.upd || 0) + 1);
  const before = _snapDay === today() ? null : savedText(); // その日の最初の操作をする前の記録
  const ok = saveLocal();
  if (!ok) toast('この端末に保存できませんでした。設定の「バックアップ」で、ファイルに保存してください');
  cloudPush(R.active);
  autoSnap(before);
  render();
}
function savedText() { try { return localStorage.getItem(LS); } catch (e) { return null; } }
function commitIdx() {
  R.idxUpd = Math.max(Date.now(), (R.idxUpd || 0) + 1);
  saveLocal();
  cloudPush('idx');
  rHeader();
}

/* ==========================================================================
   4. 画面描画（すべては使わず科目ごとに分離、完了は右上ヘッダー、A/B/C色分け）
   ========================================================================== */
function curView() {
  if (!S.feat.table) return 'card';
  let v = null;
  try { v = localStorage.getItem(LS_VIEW); } catch (e) {}
  return v === 'card' || v === 'table' ? v : 'card';
}
/* 開いたまま日付が変わった時：「今日」を指していた所を、新しい今日へ進める。自分で選んだ日や月はそのまま */
function followToday(was) {
  if (selD === was) selD = TD;
  if (calY === +was.slice(0, 4) && calM === +was.slice(5, 7)) { calY = +TD.slice(0, 4); calM = +TD.slice(5, 7); }
  const a = $('#aDate');
  if (a && a.value === was && !$('#dAdd').open) a.value = TD;
}
/* v27: 画面の切り替えを速く。
   切り替えただけ（fromSwitch === true）で、前にその画面を作ってから記録が何も変わっていなければ、作り直さずにそのまま見せる。
   記録が変わった時・日付が変わった時・1分たった時は、今までどおり作り直す */
function render(fromSwitch) {
  const was = TD;
  TD = today();
  if (was !== TD) followToday(was);
  if ((tab === 'sch' && !S.feat.sched) || (tab === 'ana' && !S.feat.ana)) tab = 'dash';
  applyFeatClasses();
  if (syncOverdueRollover(S)) saveLocal();
  if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
  rHeader();
  $('#app').dataset.tab = tab; // v29: 予定・分析の時だけ色の組を変えるための印
  for (const t of ['dash', 'rev', 'time', 'sch', 'ana', 'gd']) $('#v-' + t).hidden = t !== tab;
  $$('[data-act="tab"]').forEach(b => {
    if (b.closest('.tabs,#bnav')) b.classList.toggle('on', b.dataset.id === tab);
  });
  const ds = window._ds = (window._ds || 0) + (fromSwitch === true ? 0 : 1);
  const pcs = window._pc || (window._pc = {}), pc = pcs[tab], nowT = Date.now();
  const fresh = fromSwitch === true && pc && pc.ds === ds && pc.td === TD && pc.sid === sid && pc.f === flt + '\n' + qTxt && pc.r === R && nowT - pc.at < 60000;
  if (!fresh) {
    if (tab === 'dash') rDash();
    else if (tab === 'rev') rRev();
    else if (tab === 'time') rTime();
    else if (tab === 'sch') rSch();
    else if (tab === 'ana') rAna();
    else rGd();
    pcs[tab] = { ds, td: TD, sid, f: flt + '\n' + qTxt, r: R, at: nowT }; // f: 絞り込みと検索。変わっていたら作り直す
  }

  const n = S.items.filter(isDue).length;
  for (const el of [$('#tbdg'), $('#nbdg')]) {
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = !n;
  }
  syncAllPills();
  if (typeof scheduleTip === 'function' && R.onbDone) scheduleTip();
}
function rHeader() {
  rSync();
  const tt = $('#ttlTab');
  if (tt) tt.textContent = { dash: '今日', rev: '進捗表', time: '記録する', sch: '予定', ana: 'レポート', gd: '使い方' }[tab] || '';
}
/* 8. 単元・科目チップの左端見切れ防止（表示内に収まっている場合はスクロール位置を動かさない） */
function centerOn(box, prevScroll) {
  if (!box) return;
  if (typeof prevScroll === 'number') box.scrollLeft = prevScroll;
  const c = box.querySelector('.chip.on');
  if (!c || !box.clientWidth) return;
  const pad = 12;
  const left = c.offsetLeft;
  const right = left + c.offsetWidth;
  const vLeft = box.scrollLeft;
  const vRight = vLeft + box.clientWidth;
  if (left < pad) {
    box.scrollLeft = 0;
  } else if (left - pad < vLeft) {
    box.scrollLeft = Math.max(0, left - pad);
  } else if (right + pad > vRight) {
    box.scrollLeft = Math.max(0, right - box.clientWidth + pad);
  }
}
function fillSubjSel(el, val) {
  if (!el) return;
  const cur = val ?? el.value;
  el.innerHTML = S.subj.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  el.value = S.subj.some(s => s.id === cur) ? cur : S.subj[0].id;
}

/* 5 & 6. 下部メイン操作エリアは A (1.3) / B (1) / C (1) の3ボタンのみ */
function gradeRowBtns(i, iv) {
  const id = esc(i.id);
  const gBtns = ['A', 'B', 'C'].map(g => {
    const r = step(i.stage, TD, g, iv);
    const subTxt = md(r.next);
    const w = { A: 'できた', B: 'あいまい', C: 'できない' }[g];
    return `<button type="button" class="gb" data-act="g" data-id="${id}" data-g="${g}" aria-label="${g}（${w}）で記録・次回 ${subTxt}"><span class="gk"><i>${g}</i><em>${w}</em></span><small>次回 ${subTxt}</small></button>`;
  }).join('');
  return `<div class="gr">${gBtns}</div>`;
}
/* 勉強した日：問題を解いた日と、勉強時間を記録した日。id を渡すと、その科目だけ */
function studyDays(id = 'all') {
  const days = new Set();
  for (const i of S.items) if (id === 'all' || i.sid === id) for (const h of i.hist) days.add(h.d);
  for (const x of S.study || []) if (x.min > 0 && (id === 'all' || x.sid === id)) days.add(x.d);
  return days;
}
/* ストリーク（連続学習日数）＆累計演習数の計算 */
function calcStreak() {
  const dates = studyDays(), totalHits = S.items.reduce((n, i) => n + i.hist.length, 0);
  let streak = 0, cur = TD;
  if (!dates.has(cur)) cur = addD(TD, -1);
  while (dates.has(cur)) {
    streak++;
    cur = addD(cur, -1);
  }
  return { streak, totalHits };
}

/* 問題ごとのストップウォッチ（ON/OFF選択可） */
function swBtnHtml(i) {
  const running = swId === i.id;
  if (!running && !S.feat.timer) return '';
  const label = running ? `計測中 ${fmtSec(swSec)}` : (i.lastSec ? fmtSec(i.lastSec) : 'タイマー');
  return `<button type="button" class="sw-btn ${running ? 'run' : ''}" data-act="sw" data-id="${esc(i.id)}" title="タップで解答時間を計測・停止">${SVG.timer}<span class="sw-txt" data-sw-id="${esc(i.id)}">${label}</span></button>`;
}
function toggleSw(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  if (swId === id) {
    clearInterval(swT);
    const elapsed = Math.max(1, Math.round((Date.now() - swStart) / 1000));
    i.lastSec = elapsed;
    swId = null;
    swSec = 0;
    commit();
    toast(`「${i.label}」の解答時間 ${fmtSec(elapsed)} を記録しました`);
  } else {
    if (swId) {
      const prev = S.items.find(x => x.id === swId);
      if (prev) prev.lastSec = Math.max(1, Math.round((Date.now() - swStart) / 1000));
      clearInterval(swT);
    }
    const oldSwId = swId;
    swId = id;
    swStart = Date.now();
    swSec = 0;
    if (oldSwId) {
      const oldItem = S.items.find(x => x.id === oldSwId);
      $$(`[data-act="sw"][data-id="${CSS.escape(oldSwId)}"]`).forEach(btn => {
        btn.classList.remove('run');
        const sp = btn.querySelector('.sw-txt');
        if (sp) sp.textContent = oldItem && oldItem.lastSec ? fmtSec(oldItem.lastSec) : 'タイマー';
      });
    }
    $$(`[data-act="sw"][data-id="${CSS.escape(id)}"]`).forEach(btn => {
      btn.classList.add('run');
      const sp = btn.querySelector('.sw-txt');
      if (sp) sp.textContent = `計測中 ${fmtSec(0)}`;
    });
    swT = setInterval(() => {
      swSec = Math.max(1, Math.round((Date.now() - swStart) / 1000));
      $$(`[data-sw-id="${CSS.escape(swId)}"]`).forEach(el => {
        el.textContent = `計測中 ${fmtSec(swSec)}`;
      });
    }, 500);
  }
}

/* 右上ヘッダー用の完了切替ボタン（誤タップ防止） */
function doneHeaderBtn(i) {
  const id = esc(i.id);
  return `<button type="button" class="done-btn ${i.done ? 'is-done' : ''}" data-act="done" data-id="${id}" title="${i.done ? '復習対象に戻す' : '完了に切り替える'}">${i.done ? SVG.undo : SVG.check}<span>${i.done ? '戻す' : '完了'}</span></button>`;
}

function weekCmp() {
  const t = new Date(), w = t.getDay(), mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (w === 0 ? -6 : 1 - w)), cnt = new Map();
  for (const i of S.items) for (const h of i.hist) cnt.set(h.d, (cnt.get(h.d) || 0) + 1);
  const days = [];
  for (let k = 0; k < 7; k++) {
    const a = isoOf(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + k));
    const b = isoOf(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + k - 7));
    days.push({ a, b, ca: cnt.get(a) || 0, cb: cnt.get(b) || 0 });
  }
  return { days, ta: days.reduce((s, x) => s + x.ca, 0), tb: days.reduce((s, x) => s + x.cb, 0) };
}
function cmpHtml() {
  const w = weekCmp(), mx = Math.max(1, ...w.days.map(x => Math.max(x.ca, x.cb))), df = w.ta - w.tb;
  return `<div class="ch"><span class="mut">今週 <b style="color:var(--fg)">${w.ta}</b> ／ 先週 ${w.tb}（${df > 0 ? '+' : ''}${df}）</span></div>
 <div class="cmp">${w.days.map(x => `<div class="c ${x.a === TD ? 'td' : ''}"><div class="bars" aria-hidden="true"><i style="height:${x.cb / mx * 100}%"></i><i class="a" style="height:${x.ca / mx * 100}%"></i></div><div class="v">${x.ca}<small>/${x.cb}</small></div><div class="d">${DN[dow(x.a)]}</div></div>`).join('')}</div>`;
}

function rDash() {
  const iv = IV(), dueAll = S.items.filter(isDue).sort(byNext), due = applyFocus(dueAll);
  const doneT = S.items.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length;
  const tot = due.length + doneT, pct = tot ? Math.round(doneT / tot * 100) : 0, w = weekCmp();
  const { streak, totalHits } = calcStreak();
  const remAll = S.items.filter(i => !i.done).length;

  // あいさつの一言（mikan・LINE WORKS の作り）：今の状態に合わせて声をかける
  const greet = !due.length
    ? (tot ? '今日の分はおわりました。おつかれさま！' : '今日の復習はありません。新しい問題を追加しよう')
    : !doneT
      ? (S.feat.streak && streak ? `${streak}日連続で勉強中。今日も1問から始めよう` : '今日も1問から始めよう')
      : `あと${due.length}問。この調子！`;
  // 1週間の○✓（Strava・mikan の作り）：月〜日のうち、1問でも解いた日に✓
  const wkDays = w.days.map(x => {
    const st = x.ca ? 'on' : x.a > TD ? 'fu' : '';
    return `<div class="hw-d ${st}${x.a === TD ? ' td' : ''}"><span>${DN[dow(x.a)]}</span><i aria-label="${x.ca ? '勉強した日' : x.a > TD ? 'これから' : '勉強していない日'}">${x.ca ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9"/></svg>' : ''}</i></div>`;
  }).join('');
  const flame = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5c.4 3-1.3 4.7-2.9 6.3C7.6 10.3 6 12 6 14.8 6 18.4 8.7 21 12 21s6-2.6 6-6.2c0-2.3-1-4-2.2-5.4-.3 1.4-1 2.4-2.1 2.9.4-3.6-.6-7-1.7-8.8Z"/></svg>';

  $('#hero').innerHTML = `
  <div class="hero-greet">${greet}</div>
  <div class="hero-top">
   <div class="grow">
    <div class="mut">${md(TD)}（${DN[new Date().getDay()]}）の復習</div>
    ${due.length ? `<div class="big"><span>残り</span><b>${due.length}</b><span>問</span></div>` : tot ? `<div class="big"><b>達成済み</b></div>` : `<div class="big"><span>残り</span><b>0</b><span>問</span></div>`}
    <div class="hstats" style="margin-top:4px">
     <span>今日解いた <b>${doneT}</b>問</span>
     <span>完了 <b>${S.items.filter(i => i.done).length}</b>問</span>
    </div>
   </div>
   <div class="ring hero-ring" style="--p:${pct}" role="img" aria-label="今日の${tot}問のうち${doneT}問おわり"><b>${doneT}<small>/${tot}</small></b></div>
  </div>
  <div class="hero-actions">
   <button type="button" class="btn p main-cta" data-act="godue">${due.length ? `復習を始める（${due.length}問）` : '進捗表を開く'}</button>
  </div>
  <div class="hero-wk">
   <div class="hw-streak">${S.feat.streak ? `<span class="hw-fl">${flame}</span><b>${streak}</b><small>日連続</small>` : '<small>今週</small>'}</div>
   <div class="hw-days">${wkDays}</div>
  </div>`;

  $('#hero').insertAdjacentHTML('beforeend', heroExtra());
  rBanners(dueAll);
  rDayRev(dueAll);

  const restDash = $('#restBtnDash');
  if (restDash) restDash.hidden = !(S.feat.rest && due.length > 0);

  rGoalCard(remAll);
  rStudyCard();

  const dueV = homeSid === 'all' ? due : due.filter(i => i.sid === homeSid);
  rHomeChips(due);
  $('#dueList').innerHTML = dueV.length
    ? dueV.slice(0, 30).map(i => {
        return `<div class="dr" data-item-id="${esc(i.id)}">
         <div class="dr-top">
          <div class="info" data-act="edit" data-id="${esc(i.id)}">
           <div class="meta"><span class="stag" style="--c:${sub(i.sid).color}">${esc(sub(i.sid).name)}</span><span>${i.stage >= 1 ? `${stLabel(i.stage, iv, i.done)} ・ ${i.hist.length + 1}回目` : '1回目'}</span>${i.memo ? `<span class="memo-pill">${esc(i.memo)}</span>` : ''}${metaExtra(i)}</div>
           <div class="lb">${esc(i.label)}</div>
          </div>
          <div class="row" style="gap:5px;flex:none">
           ${swBtnHtml(i)}
           ${moreBtn(i)}
          </div>
         </div>
         ${gradeRowBtns(i, iv)}
        </div>`;
      }).join('') + (dueV.length > 30 ? `<button class="btn g w" data-act="godue">他${dueV.length - 30}問を表示</button>` : '')
    : (S.items.length ? `<div class="empty">${tot ? '本日の復習達成' : '本日の復習なし'}</div>` : `<div class="empty">まだ問題がありません<div style="margin-top:12px"><button type="button" class="btn p" data-act="addfirst">最初の問題を追加する</button></div></div>`);

  $('#dueList').insertAdjacentHTML('afterbegin', focusNote(dueAll, due));

  const w0 = new Date().getDay(), rs = S.sch.filter(x => x.day === w0).sort(bySt), evs = S.ev.filter(e => e.date === TD), gs = S.goals.filter(g => g.date === TD);
  $('#tdTitle').textContent = `今日の予定（${DN[w0]}）`;
  $('#tdList').innerHTML = (gs.length + evs.length + rs.length)
    ? [
        ...gs.map(g => `<div class="li"><span class="tag due">試験</span><b class="grow">${esc(g.name)}</b></div>`),
        ...evs.map(e => `<div class="li"><span class="tag">予定</span><b class="grow">${esc(e.t)}</b></div>`),
        ...rs.map(x => `<div class="li"><span class="tm">${esc(x.s)}–${esc(x.e)}</span><div class="grow"><b>${esc(x.t)}</b><div class="mut">${sdot(x.sid)}${esc(sub(x.sid).name)}</div></div></div>`)
      ].join('')
    : '<div class="empty">予定なし</div>';

  $('#wkCard').hidden = !S.feat.week;
  if (S.feat.week) {
    $('#wkSumTxt').textContent = `${w.ta} / ${w.tb}`;
    $('#wkBody').innerHTML = cmpHtml();
  }

  $('#todoCard').hidden = !S.feat.todo;
  if (S.feat.todo) {
    const remTasks = S.tasks.filter(t => !t.done).length;
    $('#tdCnt').textContent = remTasks ? `残り${remTasks}` : `${S.tasks.length}件`;
    $('#tdL').innerHTML = S.tasks.length
      ? S.tasks.map(t => `<div class="li"><label class="row grow" style="flex-wrap:nowrap;cursor:pointer"><input type="checkbox" data-act="tt" data-id="${esc(t.id)}" ${t.done ? 'checked' : ''} style="width:22px;height:22px;min-height:0;flex:none"><span style="${t.done ? 'text-decoration:line-through;color:var(--mut)' : ''};word-break:break-word">${esc(t.t)}</span></label><button class="x" data-act="tdel" data-id="${esc(t.id)}" aria-label="削除">${SVG.x}</button></div>`).join('')
      : '<div class="mut" style="padding:8px 0">なし</div>';
  }
}

/* 科目ごとに完全分離 ＆ カスタムフィルタ（S.flts）対応 */
function getFlts() {
  if (!Array.isArray(S.flts) || !S.flts.length) S.flts = DEF_FLTS.map(x => ({ ...x }));
  return S.flts;
}
function activeFlts() {
  const fl = getFlts().filter(f => f.on);
  return fl.length ? fl : [getFlts()[0]];
}
function matchFltRule(i, rule) {
  const last = i.hist[i.hist.length - 1];
  switch (rule) {
    case 'all': return true;
    case 'active': return !i.done;
    case 'due': return isDue(i);
    case 'weak': return !i.done && !!last && last.g !== 'A';
    case 'c_only': return !i.done && !!last && last.g === 'C';
    case 'b_only': return !i.done && !!last && last.g === 'B';
    case 'a_only': return !i.done && !!last && last.g === 'A';
    case 'unstarted': return !i.done && i.hist.length === 0;
    case 'st1_2': return !i.done && (i.stage === 1 || i.stage === 2);
    case 'st3_4': return !i.done && (i.stage === 3 || i.stage === 4);
    case 'st5': return !i.done && i.stage >= 5;
    case 'done': return !!i.done;
    default: return true;
  }
}
function curFltObj() {
  const act = activeFlts();
  let f = act.find(x => x.id === flt);
  if (!f) {
    f = act[0];
    flt = f.id;
  }
  return f;
}
function cCount(i) {
  return i.hist.reduce((s, h) => s + (h.g === 'C' ? 1 : 0), 0);
}
// 検索用にそろえる：全角と半角、大文字と小文字、カタカナとひらがなを同じに扱う
const findText = t => String(t || '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const findWords = () => findText(qTxt).split(/\s+/).filter(Boolean); // 空白で区切ると、すべてを含む問題だけ
const findHit = (i, words) => { const text = findText(i.label + ' ' + (i.memo || '')); return words.every(w => text.includes(w)); };
function getList() {
  if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
  const scope = S.items.filter(i => i.sid === sid);
  const weak = new Set(scope.filter(i => matchFltRule(i, 'weak')));
  const curF = curFltObj();
  const words = findWords();
  let L = scope.filter(i => {
    if (!matchFltRule(i, curF.rule)) return false;
    return !words.length || findHit(i, words);
  });
  const srt = S.sort || 'reg';
  if (srt === 'name') {
    L = [...L].sort((a, b) => a.label.localeCompare(b.label, 'ja', { numeric: true }));
  } else if (srt === 'next') {
    L = [...L].sort(byNext);
  } else if (srt === 'c_desc') {
    L = [...L].sort((a, b) => cCount(b) - cCount(a) || byNext(a, b));
  } else if (srt === 'stage_asc') {
    L = [...L].sort((a, b) => (a.done - b.done) || (a.stage - b.stage) || byNext(a, b));
  } else if (curF.rule === 'due') {
    L = [...L].sort(byNext);
  }
  return { scope, weak, L, curF };
}
function listTitle() { return sub(sid).name; }
function emptyText() {
  const curF = curFltObj(), words = findWords();
  if (words.length) { // 検索で見つからない時は、ほかの絞り込みや科目にあるかを知らせる
    const hit = S.items.filter(i => findHit(i, words)), here = hit.filter(i => i.sid === sid).length;
    const at = [...(here ? [`この科目のほかの絞り込みに${here}問`] : []), ...S.subj.filter(x => x.id !== sid).map(x => [x, hit.filter(i => i.sid === x.id).length]).filter(x => x[1]).map(([x, n]) => `${esc(x.name)}に${n}問`)];
    return at.length ? `ここにはありません<br>${at.join('<br>')}` : '見つかりません';
  }
  const rest = S.subj.filter(x => x.id !== sid).map(x => [x, S.items.filter(i => i.sid === x.id && isDue(i)).length]).filter(x => x[1]);
  return curF.rule === 'due'
    ? '今日やる問題なし' + (rest.length ? `<br>残りは ${rest.map(([x, n]) => `${esc(x.name)} ${n}問`).join('、')}` : '')
    : curF.rule === 'all' && !S.items.some(i => i.sid === sid)
      ? '問題なし（右上の ＋ から追加できます）'
      : `「${curF.label}」に該当する問題なし`;
}

// 見出しの下の小さな文字：「残り4問・全7問」。絞り込みや検索で数が減っている時は「残り4問・3問を表示」（v26）
function lMetaText(scope, L) {
  const due = scope.filter(isDue).length;
  const doneT = scope.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length;
  return (due === 0 && doneT > 0 ? '今日の分は完了' : `残り${due}問`) + (L.length === scope.length ? `・全${scope.length}問` : `・${L.length}問を表示`);
}
function rRev() {
  const iv = IV(), { scope, L } = getList();
  const due = scope.filter(isDue);
  const doneT = scope.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length;
  const tot = due.length + doneT;
  const pct = tot ? Math.round(doneT / tot * 100) : (scope.length ? 100 : 0);
  const allDue = S.items.filter(isDue).length;
  const actFlts = activeFlts();
  const dueFlt = actFlts.find(f => f.rule === 'due');
  const allFlt = actFlts.find(f => f.rule === 'all') || actFlts[0];
  const toggleTargetId = dueFlt ? (flt === dueFlt.id ? allFlt.id : dueFlt.id) : allFlt.id;

  const tbCardHtml = `
   <div class="tb-main">
    <div class="tb-left">
     <div class="tb-badge-box ${due.length === 0 ? 'zero' : ''}" data-act="flt" data-id="${esc(toggleTargetId)}" style="cursor:pointer" title="今日やる問題に絞り込み">
      <small>残り</small>
      <b>${due.length}<span style="font-size:13px;font-weight:800;margin-left:1px">問</span></b>
     </div>
     <div class="tb-txt">
      <div class="tb-l"><span>${esc(listTitle())}</span>${due.length === 0 && tot > 0 ? '<span class="tag done">達成済み</span>' : ''}</div>
      <div class="tb-pills">
       <span class="tb-pill">実施 <b>${doneT}/${tot}</b></span>
       ${allDue !== due.length ? `<span class="tb-pill">全科目残り <b>${allDue}</b></span>` : ''}
      </div>
     </div>
    </div>
    <div class="ring s" style="--p:${pct}" title="達成率 ${pct}%"><b>${pct}%</b></div>
   </div>
   <div class="tb-prog-track" aria-hidden="true"><div class="tb-prog-fill" style="width:${pct}%"></div></div>`;

  // v26: 一番上の「残り◯問」のカードはやめ、残りの数は見出しの下に出す（#tbar は、上の帯が貼り付いたかを測る目印として残す）
  void tbCardHtml;
  $('#tbar').innerHTML = '';
  const mini = $('#fbMini');
  if (mini) { mini.dataset.id = toggleTargetId; mini.classList.toggle('zero', due.length === 0); $('#fbMiniN').textContent = String(due.length); }
  const fltKey = actFlts.map(f => `${f.id}:${f.label}:${f.bdg}`).join('|');
  const existingFltSeg = $('#fltSeg');
  if (existingFltSeg && existingFltSeg.dataset.fltKey === fltKey) {
    actFlts.forEach(f => {
      const btn = existingFltSeg.querySelector(`button[data-act="flt"][data-id="${CSS.escape(f.id)}"]`);
      if (!btn) return;
      const isOn = flt === f.id;
      btn.classList.toggle('on', isOn);
      btn.setAttribute('aria-selected', String(isOn));
      const n = scope.filter(i => matchFltRule(i, f.rule)).length;
      const bdgHtml = f.bdg === 'none' ? '' : (f.bdg === 'warn' && n > 0) ? `<span class="dn">${n}</span>` : `<span class="n">${n}</span>`;
      const nh = `${esc(f.label)}${bdgHtml}`; if (btn.innerHTML !== nh) btn.innerHTML = nh;
    });
  } else {
    $('#fbarSlot').innerHTML = `
     <div class="seg f fseg" id="fltSeg" data-flt-key="${esc(fltKey)}" role="tablist" aria-label="問題の絞り込み">
      ${actFlts.map(f => {
        const n = scope.filter(i => matchFltRule(i, f.rule)).length;
        const bdgHtml = f.bdg === 'none' ? '' : (f.bdg === 'warn' && n > 0) ? `<span class="dn">${n}</span>` : `<span class="n">${n}</span>`;
        return `<button class="${flt === f.id ? 'on' : ''}" data-act="flt" data-id="${esc(f.id)}" role="tab" aria-selected="${flt === f.id}">${esc(f.label)}${bdgHtml}</button>`;
      }).join('')}
     </div>
     <button type="button" class="fedit-btn" data-act="fltedit" title="絞り込みボタンをカスタマイズ" aria-label="絞り込みボタンをカスタマイズ">${SVG.tune}</button>`;
  }


  const subjBox = $('#subjChips');
  const prevSubjScroll = subjBox ? subjBox.scrollLeft : 0;
  rSubjSwitch(subjBox);
  if (subjBox) subjBox.style.setProperty('--chip-ac', sub(sid).color || 'var(--ac)');
  centerOn(subjBox, prevSubjScroll);
  fillSubjSel($('#aSubj'), sid);
  bulkPrev();

  $('#lTitle').textContent = listTitle();
  $('#lMeta').innerHTML = lMetaHtml(scope, L);
  const restRev = $('#restBtnRev');
  if (restRev) restRev.hidden = !(S.feat.rest && due.length > 0);
  const qEl = $('#qIn'), qClr = $('#qClr'), srtEl = $('#sortSel');
  if (qEl && document.activeElement !== qEl) qEl.value = qTxt;
  if (qClr) qClr.hidden = !qTxt;
  if (srtEl) srtEl.value = S.sort || 'reg';
  // 検索の欄は、虫めがねを押した時か、検索の文字が入っている時だけ出す
  const qBar = $('#qBar'), qBtn = $('#qBtn'), qShow = !!(qBar && (qBar.dataset.open === '1' || qTxt));
  if (qBar) qBar.hidden = !qShow;
  if (qBtn) { qBtn.classList.toggle('on', qShow); qBtn.setAttribute('aria-expanded', String(qShow)); }
  const v = curView();
  $$('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === v));
  $('#colsWrap').hidden = v !== 'table';
  // 「…」の中に何も無い時は、「…」ごと隠す
  const lhMore = $('#lhMore'), prB = $('#open-print-preview-btn');
  if (lhMore) lhMore.hidden = (!restRev || restRev.hidden) && v !== 'table' && (!prB || getComputedStyle(prB).display === 'none');
  $('#cols').value = String(S.cols);
  $('#cardList').hidden = v !== 'card';
  $('#tblWrap').hidden = v !== 'table';

  if (v === 'card') {
    pcFill(L, iv); // v60
    $$('#cardList .hist').forEach(h => { h.scrollLeft = h.scrollWidth; });
  } else {
    $('#cardList').innerHTML = '';
    $('#tbl').innerHTML = table(L, iv);
  }
  $('#rulesBody').innerHTML = rulesHtml(iv);
}

/* v60: 進捗表のカードは、画面の近くに来るまで中身の配置と描画をしない（見た目の指定は style の最後）。
   作り直した時に位置がずれないよう、カードごとに前の高さ（ふちと内側の余白をのぞいた、中身の高さ。小数まで）を覚えておいて渡す。
   まだ一度も見えていないカードの高さは、同じ種類のカードを1枚だけ測って決める（文字の大きさが変わっても合う） */
function pcInnerH(el) {
  const cs = getComputedStyle(el), h = parseFloat(cs.height);
  if (!(h > 0)) return 0;
  return cs.boxSizing === 'border-box'
    ? h - (parseFloat(cs.borderTopWidth) || 0) - (parseFloat(cs.borderBottomWidth) || 0) - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0)
    : h;
}
function pcHeights(cl) {
  const m = window._pcH || (window._pcH = new Map()), w = cl.clientWidth;
  if (!w) return m;
  if (m.w !== w) { m.clear(); m.w = w; }
  for (const el of cl.children) {
    const id = el.dataset.itemId;
    if (!id) continue;
    const h = pcInnerH(el);
    if (h > 0) m.set(id, h);
  }
  return m;
}
function pcFill(L, iv) {
  const cl = $('#cardList'), hs = pcHeights(cl);
  cl.innerHTML = L.length ? L.map(i => card(i, iv)).join('') : `<div class="empty" style="grid-column:1/-1">${emptyText()}</div>`;
  for (const el of cl.children) { const h = hs.get(el.dataset.itemId); if (h) el.style.containIntrinsicSize = 'auto ' + h + 'px'; }
  if (!cl.clientWidth) return;
  for (const [sel, name] of [['.pc.slim', '--pc-hs'], ['.pc:not(.slim)', '--pc-h']]) {
    const el = cl.querySelector(':scope > ' + sel);
    if (!el) continue;
    el.style.contentVisibility = 'visible';
    const h = pcInnerH(el);
    el.style.contentVisibility = '';
    if (h > 0 && cl.style.getPropertyValue(name) !== h + 'px') cl.style.setProperty(name, h + 'px');
  }
}
/* 5. 問題カード (.pc): 右上に「完了」ボタンを配置し、カード本体タップで編集、下部に A / B / C */
function card(i, iv) {
  const done = !!i.done, du = isDue(i), fr = isFresh(i), inD = !done && !fr && i.next ? dd(TD, i.next) : null, id = esc(i.id);
  const tag = done
    ? '<span class="tag done">完了</span>'
    : fr
      ? '<span class="tag" title="まだ解いていません">未実施</span>'
    : du
      ? '<span class="tag due">今日</span>'
      : inD === 1
        ? '<span class="tag">明日</span>'
        : inD != null
          ? `<span class="tag" title="次回の日付">${md(i.next)}</span>`
          : '';
  // v26: すっきりカード。記録は文字だけ（直近8回）。日付まで見たい時は「表」
  const hs = i.hist.slice(-8);
  const histTxt = i.hist.length ? `<span class="hgs" aria-label="これまでの記録 ${i.hist.map(h => h.g).join(' ')}">${i.hist.length > 8 ? '<i>…</i>' : ''}${hs.map(h => `<b class="hg${h.g}">${h.g}</b>`).join('')}</span>` : '';
  return `<article class="pc ${du ? 'due' : ''} ${done ? 'done' : ''}" data-item-id="${id}">
 <div class="pc-h">
  ${S.feat.reorder && (S.sort || 'reg') === 'reg' && !qTxt.trim() ? `<span class="drag-h" aria-label="長押しして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>` : ''}
  <div class="pc-title-box" data-act="edit" data-id="${id}" title="タップして問題名・メモ・履歴を編集">
   <div class="lb">${esc(i.label) || '（名前なし）'}</div>
  </div>
  <div class="pc-top-actions">
   ${swBtnHtml(i)}
   ${tag}
   ${moreBtn(i)}
  </div>
 </div>
 <div class="meta pc-meta" data-act="edit" data-id="${id}" style="cursor:pointer"><span>${stLabel(i.stage, iv, done)}</span>${histTxt}${metaExtra(i)}</div>
 ${i.memo ? `<div class="pc-memo" data-act="edit" data-id="${id}" style="cursor:pointer">${esc(i.memo)}</div>` : ''}
 ${gradeRowBtns(i, iv)}</article>`;
}

/* 1, 2, 3. 表（一覧シート）：1列目スリム2段構成、各回セル縦2段化（1回目/初回）、右端は上段A/B/C＋下段完了 */
function table(L, iv) {
  const n = S.cols;
  const head = `<thead><tr><th>問題名</th>${Array.from({ length: n }, (_, k) => `<th>${k === 0 ? '1回目<div style="font-weight:600;font-size:11px;color:var(--mut)">初回</div>' : `${k + 1}回目`}</th>`).join('')}<th>段階・次回</th><th>記録・完了</th></tr></thead>`;
  if (!L.length) return head + `<tbody><tr><td colspan="${n + 3}" style="position:static;text-align:center;max-width:none;color:var(--mut);padding:28px">${emptyText()}</td></tr></tbody>`;
  return head + '<tbody>' + L.map(i => {
    const done = !!i.done, du = isDue(i), id = esc(i.id);
    return `<tr data-item-id="${id}">
     <td class="ck" data-act="edit" data-id="${id}" title="タップして編集：${esc(i.label)}">
      <div class="t-first"><b>${esc(i.label)}</b>${i.memo ? `<span class="memo-pill">${esc(i.memo)}</span>` : ''}${metaExtra(i)}</div>
     </td>
     ${Array.from({ length: n }, (_, k) => {
       const h = i.hist[k];
       return `<td class="ck" data-act="edit" data-id="${id}">${h ? `<div class="tcell"><span class="td-d">${md(h.d)}</span><span class="g g${h.g}">${h.g}</span></div>` : '<span style="color:var(--sub)">–</span>'}</td>`;
     }).join('')}
     <td class="ck" data-act="edit" data-id="${id}">${done ? '<span class="tag done">完了</span>' : `<div class="mut" style="font-size:11px">${stLabel(i.stage, iv, false)}</div><b style="${du ? 'color:var(--ac-text)' : ''}">${md(i.next)}${du ? '・今日' : ''}</b>`}</td>
     <td>
      <div class="tg">
       <div class="tg-top">
        ${['A', 'B', 'C'].map(g => `<button type="button" class="gb" data-act="g" data-id="${id}" data-g="${g}" title="${g === 'A' ? '次の段階へ（6回目以降は毎月）' : g === 'B' ? '段階維持・' + nd(iv.s2) : '段階を1つ下げて' + nd(iv.c) + 'にやり直し'}">${g}</button>`).join('')}
       </div>
       <button type="button" class="done-btn ${done ? 'is-done' : ''}" data-act="done" data-id="${id}">${done ? SVG.undo : SVG.check}<span>${done ? '復習に戻す' : '完了'}</span></button>
      </div>
     </td>
    </tr>`;
  }).join('') + '</tbody>';
}

function rulesHtml(iv) {
  return `<div class="flow"><span class="st">1回目<small>初回</small></span><span class="ar">→${nd(iv.s1)}→</span><span class="st">2回目</span><span class="ar">${nd(iv.s2)}→</span><span class="st">3回目</span><span class="ar">A→${nd(iv.s3)}→</span><span class="st">4回目</span><span class="ar">A→${nd(iv.s4)}→</span><span class="st">5回目以降<small>${nd(iv.s5)}周期</small></span></div>
 <div class="rl">
  <span class="tag">1回目</span><span>初回実施の<b>${nd(iv.s1)}</b>に2回目を実施</span>
  <span class="tag">2回目</span><span>A・Bなら段階2へ進み、<b>${nd(iv.s2)}</b>に3回目（Cなら<b>${nd(iv.c)}</b>にもう一度）</span>
  <span class="g gA">A</span><span>次段階へ進行（段階5以降はずっと<b>${nd(iv.s5)}</b>周期）</span>
  <span class="g gB">B</span><span>段階を維持して<b>${nd(iv.s2)}</b>に再復習</span>
  <span class="g gC">C</span><span>段階を1つ下げて・<b>${nd(iv.c)}</b>にやり直し</span>
  <span class="tag done">完了</span><span>「完了」ボタンでいつでも復習対象から除外・復帰</span>
 </div>`;
}

/* ==========================================================================
   5. スケジュール（週間予定・月間予定・年間予定）
   ========================================================================== */
function rSch() {
  $$('#schSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === smode));
  $('#sW').hidden = smode !== 'w';
  $('#sM').hidden = smode !== 'm';
  $('#sY').hidden = smode !== 'y';
  $('#cmpBox').innerHTML = cmpHtml();
  if (smode === 'w') rWeek();
  else if (smode === 'm') rMonth();
  else rYear();
}
function schLi(x) {
  return `<div class="li"><span class="tm">${esc(x.s)}–${esc(x.e)}</span><div class="grow"><b style="word-break:break-word">${esc(x.t)}</b><div class="mut">${sdot(x.sid)}${esc(sub(x.sid).name)}</div></div><button class="x" data-act="wdel" data-id="${esc(x.id)}" aria-label="削除">${SVG.x}</button></div>`;
}
function rWeek() {
  const td = new Date().getDay(), ch = $('#dayChips'), bd = $('#wkBoard');
  if (mob()) {
    const prevDayScroll = ch.scrollLeft;
    ch.hidden = false;
    if (ch.dataset.dayInit === String(td) && ch.querySelectorAll('button.chip[data-act="sday"]').length === 7) {
      ORDER.forEach(d => {
        const btn = ch.querySelector(`button.chip[data-act="sday"][data-id="${d}"]`);
        if (!btn) return;
        btn.classList.toggle('on', d === sday);
        const nEl = btn.querySelector('.n');
        if (nEl) nEl.textContent = String(S.sch.filter(x => x.day === d).length);
      });
    } else {
      ch.dataset.dayInit = String(td);
      ch.innerHTML = ORDER.map(d => `<button class="chip ${d === sday ? 'on' : ''}${d === td ? ' tdy' : ''}" data-act="sday" data-id="${d}"${d === td ? ` aria-label="${DN[d]}（今日）"` : ''}><span class="clbl">${DN[d]}</span><span class="n">${S.sch.filter(x => x.day === d).length}</span></button>`).join('');
    }
    centerOn(ch, prevDayScroll);
    const L = S.sch.filter(x => x.day === sday).sort(bySt);
    bd.className = 'card';
    bd.innerHTML = `<div class="ch"><h2 class="h2">${DN[sday]}曜日の予定</h2></div>` + (L.length ? L.map(schLi).join('') : '<div class="empty">予定はありません</div>');
  } else {
    ch.hidden = true;
    bd.className = 'wk';
    bd.innerHTML = ORDER.map(d => {
      const L = S.sch.filter(x => x.day === d).sort(bySt);
      return `<div class="day ${d === td ? 'td' : ''}"><div class="row sb"><b>${DN[d]}曜${d === td ? '（今日）' : ''}</b><span class="mut">${L.length}件</span></div>${L.length ? L.map(x => `<div class="ev"><div class="row sb" style="flex-wrap:nowrap"><span class="tm">${esc(x.s)}–${esc(x.e)}</span><button class="x" data-act="wdel" data-id="${esc(x.id)}" aria-label="削除">${SVG.x}</button></div><b>${esc(x.t)}</b><span class="mut">${sdot(x.sid)}${esc(sub(x.sid).name)}</span></div>`).join('') : '<div class="mut" style="padding:16px 0;text-align:center">なし</div>'}</div>`;
    }).join('');
  }
  fillSubjSel($('#wSubj'));
  if (!$('#wDay').dataset.touched) $('#wDay').value = String(sday);
}
function rMonth() {
  const y = calY, m = calM, first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), off = (first.getDay() + 6) % 7, pre = `${y}-${p2(m)}-`;
  if (!selD.startsWith(pre)) selD = TD.startsWith(pre) ? TD : pre + '01';
  $('#mTitle').textContent = `${y}年${m}月`;
  const done = new Map(), due = new Map();
  for (const i of S.items) {
    for (const h of i.hist) done.set(h.d, (done.get(h.d) || 0) + 1);
    if (!i.done && !isFresh(i) && i.next) due.set(i.next, (due.get(i.next) || 0) + 1);
  }
  let h = '';
  for (let k = 0; k < off; k++) h += '<div class="cd o" aria-hidden="true"></div>';
  for (let d = 1; d <= days; d++) {
    const iso = pre + p2(d), dn = done.get(iso) || 0, du = due.get(iso) || 0, evs = S.ev.filter(e => e.date === iso), gs = S.goals.filter(g => g.date === iso);
    h += `<button class="cd ${iso === TD ? 'td' : ''} ${iso === selD ? 'sel' : ''}" data-act="cday" data-id="${iso}" aria-label="${m}月${d}日"><span class="cn">${d}</span><span class="cb">${dn ? `<i class="k1">済${dn}</i>` : ''}${du ? `<i class="k2">復${du}</i>` : ''}</span><span class="ce">${gs.map(g => `<em class="gl">${esc(g.name)}</em>`).join('')}${evs.map(e => `<em>${esc(e.t)}</em>`).join('')}</span><span class="cdots">${gs.length ? '<i></i>' : ''}${evs.length ? '<i class="e"></i>' : ''}</span></button>`;
  }
  const rest = (7 - (off + days) % 7) % 7;
  for (let k = 0; k < rest; k++) h += '<div class="cd o" aria-hidden="true"></div>';
  $('#cal').innerHTML = h;

  const d = selD, w = dow(d), evs = S.ev.filter(e => e.date === d), gs = S.goals.filter(g => g.date === d), its = S.items.filter(i => !i.done && !isFresh(i) && i.next === d), rs = S.sch.filter(x => x.day === w).sort(bySt);
  $('#dayDet').innerHTML = `<div class="ch"><h2 class="h2">${+d.slice(5, 7)}月${+d.slice(8)}日（${DN[w]}）${d === TD ? ' ・ 今日' : ''}</h2></div>
 <div class="hstats"><span>実施回数 <b>${done.get(d) || 0}</b>回</span><span>復習予定 <b>${due.get(d) || 0}</b>問</span></div>
 ${gs.map(g => `<div class="pl gl">${esc(g.name)}</div>`).join('')}
 ${evs.map(e => `<div class="pl"><span>${esc(e.t)}</span><button class="x" data-act="evdel" data-id="${esc(e.id)}" aria-label="削除">${SVG.x}</button></div>`).join('')}
 ${its.length ? `<div class="mut" style="margin-top:8px">この日の復習予定：${its.slice(0, 8).map(i => esc(i.label)).join('、')}${its.length > 8 ? ` ほか${its.length - 8}問` : ''}</div>` : ''}
 ${rs.length ? `<div class="mut" style="margin-top:4px">週間ルーティン：${rs.map(x => `${esc(x.s)} ${esc(x.t)}`).join('、')}</div>` : ''}
 ${!gs.length && !evs.length && !its.length && !rs.length ? '<div class="mut" style="margin-top:6px">予定なし</div>' : ''}`;
  $('#evD').value = d;
}
function rYear() {
  const y = calY, cy = new Date().getFullYear(), cm = new Date().getMonth() + 1, cnt = new Array(13).fill(0);
  $('#yTitle').textContent = `${y}年`;
  for (const i of S.items) for (const h of i.hist) if (+h.d.slice(0, 4) === y) cnt[+h.d.slice(5, 7)]++;
  let h = '';
  for (let m = 1; m <= 12; m++) {
    const pre = `${y}-${p2(m)}-`, gs = S.goals.filter(g => (g.date || '').startsWith(pre)), ps = S.yp.filter(p => p.y === y && p.m === m), evs = S.ev.filter(e => e.date.startsWith(pre)).sort((a, b) => a.date.localeCompare(b.date));
    h += `<div class="mo ${y === cy && m === cm ? 'cur' : ''}"><button class="mo-h" data-act="ymon" data-id="${m}"><b>${m}月</b><span class="mut">実施 ${cnt[m]}問 ›</span></button>${gs.map(g => `<div class="pl gl">${md(g.date)} ${esc(g.name)}</div>`).join('')}${ps.map(p => `<div class="pl"><span>${esc(p.t)}</span><button class="x" data-act="ypdel" data-id="${esc(p.id)}" aria-label="削除">${SVG.x}</button></div>`).join('')}${evs.slice(0, 3).map(e => `<div class="mut" style="padding:3px 2px">・${md(e.date)} ${esc(e.t)}</div>`).join('')}${evs.length > 3 ? `<div class="mut">ほか${evs.length - 3}件</div>` : ''}${!gs.length && !ps.length && !evs.length ? '<div class="mut" style="padding:6px 0">予定なし</div>' : ''}</div>`;
  }
  $('#yGrid').innerHTML = h;
  if (!$('#ypM').dataset.touched) $('#ypM').value = String(y === cy ? cm : 1);
}

/* ==========================================================================
   6. 使い方ガイド
   ========================================================================== */
function guideItems(iv) {
  return [
    ['1. 基本の使い方', `・今日やる問題を解いたら、A（できた）／B（あいまい）／C（できない）を押すだけです。\n・次の復習日は自動で決まります（1回目の次は${nd(iv.s1)}、Aが続くと${nd(iv.s2)}→${nd(iv.s3)}→${nd(iv.s4)}→以降${nd(iv.s5)}ごと。2回目はA・Bなら${nd(iv.s2)}。Bは段階そのままで${nd(iv.s2)}、Cは段階を1つ下げて${nd(iv.c)}）。\n・やらなかった問題は翌日に自動で繰り越されます。`],
    ['2. スワイプと「…」メニュー', `・問題を右へスワイプ＝完了、左へスワイプ＝明日へ送る。\n・右上の「…」から、タイマー・写真の追加・編集ができます。`],
    ['3. 問題の追加・写真', `・「進捗表」の「問題を追加」から1問ずつ、または連番でまとめて登録できます（最大300問）。\n・編集画面から問題集のページなどの写真を付けられます。`],
    ['4. 分析', `・「分析」タブで、学習カレンダー、ミス原因（メモに「計算ミス」などと書くと集計）、Cが多い問題、科目別の進み具合、1日の目標の達成状況が見られます。`],
    ['5. データを守る', `・自動バックアップをオンにすると、毎日この端末に保存されます（14日分）。\n・「今すぐバックアップ」で写真も含めた全データを1つのファイルに保存できます。\n・Claude上ではClaudeのアカウントに、HTML版ではFirebaseに自動で同期できます。`],
    ['6. PDF出力・印刷', `・「PDF / 印刷」からA4の横向き・縦向きで出力できます。`]
  ];
}
function rGd() {
  $('#gdList').innerHTML = guideItems(IV()).map((g, k) => `<details class="gd" ${k === 0 ? 'open' : ''}><summary>${esc(g[0])}</summary><div class="gdb">${esc(g[1])}</div></details>`).join('') +
    S.guide.map(g => `<details class="gd"><summary>${esc(g.t)}</summary><div class="gdb">${esc(g.d)}<div style="margin-top:10px"><button class="btn sm danger" data-act="gdel" data-id="${esc(g.id)}">このメモを削除</button></div></div></details>`).join('');
}

/* ==========================================================================
   7. ハンバーガーメニュー ＆ よく使う順のカテゴリ設定
   ========================================================================== */
const FEATS = [
  ['streak', '連続学習日数・累計演習数', 'ホーム上部に連続達成日数と累計演習回数を表示'],
  ['count', '目標試験カウントダウン', '試験日までの残り日数を表示'],
  ['pace', '試験日からの1日逆算ペース', '目標試験チップに「未完了〇問・1日〇問ペース」を表示'],
  ['rest', '休養日（明日へ1日送る）ボタン', '今日やる問題をまとめて翌日へスライドするボタンを表示'],
  ['timer', '問題ごとのストップウォッチ', '各問題カードに解答時間を計測・記録するタイマーを表示'],
  ['week', '週間比較グラフ', '今週と先週の問題数比較パネルを表示'],
  ['todo', 'やることメモ（ToDo）', 'ホーム下部にToDoリストを表示'],
  ['haptic', '振動フィードバック', '評価・スワイプ・並べ替えのときに軽く振動（Androidのみ）']
];
const SECT_TITLES = {
  home: '設定',
  subj: '1. 科目・単元',
  goal: '2. 目標',
  app: '7. 通知・アプリ化',
  iv: '3. 復習間隔（日数）',
  data: '4. バックアップ・同期',
  view: '5. テーマ・表示項目',
  acct: '6. アカウント切替'
};
function curTheme() {
  try { return localStorage.getItem(LS_TH) || 'light'; } catch (e) { return 'light'; }
}
/* 画面のいちばん上（時計の所）の色を、背景に合わせる */
function syncBarColor() {
  const m = document.querySelector('meta[name="theme-color"]'), c = getComputedStyle(document.body).backgroundColor;
  if (m && /^rgb/.test(c) && !/, 0\)$/.test(c)) m.content = c;
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(syncBarColor));
function setTheme(th) {
  const r = document.documentElement;
  r.classList.add('th-sw'); // 文字と面の色がずれて変わり、途中で文字が消えて見えるのを防ぐ
  clearTimeout(setTheme.t);
  setTheme.t = setTimeout(() => r.classList.remove('th-sw'), 120);
  if (th === 'light' || th === 'dark') r.setAttribute('data-theme', th);
  else r.removeAttribute('data-theme');
  try { localStorage.setItem(LS_TH, th); } catch (e) {}
  rMenu();
  syncBarColor();
}
function showMenuSect(sect) {
  const mb = $('#menuBody');
  if (menuSect === 'home' && mb && $('#dMenu').open) showMenuSect.y = mb.scrollTop;
  menuSect = SECT_TITLES[sect] ? sect : 'home';
  $('#menuTitle').textContent = SECT_TITLES[menuSect];
  for (const k of Object.keys(SECT_TITLES)) {
    const el = $('#ms-' + k);
    if (el) el.hidden = k !== menuSect;
  }
  rMenu();
  const curPane = $('#ms-' + menuSect);
  if (curPane) animateSoftSwap(curPane, sect === 'home' ? -1 : 1);
  const b = $('#menuBody');
  if (b) b.scrollTop = menuSect === 'home' && $('#dMenu').open ? showMenuSect.y || 0 : 0;
}
function openMenu(sect = 'home') {
  const iv = IV();
  for (const k of IVK) $('#iv_' + k).value = iv[k];
  showMenuSect(sect);
  openD('dMenu');
}
function rMenu() {
  const iv = IV(), th = curTheme();
  $('#msSubSubj').textContent = `${S.subj.length}科目・全${S.items.length}問`;
  $('#msSubGoal').textContent = S.goals.length ? S.goals.map(g => g.name).join('・') : '未設定';
  $('#msSubIv').textContent = `${nd(iv.s1)} → ${nd(iv.s2)} → ${nd(iv.s3)} → ${nd(iv.s4)} → ${nd(iv.s5)}`;
  $('#msSubSync').textContent = Cloud.ad ? (Cloud.kind === 'claude' ? 'Claudeで同期中' : 'Firebaseで同期中') : (R.autoBk === false ? '自動バックアップ：オフ' : '自動バックアップ：オン');
  $('#msSubView').textContent = th === 'dark' ? 'ダーク' : th === 'light' ? 'ホワイト' : '自動';
  $('#msSubAcct').textContent = `${pname()}（全${R.profiles.length}件）`;

  $$('#thSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === th));
  $$('#moSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === curMotion()));
  const msFlt = $('#msFltSummary');
  if (msFlt) msFlt.textContent = `表示中：${activeFlts().map(f => f.label).join(' ／ ')}`;
  const fListEl = $('#featList');
  if (fListEl) {
    if (fListEl.children.length === FEATS.length) {
      FEATS.forEach(([k]) => {
        const sw = fListEl.querySelector(`[data-act="feat"][data-id="${k}"]`);
        if (sw) {
          sw.classList.toggle('on', !!S.feat[k]);
          sw.setAttribute('aria-checked', String(!!S.feat[k]));
        }
      });
    } else {
      fListEl.innerHTML = FEATS.map(([k, n, d]) => `<div class="tgl"><div><b>${n}</b><div class="mut">${d}</div></div><button type="button" class="sw ${S.feat[k] ? 'on' : ''}" data-act="feat" data-id="${k}" role="switch" aria-checked="${!!S.feat[k]}" aria-label="${n}"></button></div>`).join('');
    }
  }
  $('#subjList').innerHTML = S.subj.map(s => `<div class="li"><button type="button" class="cdotbtn" data-act="scolor" data-id="${esc(s.id)}" style="--c:${s.color}" aria-label="科目の色を変える"></button><input value="${esc(s.name)}" data-chg="srn" data-id="${esc(s.id)}" class="grow" aria-label="科目名"><span class="mut" style="white-space:nowrap">${S.items.filter(i => i.sid === s.id).length}問</span><button type="button" class="btn sm danger" data-act="sdel" data-id="${esc(s.id)}">削除</button></div>`).join('');
  $('#acList').innerHTML = R.profiles.map(p => {
    const cur = p.id === R.active, st = R.data[p.id];
    return `<div class="li"><input value="${esc(p.name)}" data-chg="acrn" data-id="${esc(p.id)}" class="grow" aria-label="アカウント名"><span class="mut" style="white-space:nowrap">${st ? st.items.length : 0}問</span>${cur ? '<span class="tag due">使用中</span>' : `<button type="button" class="btn sm p" data-act="asw" data-id="${esc(p.id)}">切り替え</button><button type="button" class="btn sm danger" data-act="adel" data-id="${esc(p.id)}">削除</button>`}</div>`;
  }).join('');
  const cInp = $('#cloudSyncInput');
  if (cInp && document.activeElement !== cInp) cInp.value = S.syncId || '';
  rSync();
  rMenuExt();
}

function rFltEdit() {
  const fl = getFlts(), onCnt = fl.filter(x => x.on).length;
  const listEl = $('#fltEditList');
  if (!listEl) return;
  listEl.innerHTML = fl.map((f, idx) => `
   <div class="fltr ${f.on ? '' : 'off'}" data-id="${esc(f.id)}" data-item-id="${esc(f.id)}">
    <span class="drag-h" aria-label="長押しして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>
    <button type="button" class="sw ${f.on ? 'on' : ''}" data-act="flttgl" data-id="${esc(f.id)}" role="switch" aria-checked="${!!f.on}" title="表示ON/OFF"></button>
    <input class="flt-lbl" value="${esc(f.label)}" data-chg="fltlbl" data-id="${esc(f.id)}" placeholder="表示名" aria-label="ボタン表示名">
    <select class="flt-rule" data-chg="fltrule" data-id="${esc(f.id)}" aria-label="抽出条件">
     ${FLT_RULES.map(([rk, rl]) => `<option value="${rk}" ${f.rule === rk ? 'selected' : ''}>${rl}</option>`).join('')}
    </select>
    <select class="flt-bdg" data-chg="fltbdg" data-id="${esc(f.id)}" aria-label="件数バッジ">
     ${FLT_BDGS.map(([bk, bl]) => `<option value="${bk}" ${f.bdg === bk ? 'selected' : ''}>${bl}</option>`).join('')}
    </select>
    <div class="fltr-btns">
     <button type="button" class="x" data-act="fltdel" data-id="${esc(f.id)}" aria-label="削除">${SVG.x}</button>
    </div>
   </div>`).join('');
  const info = $('#fltCntInfo');
  if (info) info.textContent = `表示中 ${onCnt}個 / 全${fl.length}個`;
  rSortOpts();
}

function switchAcct(id, quiet) {
  if (!R.data[id]) return;
  R.active = id;
  S = R.data[id];
  syncOverdueRollover(S);
  sid = S.subj[0].id;
  flt = 'all';
  saveLocal();
  rMenu();
  render();
  if (!quiet) toast(`アカウント「${pname()}」に切り替えました`);
}

/* ==========================================================================
   8. 問題の記録・完了切替・履歴編集・連番追加
   ========================================================================== */
function grade(id, g) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  if (swId === id) {
    clearInterval(swT);
    i.lastSec = Math.max(1, Math.round((Date.now() - swStart) / 1000));
    swId = null;
    swSec = 0;
  }
  const t = today(), iv = IV(), first = !(i.stage >= 1), h = { d: t, g, ps: i.stage, pn: i.next, pd: i.done }, r = step(i.stage, t, g, iv);
  i.hist.push(h);
  i.stage = r.stage;
  i.next = r.next;
  i.done = false;
  if (i.hist.length > S.cols && S.cols < 20) S.cols = Math.min(20, i.hist.length);
  commit();
  toast(
    first
      ? `1回目（${g}）を記録 → 次回 ${md(i.next)}`
      : g === 'A'
        ? `Aを記録：${stLabel(i.stage, iv, false)} → 次回 ${md(i.next)}`
        : g === 'B'
          ? `B（段階維持）を記録 → 次回 ${md(i.next)}`
          : `C（やり直し）を記録 → 次回 ${md(i.next)}`,
    () => {
      const it = S.items.find(x => x.id === id);
      if (!it) return;
      let k = it.hist.indexOf(h);
      if (k < 0) k = it.hist.findLastIndex(x => x.d === h.d && x.g === h.g);
      if (k < 0) { toast(UNDO_NG); return; }
      const newest = k === it.hist.length - 1, [last] = it.hist.splice(k, 1); // 後の採点がある時は、それを残す
      if (newest && last.ps !== undefined) {
        it.stage = last.ps;
        it.next = last.pn || '';
        it.done = !!last.pd;
      } else {
        // 後の採点が覚えている「採点する前の段階」は、消した採点の分ずれるので直す（すぐ後は引きつぎ、その先は計算し直す）
        it.hist.slice(k).forEach((x, j) => { delete x.ps; delete x.pn; delete x.pd; if (!j && last.ps !== undefined) Object.assign(x, { ps: last.ps, pn: last.pn, pd: last.pd }); });
        const c = compute(sortH(it.hist), IV());
        it.stage = c.stage;
        it.next = it.hist.length ? c.next : today();
      }
      commit();
      toast('記録を取り消しました');
    }
  );
}
/* 取り消し：操作の後に採点したり変えたりした問題は、戻さずにそのまま残す */
const UNDO_NG = '後で変わっているため、戻しませんでした';
const undoMark = i => ({ id: i.id, was: { next: i.next, stage: i.stage, done: !!i.done } });
const undoSeal = (m, i) => { m.now = { next: i.next, stage: i.stage, done: !!i.done }; m.n = i.hist.length; return m; };
function undoBack(m) {
  const it = S.items.find(x => x.id === m.id);
  if (!it || it.hist.length !== m.n || it.next !== m.now.next || it.stage !== m.now.stage || !!it.done !== m.now.done) return false;
  Object.assign(it, m.was);
  return true;
}
function toggleDoneItem(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  const mk = undoMark(i);
  i.done = !i.done;
  if (!i.done && (!isISO(i.next) || i.next < today())) {
    const c = compute(sortH(i.hist), IV());
    i.stage = c.stage;
    i.next = i.hist.length ? c.next : today();
  }
  undoSeal(mk, i);
  commit();
  toast(
    i.done ? `「${i.label}」を完了に切り替えました` : `「${i.label}」を復習対象に戻しました（次回 ${md(i.next)}）`,
    () => {
      const ok = undoBack(mk);
      commit();
      toast(ok ? '元に戻しました' : UNDO_NG);
    }
  );
}
function hrow(h, k) {
  return `<div class="hr" data-g="${h.g}"><span class="hn">${k + 1}回目</span><input type="date" max="${today()}" value="${esc(h.d)}" data-chg="hd" aria-label="実施日"><div class="seg">${['A', 'B', 'C'].map(g => `<button type="button" class="${g === h.g ? 'on' : ''}" data-act="hg" data-id="${g}">${g}</button>`).join('')}</div><button type="button" class="x" data-act="hdel" aria-label="この回を削除">${SVG.x}</button></div>`;
}
function renum() {
  $$('#eHist .hr').forEach((r, k) => { r.querySelector('.hn').textContent = `${k + 1}回目`; });
  $('#eHistEmpty').hidden = $$('#eHist .hr').length > 0;
}
function readHist() {
  return $$('#eHist .hr').map(r => ({ d: fixD(r.querySelector('input').value) || today(), g: r.dataset.g }));
}
function preview() {
  const h = sortH(readHist()), c = compute(h, IV());
  $('#eStage').value = String(c.stage);
  $('#eNext').value = h.length ? c.next : today();
}
function rEditDoneUI() {
  const subEl = $('#eDoneSub'), btn = $('#eDoneBtn');
  if (!subEl || !btn) return;
  if (edDone) {
    subEl.textContent = '完了';
    btn.textContent = '復習に戻す';
    btn.className = 'btn sm ok';
  } else {
    subEl.textContent = '復習中';
    btn.textContent = '完了にする';
    btn.className = 'btn sm';
  }
}
function openEdit(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  edId = id;
  edDone = !!i.done;
  const iv = IV();
  $('#eLabel').value = i.label;
  $('#eMemo').value = i.memo || '';
  $('#eSec').value = i.lastSec ? String(i.lastSec) : '';
  fillSubjSel($('#eSubj'), i.sid);
  $('#eStage').innerHTML = [0, 1, 2, 3, 4, 5].map(s => `<option value="${s}">${stLabel(s, iv, false)}</option>`).join('');
  $('#eHist').innerHTML = i.hist.map(hrow).join('');
  renum();
  $('#eStage').value = String(Math.min(5, i.stage));
  $('#eNext').value = i.next || today();
  rEditDoneUI();
  const b = $('#eDel');
  b.textContent = '削除';
  b.classList.remove('confirm-arm');
  delete b.dataset.arm;
  openD('dEdit');
}
const nameKey = t => findText(t).replace(/\s+/g, ''); // 同じ名前かどうかを比べる時の形
// 続けて追加する時の、次の名前。「問3」→「問4」。「3.商品売買」のように番号の後に章名がある時は、章名は次と違うので「4.」まで入れる
function nextLabel(l) {
  const m = l.match(/^(.*?)(\d+)(\D*)$/);
  if (!m) return { label: '', typeName: false };
  const head = m[1] + (parseInt(m[2], 10) + 1), named = m[3].match(/^([^.．、:：\s]{0,2}[.．、:：\s]+)[^.．、:：\s]/);
  return { label: head + (named ? named[1] : m[3]), typeName: !!named };
}
const DATE_NG = '日付は、今日までの日を選んでください'; // 解いた日が先の日だと、連続日数や次の復習の日がずれる
function addItems() {
  if (aGrade !== 'NONE' && fixD($('#aDate').value) > today()) { toast(DATE_NG); return; }
  const tsid = $('#aSubj').value || S.subj[0].id, g = aGrade, d = fixD($('#aDate').value) || today(), iv = IV();
  sid = tsid;
  const memoVal = $('#aMemo') ? $('#aMemo').value.trim() : '';
  const have = new Set(S.items.filter(x => x.sid === tsid).map(x => nameKey(x.label)));
  const mk = (label, memo = '') => {
    const hist = g === 'NONE' ? [] : [{ d, g }], c = compute(hist, iv);
    return { id: uid('i'), sid: tsid, label, memo, lastSec: 0, hist, stage: c.stage, next: hist.length ? c.next : today(), done: false };
  };
  if (aMode === 'one') {
    const l = $('#aLabel').value.trim();
    if (!l) { $('#aLabel').focus(); toast('問題名（または番号）を入力してください'); return; }
    const it = mk(l, memoVal);
    S.items.push(it);
    const nx = nextLabel(l);
    $('#aLabel').value = nx.label;
    if ($('#aMemo')) $('#aMemo').value = '';
    commit();
    toast(`${have.has(nameKey(l)) ? '同じ名前の問題がもうあります。' : ''}「${l}」を追加 → ${it.hist.length ? '次回 ' + md(it.next) : '最初にA・B・Cを付けた日から復習が始まります'}`, () => {
      S.items = S.items.filter(x => x.id !== it.id);
      commit();
    });
    $('#aLabel').focus();
    try { if (nx.typeName) $('#aLabel').setSelectionRange(nx.label.length, nx.label.length); else $('#aLabel').select(); } catch (e) {}
  } else {
    const pre = $('#bPre').value.trim(), suf = $('#bSuf').value.trim();
    const a = parseInt($('#b1').value, 10), b = parseInt($('#b2').value, 10);
    if (!Number.isFinite(a) || !Number.isFinite(b)) { toast('開始番号と終了番号を入力してください'); return; }
    if (b < a) { toast('終了番号は開始番号以上にしてください'); return; }
    const n = b - a + 1;
    if (n > 300) { toast('一度に追加できるのは300問までです'); return; }
    // 全部がもうある時は、ボタンの押し直しとみて足さない（同じ問題が2組できるのを防ぐ）
    if (Array.from({ length: n }, (_, k) => nameKey(`${pre}${a + k}${suf}`)).every(k => have.has(k))) { toast(`「${pre}${a}${suf}」〜「${pre}${b}${suf}」は、もうすべてあります`); return; }
    const ids = new Set();
    let same = 0;
    for (let k = a; k <= b; k++) {
      const it = mk(`${pre}${k}${suf}`);
      if (have.has(nameKey(it.label))) same++;
      ids.add(it.id);
      S.items.push(it);
    }
    commit();
    toast(`「${pre}${a}${suf}」〜「${pre}${b}${suf}」の${n}問を追加しました${same ? `。うち${same}問は、同じ名前がもうあります` : ''}`, () => {
      S.items = S.items.filter(x => !ids.has(x.id));
      commit();
    });
  }
}
function bulkPrev() {
  const pre = $('#bPre') ? $('#bPre').value.trim() : '';
  const suf = $('#bSuf') ? $('#bSuf').value.trim() : '';
  const a = $('#b1') ? parseInt($('#b1').value, 10) : 1;
  const b = $('#b2') ? parseInt($('#b2').value, 10) : 25;
  const el = $('#bPrev');
  if (!el) return;
  if (Number.isFinite(a) && Number.isFinite(b) && b >= a) {
    el.textContent = `${pre}${a}${suf} 〜 ${pre}${b}${suf}（計 ${b - a + 1} 問）`;
  } else {
    el.textContent = '';
  }
}

/* ==========================================================================
   9. CSV バックアップ保存・復元
   ========================================================================== */
function parseCSV(t) {
  const rows = [];
  let r = [], c = '', q = false;
  for (let k = 0; k < t.length; k++) {
    const ch = t[k];
    if (q) {
      if (ch === '"' && t[k + 1] === '"') { c += '"'; k++; }
      else if (ch === '"') q = false;
      else c += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { r.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[k + 1] === '\n') k++;
      r.push(c); rows.push(r); r = []; c = '';
    } else c += ch;
  }
  if (c !== '' || r.length) { r.push(c); rows.push(r); }
  return rows.filter(x => x.some(v => v !== ''));
}
function csvOut() {
  const q = v => { v = String(v ?? ''); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const n = Math.max(20, ...S.items.map(i => i.hist.length)), iv = IV();
  const H = ['データ種別', '単元名', '項目名・問題名', '現在段階または曜日', '次回予定日または開始時刻', '終了時刻・ID・状態'];
  for (let k = 1; k <= n; k++) H.push(`${k}回目日付`, `${k}回目結果`);
  const R2 = [H];
  // CSVでは科目を名前で見分ける。同じ名前の科目は「（2）」を付けて分け、読み込んだ時に1つにまとまらないようにする
  const used = new Set(), names = new Map();
  for (const s of S.subj) {
    const base = String(s.name).trim() || '科目';
    let nm = base;
    for (let k = 2; used.has(nm); k++) nm = `${base}（${k}）`;
    used.add(nm);
    names.set(s.id, nm);
  }
  const nameOf = id => names.get(id) || sub(id).name;
  S.subj.forEach(s => R2.push(['単元設定', nameOf(s.id), S.titles[s.id] || nameOf(s.id), s.id, '', '']));
  S.items.forEach(i => {
    const r = ['復習問題', nameOf(i.sid), i.label, i.done ? 6 : i.stage, i.next, `${i.id}|${encodeURIComponent(i.memo || '')}|${i.lastSec || 0}`];
    i.hist.forEach(h => r.push(h.d, h.g));
    R2.push(r);
  });
  S.sch.forEach(x => R2.push(['週間予定', nameOf(x.sid), x.t, x.day, x.s, x.e]));
  S.ev.forEach(e => R2.push(['月間日付予定', '', e.t, '', e.date, '']));
  S.yp.forEach(p => R2.push(['年間予定', '', p.t, p.m, p.y, '']));
  S.goals.forEach(g => R2.push(['目標試験', g.name, g.date, g.imp || '', g.t || '', `${g.ap || ''}${g.apd ? '|済' : ''}`]));
  R2.push(['勉強時間の目標', S.stGoal || 0, S.stGoalWe != null ? S.stGoalWe : '', '', '', '']);
  (S.study || []).forEach(x => R2.push(['勉強時間', nameOf(x.sid), x.t || '', x.min, x.d, `${x.id}|${x.st || ''}|${x.k || ''}`]));
  R2.push(['復習間隔設定', iv.s1, iv.s2, iv.s3, iv.s4, `${iv.s5}:${iv.c}`]);
  S.tasks.forEach(t => R2.push(['やることメモ', '', t.t, '', '', t.done ? '完了' : '未完了']));
  S.guide.forEach(g => R2.push(['ガイド', '', g.t, '', '', g.d]));
  R2.push(['表示設定', S.cols, '', '', '', '']);
  return '\uFEFF' + R2.map(r => r.map(q).join(',')).join('\r\n');
}
function csvIn(txt) {
  const rows = parseCSV(txt);
  if (rows.length < 2) return null;
  const st = blank();
  st.subj = [];
  const by = {}, raw = [];
  let n = 0, hasStudy = false;
  const sb = (name, id, title) => {
    name = String(name || '科目').trim() || '科目';
    if (by[name]) return by[name];
    const nid = id && !st.subj.some(s => s.id === id) ? String(id) : uid('s');
    st.subj.push({ id: nid, name });
    by[name] = nid;
    if (title && title !== name) st.titles[nid] = title;
    return nid;
  };
  for (const c of rows.slice(1)) {
    const t = String(c[0] || '').trim();
    if (t === '単元設定') sb(c[1], c[3], c[2]);
    else if (t === '復習問題') {
      const hist = [];
      for (let k = 6; k < c.length; k += 2) {
        const d = String(c[k] || '').trim(), g = String(c[k + 1] || '').trim().toUpperCase();
        if (d || g) hist.push({ d: fixD(d) || today(), g: ['A', 'B', 'C'].includes(g) ? g : 'A' });
      }
      const [rawId, rawMemo, rawSec] = String(c[5] || '').split('|');
      let decMemo = '';
      try { decMemo = rawMemo ? decodeURIComponent(rawMemo) : ''; } catch (e) { decMemo = rawMemo || ''; }
      raw.push({ id: rawId || uid('i'), sid: sb(c[1]), label: c[2] || '問題', memo: decMemo, lastSec: +rawSec || 0, stage: +c[3] || 0, done: +c[3] >= 6, next: fixD(c[4]), hist });
      n++;
    } else if (t === '週間予定') st.sch.push({ id: uid('w'), day: +c[3], s: c[4] || '19:30', e: c[5] || '21:00', sid: sb(c[1]), t: c[2] || '予定' });
    else if (t === '月間日付予定') { const d = fixD(c[4]); if (d) st.ev.push({ id: uid('e'), date: d, t: c[2] || '予定' }); }
    else if (t === '年間予定') st.yp.push({ id: uid('y'), y: +c[4] || new Date().getFullYear(), m: +c[3] || 1, t: c[2] || '予定' });
    else if (t === '目標試験') st.goals.push({ id: uid('g'), name: c[1] || '試験', date: fixD(c[2]), imp: +c[3] || 2, ...goalEx({ t: String(c[4] || '').trim().replace(/^(\d):/, '0$1:'), ap: fixD(String(c[5] || '').split('|')[0]), apd: /\|済/.test(c[5] || '') }) });
    else if (t === '勉強時間の目標') { hasStudy = true; st.stGoal = +c[1] || 0; if (String(c[2] || '').trim() !== '') st.stGoalWe = +c[2]; }
    else if (t === '勉強時間') {
      hasStudy = true;
      const [mid, mst, mk] = String(c[5] || '').split('|');
      st.study.push({ id: mid || uid('m'), d: fixD(c[4]), sid: sb(c[1]), min: +c[3], t: c[2] || '', st: mst, k: mk });
    }
    else if (t === '目標設定') { if (c[1]) st.goals.push({ id: uid('g'), name: c[1], date: fixD(c[2]) }); if (+c[3]) st.cols = +c[3]; }
    else if (t === '復習間隔設定') {
      const [s5, cc] = String(c[5] || '').split(':');
      st.iv = { s1: +c[1], s2: +c[2], s3: +c[3], s4: +c[4], s5: +s5, c: +cc };
    } else if (t === 'やることメモ') st.tasks.push({ id: uid('t'), t: c[2] || 'メモ', done: c[5] === '完了' });
    else if (t === 'ガイド') st.guide.push({ id: uid('h'), t: c[2] || '', d: c[5] || '' });
    else if (t === '表示設定') { if (+c[1]) st.cols = +c[1]; }
  }
  if (!st.subj.length && !n) return null;
  if (!st.subj.length) st.subj = [{ id: 's1', name: 'メイン科目' }];
  const tmp = norm(st), iv = { ...DEF_IV, ...tmp.iv };
  st.items = raw.map(i => {
    const c = compute(sortH(i.hist), iv);
    // 段階は書き出した時のものを使う（今のルールで計算し直すと、ルールを変える前の記録で段階が変わる）
    return Object.assign(i, { stage: i.hist.length && i.stage >= 1 && i.stage <= 5 ? i.stage : c.stage, next: i.next || (i.hist.length ? c.next : today()) });
  });
  const out = norm(st);
  if (out && !hasStudy) out._noStudy = true;
  if (out) out._csv = true;
  return out;
}
// CSVに入っていないもの（写真・科目の色・1日の目標・表示の設定）は、今あるものを残す
function keepNotInCsv(st, prev) {
  const old = new Map(prev.items.map(i => [i.id, i]));
  for (const i of st.items) { const o = old.get(i.id); if (o && o.imgs && o.imgs.length) i.imgs = [...o.imgs]; }
  for (const s of st.subj) { const o = prev.subj.find(x => x.id === s.id) || prev.subj.find(x => x.name === s.name); if (o) s.color = o.color; }
  for (const k of ['dailyGoal', 'stOpt', 'feat', 'flts', 'sort', 'pori', 'print']) if (prev[k] !== undefined) st[k] = JSON.parse(JSON.stringify(prev[k]));
}
function importJSON(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.accountState || o.reviewItems) return convOld(o);
  if (o.exam) return fromV7(o);
  if (Array.isArray(o.items)) return norm(unpack(o));
  return null;
}
function dl(name, blob) {
  return saveFile(name, blob);
}

/* ==========================================================================
   10. A4横向き（1754×1240px）・縦向き（1240×1754px）両対応 PDF ＆ 印刷エンジン
       - 用紙の向きと表示回数（1〜20回）に応じて列幅・文字サイズ・1段/2段セルを自動計算し、形崩れゼロ
   ========================================================================== */
const PF = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif';
function fit(x, s, w) {
  s = String(s || '');
  if (w <= 8) return '';
  if (x.measureText(s).width <= w) return s;
  while (s.length > 1 && x.measureText(s + '…').width > w) s = s.slice(0, -1);
  return s + '…';
}
function ln(x, a, b, c, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
function printTitle() { return S.titles[sid] || sub(sid).name; }
function getPOri() { return S && S.pori === 'port' ? 'port' : 'land'; }
function syncPrintPageCss() {
  const st = $('#printPageStyle');
  if (st) st.textContent = `@page { size: A4 ${getPOri() === 'port' ? 'portrait' : 'landscape'}; margin: 8mm; }`;
}

function drawPage(items, pi, pn, title, cols, iv, ori) {
  const isPort = ori === 'port';
  const W = isPort ? 1240 : 1754, H = isPort ? 1754 : 1240;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, W, H);
  const mx = isPort ? 46 : 56, my = isPort ? 46 : 52, tw = W - mx * 2;

  x.fillStyle = '#111';
  x.textBaseline = 'top';
  x.font = `bold ${isPort ? 26 : 30}px ${PF}`;
  x.fillText(fit(x, title, tw - 320), mx, my);

  x.fillStyle = '#555';
  x.font = `${isPort ? 14 : 16}px ${PF}`;
  x.fillText(fit(x, `復習間隔：1回目→${nd(iv.s1)} ／ 2回目→A・Bは${nd(iv.s2)} ／ A:${nd(iv.s3)}→${nd(iv.s4)}→以降${nd(iv.s5)}周期 ／ B:${nd(iv.s2)} ／ C:段階−1・${nd(iv.c)}`, tw), mx, my + (isPort ? 36 : 42));

  x.textAlign = 'right';
  x.fillStyle = '#111';
  x.font = `bold ${isPort ? 16 : 18}px ${PF}`;
  x.fillText(`${today()}　${pi + 1} / ${pn}`, W - mx, my + 8);

  x.textAlign = 'left';
  x.strokeStyle = '#111';
  x.lineWidth = 2.5;
  const lineY = my + (isPort ? 62 : 70);
  ln(x, mx, lineY, W - mx, lineY);

  const top = lineY + 14;
  const hh = isPort ? 44 : 48;
  const rh = isPort ? 60 : 54;
  const lw = isPort
    ? (cols <= 6 ? 270 : cols <= 10 ? 220 : cols <= 15 ? 185 : 160)
    : (cols <= 6 ? 380 : cols <= 10 ? 320 : cols <= 15 ? 260 : 220);
  const nw = isPort
    ? (cols <= 8 ? 136 : cols <= 14 ? 118 : 104)
    : (cols <= 10 ? 180 : 150);
  const aw = (tw - lw - nw) / cols;
  const stackCell = aw < 76;

  x.fillStyle = '#f0f0f0';
  x.fillRect(mx, top, tw, hh);
  x.lineWidth = 1.5;
  x.strokeRect(mx, top, tw, hh);

  const hf = aw < 45 ? 11 : aw < 62 ? 12.5 : cols <= 10 ? (isPort ? 15 : 17) : 14;
  x.fillStyle = '#111';
  x.font = `bold ${hf}px ${PF}`;
  x.textBaseline = 'middle';
  x.fillText('問題名', mx + 10, top + hh / 2);

  let cx = mx + lw;
  x.textAlign = 'center';
  for (let k = 1; k <= cols; k++) {
    ln(x, cx, top, cx, top + hh);
    x.fillText(aw < 42 ? `${k}` : `${k}回`, cx + aw / 2, top + hh / 2);
    cx += aw;
  }
  ln(x, cx, top, cx, top + hh);
  x.fillText('次回予定', cx + nw / 2, top + hh / 2);

  const cf = stackCell
    ? (aw < 44 ? 10.5 : aw < 56 ? 11.5 : 12.5)
    : (cols <= 8 ? (isPort ? 15 : 17) : cols <= 12 ? 14.5 : 13);

  if (!items.length) {
    x.strokeRect(mx, top + hh, tw, rh * 2);
    x.fillStyle = '#777';
    x.font = `18px ${PF}`;
    x.fillText('問題なし', mx + tw / 2, top + hh + rh);
  }

  items.forEach((i, r) => {
    const y = top + hh + r * rh;
    if (r % 2) { x.fillStyle = '#fafafa'; x.fillRect(mx, y, tw, rh); }
    x.strokeStyle = '#222';
    x.lineWidth = 1.15;
    x.strokeRect(mx, y, tw, rh);

    x.textAlign = 'left';
    x.fillStyle = '#111';
    const lf = isPort ? (cols > 12 ? 13 : 14.5) : Math.min(17, cf + 1);
    x.font = `bold ${lf}px ${PF}`;
    x.fillText(fit(x, i.label, lw - 16), mx + 8, y + rh / 2);

    let c2 = mx + lw;
    x.textAlign = 'center';
    for (let k = 0; k < cols; k++) {
      ln(x, c2, y, c2, y + rh);
      const h = i.hist[k];
      if (h) {
        x.fillStyle = '#111';
        if (stackCell) {
          x.font = `${cf}px ${PF}`;
          x.fillText(fit(x, md(h.d), aw - 4), c2 + aw / 2, y + rh * 0.33);
          x.font = `bold ${cf + 1}px ${PF}`;
          x.fillText(h.g, c2 + aw / 2, y + rh * 0.72);
        } else {
          x.font = `bold ${cf}px ${PF}`;
          x.fillText(fit(x, `${md(h.d)} ${h.g}`, aw - 6), c2 + aw / 2, y + rh / 2);
        }
      } else {
        x.fillStyle = '#c8c8c8';
        x.font = `${cf}px ${PF}`;
        x.fillText('-', c2 + aw / 2, y + rh / 2);
      }
      c2 += aw;
    }
    ln(x, c2, y, c2, y + rh);
    x.fillStyle = '#111';
    const nf = isPort ? (nw < 115 ? 12 : 13.5) : Math.min(15, cf);
    x.font = `bold ${nf}px ${PF}`;
    const nxtTxt = i.done ? '完了' : `${md(i.next)}（${i.stage >= 1 ? '段' + i.stage : '1回'}）`;
    x.fillText(fit(x, nxtTxt, nw - 10), c2 + nw / 2, y + rh / 2);
  });
  return cv;
}
function pages() {
  const f = pFmt();
  if (f === 'list') return pagesList();
  if (f === 'due') return pagesDue();
  if (f === 'report') return [drawReport()];
  const { L } = getList(), iv = IV(), ori = getPOri(), perPage = ori === 'port' ? 25 : 18, ch = [];
  for (let k = 0; k < L.length; k += perPage) ch.push(L.slice(k, k + perPage));
  if (!ch.length) ch.push([]);
  const t = printTitle();
  return ch.map((it, k) => drawPage(it, k, ch.length, t, S.cols, iv, ori));
}
function toBytes(u) {
  const b = atob(u.split(',')[1]), a = new Uint8Array(b.length);
  for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
  return a;
}
function buildPdf(cvs) {
  const isPort = getPOri() === 'port';
  const W = isPort ? 595.28 : 841.89, H = isPort ? 841.89 : 595.28, parts = [], off = [];
  let o = 0;
  const asc = s => {
    const a = new Uint8Array(s.length);
    for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k) & 255;
    parts.push(a); o += a.length;
  }, bin = a => { parts.push(a); o += a.length; };
  asc('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
  const n = cvs.length;
  off[1] = o; asc('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  off[2] = o; asc(`2 0 obj\n<< /Type /Pages /Kids [ ${cvs.map((_, k) => `${3 + k * 3} 0 R`).join(' ')} ] /Count ${n} >>\nendobj\n`);
  cvs.forEach((c, k) => {
    const jp = toBytes(c.toDataURL('image/jpeg', 0.92)), p = 3 + k * 3, ct = 4 + k * 3, im = 5 + k * 3, cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    off[p] = o; asc(`${p} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>\nendobj\n`);
    off[ct] = o; asc(`${ct} 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream\nendobj\n`);
    off[im] = o; asc(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jp.length} >>\nstream\n`);
    bin(jp); asc('\nendstream\nendobj\n');
  });
  const tot = 2 + n * 3, xr = o;
  asc(`xref\n0 ${tot + 1}\n0000000000 65535 f \n`);
  for (let k = 1; k <= tot; k++) asc(`${String(off[k]).padStart(10, '0')} 00000 n \n`);
  asc(`trailer\n<< /Size ${tot + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
function rPrint() {
  const ori = getPOri(), f = pFmt();
  syncPrintPageCss();
  rPFmts();
  $$('#pOriSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === ori));
  $('#pTitle').value = f === 'due' ? '今日の復習シート' : f === 'report' ? '学習レポート' : printTitle();
  $('#pTitle').disabled = f === 'due' || f === 'report';
  $('#pCols').value = String(S.cols);
  $('#pColsWrap').hidden = f !== 'grid';
  const pgs = pages();
  const { L } = getList();
  const dueN = S.items.filter(isDue).length;
  $('#pInfo').textContent = f === 'grid' ? `${listTitle()}（${curFltObj().label}・${L.length}問）・1〜${S.cols}回・A4${ori === 'port' ? '縦' : '横'} ${pgs.length}ページ`
    : f === 'list' ? `${listTitle()}（${curFltObj().label}・${L.length}問）・A4${ori === 'port' ? '縦' : '横'} ${pgs.length}ページ`
    : f === 'due' ? `全科目の今日やる問題 ${dueN}問・A4${ori === 'port' ? '縦' : '横'} ${pgs.length}ページ`
    : `全科目・${S.items.length}問のまとめ・A4${ori === 'port' ? '縦' : '横'} 1ページ`;
  const pv = $('#pPrev');
  pv.className = `pprev ${ori}`;
  pv.innerHTML = '';
  pgs.forEach(c => {
    const im = new Image();
    im.alt = '印刷プレビュー';
    im.src = c.toDataURL('image/png');
    pv.appendChild(im);
  });
}

/* ==========================================================================
   11. PC ⇄ スマホ クラウド自動同期
   ========================================================================== */
/* （クラウド同期は「拡張機能」セクションへ移動） */

/* ==========================================================================
   12. ダイアログ・トースト・スクロール制御
   ========================================================================== */
function openD(id) {
  const d = $('#' + id);
  if (!d) return;
  if (d._closeAnim) {
    d._closeAnim.cancel();
    d._closeAnim = null;
  }
  if (!d.open) d.showModal();
  const b = d.querySelector('.sh-b');
  if (b) b.scrollTop = 0;
  requestAnimationFrame(() => syncAllPills(d));
}
function closeD(id) {
  const d = $('#' + id);
  if (!d || !d.open) return;
  if (reduceMotion()) {
    d.close();
    return;
  }
  if (d._closeAnim) return;
  const isDrawer = id === 'dMenu';
  const isSheet = mob() && !isDrawer;
  const keyframes = isDrawer
    ? [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(calc(100% + 40px), 0, 0)' }] // 影まで画面の外に出す。透けさせない
    : isSheet
      ? [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, calc(100% + 30px), 0)' }]
      : [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.96)', opacity: 0 }];
  // 最後の位置で止めておき、閉じてから外す（閉じる直前に、元の位置が1コマ見えないように）
  const a = d._closeAnim = d.animate(keyframes, { duration: isDrawer ? 260 : isSheet ? 220 : 165, easing: 'cubic-bezier(0.35, 0.15, 0.25, 1)', fill: 'forwards' });
  d._closeAnim.onfinish = () => {
    d._closeAnim = null;
    if (d.open) d.close();
    a.cancel();
  };
  d._closeAnim.oncancel = () => {
    if (d._closeAnim === a) d._closeAnim = null;
  };
}
let tT = 0, undoFn = null;
function toast(msg, undo) {
  const t = $('#toast');
  undoFn = typeof undo === 'function' ? undo : null;
  t.innerHTML = `<span>${esc(msg)}</span>` + (undoFn ? '<button class="btn sm" data-act="tundo">元に戻す</button>' : '');
  t.hidden = false;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout(tT);
  tT = setTimeout(() => { t.hidden = true; undoFn = null; }, undoFn ? 6000 : 3200);
}
/* 設定で次のボタンを押したら、前の操作のお知らせは片づける（「元に戻す」が付いている時は残す） */
document.addEventListener('click', e => {
  const t = $('#toast');
  if (t.hidden || undoFn || !e.target.closest || !e.target.closest('#dMenu button') || t.contains(e.target)) return;
  clearTimeout(tT);
  t.hidden = true;
}, true);
function bindAntiBounce(el) {
  if (!el) return;
  el.addEventListener('touchstart', () => {
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) return;
    if (el.scrollTop <= 0) el.scrollTop = 1;
    else if (el.scrollTop >= max) el.scrollTop = max - 1;
  }, { passive: true });
}

/* ==========================================================================
   13. シームレスなボタン移動（FLIPピル）・リスト再配置・画面切替アニメーション
   ========================================================================== */
const scr = $('#scr');
const reduceMotion = () => curMotion() === 'off'; // v22: 設定の「動き」に従う
function getPillClass(container) {
  if (container.classList.contains('chips')) return 'chip-ghost';
  if (container.classList.contains('tabs')) return 'tab-ghost';
  if (container.id === 'bnav') return 'bnav-ghost';
  return 'seg-ghost';
}

const _pillRO = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(entries => {
      for (const entry of entries) {
        syncPill(entry.target, false);
      }
    })
  : null;

function syncPill(container, forceAnimate = null) {
  if (!container) return;
  if (container.matches('#bnav, .seg, .mseg, .tabs')) return lgSync(container); // v44・v48: 下メニューと、地続きの切り替えのつまみは、Liquid Glass の仕組みが動かす
  if (container._drag) return; // 下のメニューを指でなぞっている間は、指の位置を優先
  // 横に入りきっている切り替えは、横へなぞる動きをブラウザに取られないようにする（v25）
  if (container.id !== 'bnav' && !container.classList.contains('tabs')) container.classList.toggle('lp-fit', container.scrollWidth <= container.clientWidth + 1);
  const active = container.querySelector(':scope > .on');
  let ind = container.querySelector(':scope > .pill-ind');
  if (!active || !active.offsetWidth || !active.offsetHeight) {
    container.classList.remove('has-pill');
    if (ind) {
      ind._wasVisible = false;
      ind.style.opacity = '0';
    }
    return;
  }

  const targetX = active.offsetLeft;
  const targetY = active.offsetTop;
  const targetW = active.offsetWidth;
  const targetH = active.offsetHeight;

  if (!ind) {
    ind = document.createElement('span');
    ind.className = `pill-ind pill-ghost ${getPillClass(container)}`;
    ind.setAttribute('aria-hidden', 'true');
    ind.style.left = '0px';
    ind.style.top = '0px';
    ind.style.transition = 'none';
    ind.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    ind.style.width = `${targetW}px`;
    ind.style.height = `${targetH}px`;
    ind.style.opacity = '1';
    ind._wasVisible = true;
    ind._activeEl = active;
    ind._tx = targetX;
    ind._ty = targetY;
    ind._tw = targetW;
    ind._th = targetH;
    container.appendChild(ind);
    container.classList.add('has-pill');
    if (_pillRO) _pillRO.observe(container);
    return;
  }

  container.classList.add('has-pill');
  ind.style.opacity = '1';

  const now = performance.now();
  const inFlight = now < (ind._animUntil || 0);
  const switched = ind._wasVisible && ind._activeEl && ind._activeEl !== active;
  const shouldAnimate = container.id === 'bnav' && !reduceMotion() && ind._wasVisible && (switched || forceAnimate === true || inFlight);

  if (
    ind._wasVisible &&
    ind._activeEl === active &&
    Math.abs((ind._tx ?? -999) - targetX) < 0.5 &&
    Math.abs((ind._ty ?? -999) - targetY) < 0.5 &&
    Math.abs((ind._tw ?? -999) - targetW) < 0.5 &&
    Math.abs((ind._th ?? -999) - targetH) < 0.5
  ) {
    return;
  }

  const fromX = ind._tx, fromW = ind._tw, fromY = ind._ty;
  ind._wasVisible = true;
  ind._activeEl = active;
  ind._tx = targetX;
  ind._ty = targetY;
  ind._tw = targetW;
  ind._th = targetH;

  // 下のメニュー：つまみがレンズのようにふくらみながら横へすべり、着いたら元の大きさに戻る
  // v34: 下メニューだけでなく、すべての切り替えで同じ動きにする（段が変わる時だけは、ふつうにすべらせる）
  if (shouldAnimate && (switched || forceAnimate === true) && typeof ind.animate === 'function' && typeof fromX === 'number' && Math.abs((fromY ?? targetY) - targetY) < 1 && !container.classList.contains('chips') && (Math.abs(fromX - targetX) > 0.5 || Math.abs(fromW - targetW) > 0.5 || ind._fromS)) {
    const amp = container.id === 'bnav' ? 1 : 0.6; // v37: 下メニュー以外は、伸び縮みとゆれを6割に // v35: 離れて並ぶ丸いボタン（科目・曜日）は別。地続きの切り替えだけ
    // v27: 動いている途中でもう一度押された時は、いま見えている位置と大きさから次の所へ向かう（前は、前の行き先から飛んでいた）
    if (ind._lens && !ind._fromS) {
      const r = ind.getBoundingClientRect(), br = container.getBoundingClientRect();
      const z = br.width / (container.offsetWidth || br.width) || 1;
      const cx = (r.left + r.width / 2 - br.left) / z - container.clientLeft + container.scrollLeft;
      bnavLens(ind, cx - fromW / 2, fromW, targetX, targetY, targetW, targetH, Math.max(0.9, Math.min(1.6, r.height / z / (targetH || 1))), amp);
      return;
    }
    bnavLens(ind, fromX, fromW, targetX, targetY, targetW, targetH, ind._fromS || 1, amp);
    ind._fromS = 0;
    return;
  }

  if (!shouldAnimate) {
    ind.style.transition = 'none';
    ind.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    ind.style.width = `${targetW}px`;
    ind.style.height = `${targetH}px`;
  } else {
    if (switched || forceAnimate === true) ind._animUntil = now + 210;
    void ind.offsetWidth;
    ind.style.transition = 'transform 0.19s cubic-bezier(0.22, 1, 0.36, 1), width 0.19s cubic-bezier(0.22, 1, 0.36, 1), height 0.19s cubic-bezier(0.22, 1, 0.36, 1)';
    ind.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    ind.style.width = `${targetW}px`;
    ind.style.height = `${targetH}px`;
  }
}

function syncAllPills(root = document) {
  root.querySelectorAll('.tabs, #bnav, .seg, .mseg, #subjChips, #dayChips, #homeChips, #anaChips').forEach(c => syncPill(c));
}

function capturePillRect(container) {
  return container;
}
function playPillFlip(container) {
  syncPill(container, true);
}

/* --- 下のメニュー：水滴のつまみ（「集中」アプリの作り） ---
   ・動くときは透明な水滴になり、ぷるんと伸び縮みしながらすべる
   ・水滴の下の絵は少し大きく、色付きに見える（虫めがねのように）
   ・長押し、または押したまま左右に動かすと、水滴が指についてくる。離した所の画面へ */
function bnavMagnify(ind, off) {
  const bn = ind && ind.parentElement; // v34: 下メニュー以外の切り替えでも使う
  if (!bn) return;
  const btns = [...bn.querySelectorAll(':scope > button')];
  if (off || !ind.classList.contains('lens')) {
    btns.forEach(b => { b.style.removeProperty('--mg'); b.classList.remove('under'); });
    return;
  }
  const r = ind.getBoundingClientRect(), cx = r.left + r.width / 2, half = r.width / 2;
  for (const b of btns) {
    const br = b.getBoundingClientRect(), d = Math.abs(br.left + br.width / 2 - cx);
    const k = Math.max(0, 1 - d / Math.max(40, half + 12));
    b.style.setProperty('--mg', (1 + 0.24 * k).toFixed(3));
    b.classList.toggle('under', d < half);
  }
}
function bnavLoop(ind) {
  cancelAnimationFrame(ind._mgRaf);
  const tick = () => {
    bnavMagnify(ind);
    if (ind.classList.contains('lens')) ind._mgRaf = requestAnimationFrame(tick);
    else bnavMagnify(ind, true);
  };
  ind._mgRaf = requestAnimationFrame(tick);
}
function bnavLens(ind, fromX, fromW, toX, toY, toW, toH, fromS = 1, amp = 1) {
  if (ind._lens) ind._lens.cancel();
  ind.style.transition = 'none';
  ind.style.transform = `translate3d(${toX}px, ${toY}px, 0)`;
  ind.style.width = `${toW}px`;
  ind.style.height = `${toH}px`;
  ind.classList.add('lens');
  if (reduceMotion()) { ind.classList.remove('lens'); bnavMagnify(ind, true); return; }
  const far = Math.abs(toX - fromX) > 4, midX = (fromX + toX) / 2, midW = (fromW + toW) / 2;
  const T = (x, sx, sy, raw) => raw ? `translate3d(${x}px, ${toY}px, 0) scale(${sx}, ${sy})` : `translate3d(${x}px, ${toY}px, 0) scale(${(1 + (sx - 1) * amp).toFixed(3)}, ${(1 + (sy - 1) * amp).toFixed(3)})`;
  // v28: 「ふよん」と動く。すぐ動き出し、横に伸びながら進み、少し行き過ぎてから、ゆれながら落ち着く。
  // 切り替えそのものは指が触れた瞬間に済んでいる。ここは印の見た目だけ
  // v30: ゆれを小さく、少し速く。行き過ぎは最大5px、ゆれ戻しは1回だけ
  const dir = toX >= fromX ? 1 : -1, ov = Math.min(5, Math.abs(toX - fromX) * 0.05) * amp;
  const E1 = 'cubic-bezier(0.3, 0, 0.3, 1)', E2 = 'cubic-bezier(0.35, 0, 0.5, 1)';
  const kf = far ? [
    { transform: T(fromX, fromS, fromS, true), width: `${fromW}px`, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
    { transform: T(fromX + (midX - fromX) * 0.4, 1.2, 1.1), width: `${fromW}px`, offset: 0.12, easing: E1 }, // ふくらみながら動き出す
    { transform: T(midX, 1.38, 1.03), width: `${midW}px`, offset: 0.33, easing: E1 },                 // 横に伸びる
    { transform: T(toX + dir * ov, 0.95, 1.15), width: `${toW}px`, offset: 0.55, easing: E2 },        // 少し行き過ぎる
    { transform: T(toX - dir * ov * 0.3, 1.05, 0.96), width: `${toW}px`, offset: 0.78, easing: E2 },  // ゆれ戻し（1回）
    { transform: T(toX, 1, 1), width: `${toW}px` }
  ] : [
    { transform: T(fromX, fromS, fromS, true), width: `${fromW}px`, easing: E1 },
    { transform: T(toX, 0.94, 1.1), width: `${toW}px`, offset: 0.36, easing: E2 },
    { transform: T(toX, 1.04, 0.97), width: `${toW}px`, offset: 0.7, easing: E2 },
    { transform: T(toX, 1, 1), width: `${toW}px` }
  ];
  // 幅が同じなら幅は動かさない（位置と大きさだけの動きは、画面の描き直し中も止まらない）
  if (Math.abs(fromW - toW) < 1) kf.forEach(f => delete f.width);
  // v27: 動きを短く（遠い所へ 0.58秒→0.4秒、近い所へ 0.4秒→0.28秒）
  // v28: 進むのは前半の約0.3秒で終わり、残りはゆれが落ち着く時間（全体 0.68秒／近い所は 0.5秒）
  const a = ind._lens = ind.animate(kf, { duration: far ? 480 : 340, easing: 'linear' }); // v30: 0.68秒→0.48秒／近い所 0.5秒→0.34秒
  ind._animUntil = performance.now() + (far ? 510 : 370);
  bnavLoop(ind);
  const done = () => { if (ind._lens !== a) return; ind.classList.remove('lens'); ind._lens = null; };
  a.onfinish = done;
  a.oncancel = done;
}
/* --- 切り替え：Liquid Glass（v44 下メニュー／v46 すべての切り替え）。iOS の下のメニュー（Apple Music の作り）の動き ---
   下メニュー（#bnav）と、地続きの切り替え（.seg・.mseg）、広い画面の上のメニュー（.tabs）を、同じ1つの仕組みで動かす。
   数字は、iOS 27 の下のメニューを実測した人の値に合わせた（Apple の公表値ではない）
   ・触れた瞬間、つまみが浮いて透明なレンズになる（0.25秒。たて・よこ 16px ずつ大きく。上限は 横 1.22倍・縦 1.3倍）
   ・触れている間、レンズは指についてくる（ばね：速さ 32・しずまり 0.903。はじとはじのボタンの間で止まる）
   ・レンズの下の文字や絵は 16% 大きく見える（下メニューは、差し色にもなる）
   ・指を離すと、指にいちばん近いボタンに切り替わる。レンズはそこへすべり（ばね：0.4秒・行き過ぎ 0.6%）、
     3.5px まで近づいたら沈んで、元の面に戻る
   ・進んでいる間は横に伸び（最大 1.114倍）、縦に縮む（0.843倍）。着く手前で横に少しつぶれる
   ・触れた所に、うすい光。離すと広がって消える
   ・途中で取り消された時（たてにスクロールが始まった時など）は、切り替えずに元へ戻る
   ・設定の「動き」がオフの時：浮かない・伸びない。つまみは指の下をそのまま動き、離したボタンへ移る
   ・切り替えた時に作り直される切り替え（中身ごと描き直すもの）は、前のつまみの位置を引きついで、そこからすべる */
const LG_SEL = '#bnav, .seg, .mseg, .tabs';
function lgS(c) {
  const m = lgS.m || (lgS.m = new WeakMap());
  let s = m.get(c);
  if (!s) {
    s = { c, bn: c.id === 'bnav', ind: null, glow: null, act: null, cs: [], shown: false, press: false,
      x: 0, v: 0, a: 0, tx: 0, fx: 0, w: 0, h: 0, y: 0, lift: 0, lv: 0, dx: 1, dy: 1, go: 0, gs: 1, gx: 0, gOn: false, raf: 0, t: 0 };
    m.set(c, s);
  }
  return s;
}
// 作り直される切り替えの見分け（名前があればその名前。無ければ、いちばん近い名前つきの部品＋並びの順）
function lgKey(c) {
  if (c.id) return '#' + c.id;
  const p = c.parentElement && c.parentElement.closest('[id]');
  return p ? '#' + p.id + '|' + c.className.replace(/\s*(has-pill|lp-fit|dragging|lg-live)\b/g, '') + '|' + [...p.querySelectorAll('.seg, .mseg')].indexOf(c) : '';
}
function lgDraw(s) {
  const ind = s.ind;
  if (!ind) return;
  const L = Math.max(0, Math.min(1.04, s.lift)), L1 = Math.min(1, L);
  const sx = (1 + Math.min(0.22, 16 / (s.w || 1)) * L) * s.dx, sy = (1 + Math.min(0.30, 16 / (s.h || 1)) * L) * s.dy;
  ind.style.transform = `translate3d(${(s.x - s.w / 2).toFixed(2)}px, ${s.y}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  ind.style.setProperty('--lift', L1.toFixed(3));
  ind.classList.toggle('lens', L1 > 0.02);
  s.c.classList.toggle('lg-live', L1 > 0.25); // 浮いている間は、選んだ印（色・太字）はレンズの下のボタンだけに付ける
  // 下メニュー：レンズの内側だけに、拡大した差し色の写しを見せる。元の絵は、レンズの形に切り抜いて隠す
  if (s.view) {
    if (L1 > 0.02) {
      const vw = s.w * sx, vh = s.h * sy, vx = s.x - vw / 2, vy = s.y + s.h / 2 - vh / 2, r = Math.min(vw, vh) / 2;
      const vs = s.view.style, cs = s.copy.style;
      vs.width = vw.toFixed(2) + 'px'; vs.height = vh.toFixed(2) + 'px'; vs.opacity = '1';
      vs.transform = `translate3d(${vx.toFixed(2)}px, ${vy.toFixed(2)}px, 0)`;
      cs.transformOrigin = `${s.x.toFixed(2)}px ${(s.y + s.h / 2).toFixed(2)}px`;
      cs.transform = `translate(${(-vx).toFixed(2)}px, ${(-vy).toFixed(2)}px) scale(${(1 + 0.16 * L1).toFixed(4)})`;
      for (const o of s.cs) {
        const x = vx - o.l, y = vy - o.t, f = n => n.toFixed(1);
        o.b.style.clipPath = `path(evenodd, "M-300 -300H3000V3000H-300Z M${f(x + r)} ${f(y)}H${f(x + vw - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + vw - r)} ${f(y + vh)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z")`;
      }
      s.clip = true;
    } else if (s.clip) {
      s.view.style.opacity = '0';
      for (const o of s.cs) o.b.style.removeProperty('clip-path');
      s.clip = false;
    }
  }
  // ほかの切り替え：レンズの下のボタンを大きく見せる
  const half = (s.w * sx) / 2;
  if (!s.view) for (const o of s.cs) {
    const d = Math.abs(o.c - s.x), k = Math.max(0, Math.min(1, 1 - d / (half + 10))) * L1;
    if (k > 0.004) o.b.style.setProperty('--mg', (1 + 0.16 * k).toFixed(3)); else o.b.style.removeProperty('--mg');
    const u = L1 > 0.25 && d < Math.max(half * 0.9, o.w / 2);
    if (u !== o.u) { o.u = u; o.b.classList.toggle('under', u); }
  }
  // 触れた所の光
  if (s.glow) s.glow.style.background = s.go > 0.01 ? `radial-gradient(circle ${(46.5 * s.gs).toFixed(1)}px at ${s.gx.toFixed(1)}px 50%, rgba(255, 255, 255, ${(0.24 * s.go).toFixed(3)}) 0%, rgba(255, 255, 255, 0) 100%)` : 'none';
}
function lgStep(s, dt) {
  // つまみの位置：ばね
  const target = s.press ? s.fx : s.tx, om = s.press ? 32 : 15.71, ze = s.press ? 0.903 : 0.85;
  s.a = -om * om * (s.x - target) - 2 * ze * om * s.v;
  s.v += s.a * dt; s.x += s.v * dt;
  // 浮き沈み：ゆれないばね（浮く 0.25秒／沈む 0.225秒）。行き先から 3.5px より遠い間は、浮いたまま
  const lt = s.press || Math.abs(s.x - s.tx) > 3.5 ? 1 : 0, lo = 2 * Math.PI / (lt ? 0.25 : 0.225);
  s.lv += (-lo * lo * (s.lift - lt) - 2 * lo * s.lv) * dt; s.lift += s.lv * dt;
  // 伸び縮み：速いほど横に伸びて縦に縮む。止まりぎわは、横に少しつぶれる
  const kv = Math.min(1, Math.abs(s.v) / 1100), dec = s.a * s.v < 0 ? Math.min(1, Math.abs(s.a) / 45000) * (1 - kv) : 0;
  const q = Math.min(1, dt * 30);
  s.dx += (1 + 0.114 * kv - 0.10 * dec - s.dx) * q; s.dy += (1 - 0.157 * kv + 0.05 * dec - s.dy) * q;
  // 光：触れると 0.1秒で出る。離すと、広がりながら 0.5秒で消える
  s.go += ((s.gOn ? 1 : 0) - s.go) * (1 - Math.exp(-dt / (s.gOn ? 0.03 : 0.14)));
  if (!s.gOn) s.gs += (4 - s.gs) * (1 - Math.exp(-dt / 0.16));
}
function lgRest(s) { s.x = s.tx; s.v = 0; s.lift = 0; s.lv = 0; s.dx = 1; s.dy = 1; s.go = 0; }
function lgRun(s) {
  if (s.raf) return;
  s.t = performance.now();
  const tick = now => {
    if (!s.c.isConnected) { s.raf = 0; s.press = false; return; } // 描き直されて、画面から消えた
    const dt = Math.min(0.05, Math.max(0.001, (now - s.t) / 1000));
    s.t = now;
    const n = Math.ceil(dt / 0.006);
    for (let i = 0; i < n; i++) lgStep(s, dt / n);
    if (!s.press && Math.abs(s.x - s.tx) < 0.2 && Math.abs(s.v) < 4 && s.lift < 0.004 && s.go < 0.01) {
      lgRest(s); s.raf = 0;
      lgDraw(s);
      return;
    }
    lgDraw(s);
    s.raf = requestAnimationFrame(tick);
  };
  s.raf = requestAnimationFrame(tick);
}
function lgSync(c) {
  const s = lgS(c), bn = s.bn, active = c.querySelector(':scope > .on');
  let ind = c.querySelector(':scope > .pill-ind');
  // 横に入りきっている切り替えは、レンズが枠からはみ出してよい。入りきらない時は、横へ流せるままにする
  // （触れている間・動いている間は測らない。浮いたレンズが枠からはみ出すぶんを「入りきらない」と見まちがえるため）
  if (!bn && !c.classList.contains('tabs') && !s.press && !s.raf) c.classList.toggle('lp-fit', c.scrollWidth <= c.clientWidth + 1);
  if (!active || !active.offsetWidth || !active.offsetHeight) {
    c.classList.remove('has-pill', 'lg-live');
    if (ind) ind.style.opacity = '0';
    s.shown = false;
    return;
  }
  if (!ind) {
    ind = document.createElement('span');
    ind.className = `pill-ind pill-ghost lg-ind ${getPillClass(c)}`;
    ind.setAttribute('aria-hidden', 'true');
    ind.style.left = '0px'; ind.style.top = '0px';
    const glow = document.createElement('span');
    glow.className = 'lg-glow'; glow.setAttribute('aria-hidden', 'true');
    c.appendChild(glow); c.appendChild(ind);
    s.glow = glow;
    if (_pillRO) _pillRO.observe(c);
  }
  c.classList.add('has-pill');
  ind.style.opacity = '1';
  // つまみの大きさ。下メニューは、ボタンより左右に 6px ずつ広いカプセル（帯のはじから 4px より外へは出ない）
  const out = bn ? 6 : 0, edge = bn ? 4 : 0;
  const w = active.offsetWidth + out * 2, h = active.offsetHeight;
  let cx = active.offsetLeft + active.offsetWidth / 2;
  if (bn) cx = Math.max(edge + w / 2, Math.min(c.clientWidth - edge - w / 2, cx));
  const same = s.act === active;
  s.ind = ind; s.act = active; s.w = w; s.h = h; s.y = active.offsetTop; s.tx = cx;
  s.cs = [...c.querySelectorAll(':scope > button')].filter(b => b.offsetWidth).map(b => ({ b, c: b.offsetLeft + b.offsetWidth / 2, w: b.offsetWidth, l: b.offsetLeft, t: b.offsetTop, ok: !b.disabled && !b.classList.contains('chip-edit') && (!bn || b.dataset.act === 'tab'), u: b.classList.contains('under') }));
  ind.style.width = w + 'px'; ind.style.height = h + 'px';
  if (bn) {
    // レンズの中に見せる写し（ボタンの並びをそのまま写す。名前と押した時の働きは外す）
    if (!s.view) {
      s.view = document.createElement('span'); s.view.className = 'lg-view'; s.view.setAttribute('aria-hidden', 'true'); s.view.inert = true;
      s.copy = document.createElement('span'); s.copy.className = 'lg-copy';
      s.view.appendChild(s.copy); c.insertBefore(s.view, ind);
    }
    s.copy.style.width = c.clientWidth + 'px'; s.copy.style.height = c.clientHeight + 'px';
    s.copy.replaceChildren(...s.cs.map(o => {
      const k = o.b.cloneNode(true);
      ['id', 'data-act', 'data-id'].forEach(a => k.removeAttribute(a));
      k.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      k.tabIndex = -1; k.style.removeProperty('clip-path'); k.classList.remove('under', 'on'); // 写しは、どれも差し色で見せる
      return k;
    }));
    // たたんでいる時：今いる画面の絵を、丸の真ん中へ
    c.style.setProperty('--minx', (31 - (active.offsetLeft + active.offsetWidth / 2)).toFixed(1) + 'px');
  }
  if (!s.shown) {
    // 初めて出す時。直前に同じ切り替えが描き直されていたら、前のつまみの位置から続ける
    s.shown = true;
    const last = lgSync.last, key = lgKey(c);
    lgRest(s);
    if (last && key && last.key === key && performance.now() - last.t < 400 && !reduceMotion() && Math.abs(last.x - cx) > 1) {
      s.x = Math.max(w / 2, Math.min(c.scrollWidth - w / 2, last.x)); s.lift = last.lift; s.gx = last.x;
      lgSync.last = null;
      lgDraw(s); lgRun(s);
      return;
    }
    lgDraw(s);
    return;
  }
  if (reduceMotion() || (same && !s.raf && !s.press)) {
    // 動きがオフの時・大きさが変わっただけの時は、その場に置く
    if (!s.press) lgRest(s);
    lgDraw(s);
    return;
  }
  lgRun(s);
}
// 下メニューをたたむ・広げる（スマホの幅だけ）。たたむと、今いる画面の絵だけの丸になる
function lgMin(on) {
  const bn = $('#bnav');
  if (!bn) return;
  on = false; // v47: スクロールしても、たたまない（ユーザーの指示）。たたむ仕組みは残してあるので、この行を元に戻せば使える
  if (bn.classList.contains('lg-min') === on) return;
  if (on) {
    const a = bn.querySelector(':scope > .on'), s = lgS(bn);
    if (!a || !a.offsetWidth || s.press || s.raf) return;
    bn.style.setProperty('--minx', (31 - (a.offsetLeft + a.offsetWidth / 2)).toFixed(1) + 'px');
  }
  bn.classList.toggle('lg-min', on);
}
(function lgMinScroll() {
  // 下へ 24px スクロールしたら、たたむ。上へ 12px 戻すか、いちばん上の近くに来たら、広げる
  let last = scr.scrollTop, acc = 0;
  scr.addEventListener('scroll', () => {
    const y = scr.scrollTop, d = y - last;
    last = y;
    if (y < 24) { acc = 0; lgMin(false); return; }
    if (!d) return;
    acc = (d > 0) === (acc > 0) ? acc + d : d;
    if (acc > 24) lgMin(true);
    else if (acc < -12) lgMin(false);
  }, { passive: true });
  // 画面の幅が変わった時は広げる（スクロールで高さだけ変わった時は、そのまま）
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; lgMin(false); } });
})();
(function lgInput() {
  let st = null; // 今触れている切り替え：{ c, s, pid, over }
  // 画面の上の位置 → 切り替えの中の位置（大きくなっている間・横へ流した後も合うように、その場で測る）
  const local = (c, cx) => { const r = c.getBoundingClientRect(), z = r.width / (c.offsetWidth || r.width) || 1; return (cx - r.left) / z - c.clientLeft + c.scrollLeft; };
  const oks = s => s.cs.filter(o => o.ok);
  const near = (s, lx) => { let best = null, bd = 1e9; for (const o of oks(s)) { const d = Math.abs(o.c - lx); if (d < bd) { bd = d; best = o.b; } } return best; };
  const clampF = (s, lx) => { const t = oks(s); return t.length ? Math.max(t[0].c, Math.min(t[t.length - 1].c, lx)) : lx; };
  let swallow = null; // 指を離した時に出る、元のボタンのクリックを1回だけ捨てる
  document.addEventListener('pointerdown', e => {
    swallow = null; // 新しく触れたら、前の「捨てる」は終わり
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (st) return;
    const c = e.target.closest && e.target.closest(LG_SEL);
    if (!c) return;
    const bn = c.id === 'bnav';
    if (bn && !mob()) return;
    if (bn && c.classList.contains('lg-min')) { lgMin(false); return; } // たたんでいる時は、押すと広がる
    const b = e.target.closest('button');
    if (b && b.parentElement === c && (b.disabled || b.classList.contains('chip-edit'))) return;
    if (!bn && !(b && b.parentElement === c)) return; // 切り替えは、ボタンの上から始める
    lgSync(c);
    const s = lgS(c);
    if (!s.ind || !s.shown || oks(s).length < 2) return;
    st = { c, s, pid: e.pointerId, over: null, t0: performance.now(), x0: e.clientX, y0: e.clientY, own: null };
    try { c.setPointerCapture(e.pointerId); } catch (err) {}
    const lx = local(c, e.clientX);
    s.press = true; s.fx = clampF(s, lx); s.gx = lx - c.scrollLeft; s.gOn = true; s.gs = 1;
    st.over = near(s, lx);
    if (reduceMotion()) { s.x = s.fx; s.gOn = false; lgDraw(s); return; }
    c.classList.add('dragging');
    lgRun(s);
  });
  document.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.pid) return;
    const { c, s } = st, lx = local(c, e.clientX);
    s.fx = clampF(s, lx); s.gx = lx - c.scrollLeft;
    const o = near(s, lx);
    if (o !== st.over) { st.over = o; vib(4); }
    if (reduceMotion()) { s.x = s.fx; lgDraw(s); }
  });
  const end = cancel => e => {
    if (!st || e.pointerId !== st.pid) return;
    const { c, s } = st;
    st = null;
    // 指にいちばん近いボタンへ（途中で取り消された時は、今のまま）
    const b = cancel || !c.isConnected ? null : near(s, local(c, e.clientX));
    s.press = false; s.gOn = false;
    c.classList.remove('dragging');
    // このあと同じ指から出るクリックは、1回だけ捨てる（切り替えた時に並びが描き直されて、指の下が別のボタンになっていても、押した扱いにしない）
    if (!cancel) swallow = { until: Date.now() + 700 };
    const key = lgKey(c);
    lgSync.last = { key, x: s.x, lift: s.lift, t: performance.now() };
    if (b && !b.classList.contains('on')) {
      vib(10);
      if (s.bn) switchTab(b.dataset.id, true);
      else { const keep = _noClickUntil; _noClickUntil = 0; try { b.click(); } finally { _noClickUntil = Math.max(keep, _noClickUntil); } }
    }
    if (!c.isConnected) {
      // 切り替えた時に描き直された。新しい方を探して、前のつまみの位置から続ける
      const n = key && [...document.querySelectorAll(LG_SEL)].find(x => x.offsetWidth && lgKey(x) === key);
      if (n) lgSync(n);
      return;
    }
    lgSync(c);
    if (reduceMotion()) { lgRest(s); lgDraw(s); }
    else lgRun(s);
  };
  document.addEventListener('pointerup', end(false));
  document.addEventListener('pointercancel', end(true));
  // 指やマウスで押した時は上で切り替えるので、あとから来るクリックは捨てる（キーボードで選んだ時のクリックは通す）
  document.addEventListener('click', e => {
    if (!(e.detail > 0)) return;
    const c = e.target.closest && e.target.closest(LG_SEL);
    const sw = swallow;
    if (sw) { swallow = null; if (Date.now() < sw.until) { e.stopPropagation(); e.preventDefault(); return; } }
    if (c && c.id === 'bnav' && mob() && e.target.closest('button[data-act="tab"]')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('contextmenu', e => { if (st || (e.target.closest && e.target.closest('#bnav'))) e.preventDefault(); });
  // v55: 押してから少し待った（長押し）あと・横に動かし始めたあとは、指を上下へ外しても、スクロールにしない
  //      （前は、スクロールが始まって取り消され、つまみが元の位置へ戻っていた）。すぐにたてへ動かした時だけ、スクロールにまかせる
  document.addEventListener('touchmove', e => {
    if (!st || !e.cancelable) return;
    if (st.own === null) {
      const t = e.touches[0], dx = t ? Math.abs(t.clientX - st.x0) : 0, dy = t ? Math.abs(t.clientY - st.y0) : 0;
      const held = performance.now() - st.t0 >= 150;
      if (!held && dx < 6 && dy < 6) return;
      st.own = held || (dx >= dy && (st.s.bn || st.c.classList.contains('lp-fit') || st.c.classList.contains('tabs')));
    }
    if (st.own) e.preventDefault();
  }, { passive: false, capture: true });
  // v55: 行のスワイプが始まった時に、切り替えの方をやめる（スワイプできる行の中の切り替え）
  lgS.cancel = () => {
    if (!st) return;
    const { c, s } = st;
    st = null;
    s.press = false; s.gOn = false;
    c.classList.remove('dragging');
    if (!c.isConnected) return;
    lgSync(c);
    if (reduceMotion()) { lgRest(s); lgDraw(s); } else lgRun(s);
  };
})();

/* ---------- v55: いちばん上の切り替え（レポート・予定・記録する）を、スクロールしても上に残る帯に入れる ---------- */
(function stkBands() {
  const bands = [];
  for (const id of ['repSeg', 'schSeg', 'tmMode']) {
    const g = document.getElementById(id);
    if (!g || g.parentElement.classList.contains('topstk')) continue;
    const w = document.createElement('div');
    w.className = 'topstk';
    g.replaceWith(w); w.appendChild(g);
    bands.push(w);
  }
  let on = null;
  const upd = () => { const v = scr.scrollTop > 2; if (v !== on) { on = v; for (const w of bands) w.classList.toggle('stuck', v); } };
  scr.addEventListener('scroll', upd, { passive: true });
  upd();
})();
/* v55: 並べ替えの ＝ は、長押しで並べ替えるだけ。軽く押しても、何も起きない */
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('.drag-h')) { e.stopPropagation(); e.preventDefault(); }
}, true);

/* （v48: 隣り合った切り替えを「なぞる」前の仕組み segDrag は外した。上の「切り替え：Liquid Glass」が受け持つ） */

/* --- オン・オフのスイッチ（.sw）も同じに（v33）：長押し、または押したまま横へ動かすと、少し大きくなり、丸が指についてくる。離した側に切り替わる --- */
(function swDrag() {
  let st = null;
  const setX = cx => {
    st.kx = Math.max(0, Math.min(20, (cx - st.left) / st.z - 15));
    st.el.style.setProperty('--kx', st.kx.toFixed(1) + 'px');
    const on = st.kx > 10;
    if (on !== st.over) { st.over = on; st.el.classList.toggle('lp-on', on); vib(4); }
  };
  const begin = () => {
    if (!st || st.on) return;
    const el = st.el;
    if (!el.isConnected) { st = null; return; }
    const r = el.getBoundingClientRect(); // 大きくなる前に測る
    st.z = r.width / (el.offsetWidth || r.width) || 1;
    st.left = r.left;
    st.on = true;
    st.over = null;
    el.classList.add('dragging');
    try { el.setPointerCapture(st.pid); } catch (err) {}
    setX(st.cx);
    vib(8);
  };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.target.closest('.sw');
    if (!el || el.disabled) return;
    st = { el, pid: e.pointerId, x0: e.clientX, y0: e.clientY, cx: e.clientX, on: false };
    st.t = setTimeout(begin, 260);
  });
  document.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.pid) return;
    st.cx = e.clientX;
    if (!st.on) {
      const dx = Math.abs(e.clientX - st.x0), dy = Math.abs(e.clientY - st.y0);
      if (dx > 6 && dx > dy * 1.5) { clearTimeout(st.t); begin(); }
      else if (dx > 10 || dy > 10) { clearTimeout(st.t); st = null; return; }
    }
    if (st && st.on) setX(e.clientX);
  });
  const end = cancel => e => {
    if (!st || (e && e.pointerId !== st.pid)) return;
    clearTimeout(st.t);
    const s = st;
    st = null;
    if (!s.on) return; // ふつうのタップは、いつものクリックで切り替わる
    const el = s.el;
    el.classList.remove('dragging', 'lp-on');
    el.style.removeProperty('--kx');
    if (!cancel && el.isConnected && (s.kx > 10) !== el.classList.contains('on')) { vib(10); el.click(); }
    _noClickUntil = Date.now() + 100; // 指を離した時に出る、元のクリックは捨てる
  };
  document.addEventListener('pointerup', end(false));
  document.addEventListener('pointercancel', end(true));
  document.addEventListener('touchmove', e => { if (st && st.on && e.cancelable) e.preventDefault(); }, { passive: false });
})();

document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.seg, .chips, .tabs');
  if (c) requestAnimationFrame(() => requestAnimationFrame(() => { if (c.isConnected) syncPill(c, true); }));
});

function captureListPositions(container) {
  const map = new Map();
  if (!container || reduceMotion()) return map;
  container.querySelectorAll('[data-item-id]').forEach(el => {
    map.set(el.dataset.itemId, el.getBoundingClientRect().top);
  });
  return map;
}

function playListFlip(container, prevMap) {
  if (!container || !prevMap || !prevMap.size || reduceMotion()) return;
  container.querySelectorAll('[data-item-id]').forEach(el => {
    const oldTop = prevMap.get(el.dataset.itemId);
    if (oldTop === undefined) return;
    const nt60 = el.getBoundingClientRect().top, far60 = y => y < -300 || y > innerHeight + 300;
    if (far60(oldTop) && far60(nt60)) return; // v60: 画面から遠いカードは動かさない
    const dy = oldTop - nt60;
    if (Math.abs(dy) > 2) {
      el.animate([
        { transform: `translate3d(0, ${dy}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' }
      ], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  });
}

function animateSoftSwap(el, dir = 1) {
  if (!el || reduceMotion()) return;
  if (el._swapAnim) el._swapAnim.cancel();
  el._swapAnim = el.animate([
    { opacity: 0.72, transform: 'translate3d(0, 3px, 0)' },
    { opacity: 1, transform: 'translate3d(0, 0, 0)' }
  ], { duration: 165, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
}

function pulseUpdatedItem(id) {
  if (!id || reduceMotion()) return;
  const target = document.querySelector(`[data-item-id="${CSS.escape(id)}"]`);
  if (!target) return;
  const c = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#2f5fe0';
  target.animate([
    { transform: 'scale(1)', boxShadow: `0 0 0 0 ${c}55` },
    { transform: 'scale(0.982) translateY(2px)', offset: 0.28 },
    { transform: 'scale(1)', boxShadow: `0 0 0 10px ${c}00` }
  ], { duration: 380, easing: 'cubic-bezier(0.3, 1.3, 0.6, 1)' });
}

function willLeaveCurrentList(id, type, g) {
  if (tab === 'dash') return true;
  if (tab !== 'rev') return false;
  const it = S.items.find(x => x.id === id);
  if (!it) return false;
  const rule = curFltObj().rule;
  if (rule === 'all') return false;
  const sim = {
    ...it,
    hist: [...it.hist]
  };
  if (type === 'done') {
    sim.done = !it.done;
    if (!sim.done && (!isISO(sim.next) || sim.next < TD)) {
      const c = compute(sortH(sim.hist), IV());
      sim.stage = c.stage;
      sim.next = sim.hist.length ? c.next : TD;
    }
  } else if (type === 'g') {
    const r = step(sim.stage, TD, g, IV());
    sim.hist.push({ d: TD, g });
    sim.stage = r.stage;
    sim.next = r.next;
    sim.done = false;
  }
  return !matchFltRule(sim, rule);
}

function armDeleteBtn(b) {
  if (b.dataset.arm) return true;
  b.dataset.arm = '1';
  b.dataset.origTxt = b.textContent;
  b.textContent = '削除を確定';
  b.classList.add('confirm-arm');
  if (b._armTimer) clearTimeout(b._armTimer);
  b._armTimer = setTimeout(() => {
    if (b.isConnected && b.dataset.arm) {
      delete b.dataset.arm;
      b.textContent = b.dataset.origTxt || '削除';
      b.classList.remove('confirm-arm');
    }
  }, 3500);
  return false;
}

let _tabRaf = 0;
let _scrAt60 = -1e9; // v60: 最後にスクロールが動いた時刻
scr.addEventListener('scroll', () => { _scrAt60 = performance.now(); }, { passive: true });
function switchTab(id, fromNav = false) {
  const map = { dashboard: 'dash', review: 'rev', schedule: 'sch', guide: 'gd' };
  id = map[id] || id;
  if (!['dash', 'rev', 'time', 'sch', 'ana', 'gd'].includes(id) || id === tab) return;
  const order = ['dash', 'rev', 'time', 'sch', 'ana', 'gd'];
  const dir = order.indexOf(id) >= order.indexOf(tab) ? 1 : -1;
  const topNav = $('#top-desktop-nav');
  const bnav = $('#bnav');
  const prevTopRect = capturePillRect(topNav, 'top-desktop-nav');
  const prevBnavRect = capturePillRect(bnav, 'bnav');
  if (performance.now() - _scrAt60 < 300) { // v60: 流れている時だけ
    scr.style.overflowY = 'hidden'; // v41: 流れているスクロールを止める
    setTimeout(() => { scr.style.overflowY = ''; }, 400);
  }
  releaseHold();
  tab = id;
  // 下のメニューから押した時：先にメニューの印と水滴だけ動かし、重い画面の描き直しは次のフレームへ。
  // 押した瞬間に水滴が動き出し、描き直しの間も止まらない
  // v27: 「動き」がオフの時も同じ（前は、オフだと画面を作り直してから印が動いていた）。
  // 連打した時は、最後に押した画面だけを作る
  if (fromNav) {
    $$('[data-act="tab"]').forEach(b => { if (b.closest('.tabs,#bnav')) b.classList.toggle('on', b.dataset.id === id); });
    syncPill(bnav, true);
    syncPill(topNav, true);
    const tt = $('#ttlTab');
    if (tt) tt.textContent = { dash: '今日', rev: '進捗表', time: '記録する', sch: '予定', ana: 'レポート', gd: '使い方' }[id] || '';
    cancelAnimationFrame(_tabRaf);
    cancelAnimationFrame(_tabRaf2);
    _tabRaf = requestAnimationFrame(() => { _tabRaf2 = requestAnimationFrame(() => { _tabRaf = _tabRaf2 = 0; if (tab === id) finishTab(id, topNav, bnav, prevTopRect, prevBnavRect); }); });
    return;
  }
  finishTab(id, topNav, bnav, prevTopRect, prevBnavRect);
}
let _tabRaf2 = 0;
function finishTab(id, topNav, bnav, prevTopRect, prevBnavRect) {
  render(true);
  playPillFlip(topNav, prevTopRect, 'tab-ghost');
  playPillFlip(bnav, prevBnavRect, 'bnav-ghost');
  const pane = $('#v-' + id);
  if (pane && !reduceMotion()) {
    if (pane._tabAnim) pane._tabAnim.cancel();
    pane._tabAnim = pane.animate([
      { opacity: 0.35, transform: 'translate3d(0, 4px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' }
    ], { duration: 110, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  scr.scrollTop = 0; // v41: 前の位置は覚えず、いちばん上から
  requestAnimationFrame(() => { scr.style.overflowY = ''; });
  onScroll();
}

/* 編集の取り消し。編集で変えた所だけを戻し、その後に付けた採点や変更は残す */
function undoEdit(it, was, now) {
  const J = JSON.stringify, n = now.hist.length;
  const later = J(it.hist) !== J(now.hist); // 編集の後に採点した
  for (const k of ['label', 'memo', 'lastSec', 'sid']) if (J(it[k]) === J(now[k])) it[k] = was[k];
  if (!later) {
    it.hist = was.hist;
    for (const k of ['stage', 'next', 'done']) if (it[k] === now[k]) it[k] = was[k];
  } else if (J(it.hist.slice(0, n)) === J(now.hist)) {
    it.hist = [...was.hist, ...it.hist.slice(n)];
  }
}
const A = {
  tab: (id, b) => switchTab(id, !!(b && b.closest && b.closest('#bnav'))),
  menu: id => openMenu(id || 'home'),
  msect: id => showMenuSect(id || 'home'),
  mback: () => {
    if (menuSect && menuSect !== 'home') showMenuSect('home');
    else closeD('dMenu');
  },
  restday: (_, b, ev) => {
    const targets = restTargets();
    if (!targets.length) { toast('今日やる問題はありません'); return; }
    if (!R.restNoAsk) { openRestConfirm(targets); return; }
    A.restgo();
  },
  restgo: () => {
    const targets = restTargets();
    if ($('#dRest').open) {
      if ($('#restSkip').checked) { R.restNoAsk = true; saveLocal(); }
      closeD('dRest');
    }
    if (!targets.length) { toast('今日やる問題はありません'); return; }
    const tmr = addD(today(), 1); // TD は、画面を作り直すまで前の日のことがある
    const snap = targets.map(i => { const m = undoMark(i); i.next = tmr; return undoSeal(m, i); });
    commit();
    toast(`${targets.length}問を明日（${md(tmr)}）へ送りました`, () => {
      const n = snap.filter(undoBack).length;
      commit();
      toast(n ? '元に戻しました' : UNDO_NG);
    });
  },
  sw: id => toggleSw(id),
  amtag: (_, b) => {
    const inp = $('#aMemo');
    if (!inp) return;
    const tag = b.dataset.val || '';
    const cur = inp.value.trim();
    inp.value = cur ? (cur.includes(tag) ? cur : `${cur}・${tag}`) : tag;
  },
  emtag: (_, b) => {
    const inp = $('#eMemo');
    if (!inp) return;
    const tag = b.dataset.val || '';
    const cur = inp.value.trim();
    inp.value = cur ? (cur.includes(tag) ? cur : `${cur}・${tag}`) : tag;
  },
  qclr: () => {
    qTxt = '';
    if ($('#qIn')) $('#qIn').value = '';
    render();
  },
  // 虫めがね：検索の欄を出す・しまう（文字が入っている間は、しまわずに入力欄へ移る）
  qtoggle: () => {
    const bar = $('#qBar'), inp = $('#qIn');
    if (!bar) return;
    const open = bar.dataset.open === '1' || !!qTxt;
    bar.dataset.open = open && !qTxt ? '0' : '1';
    render();
    if (bar.dataset.open === '1' && inp) { try { inp.focus({ preventScroll: true }); } catch (e) {} }
  },
  opensync: () => {
    cloudPull(true);
    openMenu('data');
  },
  godue: (_, b) => {
    const dueSubj = S.subj.find(s => S.items.some(i => i.sid === s.id && isDue(i)));
    if (b && b.classList.contains('main-cta') && S.items.some(isDue)) {
      const cardEl = $('#todayDueCard');
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    if (dueSubj) sid = dueSubj.id;
    else if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
    const act = activeFlts();
    const df = act.find(f => f.rule === 'due'), af = act.find(f => f.rule === 'all') || act[0];
    flt = dueSubj && df ? df.id : af.id;
    mem.rev = 0;
    if (tab === 'rev') { render(); scr.scrollTop = 0; }
    else switchTab('rev');
  },
  sub: id => {
    if (!S.subj.some(s => s.id === id) || sid === id) return;
    const oldIdx = S.subj.findIndex(s => s.id === sid);
    const newIdx = S.subj.findIndex(s => s.id === id);
    const prevChip = capturePillRect($('#subjChips'), 'subjChips');
    sid = id;
    holdAnchor(() => $('#subjChips'), render);
    playPillFlip($('#subjChips'), prevChip, 'chip-ghost');
    animateSoftSwap(curView() === 'card' ? $('#cardList') : $('#tblWrap'), newIdx >= oldIdx ? 1 : -1);
  },
  flt: id => {
    if (flt === id) return;
    const prev = capturePillRect($('#fltSeg'), 'fltSeg');
    flt = id;
    holdAnchor(() => $('#fbar'), render);
    playPillFlip($('#fltSeg'), prev, 'seg-ghost');
    animateSoftSwap(curView() === 'card' ? $('#cardList') : $('#tblWrap'), 1);
  },
  fltedit: () => {
    rFltEdit();
    openD('dFlt');
  },
  flttgl: (id, b) => {
    const fl = getFlts(), f = fl.find(x => x.id === id);
    if (!f) return;
    if (f.on && fl.filter(x => x.on).length <= 1) {
      toast('最低1つのボタンを表示してください');
      return;
    }
    f.on = !f.on;
    if (b) {
      b.classList.toggle('on', f.on);
      b.setAttribute('aria-checked', String(!!f.on));
      const row = b.closest('.fltr');
      if (row) row.classList.toggle('off', !f.on);
    }
    const info = $('#fltCntInfo');
    if (info) info.textContent = `表示中 ${fl.filter(x => x.on).length}個 / 全${fl.length}個`;
    commit();
    if ($('#dMenu').open) rMenu();
  },
  fltmv: (id, b) => {
    const fl = getFlts(), idx = fl.findIndex(x => x.id === id), dir = +b.dataset.dir || 0;
    const nidx = idx + dir;
    if (idx < 0 || nidx < 0 || nidx >= fl.length) return;
    const listEl = $('#fltEditList');
    const prevMap = captureListPositions(listEl);
    const [it] = fl.splice(idx, 1);
    fl.splice(nidx, 0, it);
    commit();
    rFltEdit();
    playListFlip(listEl, prevMap);
    if ($('#dMenu').open) rMenu();
  },
  fltdel: id => {
    const fl = getFlts();
    if (fl.length <= 1) { toast('最低1つのボタンが必要です'); return; }
    const listEl = $('#fltEditList');
    const prevMap = captureListPositions(listEl);
    S.flts = fl.filter(x => x.id !== id);
    if (!S.flts.some(x => x.on)) S.flts[0].on = true;
    commit();
    rFltEdit();
    playListFlip(listEl, prevMap);
    if ($('#dMenu').open) rMenu();
  },
  fltadd: (_, b) => {
    const fl = getFlts();
    if (fl.length >= 8) { toast('ボタンは最大8個まで追加できます'); return; }
    const lbl = b.dataset.lbl || 'カスタム';
    const rule = b.dataset.rule || 'weak';
    const bdg = b.dataset.bdg || 'num';
    const nf = { id: uid('f'), label: lbl, rule, bdg, on: true };
    fl.push(nf);
    flt = nf.id;
    commit();
    rFltEdit();
    if ($('#dMenu').open) rMenu();
    toast(`「${lbl}」ボタンを追加しました`);
  },
  fltreset: () => {
    S.flts = DEF_FLTS.map(x => ({ ...x }));
    flt = 'all';
    commit();
    rFltEdit();
    if ($('#dMenu').open) rMenu();
    toast('絞り込みボタンを初期状態に戻しました');
  },
  view: id => {
    if (curView() === id) return;
    const seg = $('#viewSeg');
    const prev = capturePillRect(seg, 'viewSeg');
    try { localStorage.setItem(LS_VIEW, id); } catch (e) {}
    holdAnchor(() => $('#viewSeg'), render);
    playPillFlip($('#viewSeg'), prev, 'seg-ghost');
    animateSoftSwap(id === 'card' ? $('#cardList') : $('#tblWrap'), 1);
  },
  amode: id => {
    if (aMode === id) return;
    const seg = $('#addMode');
    const prev = capturePillRect(seg, 'addMode');
    aMode = id;
    $$('#addMode button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    playPillFlip(seg, prev, 'seg-ghost');
    $('#aOne').hidden = id !== 'one';
    $('#aBulk').hidden = id !== 'bulk';
    animateSoftSwap(id === 'one' ? $('#aOne') : $('#aBulk'), id === 'bulk' ? 1 : -1);
    const gSeg = $('#aGrade');
    const prevG = capturePillRect(gSeg, 'aGrade');
    aGrade = id === 'bulk' ? 'NONE' : 'B';
    $$('#aGrade button').forEach(b => b.classList.toggle('on', b.dataset.id === aGrade));
    playPillFlip(gSeg, prevG, 'seg-ghost');
    bulkPrev();
  },
  bpreset: (_, b) => {
    $('#bPre').value = b.dataset.pre || '';
    $('#bSuf').value = b.dataset.suf || '';
    bulkPrev();
  },
  agrade: id => {
    if (aGrade === id) return;
    const seg = $('#aGrade');
    const prev = capturePillRect(seg, 'aGrade');
    aGrade = id;
    $$('#aGrade button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    playPillFlip(seg, prev, 'seg-ghost');
  },
  g: (id, b) => {
    try { vib(8); } catch (e) {}
    const gVal = b.dataset.g;
    const el = b.closest('.pc,.dr,tr[data-item-id]');
    const listBox = b.closest('#dueList,#cardList,#tbl');
    const gone = el && willLeaveCurrentList(id, 'g', gVal);
    if (gone) {
      el.classList.add('out');
      setTimeout(() => {
        const curBox = tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl'));
        const prevMap = captureListPositions(curBox);
        grade(id, gVal);
        playListFlip(tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl')), prevMap);
      }, 110);
    } else {
      const prevMap = captureListPositions(listBox);
      grade(id, gVal);
      const curBox = tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl'));
      playListFlip(curBox, prevMap);
      pulseUpdatedItem(id);
    }
  },
  done: (id, b) => {
    try { vib(8); } catch (e) {}
    const el = b.closest('.pc,.dr,tr[data-item-id]');
    const listBox = b.closest('#dueList,#cardList,#tbl');
    const gone = el && willLeaveCurrentList(id, 'done');
    if (gone) {
      el.classList.add('out');
      setTimeout(() => {
        const curBox = tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl'));
        const prevMap = captureListPositions(curBox);
        toggleDoneItem(id);
        playListFlip(tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl')), prevMap);
      }, 110);
    } else {
      const prevMap = captureListPositions(listBox);
      toggleDoneItem(id);
      const curBox = tab === 'dash' ? $('#dueList') : (curView() === 'card' ? $('#cardList') : $('#tbl'));
      playListFlip(curBox, prevMap);
      pulseUpdatedItem(id);
    }
  },
  edone: () => {
    edDone = !edDone;
    rEditDoneUI();
  },
  tundo: () => {
    const f = undoFn;
    undoFn = null;
    $('#toast').hidden = true;
    if (f) f();
  },
  edit: id => openQuick(id),
  hadd: () => {
    $('#eHist').insertAdjacentHTML('beforeend', hrow({ d: today(), g: 'A' }, $$('#eHist .hr').length));
    renum();
    preview();
    syncAllPills($('#eHist'));
  },
  hdel: (_, b) => {
    b.closest('.hr').remove();
    renum();
    preview();
  },
  hg: (g, b) => {
    const r = b.closest('.hr'), seg = b.closest('.seg');
    if (r.dataset.g === g) return;
    const prev = capturePillRect(seg);
    r.dataset.g = g;
    r.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
    playPillFlip(seg, prev, 'seg-ghost');
    preview();
  },
  esave: () => {
    const i = S.items.find(x => x.id === edId);
    if (!i) { closeD('dEdit'); return; }
    if (readHist().some(h => h.d > today() && !i.hist.some(o => o.d === h.d))) { toast(DATE_NG); return; }
    const before = JSON.stringify(i), l = $('#eLabel').value.trim();
    if (l) i.label = l;
    i.memo = ($('#eMemo').value || '').trim().slice(0, MEMO_MAX);
    i.lastSec = Math.max(0, Math.round(+$('#eSec').value || 0));
    i.sid = $('#eSubj').value || i.sid;
    const nh = sortH(readHist()), sig = a => a.map(h => h.d + h.g).join();
    if (sig(nh) !== sig(i.hist)) i.hist = nh; // 履歴を直していない時は、採点の取り消しに使う情報を残す
    i.stage = Math.max(0, Math.min(5, +$('#eStage').value || 0));
    i.next = fixD($('#eNext').value) || today();
    i.done = edDone;
    edOpen = null;
    closeD('dEdit');
    commit();
    const after = JSON.stringify(i);
    toast(`保存しました（${i.done ? '完了' : '次回 ' + md(i.next)}）`, after === before ? undefined : () => {
      const it = S.items.find(x => x.id === i.id);
      if (!it) return;
      undoEdit(it, JSON.parse(before), JSON.parse(after));
      commit();
    });
  },
  edel: (_, b) => {
    if (!armDeleteBtn(b)) return;
    const k = S.items.findIndex(x => x.id === edId);
    if (k < 0) return;
    const [it] = S.items.splice(k, 1);
    edOpen = null;
    closeD('dEdit');
    commit();
    toast('問題を削除しました', () => { S.items.splice(k, 0, it); commit(); });
  },
  close: id => closeD(id),
  theme: id => {
    if (curTheme() === id) return;
    const seg = $('#thSeg');
    const prev = capturePillRect(seg, 'thSeg');
    setTheme(id);
    playPillFlip(seg, prev, 'seg-ghost');
  },
  feat: (k, b) => {
    S.feat[k] = !S.feat[k];
    if (b) {
      b.classList.toggle('on', !!S.feat[k]);
      b.setAttribute('aria-checked', String(!!S.feat[k]));
    }
    commit();
    rMenu();
  },
  ivreset: () => { for (const k of IVK) $('#iv_' + k).value = DEF_IV[k]; },
  cfgsave: () => {
    const cur = IV(), nv = {};
    for (const k of IVK) nv[k] = Math.max(1, Math.min(365, Math.round(+$('#iv_' + k).value || DEF_IV[k])));
    const changed = IVK.some(k => nv[k] !== cur[k]);
    const snap = S.items.map(i => ({ id: i.id, stage: i.stage, next: i.next }));
    S.iv = nv;
    if (changed) {
      for (const i of S.items) if (i.hist.length) {
        const c = compute(sortH(i.hist), IV());
        i.stage = c.stage;
        i.next = c.next;
      }
    }
    for (const o of snap) { const i = S.items.find(x => x.id === o.id); o.stage2 = i.stage; o.next2 = i.next; }
    commit();
    rMenu();
    showMenuSect('home');
    toast(changed ? '復習間隔を保存し、全問題の次回予定日を再計算しました' : '復習間隔は変わっていません', changed ? () => {
      S.iv = { ...cur };
      for (const o of snap) { // 後で採点したり日付を変えたりした問題は、そのまま
        const i = S.items.find(x => x.id === o.id);
        if (i && i.stage === o.stage2 && i.next === o.next2) { i.stage = o.stage; i.next = o.next; }
      }
      commit();
      if ($('#dMenu').open) rMenu();
    } : undefined);
  },
  goaldel: id => { const k = S.goals.findIndex(g => g.id === id); if (k < 0) return; const [x] = S.goals.splice(k, 1); commit(); rMenu(); toast('目標を削除しました', () => { S.goals.splice(Math.min(k, S.goals.length), 0, x); commit(); if ($('#dMenu').open) rMenu(); }); },
  sdel: (id, b) => {
    if (S.subj.length <= 1) { toast('科目は最低1つ必要です'); return; }
    if (!armDeleteBtn(b)) return;
    const prev = JSON.stringify(S);
    S.subj = S.subj.filter(s => s.id !== id);
    S.items = S.items.filter(i => i.sid !== id);
    S.sch = S.sch.filter(x => x.sid !== id);
    delete S.titles[id];
    if (sid === id) sid = S.subj[0].id;
    // 勉強時間の記録は消さず、いちばん上の科目に付けかえる
    const moved = (S.study || []).filter(x => x.sid === id);
    const to = S.subj[0].id;
    moved.forEach(x => { x.sid = to; });
    commit();
    rMenu();
    toast(moved.length ? `科目を削除しました。勉強時間${moved.length}件は「${S.subj[0].name}」に移しました` : '科目を削除しました', () => {
      // 消した科目と、その問題・予定だけを戻す。後で付けた採点や記録は残す
      const o = norm(JSON.parse(prev));
      if (!o || S.subj.some(s => s.id === id)) return;
      const back = (key, own) => {
        const cur = new Map(S[key].map(x => [x.id, x])), old = new Set(o[key].map(x => x.id));
        S[key] = [...o[key].map(x => cur.get(x.id) || (own(x) ? x : null)).filter(Boolean), ...S[key].filter(x => !old.has(x.id))];
      };
      const at = o.subj.findIndex(s => s.id === id);
      S.subj.splice(Math.min(at, S.subj.length), 0, o.subj[at]);
      back('items', x => x.sid === id);
      back('sch', x => x.sid === id);
      if (o.titles[id] !== undefined) S.titles[id] = o.titles[id];
      moved.forEach(x => { const y = S.study.find(z => z.id === x.id); if (y && y.sid === to) y.sid = id; });
      for (const x of [...S.items, ...S.sch, ...S.study]) if (strays.get(x.id) === id) { if (x.sid === to) x.sid = id; strays.delete(x.id); }
      commit();
      if ($('#dMenu').open) rMenu();
    });
  },
  asw: id => switchAcct(id),
  adel: (id, b) => {
    if (id === R.active) return;
    if (!armDeleteBtn(b)) return;
    const at = R.profiles.findIndex(p => p.id === id), prof = R.profiles[at], data = R.data[id], delP = R.delP;
    R.profiles = R.profiles.filter(p => p.id !== id);
    delete R.data[id];
    R.delP = [...new Set([...(R.delP || []), id])];
    cloudDelAcct(id);
    commitIdx();
    rMenu();
    if (Cloud.ad || !prof || !data) { toast('アカウントを削除しました'); return; } // 同期中は、ほかの端末からも消えるので戻せない
    toast(`アカウント「${prof.name}」を削除しました`, () => {
      if (R.data[id] || R.profiles.some(p => p.id === id)) return;
      R.profiles.splice(Math.min(at, R.profiles.length), 0, prof);
      R.data[id] = data;
      if (delP) R.delP = delP; else delete R.delP;
      commitIdx();
      if ($('#dMenu').open) rMenu();
      toast(`アカウント「${prof.name}」を戻しました`);
    });
  },
  csv: () => dl(`勉強管理_${safeName(pname())}_${today()}.csv`, new Blob([csvOut()], { type: 'text/csv;charset=utf-8' })),
  load: () => { const f = $('#fi'); f.value = ''; f.click(); },
  tt: id => { const t = S.tasks.find(x => x.id === id); if (t) { t.done = !t.done; commit(); } },
  tdel: id => {
    const k = S.tasks.findIndex(x => x.id === id);
    if (k < 0) return;
    const [t] = S.tasks.splice(k, 1);
    commit();
    toast('メモを削除しました', () => { S.tasks.splice(k, 0, t); commit(); });
  },
  smode: id => {
    if (smode === id) return;
    const seg = $('#schSeg');
    const prev = capturePillRect(seg, 'schSeg');
    smode = id;
    render();
    playPillFlip($('#schSeg'), prev, 'seg-ghost');
    animateSoftSwap(id === 'w' ? $('#sW') : id === 'm' ? $('#sM') : $('#sY'), 1);
  },
  sday: id => {
    if (sday === +id) return;
    const ch = $('#dayChips');
    const prev = capturePillRect(ch, 'dayChips');
    sday = +id;
    delete $('#wDay').dataset.touched;
    render();
    playPillFlip($('#dayChips'), prev, 'chip-ghost');
    animateSoftSwap($('#wkBoard'), 1);
  },
  wdel: id => {
    const k = S.sch.findIndex(x => x.id === id);
    if (k < 0) return;
    const [x] = S.sch.splice(k, 1);
    commit();
    toast('予定を削除しました', () => { S.sch.splice(k, 0, x); commit(); });
  },
  mon: id => {
    const d = +id;
    if (d === 0) { calY = new Date().getFullYear(); calM = new Date().getMonth() + 1; selD = today(); }
    else { calM += d; if (calM > 12) { calM = 1; calY++; } if (calM < 1) { calM = 12; calY--; } }
    render();
    animateSoftSwap($('#cal'), d >= 0 ? 1 : -1);
  },
  cday: id => {
    if (selD === id) return;
    selD = id;
    render();
    animateSoftSwap($('#dayDet'), 1);
    if (mob()) requestAnimationFrame(() => $('#dayDet').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  },
  evdel: id => {
    const k = S.ev.findIndex(x => x.id === id);
    if (k < 0) return;
    const [x] = S.ev.splice(k, 1);
    commit();
    toast('予定を削除しました', () => { S.ev.splice(k, 0, x); commit(); });
  },
  yr: id => { calY += +id; delete $('#ypM').dataset.touched; render(); animateSoftSwap($('#yGrid'), +id >= 0 ? 1 : -1); },
  ymon: id => { calM = +id; smode = 'm'; render(); scr.scrollTop = 0; },
  ypdel: id => {
    const k = S.yp.findIndex(x => x.id === id);
    if (k < 0) return;
    const [x] = S.yp.splice(k, 1);
    commit();
    toast('予定を削除しました', () => { S.yp.splice(k, 0, x); commit(); });
  },
  gdel: id => { S.guide = S.guide.filter(g => g.id !== id); commit(); },
  print: () => { rPrint(); openD('dPrint'); },
  pori: id => {
    if (getPOri() === id) return;
    const seg = $('#pOriSeg');
    const prev = capturePillRect(seg, 'pOriSeg');
    S.pori = id === 'port' ? 'port' : 'land';
    saveLocal();
    rPrint();
    playPillFlip(seg, prev, 'seg-ghost');
    animateSoftSwap($('#pPrev'), S.pori === 'port' ? 1 : -1);
  },
  pdf: () => {
    try {
      const c = pages(), oriLbl = getPOri() === 'port' ? '縦' : '横';
      dl(`${safeName(printTitle())}_${oriLbl}_${today()}.pdf`, buildPdf(c));
    } catch (e) { toast('PDFを作成できませんでした'); }
  },
  png: async () => {
    const c = pages(), oriLbl = getPOri() === 'port' ? '縦' : '横';
    for (let k = 0; k < c.length; k++) {
      const ok = await dl(`${safeName(printTitle())}_${oriLbl}_${k + 1}p_${today()}.png`, new Blob([toBytes(c[k].toDataURL('image/png'))], { type: 'image/png' }));
      if (ok === false) break;
    }
  },
  doprint: () => {
    syncPrintPageCss();
    const pr = $('#pr');
    pr.innerHTML = '';
    pages().forEach(c => {
      const d = document.createElement('div');
      d.className = 'pg';
      const im = new Image();
      im.src = c.toDataURL('image/png');
      d.appendChild(im);
      pr.appendChild(d);
    });
    closeD('dPrint');
    setTimeout(() => { try { window.print(); } catch (e) { toast('PDFを保存して印刷してください'); } }, 180);
  }
};

const C = {
  cols: el => { S.cols = Math.max(1, Math.min(20, +el.value || 8)); commit(); },
  sort: el => { S.sort = el.value || 'reg'; commit(); },
  pcols: el => { S.cols = Math.max(1, Math.min(20, +el.value || 8)); commit(); rPrint(); },
  ptitle: el => {
    const v = el.value.trim();
    if (v && v !== sub(sid).name) S.titles[sid] = v;
    else delete S.titles[sid];
    commit();
    rPrint();
  },
  srn: el => {
    const s = S.subj.find(x => x.id === el.dataset.id);
    const v = el.value.trim();
    if (s && v) { s.name = v; commit(); rMenu(); }
    else if (s) el.value = s.name;
  },
  acrn: el => {
    const p = R.profiles.find(x => x.id === el.dataset.id);
    const v = el.value.trim();
    if (p && v) { p.name = v; commitIdx(); rMenu(); }
    else if (p) el.value = p.name;
  },
  hd: () => preview(),
  fltlbl: el => {
    const f = getFlts().find(x => x.id === el.dataset.id);
    const v = el.value.trim();
    if (f && v) { f.label = v.slice(0, 16); commit(); if ($('#dMenu').open) rMenu(); }
    else if (f) el.value = f.label;
  },
  fltrule: el => {
    const f = getFlts().find(x => x.id === el.dataset.id);
    if (f) { f.rule = el.value; commit(); rFltEdit(); }
  },
  fltbdg: el => {
    const f = getFlts().find(x => x.id === el.dataset.id);
    if (f) { f.bdg = el.value; commit(); rFltEdit(); }
  }
};

function addGoal() {
  const n = $('#gName').value.trim();
  if (!n) { $('#gName').focus(); return; }
  S.goals.push({ id: uid('g'), name: n, date: fixD($('#gDate').value), imp: +($('#gImp') && $('#gImp').value) || 2 });
  $('#gName').value = '';
  $('#gDate').value = '';
  commit();
  rMenu();
  toast(`目標試験「${n}」を追加しました`);
}

document.addEventListener('click', e => {
  const dlg = e.target.closest('dialog');
  if (dlg && e.target === dlg) { closeD(dlg.id); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const f = A[b.dataset.act];
  if (f) f(b.dataset.id, b, e);
});
document.addEventListener('change', e => {
  const el = e.target, f = el.dataset && C[el.dataset.chg];
  if (f) f(el);
});
$('#addF').addEventListener('submit', e => { e.preventDefault(); addItems(); });
$('#addF').addEventListener('input', e => { if (e.target.closest('#aBulk')) bulkPrev(); });
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'qIn') {
    qTxt = e.target.value;
    const { scope, L } = getList(), iv = IV(), v = curView();
    if ($('#qClr')) $('#qClr').hidden = !qTxt;
    if ($('#lMeta')) $('#lMeta').innerHTML = lMetaHtml(scope, L);
    if (v === 'card') {
      pcFill(L, iv); // v60
    } else {
      $('#tbl').innerHTML = table(L, iv);
    }
  }
});
$('#tdF').addEventListener('submit', e => {
  e.preventDefault();
  const t = $('#tdIn').value.trim();
  if (!t) return;
  S.tasks.unshift({ id: uid('t'), t, done: false });
  $('#tdIn').value = '';
  commit();
});
$('#wF').addEventListener('submit', e => {
  e.preventDefault();
  const t = $('#wT').value.trim();
  if (!t) return;
  const day = +$('#wDay').value;
  S.sch.push({ id: uid('w'), day, s: $('#wS').value || '19:30', e: $('#wE').value || '21:00', sid: $('#wSubj').value || S.subj[0].id, t });
  $('#wT').value = '';
  sday = day;
  commit();
  toast(`${DN[day]}曜日に予定を追加しました`);
});
$('#wDay').addEventListener('change', e => { e.target.dataset.touched = '1'; });
$('#evF').addEventListener('submit', e => {
  e.preventDefault();
  const d = fixD($('#evD').value), t = $('#evT').value.trim();
  if (!d || !t) return;
  S.ev.push({ id: uid('e'), date: d, t });
  $('#evT').value = '';
  selD = d;
  commit();
  toast(`${md(d)}に予定を追加しました`);
});
$('#ypF').addEventListener('submit', e => {
  e.preventDefault();
  const t = $('#ypT').value.trim();
  if (!t) return;
  const m = +$('#ypM').value || 1;
  S.yp.push({ id: uid('y'), y: calY, m, t });
  $('#ypT').value = '';
  commit();
  toast(`${calY}年${m}月に予定を追加しました`);
});
$('#ypM').addEventListener('change', e => { e.target.dataset.touched = '1'; });
$('#gdF').addEventListener('submit', e => {
  e.preventDefault();
  const t = $('#gdT').value.trim();
  if (!t) return;
  S.guide.push({ id: uid('h'), t, d: $('#gdD').value.trim() });
  $('#gdT').value = '';
  $('#gdD').value = '';
  commit();
  toast('使い方ガイドに追加しました');
});
$('#gF').addEventListener('submit', e => { e.preventDefault(); addGoal(); });
$('#sF').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#sName').value.trim();
  if (!n) return;
  const s = { id: uid('s'), name: n, color: SUBJ_COLORS[S.subj.length % SUBJ_COLORS.length] };
  S.subj.push(s);
  sid = s.id;
  $('#sName').value = '';
  commit();
  rMenu();
  toast(`科目「${n}」を追加しました`);
});
$('#acF').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#acName').value.trim();
  if (!n) { $('#acName').focus(); return; }
  const id = uid('p');
  R.profiles.push({ id, name: n });
  R.data[id] = Object.assign(blank(), { upd: Date.now() });
  $('#acName').value = '';
  commitIdx();
  switchAcct(id, true);
  toast(`アカウント「${n}」を作成して切り替えました`);
});
$('#fi').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const apply = txt => {
    txt = String(txt || '').replace(/^\uFEFF/, '').trim();
    let st = null;
    try { st = txt[0] === '{' ? importJSON(JSON.parse(txt)) : csvIn(txt); } catch (err) { st = null; }
    if (!st) { toast('読み込めるデータが見つかりませんでした'); return; }
    const prev = R.data[R.active];
    syncOverdueRollover(st);
    // 勉強時間が入っていない前の形のCSVなら、今ある勉強時間と目標はそのまま残す
    if (st._noStudy) {
      const nm = id => (prev.subj.find(x => x.id === id) || {}).name;
      st.study = (prev.study || []).map(x => { const q = st.subj.find(v => v.name === nm(x.sid)); return { ...x, sid: q ? q.id : st.subj[0].id }; });
      st.stGoal = prev.stGoal;
      if (prev.stGoalWe != null) st.stGoalWe = prev.stGoalWe;
    }
    if (st._csv) keepNotInCsv(st, prev);
    delete st._noStudy;
    delete st._csv;
    delete R.fresh;
    R.data[R.active] = st;
    S = st;
    sid = S.subj[0].id;
    flt = 'all';
    closeD('dMenu');
    commit();
    toast(`データを復元しました（問題${st.items.length}件・予定${st.sch.length}件）`, () => {
      R.data[R.active] = prev;
      S = prev;
      commit();
    });
  };
  const rd = new FileReader();
  rd.onload = () => {
    const t = String(rd.result || '');
    if (t.includes('\uFFFD')) {
      const r2 = new FileReader();
      r2.onload = () => apply(r2.result);
      r2.readAsText(f, 'Shift_JIS');
    } else apply(t);
  };
  rd.readAsText(f, 'UTF-8');
});

/* スクロール中は「高さが変わる変更」を一切しない（がたつき防止）。見た目だけを切り替える */
let _hdrSh = null, _fbStuck = null, _scrRaf = 0;
function onScroll() {
  if (_scrRaf) return;
  _scrRaf = requestAnimationFrame(() => {
    _scrRaf = 0;
    const y = scr.scrollTop;
    relaxHold();
    const sh = y > 2;
    if (sh !== _hdrSh) { _hdrSh = sh; $('#hdr').classList.toggle('sh', sh); }
    const fb = $('#fbar'), tb = $('#tbar');
    if (fb && tb) {
      const stuck = tab === 'rev' && tb.getBoundingClientRect().bottom <= scr.getBoundingClientRect().top + 2;
      if (stuck !== _fbStuck) { _fbStuck = stuck; fb.classList.toggle('stuck', stuck); }
    }
  });
}
scr.addEventListener('scroll', onScroll, { passive: true });
/* 重厚感のある慣性スクロール（マウスホイール / トラックパッド。タッチは端末ネイティブの慣性を使用） */
(function heavyWheel() {
  if (!matchMedia('(pointer: fine)').matches) return;
  let tgt = 0, pos = 0, last = 0, raf = 0;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const tick = () => {
    if (Math.abs(scr.scrollTop - last) > 3) { stop(); return; }
    pos += (tgt - pos) * 0.085;
    if (Math.abs(tgt - pos) < 0.4) pos = tgt;
    scr.scrollTop = pos;
    last = scr.scrollTop;
    if (pos === tgt) { raf = 0; return; }
    raf = requestAnimationFrame(tick);
  };
  scr.addEventListener('wheel', e => {
    if (reduceMotion() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest('textarea, select, .tw, .hist, .chips, .seg')) {
      if (e.target.closest('textarea, select')) return;
    }
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? scr.clientHeight : 1;
    if (!raf) { pos = scr.scrollTop; tgt = pos; last = pos; }
    const max = scr.scrollHeight - scr.clientHeight;
    tgt = Math.max(0, Math.min(max, tgt + e.deltaY * unit * 1.1));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => scr.addEventListener(t, stop, { passive: true }));
})();
mq.addEventListener('change', () => render());
window.addEventListener('focus', () => {
  if (today() !== TD) render();
  cloudPull(false);
});

/* ==========================================================================
   14. 拡張機能：保存・バックアップ・クラウド同期・スワイプ・分析・写真・通知
   ========================================================================== */
Object.assign(SVG, {
  more: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
  cam: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  timerL: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
  later: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="m13 6 6 6-6 6"/></svg>',
  shield: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  swipe: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h12"/><path d="m12 4 4 4-4 4"/><path d="M20 16H8"/><path d="m12 12-4 4 4 4"/></svg>'
});

function armConfirm(b, label) {
  if (b.dataset.arm) return true;
  b.dataset.arm = '1';
  const o = b.textContent;
  b.textContent = label;
  b.classList.add('confirm-arm');
  setTimeout(() => { if (b.isConnected && b.dataset.arm) { delete b.dataset.arm; b.textContent = o; b.classList.remove('confirm-arm'); } }, 3500);
  return false;
}
function sdot(id) {
  const s = sub(id);
  return `<i class="sdot" style="--c:${s.color || SUBJ_COLORS[0]}"></i>`;
}
function moreBtn(i) {
  return `<button type="button" class="more-btn" data-act="more" data-id="${esc(i.id)}" aria-label="その他の操作">${SVG.more}</button>`;
}
function metaExtra(i) {
  let h = '';
  if (S.feat.timer && i.lastSec && swId !== i.id) h += `<span class="tmeta">${SVG.timer}${fmtSec(i.lastSec)}</span>`;
  if (i.imgs && i.imgs.length) h += `<span class="tmeta">${SVG.cam}${i.imgs.length}</span>`;
  return h;
}

/* ---------- 端末内データベース（写真・自動バックアップ） ---------- */
let _idb = null;
function idb() {
  if (_idb) return _idb;
  _idb = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('studyflow', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('img')) d.createObjectStore('img');
        if (!d.objectStoreNames.contains('snap')) d.createObjectStore('snap');
      };
      r.onsuccess = () => { r.result.onclose = () => { _idb = null; }; res(r.result); };
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  _idb.catch(() => { _idb = null; });
  return _idb;
}
// iPhone では、アプリを裏に置いている間に保存場所との接続が切れることがある。失敗したら、つなぎ直して1回だけやり直す
async function idbOp(store, mode, fn) {
  try { return await idbTry(store, mode, fn); }
  catch (e) {
    if (e && e.name === 'QuotaExceededError') throw e;
    _idb = null;
    return idbTry(store, mode, fn);
  }
}
async function idbTry(store, mode, fn) {
  const d = await idb();
  return new Promise((res, rej) => {
    const tx = d.transaction(store, mode);
    let out;
    const r = fn(tx.objectStore(store));
    if (r) r.onsuccess = () => { out = r.result; };
    tx.oncomplete = () => res(out);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
const idbGet = (st, k) => idbOp(st, 'readonly', o => o.get(k));
const idbPut = (st, k, v) => idbOp(st, 'readwrite', o => o.put(v, k));
const idbDel = (st, k) => idbOp(st, 'readwrite', o => o.delete(k));
const idbKeys = st => idbOp(st, 'readonly', o => o.getAllKeys());

/* ---------- ファイル保存（Claude上では保存の確認画面を使う） ---------- */
let _dlCap = null;
function capOf(name) {
  try {
    if (window.claude && typeof window.claude.use === 'function') return window.claude.use(name).catch(() => null);
  } catch (e) {}
  return Promise.resolve(null);
}
function anchorSave(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function saveFile(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data]);
  if (!_dlCap) _dlCap = capOf('downloads');
  const dlc = await _dlCap;
  if (dlc) {
    try {
      await dlc.save({ filename: name, data: blob });
      toast(`「${name}」を保存しました`);
      return true;
    } catch (e) {
      const c = e && e.code;
      if (c === 'declined') { toast('保存をキャンセルしました'); return false; }
      if (c === 'rate_limited') { toast('少し待ってから、もう一度お試しください'); return false; }
      if (c === 'too_large') { toast('ファイルが大きすぎて保存できませんでした'); return false; }
    }
  }
  try {
    anchorSave(name, blob);
    toast(`「${name}」を保存しました`);
    return true;
  } catch (e) {
    toast('この画面ではファイルを保存できませんでした');
    return false;
  }
}

/* ---------- 全体データの検証・差し替え ---------- */
function normRoot(r) {
  if (!r || !Array.isArray(r.profiles) || !r.profiles.length || !r.data || typeof r.data !== 'object') return null;
  const profiles = r.profiles.filter(p => p && p.id).map(p => ({ id: String(p.id), name: String(p.name || 'アカウント') }));
  if (!profiles.length) return null;
  const data = {};
  for (const p of profiles) data[p.id] = norm(unpack(r.data[p.id])) || blank();
  return Object.assign({}, r, {
    v: 10, profiles, data,
    active: profiles.some(p => p.id === r.active) ? r.active : profiles[0].id,
    idxUpd: +r.idxUpd || 0
  });
}
function applyRoot(nr, msg) {
  const prev = JSON.stringify(R);
  const now = Date.now();
  for (const p of nr.profiles) nr.data[p.id].upd = Math.max(now, nr.data[p.id].upd || 0);
  nr.idxUpd = now;
  nr.onbDone = true;
  delete nr.fresh; // 自分で選んで復元した記録は、サンプル扱いにしない
  R = nr;
  S = R.data[R.active];
  syncOverdueRollover(S);
  sid = S.subj[0].id;
  flt = 'all';
  if (!saveLocal()) msg = '端末の空きが足りず、復元した記録をまだ保存できていません。空きを増やすと、自動で保存します';
  cloudPushAll();
  render();
  if ($('#dMenu').open) rMenu();
  toast(msg, () => { // 復元の後に付けた記録も消えるので、この取り消しも、もう一度取り消せるようにする
    const o = normRoot(JSON.parse(prev));
    if (o) applyRoot(o, msg === '復元を取り消しました' ? '復元した状態に戻しました' : '復元を取り消しました');
  });
}

/* ---------- 記録が端末から自動で消されにくいように、端末に頼む（ホーム画面版だけ） ---------- */
let kept = null; // true: 消されにくい / false: 端末が認めていない / null: 分からない
async function askKeep() {
  const st = navigator.storage;
  if (!window.SF_PWA_VER || !st || !st.persist || !st.persisted) return;
  try { kept = await st.persisted() || await st.persist(); } catch (e) { return; }
  rKeep();
}
function rKeep() {
  const el = $('#keepInfo');
  if (!el) return;
  el.hidden = kept === null;
  el.textContent = kept ? '端末の保存：自動で消されにくい設定になっています' : '端末の保存：空きが足りない時などに、端末が記録を消すことがあります。ときどきファイルに保存してください';
}
askKeep();

/* ---------- 1. ボタンひとつでバックアップ ＋ 自動バックアップ ---------- */
let _snapDay = '';
async function autoSnap(before) {
  if (R.autoBk === false) return;
  const d = today();
  if (_snapDay === d) return;
  _snapDay = d;
  try {
    const ex = await idbGet('snap', d);
    if (!ex) await idbPut('snap', d, { at: Date.now(), json: before || JSON.stringify(R) });
    const keys = (await idbKeys('snap')).map(String).sort();
    while (keys.length > 14) await idbDel('snap', keys.shift());
  } catch (e) { _snapDay = ''; }
}
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
async function dataURLToBlob(u) { return (await fetch(u)).blob(); }
async function backupNow() {
  toast('バックアップを作成中…');
  const images = {};
  let lost = 0; // 端末から読めず、ファイルに入らなかった写真
  try {
    const used = new Set();
    for (const p of R.profiles) for (const i of (R.data[p.id] || { items: [] }).items) for (const m of (i.imgs || [])) used.add(m);
    for (const k of used) {
      const u = await idbGet('img', k).then(b => b && blobToDataURL(b)).catch(() => null);
      if (u) images[k] = u; else lost++;
    }
  } catch (e) {}
  const payload = { app: 'studyflow', kind: 'full-backup', v: 10, at: new Date().toISOString(), root: R, images };
  const ok = await saveFile(`勉強管理_バックアップ_${today()}.json`, new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  if (ok) {
    if (lost) toast(`記録を保存しました。写真${lost}枚は端末から読めず、入っていません`);
    R.lastFileBk = today();
    saveLocal();
    if (tab === 'dash') render();
    if ($('#dMenu').open) rMenu();
  }
}
async function restoreBackupText(txt) {
  let o = null;
  try { o = JSON.parse(String(txt).replace(/^﻿/, '')); } catch (e) {}
  if (!o) { toast('バックアップファイルを読み込めませんでした'); return; }
  if (o.root) {
    const nr = normRoot(o.root);
    if (!nr) { toast('バックアップの中身が正しくありません'); return; }
    let n = 0;
    const pics = Object.entries(o.images || {});
    for (const [k, u] of pics) {
      try { await idbPut('img', k, await dataURLToBlob(u)); n++; } catch (e) {}
    }
    closeD('dMenu');
    applyRoot(nr, `バックアップから復元しました（${nr.profiles.length}アカウント・写真${n}枚）${n < pics.length ? `。写真${pics.length - n}枚は戻せませんでした` : ''}`);
    return;
  }
  const st = importJSON(o);
  if (!st) { toast('読み込めるデータが見つかりませんでした'); return; }
  const nr = normRoot(Object.assign({}, R, { data: Object.assign({}, R.data, { [R.active]: st }) }));
  closeD('dMenu');
  applyRoot(nr, '現在のアカウントにデータを復元しました');
}
async function renderSnaps() {
  const el = $('#snapList');
  if (!el) return;
  let keys = [];
  try { keys = (await idbKeys('snap')).map(String).sort().reverse(); } catch (e) {}
  if (!keys.length) { el.innerHTML = '<div class="mut">まだ自動バックアップはありません</div>'; return; }
  el.innerHTML = `<div class="mut" style="margin-bottom:2px">復元ポイント（その日の最初の状態）</div>` + keys.map(k => `<div class="snap"><span>${md(k)}（${DN[dow(k)]}）${k === TD ? '・今日' : ''}</span><button type="button" class="btn sm" data-act="snaprestore" data-id="${esc(k)}">この日に戻す</button></div>`).join('');
}
function lastStudyDay() {
  let m = '';
  for (const i of S.items) for (const h of i.hist) if (h.d > m && h.d < TD) m = h.d;
  for (const x of S.study || []) if (x.min > 0 && x.d > m && x.d < TD) m = x.d; // 時間だけの記録も数える（連続日数と同じ）
  return m;
}
function rBanners(dueAll) {
  const box = $('#dashBnr');
  if (!box) return;
  dueAll = dueAll || S.items.filter(isDue);
  const h = [], n = dueAll.length;
  const last = lastStudyDay(), away = last ? dd(last, TD) : 0;
  const todayDone = dayCount(TD);
  if (S.isSample) {
    h.push(`<div class="bnr"><div class="bt2">いまはサンプルデータです<small>試し終わったら消して、自分の問題を登録してください</small></div><button type="button" class="btn sm p" data-act="clrsample2">消して始める</button><button type="button" class="x" data-act="keepsample" aria-label="このまま使う">${SVG.x}</button></div>`);
  }
  if (S.feat.suggest && !todayDone && away >= 3 && n >= 10) {
    h.push(`<div class="bnr calm"><span class="bnr-ic">${SVG.later}</span><div class="bt2">おかえりなさい。${away}日ぶりです<small>たまった${n}問を、数日に分けて無理なく進めませんか</small></div><button type="button" class="btn sm p" data-act="spopen">分ける</button></div>`);
  } else if (S.feat.suggest && n >= 30 && !focusOn()) {
    h.push(`<div class="bnr calm"><span class="bnr-ic">${SVG.later}</span><div class="bt2">今日は${n}問あります<small>先に解く20問だけにするか、数日に分けられます</small></div><div class="bnr-btns"><button type="button" class="btn sm p" data-act="focuson">20問に絞る</button><button type="button" class="btn sm" data-act="spopen">分ける</button></div></div>`);
  }
  if (!S.isSample && !Cloud.ad && S.items.length >= 5) {
    const lb = R.lastFileBk;
    const days = lb && isISO(lb) ? dd(lb, TD) : null;
    if (days === null || days >= 7) {
      h.push(`<div class="bnr warn"><span class="bnr-ic">${SVG.shield}</span><div class="bt2">${days === null ? 'まだファイルにバックアップしていません' : `最後のバックアップから${days}日たちました`}<small>ボタンひとつで、全データをファイルに保存できます</small></div><button type="button" class="btn sm p" data-act="bknow">保存</button></div>`);
    }
  }
  box.innerHTML = h.join('');
  box.hidden = !h.length;
}

/* ---------- 15. 1日の目標 ---------- */
function dayCount(d, items) {
  let n = 0;
  for (const i of (items || S.items)) for (const h of i.hist) if (h.d === d) n++;
  return n;
}
function goalStreak(items) {
  const g = S.dailyGoal;
  if (!g) return 0;
  let k = 0, cur = TD;
  if (dayCount(cur, items) < g) cur = addD(TD, -1);
  while (dayCount(cur, items) >= g && k < 400) { k++; cur = addD(cur, -1); }
  return k;
}
function heroExtra() {
  const g = S.dailyGoal;
  if (!g || !S.feat.dgoal || true) return '';
  const c = dayCount(TD), pct = Math.min(100, Math.round(c / g * 100));
  return `<div class="dg"><div class="row sb"><span class="mut">今日の目標</span><span class="dgv"><b>${c}</b> / ${g}問${c >= g ? '<span class="tag done" style="margin-left:6px">達成</span>' : ''}</span></div><div class="dgbar"><i style="width:${pct}%"></i></div></div>`;
}

/* ---------- 4・6. 「…」メニューとスワイプ ---------- */
let actId = null;
function openAct(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  actId = id;
  $('#actTitle').textContent = i.label || '（名前なし）';
  const rows = [
    S.feat.timer ? ['sw', swId === id ? 'タイマーを止めて記録' : 'タイマーで時間を計る', SVG.timerL, i.lastSec ? `前回 ${fmtSec(i.lastSec)}` : ''] : null,
    ['actdone', i.done ? '復習に戻す' : '完了にする', i.done ? SVG.undo : SVG.check, ''],
    i.done || !S.feat.rest ? null : ['actlater', '明日へ送る', SVG.later, ''],
    S.feat.photo ? ['actphoto', '写真を追加', SVG.cam, i.imgs && i.imgs.length ? `${i.imgs.length}枚` : ''] : null,
    ['actedit', '編集する', SVG.edit, '名前・メモ・履歴・科目']
  ].filter(Boolean);
  $('#actList').innerHTML = rows.map(([a, t, ic, sub2]) => `<button type="button" class="mitem" data-act="${a}" data-id="${esc(id)}"><span class="mitem-ic">${ic}</span><span class="mitem-txt"><b>${t}</b>${sub2 ? `<span>${esc(sub2)}</span>` : ''}</span></button>`).join('');
  openD('dAct');
}
function postponeItem(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  if (i.done) { toast('完了した問題は送れません'); render(); return; }
  const mk = undoMark(i);
  const t = today(); // TD は、画面を作り直すまで前の日のことがある
  i.next = addD(i.next && i.next > t ? i.next : t, 1);
  undoSeal(mk, i);
  commit();
  toast(`「${i.label}」を ${md(i.next)} へ送りました`, () => {
    const ok = undoBack(mk);
    commit();
    toast(ok ? '元に戻しました' : UNDO_NG);
  });
}
let _noClickUntil = 0;
document.addEventListener('click', e => {
  if (Date.now() < _noClickUntil) { e.stopPropagation(); e.preventDefault(); }
}, true);
function bindSwipe() {
  let st = null;
  const TH = 88;
  scr.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!S.feat.swipe) return;
    const el = e.target.closest('.dr, .pc');
    if (!el || e.target.closest('.hist, input, select, textarea, .drag-h')) return;
    st = { el, id: el.dataset.itemId, x: e.clientX, y: e.clientY, dx: 0, on: false, pid: e.pointerId };
  }, { passive: true });
  scr.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.pid) return;
    if (cardDrag) { st = null; return; }
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st = null; return; }
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        st.on = true;
        st.el.classList.add('swiping');
        try { st.el.setPointerCapture(e.pointerId); } catch (_) {}
      } else return;
    }
    st.dx = dx;
    const a = Math.abs(dx), v = a <= 150 ? a : 150 + (a - 150) * 0.3;
    st.el.style.transform = `translate3d(${Math.sign(dx) * v / (st.el.currentCSSZoom || 1)}px, 0, 0)`;
    const dir = dx > 0 ? 'done' : 'later';
    const it = S.items.find(x => x.id === st.id);
    st.el.dataset.sw = dir;
    st.el.dataset.swl = dir === 'done' ? (it && it.done ? '復習に戻す' : '完了') : '明日へ';
    st.el.classList.toggle('sw-armed', a > TH);
  });
  const end = () => {
    if (!st) return;
    const s = st;
    st = null;
    if (!s.on) return;
    _noClickUntil = Date.now() + 350;
    s.el.classList.remove('swiping');
    s.el.style.transition = 'transform 0.32s cubic-bezier(0.16, 1, 0.3, 1)';
    if (Math.abs(s.dx) > TH) {
      try { vib(10); } catch (e) {}
      s.el.style.transform = `translate3d(${Math.sign(s.dx) * (window.innerWidth + 40)}px, 0, 0)`;
      setTimeout(() => { if (s.dx > 0) toggleDoneItem(s.id); else postponeItem(s.id); }, 200);
    } else {
      s.el.style.transform = '';
      setTimeout(() => {
        s.el.style.transition = '';
        delete s.el.dataset.sw;
        s.el.classList.remove('sw-armed');
      }, 320);
    }
  };
  scr.addEventListener('pointerup', end);
  scr.addEventListener('pointercancel', () => { if (st && st.on) end(); else st = null; });
}

/* ---------- 7・8. はじめの案内（Apple風）とサンプル ---------- */
let onbStep = 0, onbPick = '';
const ONB_FEATS = [
  ['解いたら A・B・C をつける', 'A＝できた、B＝あいまい、C＝できない。つけると、次に解く日が決まります。'],
  ['復習の間はだんだん空く', 'A が続くほど、次に解くまでの日数が長くなります。C をつけると、近いうちにもう一度出ます。'],
  ['勉強時間も記録できる', '「記録する」で時間を計ると、連続日数とレポートに入ります。'],
  ['記録はこの端末に残る', '毎日自動でバックアップします。同期すると、スマホとパソコンで同じ記録を使えます。']
];
const ONB_APP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="m9 10.5 2.2 2.2 4.8-4.8"/></svg>';
function onbChoices() {
  return S.isSample
    ? [['sample', 'サンプル入りで始める', '例の問題が入った状態で始めます。サンプルはあとで消せます。'],
       ['empty', '空で始める', '何も入っていない状態から、自分の問題を登録します。'],
       ['samplelong', '1年使った人のサンプルで試す', '別のアカウントに、1年以上使い続けた人の例を入れます。']]
    : [['keep', 'このまま使う', '今の記録で続けます。'],
       ['sampleacct', 'サンプル用アカウントで試す', '別のアカウントに例を入れます。今の記録はそのまま残ります。'],
       ['samplelong', '1年使った人のサンプルで試す', '別のアカウントに、1年以上使い続けた人の例を入れます。今の記録はそのまま残ります。']];
}
function rOnb() {
  const body = $('#onbBody'), foot = $('#onbBtns');
  if (onbStep === 0) {
    body.innerHTML = `<div class="onb1">
      <h1 style="--d:0">勉強スケジュール管理</h1>
      <p class="onb-lead" style="--d:1">解いた問題を記録して、次に解く日を決めるための帳面です。</p>
      <ol class="onb-feats">${ONB_FEATS.map(([t, p], k) => `<li style="--d:${k + 2}"><b>${t}</b><p>${p}</p></li>`).join('')}</ol>
    </div>`;
    foot.innerHTML = `<button type="button" class="btn p onb-cta" data-act="onbnext" style="--d:6">次へ</button>`;
  } else {
    const ch = onbChoices();
    if (!ch.some(c => c[0] === onbPick)) onbPick = ch[0][0];
    body.innerHTML = `<div class="onb2">
      <h1 style="--d:0">はじめ方</h1>
      <p class="onb-sub" style="--d:1">どれで始めても、あとから設定で変えられます。</p>
      <div class="ios-group" style="--d:2" role="radiogroup">${ch.map(([id, t, p]) => `<button type="button" class="ios-row ${onbPick === id ? 'on' : ''}" data-act="onbpick" data-id="${id}" role="radio" aria-checked="${onbPick === id}"><span class="rt"><b>${t}</b><small>${p}</small></span><span class="radio"></span></button>`).join('')}</div>
      <p class="ios-foot" style="--d:3">サンプルの削除や作り直しは、設定の「バックアップ」でできます。</p>
    </div>`;
    foot.innerHTML = `<button type="button" class="btn p onb-cta" data-act="onbgo" style="--d:4">はじめる</button><button type="button" class="onb-link" data-act="onbback">戻る</button>`;
  }
  body.scrollTop = 0;
}
/* ---------- アップデートのお知らせ（Apple の「新機能」画面の作り） ----------
   版を上げた時は APP_VER を上げ、NEWS の先頭に、その版で変わったことを足す。
   前に見た版より新しいお知らせだけを、起動した時に1回だけ出す。初めて使う人には出さない */
const APP_VER = 60, LS_NEW = 'sf_whatsnew';
const NEWI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/* 1項目 = { ic: 絵, t: 題, d: 一覧の説明, more: くわしい説明, steps: 使い方の手順, go: 「試してみる」の行き先, gl: そのボタンの文字 } */
const NEWS = [
  { v: 60, items: [
    { ic: NEWI('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'), t: '進捗表が軽くなりました',
      d: '問題の数が多い時に、切り替え（すべて・今日 など）や採点で引っかかっていたのを直しました。見た目と使い方は変わりません。',
      go: 'rev', gl: '進捗表を開く' },
  ] },
  { v: 59, items: [
    { ic: NEWI('<path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/>'), t: 'ホイールが、1こまずつ吸い付きます',
      d: '上下になぞって選ぶ所は、なぞっている間も、はなして流れている間も、1こまごとに真ん中へ吸い付きます。前より強くしました。',
      go: 'time', gl: '記録するを開く' },
    { ic: NEWI('<path d="M8 4h8v16H8zM4 9v6M20 9v6"/>'), t: '振動は、ホイールだけにしました',
      d: 'ボタンや切り替えを押した時の振動は、すべてやめました。ホイールが1こま動くごとの振動だけ残し、少し強くしています（iPhone では出ません）。',
      go: 'dash', gl: '今日を見る' },
    { ic: NEWI('<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M10.5 9.5l1.5-1"/>'), t: '下メニューの通知の数を、見やすい印にしました',
      d: '赤い丸に白い数字の印にして、進捗表の絵の右上に重ねました。数は、すべての科目の「今日やる問題」の合計です。',
      go: 'rev', gl: '進捗表を見る' },
  ] },
  { v: 58, items: [
    { ic: NEWI('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 2 2 3 0-3 0-5 1-7z"/>'), t: '連続日数の炎を描き直しました',
      d: '先が細く、右へなびく炎にしました。上が赤く、根もとが黄色くなります。炎の先から、小さな火がちぎれて上がります。週のチェックも、火の色にしました。',
      go: 'dash', gl: '今日を見る' },
    { ic: NEWI('<path d="M4 7h16M7 12h10M10 17h4"/>'), t: '進捗表の切り替えの動きを直しました',
      d: '下へ動かした所で「今日」「完了」などに切り替えても、一覧がまっ白になりません。一覧の頭から見えます。上の帯が貼りつく時の縮み方と、検索の欄の出方も、なめらかにしました。',
      go: 'rev', gl: '進捗表を見る' },
    { ic: NEWI('<rect x="3" y="8" width="18" height="8" rx="4"/><rect x="5" y="10" width="7" height="4" rx="2"/>'), t: '切り替えが大きくなるのは、長押しの時だけ',
      d: '軽く押した時は、つまみが大きくならずに、選んだ所へすべります。押したまま少し待つと、今までどおり浮いて、指についてきます。',
      go: 'rev', gl: '進捗表を見る' },
    { ic: NEWI('<path d="M8 4h8v16H8zM4 9v6M20 9v6"/>'), t: '振動に種類をつけました（Android など）',
      d: '採点・消す・スイッチ・閉じるで、振動の長さと回数が変わります。ホイールを回した時、いちばん上や下に着いた時にも出ます。iPhone は、ページから出せる手ごたえが1種類だけなので、今までどおりです。',
      go: 'dash', gl: '今日を見る' },
  ] },
  { v: 57, items: [
    { ic: NEWI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9.5 2.5h5"/>'), t: 'タイマーの見た目を変えました。0 になっても止まりません',
      d: '「記録する」の時計を、大きな数字と細い線にしました。ふつうのタイマーは、時間が来たら音で知らせて、そのまま 0 から数え上げます。止めた時に、合計の時間を記録します。',
      more: ['時間をすぎている間は、数字の頭に ＋ が付きます。', 'ポモドーロは今までどおり、集中と休けいが自動で切り替わります。'],
      go: 'time', gl: '記録するを開く' },
    { ic: NEWI('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 2 2 3 0-3 0-5 1-7z"/>'), t: '連続日数に、炎がともります',
      d: '今日の画面の連続日数が、3色の炎になりました。ゆらいで、火の粉が上がります。日数が多いほど大きく、日数がのびた時は、ぱっと燃え上がります。',
      more: ['設定の「動き」をオフにしている時は、動かない炎になります。'],
      go: 'dash', gl: '今日を見る' },
    { ic: NEWI('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9v6"/><path d="M21 9v6"/>'), t: 'iPhone の振動を作り直しました',
      d: 'ボタンを押した時に、小さな手ごたえが出るようにしました。iPhone 本体の「設定 → サウンドと触覚 → システムの触覚」がオンの時だけ出ます。',
      more: ['設定 → 音と振動 の「ためす」で確かめられます。', 'iPhone のしくみの都合で、出るのはボタンを押した時だけです（ホイールを回した時などは出ません）。'] },
    { ic: NEWI('<path d="M4 7h16"/><path d="M4 12h10"/><path d="M4 17h7"/><path d="m16 15 2 2 3-4"/>'), t: 'こまかい直し',
      d: 'レポートの「今週の勉強時間」を、ほかと同じ白い面にしました。タイムラインは、日ごとに帯で区切り、1件ごとに日付も出します（あとから登録した記録には「◯/◯ に登録」と出ます）。',
      more: ['文字の大きさは「小」と「標準」の2つにしました。', '最初に出る黒いガイドを3つに整理して、小さくしました。', '下メニューの進捗表の数が、押した時に欠けたり色が変わったりするのを直しました。'] },
  ] },
  { v: 56, items: [
    { ic: NEWI('<path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M21 20H3"/>'), t: 'レポートを作り直しました',
      d: 'いちばん上に、今週の勉強時間が大きく出ます。開くと数字が数え上がり、棒が下からのびます。下のグラフも、スクロールして見えた時に出てきます。',
      more: ['「自己ベスト」を足しました。いちばん勉強した日と、続けて勉強した日数がわかります。記録をぬりかえた時は「更新」と出ます。', '前の週とくらべて増えたか減ったかは、矢印でわかります。', '設定の「動き」をオフにしている時は、動かずにそのまま出ます。'],
      go: 'ana', gl: 'レポートを見る' },
    { ic: NEWI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9.5 2.5h5"/>'), t: '「記録する」が1画面に。スタートしても画面が変わらない',
      d: '上につめて、今日の勉強時間まで1画面に収めました。「始める」を押すと、同じ画面のまま計り始めます。ふつうのタイマーは、輪を押すと長さを選べます。',
      more: ['計っている間、上の切り替えはうすくなり、押せません（前は消えていました）。', '今日の勉強時間は、下の細い帯です。押すと今日の記録、右の印で目標と設定が開きます。', 'ポモドーロの長さを、1分きざみで選べます（集中 5〜120分、休けい 1〜30分、長い休けい 5〜60分、回数 2〜8回）。'],
      go: 'time', gl: '記録するを開く' },
    { ic: NEWI('<rect x="2.5" y="7" width="5.5" height="10" rx="2"/><rect x="9.25" y="7" width="5.5" height="10" rx="2"/><rect x="16" y="7" width="5.5" height="10" rx="2"/>'), t: '採点の印をうすくしました',
      d: '進捗表の「できた・あいまい・できない」の A・B・C の印を、濃い色のぬりつぶしから、うすい色に変えました。問題カードの「これまでの記録」の小さな印も同じです。',
      go: 'rev', gl: '進捗表を見る' },
  ] },
  { v: 55, items: [
    { ic: NEWI('<rect x="3" y="4" width="18" height="6" rx="3"/><path d="M6 14h12"/><path d="M6 18h8"/>'), t: '上の切り替えが、スクロールしても残る',
      d: 'レポートの「記録／タイムライン」、予定の「週／月／年」、記録するの計り方は、下へスクロールしても、いつも上にあります。枠も外して、すっきりさせました。',
      more: ['切り替えを長押ししたまま、指を上や下へ外しても、選んだ所で切り替わるようになりました（前は、元の位置に戻っていました）。', '進捗表の上の切り替えも、同じく枠なしにそろえました。'],
      go: 'ana', gl: 'レポートを見る' },
    { ic: NEWI('<rect x="2.5" y="7" width="5.5" height="10" rx="2"/><rect x="9.25" y="7" width="5.5" height="10" rx="2"/><rect x="16" y="7" width="5.5" height="10" rx="2"/>'), t: '採点ボタンを作り直しました',
      d: '「できた・あいまい・できない」の3つを同じ幅にそろえ、中の文字の位置もそろえました。左に色の A・B・C、右に言葉と次回の日付が並びます。',
      more: ['前は A だけ幅が広く、文字の位置もボタンごとにずれていました。', 'ふちの線をやめて、うすい色の面だけにしました。', '表の中の小さな A・B・C も、同じ幅です。'],
      go: 'rev', gl: '進捗表を見る' },
    { ic: NEWI('<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 8h6"/><path d="M8 12h8"/><path d="M9 16h6"/>'), t: '選ぶ所は、すべて なぞって選ぶ形に',
      d: '選択肢が少ない所や、科目を選ぶ画面も、上下になぞって選ぶホイールになりました。真ん中に合わせて「決定」を押します。',
      more: ['目標と設定の「休けい」「長い休けい」なども、同じ形です。'] },
    { ic: NEWI('<path d="M4 7h16"/><path d="M4 12h10"/><path d="M4 17h7"/><path d="m16 15 2 2 3-4"/>'), t: 'こまかい直し',
      d: '目標を消した時も「元に戻す」が出ます。目標や履歴の行は、切り替えボタンの上からでも左へスワイプできます。',
      more: ['並べ替えの ＝ を軽く押しても、くわしい画面が開かなくなりました（長押しで並べ替え）。', '消した時の知らせの言葉を「削除しました」にそろえました。', '設定の「科目・単元」の一覧のうしろにあった、うすい灰色の帯をなくしました。'] },
  ] },
  { v: 54, items: [
    { ic: NEWI('<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M15.5 7v10"/><path d="M10.5 9.8 8 12l2.5 2.2"/><path d="M8 12h4.5"/>'), t: '左へスワイプの「削除」が、指についてくる',
      d: '行を左へ動かすと、指にぴったりついてきて、赤い「削除」がいっしょに出てきます。軽くはじくだけでも開き、離すと、ばねのように止まります。',
      more: ['動かし始めに、行がカクッと飛ぶことがなくなりました。', '「削除」を押すと、行が左へ流れてから、下の行が上へ寄ります。', '科目名・アカウント名などの入力欄の上からでも、スワイプできるようになりました。', '一覧をスクロールするか、ほかの所を押すと、開いていた行は閉じます。', '問題の「…」メニューに残っていた古い案内（右へスワイプで完了・左へスワイプで明日へ）は消しました。今のスワイプは、左で「削除」が出るだけです。'],
      go: 'rev', gl: '進捗表で試す' },
  ] },
  { v: 53, items: [
    { ic: NEWI('<rect x="4" y="9" width="16" height="12" rx="3"/><path d="M10 12.5h4"/><path d="M12 2.5v4.5"/><path d="m9.5 5 2.5 2.5L14.5 5"/>'), t: '下から出る画面を、下げて閉じる',
      d: '問題を追加・予定を追加・日付を選ぶ など、下から出てくる画面はすべて、上の持ち手や見出しを指で下げると閉じます。閉じるボタンは、右上の × にそろえました。',
      more: ['持ち手（上の短い線）と見出しのほか、中身がいちばん上にある時は、中身を下げても閉じます。途中で指を戻せば、閉じずに元へ戻ります。', '「問題を追加」の右上にあった「完了」は × に、下のボタンは「追加する」になりました。', '「問題の編集」は、下のボタンが「保存する」1つになりました。やめる時は × か、下へスワイプです。'],
      go: 'add', gl: '問題を追加を開く' },
    { ic: NEWI('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9.5h16"/><path d="M9.5 9.5V20"/>'), t: '枠の大きさが変わらない',
      d: '「予定を追加」は、日付を決めて・毎週・月の目標 のどれを選んでも同じ大きさです。日付を選ぶ画面と予定の月の表も、どの月でも同じ大きさになりました。',
      more: ['「今週に戻る」「今月に戻る」は、日付の見出しの中に入れました。押す所が出たり消えたりして、下の中身が動くことがなくなりました。', '「問題を追加」は、開いた時に、いちばん下の「初回の出来」まで見えるようにしました。科目と初回の日付は、横に並べています。'],
      go: 'sch', gl: '予定を見る' },
    { ic: NEWI('<rect x="6" y="3" width="12" height="18" rx="4"/><path d="M9 9h6M8.5 12h7M9 15h6"/>'), t: 'なぞって選ぶホイール',
      d: 'ポモドーロの長さ・表示する回数・月 など、選択肢の多い所は、時間を選ぶ時と同じホイールで選べます。1日の目標も、時間のホイールで決められます。',
      more: ['上下になぞって合わせ、「決定」を押します。押した行にも合わせられます。', '科目のように、色や問題数を見て選ぶものは、今までどおり一覧です。'],
      go: 'time', gl: '記録するを見る' },
    { ic: NEWI('<path d="m5 12.5 4.5 4.5L19 7"/>'), t: 'チェックは、線だけの印に',
      d: '丸で囲んだチェックをやめました。ホームの今週の印・選んでいる項目の印・採点した時の印が、線だけのチェックになっています。',
      go: 'dash', gl: '今日を見る' },
    { ic: NEWI('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'), t: '目にやさしい色と、小さな動き',
      d: '真っ白だった面を、少しだけ生成りに寄せました。ボタンを押した時・選んだ時・追加できた時に、軽い手ごたえの動きが付いています。',
      more: ['動きは、設定の「表示」で「動き」をオンにしている時だけ出ます。', '画面を長押ししても、コピー・調べる などのメニューは出なくなりました（入力欄の中は今までどおりです）。', '進捗表の「残り◯問」は2段にして、右の「カード／表」と重ならないようにしました。'] },
  ] },
  { v: 52, items: [
    { ic: NEWI('<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke-dasharray="2 3.2"/><rect x="7.5" y="8.5" width="9" height="7" rx="2"/>'), t: '二重になっていた枠を外しました',
      d: '「記録する」の計る所と、レポートの数字4つ（問題数・定着度・できた率・1日平均）で、外側の枠をなくしました。左右に広くなっています。',
      more: ['「記録する」は、切り替え・科目・時計・メモ・ボタンを囲んでいた枠をなくしました。「ストップウォッチ」の文字の窮屈さがなくなり、いちばん上の切り替えが、予定・レポートと同じ位置になりました。', '下の「今日の勉強時間」は、別のまとまりなので、枠のままです。', 'レポートの数字4つは、1つずつを白い面にして、直接並べました。'],
      go: 'time', gl: '記録するを見る' },
  ] },
  { v: 51, items: [
    { ic: NEWI('<rect x="3" y="7" width="18" height="10" rx="5"/><rect x="5" y="9" width="7" height="6" rx="3"/>'), t: '切り替えの見た目が、下メニューと同じになりました',
      d: '画面の中の切り替え（手入力／ストップウォッチ／タイマー、週／月／年 など）が、下メニューと同じ白い帯・灰色のつまみ・緑の文字になりました。' },
  ] },
  { v: 50, items: [
    { ic: NEWI('<rect x="3" y="6" width="18" height="12" rx="6"/><rect x="6" y="8.5" width="5" height="7" rx="3.5"/>'), t: '下メニューの帯は、後ろが透けなくなりました',
      d: '下メニューの帯は、後ろが透けない白（夜の表示では濃い灰色）になりました。ガラスのように見えるのは、動くつまみだけです。' },
  ] },
  { v: 49, items: [
    { ic: NEWI('<rect x="3" y="6" width="18" height="12" rx="6"/><path d="M7 14.5h2M11 14.5h2M15 14.5h2"/>'), t: '下メニューの文字が読みやすくなりました',
      d: '下メニューの、文字が書いてある所は、後ろが透けないようにしました。絵の所は、今までどおりガラスのままです。' },
  ] },
  { v: 48, items: [
    { ic: NEWI('<rect x="3" y="8" width="18" height="8" rx="4"/><rect x="5" y="10" width="6" height="4" rx="2"/>'), t: 'ほかの切り替えも、下メニューと同じ動きになりました',
      d: '「カード／表」「週／月／年」などの切り替えも、触れるとつまみが浮いて透明なレンズになり、指についてきます。',
      more: ['切り替えの形は、溝もつまみもカプセルになりました。', '触れたまま左右になぞると、レンズが指についてきます。指を離した所に切り替わります。', 'たてにスクロールを始めた時は、切り替えずに元へ戻ります。', '設定の「動き」をオフにしている時は、つまみは浮かずに、そのまま動きます。'] },
  ] },
  { v: 47, items: [
    { ic: NEWI('<rect x="3" y="14" width="18" height="6" rx="3"/><path d="M8 17h.01M12 17h.01M16 17h.01"/>'), t: '下メニューは、たたまれなくなりました',
      d: '下へスクロールしても、下メニューは帯のまま、いつも同じ形で出ています。' },
  ] },
  { v: 46, items: [
    { ic: NEWI('<circle cx="12" cy="12" r="8"/><path d="M9 12h6M12 9v6"/>'), t: '下メニューのレンズが、もっと本物らしくなりました',
      d: '下メニューに触れると、レンズの内側だけが大きく見えます。下へスクロールすると、帯が小さな丸にたたまれます。',
      more: ['レンズの内側だけが少し大きく、緑で見えます。レンズのふちでは、となりの絵が切れて見えます。', '画面を下へスクロールすると、下メニューが「今いる画面の絵だけの丸」にたたまれて、画面が広く使えます。', '上へ少し戻すか、丸を押すと、元の帯に広がります。'] },
  ] },
  { v: 45, items: [
    { ic: NEWI('<path d="M4 7h16M4 12h16M4 17h16"/>'), t: '予定とタイムラインを、幅いっぱいに使えるようにしました',
      d: '予定（週・月・年）と、レポートのタイムラインで、まわりの枠をなくしました。1件ずつの行が、左右に広くなっています。',
      more: ['予定の「週」「年」は、日と日（月と月）のあいだを細い線で区切っています。', '予定の「月」は、カレンダーのマスが少し大きくなりました。下の「選んだ日の予定」とは、細い線で区切っています。', 'ほかの画面（今日・進捗表・記録する・レポートの記録）は、別々のまとまりを分けているので、枠のままです。'],
      go: 'sch', gl: '予定を見る' },
  ] },
  { v: 44, items: [
    { ic: NEWI('<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M7 11h3"/>'), t: '下メニューが、iPhone のガラスの作りになりました',
      d: '下メニューが、透けるガラスのカプセルになりました。触れると、つまみが浮いて透明なレンズになり、指についてきます。',
      more: ['帯は、うしろが少しぼけて透ける、ガラスのカプセルです。', '帯に触れると、今いる画面のつまみが浮いて、透明なレンズになります。そのまま左右になぞると、レンズが指についてきて、下の絵が少し大きく見えます。', '指を離した所の画面に切り替わります。レンズはその画面へすべって、元のうすい面に戻ります。', '設定の「動き」をオフにしている時は、つまみは浮かずに、そのまま動きます。端末で「透明度を下げる」にしている時は、透けない帯になります。'] },
  ] },
  { v: 41, items: [
    { ic: NEWI('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M8 9h8M8 13h5"/>'), t: '画面をしぼって、使いやすくしました',
      d: '「今日」は、今日の復習と、試験日・目標だけになりました。下メニューは 今日／進捗表／記録する／レポート／予定 の順です。',
      more: ['「今日」に出すのは、今日の復習（連続日数つき）と、試験日・目標だけです。「復習を始める」を押すと進捗表が開きます。', '「時間」は「記録する」、「分析」は「レポート」という名前になりました。「予定」はいちばん右です。', '上の同期ボタンはなくしました。同期は、設定の「バックアップ・同期」にあります。', '「機能を追加」の画面はなくしました。使う機能は最初から入っています（苦手卒業のお祝い・問題ごとのタイマー・写真は外しました）。', 'ボタンは、すべて角の丸い長方形にそろえました。カードのうしろに重ねていた飾りの枠もやめました。'] },
    { ic: NEWI('<path d="M4 7h16M4 12h10M4 17h7"/><path d="m16 15 2.5 2.5L22 13"/>'), t: '進捗表を作り直しました',
      d: '今日やる問題には、できた・あいまい・できない のボタンと次回の日が出ます。それ以外の問題は低い行で並び、一度にたくさん見えます。',
      more: ['いちばん上の科目名を押すと、一覧から科目を選べます。', 'ボタンを押すと、出来に合わせた合図（できた＝印がはねる／あいまい＝ゆれる／できない＝小さくふるえる）が出てから、一覧から外れます。', '今日やる問題ではない行は、押すとくわしい画面が出て、そこで記録や次回の日の変更ができます。', '並べ替えの＝は右端にあります。問題を左へスワイプすると「削除」が出ます。', '記録した時に下に出ていた「元に戻す」は出なくなりました。取り消したい時は、右上の ↶ を押します。'],
      go: 'rev', gl: '進捗表を見る' },
    { ic: NEWI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'), t: '「記録する」と「レポート」',
      d: '手入力は 科目 → 日付と時刻 → 勉強した時間 の順になりました。記録を見る・直すのは、レポートの「タイムライン」です。',
      more: ['時刻は、自分で変えるまで、いまの時刻を出し続けます。もちろん、押して変えられます。', '勉強した時間は、なぞって選ぶホイールだけにしました（15分・30分などの早見ボタンはなくしました）。', 'レポートは「記録」と「タイムライン」に分かれています。「記録」は、勉強時間がいちばん上です。', '「タイムライン」で記録を押すと直せます。左へスワイプすると「削除」が出ます。', '「ミス原因」と「Cが多い問題」はなくしました。'],
      go: 'ana', gl: 'レポートを見る' },
    { ic: NEWI('<rect x="3.5" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>'), t: '予定を作り直しました',
      d: '「週」は1週間ぶんの予定を縦に並べて見られます。「月」はカレンダーの日を押すと、その日の予定が下に出ます。',
      more: ['予定を足す画面は1つになりました。「日付を決めて」「毎週」「月の目標」から選びます。毎週の予定は、曜日をいくつでも選べます。', '週の画面で日付を押すと、その日に予定を足せます。予定を押すと直せます。', '左へスワイプすると「削除」が出ます。', '月のカレンダーは、赤い点が試験、緑の点が予定、「復」が復習の数です。'],
      go: 'sch', gl: '予定を見る' },
    { ic: NEWI('<path d="M6 9l6 6 6-6"/><rect x="3.500" y="3.500" width="17" height="17" rx="4"/>'), t: '選ぶ部品と、消し方をそろえました',
      d: '科目・日付・時刻などは、下から出るこのアプリの画面で選ぶようになりました。消すボタンは、行を左へスワイプすると出ます。',
      more: ['科目は、並べて見せるのをやめ、押して一覧から選ぶ形にしました。科目が増えても選びやすくなります。', '「週／月／年」などの切り替えは、動かずにその場で切り替わります。離れて並ぶボタンは、長押しでなぞっても切り替わりません。', '画面を切り替えると、いつもいちばん上から始まります（流れていたスクロールは止まります）。', '問題を追加する画面は、「1問ずつ」と「連番でまとめて」で大きさが変わらなくなりました。'] },
    { ic: NEWI('<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500H4Z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>'), t: '設定に「音と振動」ができました',
      d: 'アラームの音を選べます（▶ でためしに鳴らせます）。振動は iPhone でも出るようにしました。設定は、よく使う順に並べ直しました。',
      more: ['アラームの音：低い鐘・響くベル・ピンポン・マリンバ・デジタル時計の5つです。', '振動：iPhone では、指を離した時に小さく振動します。機種や iOS の版によっては振動しません。', '「科目・単元」と「使い方ガイド」は、設定の中で開くようになりました（設定から離れません）。使い方ガイドは、閉じると最初の状態に戻ります。', '「動き」のオン・オフを押した時に、一瞬固まるのを直しました。'],
      go: 'snd', gl: '音と振動を開く' },
  ] },
  { v: 40, items: [
    { ic: NEWI('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M12 14h2M16 14h.5M8 17h2"/>'), t: '1年以上使った人のサンプル',
      d: '長く使い続けるとどう見えるかを試せるサンプルを足しました。問題が約130問、勉強時間が約14か月ぶん入っています。',
      more: ['設定の「バックアップ・同期」にある「1年以上使った人のサンプルを作って試す」を押すと、別のアカウントに作ります。今の記録はそのまま残ります。', '数学・英語・情報・社会・化学の5科目です。復習の決まりどおりに1年ぶん進めた記録なので、段階の高い問題や、完了した問題も入っています。', '勉強時間は、定期テストの前は多く、テストの直後や途中の2週間は少ない、という波があります。', '元のアカウントへは、設定の「アカウント切替」で戻れます。'],
      steps: ['右上の ≡ を押して設定を開く', '「バックアップ・同期」を開く', '「サンプル」を開き、「1年以上使った人のサンプルを作って試す」を押す'] },
    { ic: NEWI('<path d="M4 12l5 5L20 6"/>'), t: 'アラームの音が元に戻る不具合を直しました',
      d: '選んだアラームの音が、アプリを開き直すと「低い鐘」に戻っていました。選んだ音を覚えておくようにしました。' },
  ] },
  { v: 39, items: [
    { ic: NEWI('<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M5 9.5h14M5 14.5h14"/><path d="M12 5.5v1.5M12 17v1.5"/>'), t: '時間のホイールを作り直しました',
      d: '59分の次は0分へ、ぐるっと回るようになりました。指を離すと勢いで流れて、行の真ん中で止まります。',
      more: ['ホイールは、ふだんはしまってあります。「勉強した時間」や「タイマーの長さ」の行を押すと、選ぶ画面が下から出ます。合わせたら「決定」を押します。', '数字は輪になっています。59分の次は0分、いちばん大きい時間の次は0時間です。', '速くなぞって指を離すと、その速さで流れてから止まります。ゆっくり動かせば、1行ずつ合わせられます。', '上下の端へ行くほど数字がつぶれて薄くなり、回っているように見えます。', '数字が変わるたびに、小さく振動します。iPhone では、機種や iOS の版によって振動しないことがあります。', '上や下の数字を押すと、その数字へ動きます。'],
      steps: ['下メニューの「時間」を押し、上の切り替えで「手入力」を選ぶ', '「勉強した時間」の行を押す', '時間と分をなぞって合わせ、「決定」を押す'],
      go: 'time', gl: '時間の画面を見る' },
    { ic: NEWI('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15L6 16Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'), t: 'アラームの音を選べます',
      d: 'タイマーが終わった時の音を、5種類から選べるようになりました。低い音を中心に入れています。',
      more: ['「時間」の画面の「目標と設定」に「アラームの音」があります。押すと、ためしに鳴ります。', '低い鐘・響くベル・ピンポン・マリンバ・デジタル時計の5つです。最初は「低い鐘」です。', 'タイマーが終わると、画面を押すまで、最長20秒くり返して鳴ります。', 'アプリを閉じている間や、画面を消している間は鳴りません。'],
      steps: ['下メニューの「時間」を押す', '「今日」のカードの「目標と設定」を押す', '「アラームの音」から好きな音を選ぶ'] },
    { ic: NEWI('<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7.5 10h9M7.5 14h5"/>'), t: '文字と枠を見やすくしました',
      d: '地の色にとけこんで読みにくかった文字を濃くし、入力欄やボタンを細い線で囲みました。',
      more: ['下メニューの選んでいない文字、緑の札の文字、完了した問題のカードなどを濃くしました。', '入力欄と、塗りのうすいボタンに、細い線の枠を付けました。', '切り替えは、どのボタンも同じ幅にそろえました（いちばん文字の多いボタンに合わせています）。'] },
  ] },
  { v: 38, items: [
    { ic: NEWI('<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M5 9.5h14M5 14.5h14"/><path d="M10 12h4"/>'), t: '時間を、なぞって選べるようになりました',
      d: '勉強した時間やタイマーの長さを、指で上下になぞって選べます。1分きざみと5分きざみを切り替えられます。',
      more: ['「時間」と「分」の列を、それぞれ上下になぞります。真ん中の帯に来た数字が、選んだ時間です。', '右上の「1分・5分」で、分のきざみを切り替えられます。5分にすると、0・5・10…と速く選べます。', '下に並ぶ「15分」「30分」「1時間」などを押すと、その長さにすぐ合わせられます。', '記録を直す画面も、同じようになぞって選ぶ形になりました。'],
      steps: ['下メニューの「時間」を押す', '上の切り替えで「手入力」を選ぶ', '時間と分をなぞって合わせ、「記録する」を押す'],
      go: 'time', gl: '時間の画面を見る' },
    { ic: NEWI('<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9.5 8v8M15 8v8"/>'), t: '手入力・ストップウォッチ・タイマーを選べます',
      d: '「時間」の画面のいちばん上で、記録のしかたを3つから選べます。',
      more: ['「手入力」は、終わった勉強の時間をあとから入れます。日付と始めた時刻も残せます。「いま終わった」を押すと、始めた時刻を自動で入れます。', '「ストップウォッチ」は、始めてから止めるまでの時間を計ります（前の「計測」と同じです）。', '「タイマー」は、決めた時間がたったら音で知らせます。ポモドーロは、タイマーの中の切り替えで選べます。'] },
  ] },
  { v: 37, items: [
    { ic: NEWI('<path d="M4 12l5 5L20 6"/>'), t: '切り替えの不具合を直しました',
      d: '切り替えを全部点検して、うまく動かない所を直しました。下メニュー以外は、ゆれも少し小さくしました。',
      more: ['設定の「動き」でオフを押した時、つまみがオンの所に残ることがありました。選んだ方へ動くようにしました。', '画面を作り直すたびに、つまみがぷるっと動くことがありました。位置が変わらない時は動かないようにしました。', '科目の列をなぞった時に、端の「編集」ボタンが押されてしまうことがありました。行き先にしないようにしました。', '下メニュー以外の切り替えは、伸び縮みとゆれを少し小さくしました。'] },
  ] },
  { v: 36, items: [
    { ic: NEWI('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/>'), t: '勉強時間を計る画面ができました',
      d: '下メニューの「進捗表」と「予定」の間に「時間」が入りました。計る・タイマー・ポモドーロ・手で入力ができます。',
      more: ['「計測」は、始めてから止めるまでの時間を計ります。途中で一時停止もできます。', '「タイマー」は、決めた時間がたったら音で知らせて、そのまま記録します。計っている途中で「＋5分」とのばせます。', '「ポモドーロ」は、25分集中して5分休む、をくり返すやり方です。長さは「目標と設定」で変えられます。', 'アプリを閉じても、計っている時間は続きます。計っている間は、下メニューの「時間」に小さな印が付きます。'],
      steps: ['下メニューの「時間」を押す', '科目を選んで「始める」を押す', '終わったら「終わって記録」を押す'],
      go: 'time', gl: '時間の画面を見る' },
    { ic: NEWI('<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/><path d="M3 9h18" stroke-dasharray="2 3"/>'), t: '1日の目標と、週のグラフ',
      d: '1日に勉強したい時間を決めると、今日の進み具合と、週のグラフに目標の線が出ます。',
      more: ['「今日」のカードに、合計・目標までの残り・科目ごとの内訳・続けた日数が出ます。', '週のグラフは科目の色で積み上がります。‹ › で前の週も見られます。', '記録の一覧では、記録を押すと科目・日付・時間・メモを直せます。▶ を押すと、同じ科目と内容でもう一度計れます。', '手で入力する時は、「＋15分」「＋1時間」のボタンで足していけます。始めた時刻も残せます。'],
      go: 'time', gl: '時間の画面を見る' },
  ] },
  { v: 35, items: [
    { ic: NEWI('<path d="M12 3.5c3.5 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2-5.800 5.500-10Z"/>'), t: '切り替えのつまみに透明感',
      d: '「週間／月間／年間」などの切り替えのつまみを、白い板から、下メニューのような透きとおった見た目に変えました。',
      more: ['止まっている時は、すりガラスのような半透明です。', '動いている時と、長押しでなぞっている時は、下メニューと同じ透きとおったしずくになります。', 'つまみは、動いている間、枠から少しはみ出します。', '科目や曜日のように離れて並ぶ丸いボタンは、別の動きです（選んだ印がまっすぐすべるだけ）。'] },
  ] },  { v: 34, items: [
    { ic: NEWI('<path d="M3 12c3-5 6-5 9 0s6 5 9 0"/>'), t: 'ほかの切り替えも、下メニューと同じ動きに',
      d: '「週間／月間／年間」などの切り替えも、下メニューと同じ動きで切り替わるようになりました。',
      more: ['選んだ印が、ふくらみながら動き出し、横に伸び、少し行き過ぎてから落ち着きます。時間も下メニューと同じです。', '印が通る所の文字は、少し大きく見えます。', '長押しでなぞっている間も、下メニューと同じばねで指についてきます。'] },
  ] },  { v: 33, items: [
    { ic: NEWI('<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3"/>'), t: 'どの切り替えも、なぞって変えられるように',
      d: 'ホームと分析の科目、オン・オフのスイッチも、長押しでなぞって切り替えられるようになりました。',
      more: ['ホームの「今日の復習」と分析の科目は、選んだ印がすべって動きます。長押しすると全体が少し大きくなり、印が指についてきます。', '設定などのオン・オフのスイッチも、長押し（または押したまま横へ動かす）で少し大きくなり、丸が指についてきます。離した側に切り替わります。', '広い画面の上のメニューも、同じようになぞれます。'] },
  ] },  { v: 32, items: [
    { ic: NEWI('<path d="M4 7h16M4 12h16M4 17h10"/>'), t: '設定やお知らせも同じ見た目に',
      d: '設定・問題の追加・お知らせなど、残りの画面もすべて、生成りの地に白い面と緑の見た目にそろえました。',
      more: ['ボタンと入力欄は、どの画面でも光沢のない平らな形です。', 'このお知らせの画面も、波や光る丸をやめて、すっきりさせました。', '水の見た目が残るのは、下のメニューと切り替えのつまみだけです。'] },
  ] },  { v: 31, items: [
    { ic: NEWI('<rect x="5" y="4" width="14" height="16" rx="4"/><path d="M9 9h6M9 13h4"/>'), t: 'ホームと進捗表も新しい見た目に',
      d: 'ホームと進捗表も、予定・分析と同じ、生成りの地に白い面と緑の見た目にそろえました。',
      more: ['白い面は細い線と大きな角丸です。ホームの「今日の復習」は、カードを重ねたように見せています。', 'A・B・Cのボタンや右下の＋ボタンは、光沢のない平らな形にしました。', '水の見た目が残るのは、下のメニューと切り替えのつまみだけです。'],
      go: 'dash', gl: 'ホームを見る' },
  ] },  { v: 30, items: [
    { ic: NEWI('<rect x="3" y="8" width="18" height="8" rx="4"/><rect x="5.5" y="10" width="6" height="4" rx="2"/>'), t: '切り替えが少し速く、落ち着いた動きに',
      d: '下のメニューなどの切り替えを少し速くし、ゆれを小さくしました。長押しすると切り替え全体が少し大きくなります。',
      more: ['下のメニューの印は、動く時間を約0.7秒から約0.5秒に短くしました。行き過ぎてゆれる幅も小さくし、ゆれ戻しは1回だけです。', '「週間／月間／年間」などの切り替えのつまみも少し速くしました。', '切り替えを長押しする（または押したまま横へ動かす）と、切り替え全体が少し大きくなり、指を離すと元に戻ります。'] },
  ] },  { v: 29, items: [
    { ic: NEWI('<path d="M5 19 10.5 5h3L19 19"/><path d="M7.5 14h9"/>'), t: '文字が丸い書体に',
      d: 'アプリ全体の文字を、角の丸いやわらかい書体に変えました。',
      more: ['見出しも本文もボタンも、同じ丸い書体（Zen Maru Gothic）で表示します。', '書体はインターネットから読み込みます。つながらない時は、今までの書体で表示します。'] },
    { ic: NEWI('<rect x="4" y="5.5" width="16" height="15" rx="4"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>'), t: '予定と分析が新しい見た目に',
      d: '予定と分析の画面を、生成りの地に白い面と緑の、やわらかい見た目に変えました。',
      more: ['白い面は細い線と大きな角丸にしました。その画面の主役の1枚は、カードを重ねたように見せています。', 'ボタンは光沢のない平らな形です。色は緑です。', 'ホームと進捗表は、今までの見た目のままです。'],
      go: 'sch', gl: '予定を見る' },
  ] },
  { v: 28, items: [
    { ic: NEWI('<path d="M3 13c2-5 4-5 6 0s4 5 6 0 3-4 6-1"/><circle cx="12" cy="6" r="1.4"/>'), t: '下のメニューの印が「ふよん」と動く',
      d: '水滴の印が、少し行き過ぎてから、ゆれながら落ち着くようになりました。反応の速さはそのままです。',
      more: ['印は横に伸びながら進み、行き先を少し通り過ぎてから、ぷるんとゆれて止まります。', '画面の切り替えは、今までどおり指が触れた瞬間です。ゆれている途中で次を押しても、すぐ切り替わります。', '「動き」をオフにしている時は、印はゆれずにすぐ移ります。'] },
  ] },
  { v: 27, items: [
    { ic: NEWI('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6l1-8Z"/>'), t: '下のメニューが速く・確実に',
      d: '連打しても取りこぼさなくなりました。指が触れた瞬間に切り替わり、画面が出るのも速くなりました。',
      more: ['前は、指を離した時に切り替えていました。今は、指が触れた瞬間に切り替えます。', '連打で指が少し動いた時に、次のタップが効かないことがあったのを直しました。', '一度開いた画面は、記録が変わっていなければ作り直さずにそのまま出すので、行き来が速くなりました。', '水滴の印が動く時間も短くしました。動いている途中で押しても、その場所からなめらかに次へ向かいます。', '長押しして左右になぞる動きは、今までどおりです。'],
      steps: ['下のメニューを、好きな順に速く押してみる'] },
  ] },
  { v: 26, items: [
    { ic: NEWI('<rect x="3.5" y="4" width="17" height="6.5" rx="2.5"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="2.5"/>'), t: '進捗表がすっきり',
      d: '問題のカードを小さくまとめ、1画面にたくさんの問題が見えるようにしました。',
      more: ['カードは、題名・段階とこれまでの記録・メモ・A／B／Cボタンだけにしました。', 'これまでの記録は「C B A C」のように文字だけで並びます（直近8回）。日付まで見たい時は「表」に切り替えてください。', '次回の日付は、カードの右上に出ます。今日やる問題は「今日」です。', 'A・B・Cボタンは1行の低いボタンにしました。押した時の動きは今までどおりです。'],
      go: 'rev', gl: '進捗表を見る' },
    { ic: NEWI('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>'), t: '進捗表の上の部分を整理',
      d: '検索は虫めがねのボタンに、「明日へ送る」と「PDF／印刷」は「…」の中にまとめました。',
      more: ['一番上にあった「残り◯問」のカードをなくし、残りの数は科目名の下に小さく出しています。', '虫めがねを押すと、検索の欄が開きます。もう一度押すと閉じます。', '「…」を押すと、「明日へ送る」「PDF／印刷」が出ます。「表」の時は、表示する回数もここで選べます。'],
      steps: ['科目名の右の虫めがねを押して、検索する', '「…」を押して、「PDF／印刷」を選ぶ'],
      go: 'rev', gl: '進捗表を見る' },
  ] },
  { v: 25, items: [
    { ic: NEWI('<rect x="2.5" y="8" width="19" height="8" rx="4"/><rect x="9" y="6" width="7" height="12" rx="3.5"/><path d="M5.5 12h1M18.5 12h-1"/>'), t: '切り替えを長押しでなぞれる',
      d: '「すべて／今日／B・C」「カード／表」「週間／月間／年間」などの切り替えを、長押ししたまま左右になぞって変えられます。',
      more: ['下のメニューと同じ動きを、アプリの中の隣り合った切り替えに入れました。', '使える所：進捗表の絞り込み・カード／表、予定の週間／月間／年間と曜日、科目、設定の文字の大きさ・テーマ・動き、問題を追加する画面の切り替えなど。', '科目のように横に流せる列は、横へ動かすとスクロールになります。少し長押ししてから、なぞってください。', 'ふつうに押して切り替えることも、今までどおりできます。'],
      steps: ['切り替えを押したまま、少し待つ', 'そのまま左右に指をすべらせる（つまみがついてきます）', '選びたい所の上で指を離す'],
      go: 'rev', gl: '進捗表でためす' },
  ] },
  { v: 24, items: [
    { ic: NEWI('<path d="M12 3.2s-6 6.8-6 10.8a6 6 0 0 0 12 0c0-4-6-10.8-6-10.8Z"/><path d="M8.8 14.2a3.2 3.2 0 0 0 2.9 3.1"/>'), t: '水色をほんの少し',
      d: '影やふち、入力欄に、ごくうすい水色をまぜました。面は白のままです。',
      more: ['カードやボタンの影とふちに、うすい水色をまぜました。', '入力欄と数字の札は、水をためたくぼみのように、ごくうすい水色です。', '文字の色と、差し色のオレンジは変えていません。'] },
    { ic: NEWI('<circle cx="12" cy="12" r="8.5"/><path d="m8.5 8.5 7 7M15.5 8.5l-7 7"/>'), t: '押した時の輪をなくしました',
      d: 'ボタンを押した時に広がっていた輪を、やめました。',
      more: ['バージョン22で足した、ボタンを押した所から広がる輪をなくしました。', 'このお知らせの画面の項目を押した時の輪も、なくしています。'] },
  ] },
  { v: 23, items: [
    { ic: NEWI('<path d="M12 3.2s-6 6.8-6 10.8a6 6 0 0 0 12 0c0-4-6-10.8-6-10.8Z"/><path d="M8.8 14.2a3.2 3.2 0 0 0 2.9 3.1"/>'), t: 'お知らせも色のない水に',
      d: 'このお知らせの画面も水色をやめ、光と影だけで水を表す見た目にそろえました。',
      more: ['波・泡・マーク・ボタンから水色を抜きました。反射とふちの光、厚みの影だけで水を表しています。', '「続ける」ボタンは、アプリのほかの主なボタンと同じ黒いしずくです。'] },
    { ic: NEWI('<rect x="3.5" y="4.5" width="17" height="15" rx="4"/><path d="M8 10h8M8 14h5"/>'), t: 'うしろの水たまりをなくしました',
      d: 'カードのうしろに浮かんでいた透明な水たまりを消して、画面を見やすくしました。',
      more: ['バージョン22で足した、カードのうしろの水たまりをなくしました。', 'カードやボタンの水の質感、＋ボタンとホームの輪の動きは、そのままです。'],
      go: 'dash', gl: 'ホームを見る' },
  ] },
  { v: 22, items: [
    { ic: NEWI('<path d="M12.6 3.4c4.1.2 7.6 2.7 8 6.7.5 4.3-1.7 9.4-7.3 10.2-5 .7-9.6-2-10-6.6C2.9 8.6 7 3.1 12.6 3.4Z"/><path d="M7.6 10a4.4 4.4 0 0 1 3.2-2.8"/>'), t: 'アプリ全体が水のように',
      d: 'カードやボタンを、透き通った水のかたまりのような見た目にしました。形は1つずつ少し違います。',
      more: ['水色に塗るのではなく、水の質感で表しました。ふちに光の線、左上に反射、右下に水の厚みの影があります。色は今までどおり、白と灰色です。', 'カード・ボタン・入力欄は、角の丸みが1つずつ違う、決まっていない形です。', '右下の＋ボタンとホームの輪は、ゆっくり形を変えます。'],
      steps: ['ホームで、輪と右下の＋の形がゆっくり変わるのを見る'],
      go: 'dash', gl: 'ホームを見る' },
    { ic: NEWI('<path d="M3 9c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.4-1.8 5-.6"/><path d="M3 15c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.4-1.8 5-.6"/>'), t: '動きを選べる',
      d: '水がゆっくり形を変える動きを、設定でオン・オフできます。止まって見える時は、ここでオンにしてください。',
      more: ['設定の「5. テーマ・表示項目」に「動き」を足しました。', '端末を「動きを減らす」設定にしている場合、最初はオフです。オンにすると動きます。', 'このお知らせの画面の波や泡も、同じ設定で動いたり止まったりします。', 'オフにすると、画面の動きをすべて止めます。'],
      steps: ['右上の設定を開く', '「5. テーマ・表示項目」を押す', '「動き」でオンかオフを選ぶ'],
      go: 'theme', gl: '設定を開く' },
  ] },
  { v: 21, items: [
    { ic: NEWI('<path d="M12 3.2s-6 6.8-6 10.8a6 6 0 0 0 12 0c0-4-6-10.8-6-10.8Z"/><path d="M8.8 14.2a3.2 3.2 0 0 0 2.9 3.1"/>'), t: 'マークが水のように',
      d: 'お知らせのマークを、透き通った水のかたまりにしました。ふよふよと形を変えながら浮かびます。',
      more: ['マークを青い玉から、透き通った水色の水のかたまりに変えました。ふちは少し濃い水色、光の反射は白です。', '水のかたまりのように、ゆっくり形を伸び縮みさせながら、上下にふわふわ浮かびます。マークごとに動きのタイミングがずれています。', '動きを減らす設定にしている端末では、動きは止まります。'] },
  ] },
  { v: 20, items: [
    { ic: NEWI('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5" opacity=".7"/><circle cx="12" cy="12" r="10" opacity=".4"/>'), t: 'もっとみずみずしく',
      d: 'お知らせの画面に、ゆらめく光・昇る泡・押した所に広がる波紋を足して、もっと水らしくしました。',
      more: ['水面の波を3層にし、波の山に光の筋を入れました。水の中には、ゆらめく光とゆっくり昇る泡があります。', '項目やボタンを押すと、押した所から水の波紋が広がります。', 'くわしい画面の大きな水滴は、ふわふわ浮かびながら、まわりに波紋の輪を広げます。', '動きを減らす設定にしている端末では、動きは止まります。'],
      steps: ['このお知らせの項目を押してみる（波紋が広がります）', 'くわしい画面で、水滴の動きを見る'] },
  ] },
  { v: 19, items: [
    { ic: NEWI('<path d="M12 2.8s-6.5 7.3-6.5 11.6a6.5 6.5 0 0 0 13 0C18.5 10.1 12 2.8 12 2.8Z"/><path d="M9.2 14.6a2.9 2.9 0 0 0 2.6 2.8"/>'), t: '水をイメージしたお知らせ',
      d: 'このお知らせの画面を、水面のゆらぎと水滴のような絵で、水をイメージした見た目にしました。',
      more: ['上に水面のゆらぎ、項目の絵は水滴のようなガラスの丸にしました。', '下のメニューの水滴の印と、見た目をそろえています。'] },
    { ic: NEWI('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M7.5 9h6M7.5 13h4"/><path d="m15.5 10.5 2 1.5-2 1.5"/>'), t: '項目を押すとくわしく',
      d: 'お知らせの項目を押すと、くわしい説明と使い方が見られます。',
      more: ['くわしい画面では、何が変わったかと、その使い方を手順で説明します。', '試せる機能には「試してみる」ボタンがあり、押すとその画面へ移ります。'],
      steps: ['お知らせの項目を押す', 'くわしい説明を読む', '左上の「‹ 新機能」で一覧に戻る'] },
  ] },
  { v: 18, items: [
    { ic: NEWI('<rect x="2.5" y="14.5" width="19" height="6.5" rx="3.25"/><ellipse cx="15.5" cy="17.75" rx="4.6" ry="4.3"/><path d="M8 4.5h8M12 2.5v6"/>'), t: '新しい下のメニュー',
      d: '画面の下に浮いた帯になりました。押すと水滴のような印が動きます。押したまま左右になぞっても切り替えられます。',
      more: ['画面の下に浮いた帯になり、内容が帯の下にも流れて見えます。', '今いる画面には灰色の印が付きます。押すと、その印が水滴のようにふくらんで移ります。', '画面の端のホームに戻るスワイプと取り合わないよう、少し上に置いています。'],
      steps: ['下のメニューを押したまま、少し待つ', 'そのまま左右に指をすべらせる（水滴がついてきます）', '見たい画面の上で指を離す'] },
    { ic: NEWI('<path d="M12 3c.5 3.5-1.6 5.3-3.3 7.1C7.2 11.7 6 13.4 6 15.7 6 19 8.7 21.5 12 21.5s6-2.5 6-5.8c0-2.4-1.1-4.2-2.4-5.6-.3 1.5-1.1 2.6-2.2 3.1.4-4-.4-7.6-1.4-10.2Z"/>'), t: 'ホームで続けた日がわかる',
      d: '今日あと何問か、今週どの日に勉強したか、何日続いているかが、ホームの一番上でひと目でわかります。',
      more: ['一番上のカードに、今日の一言・残りの問題数・解いた数の輪が出ます。輪の中は「解いた数／今日の数」です。', 'その下の丸は月曜〜日曜の7日分です。✓は1問でも解いた日、オレンジの輪は今日です。', '左の炎の数字は、続けて勉強した日数です。'],
      go: 'dash', gl: 'ホームを見る' },
    { ic: NEWI('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 9h18M9 21V9"/>'), t: '見やすい画面に',
      d: '白を標準にし、うすい灰色の地に白いカードを並べた、ふつうのスマホアプリの見た目にしました。',
      more: ['何も選んでいなければ、白い画面で表示します。端末がダーク設定でも白です。', '黒い画面にしたい時は、設定の「5. テーマ・表示項目」で「ダーク」を選んでください。'],
      go: 'theme', gl: 'テーマを選ぶ' },
    { ic: NEWI('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'), t: '問題を追加しやすく',
      d: '右下の＋からどの画面でも追加できます。開いた時にキーボードが急に出て、画面が持ち上がることもなくなりました。',
      more: ['右下の丸い＋から、どの画面でも問題を追加できます。', 'スマホでは、開いた時にキーボードが自動で出ません。入力欄を押した時に出ます。', '問題名の欄は1行まるごと使えるので、長い名前も入れやすくなりました。'],
      steps: ['右下の＋を押す', '問題名・科目・初回の評価を入れる', '「追加する」を押す'],
      go: 'add', gl: '問題を追加する' },
    { ic: NEWI('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>'), t: '表の表示を修正',
      d: 'スマホで進捗表を「表」にすると崩れて読めなかったのを直しました。',
      more: ['進捗表の「表」では、問題ごとの記録（いつ・A／B／C）を横に並べて見られます。', '前はスマホで、記録のマスが縦に積み重なって読めませんでした。'],
      go: 'table', gl: '表を見る' },
    { ic: NEWI('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/>'), t: '更新のお知らせ',
      d: 'これからはアップデートのたびに、何が変わったかをこの画面でお知らせします。',
      more: ['アップデートしたあと最初に開いた時に、1回だけこの画面が出ます。', 'あとから見直す時は、設定メニューの一番下「新機能」から開けます。'] },
  ] },
];
let _newList = [];
function newSeen() { let v = 0; try { v = +localStorage.getItem(LS_NEW) || 0; } catch (e) {} return Math.max(v, +R.nSeen || 0); }
// v61: 「新機能を見た」はクラウドにも置く（この端末の保存が消えても、別の端末でも、もう一度は出ない）
function setNewSeen() {
  try { localStorage.setItem(LS_NEW, String(APP_VER)); } catch (e) {}
  if ((+R.nSeen || 0) < APP_VER) { R.nSeen = APP_VER; saveLocal(); cloudPush('idx'); }
}
// 水面のゆらぎ：横に2周期ぶん長い波を、ゆっくり横へ流す（つなぎ目が見えない）
const NEW_WAVE = `<svg class="new-wave" viewBox="0 0 800 140" preserveAspectRatio="none" aria-hidden="true"><path class="w3" d="M0 0 H1600 V82 Q1500 104 1400 82 T1200 82 T1000 82 T800 82 T600 82 T400 82 T200 82 T0 82 Z"/><path class="w1" d="M0 0 H1600 V96 Q1500 70 1400 96 T1200 96 T1000 96 T800 96 T600 96 T400 96 T200 96 T0 96 Z"/><path class="w2" d="M0 0 H1600 V110 Q1500 128 1400 110 T1200 110 T1000 110 T800 110 T600 110 T400 110 T200 110 T0 110 Z"/><path class="wl" d="M0 96 Q100 70 200 96 T400 96 T600 96 T800 96 T1000 96 T1200 96 T1400 96 T1600 96"/></svg>`
  + '<span class="new-caus" aria-hidden="true"></span>'
  + [[8, 9, 9, 0], [22, 6, 12, 3], [38, 11, 10, 6], [61, 7, 13, 1.5], [77, 10, 8, 4.5], [90, 6, 11, 7.5]].map(([x, s, t, d]) => `<span class="new-bub" aria-hidden="true" style="--x:${x}%;--s:${s}px;--t:${t}s;--dl:${d}s"></span>`).join('');
function openWhatsNew(force) {
  const seen = newSeen();
  // 自動で出す時は、まだ見ていない版だけ。メニューから開いた時は、これまでの全部
  const list = force ? NEWS : NEWS.filter(n => n.v > seen);
  setNewSeen();
  if (!list.length) return;
  _newList = list;
  let k = 0;
  $('#newBody').innerHTML = `<div class="new-top">${NEW_WAVE}<h1 id="newTtl">新機能</h1><p class="new-ver">項目を押すと、くわしく見られます</p></div>` +
    list.map((n, vi) => `<div class="new-vh">バージョン ${n.v}</div><ul class="new-list">${n.items.map((it, ii) => `<li style="--d:${k++}"><button type="button" class="new-item" data-act="newdet" data-id="${vi}-${ii}"><span class="new-ic" aria-hidden="true">${it.ic}</span><span class="new-tx"><b>${it.t}</b><span>${it.d}</span></span><svg class="new-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></li>`).join('')}</ul>`).join('');
  $('#dNew').classList.remove('det');
  openD('dNew');
  const b = $('#newBody');
  if (b) { b.scrollTop = 0; try { b.focus({ preventScroll: true }); } catch (e) {} } // 開いた時に最初の項目へ黒い枠が付かないように
}
// くわしい画面（横から入ってくる）
function openNewDet(key) {
  const [vi, ii] = String(key).split('-').map(Number);
  const it = _newList[vi] && _newList[vi].items[ii];
  if (!it) return;
  const go = it.go ? `<button type="button" class="btn p new-cta new-go" data-act="newgo" data-id="${it.go}">${it.gl || '試してみる'}</button>` : '';
  $('#newDetBody').innerHTML = `<div class="new-det-hero"><span class="new-drop" aria-hidden="true"><i class="rg"></i><i class="rg"></i><i class="rg"></i><span class="new-ic big">${it.ic}</span></span><span class="new-det-v">バージョン ${_newList[vi].v}</span><h2>${it.t}</h2></div>
    ${(it.more || [it.d]).map(p => `<p class="new-det-p">${p}</p>`).join('')}
    ${it.steps ? `<div class="new-det-sh">使い方</div><ol class="new-steps">${it.steps.map(s => `<li>${s}</li>`).join('')}</ol>` : ''}`;
  $('#newDetFoot').innerHTML = go;
  $('#newDetFoot').hidden = !go;
  $('#dNew').classList.add('det');
  $('#newDetBody').scrollTop = 0;
  try { $('#newBack').focus({ preventScroll: true }); } catch (e) {}
}
// 押した所から水の波紋を広げる（お知らせの項目・ボタン）
document.addEventListener('pointerdown', e => {
  const el = null; // v24: 押した所に広がる輪はやめた
  if (!el || curMotion() === 'off') return;
  const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
  const w = document.createElement('span');
  w.className = 'new-rip';
  w.style.cssText = `left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px;width:${s}px;height:${s}px`;
  el.appendChild(w);
  setTimeout(() => w.remove(), 750);
}, { passive: true });
/* ---------- 水の動き（v22）----------
   オン・オフは :root の data-motion に入れる。何も選んでいなければ、端末が「動きを減らす」設定の時だけオフ */
function curMotion() { return document.documentElement.getAttribute('data-motion') === 'off' ? 'off' : 'on'; }
A.motion = id => {
  if (curMotion() === id) return;
  document.documentElement.setAttribute('data-motion', id === 'off' ? 'off' : 'on');
  try { localStorage.setItem('sf_motion', id === 'off' ? 'off' : 'on'); } catch (e) {}
  rMenu();
  syncPill($('#moSeg'), true); // v37: つまみを選んだ方へ（前は、オフを押してもつまみがオンの所に残っていた）
  toast(id === 'off' ? '動きを止めました' : '動きをオンにしました');
};
// 進捗表の「…」：中のボタンを押した時と、外を押した時に閉じる（v26）
document.addEventListener('click', e => {
  const m = $('#lhMore');
  if (!m || !m.open) return;
  if (!m.contains(e.target) || e.target.closest('.lh-pop button')) m.open = false;
});
function newGo(id) {
  closeD('dNew');
  setTimeout(() => {
    if (id === 'add') openAdd();
    else if (id === 'theme') openMenu('view');
    else if (id === 'table') { switchTab('rev'); if (curView() !== 'table') A.view('table'); }
    else switchTab(id);
  }, 220);
}
function maybeWhatsNew() {
  if (!R.onbDone) { setNewSeen(); return; } // 初めて使う人には出さない
  if (newSeen() >= APP_VER) return;
  if (document.querySelector('dialog[open]')) { setTimeout(maybeWhatsNew, 1500); return; }
  openWhatsNew(false);
}

/* v61: はじめの案内は、本当に初めて使う時の1回だけ自動で出す。
   前は「この端末に見た印があるか」だけで決めていたので、端末の保存が消えると（Claude上やiPhoneでよく起きる）開くたびに出ていた。
   ・クラウドの読み込みが終わってから決める（クラウドに見た印があれば出さない）
   ・記録が1件でもあるアカウントがあれば、もう使っている人なので出さない
   ・あとから見たい時は「設定 → はじめの案内」 */
let _introDone = false;
function usedBefore() {
  return R.profiles.some(p => { const d = R.data[p.id]; return d && !d.isSample && ((d.upd || 0) > 0 || (d.items || []).length || (d.study || []).length); });
}
function autoIntro() {
  if (_introDone) return;
  _introDone = true;
  if (!R.onbDone && usedBefore()) { R.onbDone = true; saveLocal(); cloudPush('idx'); }
  if (!R.onbDone) setTimeout(() => { if (!R.onbDone) openOnb(); }, 450);
  else setTimeout(maybeWhatsNew, 700);
}
function openOnb() {
  onbStep = 0;
  onbPick = '';
  if ($('#dMenu').open) closeD('dMenu');
  R.onbDone = true;
  setNewSeen();
  saveLocal();
  cloudPush('idx');
  rOnb();
  openD('dOnb');
}
function makeSampleAccount(long) {
  const id = uid('p');
  R.profiles.push({ id, name: long ? 'サンプル（1年）' : 'サンプル' });
  R.data[id] = Object.assign(long ? sampleLong() : sample(), { upd: Date.now() });
  commitIdx();
  switchAcct(id, true);
  ensureSampleImgs();
  toast(long ? '1年以上使った人のサンプルを作りました（設定の「アカウント切替」で元に戻せます）' : 'サンプル用アカウントを作りました（設定の「アカウント切替」で元に戻せます）');
}
function drawSampleImg() {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 900;
  const x = c.getContext('2d'), F = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif';
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 1200, 900);
  x.strokeStyle = '#dde5f1'; x.lineWidth = 2;
  for (let yy = 150; yy < 880; yy += 58) { x.beginPath(); x.moveTo(60, yy); x.lineTo(1140, yy); x.stroke(); }
  x.fillStyle = '#1f2937'; x.font = `bold 48px ${F}`; x.fillText('問題 12　二次関数', 70, 100);
  x.font = `36px ${F}`;
  ['関数 y = x² − 2ax + 3（0 ≦ x ≦ 2）の', '最小値を、a の値で場合分けして求めよ。'].forEach((l, k) => x.fillText(l, 80, 196 + k * 58));
  x.strokeStyle = '#334155'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(140, 760); x.lineTo(560, 760); x.moveTo(200, 800); x.lineTo(200, 380); x.stroke();
  x.strokeStyle = '#2563eb'; x.lineWidth = 4; x.beginPath();
  for (let k = 0; k <= 60; k++) { const px = 220 + k * 5.5, t2 = (k - 30) / 30; const py = 470 + 260 * (1 - t2 * t2) * -1 + 260; k ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  x.strokeStyle = '#e11d48'; x.lineWidth = 5; x.beginPath(); x.ellipse(860, 560, 240, 86, -0.08, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#e11d48'; x.font = `bold 36px ${F}`; x.fillText('軸 x = a の位置で3通り！', 668, 573);
  x.fillStyle = '#2563eb'; x.font = `32px ${F}`; x.fillText('a<0 ／ 0≦a≦2 ／ 2<a で場合分け', 620, 700);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}
async function ensureSampleImgs() {
  const need = new Set();
  for (const p of R.profiles) for (const i of ((R.data[p.id] || {}).items || [])) for (const m of (i.imgs || [])) if (m.startsWith('sample_')) need.add(m);
  for (const k of need) {
    try { if (await idbGet('img', k)) continue; await idbPut('img', k, await drawSampleImg()); } catch (e) {}
  }
}
function clearSampleNow(msg) {
  const prev = S;
  const fresh = Object.assign(blank(), { iv: { ...S.iv }, feat: { ...S.feat }, flts: S.flts.map(x => ({ ...x })), upd: Date.now() });
  R.data[R.active] = fresh;
  S = fresh;
  sid = S.subj[0].id;
  flt = 'all';
  commit();
  if ($('#dMenu').open) rMenu();
  toast(msg || 'サンプルを消しました。「進捗表」から問題を追加できます', () => {
    R.data[R.active] = prev;
    S = prev;
    sid = S.subj[0].id;
    commit();
  });
}

/* ---------- 11・12・15. 分析タブ ---------- */
let anaSid = 'all';
function anaItems() { return anaSid === 'all' ? S.items : S.items.filter(i => i.sid === anaSid); }
function heatHtml(items) {
  const cnt = new Map();
  for (const it of items) for (const h of it.hist) cnt.set(h.d, (cnt.get(h.d) || 0) + 1);
  const W = 26, t = new Date(), dw = (t.getDay() + 6) % 7;
  const start = new Date(t.getFullYear(), t.getMonth(), t.getDate() - dw - (W - 1) * 7);
  let cells = '', months = '', total = 0, days = 0, lastM = -1, run = 0, best = 0;
  for (let w = 0; w < W; w++) {
    const ws = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7);
    const m = ws.getMonth();
    months += `<span>${m !== lastM ? (m + 1) + '月' : ''}</span>`;
    lastM = m;
    for (let k = 0; k < 7; k++) {
      const iso = isoOf(new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + k));
      if (iso > TD) { cells += '<i class="hx"></i>'; continue; }
      const n = cnt.get(iso) || 0;
      total += n;
      if (n) { days++; run++; best = Math.max(best, run); } else run = 0;
      const l = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4;
      cells += `<i class="h${l}${iso === TD ? ' ht' : ''}" title="${md(iso)}（${DN[dow(iso)]}）${n}問"></i>`;
    }
  }
  return `<div class="hm-sum"><div class="stat"><b>${total}</b><span>解いた回数</span></div><div class="stat"><b>${days}</b><span>学習した日</span></div><div class="stat"><b>${best}</b><span>最長連続（日）</span></div></div>
  <div class="hm-wrap" id="hmWrap"><div class="hm-m" style="grid-template-columns:repeat(${W},var(--hc))">${months}</div><div class="hm" style="grid-template-columns:repeat(${W},var(--hc))">${cells}</div></div>
  <div class="hm-leg">少<i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i>多</div>`;
}
function missHtml(items) {
  const m = new Map();
  for (const it of items) {
    if (!it.memo) continue;
    const toks = [...new Set(it.memo.split(/[・、,，\/／\s]+/).map(x => x.trim()).filter(x => x && x.length <= 12))];
    const cc = cCount(it);
    for (const t of toks) { const o = m.get(t) || { n: 0, c: 0 }; o.n++; o.c += cc; m.set(t, o); }
  }
  const arr = [...m.entries()].sort((a, b) => b[1].n - a[1].n || b[1].c - a[1].c).slice(0, 8);
  if (!arr.length) return '<div class="empty">メモに「計算ミス」「知識不足」などを入れると、ここに集計されます</div>';
  const mx = arr[0][1].n;
  return arr.map(([t, o]) => `<div class="bar-row"><span class="bl">${esc(t)}</span><span class="bt"><i style="width:${Math.max(6, o.n / mx * 100)}%"></i></span><span class="bv">${o.n}問<small>C ${o.c}回</small></span></div>`).join('');
}
function rankHtml(items) {
  const arr = items.map(i => ({ i, c: cCount(i) })).filter(x => x.c > 0).sort((a, b) => b.c - a.c || b.c / b.i.hist.length - a.c / a.i.hist.length).slice(0, 10);
  if (!arr.length) return '<div class="empty">C（できない）の記録はまだありません</div>';
  return arr.map(({ i, c }, k) => {
    const last = i.hist[i.hist.length - 1];
    return `<div class="rk" data-act="edit" data-id="${esc(i.id)}"><span class="rn">${k + 1}</span><div class="rt"><b>${esc(i.label) || '（名前なし）'}</b><span>${sdot(i.sid)}${esc(sub(i.sid).name)} ・ ${i.hist.length}回中</span></div><span class="rc">C ${c}回</span>${last ? `<span class="g g${last.g}">${last.g}</span>` : ''}</div>`;
  }).join('');
}
function subjHtml() {
  const list = anaSid === 'all' ? S.subj : S.subj.filter(s => s.id === anaSid);
  return list.map(s => {
    const its = S.items.filter(i => i.sid === s.id);
    const done = its.filter(i => i.done).length;
    const att = its.reduce((a, i) => a + i.hist.length, 0);
    const cs = its.reduce((a, i) => a + cCount(i), 0);
    const avg = its.length ? its.reduce((a, i) => a + (i.done ? 5 : Math.min(5, i.stage)), 0) / its.length : 0;
    return `<div class="sj"><div class="sjh"><span>${sdot(s.id)}${esc(s.name)}</span><span class="mut">${its.length}問</span></div><div class="mbar" style="--c:${s.color}"><i style="width:${avg / 5 * 100}%"></i></div><div class="sjs"><span>定着度 <b>${Math.round(avg / 5 * 100)}%</b></span><span>完了 <b>${done}</b></span><span>解いた回数 <b>${att}</b></span><span>C率 <b>${att ? Math.round(cs / att * 100) : 0}%</b></span></div></div>`;
  }).join('') || '<div class="empty">科目がありません</div>';
}
function rAna() {
  const box = $('#anaChips');
  const anaInd = box.querySelector(':scope > .pill-ind'); // v33: つまみを残す
  box.innerHTML = [`<button class="chip ${anaSid === 'all' ? 'on' : ''}" data-act="anasub" data-id="all"><span class="clbl">すべて</span></button>`]
    .concat(S.subj.map(s => `<button class="chip ${anaSid === s.id ? 'on' : ''}" data-act="anasub" data-id="${esc(s.id)}" style="--chip-ac:${s.color}"><i class="sdot" style="--c:${s.color}"></i><span class="clbl">${esc(s.name)}</span></button>`)).join('');
  if (anaInd) box.appendChild(anaInd);
  syncPill(box);
  if (anaSid !== 'all' && !S.subj.some(s => s.id === anaSid)) anaSid = 'all';
  const items = anaItems();
  const g = S.dailyGoal, c = dayCount(TD, items);
  $('#anaGoal').innerHTML = g
    ? `<div class="ch"><h2 class="h2">1日の目標</h2><button type="button" class="btn sm g" data-act="menu" data-id="goal">変更</button></div>
       <div class="row sb" style="align-items:baseline"><div class="big" style="margin:0"><b>${c}</b><span>/ ${g}問</span></div><span class="mut">連続達成 <b style="color:var(--fg)">${goalStreak(items)}</b>日</span></div>
       <div class="dgbar" style="margin-top:8px"><i style="width:${Math.min(100, Math.round(c / g * 100))}%"></i></div>
       <div class="gweek">${Array.from({ length: 7 }, (_, k) => { const d = addD(TD, k - 6), n = dayCount(d, items); return `<div class="${n >= g ? 'ok' : ''}"><b><i style="height:${Math.min(100, n / g * 100)}%"></i></b><span>${DN[dow(d)]}</span></div>`; }).join('')}</div>`
    : `<div class="row sb"><div><b>1日の目標を決めましょう</b><div class="mut">毎日の問題数を決めると、達成状況がわかります</div></div><button type="button" class="btn p sm" data-act="menu" data-id="goal">設定する</button></div>`;
  $('#anaHeat').innerHTML = heatHtml(items);
  rHeatCtl();
  const hw = $('#hmWrap');
  if (hw) hw.scrollLeft = hw.scrollWidth;
  $('#anaMiss').innerHTML = missHtml(items);
  $('#anaRank').innerHTML = rankHtml(items);
  $('#anaSubj').innerHTML = subjHtml();
  $('#anaWeek').innerHTML = cmpHtml();
  rAnaMore(items);
  rStudyAna();
}

/* ---------- 10. 並び替え（絞り込みと同じメニューに統合） ---------- */
const SORTS = [['reg', '登録順'], ['name', '番号・名前順'], ['next', '次回予定日が近い順'], ['c_desc', 'Cが多い順'], ['stage_asc', '段階が低い順']];
function rSortOpts() {
  const el = $('#sortOpts');
  if (el) el.innerHTML = SORTS.map(([k, l]) => `<button type="button" class="sortopt ${(S.sort || 'reg') === k ? 'on' : ''}" data-act="sortset" data-id="${k}">${l}</button>`).join('');
}

/* ---------- 14. 写真 ---------- */
let _thumbUrls = [], imgCur = null;
/* 削除した写真は、取り消しや「前の状態に戻す」で戻せるように、15日たってから端末から消す（自動バックアップは14日分） */
const LS_TRASH = 'sf_img_trash';
function trashGet() { try { return JSON.parse(localStorage.getItem(LS_TRASH)) || {}; } catch (e) { return {}; } }
function imgTrash(id, on) {
  const t = trashGet();
  if (on) t[id] = today(); else delete t[id];
  try { localStorage.setItem(LS_TRASH, JSON.stringify(t)); } catch (e) {}
}
async function emptyTrash() {
  const t = trashGet(), old = Object.keys(t).filter(id => dd(t[id], today()) >= 15);
  if (!old.length || recLost) return;
  const used = new Set(R.profiles.flatMap(p => ((R.data[p.id] || {}).items || []).flatMap(i => i.imgs || [])));
  for (const id of old) {
    if (!used.has(id)) { try { await idbDel('img', id); } catch (e) { continue; } }
    imgTrash(id, false);
  }
}
setTimeout(emptyTrash, 5000);
async function compressImg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
    const max = 1600, r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * r), h = Math.round(img.naturalHeight * r);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}
async function rEditImgs(i) {
  const box = $('#eImgs');
  if (!box) return;
  _thumbUrls.forEach(u => URL.revokeObjectURL(u));
  _thumbUrls = [];
  const ids = (i && i.imgs) || [];
  if (!ids.length) { box.innerHTML = ''; return; }
  const parts = [];
  for (const id of ids) {
    let b = null;
    try { b = await idbGet('img', id); } catch (e) {}
    if (!b) { parts.push(`<button type="button" class="thumb missing" data-act="imgview" data-id="${esc(id)}">この端末になし</button>`); continue; }
    const u = URL.createObjectURL(b);
    _thumbUrls.push(u);
    parts.push(`<button type="button" class="thumb" data-act="imgview" data-id="${esc(id)}"><img src="${u}" alt="写真"></button>`);
  }
  box.innerHTML = parts.join('');
}
$('#eImgIn').addEventListener('change', async e => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  const i = S.items.find(x => x.id === edId);
  if (!i || !files.length) return;
  let n = 0;
  for (const f of files.slice(0, 10)) {
    try {
      const b = await compressImg(f);
      const id = uid('m');
      await idbPut('img', id, b);
      i.imgs = [...(i.imgs || []), id];
      n++;
    } catch (err) {}
  }
  if (n) { commit(); if (edId === i.id) rEditImgs(i); toast(n < files.length ? `写真を${n}枚追加しました。残りの${files.length - n}枚は追加できませんでした` : `写真を${n}枚追加しました`); }
  else toast('写真を保存できませんでした');
});

/* ---------- 3. クラウド同期（Claude上：Claudeアカウント／HTML版：Firebase） ---------- */
const Cloud = { kind: '', ad: null, status: '', unsub: null, timer: 0, pending: new Set(), who: '', starting: false, busy: false, err: false, sent: {} };
/* 前にクラウドとそろった時の中身を、端末に覚えておく（2台で別々に記録した時に、両方の変更を合わせるため） */
const LS_BASE = 'sf_base';
let _bases = null;
function bases() {
  if (!_bases) { try { _bases = JSON.parse(localStorage.getItem(LS_BASE)) || {}; } catch (e) { _bases = {}; } }
  return _bases;
}
function setBase(id, upd, json) {
  const b = bases();
  if (b[id] && b[id].upd === upd && b[id].json === json) return;
  b[id] = { upd, json };
  try { localStorage.setItem(LS_BASE, JSON.stringify(b)); } catch (e) { try { localStorage.removeItem(LS_BASE); } catch (e2) {} }
}
const jsonState = t => { try { return norm(unpack(JSON.parse(t))); } catch (e) { return null; } };
/* base＝前にそろった時、loc＝この端末、rem＝クラウド。片方だけが変えた所はその変更を、両方が変えた所は新しい方をとる。
   問題の A・B・C の記録は、両方で足した分をどちらも残す */
function mergeState(base, loc, rem) {
  const J = v => JSON.stringify(v), newer = (loc.upd || 0) >= (rem.upd || 0);
  const pick = (b, l, r) => (J(l) === J(b) ? r : J(r) === J(b) || newer ? l : r);
  const HK = h => h.d + h.g, HS = i => (i.hist || []).map(HK).join();
  const mergeItem = (b, l, r) => {
    const o = {}, sched = ['hist', 'stage', 'next', 'done'];
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) if (!sched.includes(k)) o[k] = pick(b[k], l[k], r[k]);
    const lc = HS(l) !== HS(b), rc = HS(r) !== HS(b);
    if (lc !== rc || (lc && HS(l) === HS(r))) { const s = lc ? l : r; sched.forEach(k => { o[k] = s[k]; }); return o; }
    if (!lc) { o.hist = l.hist; ['stage', 'next', 'done'].forEach(k => { o[k] = pick(b[k], l[k], r[k]); }); return o; }
    const cnt = i => i.hist.reduce((m, h) => m.set(HK(h), (m.get(HK(h)) || 0) + 1), new Map()), B = cnt(b), L = cnt(l), Q = cnt(r), left = new Map();
    for (const k of new Set([...L.keys(), ...Q.keys()])) {
      const x = B.get(k) || 0, y = L.get(k) || 0, z = Q.get(k) || 0;
      left.set(k, y === x ? z : z === x ? y : Math.max(y, z));
    }
    const h2 = [];
    for (const h of [...l.hist, ...r.hist]) { const c = left.get(HK(h)); if (c > 0) { left.set(HK(h), c - 1); h2.push({ d: h.d, g: h.g }); } }
    o.hist = sortH(h2);
    const c = compute(o.hist, IV());
    o.stage = c.stage; o.next = c.next; o.done = pick(b.done, l.done, r.done);
    return o;
  };
  const mergeList = (b, l, r, both) => {
    b = b || []; l = l || []; r = r || [];
    const M = a => new Map(a.map(x => [x.id, x])), Bm = M(b), Lm = M(l), Rm = M(r), ids = a => J(a.map(x => x.id));
    const first = ids(l) === ids(b) ? r : l, out = [];
    for (const id of new Set([...first, ...l, ...r].map(x => x.id))) {
      const x = Bm.get(id), y = Lm.get(id), z = Rm.get(id);
      if (y && z) out.push(both ? both(x || {}, y, z) : pick(x, y, z));
      else if (!x || J(y || z) !== J(x)) out.push(y || z); // 片方で足した、または片方で消してもう片方で変えた → 残す
    }
    return out;
  };
  const LISTS = ['subj', 'items', 'sch', 'ev', 'yp', 'goals', 'tasks', 'guide', 'study'], o = {};
  const plain = s => ({ ...s, items: s.items.map(i => ({ ...i, hist: i.hist.map(h => ({ d: h.d, g: h.g })) })) });
  const b1 = plain(base), l1 = plain(loc), r1 = plain(rem);
  for (const k of new Set([...Object.keys(l1), ...Object.keys(r1)])) {
    if (k === 'upd') continue;
    const v = LISTS.includes(k) ? mergeList(b1[k], l1[k], r1[k], k === 'items' ? mergeItem : null) : pick(b1[k], l1[k], r1[k]);
    if (v !== undefined) o[k] = v;
  }
  o.upd = Math.max(Date.now(), (loc.upd || 0) + 1, (rem.upd || 0) + 1);
  return norm(o);
}
/* クラウドの中身が、この端末の知らない間に変わっていて、この端末にも送っていない変更がある時だけ、2つを合わせる */
function mergeIfSplit(id, d) {
  const loc = R.data[id], b = bases()[id], rupd = +(d && d.upd) || 0;
  if (!loc || !b || !rupd || rupd === b.upd || rupd === loc.upd || loc.upd === b.upd) return false;
  if ((Cloud.sent[id] || {})[rupd]) return false; // 自分が送ったものが返ってきただけ
  const bs = jsonState(b.json), rs = jsonState(d.json);
  if (!bs || !rs) return false;
  rs.upd = rupd;
  syncOverdueRollover(loc);
  const m = mergeState(bs, loc, rs);
  if (!m) return false;
  R.data[id] = m;
  if (id === R.active) S = m;
  setBase(id, rupd, d.json);
  Cloud.pending.add(id);
  return true;
}
/* 端末に記録が無い状態で開いた時：クラウドの記録をそのまま使い、つながる前に足した問題と勉強時間だけを移す */
function carryFresh(st, loc) {
  const f = R.fresh || { i: [], s: [] }, oi = new Set(f.i), os = new Set(f.s);
  const nm = id => (loc.subj.find(x => x.id === id) || {}).name;
  const to = id => (st.subj.find(x => x.name === nm(id)) || st.subj[0]).id;
  const it = loc.items.filter(x => !oi.has(x.id) && !st.items.some(y => y.id === x.id || (y.label === x.label && y.sid === to(x.sid))));
  const sd = (loc.study || []).filter(x => !os.has(x.id) && !st.study.some(y => y.id === x.id));
  it.forEach(x => st.items.push({ ...x, sid: to(x.sid) }));
  sd.forEach(x => st.study.push({ ...x, sid: to(x.sid) }));
  return it.length + sd.length > 0;
}
function cloudPush(k) {
  if (!Cloud.ad) return;
  Cloud.pending.add(k || R.active);
  Cloud.pending.add('idx');
  clearTimeout(Cloud.timer);
  Cloud.timer = setTimeout(cloudFlush, 400);
}
function cloudPushAll() {
  if (!Cloud.ad) return;
  for (const p of R.profiles) Cloud.pending.add(p.id);
  cloudPush('idx');
}
async function cloudFlush() {
  if (!Cloud.ad || Cloud.busy || !Cloud.pending.size) return;
  clearTimeout(Cloud.timer);
  Cloud.busy = true;
  let merged = false;
  const keys = [...Cloud.pending];
  Cloud.pending.clear();
  try {
    for (const k of keys) {
      if (k === 'idx') {
        await Cloud.ad.set('idx', { profiles: R.profiles, idxUpd: R.idxUpd || 0, deleted: R.delP || [], onb: !!R.onbDone, nSeen: +R.nSeen || 0, at: Date.now() });
      } else if (R.data[k]) {
        // 送る前に、ほかの端末が先に書いていないかを確かめる
        const cur = await Cloud.ad.get('a_' + k);
        if (cur && mergeIfSplit(k, cur)) { merged = true; Cloud.pending.delete(k); saveLocal(); }
        if (!R.data[k]) continue;
        const st = R.data[k], upd = st.upd || 0, json = JSON.stringify(pack(st));
        if (json.length > 240000 && Cloud.kind === 'claude') { Cloud.status = 'データが大きすぎてクラウドに保存できません（ファイルでバックアップしてください）'; continue; }
        (Cloud.sent[k] = Cloud.sent[k] || {})[upd] = 1;
        await Cloud.ad.set('a_' + k, { upd, json });
        setBase(k, upd, json);
      }
    }
    Cloud.status = `同期済み (${new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })})`;
  } catch (e) {
    keys.forEach(k => Cloud.pending.add(k));
    Cloud.status = '同期できませんでした。電波の良い所で自動で再送します';
    clearTimeout(Cloud.timer);
    Cloud.timer = setTimeout(cloudFlush, 15000);
    Cloud.busy = false;
    rSync();
    return;
  }
  Cloud.busy = false;
  if (merged) render();
  if (Cloud.pending.size) { clearTimeout(Cloud.timer); Cloud.timer = setTimeout(cloudFlush, 300); }
  rSync();
}
// 画面を閉じる・ほかのアプリに移る時は、待たずにすぐ送る
addEventListener('pagehide', () => { cloudFlush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) cloudFlush(); });
function cloudDelAcct(id) {
  if (!Cloud.ad) return;
  Promise.resolve(Cloud.ad.del('a_' + id)).catch(() => {});
}
function mergeRemote(docs, initial) {
  const map = {};
  for (const d of docs) map[d.id] = d.data;
  const idx = map.idx;
  let changed = false;
  const del = new Set([...((idx && idx.deleted) || []), ...(R.delP || [])]);
  if (idx && Array.isArray(idx.deleted)) R.delP = [...del];
  for (const id of del) {
    if (id !== R.active && R.data[id]) { R.profiles = R.profiles.filter(p => p.id !== id); delete R.data[id]; changed = true; }
  }
  // v61: はじめの案内・新機能を見たかどうかは、どの端末でも同じにする（一度でも見たら、見たまま）
  if (idx) {
    if (idx.onb && !R.onbDone) { R.onbDone = true; saveLocal(); }
    if ((+idx.nSeen || 0) > (+R.nSeen || 0)) { R.nSeen = +idx.nSeen; saveLocal(); }
    if (initial && ((!idx.onb && R.onbDone) || (+idx.nSeen || 0) < (+R.nSeen || 0))) Cloud.pending.add('idx');
  }
  if (idx && Array.isArray(idx.profiles)) {
    const remoteNewer = (+idx.idxUpd || 0) > (R.idxUpd || 0);
    for (const p of idx.profiles) {
      if (!p || !p.id || del.has(String(p.id))) continue;
      const lp = R.profiles.find(x => x.id === String(p.id));
      if (!lp) { R.profiles.push({ id: String(p.id), name: String(p.name || 'アカウント') }); R.data[p.id] = R.data[p.id] || blank(); changed = true; }
      else if (remoteNewer && lp.name !== p.name) { lp.name = String(p.name || lp.name); changed = true; }
    }
    if (remoteNewer) R.idxUpd = +idx.idxUpd;
    // 端末に記録が無く、クラウドには別のアカウントしか無い時は、仮のサンプルを捨ててクラウドのものを使う
    if (initial && R.fresh && !map.a_p1 && R.profiles.some(p => p.id !== 'p1') && !idx.profiles.some(p => p && p.id === 'p1')) {
      R.profiles = R.profiles.filter(p => p.id !== 'p1');
      delete R.data.p1;
      R.active = R.profiles[0].id;
      S = R.data[R.active];
      delete R.fresh;
      changed = true;
    }
  }
  for (const p of R.profiles) {
    const d = map['a_' + p.id], local = R.data[p.id];
    if (d && typeof d.json === 'string') {
      const rupd = +d.upd || 0;
      const fresh = initial && p.id === 'p1' && !!R.fresh;
      if (fresh || (initial && local && local.isSample && !bases()[p.id])) {
        const st = jsonState(d.json);
        if (st && (fresh || !st.isSample)) {
          st.upd = rupd;
          syncOverdueRollover(st);
          setBase(p.id, rupd, d.json);
          if (fresh && carryFresh(st, local)) { st.upd = Math.max(Date.now(), rupd + 1); Cloud.pending.add(p.id); }
          R.data[p.id] = st;
          if (p.id === R.active) S = st;
          changed = true;
          continue;
        }
      }
      if (local && rupd === local.upd) { setBase(p.id, rupd, d.json); continue; }
      if (mergeIfSplit(p.id, d)) { changed = true; continue; }
      if (rupd > ((local && local.upd) || 0) || (initial && local && local.isSample && !local.upd)) {
        let st = null;
        try { st = norm(unpack(JSON.parse(d.json))); } catch (e) {}
        if (st) {
          st.upd = rupd;
          syncOverdueRollover(st);
          setBase(p.id, rupd, d.json);
          R.data[p.id] = st;
          if (p.id === R.active) S = st;
          changed = true;
        }
      } else if (initial && local && (local.upd || 0) > rupd) Cloud.pending.add(p.id);
    } else if (initial && local) Cloud.pending.add(p.id);
  }
  if (initial && R.fresh) { delete R.fresh; saveLocal(); }
  if (initial && (!idx || (R.idxUpd || 0) > (+idx.idxUpd || 0) || R.profiles.length !== ((idx && idx.profiles) || []).length)) Cloud.pending.add('idx');
  if (changed) {
    if (!R.data[R.active]) { R.active = R.profiles[0].id; S = R.data[R.active]; }
    if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
    saveLocal();
    render();
    if ($('#dMenu').open) rMenu();
  }
  if (Cloud.pending.size) { clearTimeout(Cloud.timer); Cloud.timer = setTimeout(cloudFlush, 300); }
}
async function cloudAttach(kind, ad) {
  Cloud.kind = kind;
  Cloud.status = '接続中…';
  rSync();
  const docs = await ad.list();
  Cloud.ad = ad;
  mergeRemote(docs, true);
  if (Cloud.unsub) { try { Cloud.unsub(); } catch (e) {} }
  Cloud.unsub = ad.watch(list => mergeRemote(list, false));
  Cloud.status = '同期済み';
  rSync();
  if (tab === 'dash') rBanners();
  return true;
}
async function cloudPull(manual) {
  if (!Cloud.ad) { if (manual) rSync(); return; }
  try {
    mergeRemote(await Cloud.ad.list(), false);
    Cloud.status = `最新の状態です (${new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })})`;
    rSync();
  } catch (e) { if (manual) toast('クラウドから取得できませんでした'); }
}
async function cloudStartClaude() {
  const db = await capOf('db');
  if (!db) return false;
  const u = await capOf('user');
  let id = null;
  try { id = u ? await u.id() : null; } catch (e) { Cloud.err = true; }
  if (!id) return false;
  const col = db.collection('data/users/' + id);
  const docsOf = snap => snap.docs.filter(d => d.exists).map(d => ({ id: d.id, data: d.data() }));
  try {
    Cloud.err = false;
    return await cloudAttach('claude', {
      list: async () => docsOf(await col.get()),
      get: async k => { const s = await col.doc(k).get(); return s.exists ? s.data() : null; },
      set: (k, v) => col.doc(k).set(v),
      del: k => col.doc(k).delete(),
      watch: cb => col.onSnapshot(snap => { if (!snap.metadata.hasPendingWrites) cb(docsOf(snap)); }, e => { Cloud.status = '同期エラー（' + (e && e.code || '') + '）'; rSync(); })
    });
  } catch (e) {
    Cloud.ad = null;
    Cloud.err = true;
    Cloud.status = 'クラウドにつなぎ直しています';
    rSync();
    return false;
  }
}
/* つながらなかった時は、間をあけて自動でつなぎ直す。
   一度だけの初期登録とはじめの案内は、クラウドの記録を読めてから（読めないまま足すと、本物の記録を上書きしてしまうため） */
let _ctN = 0, _ctT = 0, _ctOn = false;
async function cloudConnect() {
  if (_ctOn || Cloud.ad) return;
  _ctOn = true;
  clearTimeout(_ctT);
  let ok = false;
  try { ok = await cloudStartClaude(); } catch (e) { Cloud.err = true; }
  _ctOn = false;
  if (ok) { _ctN = 0; runSeeds(); autoIntro(); return; }
  if (Cloud.err) { _ctT = setTimeout(cloudConnect, [3000, 8000, 20000, 60000][Math.min(3, _ctN++)]); return; }
  if (!isClaudeHost()) { runSeeds(); cloudStartFirebase(false); }
  autoIntro();
}
addEventListener('online', () => { if (Cloud.err) cloudConnect(); });
addEventListener('focus', () => { if (Cloud.err) cloudConnect(); });
const FB_V = '10.12.2';
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
async function fbLoad() {
  if (window.firebase && window.firebase.firestore) return;
  for (const m of ['app', 'auth', 'firestore']) await loadScript(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${m}-compat.js`);
}
function parseFbCfg(t) {
  t = String(t || '').trim();
  if (!t) return null;
  let o = null;
  try { o = JSON.parse(t); } catch (e) {
    o = {};
    const re = /(\w+)\s*:\s*["']([^"']+)["']/g;
    let m;
    while ((m = re.exec(t))) o[m[1]] = m[2];
  }
  return o && o.apiKey && o.projectId ? o : null;
}
function fbCfg() {
  if (window.SF_FIREBASE_CONFIG && window.SF_FIREBASE_CONFIG.apiKey) return window.SF_FIREBASE_CONFIG;
  try { return parseFbCfg(localStorage.getItem('sf_fb_cfg')); } catch (e) { return null; }
}
async function cloudStartFirebase(interactive) {
  if (Cloud.ad && Cloud.kind === 'claude') { if (interactive) toast('Claude上ではClaudeのアカウントで同期しています'); return false; }
  if (Cloud.starting) return false;
  const cfg = fbCfg();
  if (!cfg) { if (interactive) toast('Firebaseの設定（firebaseConfig）を貼り付けてください'); return false; }
  Cloud.starting = true;
  Cloud.status = 'Firebaseに接続中…';
  rSync();
  try {
    try { await fbLoad(); } catch (e) { throw { code: 'Firebaseを読み込めませんでした（この画面では外部への接続が制限されています）' }; }
    const fb = window.firebase;
    if (!fb.apps.length) fb.initializeApp(cfg);
    const auth = fb.auth();
    try { await auth.getRedirectResult(); } catch (e) {}
    let user = await new Promise(res => { const un = auth.onAuthStateChanged(x => { un(); res(x); }); });
    if (!user) {
      if (!interactive) { Cloud.status = 'Firebase：ログインしていません'; rSync(); return false; }
      const prov = new fb.auth.GoogleAuthProvider();
      try { user = (await auth.signInWithPopup(prov)).user; }
      catch (e) {
        if (e && /popup|operation-not-supported|web-storage/.test(e.code || '')) { await auth.signInWithRedirect(prov); return false; }
        throw e;
      }
    }
    Cloud.who = user.email || '';
    const col = fb.firestore().collection('users').doc(user.uid).collection('studyflow');
    const docsOf = snap => snap.docs.map(d => ({ id: d.id, data: d.data() }));
    return await cloudAttach('firebase', {
      list: async () => docsOf(await col.get()),
      get: async k => { const s = await col.doc(k).get(); return s.exists ? s.data() : null; },
      set: (k, v) => col.doc(k).set(v),
      del: k => col.doc(k).delete(),
      watch: cb => col.onSnapshot(snap => { if (!snap.metadata.hasPendingWrites) cb(docsOf(snap)); }, e => { Cloud.status = '同期エラー：' + (e.code || e.message); rSync(); })
    });
  } catch (e) {
    Cloud.ad = null;
    Cloud.status = 'Firebase：' + ((e && (e.code || e.message)) || '接続できませんでした');
    rSync();
    if (interactive) toast(Cloud.status);
    return false;
  } finally { Cloud.starting = false; }
}
function rSync() {
  const b = $('#cloudSyncBadge'), si = $('#syncInfo');
  const on = !!Cloud.ad;
  $('#sv').style.color = saveBad ? 'var(--warn)' : '';
  $('#sv').textContent = saveBad ? '保存できていません' : !on && Cloud.err ? 'クラウドにつなぎ直しています' : on ? (Cloud.status || 'クラウドと同期中') : (lastSave ? `この端末に保存済み (${lastSave})` : 'この端末に保存済み');
  if (b) { b.textContent = on ? (Cloud.kind === 'claude' ? 'Claudeで同期中' : 'Firebaseで同期中') : '未接続'; b.className = on ? 'tag done' : 'tag'; }
  if (si) {
    si.innerHTML = on
      ? (Cloud.kind === 'claude'
        ? 'Claudeのアカウントに自動で保存しています。同じアカウントでこのページを開けば、スマホとPCで同じデータが使えます（写真は各端末に保存）。'
        : `Firebase${Cloud.who ? `（${esc(Cloud.who)}）` : ''}に自動で保存しています。同じGoogleアカウントでログインした端末と同期されます（写真は各端末に保存）。`) + (Cloud.status ? `<br><b style="color:var(--fg)">${esc(Cloud.status)}</b>` : '')
      : esc(Cloud.status || 'いまはこの端末にだけ保存されています。');
  }
  const fbBox = $('#fbBox');
  if (fbBox) fbBox.hidden = Cloud.kind === 'claude' && on;
}

/* ---------- 13. 通知・アプリ化 ---------- */
const NK = 'sf_notif';
function nGet() {
  try { return Object.assign({ on: false, time: '20:00', last: '' }, JSON.parse(localStorage.getItem(NK) || '{}')); }
  catch (e) { return { on: false, time: '20:00', last: '' }; }
}
function nSet(o) { try { localStorage.setItem(NK, JSON.stringify(o)); } catch (e) {} }
const canNotify = () => 'Notification' in window;
/* to: 押した時に開く画面（due＝今日の復習、time＝記録する）。種類ごとに分けて、片方がもう片方を消さないようにする */
async function showNotif(title, body, to = 'due') {
  if (!canNotify() || Notification.permission !== 'granted') throw new Error('no-permission');
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) { await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'sf-' + to, renotify: true, data: { to } }); return; }
  } catch (e) {}
  new Notification(title, { body });
}
function allDue() {
  const t = today();
  let n = 0;
  for (const p of R.profiles) { const st = R.data[p.id]; if (st) n += st.items.filter(i => !i.done && i.hist && i.hist.length && i.next && i.next <= t).length; }
  return n;
}
/* 復習の知らせの文：題に残りの数、中身に科目ごとの数 */
function dueText() {
  const t = today(), c = {};
  let n = 0;
  for (const p of R.profiles) {
    const st = R.data[p.id];
    if (!st) continue;
    for (const i of st.items) {
      if (i.done || !i.hist || !i.hist.length || !i.next || i.next > t) continue;
      const s = st.subj.find(x => x.id === i.sid), k = s ? s.name : '';
      c[k] = (c[k] || 0) + 1;
      n++;
    }
  }
  return n ? [`復習 あと${n}問`, Object.keys(c).filter(Boolean).map(k => `${k} ${c[k]}`).join('・')] : ['今日の復習は終わりました', ''];
}
/* 画面の中に出す2行の知らせ（形は design.js で決める） */
let notice = (title, body) => toast(body ? `${title} ${body}` : title);
/* 知らせを押した時：その画面へ動く */
function notifGo(to) {
  for (const d of $$('dialog[open]')) d.close();
  if (to === 'due') A.godue(); else A.tab(to);
}
/* アイコンの数：通知がオンの時だけ、残りの復習の数を出す */
function appBadge() {
  if (!navigator.setAppBadge) return;
  const n = nGet().on ? allDue() : 0;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) appBadge(); });
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.sfGo) notifGo(e.data.sfGo); });
function notifTick() {
  appBadge();
  const n = nGet();
  if (!n.on || !canNotify() || Notification.permission !== 'granted') return;
  const now = new Date(), t = today();
  if (n.last === t) return;
  const [hh, mm] = String(n.time || '20:00').split(':').map(Number);
  if (now.getHours() * 60 + now.getMinutes() < hh * 60 + mm) return;
  const due = allDue();
  n.last = t;
  nSet(n);
  if (!due) return;
  // アプリを見ている時は画面の中に、見ていない時は端末の通知で出す
  if (document.hidden) showNotif(...dueText()).catch(() => {});
  else setTimeout(() => notice(...dueText(), 'due'), 700);
}
function isClaudeHost() {
  try { return window.top !== window || /(^|\.)claude\.ai$|claudeusercontent|claude\.site/.test(location.hostname); }
  catch (e) { return true; }
}
let deferredPrompt = null;
function rApp() {
  const n = nGet();
  const sw = $('#notifSw');
  if (sw) { sw.classList.toggle('on', !!n.on); sw.setAttribute('aria-checked', String(!!n.on)); }
  const ti = $('#notifTime');
  if (ti && document.activeElement !== ti) ti.value = n.time || '20:00';
  const info = $('#notifInfo');
  if (info) {
    info.textContent = !canNotify()
      ? 'この画面では通知が使えません。HTML版をホーム画面に追加すると使えます（iPhoneはiOS 16.4以降）。'
      : Notification.permission === 'denied'
        ? '通知がブロックされています。ブラウザまたは端末の設定で許可してください。'
        : /iPhone|iPad|iPod/.test(navigator.userAgent)
          ? 'iPhone では、アプリを開いている間だけ届きます。閉じている間に時刻を過ぎた時は、次に開いた時にお知らせします。'
          : 'アプリを開いている間やバックグラウンドにある間に、指定時刻を過ぎるとお知らせします。アプリを完全に閉じている間は届きません。';
  }
  const pi = $('#pwaInfo'), pb = $('#pwaBtn');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (pi) {
    pi.textContent = standalone
      ? 'ホーム画面のアプリとして使っています。'
      : isClaudeHost()
        ? 'Claude上ではアプリ化できません。HTML版をFirebase Hostingなどに公開すると、ホーム画面に追加してアプリのように使えます。'
        : /iPhone|iPad|iPod/.test(navigator.userAgent)
          ? 'Safariの共有ボタン →「ホーム画面に追加」でアプリになります。'
          : (deferredPrompt ? '下のボタンからインストールできます。' : 'ブラウザのメニューから「ホーム画面に追加」または「インストール」を選んでください。');
  }
  if (pb) pb.hidden = !deferredPrompt;
  const ms = $('#msSubApp');
  if (ms) ms.textContent = n.on ? `通知 ${n.time}` : '通知オフ';
}
function setupPwa() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; rApp(); });
  if (window.isSecureContext && /^https?:$/.test(location.protocol) && !isClaudeHost()) {
    const l = document.createElement('link');
    l.rel = 'manifest';
    l.href = 'manifest.webmanifest';
    document.head.appendChild(l);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    const s = document.createElement('script');
    s.src = 'firebase-config.js';
    s.onload = () => { if (!Cloud.ad) cloudStartFirebase(false); };
    document.head.appendChild(s);
  }
}

/* ---------- 設定メニューの追加描画 ---------- */
function rMenuExt() {
  if (window.SF_FIREBASE_CONFIG && window.SF_FIREBASE_CONFIG.apiKey) {
    const ta = $('#fbCfg'), nt = $('#fbCfgNote'), bt = $('#fbConnBtn'), bx = $('#fbBox');
    if (ta) ta.hidden = true;
    if (nt) nt.textContent = 'このアプリはFirebaseの設定済みです。下のボタンからGoogleでログインすると、同じアカウントでログインした全端末でデータが同期されます。';
    if (bt) bt.textContent = 'Googleでログイン';
    if (bx && !bx.dataset.auto) { bx.dataset.auto = '1'; bx.open = true; }
  }
  syncRestSw();
  const ab = $('#autoBkSw');
  if (ab) { ab.classList.toggle('on', R.autoBk !== false); ab.setAttribute('aria-checked', String(R.autoBk !== false)); }
  rKeep();
  const bb = $('#bkBadge');
  if (bb) { bb.textContent = R.lastFileBk ? `最終 ${md(R.lastFileBk)}` : '未保存'; bb.className = R.lastFileBk ? 'tag' : 'tag late'; }
  const dg = $('#dgIn');
  if (dg && document.activeElement !== dg) dg.value = String(S.dailyGoal || 0);
  const fc = $('#fbCfg');
  if (fc && !fc.value) { try { fc.value = localStorage.getItem('sf_fb_cfg') || ''; } catch (e) {} }
  if (menuSect === 'data') renderSnaps();
  rApp();
  rGoalList();
  const ms = $('#msSubFeat');
  if (ms) { const n = featCount(); ms.textContent = n ? `${n}個オン` : 'シンプル'; }
}

/* ---------- 追加の操作 ---------- */
Object.assign(A, {
  more: id => openAct(id),
  sw: id => {
    closeD('dAct');
    toggleSw(id);
    if (swId === id) render();
  },
  actdone: id => { closeD('dAct'); toggleDoneItem(id); },
  actlater: id => { closeD('dAct'); postponeItem(id); },
  actedit: id => { closeD('dAct'); openEdit(id); },
  actphoto: id => {
    closeD('dAct');
    openEdit(id);
    const inp = $('#eImgIn');
    if (inp) inp.click();
  },
  imgview: async id => {
    let b = null;
    try { b = await idbGet('img', id); } catch (e) {}
    imgCur = id;
    const v = $('#imgView');
    if (v._u) URL.revokeObjectURL(v._u);
    v._u = b ? URL.createObjectURL(b) : '';
    v.src = v._u;
    const db2 = $('#imgDelBtn');
    db2.textContent = '削除';
    db2.classList.remove('confirm-arm');
    delete db2.dataset.arm;
    openD('dImg');
  },
  imgdel: (_, b) => {
    if (!armDeleteBtn(b)) return;
    const i = S.items.find(x => x.id === edId), img = imgCur, at = i ? (i.imgs || []).indexOf(img) : -1;
    closeD('dImg');
    if (at < 0) return;
    i.imgs = i.imgs.filter(x => x !== img);
    imgTrash(img, true);
    commit();
    rEditImgs(i);
    toast('写真を削除しました', () => {
      const it = S.items.find(x => x.id === i.id);
      if (!it) { toast('問題がないため、写真を戻せませんでした'); return; }
      if (!(it.imgs || []).includes(img)) it.imgs = [...(it.imgs || []).slice(0, at), img, ...(it.imgs || []).slice(at)];
      imgTrash(img, false);
      commit();
      if (edId === it.id && $('#dEdit').open) rEditImgs(it);
    });
  },
  bknow: () => backupNow(),
  bkload: () => { const f = $('#fiBk'); f.value = ''; f.click(); },
  autobk: () => {
    R.autoBk = R.autoBk === false;
    saveLocal();
    if (R.autoBk) { _snapDay = ''; autoSnap(); }
    rMenu();
    toast(R.autoBk ? '自動バックアップをオンにしました' : '自動バックアップをオフにしました');
  },
  snaprestore: async (k, b) => {
    if (!armConfirm(b, 'もう一度押して戻す')) return;
    let o = null;
    try { o = await idbGet('snap', k); } catch (e) {}
    const nr = o && normRoot(JSON.parse(o.json));
    if (!nr) { toast('この復元ポイントは読み込めませんでした'); return; }
    closeD('dMenu');
    applyRoot(nr, `${md(k)}の状態に戻しました`);
  },
  clrsample: (_, b) => {
    if (!armConfirm(b, 'もう一度押すと消えます')) return;
    closeD('dMenu');
    clearSampleNow();
  },
  clrsample2: () => clearSampleNow(),
  keepsample: () => { S.isSample = false; commit(); toast('サンプルをこのまま使います（設定からいつでも消せます）'); },
  onb: () => openOnb(), // 設定の「はじめの案内」から
  whatsnew: () => { if ($('#dMenu').open) closeD('dMenu'); openWhatsNew(true); },
  newok: () => closeD('dNew'),
  newdet: id => openNewDet(id),
  newback: () => { $('#dNew').classList.remove('det'); },
  newgo: id => newGo(id),
  onbnext: () => { onbStep = 1; rOnb(); },
  onbback: () => { onbStep = 0; rOnb(); },
  onbpick: id => {
    onbPick = id;
    $$('#onbBody .ios-row').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  },
  onbgo: () => {
    R.onbDone = true;
    saveLocal();
    cloudPush('idx');
    closeD('dOnb');
    if (onbPick === 'empty') clearSampleNow('空の状態で始めます。＋ から問題を追加してください');
    else if (onbPick === 'sampleacct') makeSampleAccount();
    else if (onbPick === 'samplelong') makeSampleAccount(true);
    else if (onbPick === 'sample') toast('サンプルで始めます。いろいろ触って試してみてください');
    setTimeout(scheduleTip, 400);
  },
  sampleacct: () => { closeD('dMenu'); makeSampleAccount(); },
  sampleacctlong: () => { closeD('dMenu'); makeSampleAccount(true); },
  guide: () => { closeD('dMenu'); switchTab('gd'); },
  addfirst: () => openAdd(),
  anasub: id => { anaSid = id; rAna(); },
  scolor: id => { closeD('dMenu'); openSubjSheet(id); },
  sortset: id => { S.sort = id; commit(); rSortOpts(); },
  dgsave: () => {
    S.dailyGoal = Math.max(0, Math.min(500, Math.round(+$('#dgIn').value || 0)));
    commit();
    rMenu();
    toast(S.dailyGoal ? `1日の目標を${S.dailyGoal}問にしました` : '1日の目標を非表示にしました');
  },
  fbconn: () => {
    if (!$('#fbCfg').value.trim() && fbCfg()) { cloudStartFirebase(true); return; }
    const cfg = parseFbCfg($('#fbCfg').value);
    if (!cfg) { toast('firebaseConfig を正しく貼り付けてください（apiKey と projectId が必要です）'); return; }
    try { localStorage.setItem('sf_fb_cfg', JSON.stringify(cfg)); } catch (e) {}
    cloudStartFirebase(true);
  },
  fbout: async () => {
    if (Cloud.unsub) { try { Cloud.unsub(); } catch (e) {} }
    Cloud.unsub = null;
    if (Cloud.kind === 'firebase') { try { await window.firebase.auth().signOut(); } catch (e) {} }
    if (Cloud.kind === 'firebase') { Cloud.ad = null; Cloud.kind = ''; }
    Cloud.status = 'ログアウトしました（データはこの端末に残っています）';
    rSync();
    rMenu();
  },
  notif: async () => {
    const n = nGet();
    if (n.on) { n.on = false; nSet(n); rApp(); appBadge(); return; }
    if (!canNotify()) { toast('この画面では通知が使えません'); return; }
    let p = Notification.permission;
    if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) {} }
    if (p !== 'granted') { toast('通知が許可されませんでした'); rApp(); return; }
    n.on = true;
    n.last = '';
    nSet(n);
    rApp();
    appBadge();
  },
  ntest: () => {
    if (!canNotify()) { toast('この画面では通知が使えません'); return; }
    const go = () => showNotif(...dueText()).then(() => toast('テスト通知を送りました')).catch(() => toast('通知を送れませんでした'));
    if (Notification.permission === 'default') Notification.requestPermission().then(p => { if (p === 'granted') go(); else toast('通知が許可されませんでした'); });
    else go();
  },
  pwainstall: async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (e) {}
    deferredPrompt = null;
    rApp();
  }
});
for (const k of ['syncnew', 'syncconn', 'syncpush', 'syncpull']) delete A[k];
Object.assign(C, {
  ntime: el => { const n = nGet(); n.time = el.value || '20:00'; n.last = ''; nSet(n); rApp(); }
});
$('#fiBk').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => restoreBackupText(rd.result);
  rd.readAsText(f, 'UTF-8');
});
const _openEdit0 = openEdit;
/* 直したまま保存せずに閉じた時は、↶ で入力を戻せるようにする */
let edOpen = null; // 開いている編集：{ id, was: 開いた時の入力, hist: 開いた時の記録 }
const edForm = () => ({ label: $('#eLabel').value, memo: $('#eMemo').value, sec: $('#eSec').value, sid: $('#eSubj').value, hist: readHist(), stage: $('#eStage').value, next: $('#eNext').value, done: edDone });
openEdit = function (id) {
  const i = S.items.find(x => x.id === id);
  _openEdit0(id);
  edOpen = i ? { id, was: JSON.stringify(edForm()), hist: JSON.stringify(i.hist) } : null;
  rEditImgs(i);
};
$('#dEdit').addEventListener('close', () => {
  const o = edOpen;
  edOpen = null;
  if (!o || !S.items.some(x => x.id === o.id)) return;
  const f = edForm();
  if (JSON.stringify(f) === o.was) return;
  toast('保存せずに閉じました。右上の ↶ で入力を戻せます', () => {
    const i = S.items.find(x => x.id === o.id);
    if (!i) return;
    if ($('#dUndo').open) closeD('dUndo');
    openEdit(o.id);
    $('#eLabel').value = f.label;
    $('#eMemo').value = f.memo;
    $('#eSec').value = f.sec;
    if (S.subj.some(s => s.id === f.sid)) $('#eSubj').value = f.sid;
    if (JSON.stringify(i.hist) !== o.hist) return; // 閉じた後に採点した時は、記録と日付は今のまま
    $('#eHist').innerHTML = f.hist.map(hrow).join('');
    renum();
    $('#eStage').value = f.stage;
    $('#eNext').value = f.next;
    edDone = f.done;
    rEditDoneUI();
    syncAllPills($('#eHist'));
  });
});

/* ---------- 科目・単元シート（設定とは独立） ---------- */
let subjColorOpen = null;
function openSubjSheet(colorFor) {
  subjColorOpen = colorFor || null;
  rSubjSheet();
  openD('dSubj');
}
function rSubjSheet() {
  const box = $('#subjList2');
  if (!box) return;
  box.innerHTML = S.subj.map(s => {
    const n = S.items.filter(i => i.sid === s.id).length, open = subjColorOpen === s.id;
    return `<div class="srow ${open ? 'open' : ''}" data-sid="${esc(s.id)}">
      <div class="srow-main">
       <span class="drag-h" role="button" tabindex="0" aria-label="ドラッグして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>
       <button type="button" class="cdotbtn" data-act="scolorpick" data-id="${esc(s.id)}" style="--c:${s.color}" aria-label="${esc(s.name)}の色を選ぶ" aria-expanded="${open}"></button>
       <input value="${esc(s.name)}" data-chg="srn" data-id="${esc(s.id)}" class="grow" aria-label="科目名">
       <span class="mut" style="white-space:nowrap">${n}問</span>
       <button type="button" class="btn sm danger" data-act="sdel" data-id="${esc(s.id)}">削除</button>
      </div>
      ${open ? `<div class="swatches" role="radiogroup" aria-label="色">${SUBJ_COLORS.map((c, j) => `<button type="button" class="swatch ${c === s.color ? 'on' : ''}" data-act="scolorset" data-id="${esc(s.id)}" data-c="${c}" style="--c:${c}" role="radio" aria-checked="${c === s.color}" aria-label="${SUBJ_COLOR_NAMES[j]}" title="${SUBJ_COLOR_NAMES[j]}"></button>`).join('')}</div>` : ''}
     </div>`;
  }).join('');
}
$('#sF2').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#sName2').value.trim();
  if (!n) { $('#sName2').focus(); return; }
  const used = new Set(S.subj.map(x => x.color));
  const color = SUBJ_COLORS.find(c => !used.has(c)) || SUBJ_COLORS[S.subj.length % SUBJ_COLORS.length];
  const ns = { id: uid('s'), name: n, color };
  S.subj.push(ns);
  $('#sName2').value = '';
  commit();
  rSubjSheet();
  toast(`科目「${n}」を追加しました`);
});
const _sdel0 = A.sdel;
Object.assign(A, {
  subjsheet: () => { if ($('#dMenu').open) closeD('dMenu'); openSubjSheet(); },
  scolorpick: id => { subjColorOpen = subjColorOpen === id ? null : id; rSubjSheet(); },
  scolorset: (id, b) => {
    const s = S.subj.find(x => x.id === id);
    if (!s) return;
    s.color = b.dataset.c;
    subjColorOpen = null;
    commit();
    rSubjSheet();
  },
  sdel: (id, b) => {
    _sdel0(id, b);
    if (!S.subj.some(s => s.id === id) && $('#dSubj').open) rSubjSheet();
  }
});

/* ---------- 表示切替などでレイアウトが動かないように固定 ---------- */
let _hold = false;
function holdAnchor(getAnchor, fn) {
  const pane = $('#v-rev');
  const a = getAnchor();
  const y0 = a ? a.getBoundingClientRect().top : null;
  if (pane && !pane.hidden) pane.style.minHeight = Math.max(pane.offsetHeight, parseFloat(pane.style.minHeight) || 0) + 'px';
  fn();
  const a2 = getAnchor();
  if (a2 && y0 !== null) {
    const dy = a2.getBoundingClientRect().top - y0;
    if (Math.abs(dy) > 0.5) scr.scrollTop += dy;
  }
  _hold = true;
}
function relaxHold() {
  if (!_hold) return;
  const pane = $('#v-rev');
  if (!pane) { _hold = false; return; }
  const st = scr.scrollTop, mh = pane.style.minHeight;
  pane.style.minHeight = '';
  if (scr.scrollHeight - scr.clientHeight < st - 0.5) {
    pane.style.minHeight = mh;
    scr.scrollTop = st;
  } else _hold = false;
}
function releaseHold() {
  const pane = $('#v-rev');
  if (pane) pane.style.minHeight = '';
  _hold = false;
}

/* ==========================================================================
   15. v7：連続して解く・元に戻す履歴・誤タップ防止・数日に分ける・ふり返り・卒業・並べ替え
   ========================================================================== */
Object.assign(SVG, {
  play: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 9.5h14M5 14.5h14"/></svg>',
  medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 3h7l-2 6h-3z"/><path d="M7 3h2.5M14.5 3H17"/><circle cx="12" cy="15" r="6"/><path d="m12 12 .9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z"/></svg>'
});
function vib(ms) {
  if (S && S.feat && S.feat.haptic === false) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); else iosHap(); } catch (e) {}
}

/* ---------- 1. 元に戻す履歴 ---------- */
const UNDO = [];
let _bigToast = false;
const _toast0 = toast;
toast = function (msg, undo) {
  let fn;
  if (typeof undo === 'function') {
    const ent = { msg, at: Date.now(), pid: R.active };
    fn = () => {
      const k = UNDO.indexOf(ent);
      if (k >= 0) UNDO.splice(k, 1);
      rUndoBtn();
      undo();
    };
    ent.fn = fn;
    UNDO.unshift(ent);
    if (UNDO.length > 10) UNDO.length = 10;
    rUndoBtn();
  }
  _toast0(msg, fn);
  $('#toast').classList.toggle('big', !!(_bigToast && fn));
};
function rUndoBtn() {
  const b = $('#undoBtn');
  if (!b) return;
  const n = UNDO.filter(u => u.pid === R.active).length;
  b.hidden = !n || !S.feat.undo;
  $('#undoN').textContent = n > 1 ? String(n) : '';
  if ($('#dUndo').open) rUndoList();
}
function agoTxt(t) {
  const s2 = Math.round((Date.now() - t) / 1000);
  return s2 < 60 ? 'たった今' : s2 < 3600 ? `${Math.floor(s2 / 60)}分前` : `${Math.floor(s2 / 3600)}時間前`;
}
function rUndoList() {
  const list = UNDO.filter(u => u.pid === R.active);
  $('#undoList').innerHTML = list.length
    ? list.map(u => `<div class="srow"><div class="srow-main"><div class="grow" style="min-width:0"><b style="display:block;font-size:14px;line-height:1.45">${esc(u.msg)}</b><span class="mut" style="font-size:12px">${agoTxt(u.at)}</span></div><button type="button" class="btn sm" data-act="undoone" data-id="${UNDO.indexOf(u)}">戻す</button></div></div>`).join('')
    : '<div class="empty">元に戻せる操作はありません</div>';
}

/* ---------- 2. 誤タップ防止＋大きな取り消し ---------- */
const _lastG = new Map();
const _A_g0 = A.g;
const _grade0 = grade;
grade = function (id, g) {
  _bigToast = true;
  _grade0(id, g);
  _bigToast = false;
  const it = S.items.find(x => x.id === id);
  if (it && g === 'A' && S.feat.grad && isGraduation(it)) celebrate(it);
};
A.g = (id, b, e) => {
  const now = Date.now();
  if (now - (_lastG.get(id) || 0) < 600) return;
  _lastG.set(id, now);
  _A_g0(id, b, e);
};

/* ---------- 10. 苦手からの卒業 ---------- */
function isGraduation(it) {
  const h = it.hist;
  let run = 0;
  for (let k = h.length - 1; k >= 0 && h[k].g === 'A'; k--) run++;
  return run === 3 && h.slice(0, h.length - 3).some(x => x.g === 'C');
}
function celebrate(it) {
  vib([12, 60, 18]);
  const host = document.body;
  const el = document.createElement('div');
  el.className = 'cele';
  const cols = ['#3b6ef5', '#12805c', '#e0a100', '#d9467f', '#9b59e6', '#0e9cad'];
  el.innerHTML = `<div class="cele-burst">${Array.from({ length: 22 }, (_, k) => `<i style="--a:${k * (360 / 22)}deg;--r:${90 + (k % 4) * 26}px;--c:${cols[k % cols.length]};--dl:${(k % 5) * 25}ms"></i>`).join('')}</div>
    <div class="cele-card"><span class="cele-ic">${SVG.medal}</span><b>苦手を1つ克服</b><span>「${esc(it.label)}」<br>Cから3回連続でできました</span></div>`;
  host.appendChild(el);
  el.addEventListener('click', () => el.remove());
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 2300);
}

/* ---------- 3・4. 絞り込み・数日に分ける ---------- */
function prio(i) {
  const last = i.hist[i.hist.length - 1];
  return (last ? { C: 30, B: 20, A: 8 }[last.g] : 15) + (5 - Math.min(5, i.stage)) * 3 + cCount(i) * 2;
}
function focusGet() { try { return JSON.parse(localStorage.getItem('sf_focus') || 'null'); } catch (e) { return null; } }
/* 先に解く分として残っている問題の印。rest は、絞った時に後へ回した数。どの問題を解いても、その分だけ減る。
   絞っていない時と、先に解く分を終えた時は null */
function focusKeep() {
  const f = focusGet();
  if (!f || f.d !== TD || f.pid !== R.active) return null;
  const due = S.items.filter(isDue), n = 'rest' in f ? due.length - f.rest : 20;
  return n > 0 ? new Set(due.sort((a, b) => prio(b) - prio(a)).slice(0, n).map(i => i.id)) : null;
}
function focusOn() { return !!focusKeep(); }
function applyFocus(due) {
  const keep = focusKeep();
  return keep ? due.filter(i => keep.has(i.id)) : due;
}
function focusNote(all, shown) {
  if (!focusOn() || all.length === shown.length) return '';
  return `<div class="fnote"><span>先に解く${shown.length}問を表示中（全${all.length}問）</span><button type="button" class="btn sm g" data-act="focusoff">すべて表示</button></div>`;
}
let spDays = 3;
function spreadPlan(days) {
  const due = S.items.filter(isDue).sort((a, b) => prio(b) - prio(a));
  const per = Math.ceil(due.length / days);
  return { due, per, chunks: Array.from({ length: days }, (_, k) => due.slice(k * per, (k + 1) * per)) };
}
function rSpread() {
  const n = S.items.filter(isDue).length;
  $('#spInfo').textContent = `今日やる問題が${n}問あります。何日に分けますか？`;
  $('#spSeg').innerHTML = [2, 3, 4, 5, 7].map(d => `<button type="button" class="${d === spDays ? 'on' : ''}" data-act="spdays" data-id="${d}">${d}日</button>`).join('');
  const { chunks } = spreadPlan(spDays);
  $('#spPrev').innerHTML = chunks.map((c, k) => `<div class="sp-day"><span>${k === 0 ? '今日' : k === 1 ? '明日' : md(addD(TD, k))}（${DN[dow(addD(TD, k))]}）</span><b>${c.length}問</b><i style="width:${Math.max(4, c.length / Math.max(1, chunks[0].length) * 100)}%"></i></div>`).join('');
  requestAnimationFrame(() => syncAllPills($('#dSpread')));
}

/* ---------- 9. 1日のふり返り ---------- */
function rDayRev(dueAll) {
  const box = $('#dayRev');
  if (!box) return;
  if (!S.feat.dayrev) { box.hidden = true; return; }
  const cnt = { A: 0, B: 0, C: 0 };
  let n = 0, out = 0, secs = 0;
  for (const i of S.items) {
    const hk = i.hist.map(h => h.d);
    const todays = i.hist.filter(h => h.d === TD);
    if (!todays.length) continue;
    todays.forEach(h => { cnt[h.g]++; n++; });
    secs += i.lastSec || 0;
    const firstK = hk.indexOf(TD);
    const before = i.hist[firstK - 1], lastT = todays[todays.length - 1];
    if (before && before.g === 'C' && lastT.g !== 'C') out++;
  }
  box.hidden = false;
  if (!n) { box.innerHTML = '<div class="ch"><h2 class="h2">今日のふり返り</h2></div><div class="mut">今日はまだ記録がありません。1問でも解くと、ここに今日の成果がまとまります。</div>'; return; }
  const g = S.dailyGoal;
  box.innerHTML = `<div class="ch"><h2 class="h2">今日のふり返り</h2><span class="mut">${md(TD)}</span></div>
   <div class="drv">
    <div class="stat"><b>${n}</b><span>解いた回数</span></div>
    <div class="stat"><b>${out}</b><span>Cから脱出</span></div>
    <div class="stat"><b>${secs ? fmtSec(secs) : '—'}</b><span>計測した時間</span></div>
   </div>
   <div class="drv-g">${['A', 'B', 'C'].map(k => `<span class="g g${k}">${k}</span><b>${cnt[k]}</b>`).join('')}</div>
   <div class="mut" style="margin-top:8px">${g ? (n >= g ? `目標の${g}問を達成しました。おつかれさまでした。` : `目標まであと${g - n}問です。`) : (n ? `今日は${n}問解きました。` : '')}</div>`;
}

/* ---------- 並べ替え：すべて「＝」ハンドルの長押し。範囲内に制限し、重みのある追従 ---------- */
let cardDrag = false;
document.addEventListener('touchmove', e => { if (cardDrag) e.preventDefault(); }, { passive: false });
const SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)';
const backOut = t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function bindHandleSort(box, itemSel, onDrop, canStart) {
  box.addEventListener('pointerdown', e => {
    const h = e.target.closest('.drag-h');
    if (!h || !box.contains(h) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const el = h.closest(itemSel);
    if (!el || cardDrag) return;
    e.preventDefault();
    if (canStart && !canStart()) return;
    const x0 = e.clientX, y0 = e.clientY, pid = e.pointerId;
    let started = false;
    h.classList.add('holding');
    const stop = () => {
      clearTimeout(t);
      h.classList.remove('holding');
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    const mv = ev => { if (ev.pointerId === pid && !started && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 12) stop(); };
    const t = setTimeout(() => { started = true; stop(); sortDrag(box, itemSel, el, x0, y0, pid, onDrop); }, 220);
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  });
  box.addEventListener('contextmenu', e => { if (e.target.closest('.drag-h')) e.preventDefault(); });
}
function sortDrag(box, itemSel, el, x0, y0, pid, onDrop) {
  const items = [...box.querySelectorAll(itemSel)];
  const from = items.indexOf(el);
  if (from < 0) return;
  const sc = box.closest('.sh-b') || scr;
  const st0 = sc.scrollTop;
  const slots = items.map(n => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top + st0, w: r.width, h: r.height }; });
  const me = slots[from];
  const Z = el.currentCSSZoom || 1;
  const grabX = x0 - me.x, grabY = y0 + st0 - me.y;
  let px = x0, py = y0, cx = 0, cy = 0, to = from, raf = 0, done = false;
  const t0 = performance.now();
  cardDrag = true;
  vib(16);
  el.classList.add('lifting');
  items.forEach(n => { if (n !== el) n.classList.add('sorting'); });
  /* 上下左右の上限：リストの枠からはみ出さない */
  const clampXY = (tx, ty) => {
    const b = box.getBoundingClientRect(), bt = b.top + sc.scrollTop, over = 8;
    tx = Math.max(b.left - me.x, Math.min(b.left + b.width - me.w - me.x, tx));
    ty = Math.max(bt - me.y - over, Math.min(bt + b.height - me.h - me.y + over, ty));
    return [tx, ty];
  };
  const layout = () => {
    const order = items.map((_, k) => k).filter(k => k !== from);
    order.splice(to, 0, from);
    order.forEach((k, p) => {
      if (k === from) return;
      const sl = slots[p], o = slots[k];
      items[k].style.transform = sl.x !== o.x || sl.y !== o.y ? `translate3d(${(sl.x - o.x) / Z}px, ${(sl.y - o.y) / Z}px, 0)` : '';
    });
  };
  const frame = now => {
    if (done) return;
    const [tx, ty] = clampXY(px - grabX - me.x, py + sc.scrollTop - grabY - me.y);
    const nx = cx + (tx - cx) * 0.3, ny = cy + (ty - cy) * 0.3;
    const vx = nx - cx;
    cx = nx; cy = ny;
    const k = Math.min(1, (now - t0) / 340), sc2 = 1 + 0.04 * backOut(k);
    const tilt = Math.max(-2.5, Math.min(2.5, vx * 0.5));
    el.style.transform = `translate3d(${cx / Z}px, ${cy / Z}px, 0) scale(${sc2}) rotate(${tilt}deg)`;
    /* 指でつかんでいる点が、どの枠の上にあるかで行き先を決める */
    const mx = me.x + cx + grabX, my = me.y + cy + grabY;
    let best = from, bd = Infinity;
    slots.forEach((sl, q) => {
      const dx = Math.max(sl.x - mx, 0, mx - (sl.x + sl.w)), dy = Math.max(sl.y - my, 0, my - (sl.y + sl.h));
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = q; }
    });
    if (best !== to) { to = best; vib(5); layout(); }
    const sr = sc.getBoundingClientRect();
    const v = py < sr.top + 64 ? -(sr.top + 64 - py) * 0.22 : py > sr.bottom - 64 ? (py - (sr.bottom - 64)) * 0.22 : 0;
    if (v) sc.scrollTop += Math.max(-12, Math.min(12, v));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const mv = ev => { if (ev.pointerId === pid) { px = ev.clientX; py = ev.clientY; } };
  const up = ev => {
    if (ev.pointerId !== pid || done) return;
    done = true;
    _noClickUntil = Date.now() + 250;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', mv);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    const sl = slots[to];
    vib(12);
    const a = el.animate([
      { transform: el.style.transform },
      { transform: `translate3d(${(sl.x - me.x) / Z}px, ${(sl.y - me.y) / Z}px, 0) scale(1)` }
    ], { duration: 340, easing: SPRING, fill: 'forwards' });
    el.classList.add('settling');
    a.onfinish = () => {
      cardDrag = false;
      if (to !== from) { onDrop(from, to); return; }
      a.cancel();
      el.style.transform = '';
      el.classList.remove('lifting', 'settling');
      items.forEach(n => { n.style.transform = ''; n.classList.remove('sorting'); });
    };
  };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}
bindHandleSort($('#subjList2'), '.srow', (a, b) => {
  const [m] = S.subj.splice(a, 1);
  S.subj.splice(b, 0, m);
  subjColorOpen = null;
  commit();
  rSubjSheet();
});
bindHandleSort($('#fltEditList'), '.fltr', (a, b) => {
  const fl = getFlts();
  const [m] = fl.splice(a, 1);
  fl.splice(b, 0, m);
  commit();
  rFltEdit();
  if ($('#dMenu').open) rMenu();
});
bindHandleSort($('#cardList'), '.pc', (a, b) => {
  const ids = [...$('#cardList').querySelectorAll('.pc')].map(n => n.dataset.itemId);
  const fromId = ids[a], toId = ids[b];
  const prevOrder = S.items.map(x => x.id);
  const k = S.items.findIndex(x => x.id === fromId);
  const [it] = S.items.splice(k, 1);
  let t = S.items.findIndex(x => x.id === toId);
  if (b > a) t++;
  S.items.splice(t, 0, it);
  commit();
  toast(`「${it.label}」を移動しました`, () => {
    const byId = new Map(S.items.map(x => [x.id, x]));
    S.items = prevOrder.map(id => byId.get(id)).filter(Boolean).concat(S.items.filter(x => !prevOrder.includes(x.id)));
    commit();
  });
}, () => {
  if ((S.sort || 'reg') !== 'reg' || qTxt.trim()) { toast('並び順を「登録順」にして検索を空にすると並べ替えできます'); return false; }
  return true;
});

/* ---------- 機能を追加（最初はシンプル、必要なものだけオン） ---------- */
const FEAT_MIN = { count: false, pace: false, streak: false, rest: false, timer: false, week: false, todo: false, haptic: true, dgoal: false, dayrev: false, suggest: false, photo: false, memo: false, bulk: false, swipe: false, reorder: false, undo: false, grad: false, table: false, sched: false, ana: false };
const FI = (p, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const FEAT_GROUPS = [
  ['ホーム', [
    ['week', '週間比較', '今週と先週の解いた数を比べるグラフ', '#0ea5e9', FI('<path d="M4 20h16"/><rect x="6" y="10" width="3" height="7" rx="1"/><rect x="11" y="6" width="3" height="11" rx="1"/><rect x="16" y="13" width="3" height="4" rx="1"/>')],
    ['todo', 'やることメモ', 'ちょっとしたToDoリスト', '#a855f7', FI('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m8 12 2.5 2.5L16 9"/>')]
  ]],
  ['記録・操作', [
    ['timer', 'タイマー', '解くのにかかった時間を計って記録', '#f59e0b', FI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>')],
    ['photo', '写真', '問題集のページなどの写真を問題に付ける', '#ec4899', FI('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')],
    ['swipe', 'スワイプ操作', '右へスワイプで完了、左へスワイプで明日へ', '#8b5cf6', FI('<path d="M4 8h12"/><path d="m12 4 4 4-4 4"/><path d="M20 16H8"/><path d="m12 12-4 4 4 4"/>')],
    ['reorder', '問題の並べ替え', 'カードの＝を長押しして順番を変える', '#475569', FI('<path d="M5 9.5h14M5 14.5h14"/>', 2.4)],
    ['grad', '苦手卒業のお祝い', 'Cだった問題が3回連続Aになったらお祝い', '#d97706', FI('<circle cx="12" cy="15" r="6"/><path d="M8.5 3h7l-2 6h-3z"/>')],
    ['haptic', '振動', '押したときに軽く振動（Androidのみ）', '#71717a', FI('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9v6M21 9v6"/>')]
  ]]
];
const FEAT_STD_ROWS = [
  ['勉強時間', 'タイマーで計るか手で入れて、1日の勉強時間を記録（ホームと「分析」）', '#0f766e', FI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>')],
  ['分析', 'ミス原因・苦手TOP10・科目別の定着度（下のメニューの「分析」）', '#10b981', FI('<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>')],
  ['表表示とPDF・印刷', '問題を一覧表で見る・A4で出力する（進捗表の上の切替）', '#64748b', FI('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M9 4.5v15"/>')],
  ['たまった時の提案', '問題が多い日・休み明けに「20問に絞る」「数日に分ける」を出す', '#14b8a6', FI('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/>')],
  ['今日のふり返り', '夕方以降に、今日解いた数とA・B・Cの内訳をホームに出す', '#6366f1', FI('<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/>')],
  ['予定表', '週間・月間・年間の予定とテスト日（下のメニューの「予定」）', '#ef4444', FI('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')],
  ['試験日カウントダウン', '次の試験まであと何日か、間に合うペースかをホームに表示', '#f43f5e', FI('<path d="M5 3v18"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>')],
  ['1日の目標', '毎日の目標問題数と、今日どこまで進んだか', '#22c55e', FI('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>')],
  ['連続日数・累計', '何日続けているか、合計で何回解いたか', '#f97316', FI('<path d="M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.5.6-2.6 1.4-3.4C10 9 11 6 12 3Z"/>')],
  ['メモ・ミス原因', '問題ごとの一言メモと「計算ミス」などのタグ', '#eab308', FI('<path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>')],
  ['連番でまとめて追加', '「問1〜問25」のように一度に登録', '#3b82f6', FI('<path d="M4 6h16M4 12h16M4 18h10"/>')],
  ['明日へ送る', '今日できない問題を1日うしろへ', '#06b6d4', FI('<path d="M5 12h13"/><path d="m13 6 6 6-6 6"/>')],
  ['元に戻す', '最近の操作を一覧から取り消せる', '#0284c7', FI('<path d="M4 9h10a5 5 0 0 1 0 10H8"/><path d="M8 5 4 9l4 4"/>')]
];
const FEAT_KEYS = Object.keys(FEAT_MIN);
const FEAT_WHERE = {
  ana: '下のメニューに「分析」が出ます', table: '進捗表の上に「カード／表」の切替と「PDF・印刷」が出ます',
  week: 'ホームの下に出ます', todo: 'ホームの下に出ます', dayrev: 'ホームに「今日のふり返り」が出ます',
  suggest: '問題が多い日や休み明けにホームに出ます', timer: '問題カードに「タイマー」ボタンが出ます',
  photo: '問題の編集画面と「…」メニューから使えます', swipe: '今日の復習・進捗表のカードを左右にスワイプできます',
  reorder: '進捗表のカードに＝が出ます（並び順＝登録順のとき）', grad: 'Cの問題が3回連続Aになるとお祝いが出ます', haptic: 'Android端末で振動します'
};
function featTitle(k) { for (const [, rows] of FEAT_GROUPS) for (const r of rows) if (r[0] === k) return r[1]; return k; }
const FEAT_STD = ['sched', 'count', 'pace', 'dgoal', 'streak', 'memo', 'bulk', 'rest', 'undo', 'ana', 'table', 'suggest', 'dayrev'];
function applyFeatClasses() {
  for (const k of FEAT_STD) S.feat[k] = true;
  const r = document.documentElement;
  for (const k of FEAT_KEYS) r.classList.toggle('no-' + k, !S.feat[k]);
  if (!S.feat.bulk && aMode === 'bulk') { aMode = 'one'; $('#aOne').hidden = false; $('#aBulk').hidden = true; $$('#addMode button').forEach(b => b.classList.toggle('on', b.dataset.id === 'one')); }
}
function featCount() { return FEAT_GROUPS.reduce((a, g) => a + g[1].filter(x => x[0] !== 'haptic' && S.feat[x[0]]).length, 0); }
function rFeat() {
  const n = featCount();
  $('#featBody').innerHTML = `<div class="feat-hero"><b>必要な機能を追加</b><span>よく使う機能ははじめから入っています。そのほかの機能は、使いたいものだけオンにしてください。いつでもオフにでき、データは消えません。</span>
     <div class="row"><button type="button" class="btn sm" data-act="featmin">標準だけに戻す</button><button type="button" class="btn sm" data-act="featall">すべてオン</button><span class="mut" style="margin-left:auto">オン ${n}個</span></div></div>` +
    `<div class="ios-head">標準機能</div><div class="ios-group">${FEAT_STD_ROWS.map(([t, d, c, ic]) => `<div class="ios-row frow on std"><span class="tile" style="background:${c}">${ic}</span><span class="rt"><b>${t}</b><small>${d}</small></span><span class="stdchk" aria-label="標準">${SVG.check}</span></div>`).join('')}</div>` +
    FEAT_GROUPS.filter(g => g[1].length).map(([gt, rows]) => `<div class="ios-head">${gt}</div><div class="ios-group">${rows.map(([k, t, d, c, ic]) => `<div class="ios-row frow ${S.feat[k] ? 'on' : ''}" data-k="${k}"><span class="tile" style="background:${c}">${ic}</span><span class="rt"><b>${t}</b><small>${d}</small></span><button type="button" class="sw ${S.feat[k] ? 'on' : ''}" data-act="featx" data-id="${k}" role="switch" aria-checked="${!!S.feat[k]}" aria-label="${t}"></button></div>`).join('')}</div>`).join('');
  const ms = $('#msSubFeat');
  if (ms) ms.textContent = n ? `${n}個オン` : 'シンプル';
}
Object.assign(A, {
  featsheet: () => { if ($('#dMenu').open) closeD('dMenu'); rFeat(); openD('dFeat'); },
  featx: (k, b) => {
    S.feat[k] = !S.feat[k];
    if (k === 'pace' && S.feat.pace) S.feat.count = true;
    if (k === 'count' && !S.feat.count) S.feat.pace = false;
    vib(8);
    commit();
    const row = b.closest('.frow');
    $$('#featBody .frow:not(.std)').forEach(r => { const on = !!S.feat[r.dataset.k]; r.classList.toggle('on', on); const sw = r.querySelector('.sw'); sw.classList.toggle('on', on); sw.setAttribute('aria-checked', String(on)); });
    if (S.feat[k]) toast(`「${featTitle(k)}」をオンにしました ── ${FEAT_WHERE[k] || ''}`); else toast(`「${featTitle(k)}」をオフにしました`);
    if (row && S.feat[k] && !reduceMotion()) row.querySelector('.tile').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-6deg)' }, { transform: 'scale(1)' }], { duration: 520, easing: SPRING });
    const n = featCount();
    const sp = $('#featBody .feat-hero .mut');
    if (sp) sp.textContent = `オン ${n}個`;
    const ms = $('#msSubFeat');
    if (ms) ms.textContent = n ? `${n}個オン` : 'シンプル';
  },
  featmin: () => { const prev = { ...S.feat }; S.feat = { ...FEAT_MIN, haptic: S.feat.haptic !== false }; FEAT_STD.forEach(k => { S.feat[k] = true; }); commit(); rFeat(); toast('標準機能だけの状態に戻しました', () => { S.feat = prev; commit(); if ($('#dFeat').open) rFeat(); }); },
  featall: () => { const prev = { ...S.feat }; for (const k of FEAT_KEYS) S.feat[k] = true; commit(); rFeat(); toast('すべての機能をオンにしました', () => { S.feat = prev; commit(); if ($('#dFeat').open) rFeat(); }); }
});
/* 押した手応え：主要ボタンで軽く振動 */
document.addEventListener('pointerdown', e => {
  if (e.target.closest('.gb, .btn.p, #bnav button, .sw, .chip')) vib(6);
}, { passive: true });

Object.assign(A, {
  undolist: () => { rUndoList(); openD('dUndo'); },
  undoone: k => { const u = UNDO[+k]; if (u) { u.fn(); rUndoList(); } },
  focuson: () => { try { localStorage.setItem('sf_focus', JSON.stringify({ d: TD, pid: R.active, n: 20, rest: Math.max(0, S.items.filter(isDue).length - 20) })); } catch (e) {} render(); toast('先に解く20問だけを表示します'); },
  focusoff: () => { try { localStorage.removeItem('sf_focus'); } catch (e) {} render(); },
  spopen: () => { rSpread(); openD('dSpread'); },
  spdays: id => { spDays = +id; rSpread(); },
  spgo: () => {
    const { chunks } = spreadPlan(spDays);
    const snap = [];
    chunks.forEach((c, k) => c.forEach(i => { const m = undoMark(i); i.next = addD(TD, k); snap.push(undoSeal(m, i)); }));
    try { localStorage.removeItem('sf_focus'); } catch (e) {}
    closeD('dSpread');
    commit();
    toast(`${spDays}日に分けました（今日は${chunks[0].length}問）`, () => {
      const n = snap.filter(undoBack).length;
      commit();
      if (!n) toast(UNDO_NG);
    });
  }
});

/* ==========================================================================
   16. v9：目標カード・ホームの科目切替・クイック表示・＋ボタン・ヒント・文字サイズ・長押しメニュー・分析拡充
   ========================================================================== */
let homeSid = 'all';
function jpDate(d) { return `${+d.slice(5, 7)}月${+d.slice(8)}日（${DN[dow(d)]}）`; }
function masteryPct(items) {
  if (!items.length) return 0;
  return Math.round(items.reduce((a, i) => a + (i.done ? 5 : Math.min(5, i.stage)), 0) / items.length / 5 * 100);
}
function avgRecent(days) {
  let n = 0;
  for (let k = 1; k <= days; k++) n += dayCount(addD(TD, -k));
  return n / days;
}

/* ---------- 目標試験カード ---------- */
function rGoalCard(remAll) {
  const box = $('#goalBox');
  if (!box) return;
  const ex = S.goals.filter(g => g.date && g.date >= TD).sort((a, b) => a.date.localeCompare(b.date));
  const g = S.dailyGoal, c = dayCount(TD);
  if (!ex.length && !g) {
    box.innerHTML = `<div class="goal-empty"><button type="button" class="btn sm" data-act="menu" data-id="goal">${SVG.flag}<span>試験日を登録</span></button><button type="button" class="btn sm" data-act="menu" data-id="goal"><span>1日の目標を決める</span></button></div>`;
    return;
  }
  let h = '<div class="card gcard">';
  if (ex.length) {
    const e = ex[0], n = dd(TD, e.date), mp = masteryPct(S.items);
    const need = n > 0 && remAll > 0 ? Math.ceil(remAll / n) : 0, avg = avgRecent(7);
    h += `<button type="button" class="gc-main" data-act="menu" data-id="goal" aria-label="目標を編集">
      <div class="gc-days">${n === 0 ? '<b class="today">今日</b>' : `<small>あと</small><b>${n}</b><small>日</small>`}</div>
      <div class="gc-info"><span class="gc-k">${SVG.flag}次の試験</span><b class="gc-n">${esc(e.name)}</b><span class="gc-d">${jpDate(e.date)}</span></div>
     </button>
     <div class="gc-row"><span>定着度</span><div class="gc-bar"><i style="width:${mp}%"></i></div><b>${mp}%</b></div>
     ${need ? `<div class="gc-pace"><span>残り <b>${remAll}</b>問</span><span>1日 <b>${need}</b>問ペースで一巡</span></div>
     <div class="gc-tip ${avg >= need ? 'ok' : 'warn'}">${avg >= need ? `最近は1日平均${avg.toFixed(1)}問。このペースなら間に合います` : `最近は1日平均${avg.toFixed(1)}問。あと1日${Math.ceil(need - avg)}問ふやすと安心です`}</div>` : ''}
     ${ex.slice(1, 3).map(o => `<div class="gc-sub"><span class="gc-sn">${esc(o.name)}</span><span class="mut">${jpDate(o.date)}</span><b>あと${dd(TD, o.date)}日</b></div>`).join('')}`;
  }
  if (g) {
    const pct = Math.min(100, Math.round(c / g * 100));
    h += `<div class="gc-goal"><div class="row sb"><span class="mut">今日の目標</span><span class="dgv"><b>${c}</b> / ${g}問${c >= g ? '<span class="tag done" style="margin-left:6px">達成</span>' : ''}</span></div><div class="dgbar"><i style="width:${pct}%"></i></div></div>`;
  } else {
    h += `<button type="button" class="gc-link" data-act="menu" data-id="goal">＋ 1日の目標を決める</button>`;
  }
  box.innerHTML = h + '</div>';
}

/* ---------- 1. ホームの科目切替 ---------- */
function rHomeChips(due) {
  const box = $('#homeChips');
  if (!box) return;
  const counts = new Map();
  due.forEach(i => counts.set(i.sid, (counts.get(i.sid) || 0) + 1));
  const list = S.subj.filter(s => counts.get(s.id));
  if (homeSid !== 'all' && !counts.get(homeSid)) homeSid = 'all';
  box.hidden = list.length < 2;
  if (box.hidden) return;
  const homeInd = box.querySelector(':scope > .pill-ind'); // v33: つまみを残す
  box.innerHTML = `<button class="chip ${homeSid === 'all' ? 'on' : ''}" data-act="homesub" data-id="all"><span class="clbl">すべて</span><span class="n">${due.length}</span></button>` +
    list.map(s => `<button class="chip ${homeSid === s.id ? 'on' : ''}" data-act="homesub" data-id="${esc(s.id)}" style="--chip-ac:${s.color}"><i class="sdot" style="--c:${s.color}"></i><span class="clbl">${esc(s.name)}</span><span class="n">${counts.get(s.id)}</span></button>`).join('');
  if (homeInd) box.appendChild(homeInd);
  syncPill(box);
}

/* ---------- 2. 問題のクイック表示（半分の高さ・上へ引くと全部編集） ---------- */
let qId = null;
function openQuick(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  qId = id;
  edId = id;
  rQuick();
  openD('dQuick');
}
function rQuick() {
  const i = S.items.find(x => x.id === qId);
  if (!i) { closeD('dQuick'); return; }
  const iv = IV(), last = i.hist[i.hist.length - 1];
  $('#qBody').innerHTML = `
   <div class="meta"><span class="stag" style="--c:${sub(i.sid).color}">${esc(sub(i.sid).name)}</span><span>${stLabel(i.stage, iv, i.done)}</span>${i.hist.length ? `<span>・${i.hist.length}回解いた</span>` : ''}</div>
   <h2 class="q-lb">${esc(i.label) || '（名前なし）'}</h2>
   ${i.memo ? `<div class="memo-pill q-memo">${esc(i.memo)}</div>` : ''}
   ${i.hist.length ? `<div class="hist">${i.hist.map((h, k) => `<span><em>${k + 1}回</em>${md(h.d)}<b class="g g${h.g}">${h.g}</b></span>`).join('')}</div>` : ''}
   ${i.done ? '' : `<label class="q-next"><span>次回</span><input type="date" value="${esc(i.next || TD)}" data-chg="qnext" aria-label="次回予定日"></label>`}
   ${i.done ? '' : gradeRowBtns(i, iv)}
   <div class="q-acts">
    <button type="button" class="btn sm ${i.done ? 'ok' : ''}" data-act="actdone" data-id="${esc(i.id)}">${i.done ? SVG.undo + '<span>復習に戻す</span>' : SVG.check + '<span>完了にする</span>'}</button>
    ${i.done ? '' : `<button type="button" class="btn sm" data-act="actlater" data-id="${esc(i.id)}">${SVG.later}<span>明日へ</span></button>`}
    ${S.feat.timer ? `<button type="button" class="btn sm" data-act="sw" data-id="${esc(i.id)}">${SVG.timer}<span>${swId === i.id ? '計測を止める' : 'タイマー'}</span></button>` : ''}
   </div>
   <button type="button" class="btn w q-full" data-act="qfull">${SVG.edit}<span>すべて編集する</span></button>
   <div class="q-hint">上に引き上げても、すべて編集できます</div>`;
  const h = $('#qBody .hist');
  if (h) h.scrollLeft = h.scrollWidth;
}
/* （v53: クイック表示の持ち手は、下の「下から出る画面：指で下げると閉じる」が受け持つ） */

/* ---------- 3. 右下の＋ボタン（どの画面からでも追加） ---------- */
function openAdd() {
  const f = $('#addF');
  if (f && f.parentElement.id !== 'addBody') $('#addBody').appendChild(f);
  fillSubjSel($('#aSubj'), tab === 'rev' ? sid : (homeSid !== 'all' ? homeSid : sid));
  if (!$('#aDate').value) $('#aDate').value = today();
  $('#aDate').max = today();
  bulkPrev();
  openD('dAdd');
  // スマホでは自動で入力欄に入らない（キーボードが急に出て、画面全体が押し上げられるため）
  if (aMode === 'one' && !mob()) { try { $('#aLabel').focus(); } catch (e) {} }
}

/* ---------- 4. 最初の1週間だけのヒント ---------- */
const TIPS = [
  ['fab', '#fab', '右下の＋から、どの画面でも問題を追加できます'],
  ['tap', '#dueList .dr .info, #cardList .pc-title-box', '問題をタップすると、くわしい情報と操作が出ます'],
  ['longgb', '#dueList .gb[data-act="g"], #cardList .gb[data-act="g"]', 'A・B・Cを長押しすると「完了」「明日へ」などのメニューが出ます'],
  ['handle', '#cardList .drag-h', '＝を長押しすると、順番を並べ替えられます'],
  ['feat', '.addfeat', 'タイマーや写真などは「機能を追加」からオンにできます']
];
let tipT = 0, tipOn = null;
function scheduleTip() {
  clearTimeout(tipT);
  tipT = setTimeout(showTip, 900);
}
function showTip() {
  if (tipOn || !R.onbDone || document.querySelector('dialog[open]')) return;
  // お知らせが出ている間は待つ（吹き出しとお知らせが重ならないように）
  { const ts = $('#toast'); if (ts && !ts.hidden) { clearTimeout(tipT); tipT = setTimeout(showTip, 1200); return; } }
  R.firstDay = R.firstDay || TD;
  if (dd(R.firstDay, TD) > 7) return;
  const seen = R.tipsSeen || {};
  for (const [id, sel, txt] of TIPS) {
    if (seen[id]) continue;
    const el = [...document.querySelectorAll(sel)].find(x => { const r = x.getBoundingClientRect(); return r.width && r.top > 60 && r.bottom < innerHeight - 8; });
    if (!el) continue;
    const r = el.getBoundingClientRect(), box = $('#tipBox');
    const below = r.top < innerHeight / 2;
    box.innerHTML = `<div class="tip-t">${txt}</div><button type="button" class="tip-ok">OK</button>`;
    box.className = below ? 'below' : 'above';
    box.hidden = false;
    const bw = Math.min(280, innerWidth - 32);
    const left = Math.max(16, Math.min(innerWidth - bw - 16, r.left + r.width / 2 - bw / 2));
    box.style.width = bw + 'px';
    box.style.left = left + 'px';
    box.style.setProperty('--ax', `${Math.max(18, Math.min(bw - 18, r.left + r.width / 2 - left))}px`);
    box.style.top = below ? `${r.bottom + 12}px` : '';
    box.style.bottom = below ? '' : `${innerHeight - r.top + 12}px`;
    tipOn = id;
    return;
  }
}
function hideTip() {
  if (!tipOn) return;
  R.tipsSeen = Object.assign({}, R.tipsSeen, { [tipOn]: 1 });
  saveLocal();
  tipOn = null;
  $('#tipBox').hidden = true;
  scheduleTip();
}

/* ---------- 5. 文字の大きさ ---------- */
function fsGet() { try { return parseFloat(localStorage.getItem('sf_fs')) || 1; } catch (e) { return 1; } }
function applyFs() {
  document.documentElement.style.setProperty('--fz', String(fsGet()));
  $$('#fsSeg button').forEach(b => b.classList.toggle('on', +b.dataset.id === fsGet()));
}

/* ---------- 6. A・B・Cの長押しメニュー ---------- */
(function gradeLongPress() {
  let p = null;
  const clear = () => { if (p) { clearTimeout(p.t); p.b.classList.remove('lp'); p = null; } };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.gb[data-act="g"]');
    if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
    p = { b, x: e.clientX, y: e.clientY, t: 0 };
    b.classList.add('lp');
    p.t = setTimeout(() => {
      const id = b.dataset.id;
      clear();
      _noClickUntil = Date.now() + 600;
      vib(14);
      if ($('#dQuick').open) closeD('dQuick');
      openAct(id);
    }, 480);
  }, true);
  document.addEventListener('pointermove', e => { if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) clear(); }, true);
  document.addEventListener('pointerup', clear, true);
  document.addEventListener('pointercancel', clear, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('.gb')) e.preventDefault(); });
})();

/* ---------- 分析の拡充 ---------- */
const seqC = k => `color-mix(in srgb, var(--ac) ${[16, 30, 44, 58, 72, 86, 100][k]}%, var(--surface-2))`;
function kpiHtml(items) {
  const done = items.filter(i => i.done).length;
  let a = 0, t = 0;
  const from = addD(TD, -29);
  for (const i of items) for (const h of i.hist) if (h.d >= from) { t++; if (h.g === 'A') a++; }
  return `<div class="kpis">
    <div class="kpi"><span>問題数</span><b>${items.length}</b><small>完了 ${done}</small></div>
    <div class="kpi"><span>定着度</span><b>${masteryPct(items)}<i>%</i></b><small>段階の平均</small></div>
    <div class="kpi"><span>できた率</span><b>${t ? Math.round(a / t * 100) : '—'}${t ? '<i>%</i>' : ''}</b><small>直近30日・${t}回</small></div>
    <div class="kpi"><span>1日平均</span><b>${avgRecent(7).toFixed(1)}</b><small>直近7日（回）</small></div>
  </div>`;
}
function vbars(vals, labels, opt = {}) {
  const mx = Math.max(1, ...vals);
  return `<div class="vbars" style="--n:${vals.length}">${vals.map((v, k) => `<div class="vb ${opt.hi === k ? 'hi' : ''}" data-tip="${esc(opt.tip ? opt.tip(v, k) : v)}" tabindex="0"><div class="vb-col"><i style="height:${v ? Math.max(4, v / mx * 100) : 0}%"></i></div><span>${labels[k]}</span></div>`).join('')}</div>`;
}
function fcHtml(items) {
  const vals = [], labels = [];
  for (let k = 0; k < 14; k++) {
    const d = addD(TD, k);
    vals.push(items.filter(i => !i.done && !isFresh(i) && i.next === d).length);
    labels.push(k === 0 ? '今日' : (k % 2 ? '' : `${+d.slice(8)}`));
  }
  const tot = vals.reduce((a, b) => a + b, 0), peak = Math.max(...vals);
  const pk = vals.indexOf(peak);
  return `<div class="ana-sum">2週間で <b>${tot}</b>問${peak ? ` ・ いちばん多い日は <b>${md(addD(TD, pk))}</b>（${peak}問）` : ''}</div>` +
    vbars(vals, labels, { hi: 0, tip: (v, k) => `${md(addD(TD, k))}（${DN[dow(addD(TD, k))]}）${v}問` });
}
function accHtml(items) {
  const t = new Date(), w0 = (t.getDay() + 6) % 7, mon = addD(TD, -w0);
  const vals = [], labels = [], cnt = [];
  for (let k = 7; k >= 0; k--) {
    const a0 = addD(mon, -7 * k), a1 = addD(a0, 6);
    let a = 0, n = 0;
    for (const i of items) for (const h of i.hist) if (h.d >= a0 && h.d <= a1) { n++; if (h.g === 'A') a++; }
    vals.push(n ? Math.round(a / n * 100) : 0);
    cnt.push(n);
    labels.push(k === 0 ? '今週' : `${+a0.slice(5, 7)}/${+a0.slice(8)}`);
  }
  const last = vals[7], prev = vals[6];
  const diff = cnt[7] && cnt[6] ? last - prev : null;
  return `<div class="ana-sum">今週 <b>${cnt[7] ? last + '%' : '—'}</b>${diff !== null ? ` ・ 先週より <b class="${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '+' : ''}${diff}</b>ポイント` : ''}</div>` +
    vbars(vals, labels.map((l, k) => (k % 2 && k !== 7 ? '' : l)), { hi: 7, tip: (v, k) => cnt[k] ? `${labels[k]}の週：${v}%（${cnt[k]}回中）` : `${labels[k]}の週：記録なし` });
}
function stageHtml(items) {
  const keys = ['初回待ち', '段階1', '段階2', '段階3', '段階4', '段階5', '完了'];
  const cnt = [0, 0, 0, 0, 0, 0, 0];
  for (const i of items) cnt[i.done ? 6 : Math.min(5, i.hist.length ? Math.max(1, i.stage) : 0)]++;
  const tot = items.length || 1;
  return `<div class="stk">${cnt.map((n, k) => n ? `<i style="flex:${n};background:${seqC(k)}" data-tip="${keys[k]}：${n}問（${Math.round(n / tot * 100)}%）" tabindex="0"></i>` : '').join('')}</div>
   <div class="stk-leg">${cnt.map((n, k) => `<span><i style="background:${seqC(k)}"></i>${keys[k]}<b>${n}</b></span>`).join('')}</div>`;
}
function dowHtml(items) {
  const sums = [0, 0, 0, 0, 0, 0, 0], from = addD(TD, -55);
  for (const i of items) for (const h of i.hist) if (h.d >= from && h.d <= TD) sums[(dow(h.d) + 6) % 7]++;
  const vals = sums.map(v => Math.round(v / 8 * 10) / 10);
  const best = vals.indexOf(Math.max(...vals));
  const names = ['月', '火', '水', '木', '金', '土', '日'];
  return `<div class="ana-sum">${Math.max(...vals) ? `いちばん多いのは <b>${names[best]}曜日</b>（平均${vals[best]}回）` : 'まだ記録がありません'}</div>` +
    vbars(vals, names, { hi: best, tip: (v, k) => `${names[k]}曜日：平均${v}回` });
}
function rAnaMore(items) {
  $('#anaKpi').innerHTML = kpiHtml(items);
  $('#anaFc').innerHTML = fcHtml(items);
  $('#anaAcc').innerHTML = accHtml(items);
  $('#anaStage').innerHTML = stageHtml(items);
  $('#anaDow').innerHTML = dowHtml(items);
}
/* グラフのツールチップ（タップ・ホバー） */
(function chartTip() {
  const tip = document.createElement('div');
  tip.id = 'vtip';
  tip.hidden = true;
  document.body.appendChild(tip);
  const show = el => {
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  };
  const hide = () => { tip.hidden = true; };
  document.addEventListener('pointerover', e => { const el = e.target.closest('#v-ana [data-tip]'); if (el && e.pointerType === 'mouse') show(el); });
  document.addEventListener('pointerout', e => { if (e.target.closest('#v-ana [data-tip]') && e.pointerType === 'mouse') hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('#v-ana [data-tip]'); if (el) show(el); else hide(); });
  scr.addEventListener('scroll', hide, { passive: true });
})();

const _Ag1 = A.g;
Object.assign(A, {
  g: (id, b, e) => { const inQ = $('#dQuick').open; _Ag1(id, b, e); if (inQ) setTimeout(() => closeD('dQuick'), 120); },
  homesub: id => { homeSid = id; render(); },
  qfull: () => { closeD('dQuick'); openEdit(qId); },
  addopen: () => openAdd(),
  fsize: id => { try { localStorage.setItem('sf_fs', id); } catch (e) {} applyFs(); },
  tipsreset: () => { R.tipsSeen = {}; R.firstDay = TD; saveLocal(); closeD('dMenu'); toast('使い方のヒントをもう一度表示します'); scheduleTip(); }
});
for (const k of ['actdone', 'actlater', 'sw']) {
  const f0 = A[k];
  A[k] = (id, b, e) => { const inQ = $('#dQuick').open; f0(id, b, e); if (inQ) { if (k === 'sw') rQuick(); else closeD('dQuick'); } };
}
Object.assign(C, {
  qnext: el => {
    const i = S.items.find(x => x.id === qId);
    const d = fixD(el.value);
    if (!i || !d) return;
    const mk = undoMark(i);
    i.next = d;
    undoSeal(mk, i);
    commit();
    rQuick();
    toast(`次回を ${md(d)} にしました`, () => { const ok = undoBack(mk); commit(); if (!ok) toast(UNDO_NG); });
  }
});

/* ==========================================================================
   17. v10：PDFの形式（既定・前回使用）／目標試験の重要度表示
   ========================================================================== */
const PFMTS = [
  ['grid', '進捗表', '実施日と評価を1〜20回分の表で', 'land', '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M9 4.5v15M14.5 4.5v15"/>'],
  ['list', '問題リスト', 'チェック欄とメモ欄つきの一覧', 'port', '<path d="M9 6h11M9 12h11M9 18h11"/><rect x="3.5" y="4.5" width="3" height="3" rx=".6"/><rect x="3.5" y="10.5" width="3" height="3" rx=".6"/><rect x="3.5" y="16.5" width="3" height="3" rx=".6"/>'],
  ['due', '今日の復習シート', '今日やる問題だけ。A・B・Cに○をつけて使う', 'port', '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>'],
  ['report', '学習レポート', '科目ごとの進み具合と苦手な問題のまとめ', 'port', '<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>']
];
let curPF = '';
function pFmt() { return curPF || (S.print && (S.print.last || S.print.def)) || 'grid'; }
function pfOri(f) { return (S.print && S.print.oris && S.print.oris[f]) || (PFMTS.find(x => x[0] === f) || PFMTS[0])[3]; }
function rPFmts() {
  const f = pFmt(), P = S.print || {};
  $('#pFmts').innerHTML = PFMTS.map(([k, t, d, , ic]) => `<button type="button" class="pfmt ${k === f ? 'on' : ''}" data-act="pfmt" data-id="${k}" role="radio" aria-checked="${k === f}">
     <span class="pf-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></span>
     <span class="pf-t"><b>${t}</b><small>${d}</small></span>
     <span class="pf-tags">${P.def === k ? '<i class="pf-def">既定</i>' : ''}${P.last === k ? '<i class="pf-last">前回</i>' : ''}</span>
   </button>`).join('');
  const isDef = P.def === f;
  $('#pDef').innerHTML = isDef
    ? `<span class="mut">${SVG.check}既定の形式です。次からは、前回使った形式が自動で選ばれます。</span>`
    : `<button type="button" class="btn sm" data-act="pdefset">「${PFMTS.find(x => x[0] === f)[1]}」を既定にする</button>${P.def ? `<button type="button" class="btn sm g" data-act="pdefgo">既定（${PFMTS.find(x => x[0] === P.def)[1]}）に戻す</button>` : ''}`;
}
function pCanvas(ori) {
  const isPort = ori === 'port', W = isPort ? 1240 : 1754, H = isPort ? 1754 : 1240;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, W, H);
  return { cv, x, W, H, isPort, mx: isPort ? 60 : 64, my: isPort ? 60 : 54 };
}
function pHeader(P, title, sub, pi, pn) {
  const { x, W, mx, my } = P;
  x.textBaseline = 'top'; x.textAlign = 'left';
  x.fillStyle = '#111'; x.font = `bold 30px ${PF}`;
  x.fillText(fit(x, title, W - mx * 2 - 300), mx, my);
  x.fillStyle = '#666'; x.font = `16px ${PF}`;
  x.fillText(fit(x, sub, W - mx * 2), mx, my + 44);
  x.textAlign = 'right'; x.fillStyle = '#111'; x.font = `bold 17px ${PF}`;
  x.fillText(pn > 1 ? `${today()}　${pi + 1} / ${pn}` : today(), W - mx, my + 8);
  x.textAlign = 'left'; x.strokeStyle = '#111'; x.lineWidth = 2.5;
  ln(x, mx, my + 74, W - mx, my + 74);
  return my + 92;
}
function pTable(P, top, cols, rows, rh, drawRow) {
  const { x, W, mx } = P, tw = W - mx * 2, hh = 44;
  const flexW = tw - cols.reduce((a, c) => a + (c.w || 0), 0);
  cols.forEach(c => { if (!c.w) c.w = flexW; });
  x.fillStyle = '#f0f0f0'; x.fillRect(mx, top, tw, hh);
  x.strokeStyle = '#222'; x.lineWidth = 1.4; x.strokeRect(mx, top, tw, hh);
  x.fillStyle = '#111'; x.font = `bold 15px ${PF}`; x.textBaseline = 'middle';
  let cx = mx;
  cols.forEach((c, k) => { x.textAlign = c.al || 'left'; x.fillText(c.t, c.al === 'center' ? cx + c.w / 2 : cx + 10, top + hh / 2); if (k) ln(x, cx, top, cx, top + hh); cx += c.w; });
  rows.forEach((r, i) => {
    const y = top + hh + i * rh;
    if (i % 2) { x.fillStyle = '#fafafa'; x.fillRect(mx, y, tw, rh); }
    x.strokeStyle = '#bbb'; x.lineWidth = 1; ln(x, mx, y + rh, mx + tw, y + rh);
    let c2 = mx;
    cols.forEach((c, k) => { if (k) { x.strokeStyle = '#ddd'; ln(x, c2, y, c2, y + rh); } c.x = c2; c2 += c.w; });
    drawRow(r, i, y, cols);
  });
  x.strokeStyle = '#222'; x.lineWidth = 1.4; x.strokeRect(mx, top, tw, hh + rows.length * rh);
  if (!rows.length) { x.textAlign = 'center'; x.fillStyle = '#888'; x.font = `18px ${PF}`; x.fillText('該当する問題はありません', mx + tw / 2, top + hh + 40); }
  x.textAlign = 'left';
}
const pNext = i => i.done ? '完了' : `${md(i.next)}（${DN[dow(i.next)]}）${i.stage >= 1 ? ' 段' + i.stage : ' 初回'}`;
const pLast = i => { const l = i.hist[i.hist.length - 1]; return l ? `${md(l.d)} ${l.g}` : '—'; };
function paginate(arr, per) { const ch = []; for (let k = 0; k < arr.length; k += per) ch.push(arr.slice(k, k + per)); return ch.length ? ch : [[]]; }
function pagesList() {
  const { L } = getList(), ori = getPOri(), P0 = pCanvas(ori), rh = 58;
  const per = Math.floor((P0.H - (P0.my + 92) - 44 - P0.my - 10) / rh);
  const chunks = paginate(L, per), title = $('#pTitle') && !$('#pTitle').disabled && $('#pTitle').value.trim() || printTitle();
  return chunks.map((rows, pi) => {
    const P = pi ? pCanvas(ori) : P0, x = P.x;
    const top = pHeader(P, `${title}　問題リスト`, `${listTitle()}・${curFltObj().label}・${L.length}問　□ にチェックしながら解き直す`, pi, chunks.length);
    const cols = P.isPort
      ? [{ t: '', w: 44 }, { t: 'No.', w: 54, al: 'center' }, { t: '問題名' }, { t: '次回', w: 190 }, { t: '前回', w: 110 }, { t: 'メモ', w: 280 }]
      : [{ t: '', w: 46 }, { t: 'No.', w: 60, al: 'center' }, { t: '問題名' }, { t: '次回', w: 220 }, { t: '前回', w: 130 }, { t: 'メモ', w: 460 }];
    pTable(P, top, cols, rows, rh, (i, k, y, c) => {
      const mid = y + rh / 2;
      x.textBaseline = 'middle';
      x.strokeStyle = '#333'; x.lineWidth = 1.6; x.strokeRect(c[0].x + c[0].w / 2 - 11, mid - 11, 22, 22);
      x.fillStyle = '#666'; x.font = `15px ${PF}`; x.textAlign = 'center'; x.fillText(String(pi * per + k + 1), c[1].x + c[1].w / 2, mid);
      x.textAlign = 'left'; x.fillStyle = '#111'; x.font = `bold 17px ${PF}`; x.fillText(fit(x, i.label, c[2].w - 20), c[2].x + 10, mid);
      x.font = `15px ${PF}`; x.fillText(fit(x, pNext(i), c[3].w - 16), c[3].x + 10, mid);
      x.fillText(fit(x, pLast(i), c[4].w - 16), c[4].x + 10, mid);
      if (i.memo) { x.fillStyle = '#555'; x.font = `14px ${PF}`; x.fillText(fit(x, i.memo, c[5].w - 18), c[5].x + 10, mid); }
      else { x.strokeStyle = '#ccc'; x.setLineDash([4, 5]); ln(x, c[5].x + 12, mid + 12, c[5].x + c[5].w - 12, mid + 12); x.setLineDash([]); }
    });
    return P.cv;
  });
}
function pagesDue() {
  const order = new Map(S.subj.map((s, k) => [s.id, k]));
  const due = S.items.filter(isDue).sort((a, b) => (order.get(a.sid) - order.get(b.sid)) || byNext(a, b));
  const ori = getPOri(), P0 = pCanvas(ori), rh = 60;
  const per = Math.floor((P0.H - (P0.my + 92) - 44 - P0.my - 10) / rh), chunks = paginate(due, per);
  return chunks.map((rows, pi) => {
    const P = pi ? pCanvas(ori) : P0, x = P.x;
    const top = pHeader(P, '今日の復習シート', `${jpDate(TD)}・全${due.length}問　解いたら A（できた）・B（あいまい）・C（できない）のどれかに○をつけ、あとでアプリに記録する`, pi, chunks.length);
    const cols = P.isPort
      ? [{ t: '', w: 44 }, { t: '科目', w: 170 }, { t: '問題名' }, { t: '回目', w: 72, al: 'center' }, { t: '前回', w: 110 }, { t: 'A', w: 62, al: 'center' }, { t: 'B', w: 62, al: 'center' }, { t: 'C', w: 62, al: 'center' }, { t: '時間', w: 100 }]
      : [{ t: '', w: 46 }, { t: '科目', w: 230 }, { t: '問題名' }, { t: '回目', w: 90, al: 'center' }, { t: '前回', w: 140 }, { t: 'A', w: 76, al: 'center' }, { t: 'B', w: 76, al: 'center' }, { t: 'C', w: 76, al: 'center' }, { t: '時間', w: 140 }];
    pTable(P, top, cols, rows, rh, (i, k, y, c) => {
      const mid = y + rh / 2;
      x.textBaseline = 'middle';
      x.strokeStyle = '#333'; x.lineWidth = 1.6; x.strokeRect(c[0].x + c[0].w / 2 - 11, mid - 11, 22, 22);
      const sj = sub(i.sid);
      x.fillStyle = sj.color || '#3b6ef5'; x.beginPath(); x.arc(c[1].x + 18, mid, 6, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#333'; x.font = `14px ${PF}`; x.textAlign = 'left'; x.fillText(fit(x, sj.name, c[1].w - 40), c[1].x + 32, mid);
      x.fillStyle = '#111'; x.font = `bold 17px ${PF}`; x.fillText(fit(x, i.label, c[2].w - 20), c[2].x + 10, mid);
      x.font = `15px ${PF}`; x.textAlign = 'center'; x.fillText(`${i.hist.length + 1}`, c[3].x + c[3].w / 2, mid);
      x.textAlign = 'left'; x.fillText(fit(x, pLast(i), c[4].w - 16), c[4].x + 10, mid);
      ['A', 'B', 'C'].forEach((g, q) => {
        const cc = c[5 + q], cx = cc.x + cc.w / 2;
        x.strokeStyle = '#999'; x.lineWidth = 1.4; x.beginPath(); x.arc(cx, mid, 17, 0, Math.PI * 2); x.stroke();
        x.fillStyle = '#999'; x.font = `bold 16px ${PF}`; x.textAlign = 'center'; x.fillText(g, cx, mid + 1);
      });
      x.strokeStyle = '#ccc'; x.setLineDash([4, 5]); ln(x, c[8].x + 12, mid + 12, c[8].x + c[8].w - 12, mid + 12); x.setLineDash([]);
      x.textAlign = 'left';
    });
    return P.cv;
  });
}
function drawReport() {
  const ori = getPOri(), P = pCanvas(ori), { x, W, mx, isPort } = P, tw = W - mx * 2;
  let y = pHeader(P, '学習レポート', `${pname()}・${S.subj.length}科目・${S.items.length}問`, 0, 1);
  const items = S.items;
  let a30 = 0, t30 = 0;
  const from = addD(TD, -29);
  for (const i of items) for (const h of i.hist) if (h.d >= from) { t30++; if (h.g === 'A') a30++; }
  const kp = [['問題数', `${items.length}`, `完了 ${items.filter(i => i.done).length}`], ['定着度', `${masteryPct(items)}%`, '段階の平均'], ['できた率', t30 ? `${Math.round(a30 / t30 * 100)}%` : '—', `直近30日・${t30}回`], ['1日平均', avgRecent(7).toFixed(1), '直近7日（回）']];
  const kw = (tw - 30) / 4;
  kp.forEach(([t, v, s2], k) => {
    const bx = mx + k * (kw + 10);
    x.fillStyle = '#f3f4f6'; x.fillRect(bx, y, kw, 104);
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.fillStyle = '#555'; x.font = `bold 15px ${PF}`; x.fillText(t, bx + 16, y + 14);
    x.fillStyle = '#111'; x.font = `bold 36px ${PF}`; x.fillText(v, bx + 16, y + 38);
    x.fillStyle = '#777'; x.font = `13px ${PF}`; x.fillText(s2, bx + 16, y + 80);
  });
  y += 134;
  const sec = t => { x.textBaseline = 'top'; x.textAlign = 'left'; x.fillStyle = '#111'; x.font = `bold 20px ${PF}`; x.fillText(t, mx, y); y += 34; };
  sec('科目ごとの進み具合');
  const srow = S.subj.slice(0, 12).map(s => {
    const its = items.filter(i => i.sid === s.id);
    let at = 0, cs = 0, a = 0, t = 0;
    its.forEach(i => i.hist.forEach(h => { at++; if (h.g === 'C') cs++; if (h.d >= from) { t++; if (h.g === 'A') a++; } }));
    return { s, n: its.length, done: its.filter(i => i.done).length, mp: masteryPct(its), acc: t ? Math.round(a / t * 100) + '%' : '—', cr: at ? Math.round(cs / at * 100) + '%' : '—' };
  });
  pTable(P, y, [{ t: '科目' }, { t: '問題数', w: 110, al: 'center' }, { t: '完了', w: 100, al: 'center' }, { t: '定着度', w: isPort ? 300 : 420 }, { t: 'できた率', w: 130, al: 'center' }, { t: 'C率', w: 110, al: 'center' }], srow, 46, (r, k, yy, c) => {
    const mid = yy + 23;
    x.textBaseline = 'middle';
    x.fillStyle = r.s.color || '#3b6ef5'; x.beginPath(); x.arc(c[0].x + 18, mid, 6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#111'; x.font = `bold 16px ${PF}`; x.textAlign = 'left'; x.fillText(fit(x, r.s.name, c[0].w - 40), c[0].x + 32, mid);
    x.font = `15px ${PF}`; x.textAlign = 'center';
    x.fillText(String(r.n), c[1].x + c[1].w / 2, mid); x.fillText(String(r.done), c[2].x + c[2].w / 2, mid);
    x.fillText(r.acc, c[4].x + c[4].w / 2, mid); x.fillText(r.cr, c[5].x + c[5].w / 2, mid);
    const bw = c[3].w - 90;
    x.fillStyle = '#e5e7eb'; x.fillRect(c[3].x + 12, mid - 5, bw, 10);
    x.fillStyle = '#2f5fe0'; x.fillRect(c[3].x + 12, mid - 5, bw * r.mp / 100, 10);
    x.fillStyle = '#111'; x.textAlign = 'right'; x.fillText(r.mp + '%', c[3].x + c[3].w - 12, mid);
    x.textAlign = 'left';
  });
  y += 44 + srow.length * 46 + 30;
  sec('苦手な問題（Cが多い順）');
  const weak = items.map(i => ({ i, c: cCount(i) })).filter(o => o.c > 0).sort((a, b) => b.c - a.c).slice(0, isPort ? 10 : 6);
  pTable(P, y, [{ t: 'No.', w: 60, al: 'center' }, { t: '問題名' }, { t: '科目', w: 220 }, { t: 'C回数', w: 140, al: 'center' }, { t: '次回', w: 210 }], weak, 44, (o, k, yy, c) => {
    const mid = yy + 22;
    x.textBaseline = 'middle'; x.font = `15px ${PF}`; x.fillStyle = '#666'; x.textAlign = 'center'; x.fillText(String(k + 1), c[0].x + c[0].w / 2, mid);
    x.textAlign = 'left'; x.fillStyle = '#111'; x.font = `bold 16px ${PF}`; x.fillText(fit(x, o.i.label, c[1].w - 20), c[1].x + 10, mid);
    x.font = `15px ${PF}`; x.fillText(fit(x, sub(o.i.sid).name, c[2].w - 20), c[2].x + 10, mid);
    x.textAlign = 'center'; x.fillText(`${o.c} / ${o.i.hist.length}回`, c[3].x + c[3].w / 2, mid);
    x.textAlign = 'left'; x.fillText(fit(x, pNext(o.i), c[4].w - 16), c[4].x + 10, mid);
  });
  y += 44 + Math.max(1, weak.length) * 44 + 30;
  if (y + 200 < P.H - P.my) {
    sec('これから2週間の復習予定');
    const vals = Array.from({ length: 14 }, (_, k) => items.filter(i => !i.done && !isFresh(i) && i.next === addD(TD, k)).length);
    const mxv = Math.max(1, ...vals), bh = Math.min(140, P.H - P.my - y - 40), slot = tw / 14;
    vals.forEach((v, k) => {
      const h = v ? Math.max(4, v / mxv * (bh - 30)) : 0, bx = mx + k * slot + slot * 0.25;
      x.fillStyle = k === 0 ? '#2f5fe0' : '#9db4f2'; x.fillRect(bx, y + bh - 24 - h, slot * 0.5, h);
      x.fillStyle = '#333'; x.font = `13px ${PF}`; x.textAlign = 'center'; x.textBaseline = 'bottom';
      if (v) x.fillText(String(v), bx + slot * 0.25, y + bh - 28 - h);
      x.textBaseline = 'top'; x.fillStyle = '#666';
      x.fillText(k === 0 ? '今日' : md(addD(TD, k)), bx + slot * 0.25, y + bh - 18);
    });
    x.textAlign = 'left';
  }
  return P.cv;
}
function markPrintUsed() {
  S.print = S.print || { def: 'grid', last: '', oris: {} };
  S.print.last = pFmt();
  S.print.oris = Object.assign({}, S.print.oris, { [pFmt()]: getPOri() });
  saveLocal();
  cloudPush(R.active);
}
{
  const _pdf = A.pdf, _png = A.png, _dp = A.doprint;
  Object.assign(A, {
    print: () => {
      curPF = (S.print && (S.print.last || S.print.def)) || 'grid';
      S.pori = pfOri(curPF);
      rPrint();
      openD('dPrint');
    },
    pfmt: id => {
      if (pFmt() === id) return;
      curPF = id;
      S.pori = pfOri(id);
      rPrint();
      animateSoftSwap($('#pPrev'), 1);
    },
    pdefset: () => { S.print = S.print || { def: 'grid', last: '', oris: {} }; S.print.def = pFmt(); commit(); rPFmts(); toast(`「${PFMTS.find(x => x[0] === pFmt())[1]}」を既定の形式にしました`); },
    pdefgo: () => { curPF = S.print.def; S.pori = pfOri(curPF); rPrint(); },
    pdf: () => { markPrintUsed(); _pdf(); },
    png: () => { markPrintUsed(); return _png(); },
    doprint: () => { markPrintUsed(); _dp(); }
  });
  const _pori = A.pori;
  A.pori = id => { _pori(id); S.print = S.print || { def: 'grid', last: '', oris: {} }; S.print.oris = Object.assign({}, S.print.oris, { [pFmt()]: getPOri() }); };
}

/* ---------- 目標試験：重要度で見せ方を変える ---------- */
const IMP = { 3: ['本命', 'imp3'], 2: ['重要', 'imp2'], 1: ['ふつう', 'imp1'] };
const impSort = (a, b) => (b.imp || 2) - (a.imp || 2) || (a.date || '9').localeCompare(b.date || '9');
rGoalCard = function (remAll) {
  const box = $('#goalBox');
  if (!box) return;
  const ex = S.goals.filter(g => g.date && g.date >= TD).sort(impSort);
  const g = S.dailyGoal, c = dayCount(TD);
  if (!ex.length && !g) {
    box.innerHTML = `<div class="goal-empty"><button type="button" class="btn sm" data-act="menu" data-id="goal">${SVG.flag}<span>試験日を登録</span></button><button type="button" class="btn sm" data-act="menu" data-id="goal"><span>1日の目標を決める</span></button></div>`;
    return;
  }
  // ホームでは短く：1行目＝次の試験、2行目＝定着度とペース、3行目＝ほかの試験、4行目＝今日の目標
  let h = '<div class="card gcard gc-compact">';
  if (ex.length) {
    const e = ex[0], imp = e.imp || 2, n = dd(TD, e.date), mp = masteryPct(S.items);
    const need = n > 0 && remAll > 0 ? Math.ceil(remAll / n) : 0, avg = avgRecent(7);
    h += `<button type="button" class="gc-line ${IMP[imp][1]}" data-act="menu" data-id="goal" aria-label="目標を編集">
      <span class="gc-l-n">${esc(e.name)}</span>
      <span class="gc-l-d">${n === 0 ? '<b>今日</b>' : `あと<b>${n}</b>日`}</span>
      <span class="gc-l-date">${jpDate(e.date)}</span>
     </button>`;
    const left = e.ap && !e.apd ? dd(TD, e.ap) : -1;
    h += `<button type="button" class="gc-when" data-act="menu" data-id="goal"><span>${jpDate(e.date)}${e.t ? ` ${hmS(e.t)}から` : ''}</span>${left >= 0 ? `<span class="${left <= 14 ? 'near' : ''}">申し込みは${jpDate(e.ap)}まで${left === 0 ? '（今日）' : `・あと${left}日`}</span>` : ''}</button>`;
    if (imp >= 2) {
      h += `<div class="gc-stat"><span>定着度 <b>${mp}%</b></span>${need ? `<span>残り <b>${remAll}</b>問</span><span>1日 <b>${need}</b>問で一巡</span>` : ''}</div>`;
      if (need && imp === 3 && avg < need) h += `<div class="gc-warn">最近は1日平均${avg.toFixed(1)}問。あと1日${Math.ceil(need - avg)}問ふやすと間に合います</div>`;
    }
    const more = ex.slice(1, 4);
    if (more.length) h += `<div class="gc-more"><span class="gc-more-k">ほかの試験</span>${more.map(o => `<span>${esc(o.name)} <b>あと${dd(TD, o.date)}日</b></span>`).join('')}</div>`;
  }
  if (g) {
    const pct = Math.min(100, Math.round(c / g * 100));
    h += `<div class="gc-today"><span>今日の目標</span><div class="dgbar"><i style="width:${pct}%"></i></div><span class="dgv"><b>${c}</b> / ${g}問${c >= g ? ' 達成' : ''}</span></div>`;
  } else {
    h += `<button type="button" class="gc-link" data-act="menu" data-id="goal">＋ 1日の目標を決める</button>`;
  }
  box.innerHTML = h + '</div>';
};
function rGoalList() {
  const el = $('#goalList');
  if (!el) return;
  el.innerHTML = S.goals.length
    ? [...S.goals].sort(impSort).map(g => `<div class="li gl-row"><div class="grow" style="min-width:0"><b>${esc(g.name)}</b><div class="mut">${g.date ? `${jpDate(g.date)}・${dd(TD, g.date) >= 0 ? `あと${dd(TD, g.date)}日` : '終了'}` : '日付未設定'}</div></div>
       <div class="seg impseg">${[3, 2, 1].map(v => `<button type="button" class="${(g.imp || 2) === v ? 'on' : ''}" data-act="goalimp" data-id="${esc(g.id)}" data-v="${v}">${IMP[v][0]}</button>`).join('')}</div>
       <button type="button" class="x" data-act="goaldel" data-id="${esc(g.id)}" aria-label="削除">${SVG.x}</button></div>`).join('')
    : '<div class="mut">まだ登録されていません</div>';
  requestAnimationFrame(() => syncAllPills($('#goalList')));
}
A.goalimp = (id, b) => {
  const g = S.goals.find(x => x.id === id);
  if (!g) return;
  g.imp = +b.dataset.v;
  commit();
  rGoalList();
};

/* ==========================================================================
   18. v11：科目の切り替え（少数→ボタン／多数→一覧）・学習カレンダーの期間切替・使い方ガイド
   ========================================================================== */
const SUBJ_CHIP_MAX = 4;
function dueOfSubj(id) { let n = 0; for (const i of S.items) if (i.sid === id && isDue(i)) n++; return n; }
function rSubjSwitch(box) {
  if (!box) return;
  const many = S.subj.length > SUBJ_CHIP_MAX;
  box.classList.toggle('pick-mode', many);
  if (many) {
    const s = sub(sid), dn = dueOfSubj(s.id), other = S.subj.reduce((a, x) => a + (x.id !== s.id ? dueOfSubj(x.id) : 0), 0);
    box.dataset.subjKey = '';
    box.innerHTML = `<button type="button" class="subj-pick" data-act="subjpick" aria-haspopup="dialog" style="--c:${s.color}">
       <i class="sdot" style="--c:${s.color}"></i><span class="sp-n">${esc(s.name)}</span>${dn ? `<span class="sp-due">今日 ${dn}</span>` : ''}
       <span class="sp-r">${other ? `ほかの科目 ${other}` : `全${S.subj.length}科目`}${SVG.down}</span></button>`;
    return;
  }
  const key = S.subj.map(x => `${x.id}:${x.name}:${x.color}`).join('|');
  const inner = x => { const dn = dueOfSubj(x.id); return `<i class="sdot" style="--c:${x.color}"></i><span class="clbl">${esc(x.name)}</span>${dn ? `<span class="cdue">${dn}</span>` : ''}`; };
  if (box.dataset.subjKey === key) {
    S.subj.forEach(x => {
      const b = box.querySelector(`button.chip[data-act="sub"][data-id="${CSS.escape(x.id)}"]`);
      if (!b) return;
      b.classList.toggle('on', sid === x.id);
      const h = inner(x);
      if (b.innerHTML !== h) b.innerHTML = h;
    });
  } else {
    box.dataset.subjKey = key;
    box.innerHTML = S.subj.map(x => `<button class="chip ${sid === x.id ? 'on' : ''}" data-act="sub" data-id="${esc(x.id)}">${inner(x)}</button>`).join('') +
      `<button class="chip chip-edit" data-act="subjsheet" aria-label="科目の追加・編集" title="科目の追加・編集">${SVG.edit}</button>`;
  }
}
function rSubjPick() {
  $('#subjPickList').innerHTML = S.subj.map(x => {
    const n = S.items.filter(i => i.sid === x.id).length, dn = dueOfSubj(x.id);
    return `<button type="button" class="srow pick-row ${x.id === sid ? 'cur' : ''}" data-act="subjpicked" data-id="${esc(x.id)}">
      <span class="srow-main"><i class="sdot big" style="--c:${x.color}"></i><span class="grow pk-n">${esc(x.name)}</span>
      <span class="pk-m">${dn ? `<b class="pk-d">今日 ${dn}</b>` : ''}<span>${n}問</span></span>${x.id === sid ? `<span class="pk-chk">${SVG.check}</span>` : '<span class="pk-chk"></span>'}</span></button>`;
  }).join('');
}

/* ---------- 学習カレンダー：期間の切替と前後移動 ---------- */
const HR = { m1: ['1か月', 5, 38], m3: ['3か月', 13, 20], m6: ['半年', 26, 13], y1: ['1年', 53, 10] };
let hRange = (() => { try { return HR[localStorage.getItem('sf_hr')] ? localStorage.getItem('sf_hr') : 'm3'; } catch (e) { return 'm3'; } })();
let hOff = 0;
function heatSpan() {
  const W = HR[hRange][1], dw = (new Date().getDay() + 6) % 7;
  const thisMon = addD(TD, -dw);
  const endMon = addD(thisMon, -hOff * W * 7);
  return { W, start: addD(endMon, -(W - 1) * 7), end: addD(endMon, 6) };
}
heatHtml = function (items) {
  const cnt = new Map();
  for (const it of items) for (const h of it.hist) cnt.set(h.d, (cnt.get(h.d) || 0) + 1);
  const { W, start } = heatSpan(), hc = HR[hRange][2], big = hRange === 'm1';
  let cells = '', heads = '', total = 0, days = 0, run = 0, best = 0, lastM = -1, nd2 = 0;
  for (let w = 0; w < W; w++) {
    const ws = addD(start, w * 7), m = +ws.slice(5, 7);
    heads += `<span>${hRange === 'm1' ? (m !== lastM ? `${m}/${+ws.slice(8)}` : `${+ws.slice(8)}`) : hRange === 'm3' ? (w % 2 === 0 ? (m !== lastM || w === 0 ? `${m}/${+ws.slice(8)}` : `${+ws.slice(8)}`) : '') : (m !== lastM ? `${m}月` : '')}</span>`;
    lastM = m;
    for (let k = 0; k < 7; k++) {
      const iso = addD(ws, k);
      if (iso > TD) { cells += `<i class="hx">${big ? `<em>${+iso.slice(8)}</em>` : ''}</i>`; continue; }
      const n = cnt.get(iso) || 0;
      nd2++;
      total += n;
      if (n) { days++; run++; best = Math.max(best, run); } else run = 0;
      const l = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4;
      cells += `<i class="h${l}${iso === TD ? ' ht' : ''}" data-tip="${md(iso)}（${DN[dow(iso)]}）${n}回" tabindex="0">${big ? `<em>${+iso.slice(8)}</em>${n ? `<b>${n}</b>` : ''}` : ''}</i>`;
    }
  }
  const dl = ['月', '', '水', '', '金', '', '日'].map(x => `<span>${x}</span>`).join('');
  return `<div class="hm-sum"><div class="stat"><b>${total}</b><span>解いた回数</span></div><div class="stat"><b>${days}<small>/${nd2}</small></b><span>学習した日</span></div><div class="stat"><b>${best}</b><span>最長連続（日）</span></div><div class="stat"><b>${nd2 ? (total / nd2).toFixed(1) : '0'}</b><span>1日平均</span></div></div>
  <div class="hm-box ${big ? 'big' : ''}" style="--hc:${hc}px">
   <div class="hm-dl">${dl}</div>
   <div class="hm-wrap" id="hmWrap"><div class="hm-m" style="grid-template-columns:repeat(${W},var(--hc))">${heads}</div><div class="hm" style="grid-template-columns:repeat(${W},var(--hc))">${cells}</div></div>
  </div>
  <div class="hm-leg">少<i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i>多</div>`;
};
function rHeatCtl() {
  $('#hmRng').innerHTML = Object.entries(HR).map(([k, v]) => `<button type="button" class="${k === hRange ? 'on' : ''}" data-act="hrange" data-id="${k}">${v[0]}</button>`).join('');
  const { start, end } = heatSpan();
  const e2 = end > TD ? TD : end;
  $('#hmNav').innerHTML = `<button type="button" class="ib" data-act="hshift" data-id="1" aria-label="前の期間">${SVG.up.replace('m18 15-6-6-6 6', 'm15 18-6-6 6-6')}</button>
    <b>${start.slice(0, 4) !== e2.slice(0, 4) ? `${start.slice(0, 4)}/${md(start)} 〜 ${e2.slice(0, 4)}/${md(e2)}` : `${md(start)} 〜 ${md(e2)}`}</b>
    <button type="button" class="ib" data-act="hshift" data-id="-1" aria-label="次の期間" ${hOff === 0 ? 'disabled' : ''}>${SVG.up.replace('m18 15-6-6-6 6', 'm9 18 6-6-6-6')}</button>`;
  requestAnimationFrame(() => syncAllPills($('#v-ana')));
}

/* ---------- 使い方ガイド ---------- */
const GI = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
function guideSections() {
  const iv = IV();
  const ivRow = (st, a, b2, c) => `<tr><th>${st}</th><td>${a}</td><td>${b2}</td><td>${c}</td></tr>`;
  const up = (d, n) => `${d}<small>段階${n}へ</small>`, down = (d, n) => `${d}<small>段階${n}へ</small>`;
  return [
    ['about', '#3b6ef5', GI('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>'), 'このアプリでできること', `
      <p>問題ごとに「いつ復習すればいいか」を自動で管理するアプリです。解いた結果を <b>A・B・C</b> で記録するだけで次の復習日が決まり、その日になると「今日の復習」に並びます。</p>
      <ul><li>忘れかけた頃に復習するので、少ない回数でしっかり定着します</li><li>試験日までのペースや、苦手な問題がひと目でわかります</li><li>データは自動で保存され、毎日バックアップされます</li></ul>`],
    ['daily', '#10b981', GI('<path d="m5 12 4 4L19 6"/>'), '毎日の使い方（3ステップ）', `
      <ol class="g-steps"><li><b>ホームを開く</b><span>「今日の復習」に、今日やる問題が並んでいます。</span></li>
      <li><b>解いて A・B・C を押す</b><span>A＝できた、B＝あいまい、C＝できない。ボタンの下に次回の日付が出ています。</span></li>
      <li><b>終わったら閉じるだけ</b><span>やり残した問題は、翌日に自動で繰り越されます。</span></li></ol>
      <p class="g-tip">押し間違えたら、すぐに出る「元に戻す」か、右上の ↶ ボタンから取り消せます。</p>`],
    ['abc', '#f59e0b', GI('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/>'), 'A・B・Cと復習のタイミング', `
      <p>初回の次の日に1回復習し、そのあとは A・B なら${nd(iv.s2)}に復習します。A を続けるほど間隔が広がり、B は段階そのままで${nd(iv.s2)}、C は段階を1つ下げて${nd(iv.c)}にもう一度です。</p>
      <div class="g-tblw"><table class="g-tbl"><tr><th>今の段階</th><td class="ga">A<small>できた</small></td><td class="gb2">B<small>あいまい</small></td><td class="gc">C<small>できない</small></td></tr>
      ${ivRow('はじめて', `${nd(iv.s1)}`, `${nd(iv.s1)}`, `${nd(iv.s1)}`)}
      ${ivRow('段階1', up(nd(iv.s2), 2), up(nd(iv.s2), 2), nd(iv.c))}
      ${ivRow('段階2', up(nd(iv.s3), 3), nd(iv.s2), down(nd(iv.c), 1))}
      ${ivRow('段階3', up(nd(iv.s4), 4), nd(iv.s2), down(nd(iv.c), 2))}
      ${ivRow('段階4', up(nd(iv.s5), 5), nd(iv.s2), down(nd(iv.c), 3))}
      ${ivRow('段階5', `${nd(iv.s5)}<small>そのまま</small>`, nd(iv.s2), down(nd(iv.c), 4))}</table></div>
      <p class="g-tip">間隔は「設定 → 3. 復習間隔」で変えられます。変えると、全問題の次回日が計算し直されます。もう復習しなくてよい問題は「完了」にすると一覧から外れます。</p>`],
    ['add', '#3b82f6', GI('<path d="M12 5v14M5 12h14"/>'), '問題を追加する', `
      <ul><li><b>右下の ＋ ボタン</b>から、どの画面でも追加できます。</li>
      <li><b>1問ずつ</b>：名前（例：問3、二次関数の最大・最小）を入れて「追加する」。続けて追加すると、番号が自動で1つ進みます。</li>
      <li><b>連番一括</b>：「例題1〜例題25」のように、最大300問をまとめて登録できます。</li>
      <li><b>初回評価</b>：もう解いた問題なら A・B・C を、まだなら「未実施」を選びます。未実施の問題は、最初に A・B・C を付けた日から復習が始まります。</li>
      <li><b>メモ・ミス原因</b>：「計算ミス」「知識不足」などのタグを付けておくと、分析で苦手の傾向がわかります。</li></ul>`],
    ['tap', '#6366f1', GI('<path d="M9 11V6a2 2 0 0 1 4 0v5"/><path d="M13 9a2 2 0 0 1 4 0v4a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2.5-3.5a1.6 1.6 0 0 1 2.5-2L9 14"/>'), '問題をタップ・長押ししたとき', `
      <ul><li><b>タップ</b>：下から半分の画面が出て、評価・次回日の変更・完了・明日へ送るがすぐできます。</li>
      <li><b>上へ引き上げる</b>か「すべて編集する」：名前・科目・メモ・実施履歴・段階まで変えられます。</li>
      <li><b>A・B・C を長押し</b>：「完了にする」「明日へ送る」などのメニューが出ます。</li>
      <li><b>右上の「…」</b>：同じメニューを開きます。</li>
      <li><b>スワイプ</b>（追加機能）：右で完了、左で明日へ。</li></ul>`],
    ['rev', '#0e9cad', GI('<path d="M4 6h16M4 12h10M4 18h6"/>'), '進捗表の使い方', `
      <ul><li><b>科目の切り替え</b>：4科目まではボタンで、5科目以上は科目名をタップして一覧から選びます。</li>
      <li><b>絞り込み</b>：「すべて／今日／B・C／完了」で表示を切り替えます。右の調整ボタンから、<b>並び順</b>の変更や、ボタンの追加・名前変更・並べ替えができます。</li>
      <li><b>検索</b>：問題名やメモの言葉で探せます。</li>
      <li><b>明日へ送る</b>：今日やる問題を、まとめて1日うしろへずらします。押すと確認が出ます（「次回から確認せずに送る」にチェックするか、設定の「テーマ・表示項目」でオフにできます）。</li>
      <li><b>並べ替え</b>（追加機能）：カードの＝を長押しして動かします（並び順が「登録順」のとき）。</li>
      <li><b>表表示・PDF</b>（追加機能）：一覧表で見たり、A4で出力したりできます。</li></ul>`],
    ['subj', '#e0663a', GI('<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'), '科目を管理する', `
      <ul><li>進捗表の科目ボタンの端（✎）か「設定 → 1. 科目・単元」から開きます。</li>
      <li><b>追加・名前の変更</b>：名前はそのまま書き換えられます。</li>
      <li><b>色</b>：左の丸をタップすると、12色から選べます。</li>
      <li><b>並べ替え</b>：左の＝を長押しして上下に動かします。</li>
      <li><b>削除</b>：その科目の問題も一緒に消えます。間違えたときは「元に戻す」で戻せます。</li></ul>`],
    ['goal', '#e5385a', GI('<path d="M5 3v18"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>'), '目標と試験', `
      <ul><li>「設定 → 2. 目標」で試験名・試験日・<b>重要度</b>を登録します。</li>
      <li><b>本命</b>：ホームで一番大きく表示され、定着度・ペース・「間に合うか」の判定まで出ます。</li>
      <li><b>重要</b>：定着度とペースまで表示します。<b>ふつう</b>：日付と残り日数だけを小さく表示します。</li>
      <li>日付が近い順ではなく、<b>重要度が高い順</b>に並びます。重要度は一覧からいつでも変えられます。</li>
      <li><b>ペース</b>：まだ完了していない問題を試験日までに一巡するための、1日あたりの問題数です。</li>
      <li><b>1日の目標</b>：毎日解く問題数を決めると、ホームで進み具合がわかります。</li></ul>`],
    ['sch', '#ef4444', GI('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), '予定表', `
      <ul><li><b>週間予定</b>：曜日ごとの決まった勉強時間（例：月曜19:30〜 過去問）を登録します。今日の分はホームにも出ます。</li>
      <li><b>月間予定</b>：テストや締切などの日付つきの予定です。カレンダーの「済」はその日に解いた回数、「復」はその日の復習予定数です。</li>
      <li><b>年間予定</b>：月ごとの目標（例：10月 テキスト1周）を置いておけます。</li></ul>`],
    ['ana', '#10b981', GI('<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>'), '分析の見方（追加機能）', `
      <ul><li><b>問題数・定着度・できた率・1日平均</b>：全体の状態をひと目で。</li>
      <li><b>学習カレンダー</b>：色が濃い日ほどたくさん解いた日です。1か月・3か月・半年・1年で切り替え、‹ › で過去の期間も見られます。マスをタップすると回数が出ます。</li>
      <li><b>これからの復習予定</b>：今後14日間に何問来るか。多い日の前に少し進めておくと楽になります。</li>
      <li><b>「できた」の割合</b>：週ごとのAの割合。上がっていれば定着が進んでいます。</li>
      <li><b>定着の段階</b>・<b>ミス原因</b>・<b>Cが多い問題</b>・<b>よく勉強する曜日</b>・<b>科目別の進み具合</b>も確認できます。上の科目ボタンで科目ごとに絞れます。</li></ul>`],
    ['pdf', '#64748b', GI('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>'), 'PDF・印刷（追加機能）', `
      <ul><li><b>進捗表</b>：実施日と評価を1〜20回分の表で。</li><li><b>問題リスト</b>：チェック欄とメモ欄つき。解き直し用に。</li>
      <li><b>今日の復習シート</b>：今日やる問題だけを1枚に。紙で解いてA・B・Cに○をつけ、あとでアプリに記録します。</li>
      <li><b>学習レポート</b>：科目ごとの進み具合と苦手な問題のまとめ。</li></ul>
      <p class="g-tip">開くと、前回使った形式と用紙の向きが自動で選ばれます。よく使う形式は「既定にする」で既定にできます。</p>`],
    ['data', '#4f46e5', GI('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>'), 'データを守る・同期する', `
      <ul><li><b>自動バックアップ</b>：毎日その日の最初の状態を端末に保存します（14日分）。「設定 → 4」から好きな日に戻せます。</li>
      <li><b>今すぐバックアップ</b>：写真も含めた全データを1つのファイルに保存します。機種変更のときにも使えます。</li>
      <li><b>同期</b>：Claudeで開いているときはClaudeのアカウントに、自分で公開したHTML版ではFirebaseに自動で保存され、スマホとPCで同じデータが使えます（写真は各端末に保存）。</li>
      <li><b>CSV</b>：表計算ソフトで開ける形式で保存・読み込みできます。</li>
      <li><b>アカウント</b>：資格ごと・家族ごとなどにデータを分けられます。</li></ul>`],
    ['feat', '#2f5fe0', GI('<path d="M12 5v14M5 12h14"/>'), '機能を追加する', `
      <p>よく使う機能ははじめから入っています。そのほかは「設定 → 機能を追加」か、ホームの一番下からオンにできます。オフにしてもデータは消えません。</p>
      <ul><li><b>標準</b>：予定表・試験日カウントダウン・1日の目標・連続日数・メモ・連番追加・明日へ送る・元に戻す</li>
      <li><b>追加</b>：分析・表とPDF・タイマー・写真・週間比較・やることメモ・ふり返り・たまった時の提案・スワイプ・並べ替え・卒業のお祝い・振動</li></ul>`],
    ['faq', '#d9467f', GI('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4"/><path d="M12 16.8v.1"/>'), '困ったとき（よくある質問）', `
      <dl class="g-faq">
       <dt>間違えて記録してしまった</dt><dd>すぐ出る「元に戻す」か、右上の ↶ から最近10件の操作を取り消せます。問題の「すべて編集」から実施履歴を直接直すこともできます。</dd>
       <dt>復習がたまってしまった</dt><dd>「機能を追加 → たまった時の提案」をオンにすると、20問に絞ったり、数日に分けて配り直したりできます。「明日へ送る」でまとめてずらすこともできます。</dd>
       <dt>データが消えないか心配</dt><dd>毎日の自動バックアップに加え、「今すぐバックアップ」でファイルにも残せます。同期を使えば、端末が壊れても別の端末から続けられます。</dd>
       <dt>スマホとPCで同じデータを使いたい</dt><dd>同じClaudeアカウントでこのページを開けば自動で同期されます。HTML版はFirebaseの設定が必要です（「設定 → 4」）。</dd>
       <dt>通知が来ない</dt><dd>通知はHTML版をホーム画面に追加したときに使えます。Claude上では通知は使えません。</dd>
       <dt>サンプルを消したい・もう一度見たい</dt><dd>「設定 → 4」の「サンプルを消して空から始める」「サンプル用アカウントを作って試す」から行えます。</dd>
       <dt>文字が小さい・大きい</dt><dd>「設定 → 5. テーマ・表示項目」の「文字の大きさ」で4段階から選べます。</dd>
      </dl>`]
  ];
}
let gdOpen = 'daily';
/* 説明の文には出てこない、同じ意味の言葉。検索だけに使う */
const GD_ALSO = {
  daily: ' やり方 はじめ方 取り消す 元に戻す',
  abc: ' 忘れた 間隔 次回 評価',
  add: ' 登録 章 カード',
  rev: ' 並び替え 順番 検索 一覧 消す 削除',
  time: ' タイマー ストップウォッチ アラーム 計る 消す 削除',
  ana: ' グラフ 分析 統計',
  sch: ' カレンダー スケジュール 消す 削除',
  goal: ' カウントダウン ストリーク',
  data: ' 復元 消えた 引っ越し 機種変'
};
rGd = function () {
  const q = ($('#gdQ') && $('#gdQ').value.trim()) || '', words = findText(q).split(/\s+/).filter(Boolean);
  const secs = guideSections();
  const hit = t => { const x = findText(t); return words.every(w => x.includes(w)); }; // 進捗表の検索と同じく、かな・カナ・全角を同じに扱う
  const list = secs.filter(([id, , , t, body]) => hit(t + body.replace(/<[^>]+>/g, '') + (GD_ALSO[id] || '')));
  const own = S.guide.filter(g => hit(g.t + g.d));
  $('#gdList').innerHTML = (list.length ? list.map(([id, c, ic, t, body]) => `<details class="gsec" data-gid="${id}" ${(q || gdOpen === id) ? 'open' : ''}><summary><span class="g-ic" style="background:${c}">${ic}</span><span class="g-t">${t}</span><svg class="ic chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="g-body">${body}</div></details>`).join('')
    : `<div class="empty">「${esc(q)}」に当てはまる説明は見つかりませんでした</div>`) +
    (own.length ? `<div class="ios-head" style="margin-top:14px">自分のメモ</div>` + own.map(g => `<details class="gsec"><summary><span class="g-ic" style="background:#a1a1aa">${SVG.edit}</span><span class="g-t">${esc(g.t)}</span><svg class="ic chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="g-body" style="white-space:pre-line">${esc(g.d)}<div style="margin-top:10px"><button class="btn sm danger" data-act="gdel" data-id="${esc(g.id)}">このメモを削除</button></div></div></details>`).join('') : '');
};
$('#gdQ').addEventListener('input', () => rGd());
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('gsec') && d.open && d.dataset.gid) gdOpen = d.dataset.gid; }, true);

Object.assign(A, {
  subjpick: () => { rSubjPick(); openD('dSubjPick'); },
  subjpicked: id => { closeD('dSubjPick'); A.sub(id); },
  hrange: id => { hRange = id; hOff = 0; try { localStorage.setItem('sf_hr', id); } catch (e) {} rAna(); },
  hshift: id => { hOff = Math.max(0, hOff + (+id)); rAna(); animateSoftSwap($('#anaHeat'), +id > 0 ? -1 : 1); }
});
{ const _ss = A.subjsheet; A.subjsheet = () => { if ($('#dSubjPick').open) closeD('dSubjPick'); _ss(); }; }

/* ---------- v13: 明日へ送る（確認） ---------- */
function restTargets() {
  return tab === 'rev'
    ? S.items.filter(i => i.sid === sid && isDue(i))
    : S.items.filter(isDue);
}
function openRestConfirm(targets) {
  const tmr = addD(TD, 1);
  const subjName = tab === 'rev' ? ((S.subj.find(x => x.id === sid) || {}).name || '') : '';
  const scope = subjName ? `「${esc(subjName)}」の` : 'すべての科目の';
  $('#restMsg').innerHTML = `${scope}今日やる問題 <b>${targets.length}</b>問を、明日 <b style="font-size:inherit">${md(tmr)}（${'日月火水木金土'[new Date(tmr + 'T00:00').getDay()]}）</b> にまとめて回します。`;
  const sub = id => S.subj.find(x => x.id === id);
  const show = targets.slice(0, 5);
  $('#restList').innerHTML = show.map(i => { const sj = sub(i.sid); return `<li>${sj ? `<span class="sdot" style="--c:${esc(sj.color || 'var(--ac)')}"></span>` : ''}<span>${esc(i.label || i.name || '')}</span></li>`; }).join('') + (targets.length > show.length ? `<li class="more">ほか ${targets.length - show.length}問</li>` : '');
  $('#restSkip').checked = false;
  $('#restGo').textContent = `${targets.length}問を明日へ送る`;
  openD('dRest');
}
A.restcfm = () => { R.restNoAsk = !R.restNoAsk; saveLocal(); syncRestSw(); toast(R.restNoAsk ? '次から確認せずに送ります' : '送る前に確認します'); };
function syncRestSw() { const b = $('#restCfmSw'); if (b) { b.classList.toggle('on', !R.restNoAsk); b.setAttribute('aria-checked', String(!R.restNoAsk)); } }

/* ---------- v13: スクロールしても消えないヒント ---------- */
let tipEl = null, tipSel = '', tipRaf = 0, tipIv = 0;
function tipFind(sel) {
  const els = [...document.querySelectorAll(sel)].filter(x => x.getClientRects().length && x.getBoundingClientRect().width);
  const top0 = tipTop0(), bot0 = tipBot0();
  return els.find(x => { const r = x.getBoundingClientRect(); return r.top > top0 && r.bottom < bot0; }) || null;
}
function tipTop0() { const h = $('#hdr'); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; }
function tipBot0() { const n = $('#bnav'); const r = n && n.getClientRects().length ? n.getBoundingClientRect() : null; return r && r.height ? r.top : innerHeight; }
function placeTip() {
  tipRaf = 0;
  const box = $('#tipBox');
  if (!tipOn) { box.hidden = true; return; }
  if (!tipEl || !tipEl.isConnected || !tipEl.getClientRects().length) {
    const cands = [...document.querySelectorAll(tipSel)].filter(x => x.getClientRects().length);
    const ly = tipEl && tipEl._lastY != null ? tipEl._lastY : 0;
    const alt = cands.sort((p, q) => Math.abs(p.getBoundingClientRect().top - ly) - Math.abs(q.getBoundingClientRect().top - ly))[0];
    if (!alt) { box.hidden = true; tipOn = null; tipEl = null; stopTipLoop(); scheduleTip(); return; }
    tipEl = alt;
  }
  if (document.querySelector('dialog[open]')) { box.hidden = true; return; }
  if (box.hidden) box.hidden = false;
  const fz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1;
  const r = tipEl.getBoundingClientRect(), top0 = tipTop0(), bot0 = tipBot0();
  tipEl._lastY = r.top;
  const bw = Math.min(300, innerWidth - 32);
  const left = Math.max(16, Math.min(innerWidth - bw - 16, r.left + r.width / 2 - bw / 2));
  box.style.width = (bw / fz) + 'px';
  box.style.left = (left / fz) + 'px';
  box.style.setProperty('--ax', `${Math.max(18, Math.min(bw - 18, r.left + r.width / 2 - left)) / fz}px`);
  const t = box.querySelector('.tip-t');
  const bh = box.getBoundingClientRect().height;
  let mode;
  if (r.bottom < top0 + 4) mode = 'up';
  else if (r.top > bot0 - 4) mode = 'down';
  else mode = r.top - top0 > bh + 24 ? 'above' : (bot0 - r.bottom > bh + 24 ? 'below' : (r.top < (top0 + bot0) / 2 ? 'below' : 'above'));
  box.classList.toggle('dock', mode === 'up' || mode === 'down');
  box.classList.toggle('below', mode === 'below' || mode === 'up');
  box.classList.toggle('above', mode === 'above' || mode === 'down');
  if (t) t.dataset.dir = mode === 'up' ? 'タップで上の場所へ ↑' : mode === 'down' ? 'タップで下の場所へ ↓' : '';
  if (mode === 'up') { box.style.top = (top0 + 12) / fz + 'px'; box.style.bottom = ''; }
  else if (mode === 'down') { box.style.top = ''; box.style.bottom = (innerHeight - bot0 + 12) / fz + 'px'; }
  else if (mode === 'below') { box.style.top = Math.min(r.bottom + 12, bot0 - bh - 8) / fz + 'px'; box.style.bottom = ''; }
  else { box.style.top = ''; box.style.bottom = (innerHeight - Math.max(r.top - 12, top0 + bh + 8)) / fz + 'px'; }
}
function reqPlaceTip() { if (!tipRaf) tipRaf = requestAnimationFrame(placeTip); }
function stopTipLoop() { clearInterval(tipIv); tipIv = 0; }
showTip = function () {
  if (tipOn || !R.onbDone || document.querySelector('dialog[open]')) return;
  // お知らせが出ている間は待つ（吹き出しとお知らせが重ならないように）
  { const ts = $('#toast'); if (ts && !ts.hidden) { clearTimeout(tipT); tipT = setTimeout(showTip, 1200); return; } }
  R.firstDay = R.firstDay || TD;
  if (dd(R.firstDay, TD) > 7) return;
  const seen = R.tipsSeen || {};
  for (const [id, sel, txt] of TIPS) {
    if (seen[id]) continue;
    const el = tipFind(sel);
    if (!el) continue;
    const box = $('#tipBox');
    const left = TIPS.filter(x => !seen[x[0]]).length;
    box.innerHTML = `<div class="tip-t" data-dir="">${txt}</div>${left > 1 ? '<button type="button" class="tip-skip">すべて閉じる</button>' : ''}<button type="button" class="tip-ok">OK</button>`;
    box.className = left > 1 ? 'has-skip' : '';
    box.hidden = false;
    tipOn = id; tipEl = el; tipSel = sel;
    placeTip();
    stopTipLoop(); tipIv = setInterval(reqPlaceTip, 400);
    return;
  }
};
hideTip = function (all) {
  if (!tipOn) return;
  const add = { [tipOn]: 1 };
  if (all === true) TIPS.forEach(x => { add[x[0]] = 1; });
  R.tipsSeen = Object.assign({}, R.tipsSeen, add);
  saveLocal();
  tipOn = null; tipEl = null; stopTipLoop();
  $('#tipBox').hidden = true;
  if (all !== true) scheduleTip();
};
function tipUiInit() {
  const nb = $('#tipBox');
  nb.addEventListener('click', e => {
    if (e.target.closest('.tip-skip')) { hideTip(true); toast('ヒントをすべて閉じました（設定 → テーマ・表示項目 から再表示できます）'); return; }
    if (e.target.closest('.tip-ok')) { hideTip(); return; }
    if (nb.classList.contains('dock') && tipEl) { tipEl.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }); }
  });
  document.addEventListener('pointerdown', e => {
    if (tipOn && tipEl && tipEl.contains(e.target)) setTimeout(() => hideTip(), 0);
  }, true);
  scr.addEventListener('scroll', () => { if (tipOn) reqPlaceTip(); else if (R.onbDone) scheduleTip(); }, { passive: true });
  addEventListener('resize', () => { if (tipOn) reqPlaceTip(); });
}

/* ---------- 勉強時間（計測・タイマー・ポモドーロ・手入力・分析） ----------
   v36: 下メニューの「時間」の画面を足した。
   ・計測中かどうかは、この端末にだけ置く（ST_KEY）。アプリを閉じても続く
   ・記録（S.study）は 日付 d・科目 sid・分 min・メモ t に、始めた時刻 st（"HH:MM"）と計り方 k（sw/cd/pomo）を足した。前からの記録はそのまま使える
   ・1日の目標は S.stGoal（分）、ポモドーロの長さや音は S.stOpt */
const ST_KEY = 'sf_study_run', TM_KEY = 'sf_time_ui';
const fmtMin = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}時間${r}分` : `${h}時間`) : `${r}分`; };
const fmtClock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };
const fmtHM = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const studySum = list => list.reduce((a, x) => a + x.min, 0);
const ST_DEF = { pf: 25, pb: 5, pl: 15, pn: 4, snd: true, wake: false, tone: 'bell' };
const stOpt = () => Object.assign({}, ST_DEF, S.stOpt || {});
// その日の勉強時間の目標（分）。土・日は休日の目標（S.stGoalWe）、それ以外は平日の目標（S.stGoal）
const isWeDay = d => { const w = dow(d || TD); return w === 0 || w === 6; };
const stGoalWd = () => Math.max(0, Math.round(+S.stGoal || 0));
const stGoalWe = () => (S.stGoalWe != null ? Math.max(0, Math.round(+S.stGoalWe || 0)) : stGoalWd());
const stGoal = d => (isWeDay(d) ? stGoalWe() : stGoalWd());
const goalNote = () => { const a = stGoalWd(), b = stGoalWe(); return a === b ? '点線は1日の目標です。' : `点線は平日の目標（${a ? fmtMin(a) : 'なし'}）です。休日（土日）の目標は${b ? fmtMin(b) : 'なし'}です。`; };
const dayLbl = d => { const p = d.split('-'); return `${+p[1]}月${+p[2]}日(${DN[dow(d)]})`; };
const TM_C = 2 * Math.PI * 104;
const TM_UI0 = { mode: 'sw', sid: '', memo: '', cd: 25, step: 1, tk: 'cd' };
let tmUi = (() => { try { return Object.assign({}, TM_UI0, JSON.parse(localStorage.getItem(TM_KEY) || '{}')); } catch (e) { return { ...TM_UI0 }; } })();
if (!['man', 'sw', 'cd', 'pomo'].includes(tmUi.mode)) tmUi.mode = 'sw';
tmUi.step = +tmUi.step === 5 ? 5 : 1;
tmUi.tk = tmUi.tk === 'pomo' ? 'pomo' : 'cd';
tmUi.cd = Math.max(1, Math.min(599, Math.round(+tmUi.cd || 25)));
tmUi.memo = String(tmUi.memo || '').slice(0, 60);
function tmUiSave() { try { localStorage.setItem(TM_KEY, JSON.stringify(tmUi)); } catch (e) {} }
let tmWk = 0, tmLogN = 14, tmSig = '', stEdId = null, tmAC = null, tmWL = null, tmFlash = '';
const tmSid = () => (S.subj.some(s => s.id === tmUi.sid) ? tmUi.sid : (tmUi.sid = S.subj.some(s => s.id === sid) ? sid : S.subj[0].id));
const tmDigits = s => [...s].map(ch => `<span class="${ch === ':' ? 'c' : 'd'}">${ch}</span>`).join('');

/* 計測中の状態：{ pid, sid, st 始めた時刻, mode, acc たまった時間, seg いま動いている区間の始まり（止めている間は 0）, dur 目標の長さ, memo,
   ph ポモドーロの段階（f 集中／b 休けい／w 次を待つ）, round 何回目, bst・bdur 休けいの始まりと長さ } 時間はすべてミリ秒 */
function stRun() {
  try {
    const r = JSON.parse(localStorage.getItem(ST_KEY) || 'null');
    if (!r || r.pid !== R.active || !(+r.st > 0)) return null;
    if (!r.mode) { r.mode = 'sw'; r.acc = 0; r.seg = +r.st; } // 前の版の形（始めた時刻だけ）
    return r;
  } catch (e) { return null; }
}
/* ほかのアカウントで計測中の時は、その名前。計測は1つしか置けないので、上書きして消さないため */
function runElse() {
  try {
    const r = JSON.parse(localStorage.getItem(ST_KEY) || 'null'), o = r && +r.st > 0 && r.pid !== R.active && R.profiles.find(x => x.id === r.pid);
    return o ? o.name : '';
  } catch (e) { return ''; }
}
function stSetRun(r) { try { if (r) localStorage.setItem(ST_KEY, JSON.stringify(r)); else localStorage.removeItem(ST_KEY); } catch (e) {} }
const runMs = (r, now = Date.now()) => (r.acc || 0) + (r.seg ? Math.max(0, now - r.seg) : 0);
const tmResting = r => r.mode === 'pomo' && (r.ph === 'b' || r.ph === 'w');
function tmView(r, now) {
  if (r.mode === 'pomo' && r.ph === 'b') { const rem = Math.max(0, r.bst + r.bdur - now); return { clock: fmtClock(Math.ceil(rem / 1000)), frac: r.bdur ? rem / r.bdur : 0 }; }
  if (r.mode === 'pomo' && r.ph === 'w') return { clock: '0:00', frac: 0 };
  const el = runMs(r, now);
  if (r.mode === 'sw') return { clock: fmtClock(Math.floor(el / 1000)), frac: (el % 3600000) / 3600000 };
  const rem = Math.max(0, r.dur - el);
  return { clock: fmtClock(Math.ceil(rem / 1000)), frac: r.dur ? rem / r.dur : 0 };
}
function tmStateLbl(r) {
  if (r.mode === 'pomo' && r.ph === 'b') return '休けい中';
  if (r.mode === 'pomo' && r.ph === 'w') return '休けいおわり';
  if (!r.seg) return '一時停止中';
  return r.mode === 'sw' ? '計測中' : r.mode === 'cd' ? 'タイマー中' : `集中 ${r.round || 1}回目`;
}

/* 音・ふるえ・通知・画面を消さない */
function tmAudio() { try { tmAC = tmAC || new (window.AudioContext || window.webkitAudioContext)(); if (tmAC.state === 'suspended') tmAC.resume(); } catch (e) {} }
/* v39: 終わりの音は、外から持ってきた効果音（Mixkit の無料の効果音）。前の「ピッピッ」という作った音はやめた。
   音のデータは、ページの中の <script type="text/plain" id="snd-名前"> に base64（文字に直した形）で入っている。
   鳴らす時に一度だけ読みこんで覚えておく。種類は S.stOpt.tone */
const TM_SNDS = [['bell', '低い鐘'], ['echo', '響くベル'], ['ding', 'ピンポン'], ['marimba', 'マリンバ'], ['digital', 'デジタル時計']];
const tmSndBuf = {};
let tmSndSrc = null, tmSndT = 0;
const tmSndId = () => { const k = stOpt().tone; return TM_SNDS.some(x => x[0] === k) ? k : 'bell'; };
async function tmSndLoad(id) {
  if (tmSndBuf[id]) return tmSndBuf[id];
  const el = document.getElementById('snd-' + id);
  if (!el || !tmAC) return null;
  const bin = atob(el.textContent.replace(/\s+/g, '')), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const buf = await new Promise((ok, ng) => tmAC.decodeAudioData(u.buffer, ok, ng));
  tmSndBuf[id] = buf;
  return buf;
}
function tmSndStop() {
  clearTimeout(tmSndT);
  const s = tmSndSrc;
  tmSndSrc = null;
  if (s) { try { s.stop(); } catch (e) {} }
}
/* sec 秒たつまでくり返して鳴らす。0 なら1回だけ（ためしに鳴らす時） */
async function tmSndPlay(id, sec) {
  tmAudio();
  tmSndStop();
  if (!tmAC) return;
  try {
    const buf = await tmSndLoad(id);
    if (!buf) return;
    tmSndStop();
    const src = tmAC.createBufferSource(), g = tmAC.createGain();
    src.buffer = buf;
    src.loop = sec > 0;
    src._loop = sec > 0;
    g.gain.value = 0.9;
    src.connect(g);
    g.connect(tmAC.destination);
    src.onended = () => { if (tmSndSrc === src) tmSndSrc = null; };
    src.start();
    tmSndSrc = src;
    if (sec > 0) tmSndT = setTimeout(tmSndStop, sec * 1000);
  } catch (e) {}
}
function tmBeep() { if (stOpt().snd) tmSndPlay(tmSndId(), 20); }
/* くり返して鳴っている間は、画面のどこかを押すと止まる */
document.addEventListener('pointerdown', () => { if (tmSndSrc && tmSndSrc._loop) tmSndStop(); }, true);
Object.assign(A, {
  tmtone: id => {
    if (!TM_SNDS.some(x => x[0] === id)) return;
    S.stOpt = { ...stOpt(), tone: id };
    commit();
    rTmSet();
    tmSndPlay(id, 0);
  }
});
async function tmWake(on) {
  try {
    if (on) {
      if (!stOpt().wake || !('wakeLock' in navigator) || document.hidden || tmWL) return;
      tmWL = await navigator.wakeLock.request('screen');
      tmWL.addEventListener('release', () => { tmWL = null; });
    } else if (tmWL) { const w = tmWL; tmWL = null; await w.release(); }
  } catch (e) { tmWL = null; }
}
function tmAlert(title, body) {
  tmBeep();
  try { if (S.feat.haptic !== false && navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) {}
  if (document.hidden) showNotif(title, body, 'time').catch(() => {});
  notice(title, body, 'time');
}

/* 計った時間を記録に足す（1分未満は足さない）。日付は始めた日 */
function tmRec(r, ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return null;
  const d0 = isoOf(new Date(r.st)), t0 = today();
  const e = { id: uid('m'), d: isISO(d0) && d0 <= t0 ? d0 : t0, sid: S.subj.some(s => s.id === r.sid) ? r.sid : S.subj[0].id, min: Math.min(1440, min), t: String(r.memo || '').trim().slice(0, 60), st: fmtHM(r.st), k: r.mode };
  S.study = S.study || [];
  S.study.push(e);
  tmFlash = e.id;
  return e;
}
/* 時間が来ていたら次へ進める（タイマーの終わり・集中の終わり・休けいの終わり）。進めたら true */
function tmCheck() {
  const r = stRun();
  if (!r) return false;
  const now = Date.now(), o = stOpt();
  if (r.seg && r.dur && (r.mode === 'cd' || (r.mode === 'pomo' && r.ph === 'f')) && runMs(r, now) >= r.dur) {
    const endAt = r.seg + r.dur - (r.acc || 0), e = tmRec(r, r.dur), nm = sub(r.sid).name;
    if (r.mode === 'cd') {
      stSetRun(null);
      tmWake(false);
      tmAlert('タイマーが終わりました。', e ? `${nm} ${fmtMin(e.min)}を記録しました` : '');
    } else {
      const long = (r.round || 1) % o.pn === 0, bm = long ? o.pl : o.pb;
      r.ph = 'b'; r.bst = endAt; r.bdur = bm * 60000; r.acc = 0; r.seg = 0;
      stSetRun(r);
      tmAlert(`集中 ${r.round || 1}回目が終わりました。`, `${fmtMin(bm)}${long ? '、長めに' : ''}休みましょう`);
    }
    commit();
    return true;
  }
  if (r.mode === 'pomo' && r.ph === 'b' && now >= r.bst + r.bdur) {
    r.ph = 'w';
    stSetRun(r);
    tmAlert('休けいが終わりました。', '次の集中を始められます');
    render();
    return true;
  }
  return false;
}
/* 0.5秒ごと：時計と輪だけを書きかえる（画面は作り直さない） */
function tmPaint() {
  const r = stRun();
  for (const el of [$('#m-tab-time'), $('#tab-btn-time')]) if (el) el.classList.toggle('tm-on', !!r);
  if (!r) return;
  if (tmCheck()) return;
  const v = tmView(r, Date.now());
  const c = $('#tmClock');
  if (c && c.dataset.v !== v.clock) { c.dataset.v = v.clock; c.innerHTML = tmDigits(v.clock); c.classList.toggle('long', v.clock.length > 5); }
  const a = $('#tmArc');
  if (a) a.style.strokeDashoffset = (TM_C * (1 - v.frac)).toFixed(1);
  const h = $('#stClock');
  if (h && h.textContent !== v.clock) h.textContent = v.clock;
}
function tmStart(useInput) {
  if (stRun()) { render(); return; }
  const els = runElse();
  if (els) { toast(`アカウント「${els}」で計測中です。先にそちらを終わらせてください`); return; }
  const now = Date.now(), o = stOpt(), m = tmUi.mode === 'man' ? 'sw' : tmUi.mode, el = $('#tmMemo');
  if (m === 'cd' && WH.cd.v < 1) { toast('タイマーの長さを、1分以上にしてください'); return; }
  if (useInput && el) tmUi.memo = el.value;
  const r = { pid: R.active, sid: tmSid(), st: now, mode: m, acc: 0, seg: now, memo: String(tmUi.memo || '').trim().slice(0, 60) };
  if (m === 'cd') r.dur = WH.cd.v * 60000;
  if (m === 'pomo') { r.dur = o.pf * 60000; r.ph = 'f'; r.round = 1; }
  stSetRun(r);
  tmUi.memo = '';
  tmUiSave();
  tmAudio();
  tmSndLoad(tmSndId()).catch(() => {});
  tmWake(true);
  vib(10);
  render();
}

/* ホームの小さなカード：今日の合計と、時間の画面への入口 */
function rStudyCard() {
  const box = $('#studyBox');
  if (!box) return;
  const list = (S.study || []).filter(x => x.d === TD), tot = studySum(list), run = stRun(), goal = stGoal();
  let h = `<div class="ch"><h2 class="h2">今日の勉強時間</h2><span class="st-tot">${fmtMin(tot)}${goal ? `<small>／${fmtMin(goal)}</small>` : ''}</span></div>`;
  if (goal) h += `<div class="tm-goalbar" role="img" aria-label="目標の${Math.min(100, Math.round(tot / goal * 100))}%"><i style="width:${Math.min(100, Math.round(tot / goal * 100))}%"></i></div>`;
  if (run) {
    const s = sub(run.sid);
    h += `<div class="st-run"><span>${sdot(s.id)}${esc(s.name)}・${tmStateLbl(run)}</span><b id="stClock">${tmView(run, Date.now()).clock}</b></div>
      <div class="st-acts"><button type="button" class="btn p" data-act="tab" data-id="time">時間の画面を開く</button><button type="button" class="btn" data-act="ststop">${tmResting(run) ? 'ここで終わる' : '終わって記録'}</button></div>`;
  } else {
    h += `<div class="st-acts"><button type="button" class="btn p" data-act="tab" data-id="time">時間を計る</button><button type="button" class="btn" data-act="stopen">手で入力</button></div>`;
  }
  if (list.length) h += `<button type="button" class="tm-link" data-act="tab" data-id="time">今日の記録 ${list.length}件を見る ›</button>`;
  box.innerHTML = h;
}

/* ---------- 「時間」の画面 ---------- */
function rTime() {
  rTmMain(stRun());
  rTmToday();
  rTmWeek();
  rTmLog();
  tmPaint();
}
function tmRing(cls, lab, clock, frac, subTxt) {
  return `<div class="tm-ring ${cls}"><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="trk" cx="120" cy="120" r="104"/><circle class="tck" cx="120" cy="120" r="88"/><circle class="arc" id="tmArc" cx="120" cy="120" r="104" stroke-dasharray="${TM_C.toFixed(1)}" style="stroke-dashoffset:${(TM_C * (1 - frac)).toFixed(1)}"/></svg>
    <div class="tm-ring-in"><span class="tm-lab">${lab}</span><b id="tmClock" role="timer" data-v="${clock}" class="${clock.length > 5 ? 'long' : ''}">${tmDigits(clock)}</b><span class="tm-sub2" id="tmSub">${subTxt}</span></div></div>`;
}
function rTmMain(run) {
  const body = $('#tmBody'), seg = $('#tmMode');
  if (!body || !seg) return;
  const o = stOpt(), cur = tmSid(), now = Date.now();
  // 中身が変わらない時は作り直さない（メモを書いている途中で、入力欄から追い出さないため）
  const sig = JSON.stringify([run ? [run.mode, run.ph || '', run.seg ? 1 : 0, run.round || 0, run.sid, run.dur || 0, run.st, run.bst || 0] : 0, tmUi.mode, cur, WH.man.step, WH.cd.step, TD, S.subj.map(s => [s.id, s.name, s.color]), o.pf, o.pb, o.pl, o.pn, R.active]);
  if (sig === tmSig && body.firstChild) { whlSync(body); return; }
  tmSig = sig;
  seg.hidden = !!run;
  $$('#tmMode button').forEach(b => { const on = b.dataset.id === tmUi.mode || (b.dataset.id === 'cd' && tmUi.mode === 'pomo'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const keep = {};
  for (const k of ['.tm-subs', '.tm-pres']) { const el = body.querySelector(k); if (el) keep[k] = el.scrollLeft; }
  const memoIn = v => `<input id="tmMemo" maxlength="60" value="${esc(v)}" placeholder="何を勉強する？" aria-label="勉強する内容のメモ" list="tmMemoL" enterkeyhint="done" autocomplete="off">`;
  let h = '';
  if (!run) {
    const s = sub(cur), lab = `${sdot(s.id)}${esc(s.name)}`;
    const memos = [...new Set((S.study || []).filter(x => x.sid === cur && x.t).slice(-40).reverse().map(x => x.t))].slice(0, 8);
    const mode = tmUi.mode;
    const desc = mode === 'man' ? '終わった勉強の時間を、あとから入れます。'
      : mode === 'sw' ? '始めてから止めるまでの時間を計ります。'
      : mode === 'cd' ? '決めた時間がたったら、音で知らせて記録します。'
      : `${o.pf}分集中して${o.pb}分休む、をくり返すやり方です。`;
    const chips = (key, act, list, lab) => `<div class="tm-pres" data-whl-pre="${key}" role="group" aria-label="${lab}">${list.map(m => `<button type="button" class="tm-pre ${m === WH[key].v ? 'on' : ''}" data-act="${act}" data-id="${m}" aria-pressed="${m === WH[key].v}">${fmtMin(m)}</button>`).join('')}</div>`;
    if (mode === 'cd' || mode === 'pomo') h += `<div class="mseg f" role="group" aria-label="タイマーの種類">${[['cd', 'ふつうのタイマー'], ['pomo', 'ポモドーロ']].map(x => `<button type="button" class="${x[0] === mode ? 'on' : ''}" data-act="tmmode" data-id="${x[0]}" aria-pressed="${x[0] === mode}">${x[1]}</button>`).join('')}</div>`;
    h += `<p class="tm-desc">${desc}</p>
      <div class="tm-subs" role="group" aria-label="${mode === 'man' ? '勉強した科目' : '計る科目'}">${S.subj.map(x => `<button type="button" class="tm-chip ${x.id === cur ? 'on' : ''}" data-act="tmsid" data-id="${esc(x.id)}" aria-pressed="${x.id === cur}">${sdot(x.id)}<span>${esc(x.name)}</span></button>`).join('')}</div>`;
    if (mode === 'man') {
      h += `${whlRow('man', '勉強した時間')}` +
        chips('man', 'tmmanq', [15, 30, 45, 60, 90, 120, 180], '勉強した時間の早見') +
        `<div class="tm-form"><label><span>日付</span><input id="tmManD" type="date" value="${esc(tmMan.d || TD)}" max="${TD}"></label><label><span>始めた時刻</span><input id="tmManAt" type="time" value="${esc(tmMan.at)}"></label><button type="button" class="btn sm" data-act="tmnow">いま終わった（始めた時刻を自動で入れる）</button></div>`;
    } else if (mode === 'sw') h += tmRing('', lab, '0:00', 0, 'まだ始めていません');
    else if (mode === 'cd') {
      h += `${whlRow('cd', 'タイマーの長さ')}` +
        chips('cd', 'tmpre', [5, 10, 15, 25, 30, 45, 60, 90], 'タイマーの長さの早見');
    } else {
      h += tmRing('', lab, fmtClock(o.pf * 60), 1, `集中${o.pf}分 → 休けい${o.pb}分`) +
        `<div class="tm-pinfo"><span>${o.pn}回ごとに、長い休けい${o.pl}分</span><button type="button" class="btn sm" data-act="tmset">長さを変える</button></div>`;
    }
    h += `${mode === 'man' ? memoIn(tmUi.memo).replace('何を勉強する？', '何を勉強した？') : memoIn(tmUi.memo)}<datalist id="tmMemoL">${memos.map(m => `<option value="${esc(m)}">`).join('')}</datalist>` +
      (mode === 'man' ? `<button type="button" class="btn p w tm-go" data-act="tmmanrec"><span>記録する</span></button>`
        : `<button type="button" class="btn p w tm-go" data-act="ststart"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><span>始める</span></button>`);
  } else {
    const s = sub(run.sid), lab = `${sdot(s.id)}${esc(s.name)}`, rest = tmResting(run), paused = !run.seg && !rest, v = tmView(run, now);
    const subTxt = run.ph === 'b' ? `${fmtHM(run.bst + run.bdur)} まで休けい`
      : run.ph === 'w' ? '次の集中を始められます'
      : paused ? '止めています'
      : run.mode === 'sw' ? `${fmtHM(run.st)} にスタート`
      : `${fmtHM(run.seg + run.dur - (run.acc || 0))} に終わります`;
    h += `<div class="tm-state ${rest ? 'brk' : paused ? 'pau' : 'run'}">${tmStateLbl(run)}</div>` +
      tmRing(rest ? 'brk' : paused ? 'pau' : '', lab, v.clock, v.frac, subTxt);
    if (run.mode === 'pomo') {
      const base = ((run.round || 1) - 1) % o.pn, done = run.ph === 'f' ? base : base + 1;
      h += `<div class="tm-dots" role="img" aria-label="${o.pn}回のうち${done}回おわり">${Array.from({ length: o.pn }, (_, k) => `<i class="${k < done ? 'done' : (k === done && run.ph === 'f' ? 'now' : '')}"></i>`).join('')}</div>`;
    }
    h += memoIn(run.memo || '');
    if (run.ph === 'b') h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stnext">休けいをとばす</button><button type="button" class="btn p" data-act="ststop">ここで終わる</button></div>`;
    else if (run.ph === 'w') h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stnext">次の集中を始める</button><button type="button" class="btn" data-act="ststop">ここで終わる</button></div>`;
    else if (paused) h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stresume">再開</button><button type="button" class="btn" data-act="ststop">終わって記録</button></div>`;
    else h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stpause">一時停止</button>${run.mode !== 'sw' ? '<button type="button" class="btn tm-plus" data-act="stplus" aria-label="5分のばす">＋5分</button>' : ''}<button type="button" class="btn p" data-act="ststop">終わって記録</button></div>`;
    if (!rest) h += `<button type="button" class="tm-link" data-act="stcancel">記録せずにやめる</button>`;
  }
  body.innerHTML = h;
  whlSync(body);
  for (const k in keep) { const el = body.querySelector(k); if (el) el.scrollLeft = keep[k]; }
  // 初めて出す列は、選んでいる所が見えるように寄せる
  for (const k of ['.tm-subs', '.tm-pres']) {
    const p = body.querySelector(k), on = p && p.querySelector('.on');
    if (p && on && !(k in keep)) p.scrollLeft = Math.max(0, on.offsetLeft - (p.clientWidth - on.offsetWidth) / 2);
  }
}
function rTmToday() {
  const box = $('#tmToday');
  if (!box) return;
  const all = S.study || [], list = all.filter(x => x.d === TD), tot = studySum(list), goal = stGoal();
  const days = new Set(all.map(x => x.d));
  let streak = 0, d = days.has(TD) ? TD : addD(TD, -1);
  while (days.has(d)) { streak++; d = addD(d, -1); }
  const mon = addD(TD, -((dow(TD) + 6) % 7)), wk = studySum(all.filter(x => x.d >= mon && x.d <= TD)), mo = studySum(all.filter(x => x.d.slice(0, 7) === TD.slice(0, 7)));
  const bySub = S.subj.map(s => ({ s, m: studySum(list.filter(x => x.sid === s.id)) })).filter(x => x.m);
  const pct = goal ? Math.min(100, Math.round(tot / goal * 100)) : 0;
  box.innerHTML = `<div class="ch"><h2 class="h2">今日</h2><button type="button" class="btn sm" data-act="tmset">目標と設定</button></div>
    <div class="tm-big"><b>${fmtMin(tot)}</b>${goal ? `<span>目標 ${fmtMin(goal)}</span>` : ''}</div>
    ${goal ? `<div class="tm-goalbar" role="img" aria-label="目標の${pct}%"><i style="width:${pct}%"></i></div><div class="mut">${tot >= goal ? '今日の目標を達成しました。' : `目標まで、あと${fmtMin(goal - tot)}です。`}</div>` : '<div class="mut">「目標と設定」で、1日の目標を決められます。</div>'}
    ${bySub.length ? `<div class="tm-stack" aria-hidden="true">${bySub.map(x => `<i style="flex:${x.m} 1 0;background:${x.s.color}"></i>`).join('')}</div><ul class="tm-leg">${bySub.map(x => `<li>${sdot(x.s.id)}<span>${esc(x.s.name)}</span><b>${fmtMin(x.m)}</b></li>`).join('')}</ul>` : ''}
    <div class="tm-mini"><div><span>続けて</span><b>${streak}日</b></div><div><span>今週</span><b>${fmtMin(wk)}</b></div><div><span>今月</span><b>${fmtMin(mo)}</b></div></div>`;
}
function rTmWeek() {
  const box = $('#tmWeek');
  if (!box) return;
  const all = S.study || [], goal = stGoalWd(), H = 110;
  const mon = addD(TD, -((dow(TD) + 6) % 7) + tmWk * 7), sun = addD(mon, 6);
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = addD(mon, k), l = all.filter(x => x.d === d);
    return { d, m: studySum(l), parts: S.subj.map(s => ({ s, m: studySum(l.filter(x => x.sid === s.id)) })).filter(x => x.m) };
  });
  const tot = days.reduce((a, x) => a + x.m, 0), prev = studySum(all.filter(x => x.d >= addD(mon, -7) && x.d < mon));
  const passed = tmWk < 0 ? 7 : (dow(TD) + 6) % 7 + 1, mx = Math.max(60, goal, ...days.map(x => x.m)), diff = tot - prev;
  const md = d => { const p = d.split('-'); return `${+p[1]}/${+p[2]}`; };
  const cmp = !tot && !prev ? '' : diff === 0 ? '前の週と同じ' : diff > 0 ? `前の週より${fmtMin(diff)}多い` : `前の週より${fmtMin(-diff)}少ない`;
  const bySub = S.subj.map(s => ({ s, m: days.reduce((a, x) => a + (x.parts.find(p => p.s.id === s.id) || { m: 0 }).m, 0) })).filter(x => x.m).sort((a, b) => b.m - a.m);
  box.innerHTML = `<div class="ch"><h2 class="h2">${tmWk === 0 ? '今週' : tmWk === -1 ? '先週' : `${-tmWk}週前`}</h2>
      <div class="tm-nav"><button type="button" data-act="tmwk" data-id="-1" aria-label="前の週へ">‹</button><span>${md(mon)}〜${md(sun)}</span><button type="button" data-act="tmwk" data-id="1" aria-label="次の週へ" ${tmWk >= 0 ? 'disabled' : ''}>›</button></div></div>
    <div class="tm-big"><b>${fmtMin(tot)}</b><span>1日平均 ${fmtMin(tot / passed)}${cmp ? '・' + cmp : ''}</span></div>
    <div class="tm-bars">${days.map(x => `<div class="${x.d === TD ? 'td' : ''}"><em>${x.m || ''}</em><div class="bar" role="img" aria-label="${dayLbl(x.d)} ${fmtMin(x.m)}">${x.parts.map(p => `<i style="height:${(p.m / mx * 100).toFixed(1)}%;background:${p.s.color}"></i>`).join('')}</div><span>${DN[dow(x.d)]}</span></div>`).join('')}${goal ? `<i class="tm-gl" style="bottom:${(28 + goal / mx * H).toFixed(1)}px"></i>` : ''}</div>
    <div class="mut">棒の上の数字は分です。${goal ? goalNote() : ''}</div>
    ${bySub.length ? `<ul class="tm-leg">${bySub.map(x => `<li>${sdot(x.s.id)}<span>${esc(x.s.name)}</span><b>${fmtMin(x.m)}</b></li>`).join('')}</ul>` : ''}`;
}
function rTmLog() {
  const box = $('#tmLog');
  if (!box) return;
  const all = (S.study || []).map((x, i) => ({ x, i })), from = addD(TD, -(tmLogN - 1));
  const shown = all.filter(o => o.x.d >= from).sort((a, b) => b.x.d.localeCompare(a.x.d) || (b.x.st || '').localeCompare(a.x.st || '') || b.i - a.i);
  const older = all.length - shown.length;
  const endOf = x => { const p = x.st.split(':').map(Number), e = (p[0] * 60 + p[1] + x.min) % 1440; return String(Math.floor(e / 60)).padStart(2, '0') + ':' + String(e % 60).padStart(2, '0'); };
  let h = `<div class="ch"><h2 class="h2">記録</h2><button type="button" class="btn sm p" data-act="stopen">＋ 手で入力</button></div>`;
  if (!shown.length) h += `<div class="mut">${all.length ? `この${tmLogN}日間の記録はありません。` : 'まだ記録がありません。上の「始める」で計るか、「手で入力」で足せます。'}</div>`;
  let cur = '';
  for (const { x } of shown) {
    if (x.d !== cur) {
      if (cur) h += '</ul></div>';
      cur = x.d;
      const name = x.d === TD ? '今日' : x.d === addD(TD, -1) ? '昨日' : dayLbl(x.d);
      h += `<div class="tm-day"><div class="tm-dh"><b>${name}</b>${name.length < 4 ? `<span>${dayLbl(x.d)}</span>` : ''}<em>${fmtMin(studySum(shown.filter(o => o.x.d === x.d).map(o => o.x)))}</em></div><ul class="tm-rows">`;
    }
    const s = sub(x.sid), info = [x.st ? `${x.st}〜${endOf(x)}` : '', x.t].filter(Boolean).join('・');
    h += `<li class="${x.id === tmFlash ? 'flash' : ''}"><button type="button" class="tm-row${info ? ' two' : ''}" data-act="stedit" data-id="${esc(x.id)}" aria-label="${esc(s.name)} ${fmtMin(x.min)} の記録を直す">${sdot(s.id)}<span class="n">${esc(s.name)}</span><b>${fmtMin(x.min)}</b>${info ? `<span class="t">${esc(info)}</span>` : ''}</button><button type="button" class="tm-again" data-act="stagain" data-id="${esc(x.id)}" aria-label="同じ科目と内容で、もう一度計る" title="同じ科目と内容で、もう一度計る"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button></li>`;
  }
  if (cur) h += '</ul></div>';
  if (shown.length) h += '<div class="mut tm-hint">記録を押すと直せます。▶ は、同じ科目と内容でもう一度計ります。</div>';
  if (older > 0) h += `<button type="button" class="btn w tm-more" data-act="tmmore">もっと前の記録を見る（あと${older}件）</button>`;
  box.innerHTML = h;
  tmFlash = '';
}
function rStudyAna() {
  const box = $('#anaStudy');
  if (!box) return;
  const f = anaSid, all = (S.study || []).filter(x => f === 'all' || x.sid === f);
  const from7 = addD(TD, -6), from30 = addD(TD, -29);
  const t7 = studySum(all.filter(x => x.d >= from7 && x.d <= TD)), t30 = studySum(all.filter(x => x.d >= from30 && x.d <= TD));
  const days = Array.from({ length: 7 }, (_, k) => { const d = addD(TD, k - 6); return { d, m: studySum(all.filter(x => x.d === d)) }; });
  const mx = Math.max(60, ...days.map(x => x.m));
  const bySub = S.subj.map(s => ({ s, m: studySum(all.filter(x => x.sid === s.id && x.d >= from30 && x.d <= TD)) })).filter(x => x.m).sort((a, b) => b.m - a.m);
  const bm = Math.max(1, ...bySub.map(x => x.m));
  box.innerHTML = `<div class="ch"><h2 class="h2">勉強時間</h2><button type="button" class="btn sm g" data-act="tab" data-id="time">時間の画面へ</button></div>
    <div class="st-kpi"><div><span>今日</span><b>${fmtMin(days[6].m)}</b></div><div><span>7日間</span><b>${fmtMin(t7)}</b></div><div><span>1日平均（7日）</span><b>${fmtMin(t7 / 7)}</b></div><div><span>30日間</span><b>${fmtMin(t30)}</b></div></div>
    <div class="st-week" aria-label="直近7日の勉強時間">${days.map(x => `<div><em>${x.m || ''}</em><b><i style="height:${Math.round(x.m / mx * 100)}%"></i></b><span>${DN[dow(x.d)]}</span></div>`).join('')}</div>
    <div class="mut">棒の上の数字は分です。</div>
    ${bySub.length ? `<div class="st-sub"><div class="st-sub-h">科目別（30日間）</div>${bySub.map(x => `<div class="st-sub-r"><span class="st-sub-n">${sdot(x.s.id)}${esc(x.s.name)}</span><span class="st-bar"><i style="width:${Math.round(x.m / bm * 100)}%;background:${x.s.color}"></i></span><b>${fmtMin(x.m)}</b></div>`).join('')}</div>` : ''}
    ${all.length ? '' : '<div class="mut">まだ記録がありません。下メニューの「時間」から記録できます。</div>'}`;
}

/* ---------- なぞって選ぶ時間のホイール（v38。v39 で作り直し） ----------
   WH[名前] = { v: 選んでいる長さ（分）, step: 分のきざみ（1 か 5）, maxH: 時間のいちばん大きい数 }
   man = 「時間」の画面の手入力、cd = タイマーの長さ、ed = 記録を足す・直す画面
   v39: ブラウザのスクロールに任せるのをやめ、指の動きを自分で受けて動かす。
   ・列の位置 c._p は「上から何行目が真ん中か」（小数。動いている間は 0 より小さくも、行数より大きくもなる）
   ・数字は輪になっている（59分の次は0分、いちばん大きい時間の次は0時間）
   ・指を離すと、その時の速さで流れて、行の真ん中で止まる
   ・行は円筒に貼ったように、上下の端へ行くほどつぶれて薄くなる
   ・真ん中の行が変わるたびに、小さく振動する */
const WH_ROW = 40, WH_ANG = 20 * Math.PI / 180, WH_R = WH_ROW / WH_ANG, WH_K = 4;
const whStep0 = v => (tmUi.step === 5 && v % 5 === 0 ? 5 : 1);
const WH = { man: { v: 0, step: tmUi.step, maxH: 23 }, cd: { v: tmUi.cd, step: whStep0(tmUi.cd), maxH: 9 }, ed: { v: 0, step: tmUi.step, maxH: 23 }, pk: { v: 0, step: 1, maxH: 23 } };
let tmMan = { d: '', at: '' }, whSaveT = 0, whDrag = null, hapAt = 0, whTarget = '';
const whMod = (i, n) => ((i % n) + n) % n;
const whlW = c => { const el = c.closest('.whl'); return el ? WH[el.dataset.whl] : null; };
const whlN = (c, w) => (c.dataset.k === 'h' ? w.maxH + 1 : 60 / w.step);
const whlMul = (c, w) => (c.dataset.k === 'h' ? 1 : w.step);
function whlHtml(key, label) {
  const col = (k, unit) => `<div class="whl-col" data-k="${k}" data-u="${unit}" tabindex="0" role="spinbutton" aria-label="${label}（${unit}）">${'<div class="whl-i"></div>'.repeat(WH_K * 2 + 1)}</div>`;
  return `<div class="whl" data-whl="${key}" role="group" aria-label="${label}">${col('h', '時間')}${col('m', '分')}</div>`;
}
const whlStepHtml = () => `<div class="mseg" role="group" aria-label="分のきざみ">${[1, 5].map(s => `<button type="button" class="${WH.pk.step === s ? 'on' : ''}" data-act="whlstep" data-id="${s}" aria-pressed="${WH.pk.step === s}">${s}分</button>`).join('')}</div>`;
/* ふだんは1行だけ見せる。押すと、選ぶ画面（#dWhl）が下から出る */
const whlRow = (key, label) => `<button type="button" class="whl-row" data-act="whlopen" data-id="${key}" aria-label="${label}を選ぶ"><span>${label}</span><b data-whl-out="${key}">${fmtMin(WH[key].v)}</b><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>`;
function pkDraw() {
  $('#whlStep').innerHTML = whlStepHtml();
  $('#whlBox').innerHTML = whlHtml('pk', $('#whlTtl').textContent);
  whlSync($('#dWhl'));
}
/* 小さな振動。iPhone のブラウザには振動の命令が無いので、スイッチ部品を押した時の手ごたえを借りる（効かない機種もある） */
function iosHap() {
  if (navigator.vibrate || !('ontouchstart' in window)) return;
  try {
    const l = document.createElement('label'), i = document.createElement('input');
    l.setAttribute('aria-hidden', 'true');
    l.style.display = 'none';
    i.type = 'checkbox';
    i.setAttribute('switch', '');
    l.appendChild(i);
    document.head.appendChild(l);
    l.click();
    document.head.removeChild(l);
  } catch (e) {}
}
function hapTick() {
  if (S && S.feat && S.feat.haptic === false) return;
  const now = performance.now();
  if (now - hapAt < 30) return;
  hapAt = now;
  try { if (navigator.vibrate) { navigator.vibrate(6); return; } } catch (e) {}
  iosHap();
}
function whlDraw(c) {
  const w = whlW(c);
  if (!w) return;
  const n = whlN(c, w), mul = whlMul(c, w), p = c._p || 0, base = Math.round(p), its = c.children;
  for (let j = 0; j < its.length; j++) {
    const idx = base + j - WH_K, th = (idx - p) * WH_ANG, el = its[j], cs = Math.cos(th);
    if (Math.abs(th) >= Math.PI / 2) { el.style.opacity = '0'; continue; }
    el.style.transform = `translateY(${(WH_R * Math.sin(th)).toFixed(2)}px) scaleY(${cs.toFixed(3)})`;
    el.style.opacity = (0.2 + 0.8 * cs * cs * cs).toFixed(3);
    if (el._i !== idx || el._m !== mul) { el._i = idx; el._m = mul; el.innerHTML = `${whMod(idx, n) * mul}<small>${c.dataset.u}</small>`; }
    el.classList.toggle('on', idx === base);
  }
}
/* 真ん中の行が変わった時：長さを書きかえ、振動する */
function whlTick(c) {
  const w = whlW(c);
  if (!w) return;
  const key = c.closest('.whl').dataset.whl, val = whMod(Math.round(c._p), whlN(c, w)) * whlMul(c, w);
  const nv = c.dataset.k === 'h' ? val * 60 + w.v % 60 : Math.floor(w.v / 60) * 60 + val;
  c.setAttribute('aria-valuenow', val);
  c.setAttribute('aria-valuetext', val + c.dataset.u);
  if (nv === w.v) return;
  w.v = nv;
  hapTick();
  whlChanged(key);
}
function whlPos(c, p) {
  const b0 = Math.round(c._p || 0);
  c._p = p;
  whlDraw(c);
  if (Math.round(p) !== b0) whlTick(c);
}
function whlStop(c) { if (c._raf) cancelAnimationFrame(c._raf); c._raf = 0; }
function whlRest(c) {
  const w = whlW(c);
  if (!w) return;
  c._p = whMod(Math.round(c._p), whlN(c, w));
  c._tg = null;
  whlDraw(c);
}
/* 行き先の行まで、だんだんゆっくりになりながら動かす（tau が大きいほど長く流れる） */
function whlGlide(c, target, tau) {
  whlStop(c);
  target = Math.round(target);
  c._tg = target;
  const amp = target - (c._p || 0), t0 = performance.now();
  if (reduceMotion() || !amp) { whlPos(c, target); whlRest(c); return; }
  const step = now => {
    if (!c.isConnected) { c._raf = 0; return; }
    const d = amp * Math.exp(-(now - t0) / tau);
    if (Math.abs(d) < 0.006) { c._raf = 0; whlPos(c, target); whlRest(c); return; }
    whlPos(c, target - d);
    c._raf = requestAnimationFrame(step);
  };
  c._raf = requestAnimationFrame(step);
}
/* 列の位置を、選んでいる長さに合わせる（指でなぞっている列・流れている列は動かさない） */
function whlSync(root) {
  if (!root) return;
  root.querySelectorAll('.whl-col').forEach(c => {
    const w = whlW(c);
    if (!w || c._raf || (whDrag && whDrag.c === c)) return;
    const val = c.dataset.k === 'h' ? Math.floor(w.v / 60) : w.v % 60;
    c._p = Math.round(val / whlMul(c, w));
    c._tg = null;
    c.setAttribute('aria-valuemin', 0);
    c.setAttribute('aria-valuemax', (whlN(c, w) - 1) * whlMul(c, w));
    c.setAttribute('aria-valuenow', val);
    c.setAttribute('aria-valuetext', val + c.dataset.u);
    whlDraw(c);
  });
}
/* 長さが変わった後：早見ボタンの選択を合わせ、タイマーの長さは覚えておく */
function whlChanged(key) {
  const w = WH[key];
  document.querySelectorAll(`[data-whl-out="${key}"]`).forEach(o => { o.textContent = fmtMin(w.v); });
  document.querySelectorAll(`[data-whl-pre="${key}"] .tm-pre`).forEach(b => { const on = +b.dataset.id === w.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  if (key === 'cd' && w.v >= 1) { tmUi.cd = w.v; clearTimeout(whSaveT); whSaveT = setTimeout(tmUiSave, 400); }
}
function whlSet(key, v) {
  const w = WH[key];
  w.v = Math.max(0, Math.min(w.maxH * 60 + 59, Math.round(+v) || 0));
  if (w.v % w.step) w.step = 1;
}
/* 長さをボタンで変えた後：行に出している長さを書きかえる */
function whlRedraw(key) {
  whlChanged(key);
}
function stWhlDraw() {
  $('#stWhl').innerHTML = whlRow('ed', '勉強した時間');
}
document.addEventListener('pointerdown', e => {
  const c = e.target.closest && e.target.closest('.whl-col');
  if (!c || (e.pointerType === 'mouse' && e.button !== 0)) return;
  whlStop(c);
  try { c.setPointerCapture(e.pointerId); } catch (_) {}
  whDrag = { c, id: e.pointerId, y0: e.clientY, p0: c._p || 0, moved: 0, s: [[e.timeStamp, c._p || 0]] };
});
document.addEventListener('pointermove', e => {
  const d = whDrag;
  if (!d || e.pointerId !== d.id) return;
  d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y0));
  const p = d.p0 + (d.y0 - e.clientY) / (WH_ROW * whlZ());
  d.s.push([e.timeStamp, p]);
  if (d.s.length > 10) d.s.shift();
  whlPos(d.c, whlMag(p)); // v41: 行の真ん中へ少し吸い付く
});
function whlEnd(e) {
  const d = whDrag;
  if (!d || e.pointerId !== d.id) return;
  whDrag = null;
  const c = d.c;
  if (!c.isConnected) return;
  if (d.moved < 5) { // 押しただけ：押した行へ動かす
    const r = c.getBoundingClientRect(), k = e.type === 'pointerup' ? Math.round((e.clientY - (r.top + r.height / 2)) / (WH_ROW * whlZ())) : 0;
    whlGlide(c, Math.round(c._p || 0) + Math.max(-WH_K, Math.min(WH_K, k)), 110);
    return;
  }
  // 離す直前（0.09秒）の速さで流す。単位は 行／秒
  const last = d.s[d.s.length - 1], first = d.s.find(x => last[0] - x[0] <= 90) || d.s[0], dt = last[0] - first[0];
  let v = dt > 8 && e.timeStamp - last[0] < 70 ? (last[1] - first[1]) / dt * 1000 : 0;
  v = Math.max(-70, Math.min(70, v));
  whlGlide(c, (c._p || 0) + v * 0.45, Math.abs(v) > 3 ? 325 : 140);
}
document.addEventListener('pointerup', whlEnd);
document.addEventListener('pointercancel', whlEnd);
document.addEventListener('wheel', e => {
  const c = e.target.closest && e.target.closest('.whl-col');
  if (!c) return;
  e.preventDefault();
  c._wa = (c._wa || 0) + e.deltaY;
  if (Math.abs(c._wa) < 24) return;
  const s = Math.sign(c._wa);
  c._wa = 0;
  whlGlide(c, (c._tg != null ? c._tg : Math.round(c._p || 0)) + s, 110);
}, { passive: false });
document.addEventListener('keydown', e => {
  const c = e.target;
  if (!c || !c.classList || !c.classList.contains('whl-col')) return;
  const w = whlW(c);
  if (!w) return;
  const n = whlN(c, w), cur = c._tg != null ? c._tg : Math.round(c._p || 0), at = whMod(cur, n);
  const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -at, End: n - 1 - at }[e.key];
  if (d === undefined) return;
  e.preventDefault();
  if (d) whlGlide(c, cur + d, 110);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t && t.id === 'tmManD') tmMan.d = t.value;
  if (t && t.id === 'tmManAt') tmMan.at = t.value;
});
Object.assign(A, {
  whlstep: s => {
    const st = +s === 5 ? 5 : 1;
    tmUi.step = st;
    tmUiSave();
    WH.pk.step = st;
    if (st === 5) WH.pk.v = Math.min(WH.pk.maxH * 60 + 55, Math.round(WH.pk.v / 5) * 5);
    pkDraw();
  },
  whlopen: key => {
    if (!['man', 'cd', 'ed'].includes(key)) return;
    whTarget = key;
    WH.pk = { v: WH[key].v, step: whStep0(WH[key].v), maxH: WH[key].maxH };
    $('#whlTtl').textContent = key === 'cd' ? 'タイマーの長さ' : '勉強した時間';
    pkDraw();
    openD('dWhl');
  },
  whlok: () => {
    const w = WH[whTarget];
    if (w) { w.v = WH.pk.v; w.step = WH.pk.step; whlChanged(whTarget); }
    closeD('dWhl');
  },
  tmmanq: m => { whlSet('man', m); whlRedraw('man'); },
  tmnow: () => {
    if (WH.man.v < 1) { toast('先に、勉強した時間を選んでください'); return; }
    const t = new Date(Date.now() - WH.man.v * 60000);
    tmMan = { d: isoOf(t), at: fmtHM(t.getTime()) };
    const a = $('#tmManD'), b = $('#tmManAt');
    if (a) a.value = tmMan.d;
    if (b) b.value = tmMan.at;
    toast(`始めた時刻を ${tmMan.at} にしました`);
  },
  tmmanrec: () => {
    const min = WH.man.v, d = tmMan.d || TD, at = tmMan.at, el = $('#tmMemo');
    if (min < 1) { toast('勉強した時間を、上下になぞって選んでください'); return; }
    if (!isISO(d) || d > TD) { toast('日付は、今日までの日を選んでください'); return; }
    const e = { id: uid('m'), sid: tmSid(), d, min, t: String(el ? el.value : tmUi.memo || '').trim().slice(0, 60) };
    if (/^\d{2}:\d{2}$/.test(at)) e.st = at;
    WH.man.v = 0;
    tmMan = { d: '', at: '' };
    tmUi.memo = '';
    tmUiSave();
    tmSig = '';
    addStudy(e);
  }
});

/* 手で入力・記録を直す */
function openStudy(id) {
  const x = id ? (S.study || []).find(v => v.id === id) : null;
  stEdId = x ? x.id : null;
  const cur = x ? x.sid : tmSid();
  $('#stTtl').textContent = x ? '記録を直す' : '勉強時間を記録';
  $('#stSid').innerHTML = S.subj.map(s => `<option value="${esc(s.id)}" ${s.id === cur ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  $('#stDate').value = x ? x.d : TD;
  $('#stDate').max = TD;
  whlSet('ed', x ? Math.min(1439, x.min) : 0);
  WH.ed.step = whStep0(WH.ed.v);
  stWhlDraw();
  $('#stAt').value = x && x.st ? x.st : '';
  $('#stMemo').value = x ? x.t : '';
  $('#stQuick').innerHTML = [5, 10, 15, 30, 60].map(m => `<button type="button" class="btn sm" data-act="stq" data-id="${m}">＋${fmtMin(m)}</button>`).join('') + '<button type="button" class="btn sm" data-act="stclr">0に戻す</button>';
  $('#stSaveBtn').textContent = x ? 'この内容で保存' : '記録する';
  $('#stDelBtn').hidden = !x;
  openD('dStudy');
  whlSync($('#dStudy'));
  requestAnimationFrame(() => whlSync($('#dStudy')));
}
function addStudy(e) {
  S.study = S.study || [];
  S.study.push(e);
  tmFlash = e.id;
  commit();
  toast(`${sub(e.sid).name} ${fmtMin(e.min)}を記録しました`, () => { S.study = S.study.filter(x => x.id !== e.id); commit(); });
}
/* 目標と設定 */
function rTmSet() {
  const g = stGoal(), o = stOpt();
  $('#tmGoalQ').innerHTML = [0, 30, 60, 90, 120, 180, 240, 300, 360, 480].map(m => `<button type="button" class="btn sm ${m === g ? 'on' : ''}" data-act="tmgoal" data-id="${m}" aria-pressed="${m === g}">${m ? fmtMin(m) : 'なし'}</button>`).join('');
  $('#tmGoalIn').value = g || '';
  $('#tmToneQ').innerHTML = TM_SNDS.map(x => `<button type="button" class="btn sm ${x[0] === tmSndId() ? 'on' : ''}" data-act="tmtone" data-id="${x[0]}" aria-pressed="${x[0] === tmSndId()}">${x[1]}</button>`).join('');
  const sel = (id, list, v, unit) => { const el = $('#' + id), l = list.includes(v) ? list : [...list, v].sort((a, b) => a - b); el.innerHTML = l.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${n}${unit}</option>`).join(''); };
  sel('tmPf', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120], o.pf, '分');
  sel('tmPb', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], o.pb, '分');
  sel('tmPl', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60], o.pl, '分');
  sel('tmPn', [2, 3, 4, 5, 6, 7, 8], o.pn, '回');
  for (const k of ['snd', 'wake']) { const b = $('#tmSw-' + k); b.classList.toggle('on', !!o[k]); b.setAttribute('aria-checked', !!o[k]); }
}
Object.assign(C, {
  tmgoal: el => { S.stGoal = Math.max(0, Math.min(1440, Math.round(+el.value || 0))); commit(); rTmSet(); },
  tmp: el => { const k = el.dataset.k, v = Math.round(+el.value); if (!['pf', 'pb', 'pl', 'pn'].includes(k) || !(v >= 1)) return; S.stOpt = { ...stOpt(), [k]: v }; commit(); }
});
Object.assign(A, {
  stopen: () => openStudy(),
  stedit: id => openStudy(id),
  stq: m => {
    whlSet('ed', WH.ed.v + (+m || 0));
    stWhlDraw();
  },
  stclr: () => { whlSet('ed', 0); stWhlDraw(); },
  stsave: () => {
    const min = WH.ed.v, d = $('#stDate').value;
    if (!(min >= 1 && min <= 1440)) { toast('勉強した時間を、上下になぞって選んでください'); return; }
    if (!isISO(d) || d > TD) { toast('日付は、今日までの日を選んでください'); return; }
    const at = $('#stAt').value, e = { sid: $('#stSid').value, d, min, t: $('#stMemo').value.trim().slice(0, 60) };
    if (/^\d{2}:\d{2}$/.test(at)) e.st = at;
    stWas = '';
    closeD('dStudy');
    if (!stEdId) { addStudy({ id: uid('m'), ...e }); return; }
    const i = (S.study || []).findIndex(x => x.id === stEdId);
    if (i < 0) return;
    const old = S.study[i], nw = { id: old.id, ...e };
    if (old.k) nw.k = old.k;
    S.study[i] = nw;
    tmFlash = old.id;
    commit();
    toast('記録を直しました', () => { const j = S.study.findIndex(x => x.id === old.id); if (j >= 0) { S.study[j] = old; commit(); } });
  },
  stdelx: () => { const id = stEdId; stWas = ''; closeD('dStudy'); if (id) A.stdel(id); },
  stdel: id => {
    const i = (S.study || []).findIndex(x => x.id === id);
    if (i < 0) return;
    const [x] = S.study.splice(i, 1);
    commit();
    toast('記録を削除しました', () => { S.study.splice(Math.min(i, S.study.length), 0, x); commit(); });
  },
  ststart: () => tmStart(true),
  stagain: id => {
    const x = (S.study || []).find(v => v.id === id);
    if (!x) return;
    if (stRun()) { toast('いま計っている分を終わらせてから、始めてください'); return; }
    tmUi.sid = x.sid;
    tmUi.memo = x.t || '';
    tmStart(false);
    scr.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  },
  stpause: () => { const r = stRun(); if (r && r.seg && !tmResting(r)) { r.acc = runMs(r); r.seg = 0; stSetRun(r); } render(); },
  stresume: () => { const r = stRun(); if (r && !r.seg && !tmResting(r)) { r.seg = Date.now(); stSetRun(r); tmAudio(); tmWake(true); } render(); },
  stplus: () => { const r = stRun(); if (r && r.dur && !tmResting(r)) { r.dur += 300000; stSetRun(r); } render(); },
  stnext: () => {
    const r = stRun();
    if (r && tmResting(r)) {
      const now = Date.now();
      Object.assign(r, { round: (r.round || 1) + 1, ph: 'f', st: now, acc: 0, seg: now, dur: stOpt().pf * 60000, bst: 0, bdur: 0 });
      stSetRun(r);
      tmAudio();
      vib(10);
    }
    render();
  },
  ststop: () => {
    const r = stRun();
    if (!r) { render(); return; }
    const kept = { ...r, acc: runMs(r), seg: 0 };
    stSetRun(null);
    tmWake(false);
    if (tmResting(r)) { render(); toast('ポモドーロを終わりました'); return; }
    const e = tmRec(r, runMs(r));
    if (!e) { render(); toast('1分未満だったので、記録しませんでした'); return; }
    commit();
    toast(`${sub(e.sid).name} ${fmtMin(e.min)}を記録しました${e.min >= 180 ? '。長すぎる時は、記録を押すと直せます' : ''}`, () => {
      S.study = S.study.filter(x => x.id !== e.id);
      if (!stRun()) stSetRun(kept); // 計った時間が消えないように、終わらせた時点で止めた状態に戻す
      commit();
    });
  },
  stcancel: () => {
    const run = stRun();
    stSetRun(null);
    tmWake(false);
    render();
    if (run) toast('計るのをやめました', () => {
      if (stRun()) { toast('いま計っている分があるので、戻せませんでした'); return; }
      stSetRun(run);
      render();
    });
  },
  tmmode: (id, b) => {
    if (stRun() || !['man', 'sw', 'cd', 'pomo'].includes(id)) return;
    if (id === 'cd' && b && b.closest('#tmMode')) { if (tmUi.mode === 'pomo') return; id = tmUi.tk; } // 上の「タイマー」は、前に使っていた方（ふつう／ポモドーロ）を開く
    if (id === tmUi.mode) return;
    if (id === 'cd' || id === 'pomo') tmUi.tk = id;
    tmUi.mode = id;
    tmUiSave();
    render();
  },
  tmsid: id => { if (!S.subj.some(s => s.id === id)) return; tmUi.sid = id; tmUiSave(); render(); },
  tmpre: m => { whlSet('cd', Math.max(1, Math.round(+m) || 25)); whlRedraw('cd'); },
  tmstep: d => { whlSet('cd', Math.max(1, WH.cd.v + (+d || 0))); whlRedraw('cd'); },
  tmwk: d => { tmWk = Math.min(0, tmWk + (+d || 0)); rTmWeek(); },
  tmmore: () => { tmLogN += 30; rTmLog(); },
  tmset: () => { rTmSet(); openD('dTmSet'); },
  tmgoal: m => { S.stGoal = Math.max(0, Math.min(1440, Math.round(+m) || 0)); commit(); rTmSet(); },
  tmopt: (k, b) => {
    if (k !== 'snd' && k !== 'wake') return;
    const v = !stOpt()[k];
    S.stOpt = { ...stOpt(), [k]: v };
    commit();
    if (b) { b.classList.toggle('on', v); b.setAttribute('aria-checked', v); }
    if (k === 'snd') { if (v) tmSndPlay(tmSndId(), 0); else tmSndStop(); }
    if (k === 'wake') tmWake(v && !!stRun());
  }
});
document.addEventListener('input', e => {
  if (!e.target || e.target.id !== 'tmMemo') return;
  const v = e.target.value.slice(0, 60), r = stRun();
  if (r) { r.memo = v.trim(); stSetRun(r); } else { tmUi.memo = v; tmUiSave(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'tmMemo') e.target.blur(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tmPaint(); if (stRun()) tmWake(true); } });
addEventListener('storage', e => { if (e.key === ST_KEY) render(); });
setInterval(tmPaint, 500);

function extInit() {
  tipUiInit();
  if (R.featV !== 4) {
    for (const p of R.profiles) {
      const st = R.data[p.id];
      if (!st) continue;
      if (R.featV !== 2 && R.featV !== 3) st.feat = { ...FEAT_MIN, haptic: !st.feat || st.feat.haptic !== false };
      FEAT_STD.forEach(k => { st.feat[k] = true; });
    }
    R.featV = 4;
    saveLocal();
    applyFeatClasses();
    render();
  }
  _dlCap = capOf('downloads');
  bindSwipe();
  setupPwa();
  autoSnap();
  ensureSampleImgs();
  rUndoBtn();
  applyFs();
  const af = $('#addF');
  if (af) $('#addBody').appendChild(af);
  scheduleTip();
  setInterval(notifTick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { notifTick(); if (today() !== TD) render(); } });
  notifTick();
  const to = /^#go=(due|time)$/.exec(location.hash); // 端末の通知を押して開いた時
  if (to) { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => notifGo(to[1]), 300); }
  if (!isClaudeHost()) setTimeout(autoIntro, 3000); // クラウドを使わない場所では、待ちすぎない
  cloudConnect();
}

/* ==========================================================================
   19. v41：画面をしぼって使いやすく
   ・機能のオン・オフをやめ、使う機能は最初から入れておく（お祝い・問題ごとのタイマー・写真は外した）
   ・切り替え（下メニュー以外）は、動かずにその場で切り替わる。離れて並ぶボタンは、長押しでなぞれない
   ・科目・日付・時刻など、選ぶ部品はすべて、下から出るこのアプリの画面で選ぶ
   ・消すボタンは、ふだんは出さない。行を左へスワイプすると出る
   ・ホーム／進捗表／記録する／レポート／予定／設定 の画面を作り直した
   ※ ここより前にある同じ名前の関数は、ここで置きかえている
   ========================================================================== */
const V41 = { quiet: false, stAuto: false };

/* ---------- 機能：決まった組み合わせにする（「機能を追加」の画面はやめた） ---------- */
const FEAT_FIX = { count: true, pace: true, streak: true, rest: true, timer: false, week: false, todo: false, dgoal: true, dayrev: false, suggest: true, photo: false, memo: true, bulk: true, swipe: true, reorder: true, undo: true, grad: false, table: true, sched: true, ana: true };
applyFeatClasses = function () {
  for (const k in FEAT_FIX) S.feat[k] = FEAT_FIX[k];
  if (typeof S.feat.haptic !== 'boolean') S.feat.haptic = true;
  const r = document.documentElement;
  for (const k of FEAT_KEYS) r.classList.toggle('no-' + k, !S.feat[k]);
};
for (let k = TIPS.length - 1; k >= 0; k--) if (['feat', 'handle'].includes(TIPS[k][0])) TIPS.splice(k, 1);

/* ---------- お知らせ：「元に戻す」のボタンは出さない（右上の ↶ から戻せる）。記録した時は、お知らせ自体を出さない ---------- */
/* 「問題を追加」などの画面を開いている間は、その裏に隠れないように前へ出す。下のボタンに重ならないよう上に置く */
function raiseToast(t) {
  if (!t.showPopover) return;
  const over = $$('dialog[open]').some(d => !d._closeAnim);
  if (t.hasAttribute('popover')) t.removeAttribute('popover'); // 前の分を下ろす
  t.classList.toggle('over', over);
  t.classList.toggle('low', !!$$('dialog[open]').some(d => d.id === 'dMenu' && !d._closeAnim) && !$$('dialog[open]').some(d => d.id !== 'dMenu' && !d._closeAnim));
  if (!over) return;
  t.setAttribute('popover', 'manual');
  try { t.showPopover(); } catch (e) { t.removeAttribute('popover'); t.classList.remove('over'); }
}
{
  const t0 = toast;
  toast = function (msg, undo) {
    t0(msg, undo);
    const t = $('#toast'), b = t.querySelector('[data-act="tundo"]');
    if (b) b.remove();
    t.classList.remove('big');
    clearTimeout(tT);
    if (V41.quiet) { t.hidden = true; return; }
    raiseToast(t);
    tT = setTimeout(() => { t.hidden = true; undoFn = null; }, 2600);
  };
  const g0 = grade;
  grade = function (id, g) { V41.quiet = true; try { g0(id, g); } finally { V41.quiet = false; } };
}

/* ---------- 振動：iPhone は、指を離した時（押した扱いになる時）にだけ出せるので、そこまで待ってから出す ---------- */
const HAP_IOS = !navigator.vibrate && 'ontouchstart' in window;
let hapWant = 0;
const hapActive = () => { try { return !navigator.userActivation || navigator.userActivation.isActive; } catch (e) { return true; } };
function hapIos() { if (hapActive()) { hapWant = 0; iosHap(); } else hapWant = performance.now(); }
vib = function (ms) {
  if (S && S.feat && S.feat.haptic === false) return;
  try { if (navigator.vibrate) { navigator.vibrate(ms); return; } } catch (e) {}
  if (HAP_IOS) hapIos();
};
hapTick = function () {
  if (S && S.feat && S.feat.haptic === false) return;
  const now = performance.now();
  if (now - hapAt < 30) return;
  hapAt = now;
  try { if (navigator.vibrate) { navigator.vibrate(6); return; } } catch (e) {}
  if (HAP_IOS) hapIos();
};
for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, () => { if (hapWant && performance.now() - hapWant < 900) { hapWant = 0; iosHap(); } else hapWant = 0; }, true);

/* ---------- 動きのオン・オフ：先に切り替えの見た目を変え、重い切り替えは次のコマで行う（押した時に固まらないように） ---------- */
A.motion = id => {
  id = id === 'off' ? 'off' : 'on';
  if (V41.motion === id || (!V41.motion && curMotion() === id)) return;
  V41.motion = id;
  $$('#moSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  syncPill($('#moSeg'));
  try { localStorage.setItem('sf_motion', id); } catch (e) {}
  requestAnimationFrame(() => setTimeout(() => { document.documentElement.setAttribute('data-motion', id); }, 30));
};

/* ---------- 選ぶ部品：端末まかせの部品（select・日付・時刻）を、このアプリの画面で選ぶ形にする ----------
   元の部品は見えない形で残し（値の読み書きは今までどおり）、代わりのボタンを横に置く。押すと #dPk が下から出る */
const PK = { el: null, ym: '' };
const PK_SEL = 'select, input[type="date"], input[type="time"]';
const PK_IC = {
  sel: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  date: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  time: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  l: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  r: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
};
const pkDateTxt = v => (!isISO(v) ? '日付を選ぶ' : v.slice(0, 4) === TD.slice(0, 4) ? `${+v.slice(5, 7)}月${+v.slice(8)}日（${DN[dow(v)]}）` : `${v.slice(0, 4)}/${+v.slice(5, 7)}/${+v.slice(8)}（${DN[dow(v)]}）`);
/* 時間のホイール：なぞっている間、数字が行の真ん中へ少し吸い付く */
function whlMag(p) { const r = Math.round(p), x = p - r; return r + Math.sign(x) * Math.pow(Math.abs(x) * 2, 1.55) / 2; }
const pkSubjDot = v => { const s = S.subj.find(x => x.id === v); return s ? `<i class="sdot" style="--c:${s.color}"></i>` : ''; };
function pkPaint(el) {
  const b = el.nextElementSibling;
  if (!b || !b.hasAttribute('data-pkb')) return;
  const k = el.dataset.pk;
  let t = '', dot = '';
  if (k === 'sel') { const o = el.options[el.selectedIndex]; t = o ? o.textContent : '選ぶ'; if (o) dot = pkSubjDot(o.value); }
  else if (k === 'date') t = pkDateTxt(el.value);
  else t = /^\d{2}:\d{2}$/.test(el.value) ? el.value : '--:--';
  b.innerHTML = `${dot}<span class="pkb-t">${esc(t)}</span>${PK_IC[k]}`;
  b.disabled = !!el.disabled;
}
function pkEnhanceEl(el) {
  if (el.dataset.pk) return;
  const k = el.tagName === 'SELECT' ? 'sel' : el.type;
  el.dataset.pk = k;
  el.classList.add('pk-src');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pkb pkb-' + k;
  b.setAttribute('data-pkb', '');
  const al = el.getAttribute('aria-label');
  if (al) b.setAttribute('aria-label', al);
  el.after(b);
  const d = Object.getOwnPropertyDescriptor(k === 'sel' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value');
  Object.defineProperty(el, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); pkPaint(this); } });
  if (k === 'sel') new MutationObserver(() => pkPaint(el)).observe(el, { childList: true });
  pkPaint(el);
}
function pkScan(root) {
  if (root.matches && root.matches(PK_SEL)) pkEnhanceEl(root);
  if (root.querySelectorAll) root.querySelectorAll(PK_SEL).forEach(pkEnhanceEl);
}
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) pkScan(n); }).observe(document.body, { childList: true, subtree: true });
pkScan(document.body);
function pkTitle(el) {
  const w = el.closest('label, .fl, .lh-cols');
  const s = w && w.querySelector('span');
  return (s && s.textContent.trim()) || el.getAttribute('aria-label') || '選ぶ';
}
function pkCal() {
  const el = PK.el, v = el.value, [y, m] = PK.ym.split('-').map(Number), min = el.min || '', max = el.max || '';
  const days = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, pre = `${y}-${p2(m)}-`, t = today();
  let h = `<div class="pk-nav"><button type="button" class="ib" data-act="pkmon" data-id="-1" aria-label="前の月">${PK_IC.l}</button><b>${y}年${m}月</b><button type="button" class="ib" data-act="pkmon" data-id="1" aria-label="次の月">${PK_IC.r}</button></div>
   <div class="pk-wd">${ORDER.map(d => `<span>${DN[d]}</span>`).join('')}</div><div class="pk-grid">${'<span></span>'.repeat(off)}`;
  for (let d = 1; d <= days; d++) {
    const iso = pre + p2(d), dis = (min && iso < min) || (max && iso > max);
    h += `<button type="button" class="pk-d${iso === v ? ' on' : ''}${iso === t ? ' td' : ''}" data-act="pkday" data-id="${iso}" ${dis ? 'disabled' : ''} aria-label="${m}月${d}日">${d}</button>`;
  }
  const tdis = (min && t < min) || (max && t > max);
  h += `</div><div class="pk-foot"><button type="button" class="btn" data-act="pkday" data-id="${t}" ${tdis ? 'disabled' : ''}>今日にする</button></div>`;
  $('#pkBody').innerHTML = h;
}
function pkOpen(el) {
  PK.el = el;
  const k = el.dataset.pk, body = $('#pkBody');
  $('#pkTtl').textContent = pkTitle(el);
  if (k === 'sel') {
    body.innerHTML = `<div class="pk-list">${[...el.options].map((o, i) => `<button type="button" class="pk-opt${i === el.selectedIndex ? ' on' : ''}" data-act="pkpick" data-id="${i}">${pkSubjDot(o.value)}<span class="grow">${esc(o.textContent)}</span><span class="pk-chk">${i === el.selectedIndex ? SVG.check : ''}</span></button>`).join('')}</div>`;
  } else if (k === 'date') {
    const v = isISO(el.value) ? el.value : today();
    PK.ym = v.slice(0, 7);
    pkCal();
  } else {
    const v = /^\d{2}:\d{2}$/.test(el.value) ? el.value : fmtHM(Date.now());
    WH.tp = { v: +v.slice(0, 2) * 60 + +v.slice(3), step: 1, maxH: 23 };
    const col = (kk, u) => `<div class="whl-col" data-k="${kk}" data-u="${u}" tabindex="0" role="spinbutton" aria-label="${u}">${'<div class="whl-i"></div>'.repeat(WH_K * 2 + 1)}</div>`;
    body.innerHTML = `<div class="whl" data-whl="tp" role="group" aria-label="時刻">${col('h', '時')}${col('m', '分')}</div>
     <div class="whl-btns"><button type="button" class="btn" data-act="pknow">いまの時刻</button><button type="button" class="btn p" data-act="pktime">決定</button></div>`;
  }
  openD('dPk');
  if (k === 'time') { whlSync($('#dPk')); requestAnimationFrame(() => whlSync($('#dPk'))); }
  else { const on = body.querySelector('.pk-opt.on'); if (on) on.scrollIntoView({ block: 'center' }); }
}
function pkSet(v) {
  const el = PK.el;
  closeD('dPk');
  if (!el || !el.isConnected) return;
  if (el.dataset.pk === 'sel') el.selectedIndex = +v; else el.value = v;
  pkPaint(el);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pkb]');
  if (!b) return;
  const el = b.previousElementSibling;
  if (el && el.dataset.pk) { e.preventDefault(); pkOpen(el); }
});
Object.assign(A, {
  pkpick: i => pkSet(i),
  pkday: id => pkSet(id),
  pkmon: d => { let [y, m] = PK.ym.split('-').map(Number); m += +d; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } PK.ym = `${y}-${p2(m)}`; pkCal(); },
  pktime: () => pkSet(p2(Math.floor(WH.tp.v / 60)) + ':' + p2(WH.tp.v % 60)),
  pknow: () => pkSet(fmtHM(Date.now())),
  pknone: () => pkSet('')
});

/* ---------- 科目：並べて見せず、押して一覧から選ぶ（科目が増えても選びやすい） ---------- */
let spk = null;
const subjBtn = (act, cur, right = '') => {
  const all = cur === 'all', s = all ? null : sub(cur);
  return `<button type="button" class="sjb" data-act="${act}" aria-haspopup="dialog">${all ? '<i class="sdot all"></i>' : `<i class="sdot" style="--c:${s.color}"></i>`}<span class="sjb-n">${all ? 'すべての科目' : esc(s.name)}</span><span class="sjb-r">${right}</span>${SVG.down}</button>`;
};
function subjPickOpen(o) { spk = o; rSubjPick(); openD('dSubjPick'); }
rSubjPick = function () {
  const o = spk || { cur: sid, all: false };
  const rows = (o.all ? [{ id: 'all', name: 'すべての科目', color: '' }] : []).concat(S.subj);
  $('#subjPickList').innerHTML = `<div class="pk-list">${rows.map(x => {
    const on = x.id === o.cur, n = x.id === 'all' ? S.items.length : S.items.filter(i => i.sid === x.id).length, dn = x.id === 'all' ? 0 : dueOfSubj(x.id);
    return `<button type="button" class="pk-opt${on ? ' on' : ''}" data-act="subjpicked" data-id="${esc(x.id)}">${x.id === 'all' ? '<i class="sdot all"></i>' : `<i class="sdot" style="--c:${x.color}"></i>`}<span class="grow">${esc(x.name)}</span><span class="pk-m">${dn ? `<b>今日 ${dn}</b>` : ''}${n}問</span><span class="pk-chk">${on ? SVG.check : ''}</span></button>`;
  }).join('')}</div>`;
};
rSubjSwitch = function (box) {
  if (!box) return;
  const dn = dueOfSubj(sid);
  box.innerHTML = subjBtn('subjpick', sid, dn ? `<b class="sjb-due">今日 ${dn}問</b>` : `全${S.items.filter(i => i.sid === sid).length}問`);
};
Object.assign(A, {
  subjpick: () => subjPickOpen({ cur: sid, onPick: id => A.sub(id) }),
  subjpicked: id => { const o = spk; closeD('dSubjPick'); if (o && o.onPick) o.onPick(id); },
  anapick: () => subjPickOpen({ cur: anaSid, all: true, onPick: id => { anaSid = id; rAna(); } }),
  tmpick: () => subjPickOpen({ cur: tmSid(), onPick: id => A.tmsid(id) })
});

/* ---------- 消す：行を左へスワイプすると「削除」が出る（.swr > .swr-in ＋ .swr-del） ----------
   v54 で作り直した。前の作りは、指を 12px 動かすまで行が動かず、そこで 14px 飛んでいた。
   離した時の速さも見ていなかったので、軽くはじいても開かなかった。
   ・動き出しで飛ばない（横に動かしたと分かった所を起点にして、そこから指と同じだけ動く）
   ・赤い面は行の右のふちに付いていて、行といっしょに出てくる。「削除」の文字は、見えている赤の真ん中で、
     出るにつれて濃く・少し大きくなる
   ・離した時は、指の速さも見る（軽くはじけば開く・閉じる）。止まる時は、離した速さを引きつぐ「ばね」の動き
   ・「削除」より先へ引くと、赤がのびて、だんだん重くなる
   ・入力欄（科目名など）の上からでもスワイプできる（書いている途中の欄は別）
   ・一覧をスクロールしたら、開いていた行は閉じる
   ・「削除」を押すと、行が左へ流れてから、下の中身が上へ寄る
   ・動かすのは transform と opacity だけ。止まるまでの動きは、コマを先に計算してブラウザにまかせる */
bindSwipe = function () {};
const swDel = (act, id, label = '削除') => `<button type="button" class="swr-del" data-act="${act}" data-id="${esc(id)}" tabindex="-1"><span class="swr-lb">${label}</span></button>`;
(function swipeDel() {
  const W = 84;      // 「削除」の幅
  const SLOP = 8;    // 横に動かしたと見なすまでの長さ
  const OMEGA = 26;  // ばねの強さ（大きいほど早く止まる）
  const TWO = { sdel: 1, adel: 1 }; // 2回押して消すもの（1回目は「削除を確定」に変わるだけ）
  let st = null, open = null, openSc = null, openTop = 0, eatTap = 0;

  const parts = el => {
    const inn = el.querySelector(':scope > .swr-in'), del = el.querySelector(':scope > .swr-del');
    return inn && del ? { el, inn, del, lb: del.querySelector('.swr-lb') } : null;
  };
  /* 行の位置 x（0＝閉じている、-W＝開いている）から、文字の位置・濃さ・大きさを決める */
  const lbOf = x => { const r = -x, o = Math.max(0, Math.min(1, (r - 16) / 40)); return [(r - W) / 2, o, 0.84 + 0.16 * o]; };
  const T = x => `translate3d(${x.toFixed(2)}px, 0, 0)`;
  const TL = x => { const [dx, , s] = lbOf(x); return `translate3d(${dx.toFixed(2)}px, 0, 0) scale(${s.toFixed(3)})`; };
  const paint = (p, x) => {
    p.inn.style.transform = p.del.style.transform = T(x);
    if (p.lb) { p.lb.style.transform = TL(x); p.lb.style.opacity = lbOf(x)[1].toFixed(3); }
  };
  const clear = p => {
    p.inn.style.transform = p.del.style.transform = '';
    if (p.lb) { p.lb.style.transform = ''; p.lb.style.opacity = ''; }
  };
  /* いま見えている位置（動いている途中でも） */
  const curX = p => { try { return new DOMMatrixReadOnly(getComputedStyle(p.inn).transform).m41 || 0; } catch (e) { return 0; } };
  /* 動いている途中なら、その場で止める */
  const halt = p => {
    const a = p.el._swA;
    if (!a) return null;
    const x = curX(p);
    p.el._swA = null;
    a.forEach(k => { try { k.cancel(); } catch (e) {} });
    paint(p, x);
    return x;
  };
  /* ばねで止める：from → to。v は離した時の速さ（px／ミリ秒。左が負） */
  const glide = (p, from, to, v, done) => {
    halt(p);
    const fin = () => { if (to) paint(p, to); else clear(p); if (done) done(); };
    if (reduceMotion() || (Math.abs(from - to) < 0.5 && Math.abs(v) < 0.05)) { fin(); return; }
    const A = from - to, B = v * 1000 + OMEGA * A, xs = [];
    let n = 0;
    for (let i = 0; i <= 40; i++) { // 40コマ × 12.5ミリ秒 ＝ 長くても 0.5秒
      const t = i * 0.0125;
      let x = to + (A + B * t) * Math.exp(-OMEGA * t);
      if (x > 0) x = 0;
      xs.push(x);
      if (Math.abs(x - to) > 0.3) n = i;
    }
    n = Math.max(4, Math.min(40, n + 1));
    xs.length = n + 1;
    xs[n] = to;
    const opt = { duration: n * 12.5, easing: 'linear', fill: 'both' };
    const a = [p.inn.animate(xs.map(x => ({ transform: T(x) })), opt), p.del.animate(xs.map(x => ({ transform: T(x) })), opt)];
    if (p.lb) a.push(p.lb.animate(xs.map(x => ({ transform: TL(x), opacity: lbOf(x)[1] })), opt));
    p.el._swA = a;
    a[0].onfinish = () => {
      if (p.el._swA !== a) return;
      p.el._swA = null;
      fin();
      a.forEach(k => { try { k.cancel(); } catch (e) {} });
    };
  };
  /* 「削除を確定」を、元の「削除」に戻す */
  const disarm = b => {
    if (!b || !b.dataset.arm) return;
    delete b.dataset.arm;
    clearTimeout(b._armTimer);
    const lb = b.querySelector('.swr-lb');
    if (lb) lb.textContent = b.dataset.origTxt || '削除';
    b.classList.remove('confirm-arm');
  };
  /* 開く・閉じる（x は今の位置、v は離した時の速さ） */
  const settle = (p, x, opn, v) => {
    const el = p.el;
    el.classList.add('sw-on');
    el.classList.toggle('sw-open', opn);
    if (opn) {
      if (open && open !== el) shut(open);
      open = el;
      openSc = scrollerOf(el);
      openTop = openSc.scrollTop;
    } else {
      if (open === el) open = null;
      disarm(p.del);
    }
    glide(p, x, opn ? -W : 0, v, () => { if (!opn && !el.classList.contains('sw-open')) el.classList.remove('sw-on'); });
  };
  const shut = el => {
    if (!el) return;
    if (open === el) open = null;
    const p = el.isConnected ? parts(el) : null;
    if (p) settle(p, curX(p), false, 0);
  };
  V41.swShut = () => shut(open);
  /* その行が入っている、スクロールする箱 */
  const scrollerOf = el => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (n === scr || n.tagName === 'DIALOG') return n;
      if (n.scrollHeight > n.clientHeight + 1) { const oy = getComputedStyle(n).overflowY; if (oy === 'auto' || oy === 'scroll') return n; }
    }
    return scr;
  };

  /* 2回押して消すもの：1回目は、文字だけを「削除を確定」に替える（文字を入れている箱は残す） */
  const arm0 = armDeleteBtn;
  armDeleteBtn = function (b) {
    const lb = b.classList.contains('swr-del') ? b.querySelector('.swr-lb') : null;
    if (!lb) return arm0(b);
    if (b.dataset.arm) return true;
    b.dataset.arm = '1';
    b.dataset.origTxt = lb.textContent;
    lb.textContent = '削除を確定';
    b.classList.add('confirm-arm');
    fxClass(lb, 'fx-pop', 360);
    clearTimeout(b._armTimer);
    b._armTimer = setTimeout(() => { if (b.isConnected) disarm(b); }, 3500);
    return false;
  };

  /* 横に動かしたと分かったら、そこを起点にして始める（行が飛ばない）。始めない時は false */
  const begin = (s, e) => {
    if (s.seg && e.timeStamp - s.t0 > 150) { st = null; return false; } // 切り替えの上で少し待ってから動かした：切り替えの操作
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { st = null; return false; } // たてに動かした：スクロールにまかせる
    if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(dy) * 1.2) return false;
    if (!s.base && dx > 0) { st = null; return false; } // 閉じている行を右へ：何もしない
    s.on = true;
    if (s.seg && lgS.cancel) lgS.cancel();
    s.x0 += Math.sign(dx) * SLOP; // 気づくまでに動いた分だけ引く。そこから先は、指と同じだけ動く
    s.el.classList.add('sw-on');
    try { s.el.setPointerCapture(e.pointerId); } catch (_) {}
    return true;
  };
  /* 指の位置から、行の位置を決める。「削除」より先へ引くと、だんだん重くなる */
  const posOf = (s, cx) => {
    let x = s.base + (cx - s.x0) / s.z;
    if (x > 0) x = 0;
    else if (x < -W) { const o = -W - x, d = s.rw; x = -W - (1 - 1 / (o * 0.55 / d + 1)) * d; }
    return x;
  };

  const end = e => {
    const s = st;
    if (!s || (e && e.pointerId !== s.pid)) return;
    st = null;
    const cancel = !e || e.type === 'pointercancel';
    if (!cancel) {
      // 離した所までを数える（すばやくはじいた時は、動いた知らせが1回しか来ないことがある）
      const lp = s.pts[s.pts.length - 1];
      if (e.clientX !== lp[1] || e.timeStamp - lp[0] > 40) s.pts.push([e.timeStamp, e.clientX]);
      if (s.on || begin(s, e)) paint(s, s.x = posOf(s, e.clientX));
    }
    if (!s.on) {
      // 開いている行（止まりかけの行）の、削除ではない所を押した時は、閉じるだけ
      if (s.base || s.halted) { shut(s.el); if (!cancel) { _noClickUntil = Math.max(_noClickUntil, Date.now() + 300); eatTap = Date.now(); } }
      return;
    }
    _noClickUntil = Math.max(_noClickUntil, Date.now() + 300);
    eatTap = Date.now();
    // 離す直前（0.09秒）の指の速さ。止めてから離した時は 0 になる
    const last = s.pts[s.pts.length - 1], first = s.pts.find(q => last[0] - q[0] <= 90) || last;
    const v = last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) / s.z : 0; // px／ミリ秒（左が負）
    const was = s.base <= -W / 2;
    const opn = cancel ? was : v < -0.25 ? true : v > 0.25 ? false : s.x < -W * 0.45;
    if (opn && !was) vib(6);
    settle(s, s.x, opn, Math.max(-3, Math.min(3, v)));
  };

  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (st && st.on) {
      if (!e.isPrimary) return; // なぞっている途中に、別の指が触れても、そのまま続ける
      end(null); // （前の指が離れた知らせが、届かなかった時のため）
    }
    const t = e.target, el = t.closest && t.closest('.swr');
    if (open && !open.isConnected) open = null;
    if (open && open !== el) shut(open);
    st = null;
    if (!el || cardDrag || el._swBusy) return;
    if (t.closest('.drag-h')) { if (el === open) { shut(el); _noClickUntil = Math.max(_noClickUntil, Date.now() + 350); } return; } // 並べ替えの＝に触れた時、開いていたら閉じる（押したことにはしない）
    if (t.closest('.swr-del, textarea, .hist, .swatches, .sw')) return;
    const sg = !!t.closest('.seg');
    const inp = t.closest('input');
    if (inp && (e.pointerType === 'mouse' || document.activeElement === inp)) return; // 書いている途中の欄と、マウスは今までどおり
    const p = parts(el);
    if (!p) return;
    const hx = halt(p), base = hx !== null ? hx : el.classList.contains('sw-open') ? -W : 0;
    st = { ...p, pid: e.pointerId, x0: e.clientX, y0: e.clientY, z: el.currentCSSZoom || 1, base, x: base, on: false, halted: hx !== null, seg: sg, t0: e.timeStamp, pts: [[e.timeStamp, e.clientX]], rw: el.offsetWidth || 320 };
  }, true);

  document.addEventListener('pointermove', e => {
    const s = st;
    if (!s || e.pointerId !== s.pid) return;
    if (cardDrag) { st = null; if (s.on || s.halted) shut(s.el); return; }
    s.pts.push([e.timeStamp, e.clientX]);
    if (s.pts.length > 8) s.pts.shift();
    if (!s.on && !begin(s, e)) { if (!st && s.halted) shut(s.el); return; } // 取りやめた時、止まりかけの行は閉じる
    paint(s, s.x = posOf(s, e.clientX));
  }, true);

  document.addEventListener('pointerup', end, true);
  document.addEventListener('pointercancel', end, true);
  document.addEventListener('touchmove', e => { if (st && st.on && e.cancelable) e.preventDefault(); }, { passive: false });
  /* 行を閉じただけ・動かしただけの時は、「押した」ことにしない（入力欄にカーソルが入って、キーボードが出るのを防ぐ） */
  document.addEventListener('touchend', e => { if (eatTap && Date.now() - eatTap < 150 && e.cancelable) e.preventDefault(); eatTap = 0; }, { capture: true, passive: false });
  document.addEventListener('mousedown', e => { const r = e.target.closest && e.target.closest('.swr.sw-open'); if (r && !e.target.closest('.swr-del')) e.preventDefault(); }, true);
  /* 一覧をスクロールしたら、開いていた行は閉じる */
  document.addEventListener('scroll', () => {
    if (!open || st) return;
    if (!open.isConnected) { open = null; return; }
    if (openSc && Math.abs(openSc.scrollTop - openTop) > 6) shut(open);
  }, { capture: true, passive: true });

  /* ---------- 「削除」を押した時：行が左へ流れてから消え、下の中身が上へ寄る ---------- */
  /* 消したあと：下にあった部品を、元の位置から今の位置へ動かす（位置を測って合わせるので、ずれが残らない） */
  function flip(P, sc, r0, pb) {
    const pa = P.getBoundingClientRect(), shift = pa.top - pb.top, dH = pb.height - pa.height; // shift＝全体が動いた分、dH＝一覧が縮んだ分
    if (Math.abs(shift) > 400 || Math.abs(dH) > 900 || (Math.abs(dH) < 1 && Math.abs(shift) < 1)) return;
    const y = r0.top + shift - 1, far = innerHeight + Math.abs(dH) + 40, m = new Map();
    const okX = r => r.right > r0.left + 1 && r.left < r0.right - 1; // 横に並んだ別の列は動かさない
    const flow = c => { const ps = getComputedStyle(c).position; return ps === 'static' || ps === 'relative'; };
    const add = (c, d) => m.set(c, (m.get(c) || 0) + d);
    const walk = n => {
      for (const c of n.children) {
        const r = c.getBoundingClientRect();
        if ((!r.width && !r.height) || !okX(r)) continue;
        if (r.top >= y) { if (r.top < far && flow(c)) add(c, dH); }
        else if (r.bottom > y + 2) walk(c);
      }
    };
    if (Math.abs(dH) >= 1) {
      walk(P);
      for (let n = P; n && n !== sc && n.parentElement; n = n.parentElement) {
        for (let s = n.nextElementSibling; s; s = s.nextElementSibling) {
          const r = s.getBoundingClientRect();
          if ((r.width || r.height) && okX(r) && r.top < far && flow(s)) add(s, dH);
        }
        if (n.parentElement === sc) break;
      }
    }
    // いちばん下までスクロールしていた時は、全体が下がる。その分も合わせる
    if (Math.abs(shift) >= 1) for (const c of sc.children) { const r = c.getBoundingClientRect(); if ((r.width || r.height) && flow(c)) add(c, -shift); }
    m.forEach((d, c) => {
      if (Math.abs(d) < 1) return;
      c.animate([{ transform: `translate3d(0, ${(d / (c.currentCSSZoom || 1)).toFixed(1)}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    });
  }
  function remove(el, run) {
    const p = parts(el);
    if (!p || reduceMotion()) { run(); if (p && el.isConnected) shut(el); return; } // 動きオフの時は、すぐに消す（消せなかった時は、行を閉じる）
    el._swBusy = true;
    if (open === el) open = null;
    vib(10);
    _noClickUntil = Math.max(_noClickUntil, Date.now() + 450);
    halt(p);
    const x0 = curX(p), out = -((el.offsetWidth || 320) + 20);
    const o1 = { duration: 180, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)', fill: 'both' };
    const an = [
      p.inn.animate([{ transform: T(x0) }, { transform: T(out) }], o1),
      p.del.animate([{ transform: T(x0) }, { transform: T(out) }], o1),
      el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 180, easing: 'linear', fill: 'both' })
    ];
    if (p.lb) an.push(p.lb.animate([{ transform: TL(x0), opacity: 1 }, { transform: TL(out), opacity: 1 }], o1));
    let did = false;
    const fin = () => {
      if (did) return;
      did = true;
      const live = el.isConnected, P = live && el.parentElement ? el.parentElement.closest('[id]') : null, sc = live ? scrollerOf(el) : null;
      const r0 = live ? el.getBoundingClientRect() : null, pb = P ? P.getBoundingClientRect() : null;
      try { run(); }
      finally {
        an.forEach(k => { try { k.cancel(); } catch (e) {} });
        el._swBusy = false;
      }
      if (el.isConnected) { shut(el); return; } // 消せなかった時（最後の1つ など）は、行を元へ戻す
      if (P && P.isConnected && pb && r0) flip(P, sc, r0, pb);
    };
    an[0].onfinish = fin;
    setTimeout(fin, 320); // 動きが途中で止められた時のため
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.swr-del');
    if (!b || Date.now() < _noClickUntil) return;
    const el = b.closest('.swr'), f = A[b.dataset.act];
    if (!el || !f) return;
    if (el._swBusy) { e.stopPropagation(); e.preventDefault(); return; }
    if (TWO[b.dataset.act] && !b.dataset.arm) return; // 1回目は「削除を確定」に変わるだけ
    e.stopPropagation();
    e.preventDefault();
    remove(el, () => f(b.dataset.id, b, e));
  }, true);
})();

/* ---------- ホーム：今日の復習（連続日数つき）と、試験日・目標だけ ---------- */
rDash = function () {
  const dueAll = S.items.filter(isDue).sort(byNext), due = applyFocus(dueAll);
  const doneT = S.items.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length;
  const tot = due.length + doneT, pct = tot ? Math.round(doneT / tot * 100) : 0, w = weekCmp();
  const { streak } = calcStreak(), sDays = studyDays();
  const greet = !due.length
    ? (tot ? '今日の分はおわりました。おつかれさま！' : (S.items.length ? '今日の復習はありません' : 'まず、問題を追加しよう'))
    : !doneT ? '今日も1問から始めよう' : `あと${due.length}問。この調子！`;
  const wkDays = w.days.map(x => {
    const on = sDays.has(x.a), st = on ? 'on' : x.a > TD ? 'fu' : '';
    return `<div class="hw-d ${st}${x.a === TD ? ' td' : ''}"><span>${DN[dow(x.a)]}</span><i aria-label="${on ? '勉強した日' : x.a > TD ? 'これから' : '勉強していない日'}">${on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9"/></svg>' : ''}</i></div>`;
  }).join('');
  const flame = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5c.4 3-1.3 4.7-2.9 6.3C7.6 10.3 6 12 6 14.8 6 18.4 8.7 21 12 21s6-2.6 6-6.2c0-2.3-1-4-2.2-5.4-.3 1.4-1 2.4-2.1 2.9.4-3.6-.6-7-1.7-8.8Z"/></svg>';
  $('#hero').innerHTML = `
  <div class="hero-greet">${greet}</div>
  <div class="hero-top">
   <div class="grow">
    <div class="mut">${md(TD)}（${DN[new Date().getDay()]}）の復習</div>
    ${due.length ? `<div class="big"><span>残り</span><b>${due.length}</b><span>問</span></div>` : tot ? `<div class="big"><b>達成済み</b></div>` : `<div class="big"><span>残り</span><b>0</b><span>問</span></div>`}
    <div class="hstats" style="margin-top:4px"><span>今日解いた <b>${doneT}</b>問</span></div>
   </div>
   <div class="ring hero-ring" style="--p:${pct}" role="img" aria-label="今日の${tot}問のうち${doneT}問おわり"><b>${doneT}<small>/${tot}</small></b></div>
  </div>
  <div class="hero-actions">
   <button type="button" class="btn p main-cta" data-act="${S.items.length ? 'godue' : 'addfirst'}">${due.length ? `復習を始める（${due.length}問）` : S.items.length ? '進捗表を開く' : '最初の問題を追加する'}</button>
  </div>
  <div class="hero-wk">
   <div class="hw-streak"><span class="hw-fl">${flame}</span><b>${streak}</b><small>日連続</small></div>
   <div class="hw-days">${wkDays}</div>
  </div>`;
  rBanners(dueAll);
  rGoalCard(S.items.filter(i => !i.done).length);
};
A.godue = () => {
  const dueSubj = S.subj.find(s => S.items.some(i => i.sid === s.id && isDue(i)));
  if (dueSubj) sid = dueSubj.id;
  else if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
  const act = activeFlts(), df = act.find(f => f.rule === 'due'), af = act.find(f => f.rule === 'all') || act[0];
  flt = dueSubj && df ? df.id : af.id;
  // 前の検索が残っていると、今日の問題が一覧に出ないので、検索をやめる
  qTxt = '';
  $('#qIn').value = '';
  $('#qBar').dataset.open = '0';
  if (tab === 'rev') { render(); scr.scrollTop = 0; }
  else switchTab('rev');
};

/* ---------- 進捗表：カード ----------
   今日やる問題：題名／段階と記録／メモ／できた・あいまい・できない
   それ以外の問題：題名と次回の日だけの低い行（押すと、くわしい画面で記録できる） */
card = function (i, iv) {
  const done = !!i.done, du = isDue(i), fr = isFresh(i), inD = !done && !fr && i.next ? dd(TD, i.next) : null, id = esc(i.id);
  const when = done ? '<span class="tag done">完了</span>' : fr ? '<span class="tag" title="まだ解いていません">未実施</span>' : du ? '<span class="tag due">今日</span>' : inD === 1 ? '<span class="tag">明日</span>' : inD != null ? `<span class="tag" title="次回の日付">${md(i.next)}</span>` : '';
  const hs = i.hist.slice(-8);
  const hist = i.hist.length ? `<span class="hgs" aria-label="これまでの記録 ${i.hist.map(h => h.g).join(' ')}">${i.hist.length > 8 ? '<i>…</i>' : ''}${hs.map(h => `<b class="hg${h.g}">${h.g}</b>`).join('')}</span>` : '';
  const canSort = (S.sort || 'reg') === 'reg' && !qTxt.trim();
  const stTxt = done ? '完了' : i.stage >= 1 ? `段階${Math.min(5, i.stage)}・${i.hist.length}回` : 'まだ解いていません';
  return `<article class="pc swr ${du ? 'due' : 'slim'} ${done ? 'done' : ''}" data-item-id="${id}">
 <div class="swr-in">
  <div class="pc-h">
   <div class="pc-title-box" data-act="edit" data-id="${id}"><div class="lb">${esc(i.label) || '（名前なし）'}</div></div>
   <div class="pc-top-actions">${when}${moreBtn(i)}${canSort ? `<span class="drag-h" aria-label="長押しして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>` : ''}</div>
  </div>
  <div class="meta pc-meta" data-act="edit" data-id="${id}"><span>${stTxt}</span>${hist}${i.memo ? `<span class="pc-memo">${esc(i.memo)}</span>` : ''}</div>
  ${du || fr ? gradeRowBtns(i, iv) : ''}
 </div>
 ${swDel('idel', i.id)}
</article>`;
};
const GFX = {
  A: ['できた', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="gfx-p" pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>'],
  B: ['あいまい', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="gfx-p" pathLength="1" d="M4 13c2.5-4 5-4 8 0s5.500 4 8 0"/></svg>'],
  C: ['できない', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="gfx-p" pathLength="1" d="M4 8a8.500 8.500 0 1 1 1.500 9.500"/><path d="M4 3.500V8h4.500"/></svg>']
};
A.g = (id, b) => {
  const now = Date.now();
  if (now - (_lastG.get(id) || 0) < 900) return;
  _lastG.set(id, now);
  vib(8);
  const g = b.dataset.g;
  if ($('#dQuick').open) { grade(id, g); setTimeout(() => closeD('dQuick'), 120); return; }
  const el = b.closest('.pc');
  const boxOf = () => (curView() === 'card' ? $('#cardList') : $('#tbl'));
  const run = () => { const pm = captureListPositions(boxOf()); grade(id, g); playListFlip(boxOf(), pm); };
  const it = S.items.find(x => x.id === id);
  if (!el || !it) { run(); return; }
  // 出来に合わせた軽い合図を出してから、一覧から外す
  const r = step(it.stage, TD, g, IV()), leave = willLeaveCurrentList(id, 'g', g), slow = !reduceMotion();
  const ov = document.createElement('div');
  ov.className = 'gfx g' + g;
  ov.innerHTML = `<span class="gfx-ic">${GFX[g][1]}</span><b>${GFX[g][0]}</b><small>次回 ${md(r.next)}</small>`;
  el.appendChild(ov);
  el.classList.add('gfx-on');
  setTimeout(() => {
    if (leave && slow && el.isConnected) { el.classList.add('gfx-out'); setTimeout(run, 170); }
    else run();
  }, slow ? 620 : 420);
};
A.idel = id => {
  const k = S.items.findIndex(x => x.id === id);
  if (k < 0) return;
  const [it] = S.items.splice(k, 1);
  commit();
  toast('問題を削除しました（右上の ↶ で戻せます）', () => { S.items.splice(k, 0, it); commit(); });
};
/* 追加：追加したことだけを短く知らせる */
hrow = function (h, k) {
  return `<div class="hr swr" data-g="${h.g}"><div class="swr-in"><span class="hn">${k + 1}回目</span><input type="date" max="${today()}" value="${esc(h.d)}" data-chg="hd" aria-label="実施日"><div class="seg">${['A', 'B', 'C'].map(g => `<button type="button" class="${g === h.g ? 'on' : ''}" data-act="hg" data-id="${g}">${g}</button>`).join('')}</div></div>${swDel('hdel', '')}</div>`;
};

/* ---------- 絞り込みボタンの編集：並べ替えの＝は右、消すのはスワイプ ---------- */
rFltEdit = function () {
  const fl = getFlts(), onCnt = fl.filter(x => x.on).length, listEl = $('#fltEditList');
  if (!listEl) return;
  listEl.innerHTML = fl.map(f => `
   <div class="fltr swr ${f.on ? '' : 'off'}" data-id="${esc(f.id)}" data-item-id="${esc(f.id)}">
    <div class="swr-in">
     <button type="button" class="sw ${f.on ? 'on' : ''}" data-act="flttgl" data-id="${esc(f.id)}" role="switch" aria-checked="${!!f.on}" aria-label="表示する"></button>
     <input class="flt-lbl" value="${esc(f.label)}" data-chg="fltlbl" data-id="${esc(f.id)}" placeholder="表示名" aria-label="ボタンの名前">
     <span class="drag-h" aria-label="長押しして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>
     <select class="flt-rule" data-chg="fltrule" data-id="${esc(f.id)}" aria-label="出す問題">${FLT_RULES.map(([rk, rl]) => `<option value="${rk}" ${f.rule === rk ? 'selected' : ''}>${rl}</option>`).join('')}</select>
     <select class="flt-bdg" data-chg="fltbdg" data-id="${esc(f.id)}" aria-label="数の出し方">${FLT_BDGS.map(([bk, bl]) => `<option value="${bk}" ${f.bdg === bk ? 'selected' : ''}>${bl}</option>`).join('')}</select>
    </div>
    ${swDel('fltdel', f.id)}
   </div>`).join('');
  const info = $('#fltCntInfo');
  if (info) info.textContent = `表示中 ${onCnt}個 / 全${fl.length}個`;
  rSortOpts();
};

/* ---------- 設定：科目・音と振動・使い方ガイドも、設定の中で開く ---------- */
Object.assign(SECT_TITLES, { home: '設定', subj: '科目・単元', goal: '目標', app: '通知', iv: '復習間隔', data: 'バックアップ', view: '表示', acct: 'アカウント', snd: '音と振動', gd: '使い方ガイド' });
function gdReset() { gdOpen = 'daily'; const q = $('#gdQ'); if (q) q.value = ''; }
{
  const s0 = showMenuSect;
  showMenuSect = function (sect) {
    if (menuSect === 'gd' && sect !== 'gd') gdReset();
    s0(sect);
    if (menuSect === 'gd') rGd();
  };
  // 設定を閉じたら、使い方ガイドは最初の状態に戻す
  $('#dMenu').addEventListener('close', () => { gdReset(); subjColorOpen = null; });
  const m0 = rMenu;
  rMenu = function () {
    m0();
    rAcList();
    const a = $('#msSubSnd');
    if (a) a.textContent = `${(TM_SNDS.find(x => x[0] === tmSndId()) || TM_SNDS[0])[1]}・振動${S.feat.haptic !== false ? 'オン' : 'オフ'}`;
    $('#msSubView').textContent = `${curTheme() === 'dark' ? 'ダーク' : curTheme() === 'light' ? 'ホワイト' : '自動'}・動き${(V41.motion || curMotion()) === 'off' ? 'オフ' : 'オン'}`;
    if (menuSect === 'subj') rSubjSheet();
    if (menuSect === 'snd') rSnd();
  };
}
function rAcList() {
  $('#acList').innerHTML = R.profiles.map(p => {
    const cur = p.id === R.active, st = R.data[p.id];
    const inner = `<input value="${esc(p.name)}" data-chg="acrn" data-id="${esc(p.id)}" class="grow" aria-label="アカウント名"><span class="mut" style="white-space:nowrap">${st ? st.items.length : 0}問</span>${cur ? '<span class="tag due">使用中</span>' : `<button type="button" class="btn sm p" data-act="asw" data-id="${esc(p.id)}">切り替え</button>`}`;
    return cur ? `<div class="li ac-row"><div class="swr-in">${inner}</div></div>` : `<div class="li ac-row swr"><div class="swr-in">${inner}</div>${swDel('adel', p.id)}</div>`;
  }).join('') + (R.profiles.length > 1 ? '<div class="mut swr-hint">使っていないアカウントは、左へスワイプで削除できます。</div>' : '');
}
rSubjSheet = function () {
  const box = $('#subjList2');
  if (!box) return;
  box.innerHTML = S.subj.map(s => {
    const n = S.items.filter(i => i.sid === s.id).length, open = subjColorOpen === s.id;
    return `<div class="srow swr ${open ? 'open' : ''}" data-sid="${esc(s.id)}">
      <div class="swr-in">
       <div class="srow-main">
        <button type="button" class="cdotbtn" data-act="scolorpick" data-id="${esc(s.id)}" style="--c:${s.color}" aria-label="${esc(s.name)}の色を選ぶ" aria-expanded="${open}"></button>
        <input value="${esc(s.name)}" data-chg="srn" data-id="${esc(s.id)}" class="grow" aria-label="科目名">
        <span class="mut" style="white-space:nowrap">${n}問</span>
        <span class="drag-h" role="button" tabindex="0" aria-label="長押しして並べ替え" title="長押しして並べ替え">${SVG.grip}</span>
       </div>
       ${open ? `<div class="swatches" role="radiogroup" aria-label="色">${SUBJ_COLORS.map((c, j) => `<button type="button" class="swatch ${c === s.color ? 'on' : ''}" data-act="scolorset" data-id="${esc(s.id)}" data-c="${c}" style="--c:${c}" role="radio" aria-checked="${c === s.color}" aria-label="${SUBJ_COLOR_NAMES[j]}" title="${SUBJ_COLOR_NAMES[j]}"></button>`).join('')}</div>` : ''}
      </div>
      ${S.subj.length > 1 ? swDel('sdel', s.id) : ''}
     </div>`;
  }).join('');
};
openSubjSheet = function (colorFor) { subjColorOpen = colorFor || null; A.subjsheet(); };
/* 目標試験の編集：始まる時刻（g.t）、申し込みの締め切り（g.ap）、申し込み済み（g.apd）。どれも空でよい */
let goalEd = '';
const goalForm = g => `<form class="gl-ed" data-id="${esc(g.id)}" autocomplete="off">
  <label class="fl"><span>試験名</span><input name="n" maxlength="60" value="${esc(g.name)}"></label>
  <div class="gl-2"><label class="fl"><span>試験日</span><input name="d" type="date" value="${esc(g.date)}"></label><label class="fl"><span>始まる時刻</span><input name="t" type="time" data-opt="1" data-def="09:00" value="${esc(g.t || '')}"></label></div>
  <label class="fl"><span>申し込みの締め切り</span><input name="ap" type="date" data-opt="1" value="${esc(g.ap || '')}"></label>
  <label class="gl-ck"><input name="apd" type="checkbox"${g.apd ? ' checked' : ''}><span>申し込み済み</span></label>
  <button class="btn p">保存</button></form>`;
A.goaled = id => { goalEd = goalEd === id ? '' : id; rGoalList(true); };
$('#goalList').addEventListener('submit', e => {
  const f = e.target.closest('.gl-ed');
  if (!f) return;
  e.preventDefault();
  const k = S.goals.findIndex(x => x.id === f.dataset.id), v = n => f.elements[n].value.trim();
  if (k < 0) return;
  if (!v('n')) { f.elements.n.focus(); return; }
  const old = S.goals[k], { t, ap, apd, ...rest } = old;
  S.goals[k] = { ...rest, name: v('n'), date: fixD(v('d')), ...goalEx({ t: v('t'), ap: v('ap'), apd: f.elements.apd.checked }) };
  goalEd = '';
  commit();
  rGoalList(true);
  rMenu();
  toast('目標を保存しました', () => { const i = S.goals.findIndex(x => x.id === old.id); if (i < 0) return; S.goals[i] = old; commit(); rGoalList(true); });
});
rGoalList = function (force) {
  const el = $('#goalList');
  if (!el) return;
  if (force !== true && goalEd && el.querySelector('.gl-ed') && el.querySelectorAll('.gl-row').length === S.goals.length) { // 入力の途中で描き直して、書いた内容を消さない
    el.querySelectorAll('.impseg button').forEach(b => { const g = S.goals.find(x => x.id === b.dataset.id); b.classList.toggle('on', !!g && (g.imp || 2) === +b.dataset.v); });
    syncAllPills(el);
    return;
  }
  el.innerHTML = S.goals.length
    ? [...S.goals].sort(impSort).map(g => `<div class="li gl-row swr"><div class="swr-in"><div class="grow" style="min-width:0"><b>${esc(g.name)}</b><div class="mut">${g.date ? `${jpDate(g.date)}${g.t ? ` ${hmS(g.t)}から` : ''}・${dd(TD, g.date) >= 0 ? `あと${dd(TD, g.date)}日` : '終了'}` : '日付未設定'}</div>${g.ap ? `<div class="mut">${g.apd ? '申し込み済み' : `申し込みは${jpDate(g.ap)}まで`}</div>` : ''}</div>
       <button type="button" class="btn sm" data-act="goaled" data-id="${esc(g.id)}" aria-expanded="${goalEd === g.id}">${goalEd === g.id ? '閉じる' : '編集'}</button>
       <div class="seg impseg">${[3, 2, 1].map(v => `<button type="button" class="${(g.imp || 2) === v ? 'on' : ''}" data-act="goalimp" data-id="${esc(g.id)}" data-v="${v}">${IMP[v][0]}</button>`).join('')}</div></div>${swDel('goaldel', g.id)}</div>${goalEd === g.id ? goalForm(g) : ''}`).join('') + '<div class="mut swr-hint">左へスワイプで削除できます。</div>'
    : '<div class="mut">まだ登録されていません</div>';
  requestAnimationFrame(() => syncAllPills($('#goalList')));
};
function rSnd() {
  const o = stOpt(), cur = tmSndId(), box = $('#sndList');
  if (!box) return;
  if (box.dataset.cur !== cur || !box.firstChild) { box.dataset.cur = cur; box.innerHTML = TM_SNDS.map(x => `<div class="snd-row${x[0] === cur ? ' on' : ''}"><button type="button" class="snd-pick" data-act="tmtone" data-id="${x[0]}" aria-pressed="${x[0] === cur}"><span class="pk-chk">${x[0] === cur ? SVG.check : ''}</span><span class="grow">${x[1]}</span></button><button type="button" class="ib snd-play" data-act="sndplay" data-id="${x[0]}" aria-label="${x[1]}を、ためしに鳴らす">${SVG.play}</button></div>`).join(''); }
  const b = $('#tmSw-snd');
  if (b) { b.classList.toggle('on', !!o.snd); b.setAttribute('aria-checked', !!o.snd); }
  const h = $('#hapSw');
  if (h) { const on = S.feat.haptic !== false; h.classList.toggle('on', on); h.setAttribute('aria-checked', on); }
}
rTmSet = function () {
  const g = stGoal(), o = stOpt();
  $('#tmGoalQ').innerHTML = [0, 30, 60, 90, 120, 180, 240, 300, 360, 480].map(m => `<button type="button" class="btn sm ${m === g ? 'on' : ''}" data-act="tmgoal" data-id="${m}" aria-pressed="${m === g}">${m ? fmtMin(m) : 'なし'}</button>`).join('');
  $('#tmGoalIn').value = g || '';
  const sel = (id, list, v, unit) => { const el = $('#' + id), l = list.includes(v) ? list : [...list, v].sort((a, b) => a - b); el.innerHTML = l.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${n}${unit}</option>`).join(''); };
  sel('tmPf', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120], o.pf, '分');
  sel('tmPb', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], o.pb, '分');
  sel('tmPl', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60], o.pl, '分');
  sel('tmPn', [2, 3, 4, 5, 6, 7, 8], o.pn, '回');
  const b = $('#tmSw-wake');
  if (b) { b.classList.toggle('on', !!o.wake); b.setAttribute('aria-checked', !!o.wake); }
};
{
  const sdel0 = _sdel0;
  Object.assign(A, {
    guide: () => { if ($('#dMenu').open) showMenuSect('gd'); else openMenu('gd'); },
    subjsheet: () => { if ($('#dSubjPick').open) closeD('dSubjPick'); if ($('#dMenu').open) showMenuSect('subj'); else openMenu('subj'); },
    sdel: (id, b) => { sdel0(id, b); },
    scolorpick: id => { subjColorOpen = subjColorOpen === id ? null : id; rSubjSheet(); },
    tmtone: id => { if (!TM_SNDS.some(x => x[0] === id)) return; S.stOpt = { ...stOpt(), tone: id }; commit(); rMenu(); tmSndPlay(id, 0); },
    sndplay: id => { if (TM_SNDS.some(x => x[0] === id)) tmSndPlay(id, 0); },
    sndopen: () => { closeD('dTmSet'); openMenu('snd'); },
    hapx: () => { S.feat.haptic = S.feat.haptic === false; commit(); rMenu(); if (S.feat.haptic) vib(20); },
    featsheet: () => {},
    opensync: () => openMenu('data')
  });
}
newGo = function (id) {
  closeD('dNew');
  setTimeout(() => {
    if (id === 'add') openAdd();
    else if (id === 'theme') openMenu('view');
    else if (id === 'gd') openMenu('gd');
    else if (id === 'snd') openMenu('snd');
    else if (id === 'table') { switchTab('rev'); if (curView() !== 'table') A.view('table'); }
    else switchTab(id);
  }, 220);
};

/* ---------- 「記録する」の画面 ----------
   手入力は上から 科目 → 日付と時刻 → 勉強した時間 → メモ。時刻は、自分で変えるまで、いまの時刻を出し続ける */
rTime = function () {
  rTmMain(stRun());
  rTmToday();
  tmPaint();
};
rTmMain = function (run) {
  const body = $('#tmBody'), seg = $('#tmMode');
  if (!body || !seg) return;
  const o = stOpt(), cur = tmSid(), now = Date.now();
  const sig = JSON.stringify([run ? [run.mode, run.ph || '', run.seg ? 1 : 0, run.round || 0, run.sid, run.dur || 0, run.st, run.bst || 0] : 0, tmUi.mode, cur, TD, S.subj.map(s => [s.id, s.name, s.color]), o.pf, o.pb, o.pl, o.pn, R.active]);
  if (sig === tmSig && body.firstChild) { whlChanged('man'); whlChanged('cd'); return; }
  tmSig = sig;
  seg.hidden = !!run;
  $$('#tmMode button').forEach(b => { const on = b.dataset.id === tmUi.mode || (b.dataset.id === 'cd' && tmUi.mode === 'pomo'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const memoIn = (v, ph) => `<label class="fl"><span>メモ</span><input id="tmMemo" maxlength="60" value="${esc(v)}" placeholder="${ph}" aria-label="勉強する内容のメモ" list="tmMemoL" enterkeyhint="done" autocomplete="off"></label>`;
  let h = '';
  if (!run) {
    const s = sub(cur), lab = `${sdot(s.id)}${esc(s.name)}`, mode = tmUi.mode;
    const memos = [...new Set((S.study || []).filter(x => x.sid === cur && x.t).slice(-40).reverse().map(x => x.t))].slice(0, 8);
    if (mode === 'cd' || mode === 'pomo') h += `<div class="mseg f" role="group" aria-label="タイマーの種類">${[['cd', 'ふつうのタイマー'], ['pomo', 'ポモドーロ']].map(x => `<button type="button" class="${x[0] === mode ? 'on' : ''}" data-act="tmmode" data-id="${x[0]}" aria-pressed="${x[0] === mode}">${x[1]}</button>`).join('')}</div>`;
    h += `<div class="fl"><span>${mode === 'man' ? '勉強した科目' : '計る科目'}</span>${subjBtn('tmpick', cur)}</div>`;
    if (mode === 'man') {
      h += `<div class="tm-dt"><label class="fl"><span>日付</span><input id="tmManD" type="date" value="${esc(tmMan.d || TD)}" max="${TD}"></label><label class="fl"><span>時刻</span><input id="tmManAt" type="time" value="${esc(tmMan.at || fmtHM(now))}"></label></div>` + whlRow('man', '勉強した時間');
    } else if (mode === 'sw') h += tmRing('', lab, '0:00', 0, 'まだ始めていません');
    else if (mode === 'cd') h += whlRow('cd', 'タイマーの長さ');
    else h += tmRing('', lab, fmtClock(o.pf * 60), 1, `集中${o.pf}分 → 休けい${o.pb}分`) + `<div class="tm-pinfo"><span>${o.pn}回ごとに、長い休けい${o.pl}分</span><button type="button" class="btn sm" data-act="tmset">長さを変える</button></div>`;
    h += memoIn(tmUi.memo, mode === 'man' ? '例: 問題集 p.20〜30' : '例: 問題集 p.20〜30') + `<datalist id="tmMemoL">${memos.map(m => `<option value="${esc(m)}">`).join('')}</datalist>` +
      (mode === 'man' ? `<button type="button" class="btn p w tm-go" data-act="tmmanrec"><span>記録する</span></button>`
        : `<button type="button" class="btn p w tm-go" data-act="ststart"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><span>始める</span></button>`);
  } else {
    const s = sub(run.sid), lab = `${sdot(s.id)}${esc(s.name)}`, rest = tmResting(run), paused = !run.seg && !rest, v = tmView(run, now);
    const subTxt = run.ph === 'b' ? `${fmtHM(run.bst + run.bdur)} まで休けい`
      : run.ph === 'w' ? '次の集中を始められます'
      : paused ? '止めています'
      : run.mode === 'sw' ? `${fmtHM(run.st)} にスタート`
      : `${fmtHM(run.seg + run.dur - (run.acc || 0))} に終わります`;
    h += `<div class="tm-state ${rest ? 'brk' : paused ? 'pau' : 'run'}">${tmStateLbl(run)}</div>` + tmRing(rest ? 'brk' : paused ? 'pau' : '', lab, v.clock, v.frac, subTxt);
    if (run.mode === 'pomo') {
      const base = ((run.round || 1) - 1) % o.pn, done = run.ph === 'f' ? base : base + 1;
      h += `<div class="tm-dots" role="img" aria-label="${o.pn}回のうち${done}回おわり">${Array.from({ length: o.pn }, (_, k) => `<i class="${k < done ? 'done' : (k === done && run.ph === 'f' ? 'now' : '')}"></i>`).join('')}</div>`;
    }
    h += memoIn(run.memo || '', '例: 問題集 p.20〜30');
    if (run.ph === 'b') h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stnext">休けいをとばす</button><button type="button" class="btn p" data-act="ststop">ここで終わる</button></div>`;
    else if (run.ph === 'w') h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stnext">次の集中を始める</button><button type="button" class="btn" data-act="ststop">ここで終わる</button></div>`;
    else if (paused) h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stresume">再開</button><button type="button" class="btn" data-act="ststop">終わって記録</button></div>`;
    else h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stpause">一時停止</button>${run.mode !== 'sw' ? '<button type="button" class="btn tm-plus" data-act="stplus" aria-label="5分のばす">＋5分</button>' : ''}<button type="button" class="btn p" data-act="ststop">終わって記録</button></div>`;
    if (!rest) h += `<button type="button" class="tm-link" data-act="stcancel">記録せずにやめる</button>`;
  }
  body.innerHTML = h;
};
rTmToday = function () {
  const box = $('#tmToday');
  if (!box) return;
  const tot = studySum((S.study || []).filter(x => x.d === TD)), goal = stGoal(), pct = goal ? Math.min(100, Math.round(tot / goal * 100)) : 0;
  box.innerHTML = `<div class="ch"><h2 class="h2">今日の勉強時間</h2><button type="button" class="btn sm" data-act="tmset">目標と設定</button></div>
    <div class="tm-big"><b>${fmtMin(tot)}</b>${goal ? `<span>目標 ${fmtMin(goal)}</span>` : ''}</div>
    ${goal ? `<div class="tm-goalbar" role="img" aria-label="目標の${pct}%"><i style="width:${pct}%"></i></div><div class="mut">${tot >= goal ? '今日の目標を達成しました。' : `目標まで、あと${fmtMin(goal - tot)}です。`}</div>` : ''}
    <button type="button" class="tm-link" data-act="reptl">これまでの記録を見る・直す›</button>`;
};
/* 手入力の時刻：自分で選ぶまでは、いまの時刻に合わせ続ける */
setInterval(() => {
  const now = fmtHM(Date.now());
  if (tab === 'time' && !tmMan.at) { const el = $('#tmManAt'); if (el && el.value !== now) el.value = now; }
  if (V41.stAuto && $('#dStudy').open) { const el = $('#stAt'); if (el && el.value !== now) el.value = now; }
}, 1000);
document.addEventListener('input', e => { if (e.target && e.target.id === 'stAt') V41.stAuto = false; });
stWhlDraw = function () { $('#stWhl').innerHTML = whlRow('ed', '勉強した時間'); };
openStudy = function (id, f) {
  const x = id ? (S.study || []).find(v => v.id === id) : null;
  stEdId = x ? x.id : null;
  const cur = x ? x.sid : tmSid();
  $('#stTtl').textContent = x ? '記録を直す' : '記録を足す';
  $('#stSid').innerHTML = S.subj.map(s => `<option value="${esc(s.id)}" ${s.id === cur ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  $('#stDate').max = TD;
  $('#stDate').value = x ? x.d : TD;
  whlSet('ed', x ? Math.min(1439, x.min) : 0);
  WH.ed.step = whStep0(WH.ed.v);
  stWhlDraw();
  V41.stAuto = !x;
  $('#stAt').value = x ? (x.st || '') : fmtHM(Date.now());
  $('#stMemo').value = x ? x.t : '';
  $('#stSaveBtn').textContent = x ? 'この内容で保存' : '記録する';
  $('#stDelBtn').hidden = !x;
  stWas = JSON.stringify(stForm());
  if (f) { // 書きかけを戻す
    if (S.subj.some(s => s.id === f.sid)) $('#stSid').value = f.sid;
    $('#stDate').value = f.d;
    whlSet('ed', f.min);
    stWhlDraw();
    if (f.at) { V41.stAuto = false; $('#stAt').value = f.at; }
    $('#stMemo').value = f.t;
  }
  openD('dStudy');
};
/* 書いたまま保存せずに閉じた時は、↶ で入力を戻せるようにする（予定・問題の編集と同じ） */
let stWas = ''; // 開いた時の入力。保存や削除で閉じる時は空にする
const stForm = () => ({ sid: $('#stSid').value, d: $('#stDate').value, min: WH.ed.v, at: V41.stAuto ? '' : $('#stAt').value, t: $('#stMemo').value.trim() });
$('#dStudy').addEventListener('close', () => {
  const was = stWas, id = stEdId, f = stForm();
  stWas = '';
  if (!was || JSON.stringify(f) === was || (!id && !f.min && !f.t)) return;
  toast('保存せずに閉じました。右上の ↶ で入力を戻せます', () => {
    if ($('#dUndo').open) closeD('dUndo');
    openStudy(id, f); // 元の記録が消えていたら、新しい記録として開く
  });
});
Object.assign(A, {
  tmmanrec: () => {
    const min = WH.man.v, d = tmMan.d || TD, at = tmMan.at || fmtHM(Date.now()), el = $('#tmMemo');
    if (min < 1) { toast('「勉強した時間」を押して、時間を選んでください'); return; }
    if (!isISO(d) || d > TD) { toast('日付は、今日までの日を選んでください'); return; }
    const e = { id: uid('m'), sid: tmSid(), d, min, t: String(el ? el.value : tmUi.memo || '').trim().slice(0, 60) };
    if (/^\d{2}:\d{2}$/.test(at)) e.st = at;
    WH.man.v = 0;
    tmMan = { d: '', at: '' };
    tmUi.memo = '';
    tmUiSave();
    tmSig = '';
    addStudy(e);
  },
  reptl: () => { repMode = 'tl'; if (tab === 'ana') render(); else switchTab('ana'); },
  tmmore: () => { tmLogN += 30; rTimeline(); },
  tmwk: d => { tmWk = Math.min(0, tmWk + (+d || 0)); rTmWeek(); }
});

/* ---------- レポート（前の「分析」）：記録 ／ タイムライン ----------
   記録：勉強時間がいちばん上。タイムライン：勉強時間の記録を、新しい順に。直すのはここで */
let repMode = 'rec';
rStudyAna = function () {
  const box = $('#anaStudy');
  if (!box) return;
  const f = anaSid, all = (S.study || []).filter(x => f === 'all' || x.sid === f);
  const mon = addD(TD, -((dow(TD) + 6) % 7)), from30 = addD(TD, -29);
  const tD = studySum(all.filter(x => x.d === TD)), tW = studySum(all.filter(x => x.d >= mon && x.d <= TD)), tM = studySum(all.filter(x => x.d.slice(0, 7) === TD.slice(0, 7))), tA = studySum(all);
  const bySub = S.subj.map(s => ({ s, m: studySum(all.filter(x => x.sid === s.id && x.d >= from30 && x.d <= TD)) })).filter(x => x.m).sort((a, b) => b.m - a.m);
  const bm = Math.max(1, ...bySub.map(x => x.m)), bt = bySub.reduce((a, x) => a + x.m, 0) || 1;
  box.innerHTML = `<div class="ch"><h2 class="h2">勉強時間</h2></div>
    <div class="st-kpi"><div><span>今日</span><b>${fmtMin(tD)}</b></div><div><span>今週</span><b>${fmtMin(tW)}</b></div><div><span>今月</span><b>${fmtMin(tM)}</b></div><div><span>これまで</span><b>${fmtMin(tA)}</b></div></div>
    ${bySub.length && f === 'all' ? `<div class="st-sub"><div class="st-sub-h">科目ごとの時間（30日間）</div>${bySub.map(x => `<div class="st-sub-r"><span class="st-sub-n">${sdot(x.s.id)}${esc(x.s.name)}</span><span class="st-bar"><i style="width:${Math.round(x.m / bm * 100)}%;background:${x.s.color}"></i></span><b>${fmtMin(x.m)}<small>${Math.round(x.m / bt * 100)}%</small></b></div>`).join('')}</div>` : ''}
    ${all.length ? '' : '<div class="mut">まだ記録がありません。下メニューの「記録する」から記録できます。</div>'}`;
};
rTmWeek = function () {
  const box = $('#tmWeek');
  if (!box) return;
  const f = anaSid, all = (S.study || []).filter(x => f === 'all' || x.sid === f), goal = f === 'all' ? stGoalWd() : 0, H = 110;
  const mon = addD(TD, -((dow(TD) + 6) % 7) + tmWk * 7), sun = addD(mon, 6);
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = addD(mon, k), l = all.filter(x => x.d === d);
    return { d, m: studySum(l), parts: S.subj.map(s => ({ s, m: studySum(l.filter(x => x.sid === s.id)) })).filter(x => x.m) };
  });
  const tot = days.reduce((a, x) => a + x.m, 0), prev = studySum(all.filter(x => x.d >= addD(mon, -7) && x.d < mon));
  const passed = tmWk < 0 ? 7 : (dow(TD) + 6) % 7 + 1, mx = Math.max(60, goal, ...days.map(x => x.m)), diff = tot - prev;
  const cmp = !tot && !prev ? '' : diff === 0 ? '前の週と同じ' : diff > 0 ? `前の週より${fmtMin(diff)}多い` : `前の週より${fmtMin(-diff)}少ない`;
  box.innerHTML = `<div class="ch"><h2 class="h2">${tmWk === 0 ? '今週' : tmWk === -1 ? '先週' : `${-tmWk}週前`}の勉強時間</h2></div>
    <div class="sc-nav"><button type="button" class="ib" data-act="tmwk" data-id="-1" aria-label="前の週へ">${PK_IC.l}</button><b>${md(mon)}〜${md(sun)}</b><button type="button" class="ib" data-act="tmwk" data-id="1" aria-label="次の週へ" ${tmWk >= 0 ? 'disabled' : ''}>${PK_IC.r}</button></div>
    <div class="tm-big"><b>${fmtMin(tot)}</b><span>1日平均 ${fmtMin(tot / passed)}${cmp ? '・' + cmp : ''}</span></div>
    <div class="tm-bars">${days.map(x => `<div class="${x.d === TD ? 'td' : ''}"><em>${x.m || ''}</em><div class="bar" role="img" aria-label="${dayLbl(x.d)} ${fmtMin(x.m)}">${x.parts.map(p => `<i style="height:${(p.m / mx * 100).toFixed(1)}%;background:${p.s.color}"></i>`).join('')}</div><span>${DN[dow(x.d)]}</span></div>`).join('')}${goal ? `<i class="tm-gl" style="bottom:${(28 + goal / mx * H).toFixed(1)}px"></i>` : ''}</div>
    <div class="mut">棒の上の数字は分です。${goal ? goalNote() : ''}</div>`;
};
function rTimeline() {
  const box = $('#tlBody');
  if (!box) return;
  const f = anaSid, all = (S.study || []).map((x, i) => ({ x, i })).filter(o => f === 'all' || o.x.sid === f), from = addD(TD, -(tmLogN - 1));
  const shown = all.filter(o => o.x.d >= from).sort((a, b) => b.x.d.localeCompare(a.x.d) || (b.x.st || '').localeCompare(a.x.st || '') || b.i - a.i);
  const older = all.length - shown.length;
  let h = `<div class="ch"><h2 class="h2">勉強時間の記録</h2><button type="button" class="btn sm p" data-act="stopen">＋ 記録を足す</button></div>`;
  if (!shown.length) h += `<div class="mut">${all.length ? `この${tmLogN}日間の記録はありません。` : 'まだ記録がありません。「記録する」で計るか、「＋ 記録を足す」で足せます。'}</div>`;
  else h += '<div class="mut swr-hint">記録を押すと直せます。左へスワイプで削除。</div>';
  let cur = '';
  for (const { x } of shown) {
    if (x.d !== cur) {
      if (cur) h += '</div>';
      cur = x.d;
      const name = x.d === TD ? '今日' : x.d === addD(TD, -1) ? '昨日' : dayLbl(x.d);
      h += `<div class="tl-day"><div class="tl-dh"><b>${name}</b>${name.length < 4 ? `<span>${dayLbl(x.d)}</span>` : ''}<em>${fmtMin(studySum(shown.filter(o => o.x.d === x.d).map(o => o.x)))}</em></div>`;
    }
    const s = sub(x.sid);
    h += `<div class="swr tl-row${x.id === tmFlash ? ' flash' : ''}"><button type="button" class="swr-in tl-in" data-act="stedit" data-id="${esc(x.id)}" aria-label="${esc(s.name)} ${fmtMin(x.min)} の記録を直す"><span class="tl-t">${x.st || '—'}</span><i class="sc-bar" style="background:${s.color}"></i><span class="sc-m"><b>${esc(s.name)}</b>${x.t ? `<small>${esc(x.t)}</small>` : ''}</span><span class="tl-min">${fmtMin(x.min)}</span></button>${swDel('stdel', x.id)}</div>`;
  }
  if (cur) h += '</div>';
  if (older > 0) h += `<button type="button" class="btn w tm-more" data-act="tmmore">もっと前の記録を見る（あと${older}件）</button>`;
  box.innerHTML = h;
  tmFlash = '';
}
rAna = function () {
  if (anaSid !== 'all' && !S.subj.some(s => s.id === anaSid)) anaSid = 'all';
  $$('#repSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === repMode));
  $('#repRec').hidden = repMode !== 'rec';
  $('#repTl').hidden = repMode !== 'tl';
  $('#anaChips').innerHTML = subjBtn('anapick', anaSid);
  if (repMode === 'tl') { rTimeline(); return; }
  const items = anaItems();
  rStudyAna();
  rTmWeek();
  const g = S.dailyGoal, c = dayCount(TD, items);
  $('#anaGoal').innerHTML = g
    ? `<div class="ch"><h2 class="h2">1日の目標</h2><button type="button" class="btn sm g" data-act="menu" data-id="goal">変更</button></div>
       <div class="row sb" style="align-items:baseline"><div class="big" style="margin:0"><b>${c}</b><span>/ ${g}問</span></div><span class="mut">連続達成 <b style="color:var(--fg)">${goalStreak(items)}</b>日</span></div>
       <div class="dgbar" style="margin-top:8px"><i style="width:${Math.min(100, Math.round(c / g * 100))}%"></i></div>
       <div class="gweek">${Array.from({ length: 7 }, (_, k) => { const d = addD(TD, k - 6), n = dayCount(d, items); return `<div class="${n >= g ? 'ok' : ''}"><b><i style="height:${Math.min(100, n / g * 100)}%"></i></b><span>${DN[dow(d)]}</span></div>`; }).join('')}</div>`
    : `<div class="row sb"><div><b>1日の目標を決めましょう</b><div class="mut">毎日の問題数を決めると、達成状況がわかります</div></div><button type="button" class="btn p sm" data-act="menu" data-id="goal">設定する</button></div>`;
  $('#anaHeat').innerHTML = heatHtml(items);
  rHeatCtl();
  const hw = $('#hmWrap');
  if (hw) hw.scrollLeft = hw.scrollWidth;
  $('#anaSubj').innerHTML = subjHtml();
  $('#anaWeek').innerHTML = cmpHtml();
  rAnaMore(items);
};
A.repmode = id => { if (repMode === id) return; repMode = id === 'tl' ? 'tl' : 'rec'; rAna(); syncPill($('#repSeg')); scr.scrollTop = 0; };

/* ---------- 予定 ----------
   週：7日ぶんを縦に並べ、その日の予定をすべて（毎週の予定・日付の予定・試験・復習の数）出す
   月：小さなカレンダーと、選んだ日の予定。年：月ごとの目標と試験
   足す・直すのは1つの画面（#dSch）。消すのは、行を左へスワイプ */
let schWk = 0, SCH = null;
const scT = (a, b) => `<span class="sc-t"><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span>`;
function scRows(d) {
  const w = dow(d), h = [];
  for (const g of S.goals.filter(x => x.date === d)) h.push(`<button type="button" class="sc-in sc-exam" data-act="menu" data-id="goal">${scT(g.t ? hmS(g.t) : '終日')}<i class="sc-bar" style="background:var(--warn)"></i><span class="sc-m"><b>${esc(g.name)}</b><small>試験</small></span></button>`);
  for (const e of S.ev.filter(x => x.date === d)) h.push(`<div class="swr sc-row"><button type="button" class="swr-in sc-in" data-act="schedit" data-id="e:${esc(e.id)}">${scT('終日')}<i class="sc-bar"></i><span class="sc-m"><b>${esc(e.t)}</b></span></button>${swDel('evdel', e.id)}</div>`);
  for (const x of S.sch.filter(v => v.day === w).sort(bySt)) h.push(`<div class="swr sc-row"><button type="button" class="swr-in sc-in" data-act="schedit" data-id="w:${esc(x.id)}">${scT(esc(x.s), esc(x.e))}<i class="sc-bar" style="background:${sub(x.sid).color}"></i><span class="sc-m"><b>${esc(x.t)}</b><small>毎週・${esc(sub(x.sid).name)}</small></span></button>${swDel('wdel', x.id)}</div>`);
  const n = d === TD ? S.items.filter(isDue).length : d > TD ? S.items.filter(i => !i.done && !isFresh(i) && i.next === d).length : 0;
  if (n) h.push(d === TD
    ? `<button type="button" class="sc-in sc-rev" data-act="godue">${scT('復習')}<i class="sc-bar" style="background:var(--ac)"></i><span class="sc-m"><b>今日の復習 ${n}問</b><small>押すと進捗表を開きます</small></span></button>`
    : `<div class="sc-in sc-rev">${scT('復習')}<i class="sc-bar" style="background:var(--line-2)"></i><span class="sc-m"><b>復習の予定 ${n}問</b></span></div>`);
  return h.join('');
}
function rSchWeek() {
  const mon = addD(TD, -((dow(TD) + 6) % 7) + schWk * 7), days = Array.from({ length: 7 }, (_, k) => addD(mon, k));
  return `<div class="sc-nav"><button type="button" class="ib" data-act="schwk" data-id="-1" aria-label="前の週">${PK_IC.l}</button><b>${md(days[0])}（月）〜${md(days[6])}（日）</b><button type="button" class="ib" data-act="schwk" data-id="1" aria-label="次の週">${PK_IC.r}</button></div>
   ${schWk ? '<button type="button" class="btn sm sc-back" data-act="schwk" data-id="0">今週に戻る</button>' : ''}
   <div class="card sc-week">${days.map(d => `<div class="sc-day${d === TD ? ' td' : ''}"><button type="button" class="sc-dh" data-act="schadd" data-id="${d}" aria-label="${d === TD ? '今日、' : ''}${jpDate(d)}に予定を足す"><b>${+d.slice(8)}</b><span>${DN[dow(d)]}</span></button><div class="sc-list">${scRows(d) || '<div class="sc-none">予定なし</div>'}</div></div>`).join('')}</div>
   <button type="button" class="btn p w sc-add" data-act="schadd">＋ 予定を追加</button>
   <div class="mut swr-hint">日付を押すと、その日に予定を足せます。予定を押すと直せます。左へスワイプで削除。</div>`;
}
function rSchMonth() {
  const y = calY, m = calM, days = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, pre = `${y}-${p2(m)}-`;
  if (!selD.startsWith(pre)) selD = TD.startsWith(pre) ? TD : pre + '01';
  const due = new Map();
  for (const i of S.items) if (!i.done && !isFresh(i) && i.next) due.set(i.next, (due.get(i.next) || 0) + 1);
  let h = `<div class="card sc-cal"><div class="sc-nav"><button type="button" class="ib" data-act="mon" data-id="-1" aria-label="前の月">${PK_IC.l}</button><b>${y}年${m}月</b><button type="button" class="ib" data-act="mon" data-id="1" aria-label="次の月">${PK_IC.r}</button></div>
   <div class="pk-wd">${ORDER.map(d => `<span>${DN[d]}</span>`).join('')}</div><div class="pk-grid">${'<span></span>'.repeat(off)}`;
  for (let d = 1; d <= days; d++) {
    const iso = pre + p2(d), ex = S.goals.some(g => g.date === iso), ev = S.ev.some(e => e.date === iso), du = iso >= TD ? due.get(iso) || 0 : 0;
    h += `<button type="button" class="pk-d sc-d${iso === selD ? ' on' : ''}${iso === TD ? ' td' : ''}" data-act="cday" data-id="${iso}" aria-label="${m}月${d}日${ex ? '・試験' : ''}${ev ? '・予定あり' : ''}">${d}<span class="sc-dots">${ex ? '<i class="ex"></i>' : ''}${ev ? '<i></i>' : ''}</span>${du ? `<small>復${du}</small>` : ''}</button>`;
  }
  h += `</div>${TD.startsWith(pre) ? '' : '<div class="pk-foot"><button type="button" class="btn" data-act="mon" data-id="0">今月に戻る</button></div>'}<div class="sc-leg"><span><i class="ex"></i>試験</span><span><i></i>予定</span><span>復＝復習の数</span></div></div>`;
  h += `<div class="card"><div class="ch"><h2 class="h2">${jpDate(selD)}${selD === TD ? '・今日' : ''}</h2></div><div class="sc-list">${scRows(selD) || '<div class="sc-none">予定なし</div>'}</div>
    <button type="button" class="btn p w sc-add" data-act="schadd" data-id="${selD}">＋ この日に予定を追加</button></div>`;
  return h;
}
function rSchYear() {
  const y = calY, cy = new Date().getFullYear(), cm = new Date().getMonth() + 1;
  let h = `<div class="sc-nav"><button type="button" class="ib" data-act="yr" data-id="-1" aria-label="前の年">${PK_IC.l}</button><b>${y}年</b><button type="button" class="ib" data-act="yr" data-id="1" aria-label="次の年">${PK_IC.r}</button></div><div class="card sc-year">`;
  for (let m = 1; m <= 12; m++) {
    const pre = `${y}-${p2(m)}-`, gs = S.goals.filter(g => (g.date || '').startsWith(pre)).sort((a, b) => a.date.localeCompare(b.date)), ps = S.yp.filter(p => p.y === y && p.m === m), ne = S.ev.filter(e => e.date.startsWith(pre)).length;
    h += `<div class="sc-day${y === cy && m === cm ? ' td' : ''}"><button type="button" class="sc-dh" data-act="ymon" data-id="${m}" aria-label="${m}月のカレンダーを開く"><b>${m}</b><span>月</span></button><div class="sc-list">` +
      ps.map(p => `<div class="swr sc-row"><button type="button" class="swr-in sc-in" data-act="schedit" data-id="y:${esc(p.id)}">${scT('目標')}<i class="sc-bar" style="background:var(--ac)"></i><span class="sc-m"><b>${esc(p.t)}</b></span></button>${swDel('ypdel', p.id)}</div>`).join('') +
      gs.map(g => `<button type="button" class="sc-in sc-exam" data-act="menu" data-id="goal">${scT(md(g.date))}<i class="sc-bar" style="background:var(--warn)"></i><span class="sc-m"><b>${esc(g.name)}</b><small>試験</small></span></button>`).join('') +
      (ne ? `<button type="button" class="sc-link" data-act="ymon" data-id="${m}">日付の予定 ${ne}件 ›</button>` : '') +
      (!ps.length && !gs.length && !ne ? '<div class="sc-none">予定なし</div>' : '') + '</div></div>';
  }
  return h + `</div><button type="button" class="btn p w sc-add" data-act="schadd" data-id="y">＋ 月の目標を追加</button>`;
}
rSch = function () {
  $$('#schSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === smode));
  $('#schBody').innerHTML = smode === 'w' ? rSchWeek() : smode === 'm' ? rSchMonth() : rSchYear();
};
function schRead() {
  const v = id => { const el = $('#' + id); return el ? el.value : null; };
  if (!SCH) return;
  if (v('scT') !== null) SCH.t = v('scT');
  if (v('scD') !== null) SCH.date = v('scD');
  if (v('scS') !== null) SCH.s = v('scS');
  if (v('scE') !== null) SCH.e = v('scE');
  if (v('scSid') !== null) SCH.sid = v('scSid');
  if (v('scM') !== null) SCH.m = +v('scM') || SCH.m;
}
function rSchForm() {
  const o = SCH, ed = !!o.id;
  $('#schTtl').textContent = ed ? '予定を直す' : '予定を追加';
  let h = '';
  if (!ed) h += `<div class="seg f" id="scKind">${[['e', '日付を決めて'], ['w', '毎週'], ['y', '月の目標']].map(x => `<button type="button" class="${o.kind === x[0] ? 'on' : ''}" data-act="schkind" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  h += `<label class="fl"><span>内容</span><input id="scT" maxlength="60" value="${esc(o.t)}" placeholder="${o.kind === 'e' ? '例: 模試 / 提出日' : o.kind === 'w' ? '例: 過去問演習' : '例: テキストを1周'}" enterkeyhint="done"></label>`;
  if (o.kind === 'e') h += `<label class="fl"><span>日付</span><input id="scD" type="date" value="${esc(o.date)}"></label>`;
  else if (o.kind === 'w') h += `<div class="fl"><span>曜日${ed ? '' : '（いくつでも選べます）'}</span><div class="dowb">${ORDER.map(d => `<button type="button" class="${o.days.includes(d) ? 'on' : ''}" data-act="schdow" data-id="${d}" aria-pressed="${o.days.includes(d)}">${DN[d]}</button>`).join('')}</div></div>
    <div class="tm-dt"><label class="fl"><span>開始</span><input id="scS" type="time" value="${esc(o.s)}"></label><label class="fl"><span>終了</span><input id="scE" type="time" value="${esc(o.e)}"></label></div>
    <label class="fl"><span>科目</span><select id="scSid">${S.subj.map(s => `<option value="${esc(s.id)}" ${s.id === o.sid ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`;
  else h += `<label class="fl"><span>月</span><select id="scM">${Array.from({ length: 12 }, (_, k) => `<option value="${k + 1}" ${k + 1 === o.m ? 'selected' : ''}>${o.y}年${k + 1}月</option>`).join('')}</select></label>`;
  h += `<button type="button" class="btn p w" data-act="schsave" style="min-height:50px">${ed ? 'この内容で保存' : '追加する'}</button>`;
  $('#schForm').innerHTML = h;
  requestAnimationFrame(() => syncAllPills($('#dSch')));
}
function schOpen(o) {
  SCH = Object.assign({ id: null, kind: 'e', t: '', date: TD, days: [dow(TD)], s: '19:30', e: '21:00', sid: S.subj.some(s => s.id === sid) ? sid : S.subj[0].id, y: calY, m: calM }, o);
  rSchForm();
  openD('dSch');
  schRead();
  schWas = JSON.stringify(SCH);
}
/* 書いたまま保存せずに閉じた時は、↶ で入力を戻せるようにする（問題の編集と同じ） */
let schWas = ''; // 開いた時の入力。保存や削除で閉じる時は空にする
$('#dSch').addEventListener('close', () => {
  const was = schWas;
  schWas = '';
  if (!SCH || !was) return;
  schRead();
  const f = JSON.parse(JSON.stringify(SCH));
  if (!String(f.t || '').trim() || JSON.stringify(f) === was) return;
  toast('保存せずに閉じました。右上の ↶ で入力を戻せます', () => {
    if (f.id && !(f.kind === 'e' ? S.ev : f.kind === 'w' ? S.sch : S.yp).some(x => x.id === f.id)) f.id = null; // 元の予定が消えていたら、新しい予定として開く
    if ($('#dUndo').open) closeD('dUndo');
    schOpen(f);
    schWas = was; // もう一度閉じても、また戻せる
  });
});
Object.assign(A, {
  smode: id => { if (smode === id || !['w', 'm', 'y'].includes(id)) return; smode = id; render(); syncPill($('#schSeg')); scr.scrollTop = 0; },
  schwk: d => { schWk = +d ? schWk + (+d) : 0; render(); },
  mon: id => {
    const d = +id;
    if (d === 0) { calY = new Date().getFullYear(); calM = new Date().getMonth() + 1; selD = today(); }
    else { calM += d; if (calM > 12) { calM = 1; calY++; } if (calM < 1) { calM = 12; calY--; } }
    render();
  },
  cday: id => { if (selD === id) return; selD = id; render(); },
  yr: id => { calY += +id; render(); },
  ymon: id => { calM = +id; smode = 'm'; render(); syncPill($('#schSeg')); scr.scrollTop = 0; },
  schadd: id => {
    if (id === 'y' || (!id && smode === 'y')) { schOpen({ kind: 'y', y: calY, m: calY === new Date().getFullYear() ? new Date().getMonth() + 1 : 1 }); return; }
    const d = isISO(id) ? id : smode === 'm' ? selD : schWk ? addD(TD, -((dow(TD) + 6) % 7) + schWk * 7) : TD;
    schOpen({ kind: 'e', date: d, days: [dow(d)] });
  },
  schedit: key => {
    const k = String(key).slice(0, 1), id = String(key).slice(2);
    if (k === 'e') { const x = S.ev.find(v => v.id === id); if (x) schOpen({ id, kind: 'e', t: x.t, date: x.date }); }
    else if (k === 'w') { const x = S.sch.find(v => v.id === id); if (x) schOpen({ id, kind: 'w', t: x.t, days: [x.day], s: x.s, e: x.e, sid: x.sid }); }
    else { const x = S.yp.find(v => v.id === id); if (x) schOpen({ id, kind: 'y', t: x.t, y: x.y, m: x.m }); }
  },
  schkind: id => { if (!SCH || SCH.id || SCH.kind === id) return; schRead(); SCH.kind = id; rSchForm(); },
  schdow: (d, b) => {
    if (!SCH) return;
    d = +d;
    if (SCH.id) SCH.days = [d];
    else SCH.days = SCH.days.includes(d) ? SCH.days.filter(x => x !== d) : [...SCH.days, d];
    $$('#schForm .dowb button').forEach(x => { const on = SCH.days.includes(+x.dataset.id); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  },
  schsave: () => {
    if (!SCH) return;
    schRead();
    const o = SCH, t = String(o.t || '').trim().slice(0, 60), hm = v => /^\d{2}:\d{2}$/.test(v);
    if (!t) { toast('内容を入れてください'); const el = $('#scT'); if (el) el.focus(); return; }
    const key = { e: 'ev', w: 'sch', y: 'yp' }[o.kind], had = new Set(S[key].map(x => x.id)), was = { ...(o.id && S[key].find(x => x.id === o.id)) };
    if (o.kind === 'e') {
      const d = fixD(o.date);
      if (!d) { toast('日付を選んでください'); return; }
      if (o.id) { const x = S.ev.find(v => v.id === o.id); if (x) { x.date = d; x.t = t; } }
      else S.ev.push({ id: uid('e'), date: d, t });
      selD = d; calY = +d.slice(0, 4); calM = +d.slice(5, 7);
    } else if (o.kind === 'w') {
      if (!o.days.length) { toast('曜日を選んでください'); return; }
      if (!hm(o.s) || !hm(o.e)) { toast('開始と終了の時刻を選んでください'); return; }
      if (o.e <= o.s) { toast('終了は、開始より後の時刻にしてください'); return; }
      const sidv = S.subj.some(s => s.id === o.sid) ? o.sid : S.subj[0].id;
      if (o.id) { const x = S.sch.find(v => v.id === o.id); if (x) Object.assign(x, { day: o.days[0], s: o.s, e: o.e, sid: sidv, t }); }
      else for (const d of ORDER.filter(d => o.days.includes(d))) S.sch.push({ id: uid('w'), day: d, s: o.s, e: o.e, sid: sidv, t });
    } else {
      if (o.id) { const x = S.yp.find(v => v.id === o.id); if (x) Object.assign(x, { y: o.y, m: o.m, t }); }
      else S.yp.push({ id: uid('y'), y: o.y, m: o.m, t });
    }
    schWas = '';
    closeD('dSch');
    commit();
    const now = o.id && JSON.stringify(S[key].find(x => x.id === o.id)), added = S[key].filter(x => !had.has(x.id)).map(x => x.id);
    toast(o.id ? '予定を直しました' : '予定を追加しました', o.id && now === JSON.stringify(was) ? undefined : () => {
      if (o.id) { // 後でもう一度直した予定は、そのまま残す
        const x = S[key].find(v => v.id === o.id);
        if (!x || JSON.stringify(x) !== now) { toast(UNDO_NG); return; }
        Object.assign(x, was);
      } else S[key] = S[key].filter(x => !added.includes(x.id));
      commit();
    });
  },
  schdelx: () => { const o = SCH; schWas = ''; closeD('dSch'); if (!o || !o.id) return; (o.kind === 'e' ? A.evdel : o.kind === 'w' ? A.wdel : A.ypdel)(o.id); }
});

/* ---------- 使い方ガイド（今の画面に合わせて書き直した） ---------- */
guideSections = function () {
  const iv = IV();
  const ivRow = (st, a, b2, c) => `<tr><th>${st}</th><td>${a}</td><td>${b2}</td><td>${c}</td></tr>`;
  const up = (d, n) => `${d}<small>段階${n}へ</small>`, down = (d, n) => `${d}<small>段階${n}へ</small>`;
  return [
    ['about', '#3b6ef5', GI('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>'), 'このアプリでできること', `
      <p>問題ごとに「いつ復習すればいいか」を自動で決めるアプリです。解いた結果を <b>できた・あいまい・できない</b> で記録すると、次の復習日が決まります。勉強した時間も記録できます。</p>`],
    ['daily', '#10b981', GI('<path d="m5 12 4 4L19 6"/>'), '毎日の使い方（3ステップ）', `
      <ol class="g-steps"><li><b>「今日」を開いて「復習を始める」を押す</b><span>進捗表が開き、今日やる問題が並びます。</span></li>
      <li><b>解いて、できた・あいまい・できない を押す</b><span>ボタンの下に、次回の日付が出ています。</span></li>
      <li><b>終わったら閉じるだけ</b><span>やり残した問題は、翌日に自動で繰り越されます。</span></li></ol>
      <p class="g-tip">押し間違えたら、右上の ↶ ボタンから取り消せます（最近の10件まで）。</p>`],
    ['abc', '#f59e0b', GI('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/>'), '復習のタイミング', `
      <p>「できた（A）」を続けるほど、次の復習までの間隔が広がります。「あいまい（B）」は段階そのままで${nd(iv.s2)}、「できない（C）」は段階を1つ下げて${nd(iv.c)}にもう一度です。</p>
      <div class="g-tblw"><table class="g-tbl"><tr><th>今の段階</th><td class="ga">A<small>できた</small></td><td class="gb2">B<small>あいまい</small></td><td class="gc">C<small>できない</small></td></tr>
      ${ivRow('はじめて', `${nd(iv.s1)}`, `${nd(iv.s1)}`, `${nd(iv.s1)}`)}
      ${ivRow('段階1', up(nd(iv.s2), 2), up(nd(iv.s2), 2), nd(iv.c))}
      ${ivRow('段階2', up(nd(iv.s3), 3), nd(iv.s2), down(nd(iv.c), 1))}
      ${ivRow('段階3', up(nd(iv.s4), 4), nd(iv.s2), down(nd(iv.c), 2))}
      ${ivRow('段階4', up(nd(iv.s5), 5), nd(iv.s2), down(nd(iv.c), 3))}
      ${ivRow('段階5', `${nd(iv.s5)}<small>そのまま</small>`, nd(iv.s2), down(nd(iv.c), 4))}</table></div>
      <p class="g-tip">間隔は「設定 → 復習間隔」で変えられます。もう復習しなくてよい問題は「完了」にすると、復習に出てこなくなります。</p>`],
    ['add', '#3b82f6', GI('<path d="M12 5v14M5 12h14"/>'), '問題を追加する', `
      <ul><li><b>＋ ボタン</b>（画面の右上）から追加します。</li>
      <li><b>1問ずつ</b>：名前（例：問3）を入れて「追加する」。続けて追加すると、番号が自動で1つ進みます。</li>
      <li><b>連番でまとめて</b>：「例題1〜例題25」のように、最大300問を一度に登録できます。</li>
      <li><b>初回の出来</b>：もう解いた問題なら A・B・C を、まだなら「まだ」を選びます。A・B・C の時は、解いた日も選べます。「まだ」の問題は、最初に A・B・C を付けた日から復習が始まります。</li></ul>`],
    ['rev', '#0e9cad', GI('<path d="M4 6h16M4 12h10M4 18h6"/>'), '進捗表の使い方', `
      <ul><li><b>科目</b>：いちばん上の科目名を押して、一覧から選びます。</li>
      <li><b>絞り込み</b>：「すべて／今日／B・C／完了」で切り替えます。右の調整ボタンから、並び順を選べます。ボタンの追加や名前の変更は、その下の「絞り込みボタンを変える」からです。</li>
      <li><b>今日やる問題</b>には、できた・あいまい・できない のボタンが出ます。それ以外の問題は低い行で並び、押すとくわしい画面が出て、そこで記録や次回の日の変更ができます。</li>
      <li><b>削除</b>：問題を左へスワイプすると「削除」が出ます。</li>
      <li><b>並べ替え</b>：右端の＝を長押しして動かします（並び順が「登録順」のとき）。</li>
      <li><b>行を押す</b>：完了にする・明日へ・編集ができます。できた などのボタンの長押しでも、同じことができます。</li>
      <li><b>表とPDF</b>：右上の「…」の「表で見る」を押すと、一覧表になります。同じ「…」の「PDF / 印刷」から A4 で出力できます。</li></ul>`],
    ['time', '#0f766e', GI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'), '勉強時間を記録する', `
      <ul><li>下メニューの<b>「記録する」</b>で、科目と長さを選んで「始める」を押します。終わったら「終わって記録」。</li>
      <li><b>決めない</b>：0分から計ります。</li>
      <li><b>25分・50分・ほか</b>：時間が来ると音で知らせ、止めるまで延長として計り続けます。音は「設定 → 音」で選べます。</li>
      <li><b>ポモドーロ</b>：集中と休けいをくり返します。集中が終わるたびに、自動で記録します。</li>
      <li><b>後から手で記録する</b>：勉強した長さを選んで「記録する」。いま終わった勉強とみて、始めた時刻をさかのぼって入れます。日付や時刻がちがう時は、「変える」で直せます。</li>
      <li><b>記録を直す・消す</b>：下メニューの「レポート」の「タイムライン」で、記録を押すと直せます。左へスワイプで削除。</li></ul>`],
    ['ana', '#10b981', GI('<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>'), 'レポートの見方', `
      <ul><li><b>記録</b>：いちばん上が勉強時間です。今週の時間は、先週の同じ曜日・同じ時刻までと比べます。「くわしい数字」を押すと、科目別の進み具合、これからの復習予定、「できた」の割合、定着の段階が出ます。</li>
      <li><b>タイムライン</b>：勉強時間の記録を、新しい順に見られます。</li></ul>`],
    ['sch', '#ef4444', GI('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), '予定', `
      <ul><li><b>週</b>：1週間ぶんの予定を縦に並べて見ます。今週の過ぎた日は1行にまとまり、押すと開きます。復習が多い日は、「ほか3問」のような行を押すと、残りの章も出ます。日付を押すと、その日に予定を足せます。横になぞると、前後の週へ動きます（月・年も同じ）。</li>
      <li><b>月</b>：カレンダーの日を押すと、その日の予定が下に出ます。緑が濃い日ほど、復習が多い日です。</li>
      <li><b>年</b>：予定のある月だけを並べ、来年の分も続けて出します。</li>
      <li>予定は「日付を決めて」「毎週」「月の目標」の3種類。予定を押すと直せます。左へスワイプで削除。</li>
      <li>試験日は「設定 → 目標」で登録します。</li></ul>`],
    ['goal', '#e5385a', GI('<path d="M5 3v18"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>'), '目標と試験', `
      <ul><li>「設定 → 目標」の「試験を追加」で試験名・試験日・<b>重要度</b>を登録すると、「今日」に残り日数が出ます。</li>
      <li><b>今日やること</b>：「今日」には、復習の残りと、勉強時間の目標まであとどれくらいかが出ます。押すと、その画面へ移ります。</li>
      <li><b>重要度</b>：本命・重要・ふつうの順に並び、いちばん上の試験が「今日」に大きく出ます。同じ重要度なら、試験日の近い順です。</li>
      <li><b>1日の目標</b>：毎日解く問題数を決めると、進み具合がわかります。行を押して、ホイールで選びます。</li>
      <li><b>連続日数</b>：問題を解くか、勉強時間を記録した日が続くと増えます。「今日」の炎を押すと、アプリが燃えつきていきます。最後に「時間を巻き戻す」を押すか、途中で画面を2回押すと、元に戻ります。消音モードの時は、音が鳴りません。</li></ul>`],
    ['data', '#4f46e5', GI('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>'), 'データを守る・同期する', `
      <ul><li><b>自動バックアップ</b>：毎日その日の最初の状態を端末に保存します（14日分）。「設定 → バックアップ」の「前の状態に戻す」から、好きな日に戻せます。</li>
      <li><b>ファイルに保存</b>：全データを1つのファイルに保存します。機種変更のときにも使えます。</li>
      <li><b>同期</b>：記録は、この端末の中だけにあります。ほかの端末でも使う時は、「設定 → バックアップ」の Firebase で同期します。</li>
      <li><b>アカウント</b>：資格ごと・家族ごとなどにデータを分けられます。</li></ul>`],
    ['faq', '#d9467f', GI('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4"/><path d="M12 16.8v.1"/>'), '困ったとき（よくある質問）', `
      <dl class="g-faq">
       <dt>間違えて記録・削除してしまった</dt><dd>右上の ↶ から、最近10件の操作を取り消せます。</dd>
       <dt>復習がたまってしまった</dt><dd>問題が多い日は、「今日」の復習の下に「20問に絞る」「数日に分ける」が出ます。絞った日は、進捗表の「今日」も先に解く20問だけになります。下の「ほか◯問も表示」で、全部に戻せます。進捗表の「…」の「今日の分を明日へ送る」でまとめてずらすこともできます。</dd>
       <dt>科目の色や名前を変えたい</dt><dd>「設定 → 科目・単元」で、色の四角を押すと色を選べます。名前は、押すとそのまま書きかえられます。</dd>
       <dt>削除のボタンが見当たらない</dt><dd>行を左へスワイプすると「削除」が出ます（問題・予定・記録・科目・目標など）。</dd>
       <dt>通知が来ない</dt><dd>「設定 → 通知」でオンにします。iPhone では、ホーム画面に追加したアプリで使え、アプリを開いている間だけ届きます。アイコンの数字は、最後に閉じた時の残りの復習です。</dd>
       <dt>iPhone で振動しない</dt><dd>iPhone では、このアプリから振動を出せません。</dd>
       <dt>文字が小さい・大きい</dt><dd>「設定 → 表示」の「文字の大きさ」で、小と標準から選べます。</dd>
      </dl>`]
  ];
};

/* ---------- 起動 ---------- */
/* Smooth Accordion Open/Close via Web Animations API */
document.addEventListener('click', e => {
  const sum = e.target.closest('details.fold > summary, details.gd > summary');
  if (!sum || reduceMotion()) return;
  const det = sum.parentElement;
  const body = det.querySelector('.fold-body, .gdb');
  if (!body) return;
  e.preventDefault();
  if (det._anim) det._anim.cancel();
  if (det.open) {
    const h = body.offsetHeight;
    det._anim = body.animate([
      { height: `${h}px`, opacity: 1, overflow: 'hidden' },
      { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', overflow: 'hidden' }
    ], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    det._anim.onfinish = () => { det.open = false; det._anim = null; };
    det._anim.oncancel = () => { det._anim = null; };
  } else {
    det.open = true;
    syncAllPills(det);
    const h = body.offsetHeight;
    det._anim = body.animate([
      { height: '0px', opacity: 0, overflow: 'hidden' },
      { height: `${h}px`, opacity: 1, overflow: 'hidden' }
    ], { duration: 250, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    det._anim.onfinish = det._anim.oncancel = () => { det._anim = null; };
  }
});

/* ==========================================================================
   v53: iPhone 14 に合わせて、迷わず・引っかからずに使えるように
   ・長押しのメニュー（コピー・調べる など）を出さない
   ・下から出る画面は、持ち手・見出し（中身がいちばん上の時は中身も）を指で下げると閉じる
   ・枠の大きさを変えない（予定を追加／日付を選ぶ／予定の月の表／数日に分ける）
   ・数の多い選択肢は、なぞって選ぶホイール
   ・小さな動き（押した時・選んだ時・終わった時）
   ========================================================================== */

/* ---------- 長押しのメニューを出さない（入力欄と、マウスの右クリックは今までどおり） ---------- */
let v53PT = 'touch';
document.addEventListener('pointerdown', e => { v53PT = e.pointerType || 'touch'; }, true);
document.addEventListener('contextmenu', e => {
  const t = e.target;
  if (v53PT === 'mouse') return;
  if (t && t.closest && t.closest('input, textarea, [contenteditable="true"]')) return;
  e.preventDefault();
});

/* ---------- 小さな動きの道具 ---------- */
function fxClass(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el['_t' + cls]);
  el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms || 500);
}
const FX_CK = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ck-p" pathLength="1" d="m5 12.5 4.5 4.5L19 7"/></svg>';
/* できた合図：ボタンの文字を、少しの間チェックに替える */
function fxOk(btn) {
  if (!btn) return;
  const old = btn.querySelector('.fx-okm');
  if (old) old.remove();
  btn.insertAdjacentHTML('beforeend', `<span class="fx-okm">${FX_CK}</span>`);
  btn.classList.add('fx-ok');
  clearTimeout(btn._okT);
  btn._okT = setTimeout(() => { btn.classList.remove('fx-ok'); const m = btn.querySelector('.fx-okm'); if (m) m.remove(); }, 850);
}
/* 画面を開いた時の合図（今週のチェック・輪・棒）。少しの間だけ印を付ける */
function fxEnter(id) {
  const p = $('#v-' + id);
  if (!p) return;
  p.classList.remove('fx-in');
  if (reduceMotion()) return;
  void p.offsetWidth;
  p.classList.add('fx-in');
  clearTimeout(p._fxT);
  p._fxT = setTimeout(() => p.classList.remove('fx-in'), 1300);
}
/* 描き直しのあと：数が変わった所だけ、小さく動かす */
const FXN = new Map();
function fxNum(key, el, cls, ms) {
  if (!el) { FXN.delete(key); return false; }
  const v = el.textContent, old = FXN.get(key);
  FXN.set(key, v);
  if (old === undefined || old === v || reduceMotion() || !el.getClientRects().length) return false;
  fxClass(el, cls, ms || 420);
  return true;
}
function fxAfterRender() {
  try {
    if (tab === 'dash') {
      fxNum('hero', $('#hero .big b'), 'fx-bump');
      const r = $('#hero .hero-ring');
      if (r) {
        const p = r.style.getPropertyValue('--p'), old = FXN.get('ring');
        FXN.set('ring', p);
        if (old !== undefined && old !== p && !reduceMotion()) { r.style.setProperty('--p0', old); fxEnterRing(r); }
      }
    }
    if (tab === 'rev') { fxNum('lm', $('#lMeta .lm-a b'), 'fx-bump'); fxNum('mini', $('#fbMiniN'), 'fx-bump'); }
    if (tab === 'time' && fxNum('tmToday', $('#tmToday .tm-big b'), 'fx-bump')) fxClass($('#tmToday .tm-goalbar i'), 'fx-grow', 800);
    const bd = $('#nbdg');
    if (bd && !bd.hidden) fxNum('nbdg', bd, 'fx-badge', 460); else FXN.delete('nbdg');
  } catch (e) {}
}
function fxEnterRing(r) {
  const p = r.closest('.view-pane');
  if (!p) return;
  p.classList.remove('fx-in');
  void r.offsetWidth;
  r.style.setProperty('animation', 'fxRing 0.6s cubic-bezier(0.25, 0.8, 0.3, 1) both', 'important'); // 前の版の強い指定より優先させる
  setTimeout(() => { if (r.isConnected) r.style.removeProperty('animation'); }, 700);
}
{
  const render0 = render;
  render = function (a) { if (a !== true) $$('.fx-in').forEach(e => e.classList.remove('fx-in')); render0(a); fxAfterRender(); };
  const finishTab0 = finishTab;
  finishTab = function (id, ...rest) { finishTab0(id, ...rest); fxEnter(id); };
  /* 問題を追加：文字を大きくしていて入りきらない時だけ、詰めた形にする */
  const openAdd0 = openAdd;
  openAdd = function () {
    const d = $('#dAdd');
    d.classList.remove('tight');
    openAdd0();
    const b = d.querySelector('.sh-b');
    if (b && b.scrollHeight > b.clientHeight + 1) { d.classList.add('tight'); d.style.minHeight = ''; d._hmax = 0; }
  };
  const addItems0 = addItems;
  let addedAt = 0, filled = '';
  addItems = function () {
    if (Date.now() - addedAt < 500 && $('#aLabel').value === filled) return; // 続けて2度押した時に、自動で入った次の番号まで足さない
    const n0 = S.items.length;
    addItems0();
    if (S.items.length > n0) { addedAt = Date.now(); filled = $('#aLabel').value; fxOk($('#aSubmit')); }
  };
}

/* ---------- 下から出る画面：指で下げると閉じる ---------- */
const SHEET_NO = new Set(['dMenu', 'dOnb', 'dNew', 'dImg']);
const sheetOk = d => !!d && d.open && !SHEET_NO.has(d.id) && mob();
function sheetClear(d) {
  d.style.transform = '';
  d.style.willChange = '';
  d.style.removeProperty('--bdo');
  d.classList.remove('sheet-drag');
}
/* 閉じた時：指で動かした分・高さの固定・閉じる途中の印を、すべて元に戻す */
document.addEventListener('close', e => {
  const d = e.target;
  if (!d || d.tagName !== 'DIALOG') return;
  sheetClear(d);
  d.style.animation = '';
  d.style.minHeight = '';
  d._hmax = 0;
  d.classList.remove('closing');
}, true);
/* 元の位置へ戻す */
function sheetBack(d, off) {
  d.style.removeProperty('--bdo');
  d.classList.remove('sheet-drag');
  if (reduceMotion() || Math.abs(off) < 0.5) { d.style.transform = ''; d.style.willChange = ''; return; }
  d.style.transform = '';
  const a = d.animate([{ transform: `translate3d(0, ${off.toFixed(1)}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  a.onfinish = a.oncancel = () => { d.style.willChange = ''; };
}
/* 離した所から、そのまま下へ流して閉じる */
function sheetFling(d, off, v) {
  d.classList.remove('sheet-drag');
  if (reduceMotion()) { sheetClear(d); d.close(); return; }
  const h = d.offsetHeight || 1, dur = Math.max(120, Math.min(260, (h - off) / Math.max(v, 1.4)));
  d.classList.add('closing');
  const a = d._closeAnim = d.animate([{ transform: `translate3d(0, ${off.toFixed(1)}px, 0)` }, { transform: `translate3d(0, ${h + 30}px, 0)` }], { duration: dur, easing: 'cubic-bezier(0.25, 0.5, 0.5, 1)', fill: 'forwards' });
  a.onfinish = () => { if (d._closeAnim === a) d._closeAnim = null; if (d.open) d.close(); sheetClear(d); a.cancel(); };
  a.oncancel = () => { if (d._closeAnim === a) d._closeAnim = null; };
}
(function sheetDrag() {
  const HEAD = '.grab, .q-grab, .sh-h';
  const HEAD_NO = 'button, a, input, .seg, .mseg';
  const BODY_NO = '.whl-col, .owl-col, .drag-h, .sw, .seg, .mseg, .tabs, .chips, input, textarea, select, [contenteditable="true"], .pprev, .hist, .tw, .preset-row, canvas';
  let st = null;
  const scrollerOf = (t, d) => {
    for (let el = t; el && el !== d; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1) { const oy = getComputedStyle(el).overflowY; if (oy === 'auto' || oy === 'scroll') return el; }
    }
    return null;
  };
  const begin = (t, x, y, id, mouse) => {
    const d = t && t.closest && t.closest('dialog[open]');
    if (!sheetOk(d) || d._closeAnim) return null;
    const head = !!t.closest(HEAD);
    if (mouse && !head) return null;
    if (t.closest(head ? HEAD_NO : BODY_NO)) return null;
    return { d, id, mouse, x0: x, y0: y, head, sc: head ? null : scrollerOf(t, d), on: false, dead: false, off: 0, base: 0, h: d.offsetHeight || 1, pts: [], raf: 0, quick: d.id === 'dQuick' && head };
  };
  const paint = s => {
    s.d.style.transform = `translate3d(0, ${s.off.toFixed(1)}px, 0)`;
    s.d.style.setProperty('--bdo', (1 - Math.max(0, Math.min(1, s.off / s.h)) * 0.8).toFixed(3));
  };
  const start = (s, dy) => {
    const d = s.d;
    s.on = true;
    s.base = dy;
    d.style.animation = 'none'; // 開く動きの途中でも、指にまかせる（閉じた時に戻す）
    d.style.willChange = 'transform';
    d.classList.add('sheet-drag');
    const a = document.activeElement;
    if (a && d.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) { try { a.blur(); } catch (e) {} }
  };
  const move = (x, y, ev, ts) => {
    const s = st;
    if (!s || s.dead) return;
    const dx = x - s.x0, dy = y - s.y0, ax = Math.abs(dx), ay = Math.abs(dy);
    if (!s.on) {
      const atTop = !s.sc || s.sc.scrollTop <= 1;
      if (ax > 8 && ax > ay) { s.dead = true; return; }
      // 下向きで、中身がいちばん上にある時は、先に「スクロールしない」と伝えておく（あとからでは止められないため）
      if (dy > 0 && ay >= ax && atTop && ev && ev.cancelable) ev.preventDefault();
      if (dy > 7 && ay > ax * 1.2) { if (!atTop) { s.dead = true; return; } start(s, dy); }
      else if (dy < -7 && ay > ax * 1.2) { if (s.quick) start(s, dy); else { s.dead = true; return; } }
      else return;
    }
    if (ev && ev.cancelable) ev.preventDefault();
    let off = dy - s.base;
    if (off < 0) off = s.quick ? Math.max(-60, off * 0.4) : -Math.min(12, Math.sqrt(-off) * 1.5);
    s.off = off;
    s.pts.push([ts, off]);
    if (s.pts.length > 8) s.pts.shift();
    if (!s.raf) s.raf = requestAnimationFrame(() => { s.raf = 0; if (st === s) paint(s); });
  };
  const end = cancel => {
    const s = st;
    st = null;
    if (!s || !s.on) return;
    if (s.raf) cancelAnimationFrame(s.raf);
    _noClickUntil = Math.max(_noClickUntil, Date.now() + 350); // 動かしたあとに出るクリックは捨てる
    const d = s.d, off = s.off;
    const last = s.pts[s.pts.length - 1], first = s.pts.find(p => last[0] - p[0] <= 100) || s.pts[0];
    const v = last && first && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0; // px／ミリ秒
    if (!d.open) { sheetClear(d); return; }
    if (!cancel && s.quick && off < -40) { sheetClear(d); closeD('dQuick'); openEdit(qId); return; }
    if (!cancel && off > 0 && (off > Math.min(150, s.h * 0.3) || (v > 0.45 && off > 16))) { vib(8); sheetFling(d, off, v); return; }
    sheetBack(d, off);
  };
  document.addEventListener('touchstart', e => {
    if (st) { if (!st.mouse && e.touches.length > 1) end(true); return; }
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    st = begin(e.target, t.clientX, t.clientY, t.identifier, false);
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!st || st.mouse) return;
    let t = null;
    for (const x of e.touches) if (x.identifier === st.id) t = x;
    if (t) move(t.clientX, t.clientY, e, e.timeStamp);
  }, { passive: false });
  const tend = cancel => e => {
    if (!st || st.mouse) return;
    for (const x of e.touches) if (x.identifier === st.id) return;
    end(cancel);
  };
  document.addEventListener('touchend', tend(false));
  document.addEventListener('touchcancel', tend(true));
  // マウス（iPad のトラックパッドなど）：持ち手と見出しだけ
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0 || st) return; st = begin(e.target, e.clientX, e.clientY, e.pointerId, true); });
  document.addEventListener('pointermove', e => { if (st && st.mouse && e.pointerId === st.id) move(e.clientX, e.clientY, null, e.timeStamp); });
  document.addEventListener('pointerup', e => { if (st && st.mouse && e.pointerId === st.id) end(false); });
  document.addEventListener('pointercancel', e => { if (st && st.mouse && e.pointerId === st.id) end(true); });
})();

/* ---------- 開いている間、画面の高さは大きい方に合わせたまま（中身が減っても縮まない） ---------- */
{
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => {
    for (const en of es) {
      const d = en.target;
      if (!sheetOk(d) || d._closeAnim || d.classList.contains('sheet-drag')) continue;
      const h = d.offsetHeight;
      if (h > (d._hmax || 0) + 0.5) { d._hmax = h; d.style.minHeight = `min(${h}px, calc(100dvh - 20px))`; }
    }
  }) : null;
  if (ro) $$('dialog').forEach(d => { if (!SHEET_NO.has(d.id)) ro.observe(d); });
  addEventListener('resize', () => $$('dialog').forEach(d => { d._hmax = 0; d.style.minHeight = ''; }));
  const openD0 = openD, closeD0 = closeD;
  openD = function (id) {
    const d = $('#' + id);
    if (d) { d.classList.remove('closing'); if (!d.open) { sheetClear(d); d.style.animation = ''; d.style.minHeight = ''; d._hmax = 0; } }
    openD0(id);
  };
  closeD = function (id) {
    const d = $('#' + id);
    if (d && d.open && !d._closeAnim && !reduceMotion()) d.classList.add('closing'); // うしろの幕も、いっしょに消える
    closeD0(id);
  };
}

/* ホイールの1行の高さ（画面の上での長さ）。文字の大きさを変えていると、その分だけ大きく見えているので合わせる */
const whlZ = () => { const z = fsGet(); return z > 0.5 && z < 2 ? z : 1; };

/* ---------- 選ぶ画面のホイール（数の多い選択肢。上下になぞって選び、「決定」で決まる） ---------- */
const OW = { c: null, n: 0, labels: [], p: 0, raf: 0, tg: null, d: null };
const owlClamp = i => Math.max(0, Math.min(OW.n - 1, i));
const owlHtml = label => `<div class="whl owl" role="group" aria-label="${esc(label)}"><div class="owl-col" tabindex="0" role="spinbutton" aria-label="${esc(label)}">${'<div class="whl-i"></div>'.repeat(WH_K * 2 + 1)}</div></div>`;
function owlAria() {
  const c = OW.c, i = owlClamp(Math.round(OW.p));
  if (!c) return;
  c.setAttribute('aria-valuemin', 0);
  c.setAttribute('aria-valuemax', OW.n - 1);
  c.setAttribute('aria-valuenow', i);
  c.setAttribute('aria-valuetext', OW.labels[i] || '');
}
function owlDraw() {
  const c = OW.c;
  if (!c) return;
  const p = OW.p, base = Math.round(p), its = c.children;
  for (let j = 0; j < its.length; j++) {
    const idx = base + j - WH_K, el = its[j], th = (idx - p) * WH_ANG, cs = Math.cos(th);
    if (idx < 0 || idx >= OW.n || Math.abs(th) >= Math.PI / 2) { el.style.opacity = '0'; continue; }
    el.style.transform = `translateY(${(WH_R * Math.sin(th)).toFixed(2)}px) scaleY(${cs.toFixed(3)})`;
    el.style.opacity = (0.2 + 0.8 * cs * cs * cs).toFixed(3);
    if (el._i !== idx) { el._i = idx; el.textContent = OW.labels[idx]; }
    el.classList.toggle('on', idx === base);
  }
}
function owlPos(p) {
  const b0 = Math.round(OW.p);
  OW.p = p;
  owlDraw();
  const b1 = Math.round(p);
  if (b1 !== b0 && b1 >= 0 && b1 < OW.n) { hapTick(); owlAria(); }
}
function owlStop() { if (OW.raf) cancelAnimationFrame(OW.raf); OW.raf = 0; }
function owlGlide(target, tau) {
  owlStop();
  target = owlClamp(Math.round(target));
  OW.tg = target;
  const c = OW.c, amp = target - OW.p, t0 = performance.now();
  if (reduceMotion() || !amp) { owlPos(target); OW.tg = null; return; }
  const step = now => {
    if (!c.isConnected || OW.c !== c) { OW.raf = 0; return; }
    const d = amp * Math.exp(-(now - t0) / tau);
    if (Math.abs(d) < 0.006) { OW.raf = 0; owlPos(target); OW.tg = null; return; }
    owlPos(target - d);
    OW.raf = requestAnimationFrame(step);
  };
  OW.raf = requestAnimationFrame(step);
}
function owlInit(c, labels, idx) {
  owlStop();
  OW.c = c; OW.labels = labels; OW.n = labels.length; OW.tg = null; OW.d = null;
  OW.p = owlClamp(idx);
  owlDraw();
  owlAria();
}
document.addEventListener('pointerdown', e => {
  const c = e.target.closest && e.target.closest('.owl-col');
  if (!c || c !== OW.c || (e.pointerType === 'mouse' && e.button !== 0)) return;
  owlStop();
  try { c.setPointerCapture(e.pointerId); } catch (_) {}
  OW.d = { id: e.pointerId, y0: e.clientY, p0: OW.p, moved: 0, s: [[e.timeStamp, OW.p]] };
});
document.addEventListener('pointermove', e => {
  const d = OW.d;
  if (!d || e.pointerId !== d.id) return;
  d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y0));
  let p = d.p0 + (d.y0 - e.clientY) / (WH_ROW * whlZ());
  const mx = OW.n - 1;
  // 端より先は、引っぱられるように重くなる
  if (p < 0) p *= 0.35; else if (p > mx) p = mx + (p - mx) * 0.35; else p = whlMag(p);
  d.s.push([e.timeStamp, p]);
  if (d.s.length > 10) d.s.shift();
  owlPos(p);
});
{
  const owlEnd = e => {
    const d = OW.d;
    if (!d || e.pointerId !== d.id) return;
    OW.d = null;
    const c = OW.c;
    if (!c || !c.isConnected) return;
    if (d.moved < 5) { // 押しただけ：押した行へ
      const r = c.getBoundingClientRect(), k = e.type === 'pointerup' ? Math.round((e.clientY - (r.top + r.height / 2)) / (WH_ROW * whlZ())) : 0;
      owlGlide(Math.round(OW.p) + Math.max(-WH_K, Math.min(WH_K, k)), 110);
      return;
    }
    const last = d.s[d.s.length - 1], first = d.s.find(x => last[0] - x[0] <= 90) || d.s[0], dt = last[0] - first[0];
    let v = dt > 8 && e.timeStamp - last[0] < 70 ? (last[1] - first[1]) / dt * 1000 : 0; // 行／秒
    v = Math.max(-60, Math.min(60, v));
    owlGlide(OW.p + v * 0.4, Math.abs(v) > 3 ? 300 : 140);
  };
  document.addEventListener('pointerup', owlEnd);
  document.addEventListener('pointercancel', owlEnd);
}
document.addEventListener('wheel', e => {
  const c = e.target.closest && e.target.closest('.owl-col');
  if (!c || c !== OW.c) return;
  e.preventDefault();
  c._wa = (c._wa || 0) + e.deltaY;
  if (Math.abs(c._wa) < 24) return;
  const s = Math.sign(c._wa);
  c._wa = 0;
  owlGlide((OW.tg != null ? OW.tg : Math.round(OW.p)) + s, 110);
}, { passive: false });
document.addEventListener('keydown', e => {
  const c = e.target;
  if (!c || c !== OW.c) return;
  const cur = OW.tg != null ? OW.tg : Math.round(OW.p);
  const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -cur, End: OW.n - 1 - cur }[e.key];
  if (e.key === 'Enter') { e.preventDefault(); A.pkowl(); return; }
  if (d === undefined) return;
  e.preventDefault();
  if (d) owlGlide(cur + d, 110);
});

/* 選ぶ画面：選択肢が5つ以上（科目は除く）ならホイール、少なければ一覧 */
pkOpen = function (el) {
  PK.el = el;
  const k = el.dataset.pk, body = $('#pkBody'), ttl = pkTitle(el);
  $('#pkTtl').textContent = ttl;
  let owl = null;
  if (k === 'sel') {
    const opts = [...el.options];
    if (opts.length) { // v55: 選択肢の数にかかわらず、ホイール
      owl = opts.map(o => o.textContent);
      body.innerHTML = owlHtml(ttl) + '<div class="whl-btns one"><button type="button" class="btn p" data-act="pkowl">決定</button></div>';
    } else {
      body.innerHTML = `<div class="pk-list">${opts.map((o, i) => `<button type="button" class="pk-opt${i === el.selectedIndex ? ' on' : ''}" data-act="pkpick" data-id="${i}">${pkSubjDot(o.value)}<span class="grow">${esc(o.textContent)}</span><span class="pk-chk">${i === el.selectedIndex ? SVG.check : ''}</span></button>`).join('')}</div>`;
    }
  } else if (k === 'date') {
    const v = isISO(el.value) ? el.value : today();
    PK.ym = v.slice(0, 7);
    pkCal();
  } else {
    const v = /^\d{2}:\d{2}$/.test(el.value) ? el.value : el.dataset.def || fmtHM(Date.now());
    WH.tp = { v: +v.slice(0, 2) * 60 + +v.slice(3), step: 1, maxH: 23 };
    const col = (kk, u) => `<div class="whl-col" data-k="${kk}" data-u="${u}" tabindex="0" role="spinbutton" aria-label="${u}">${'<div class="whl-i"></div>'.repeat(WH_K * 2 + 1)}</div>`;
    body.innerHTML = `<div class="whl" data-whl="tp" role="group" aria-label="時刻">${col('h', '時')}${col('m', '分')}</div>
     <div class="whl-btns">${el.dataset.opt ? '<button type="button" class="btn" data-act="pknone">なしにする</button>' : '<button type="button" class="btn" data-act="pknow">いまの時刻</button>'}<button type="button" class="btn p" data-act="pktime">決定</button></div>`;
  }
  openD('dPk');
  if (owl) owlInit(body.querySelector('.owl-col'), owl, Math.max(0, el.selectedIndex));
  else if (k === 'time') { whlSync($('#dPk')); requestAnimationFrame(() => whlSync($('#dPk'))); }
  else { const on = body.querySelector('.pk-opt.on'); if (on) on.scrollIntoView({ block: 'center' }); }
};
/* 日付を選ぶ：どの月も 6 段にして、月を変えても大きさが変わらないようにする */
pkCal = function () {
  const el = PK.el, v = el.value, [y, m] = PK.ym.split('-').map(Number), min = el.min || '', max = el.max || '';
  const days = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, pre = `${y}-${p2(m)}-`, t = today();
  let h = `<div class="pk-nav"><button type="button" class="ib" data-act="pkmon" data-id="-1" aria-label="前の月">${PK_IC.l}</button><b>${y}年${m}月</b><button type="button" class="ib" data-act="pkmon" data-id="1" aria-label="次の月">${PK_IC.r}</button></div>
   <div class="pk-wd">${ORDER.map(d => `<span>${DN[d]}</span>`).join('')}</div><div class="pk-grid">${'<span></span>'.repeat(off)}`;
  for (let d = 1; d <= days; d++) {
    const iso = pre + p2(d), dis = (min && iso < min) || (max && iso > max);
    h += `<button type="button" class="pk-d${iso === v ? ' on' : ''}${iso === t ? ' td' : ''}" data-act="pkday" data-id="${iso}" ${dis ? 'disabled' : ''} aria-label="${m}月${d}日">${d}</button>`;
  }
  h += '<span></span>'.repeat(Math.max(0, 42 - off - days));
  const tdis = (min && t < min) || (max && t > max);
  h += `</div><div class="pk-foot"><button type="button" class="btn" data-act="pkday" data-id="${t}" ${tdis ? 'disabled' : ''}>今日にする</button>${el.dataset.opt && v ? '<button type="button" class="btn" data-act="pkday" data-id="">なしにする</button>' : ''}</div>`;
  $('#pkBody').innerHTML = h;
};
{
  const pkSet0 = pkSet, pkmon0 = A.pkmon;
  /* 選び直した値は、ボタンの上で小さくはねる */
  pkSet = function (v) {
    const el = PK.el;
    pkSet0(v);
    const b = el && el.isConnected ? el.nextElementSibling : null;
    if (b && b.hasAttribute('data-pkb') && !reduceMotion()) fxClass(b.querySelector('.pkb-t') || b, 'fx-pop', 420);
  };
  Object.assign(A, {
    pkowl: () => { if (OW.c && OW.c.isConnected) pkSet(owlClamp(Math.round(OW.tg != null ? OW.tg : OW.p))); else closeD('dPk'); },
    pkmon: d => { pkmon0(d); animateSoftSwap($('#pkBody .pk-grid'), +d); }
  });
}

/* ---------- 目標と設定：1日の目標は、時間のホイールで選ぶ（早見のボタンと数字の入力欄をやめた） ---------- */
rTmSet = function () {
  const g = stGoal(), o = stOpt(), row = $('#tmGoalRow');
  const chev = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>', gw = stGoalWd(), ge = stGoalWe();
  if (row) row.innerHTML = `<button type="button" class="whl-row" data-act="whlopen" data-id="goal" aria-label="平日の目標を選ぶ"><span>平日の目標（月〜金）</span><b>${gw ? fmtMin(gw) : 'なし'}</b>${chev}</button><button type="button" class="whl-row" data-act="whlopen" data-id="goalwe" aria-label="休日の目標を選ぶ" style="margin-top:8px"><span>休日の目標（土・日）</span><b>${ge ? fmtMin(ge) : 'なし'}</b>${chev}</button>`;
  const sel = (id, list, v, unit) => { const el = $('#' + id), l = list.includes(v) ? list : [...list, v].sort((a, b) => a - b); el.innerHTML = l.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${n}${unit}</option>`).join(''); };
  sel('tmPf', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120], o.pf, '分');
  sel('tmPb', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], o.pb, '分');
  sel('tmPl', [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60], o.pl, '分');
  sel('tmPn', [2, 3, 4, 5, 6, 7, 8], o.pn, '回');
  const b = $('#tmSw-wake');
  if (b) { b.classList.toggle('on', !!o.wake); b.setAttribute('aria-checked', !!o.wake); }
};
{
  const whlopen0 = A.whlopen, whlok0 = A.whlok, pkDraw0 = pkDraw;
  pkDraw = function () {
    pkDraw0();
    if (whTarget === 'goal' || whTarget === 'goalwe') $('#whlBox').insertAdjacentHTML('beforeend', '<div class="mut whl-note">0分にすると、目標なしになります。</div>');
  };
  Object.assign(A, {
    whlopen: key => {
      if (key !== 'goal' && key !== 'goalwe') { whlopen0(key); return; }
      const g = Math.min(23 * 60 + 59, key === 'goalwe' ? stGoalWe() : stGoalWd());
      whTarget = key;
      WH.pk = { v: g, step: g % 5 === 0 ? 5 : 1, maxH: 23 };
      $('#whlTtl').textContent = key === 'goalwe' ? '休日（土・日）の目標' : '平日（月〜金）の目標';
      pkDraw();
      openD('dWhl');
    },
    whlok: () => {
      if (whTarget !== 'goal' && whTarget !== 'goalwe') { whlok0(); return; }
      const gv = Math.max(0, Math.min(1440, Math.round(WH.pk.v) || 0));
      if (whTarget === 'goalwe') S.stGoalWe = gv; else { if (S.stGoalWe == null) S.stGoalWe = stGoalWd(); S.stGoal = gv; }
      closeD('dWhl');
      commit();
      rTmSet();
    },
    /* 設定の「目標」：重要度を、その場の切り替えで選ぶ */
    gimp: id => {
      const v = ['1', '2', '3'].includes(String(id)) ? String(id) : '2', el = $('#gImp'), seg = $('#gImpSeg');
      if (el) el.value = v;
      if (seg) { $$('button', seg).forEach(b => b.classList.toggle('on', b.dataset.id === v)); syncPill(seg, true); }
    },
    yrnow: () => { calY = new Date().getFullYear(); render(); }
  });
}

/* ---------- v55: 選ぶ所は、すべてホイール（科目を選ぶ画面も） ---------- */
let PKX = null; // ホイールで「決定」した時の行き先（科目を選ぶ時）
{
  const pkOpen0 = pkOpen, pkowl0 = A.pkowl;
  pkOpen = function (el) { PKX = null; pkOpen0(el); };
  subjPickOpen = function (o) {
    spk = o;
    const rows = (o.all ? [{ id: 'all', name: 'すべての科目' }] : []).concat(S.subj);
    const lab = rows.map(x => { const n = x.id === 'all' ? S.items.length : S.items.filter(i => i.sid === x.id).length; return `${x.name}（${n}問）`; });
    PK.el = null;
    PKX = i => { const x = rows[i]; if (x && o.onPick && x.id !== o.cur) o.onPick(x.id); };
    $('#pkTtl').textContent = '科目';
    $('#pkBody').innerHTML = owlHtml('科目') + '<div class="whl-btns one"><button type="button" class="btn p" data-act="pkowl">決定</button></div>';
    openD('dPk');
    owlInit($('#pkBody .owl-col'), lab, Math.max(0, rows.findIndex(x => x.id === o.cur)));
  };
  A.pkowl = () => {
    if (!PKX) { pkowl0(); return; }
    const f = PKX, i = OW.c && OW.c.isConnected ? owlClamp(Math.round(OW.tg != null ? OW.tg : OW.p)) : -1;
    PKX = null;
    closeD('dPk');
    if (i >= 0) f(i);
  };
}

/* ---------- v56: レポートの「記録」を作り直した ----------
   ・いちばん上は、今週の勉強時間の大きな面（深い緑）。数字は 0 から数え上がり、棒は下からのびる
   ・その下に 今日／今月／これまで と、自己ベスト（いちばん勉強した日・続けて勉強した日数）
   ・下のグラフは、スクロールして見えた時に、ふわっと出て棒がのびる（設定の「動き」がオフなら、動かさない）
   動かすのは transform と opacity だけ。数字の数え上げは、文字を書きかえるだけ */
const rpT = (m, big) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h >= 100 && !big ? `${h}<i>時間</i>` : h ? `${h}<i>時間</i>${r ? `${r}<i>分</i>` : ''}` : `${r}<i>分</i>`; };
const rpB = (m, big) => `<b class="rp-t" data-min="${Math.round(m)}"${big ? ' data-big="1"' : ''}>${rpT(m, big)}</b>`;
const RP_AR = { up: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10V2"/><path d="m2.5 5.5 3.5-3.5 3.5 3.5"/></svg>', dn: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v8"/><path d="m2.5 6.5 3.5 3.5 3.5-3.5"/></svg>' };
function rpBest(all, studied) {
  const by = new Map();
  for (const x of all) if (x.d <= TD && x.min > 0) by.set(x.d, (by.get(x.d) || 0) + x.min);
  // 続けた日数は「今日」の画面と同じ数え方（問題を解いた日か、時間を記録した日）
  const days = [...studied].filter(d => d <= TD).sort();
  let bestD = '', bestM = 0, run = 0, mxRun = 0, prev = '';
  for (const d of days) {
    if ((by.get(d) || 0) > bestM) { bestM = by.get(d); bestD = d; }
    run = prev && addD(prev, 1) === d ? run + 1 : 1;
    if (run > mxRun) mxRun = run;
    prev = d;
  }
  let cur = 0, d = studied.has(TD) ? TD : addD(TD, -1);
  while (studied.has(d)) { cur++; d = addD(d, -1); }
  return { bestD, bestM, mxRun, cur, n: by.size };
}
rStudyAna = function () {
  const box = $('#anaStudy');
  if (!box) return;
  const f = anaSid, all = (S.study || []).filter(x => f === 'all' || x.sid === f), from30 = addD(TD, -29);
  const tD = studySum(all.filter(x => x.d === TD)), tM = studySum(all.filter(x => x.d.slice(0, 7) === TD.slice(0, 7))), tA = studySum(all);
  const bySub = S.subj.map(s => ({ s, m: studySum(all.filter(x => x.sid === s.id && x.d >= from30 && x.d <= TD)) })).filter(x => x.m).sort((a, b) => b.m - a.m);
  const bm = Math.max(1, ...bySub.map(x => x.m)), bt = bySub.reduce((a, x) => a + x.m, 0) || 1, b = rpBest(all, studyDays(f));
  const bd = b.bestD ? (b.bestD === TD ? '今日' : (b.bestD.slice(0, 4) !== TD.slice(0, 4) ? b.bestD.slice(0, 4) + '年' : '') + dayLbl(b.bestD)) : '';
  const nw = t => `<em class="rp-new">${t}</em>`;
  box.innerHTML = `<h2 class="rp-sh">勉強時間</h2>
    <div class="rp-3"><div><span>今日</span>${rpB(tD)}</div><div><span>今月</span>${rpB(tM)}</div><div><span>これまで</span>${rpB(tA)}</div></div>
    ${b.bestM ? `<div class="rp-best"><h2 class="rp-sh">自己ベスト</h2><div class="rp-2">
      <div><span>いちばん勉強した日</span>${rpB(b.bestM)}<small>${bd}${b.bestD === TD && b.n > 1 ? nw('更新') : ''}</small></div>
      <div><span>続けて勉強した日数</span><b class="rp-t"><u data-cu>${b.mxRun}</u><i>日</i></b><small>${b.cur ? `いま ${b.cur}日目` : 'いまは 0日'}${b.cur > 1 && b.cur === b.mxRun ? nw('更新中') : ''}</small></div>
    </div></div>` : ''}
    ${bySub.length && f === 'all' ? `<div class="st-sub"><div class="st-sub-h">科目ごとの時間（30日間）</div>${bySub.map((x, k) => `<div class="st-sub-r" style="--k:${k}"><span class="st-sub-n">${sdot(x.s.id)}${esc(x.s.name)}</span><span class="st-bar"><i style="width:${Math.round(x.m / bm * 100)}%;background:${x.s.color}"></i></span><b>${fmtMin(x.m)}<small>${Math.round(x.m / bt * 100)}%</small></b></div>`).join('')}</div>` : ''}
    ${all.length ? '' : '<div class="mut">まだ記録がありません。下メニューの「記録する」から記録できます。</div>'}`;
};
rTmWeek = function () {
  const box = $('#tmWeek');
  if (!box) return;
  const f = anaSid, all = (S.study || []).filter(x => f === 'all' || x.sid === f), goal = f === 'all' ? stGoalWd() : 0, H = 104;
  const mon = addD(TD, -((dow(TD) + 6) % 7) + tmWk * 7), sun = addD(mon, 6);
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = addD(mon, k), l = all.filter(x => x.d === d);
    return { d, m: studySum(l), parts: S.subj.map(s => ({ s, m: studySum(l.filter(x => x.sid === s.id)) })).filter(x => x.m) };
  });
  const tot = days.reduce((a, x) => a + x.m, 0), prev = studySum(all.filter(x => x.d >= addD(mon, -7) && x.d < mon));
  const passed = tmWk < 0 ? 7 : (dow(TD) + 6) % 7 + 1, mx = Math.max(60, goal, ...days.map(x => x.m)), diff = tot - prev;
  const cmp = !tot && !prev ? '' : diff === 0 ? '<span class="rp-cmp">前の週と同じ</span>' : diff > 0 ? `<span class="rp-cmp up">${RP_AR.up}前の週より ${fmtMin(diff)}</span>` : `<span class="rp-cmp dn">${RP_AR.dn}前の週より ${fmtMin(-diff)}</span>`;
  box.innerHTML = `<div class="rp-top"><h2 class="rp-h">${tmWk === 0 ? '今週' : tmWk === -1 ? '先週' : `${-tmWk}週前`}の勉強時間</h2><div class="rp-nav"><button type="button" class="ib" data-act="tmwk" data-id="-1" aria-label="前の週へ">${PK_IC.l}</button><b>${md(mon)}〜${md(sun)}</b><button type="button" class="ib" data-act="tmwk" data-id="1" aria-label="次の週へ" ${tmWk >= 0 ? 'disabled' : ''}>${PK_IC.r}</button></div></div>
    <div class="rp-num">${rpB(tot, true)}</div>
    <div class="rp-meta"><span>1日平均 ${fmtMin(tot / passed)}</span>${cmp}</div>
    <div class="rp-bars">${days.map((x, k) => `<div class="${x.d === TD ? 'td' : ''}" style="--k:${k}"><em>${x.m || ''}</em><div class="rp-tr" role="img" aria-label="${dayLbl(x.d)} ${fmtMin(x.m)}"><div class="rp-fill" style="height:${(x.m / mx * 100).toFixed(1)}%">${x.parts.map(p => `<i style="flex:${p.m} 0 0;background:${p.s.color}"></i>`).join('')}</div></div><span>${DN[dow(x.d)]}</span></div>`).join('')}${goal ? `<i class="rp-gl" style="bottom:${(28 + goal / mx * H).toFixed(1)}px"></i>` : ''}</div>
    <div class="rp-note">棒の上の数字は分です。${goal ? goalNote() : ''}</div>`;
};
// 数字を 0 から数え上げる（時間は data-min、ほかは先頭の数字）
function rpCount(root) {
  const list = [];
  root.querySelectorAll('.rp-t[data-min]').forEach(e => { const v = +e.dataset.min; if (v > 0) list.push({ e, v, tm: true, big: e.dataset.big === '1' }); });
  root.querySelectorAll('[data-cu], .kpi > b, .big > b').forEach(e => {
    const n = e.firstChild, s = n && n.nodeType === 3 ? n.nodeValue.trim() : '';
    if (/^\d+(\.\d)?$/.test(s) && +s > 0) list.push({ e, n, v: +s, s, dec: s.includes('.') ? 1 : 0 });
  });
  if (!list.length) return;
  const t0 = performance.now(), D = 700;
  const step = now => {
    const p = Math.min(1, Math.max(0, (now - t0) / D)), k = 1 - Math.pow(1 - p, 3);
    for (const o of list) {
      if (!o.e.isConnected) continue;
      if (o.tm) { const h60 = rpT(o.v * k, o.big); if (h60 !== o.h) { o.h = h60; o.e.innerHTML = h60; } } // v60: 同じなら書き直さない
      else o.n.nodeValue = p >= 1 ? o.s : (o.v * k).toFixed(o.dec);
    }
    if (p < 1) requestAnimationFrame(step);
  };
  step(t0);
  requestAnimationFrame(step);
}
const RP = { io: null };
function rpKick(c) {
  if (!c || reduceMotion()) return;
  c.classList.add('rp-go');
  c.classList.remove('rp-play');
  void c.offsetWidth;
  c.classList.add('rp-play');
  clearTimeout(c._rpT);
  c._rpT = setTimeout(() => c.classList.remove('rp-play'), 1500);
  rpCount(c);
}
function rpStop() {
  if (RP.io) { RP.io.disconnect(); RP.io = null; }
  const v = $('#v-ana');
  if (v) v.classList.remove('rp-anim');
  $$('#repRec .card').forEach(c => { clearTimeout(c._rpT); c.classList.remove('rp-go', 'rp-play'); });
}
function rpPlay() {
  rpStop();
  const v = $('#v-ana');
  if (!v || tab !== 'ana' || repMode !== 'rec' || reduceMotion() || !('IntersectionObserver' in window)) return;
  v.classList.add('rp-anim');
  RP.io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { if (RP.io) RP.io.unobserve(e.target); rpKick(e.target); } }, { threshold: 0.1 });
  $$('#repRec .card').forEach(c => { const b = c.getBoundingClientRect(); if (b.height && b.top < innerHeight && b.bottom > 0) rpKick(c); else RP.io.observe(c); });
}
(() => {
  const rec = $('#repRec'), hero = $('#tmWeek'), st = $('#anaStudy');
  if (rec && hero && st) rec.insertBefore(hero, st); // 今週の面を、いちばん上へ
  const ft = finishTab;
  finishTab = function (id) { ft.apply(this, arguments); if (id === 'ana') rpPlay(); else rpStop(); };
  const rm = A.repmode, wk = A.tmwk;
  A.repmode = id => { const was = repMode; rm(id); if (repMode !== was) rpPlay(); };
  A.tmwk = d => { wk(d); if ($('#v-ana.rp-anim')) rpKick($('#tmWeek')); };
})();

/* ---------- v56: 「記録する」を1画面に収めた。スタートを押しても、配置が変わらない ----------
   ・計る前と計っている間で、同じ並び（上の切り替え → 科目／状態 → 輪 → メモ → ボタン → 今日の勉強時間）
     計っている間、上の切り替えは消さずに、うすくして押せなくする（前は消えて、下の中身が上へ動いていた）
   ・ふつうのタイマーも、計る前から輪を出す。輪を押すと、長さを選べる（ポモドーロは、目標と設定が開く）
   ・「今日の勉強時間」は、1行の細い帯に。押すと今日の記録（レポートのタイムライン）、歯車で目標と設定 */
const TM_IC = {
  gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/></svg>',
  go: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  r: '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
};
function tmRing2(cls, lab, clock, frac, subTxt, tap, extra) {
  return `<div class="tm-ring ${cls}${tap ? ' tap' : ''}"${tap ? ` role="button" tabindex="0" data-act="${tap[0]}" data-id="${tap[1]}" aria-label="${tap[2]}"` : ''}><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="trk" cx="120" cy="120" r="104"/><circle class="tck" cx="120" cy="120" r="88"/><circle class="arc" id="tmArc" cx="120" cy="120" r="104" stroke-dasharray="${TM_C.toFixed(1)}" style="stroke-dashoffset:${(TM_C * (1 - frac)).toFixed(1)}"/></svg>
    <div class="tm-ring-in"><span class="tm-lab">${lab}</span><b id="tmClock" role="timer" data-v="${clock}" class="${clock.length > 5 ? 'long' : ''}">${tmDigits(clock)}</b><span class="tm-sub2" id="tmSub">${subTxt}</span>${extra || ''}</div></div>`;
}
const tmDots = (n, done, now) => `<span class="tm-dots" role="img" aria-label="${n}回のうち${done}回おわり">${Array.from({ length: n }, (_, k) => `<i class="${k < done ? 'done' : (k === done && now ? 'now' : '')}"></i>`).join('')}</span>`;
function tmIdleClock() {
  if (stRun() || tmUi.mode !== 'cd') return;
  const c = $('#tmClock'), v = fmtClock(Math.max(0, WH.cd.v) * 60);
  if (c && c.dataset.v !== v) { c.dataset.v = v; c.innerHTML = tmDigits(v); c.classList.toggle('long', v.length > 5); }
}
rTmMain = function (run) {
  const body = $('#tmBody'), seg = $('#tmMode'), main = $('#tmMain');
  if (!body || !seg) return;
  const o = stOpt(), cur = tmSid(), now = Date.now();
  const sig = JSON.stringify([56, run ? [run.mode, run.ph || '', run.seg ? 1 : 0, run.round || 0, run.sid, run.dur || 0, run.st, run.bst || 0] : 0, tmUi.mode, cur, TD, S.subj.map(s => [s.id, s.name, s.color]), o.pf, o.pb, o.pl, o.pn, R.active]);
  if (sig === tmSig && body.firstChild) { whlChanged('man'); whlChanged('cd'); return; }
  tmSig = sig;
  const mode = run ? run.mode : tmUi.mode, tk = mode === 'cd' || mode === 'pomo';
  seg.hidden = false;
  if (main) main.classList.toggle('tm-lock', !!run);
  seg.toggleAttribute('inert', !!run);
  $$('#tmMode button').forEach(b => { const on = b.dataset.id === mode || (b.dataset.id === 'cd' && mode === 'pomo'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const memoIn = v => `<label class="fl tm-memo"><input id="tmMemo" maxlength="60" value="${esc(v)}" placeholder="メモ" aria-label="勉強する内容のメモ" list="tmMemoL" enterkeyhint="done" autocomplete="off"></label>`;
  let h = '';
  if (tk) h += `<div class="mseg f" role="group" aria-label="タイマーの種類"${run ? ' inert' : ''}>${[['cd', 'ふつうのタイマー'], ['pomo', 'ポモドーロ']].map(x => `<button type="button" class="${x[0] === mode ? 'on' : ''}" data-act="tmmode" data-id="${x[0]}" aria-pressed="${x[0] === mode}">${x[1]}</button>`).join('')}</div>`;
  if (!run) {
    const s = sub(cur), lab = `${sdot(s.id)}${esc(s.name)}`;
    const memos = [...new Set((S.study || []).filter(x => x.sid === cur && x.t).slice(-40).reverse().map(x => x.t))].slice(0, 8);
    h += `<div class="tm-srow">${subjBtn('tmpick', cur)}</div>`;
    if (mode === 'man') h += `<div class="tm-dt"><label class="fl"><span>日付</span><input id="tmManD" type="date" value="${esc(tmMan.d || TD)}" max="${TD}"></label><label class="fl"><span>時刻</span><input id="tmManAt" type="time" value="${esc(tmMan.at || fmtHM(now))}"></label></div>` + whlRow('man', '勉強した時間');
    else if (mode === 'sw') h += tmRing2('', lab, '0:00', 0, 'まだ始めていません');
    else if (mode === 'cd') h += tmRing2('', lab, fmtClock(Math.max(0, WH.cd.v) * 60), 1, `長さを変える${TM_IC.r}`, ['whlopen', 'cd', 'タイマーの長さを選ぶ']);
    else h += tmRing2('', lab, fmtClock(o.pf * 60), 1, `休けい${o.pb}分・長い休けい${o.pl}分${TM_IC.r}`, ['tmset', '', 'ポモドーロの長さを変える'], tmDots(o.pn, 0, false));
    h += memoIn(tmUi.memo) + `<datalist id="tmMemoL">${memos.map(m => `<option value="${esc(m)}">`).join('')}</datalist>` +
      (mode === 'man' ? `<button type="button" class="btn p w tm-go" data-act="tmmanrec"><span>記録する</span></button>`
        : `<div class="tm-ctl"><button type="button" class="btn p tm-go" data-act="ststart">${TM_IC.go}<span>始める</span></button></div>`);
  } else {
    const s = sub(run.sid), lab = `${sdot(s.id)}${esc(s.name)}`, rest = tmResting(run), paused = !run.seg && !rest, v = tmView(run, now);
    const subTxt = run.ph === 'b' ? `${fmtHM(run.bst + run.bdur)} まで休けい`
      : run.ph === 'w' ? '次の集中を始められます'
      : paused ? '止めています'
      : run.mode === 'sw' ? `${fmtHM(run.st)} にスタート`
      : `${fmtHM(run.seg + run.dur - (run.acc || 0))} に終わります`;
    let dots = '';
    if (run.mode === 'pomo') { const base = ((run.round || 1) - 1) % o.pn; dots = tmDots(o.pn, run.ph === 'f' ? base : base + 1, run.ph === 'f'); }
    h += `<div class="tm-srow"><div class="tm-state ${rest ? 'brk' : paused ? 'pau' : 'run'}">${tmStateLbl(run)}</div>${rest ? '' : '<button type="button" class="tm-link" data-act="stcancel">記録せずにやめる</button>'}</div>` +
      tmRing2(rest ? 'brk' : paused ? 'pau' : '', lab, v.clock, v.frac, subTxt, null, dots) + memoIn(run.memo || '');
    if (run.ph === 'b') h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stnext">休けいをとばす</button><button type="button" class="btn p" data-act="ststop">ここで終わる</button></div>`;
    else if (run.ph === 'w') h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stnext">次の集中を始める</button><button type="button" class="btn" data-act="ststop">ここで終わる</button></div>`;
    else if (paused) h += `<div class="tm-ctl"><button type="button" class="btn p" data-act="stresume">再開</button><button type="button" class="btn" data-act="ststop">終わって記録</button></div>`;
    else h += `<div class="tm-ctl"><button type="button" class="btn" data-act="stpause">一時停止</button>${run.mode !== 'sw' ? '<button type="button" class="btn tm-plus" data-act="stplus" aria-label="5分のばす">＋5分</button>' : ''}<button type="button" class="btn p" data-act="ststop">終わって記録</button></div>`;
  }
  body.innerHTML = h;
};
rTmToday = function () {
  const box = $('#tmToday');
  if (!box) return;
  const tot = studySum((S.study || []).filter(x => x.d === TD)), goal = stGoal(), pct = goal ? Math.min(100, Math.round(tot / goal * 100)) : 0;
  box.innerHTML = `<button type="button" class="tmt-in" data-act="reptl" aria-label="今日の勉強時間 ${fmtMin(tot)}${goal ? `、目標 ${fmtMin(goal)}` : ''}。これまでの記録を見る"><span class="tmt-l">今日</span><span class="tm-big"><b>${fmtMin(tot)}</b>${goal ? `<span>／${fmtMin(goal)}${tot >= goal ? '　達成' : ''}</span>` : ''}</span>${TM_IC.r}${goal ? `<span class="tm-goalbar" role="img" aria-label="目標の${pct}%"><i style="width:${pct}%"></i></span>` : ''}</button><button type="button" class="ib tmt-set" data-act="tmset" aria-label="目標と設定">${TM_IC.gear}</button>`;
};
(() => {
  const wc = whlChanged;
  whlChanged = function (key) { wc(key); if (key === 'cd') tmIdleClock(); };
})();

/* ---------- v57 ----------
   1. 文字の大きさは「小・標準」だけ  2. 最初のガイドを3つに整理  3. 下メニューの通知の数を、レンズの外に出す
   4. タイマーの見た目（大きな数字と細い線）  5. ふつうのタイマーは、0 になっても止まらず、そこから数え上げる
   6. 連続日数の炎  7. iPhone の振動（本物のスイッチ部品を、指の下に置く） */
/* 1. 文字の大きさ */
fsGet = function () { let v = 1; try { v = parseFloat(localStorage.getItem('sf_fs')) || 1; } catch (e) {} return v < 1 ? 0.92 : 1; };
try { const v = parseFloat(localStorage.getItem('sf_fs')); if (v && v !== fsGet()) localStorage.setItem('sf_fs', String(fsGet())); } catch (e) {}
applyFs();
/* 2. ガイド：いまの作りに合うものだけ（A・B・C の長押しメニューと「機能を追加」は、もう無い） */
TIPS.splice(0, TIPS.length,
  ['fab', '#fab', '右下の＋で、問題を追加できます'],
  ['tap', '#cardList .pc-title-box', '問題の名前を押すと、くわしい画面が開きます'],
  ['handle', '#cardList .drag-h', '＝を長押しすると、順番を変えられます']);
/* 3. 通知の数：ボタンの中から下メニューの上へ出す（レンズの写しに入って、欠けたり色が変わったりしていた） */
(() => {
  const bn = $('#bnav'), bd = $('#nbdg');
  if (!bn || !bd) return;
  bn.appendChild(bd);
  bd.classList.add('bdg-out');
  $$('#bnav .lg-copy .bdg').forEach(e => e.remove());
})();
/* 4. タイマーの見た目：輪をやめて、大きな数字と、下の細い線（残り・進み）にする */
tmRing2 = function (cls, lab, clock, frac, subTxt, tap, extra) {
  return `<div class="tm-face ${cls}${tap ? ' tap' : ''}"${tap ? ` role="button" tabindex="0" data-act="${tap[0]}" data-id="${tap[1]}" aria-label="${tap[2]}"` : ''}>
    <span class="tm-lab">${lab}</span><b id="tmClock" role="timer" data-v="${clock}" class="${clock.length > 5 ? 'long' : ''}">${tmDigits(clock)}</b><span class="tm-sub2" id="tmSub">${subTxt}</span>${extra || ''}
    <span class="tm-bar" aria-hidden="true"><i id="tmArc" style="transform:scaleX(${Math.max(0, Math.min(1, frac)).toFixed(4)})"></i></span></div>`;
};
/* 5. ふつうのタイマー：時間が来たら知らせて、そのまま 0 から数え上げる。止めた時に、合計を記録する */
(() => {
  const tc0 = tmCheck, tv0 = tmView, sl0 = tmStateLbl, rm0 = rTmMain;
  tmCheck = function () {
    const r = stRun();
    if (r && r.mode === 'cd') {
      if (!r.ov && r.seg && r.dur && runMs(r) >= r.dur) {
        r.ov = true;
        stSetRun(r);
        tmSig = '';
        tmAlert('タイマーの時間になりました。', '止めるまで、そのまま計り続けます');
        render();
        return true;
      }
      return false;
    }
    return tc0();
  };
  tmView = function (r, now) {
    if (r.mode === 'cd' && r.dur) { const el = runMs(r, now); if (r.ov || el >= r.dur) return { clock: '+' + fmtClock(Math.max(0, Math.floor((el - r.dur) / 1000))), frac: 1, ov: true }; }
    return tv0(r, now);
  };
  tmStateLbl = function (r) { return r.mode === 'cd' && r.ov && r.seg ? '延長中' : sl0(r); };
  rTmMain = function (run) {
    rm0(run);
    const f = $('#tmBody .tm-face'), ov = !!(run && run.mode === 'cd' && run.ov);
    if (f) { f.classList.toggle('ov', ov); f.classList.toggle('idle', !run); }
    if (ov) {
      const s = $('#tmSub'), t = run.seg ? `${fmtMin(run.dur / 60000)}のタイマーをすぎました` : '止めています', p = $('#tmBody .tm-plus');
      if (s && s.textContent !== t) s.textContent = t;
      if (p) p.remove();
    }
  };
  setInterval(() => {
    const r = stRun(), a = $('#tmArc');
    if (r && a && a.tagName === 'I') a.style.transform = `scaleX(${Math.max(0, Math.min(1, tmView(r, Date.now()).frac)).toFixed(4)})`;
  }, 500);
})();
/* 6. 連続日数の炎：3色の炎がゆらぎ、火の粉が上がる。日数が多いほど大きい。日数がのびた時は、ぱっと燃え上がる */
const FL_SVG = '<svg viewBox="0 0 48 56" aria-hidden="true"><g class="fl-a"><path d="M24 2c2 10 14 16 14 30 0 12-7 20-14 20s-14-8-14-20c0-8 5-12 7-19 2 5 4 6 5 7 0-8 0-13 2-18z"/></g><g class="fl-b"><path d="M24 18c2 6 9 10 9 18 0 8-4 14-9 14s-9-6-9-14c0-5 3-7 4-11 2 3 3 3 4 3 0-4 0-7 1-10z"/></g><g class="fl-c"><path d="M24 33c1 3 5 5 5 9 0 4-2 7-5 7s-5-3-5-7c0-3 2-4 3-6 1 1 1 1 2-3z"/></g></svg>';
const FLP = { pid: '', n: null };
function flUp() {
  const box = $('#hero .hw-streak'), fl = box && box.querySelector('.hw-fl'), b = box && box.querySelector('b');
  if (!fl || !b || fl.dataset.v57) return;
  const n = parseInt(b.textContent, 10) || 0, lv = n <= 0 ? 0 : n < 7 ? 1 : n < 30 ? 2 : n < 100 ? 3 : 4;
  fl.dataset.v57 = '1';
  box.classList.add('fl-box', 'fl-lv' + lv);
  fl.innerHTML = `<i class="fl-glow"></i>${FL_SVG}<span class="fl-em">${'<i></i>'.repeat(lv ? 2 + lv : 0)}</span><span class="fl-sp">${'<i></i>'.repeat(8)}</span>`;
  const rise = FLP.pid === R.active && FLP.n !== null && n > FLP.n && tab === 'dash', from = FLP.n;
  FLP.pid = R.active; FLP.n = n;
  if (!rise || reduceMotion()) return;
  box.classList.add('fl-rise');
  setTimeout(() => box.classList.remove('fl-rise'), 1700);
  vib([10, 60, 16]);
  const t0 = performance.now();
  const step = now => { const p = Math.min(1, (now - t0) / 600); if (!b.isConnected) return; b.textContent = String(Math.round(from + (n - from) * p)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
(() => {
  const h = $('#hero');
  if (!h) return;
  new MutationObserver(flUp).observe(h, { childList: true });
  flUp();
})();
/* 7. 振動
   iPhone のブラウザには振動の命令が無い。前は、かくしたスイッチ部品をプログラムから押して手ごたえを借りていたが、iOS 26.5 でふさがれた。
   本物のスイッチ部品を指で押した時の手ごたえは残っているので、ボタンに触れた瞬間に、見えないスイッチ部品をそのボタンの上へ重ね、
   指が離れた時の「押した」をスイッチに受けさせる。受けたら、すぐ下のボタンへ同じ「押した」を渡す（動きは今までどおり）。
   指を動かした時（スクロール・スワイプ・並べ替え）は、重ねた部品をどける。設定の「振動」がオフなら何もしない */
let hapNatAt = 0, hapArmed = false, hapLast = 0;
(() => {
  let force = false;
  try { force = localStorage.getItem('sf_haptest') === '1'; } catch (e) {}
  if (!HAP_IOS && !force) return;
  const lab = document.createElement('label'), inp = document.createElement('input');
  lab.id = 'hapL';
  lab.setAttribute('aria-hidden', 'true');
  inp.type = 'checkbox';
  inp.setAttribute('switch', '');
  inp.tabIndex = -1;
  lab.appendChild(inp);
  let cur = null, tOff = 0;
  const park = () => { cur = null; hapArmed = false; lab.style.left = '-9999px'; lab.style.top = '-9999px'; };
  const SEL = 'button, [data-act], [role="button"], a[href], summary', NO = 'input, textarea, select, [contenteditable], #hapL';
  document.addEventListener('touchstart', e => {
    clearTimeout(tOff);
    const t = e.target;
    if (e.touches.length !== 1 || (S && S.feat && S.feat.haptic === false) || !t || !t.closest || t.closest(NO)) { park(); return; }
    const el = t.closest(SEL);
    if (!el || el.disabled || el.closest('[inert]')) { park(); return; }
    const r = el.getBoundingClientRect(), host = el.closest('dialog[open]') || document.body;
    if (!r.width || !r.height) { park(); return; }
    if (lab.parentNode !== host) host.appendChild(lab);
    const set = (l, tp, w, h) => { lab.style.left = l + 'px'; lab.style.top = tp + 'px'; lab.style.width = w + 'px'; lab.style.height = h + 'px'; };
    set(r.left, r.top, r.width, r.height);
    const q = lab.getBoundingClientRect();
    if (q.width && (Math.abs(q.left - r.left) > 0.5 || Math.abs(q.top - r.top) > 0.5 || Math.abs(q.width - r.width) > 0.5)) {
      // 文字の大きさ（拡大率）や、動いている画面の中では、指定した数字と実際の位置がずれるので、合わせ直す
      const sx = q.width / r.width, sy = q.height / r.height, ax = q.left - sx * r.left, ay = q.top - sy * r.top;
      set((r.left - ax) / sx, (r.top - ay) / sy, r.width / sx, r.height / sy);
    }
    cur = { t, x: e.touches[0].clientX, y: e.touches[0].clientY };
    hapArmed = true;
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => {
    if (!cur) return;
    const p = e.touches[0];
    if (!p || Math.abs(p.clientX - cur.x) > 10 || Math.abs(p.clientY - cur.y) > 10) park();
  }, { capture: true, passive: true });
  document.addEventListener('touchend', () => { clearTimeout(tOff); tOff = setTimeout(park, 450); }, true);
  document.addEventListener('touchcancel', park, true);
  window.addEventListener('click', e => {
    if (e.target !== inp && e.target !== lab) return;
    e.stopPropagation();
    if (e.target === lab) return; // このあと、中のスイッチに「押した」が届く
    const c = cur;
    clearTimeout(tOff);
    park();
    hapNatAt = performance.now();
    if (c && c.t.isConnected) c.t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: c.x, clientY: c.y }));
  }, true);
  park();
  document.body.appendChild(lab);
})();
(() => {
  const v0 = vib, t0 = hapTick;
  vib = function (ms) {
    hapLast = performance.now();
    if (!navigator.vibrate && (hapArmed || performance.now() - hapNatAt < 400)) return; // 指の下のスイッチが、手ごたえを出す
    v0(ms);
  };
  hapTick = function () { hapLast = performance.now(); t0(); };
  // Android など：ふつうのボタンにも、押した時に、ごく軽い手ごたえ（ほかの振動が出た直後は重ねない）
  document.addEventListener('click', e => {
    if (!navigator.vibrate || !e.target.closest || performance.now() - hapLast < 120) return;
    if (e.target.closest('button, [data-act], [role="button"]')) vib(5);
  }, true);
  // 設定の「振動」：ためすボタン。iPhone 本体の設定は、ページからは読めない・開けないので、場所を文字で案内する
  A.haptest = () => { vib([14, 50, 14]); toast('振動を出しました。感じない時は、下の説明を見てください'); };
})();

/* ---------- v57: タイムライン：1件ごとに、その記録の日付を出す。あとから登録した記録には「◯/◯ に登録」も出す ----------
   登録した日時は、記録の番号（id）の中に入っている（m ＋ 登録した時刻 ＋ 乱数5文字）。読めない番号（サンプルなど）は出さない */
function tlMade(x) {
  const m = /^m([0-9a-z]{7,9})[0-9a-z]{5}$/.exec(String(x.id || ''));
  if (!m) return '';
  const t = parseInt(m[1], 36);
  if (!(t > 1577836800000 && t < Date.now() + 86400000)) return '';
  const d = isoOf(new Date(t));
  return isISO(d) ? d : '';
}
rTimeline = function () {
  const box = $('#tlBody');
  if (!box) return;
  const f = anaSid, all = (S.study || []).map((x, i) => ({ x, i })).filter(o => f === 'all' || o.x.sid === f), from = addD(TD, -(tmLogN - 1));
  const shown = all.filter(o => o.x.d >= from).sort((a, b) => b.x.d.localeCompare(a.x.d) || (b.x.st || '').localeCompare(a.x.st || '') || b.i - a.i);
  const older = all.length - shown.length;
  let h = `<div class="ch"><h2 class="h2">勉強時間の記録</h2><button type="button" class="btn sm p" data-act="stopen">＋ 記録を足す</button></div>`;
  if (!shown.length) h += `<div class="mut">${all.length ? `この${tmLogN}日間の記録はありません。` : 'まだ記録がありません。「記録する」で計るか、「＋ 記録を足す」で足せます。'}</div>`;
  else h += '<div class="mut swr-hint">記録を押すと直せます。左へスワイプで削除。</div>';
  let cur = '';
  for (const { x } of shown) {
    if (x.d !== cur) {
      if (cur) h += '</div>';
      cur = x.d;
      const name = x.d === TD ? '今日' : x.d === addD(TD, -1) ? '昨日' : dayLbl(x.d);
      h += `<div class="tl-day"><div class="tl-dh"><b>${name}</b>${name.length < 4 ? `<span>${dayLbl(x.d)}</span>` : ''}<em>${fmtMin(studySum(shown.filter(o => o.x.d === x.d).map(o => o.x)))}</em></div>`;
    }
    const s = sub(x.sid), made = tlMade(x), late = made && made !== x.d ? `${md(made)} に登録` : '';
    h += `<div class="swr tl-row${x.id === tmFlash ? ' flash' : ''}"><button type="button" class="swr-in tl-in" data-act="stedit" data-id="${esc(x.id)}" aria-label="${dayLbl(x.d)} ${esc(s.name)} ${fmtMin(x.min)} の記録を直す"><span class="tl-t"><small>${md(x.d)}</small>${x.st || '—'}</span><i class="sc-bar" style="background:${s.color}"></i><span class="sc-m"><b>${esc(s.name)}</b>${x.t || late ? `<small>${[x.t ? esc(x.t) : '', late].filter(Boolean).join('・')}</small>` : ''}</span><span class="tl-min">${fmtMin(x.min)}</span></button>${swDel('stdel', x.id)}</div>`;
  }
  if (cur) h += '</div>';
  if (older > 0) h += `<button type="button" class="btn w tm-more" data-act="tmmore">もっと前の記録を見る（あと${older}件）</button>`;
  box.innerHTML = h;
  tmFlash = '';
};

/* ---------- v58: 連続日数の炎を描き直した ----------
   ・形：先が細く、右へなびく炎（前は、しずくの形を3つ重ねただけ）。色は上が赤く、根もとが黄色くなる、ぼかしの色
   ・炎の先から、小さな火がちぎれて上がる（.fl-lk）。うしろの丸い光は小さく、うすく
   ・週のチェックも、火の色 */
const FL_SVG2 = '<svg viewBox="0 0 48 60" aria-hidden="true"><defs>' +
  '<linearGradient id="flG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9361a"/><stop offset="0.55" stop-color="#f2601c"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient>' +
  '<linearGradient id="flG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ffc533"/></linearGradient>' +
  '<linearGradient id="flG3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd24d"/><stop offset="1" stop-color="#fff4c2"/></linearGradient></defs>' +
  '<g class="fl-a"><path d="M25 2C27 9 22 13 26 19C29 23 33 20 32 14C39 21 42 29 42 37C42 49 34 58 24 58C14 58 6 50 6 38C6 30 10 25 13 19C14 24 16 27 19 27C17 18 19 8 25 2Z"/></g>' +
  '<g class="fl-b"><path d="M24 22C26 27 31 30 33 37C35 46 30 56 24 56C18 56 13 49 14 41C15 36 18 34 19 30C20 33 21 34 23 34C22 30 22 26 24 22Z"/></g>' +
  '<g class="fl-c"><path d="M24 39C26 42 29 44 29 48C29 53 27 56 24 56C21 56 19 53 19 49C19 46 21 45 22 42C23 43 23 44 24 39Z"/></g></svg>';
(() => {
  const h = $('#hero');
  if (!h) return;
  const up = () => {
    const fl = $('#hero .hw-fl');
    if (!fl || !fl.dataset.v57 || fl.dataset.v58) return;
    fl.dataset.v58 = '1';
    const sv = fl.querySelector('svg'), lv0 = fl.closest('.fl-lv0');
    if (sv) sv.outerHTML = FL_SVG2;
    if (!lv0) fl.insertAdjacentHTML('beforeend', '<span class="fl-lk"><i></i><i></i><i></i></span>');
  };
  new MutationObserver(up).observe(h, { childList: true }); // v57 の差しこみ（先に登録した方）のあとに動く
  up();
})();

/* ---------- v58: 進捗表の切り替えの動きを直した ----------
   ・下へ動かした所で絞り込み（すべて／今日 …）を切り替えると、一覧が画面の外に残って、まっ白になっていた。
     → 切り替えたら、一覧の頭（上の帯がちょうど貼りつく位置）へ戻す。上の帯は動かない
   ・切り替えのあと、下にむだな空きが残らないようにする（高さの固定は、必要な分だけ）
   ・上の帯が貼りつく時、絞り込みのボタンが一瞬で縮んでいた → なめらかに縮む（「残り◯問」の幅を測って渡す）
   ・検索の欄は、ぱっと出て一覧がとんでいた → 欄はふわっと出て、一覧はすべって下がる */
(() => {
  const pane = () => $('#v-rev');
  // 高さの固定を、今のスクロール位置を保てる分だけにする
  const fitHold = () => {
    const p = pane();
    if (!p || !p.style.minHeight) return;
    const st = scr.scrollTop;
    p.style.minHeight = '';
    const lack = st - (scr.scrollHeight - scr.clientHeight);
    if (lack > 0.5) { p.style.minHeight = Math.ceil(p.offsetHeight + lack) + 'px'; scr.scrollTop = st; _hold = true; }
    else _hold = false;
  };
  // 一覧の頭：上の帯（#fbar）が、ちょうど貼りつく位置
  const toHead = () => {
    const tb = $('#tbar');
    if (tab !== 'rev' || !tb) return;
    const y = scr.scrollTop + tb.getBoundingClientRect().top - scr.getBoundingClientRect().top;
    if (scr.scrollTop > y + 1) scr.scrollTop = Math.max(0, y);
    fitHold();
  };
  const key = () => [flt, sid, curView()].join('|');
  for (const k of ['flt', 'sub', 'view']) {
    const f0 = A[k];
    if (typeof f0 !== 'function') continue;
    A[k] = function () {
      const k0 = key();
      const r = f0.apply(this, arguments);
      if (key() !== k0) toHead();
      return r;
    };
  }

  // 「残り◯問」の幅（貼りついた時に、この幅まで広がる）
  const mini = $('#fbMini');
  const miniW = () => {
    if (!mini) return;
    const w = mini.scrollWidth;
    if (w > 0) $('#fbar').style.setProperty('--fbm', (w + 1) + 'px');
  };
  if (mini) {
    new MutationObserver(miniW).observe(mini, { childList: true, characterData: true, subtree: true });
    new MutationObserver(miniW).observe(document.documentElement, { attributes: true });
    addEventListener('resize', miniW);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(miniW);
    const sw0 = switchTab;
    switchTab = function () { const r = sw0.apply(this, arguments); requestAnimationFrame(miniW); return r; };
    miniW();
  }

  // 検索の欄：出し入れで一覧がとばない
  const q0 = A.qtoggle;
  A.qtoggle = function () {
    const bar = $('#qBar');
    const after = () => [$('#cardList'), $('#tblWrap'), $('#v-rev > details.fold')].filter(e => e && e.getClientRects().length);
    const was = !!bar && !bar.hidden, y0 = after().map(e => e.getBoundingClientRect().top);
    const r = q0.apply(this, arguments);
    const now = !!bar && !bar.hidden;
    if (was === now || reduceMotion()) return r;
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    after().forEach((e, i) => {
      const dy = (y0[i] == null ? 0 : y0[i]) - e.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) e.animate([{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], { duration: 260, easing: ease });
    });
    if (now) bar.animate([{ opacity: 0, transform: 'translate3d(0, -8px, 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }], { duration: 220, easing: ease });
    return r;
  };
})();

/* ---------- v58: 切り替えが大きくなるのは、長押しした時だけ ----------
   前は、触れた瞬間に、つまみが浮いて大きくなり、切り替えの枠も少し大きくなっていた（軽く押しただけでも一瞬ふくらむ）。
   → 軽く押した時：つまみは、大きくならずに、選んだ所へすべるだけ。枠も大きくならない
   → 押したまま少し待った時（0.18秒）：今までどおり、つまみが浮いてレンズになり、指についてくる */
(() => {
  const HOLD = 180;
  lgStep = function (s, dt) {
    const target = s.press ? s.fx : s.tx, om = s.press ? 32 : 15.71, ze = s.press ? 0.903 : 0.85;
    s.a = -om * om * (s.x - target) - 2 * ze * om * s.v;
    s.v += s.a * dt; s.x += s.v * dt;
    // 浮くのは、長押しした時だけ（離したあとは、行き先に着くまで浮いたまま）
    const lt = s.held && (s.press || Math.abs(s.x - s.tx) > 3.5) ? 1 : 0, lo = 2 * Math.PI / (lt ? 0.25 : 0.225);
    s.lv += (-lo * lo * (s.lift - lt) - 2 * lo * s.lv) * dt; s.lift += s.lv * dt;
    // 伸び縮み：軽く押した時は、ごく小さく
    const kv = Math.min(1, Math.abs(s.v) / 1100), dec = s.a * s.v < 0 ? Math.min(1, Math.abs(s.a) / 45000) * (1 - kv) : 0;
    const q = Math.min(1, dt * 30), k = s.held ? 1 : 0.3;
    s.dx += (1 + (0.114 * kv - 0.10 * dec) * k - s.dx) * q; s.dy += (1 + (-0.157 * kv + 0.05 * dec) * k - s.dy) * q;
    s.go += ((s.gOn ? 1 : 0) - s.go) * (1 - Math.exp(-dt / (s.gOn ? 0.03 : 0.14)));
    if (!s.gOn) s.gs += (4 - s.gs) * (1 - Math.exp(-dt / 0.16));
  };
  let cur = null;
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest(LG_SEL);
    if (!c) return;
    const s = lgS(c);
    if (!s.press) return; // 元の仕組みが、この指を受けとらなかった
    clearTimeout(s._ht);
    s.held = false;
    c.classList.remove('dragging');
    cur = { s, pid: e.pointerId };
    if (reduceMotion()) return;
    s._ht = setTimeout(() => {
      if (!s.press || !c.isConnected) return;
      s.held = true;
      c.classList.add('dragging');
      vib(8);
      lgRun(s);
    }, HOLD);
  });
  const end = e => {
    if (!cur || e.pointerId !== cur.pid) return;
    const s = cur.s;
    cur = null;
    clearTimeout(s._ht);
    if (s.held) s._ht = setTimeout(() => { s.held = false; }, 700); // 行き先に着いたあとは、次に軽く押した時に浮かないように
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

/* ---------- v58: 振動に種類をつける・スクロールにも振動 ----------
   振動の命令（navigator.vibrate）がある端末（Android など）だけ。押した物によって、長さと回数を変える。
   iPhone は、ページから出せる手ごたえが「スイッチを指で押した時の1種類」だけで、強さも回数も選べない。
   指を動かしている間（スクロール中）に出す方法も無いので、iPhone では今までどおり */
(() => {
  if (!navigator.vibrate) return;
  const kind = el => {
    const act = el.dataset.act || '', lb = (el.getAttribute('aria-label') || '') + el.className;
    if (el.closest('.swr-del') || /del|remove|reset|wipe/i.test(act) || /danger/.test(el.className)) return 26;        // 消す：長く1回
    if (el.classList.contains('gb') || act === 'grade') {                                                              // 採点：A・B・C で変える
      const g = (el.dataset.g || el.dataset.id || el.textContent || '').trim().charAt(0);
      return g === 'A' ? [6, 40, 14] : g === 'C' ? [16, 50, 8] : 11;
    }
    if (el.classList.contains('sw') || el.getAttribute('role') === 'switch') return [5, 35, 9];                        // スイッチ：軽く2回
    if (/閉じる|close|キャンセル/.test(lb) || /close|cancel/i.test(act)) return 3;                                      // 閉じる：ごく短く
    if (el.matches('.btn.p, .main-cta, .fab, #fab') || /save|add|start|ok/i.test(act)) return 13;                      // 決める：少ししっかり
    return 6;
  };
  let ctx = null;
  const note = e => { const el = e.target.closest && e.target.closest('button, [data-act], [role="button"]'); ctx = el ? { el, t: performance.now() } : null; };
  window.addEventListener('pointerdown', note, true);
  window.addEventListener('click', note, true);
  const v0 = vib;
  let hold = 0; // 種類つきの振動を出した直後は、ほかの短い振動で上書きしない
  vib = function (ms) {
    const now = performance.now();
    if ((ms === 5 || ms === 6) && ctx && now - ctx.t < 60) {
      const el = ctx.el; ctx = null; ms = kind(el);
      if (Array.isArray(ms)) hold = now + 260;
      return v0(ms);
    }
    if (now < hold && !Array.isArray(ms)) return;
    return v0(ms);
  };
  // ホイール：1こま動くごとに、ごく短く
  hapTick = function () {
    if (S && S.feat && S.feat.haptic === false) return;
    const now = performance.now();
    if (now - hapAt < 30) return;
    hapAt = now; hapLast = now;
    try { navigator.vibrate(4); } catch (e) {}
  };
  // 画面のスクロール：いちばん上・いちばん下に着いた時と、上の帯が貼りついた・はなれた時
  let edge = -1, stuck = false, touched = false;
  addEventListener('touchstart', () => { touched = true; }, { passive: true, capture: true });
  scr.addEventListener('scroll', () => {
    if (1) return; // v60: _59 でこの振動はやめた。スクロールのたびに測るのもやめる
    if (!touched || (S && S.feat && S.feat.haptic === false)) return;
    const y = scr.scrollTop, max = scr.scrollHeight - scr.clientHeight;
    const e = max < 40 ? 0 : y <= 0 ? -1 : y >= max - 1 ? 1 : 0;
    if (e !== edge) { edge = e; if (e) vib(9); }
    const st = !!document.querySelector('.fbar.stuck, .topstk.stuck');
    if (stuck !== null && st !== stuck) vib(3);
    stuck = st;
  }, { passive: true });
})();

/* ---------- v59: 振動は、ホイール（スクロールして選ぶ所）だけ。ホイールは1こまずつ強めに吸い付く ----------
   ・ボタン・切り替え・採点・削除などの振動は、すべてやめた（_57・_58 で足した分もふくむ）。iPhone 用の、指の下に重ねるスイッチ部品も使わない
   ・ホイールは、なぞっている間も、はなして流れている間も、1こまごとに真ん中へ吸い付く（前より強く）
   ・1こま動くごとの振動は、少し強く（振動の命令がある端末だけ。iPhone は、ページから振動を出せない） */
(() => {
  vib = function () {};
  hapTick = function () {
    if (S && S.feat && S.feat.haptic === false) return;
    const now = performance.now();
    if (now - hapAt < 30) return;
    hapAt = now;
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
  };
  A.hapx = () => { S.feat.haptic = S.feat.haptic === false; commit(); rMenu(); if (S.feat.haptic) { hapAt = 0; hapTick(); } };
  // 吸い付き：行の真ん中の近くでは動きにくく、行と行の間はすばやく通る
  const mag = (p, k) => { const r = Math.round(p), x = p - r; return r + Math.sign(x) * Math.pow(Math.abs(x) * 2, k) / 2; };
  whlMag = p => mag(p, 1.2);          // なぞっている間：吸い付きはごく弱く（前は 2.3。強すぎて動きが重かった）
  const flow = p => p;                // はなして流れている間：吸い付かせず、なめらかに止める（止まる所は1こまの真ん中）
  whlGlide = function (c, target, tau) {
    whlStop(c);
    target = Math.round(target);
    c._tg = target;
    const amp = target - (c._p || 0), t0 = performance.now();
    if (reduceMotion() || !amp) { whlPos(c, target); whlRest(c); return; }
    const step = now => {
      if (!c.isConnected) { c._raf = 0; return; }
      const d = amp * Math.exp(-(now - t0) / tau);
      if (Math.abs(d) < 0.006) { c._raf = 0; whlPos(c, target); whlRest(c); return; }
      whlPos(c, flow(target - d));
      c._raf = requestAnimationFrame(step);
    };
    c._raf = requestAnimationFrame(step);
  };
  owlGlide = function (target, tau) {
    owlStop();
    target = owlClamp(Math.round(target));
    OW.tg = target;
    const c = OW.c, amp = target - OW.p, t0 = performance.now();
    if (reduceMotion() || !amp) { owlPos(target); OW.tg = null; return; }
    const step = now => {
      if (!c.isConnected || OW.c !== c) { OW.raf = 0; return; }
      const d = amp * Math.exp(-(now - t0) / tau);
      if (Math.abs(d) < 0.006) { OW.raf = 0; owlPos(target); OW.tg = null; return; }
      owlPos(flow(target - d));
      OW.raf = requestAnimationFrame(step);
    };
    OW.raf = requestAnimationFrame(step);
  };
  // 設定の説明を、今の動きに合わせる
  const sw = document.getElementById('hapSw'), m = sw && sw.parentElement.querySelector('.mut');
  if (m) m.textContent = 'ホイール（上下になぞって選ぶ所）が1こま動くごとに、小さく振動します。iPhone では出ません。';
})();

/* ---------- v59: 下メニューの通知の数を、LINE のような印にする ----------
   ・赤い丸（白いふちどり無し）に白い数字。進捗表の絵の右上の角に、少し重ねて置く
   ・置く場所は、絵の位置を測って決める（前は、下メニューの幅からの計算で置いていた） */
(() => {
  const bdPos = () => {
    const bn = $('#bnav'), bd = $('#nbdg'), sv = $('#m-tab-review svg');
    if (!bn || !bd || !sv || !bn.offsetWidth) return;
    const s = lgS(bn);
    if (s.press || s.raf) return; // 長押しで浮いている間・つまみが動いている間は、測らない
    const a = bn.getBoundingClientRect(), b = sv.getBoundingClientRect(), z = a.width / bn.offsetWidth || 1;
    if (!b.width) return;
    bn.style.setProperty('--bdx', ((b.right - a.left) / z - bn.clientLeft - 9).toFixed(1) + 'px');
    bn.style.setProperty('--bdy', ((b.top - a.top) / z - bn.clientTop - 5).toFixed(1) + 'px');
  };
  const sp0 = syncAllPills;
  syncAllPills = function () { const r = sp0.apply(this, arguments); bdPos(); return r; };
  const sw0 = switchTab;
  switchTab = function () { const r = sw0.apply(this, arguments); setTimeout(bdPos, 700); return r; };
  addEventListener('resize', () => setTimeout(bdPos, 60));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(bdPos);
  setTimeout(bdPos, 0); setTimeout(bdPos, 900);
})();

/* ---------- 進捗表：「残り◯問」は2段にして、右の切り替えと重ならないようにする ---------- */
function lMetaHtml(scope, L) {
  const due = scope.filter(isDue).length;
  const doneT = scope.filter(i => !isDue(i) && i.hist.some(h => h.d === TD)).length;
  return `<span class="lm-a">${due === 0 && doneT > 0 ? '今日の分は完了' : `残り<b>${due}</b>問`}</span><span class="lm-b">${L.length === scope.length ? `全${scope.length}問` : `${L.length}問を表示`}</span>`;
}

/* ---------- 数日に分ける：日数を変えても、枠の高さは 7日ぶんのまま ---------- */
{
  const rSpread0 = rSpread;
  rSpread = function () {
    rSpread0();
    const box = $('#spPrev'), n = box ? box.children.length : 7;
    if (box && n < 7) box.insertAdjacentHTML('beforeend', '<div class="sp-day sp-none" aria-hidden="true"><span>&nbsp;</span><b>&nbsp;</b><i></i></div>'.repeat(7 - n));
  };
}

/* ---------- 予定 ----------
   ・「今週に戻る」「今月に戻る」は見出しの中に置く（行が増えたり減ったりして、下の中身が動くのをやめた）
   ・月の表は、どの月も 6 段
   ・予定を追加：3つの種類（日付を決めて・毎週・月の目標）を重ねて置き、いちばん大きいものの高さにそろえる */
const scNav = (act, ttl, sub, back, la, ra) => `<div class="sc-nav"><button type="button" class="ib" data-act="${act}" data-id="-1" aria-label="${la}">${PK_IC.l}</button><button type="button" class="sc-ttl" data-act="${back}" data-id="0" ${sub[1] ? '' : 'disabled'}><b>${ttl}</b><small>${sub[1] ? sub[0] + 'に戻る' : sub[0]}</small></button><button type="button" class="ib" data-act="${act}" data-id="1" aria-label="${ra}">${PK_IC.r}</button></div>`;
rSchWeek = function () {
  const mon = addD(TD, -((dow(TD) + 6) % 7) + schWk * 7), days = Array.from({ length: 7 }, (_, k) => addD(mon, k));
  return `${scNav('schwk', `${md(days[0])}（月）〜${md(days[6])}（日）`, ['今週', !!schWk], 'schwk', '前の週', '次の週')}
   <div class="card sc-week">${days.map(d => `<div class="sc-day${d === TD ? ' td' : ''}"><button type="button" class="sc-dh" data-act="schadd" data-id="${d}" aria-label="${d === TD ? '今日、' : ''}${jpDate(d)}に予定を足す"><b>${+d.slice(8)}</b><span>${DN[dow(d)]}</span></button><div class="sc-list">${scRows(d) || '<div class="sc-none">予定なし</div>'}</div></div>`).join('')}</div>
   <button type="button" class="btn p w sc-add" data-act="schadd">＋ 予定を追加</button>
   <div class="mut swr-hint">日付を押すと、その日に予定を足せます。予定を押すと直せます。左へスワイプで削除。</div>`;
};
rSchMonth = function () {
  const y = calY, m = calM, days = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, pre = `${y}-${p2(m)}-`;
  if (!selD.startsWith(pre)) selD = TD.startsWith(pre) ? TD : pre + '01';
  const due = new Map();
  for (const i of S.items) if (!i.done && !isFresh(i) && i.next) due.set(i.next, (due.get(i.next) || 0) + 1);
  let h = `<div class="card sc-cal">${scNav('mon', `${y}年${m}月`, ['今月', !TD.startsWith(pre)], 'mon', '前の月', '次の月')}
   <div class="pk-wd">${ORDER.map(d => `<span>${DN[d]}</span>`).join('')}</div><div class="pk-grid">${'<span></span>'.repeat(off)}`;
  for (let d = 1; d <= days; d++) {
    const iso = pre + p2(d), ex = S.goals.some(g => g.date === iso), ev = S.ev.some(e => e.date === iso), du = iso >= TD ? due.get(iso) || 0 : 0;
    h += `<button type="button" class="pk-d sc-d${iso === selD ? ' on' : ''}${iso === TD ? ' td' : ''}" data-act="cday" data-id="${iso}" aria-label="${m}月${d}日${ex ? '・試験' : ''}${ev ? '・予定あり' : ''}">${d}<span class="sc-dots">${ex ? '<i class="ex"></i>' : ''}${ev ? '<i></i>' : ''}</span>${du ? `<small>復${du}</small>` : ''}</button>`;
  }
  h += '<span></span>'.repeat(Math.max(0, 42 - off - days));
  h += `</div><div class="sc-leg"><span><i class="ex"></i>試験</span><span><i></i>予定</span><span>復＝復習の数</span></div></div>`;
  h += `<div class="card"><div class="ch"><h2 class="h2">${jpDate(selD)}${selD === TD ? '・今日' : ''}</h2></div><div class="sc-list">${scRows(selD) || '<div class="sc-none">予定なし</div>'}</div>
    <button type="button" class="btn p w sc-add" data-act="schadd" data-id="${selD}">＋ この日に予定を追加</button></div>`;
  return h;
};
rSchYear = function () {
  const y = calY, cy = new Date().getFullYear(), cm = new Date().getMonth() + 1;
  let h = `${scNav('yr', `${y}年`, ['今年', y !== cy], 'yrnow', '前の年', '次の年')}<div class="card sc-year">`;
  for (let m = 1; m <= 12; m++) {
    const pre = `${y}-${p2(m)}-`, gs = S.goals.filter(g => (g.date || '').startsWith(pre)).sort((a, b) => a.date.localeCompare(b.date)), ps = S.yp.filter(p => p.y === y && p.m === m), ne = S.ev.filter(e => e.date.startsWith(pre)).length;
    h += `<div class="sc-day${y === cy && m === cm ? ' td' : ''}"><button type="button" class="sc-dh" data-act="ymon" data-id="${m}" aria-label="${m}月のカレンダーを開く"><b>${m}</b><span>月</span></button><div class="sc-list">` +
      ps.map(p => `<div class="swr sc-row"><button type="button" class="swr-in sc-in" data-act="schedit" data-id="y:${esc(p.id)}">${scT('目標')}<i class="sc-bar" style="background:var(--ac)"></i><span class="sc-m"><b>${esc(p.t)}</b></span></button>${swDel('ypdel', p.id)}</div>`).join('') +
      gs.map(g => `<button type="button" class="sc-in sc-exam" data-act="menu" data-id="goal">${scT(md(g.date))}<i class="sc-bar" style="background:var(--warn)"></i><span class="sc-m"><b>${esc(g.name)}</b><small>試験</small></span></button>`).join('') +
      (ne ? `<button type="button" class="sc-link" data-act="ymon" data-id="${m}">日付の予定 ${ne}件 ›</button>` : '') +
      (!ps.length && !gs.length && !ne ? '<div class="sc-none">予定なし</div>' : '') + '</div></div>';
  }
  return h + `</div><button type="button" class="btn p w sc-add" data-act="schadd" data-id="y">＋ 月の目標を追加</button>`;
};
const SC_PH = { e: '例: 模試 / 提出日', w: '例: 過去問演習', y: '例: テキストを1周' };
rSchForm = function () {
  const o = SCH, ed = !!o.id;
  $('#schTtl').textContent = ed ? '予定を直す' : '予定を追加';
  const pane = {
    e: () => `<label class="fl"><span>日付</span><input id="scD" type="date" value="${esc(o.date)}"></label>`,
    w: () => `<div class="fl"><span>曜日${ed ? '' : '（いくつでも選べます）'}</span><div class="dowb">${ORDER.map(d => `<button type="button" class="${o.days.includes(d) ? 'on' : ''}" data-act="schdow" data-id="${d}" aria-pressed="${o.days.includes(d)}">${DN[d]}</button>`).join('')}</div></div>
      <div class="sc-w3"><label class="fl"><span>開始</span><input id="scS" type="time" value="${esc(o.s)}"></label><label class="fl"><span>終了</span><input id="scE" type="time" value="${esc(o.e)}"></label><label class="fl"><span>科目</span><select id="scSid">${S.subj.map(s => `<option value="${esc(s.id)}" ${s.id === o.sid ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label></div>`,
    y: () => `<label class="fl"><span>月</span><select id="scM">${Array.from({ length: 12 }, (_, k) => `<option value="${k + 1}" ${k + 1 === o.m ? 'selected' : ''}>${o.y}年${k + 1}月</option>`).join('')}</select></label>`
  };
  let h = '';
  if (!ed) h += `<div class="seg f" id="scKind">${[['e', '日付を決めて'], ['w', '毎週'], ['y', '月の目標']].map(x => `<button type="button" class="${o.kind === x[0] ? 'on' : ''}" data-act="schkind" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  h += `<label class="fl"><span>内容</span><input id="scT" maxlength="60" value="${esc(o.t)}" placeholder="${SC_PH[o.kind]}" enterkeyhint="done"></label>`;
  h += `<div class="sc-panes">${(ed ? [o.kind] : ['e', 'w', 'y']).map(k => `<div class="sc-pane" data-k="${k}" ${k === o.kind ? '' : 'hidden'}>${pane[k]()}</div>`).join('')}</div>`;
  h += `<button type="button" class="btn p w" data-act="schsave" style="min-height:50px">${ed ? 'この内容で保存' : '追加する'}</button>`;
  $('#schForm').innerHTML = h;
  requestAnimationFrame(() => syncAllPills($('#dSch')));
};
/* 種類を変えた時：描き直さず、重ねてある中から見せるものを替えるだけ（大きさは変わらない） */
A.schkind = id => {
  if (!SCH || SCH.id || SCH.kind === id || !SC_PH[id]) return;
  schRead();
  SCH.kind = id;
  $$('#scKind button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  $$('#schForm .sc-pane').forEach(p => { p.hidden = p.dataset.k !== id; });
  const t = $('#scT');
  if (t) t.placeholder = SC_PH[id];
  syncPill($('#scKind'), true);
  animateSoftSwap($(`#schForm .sc-pane[data-k="${id}"]`), 1);
};

/* 開いた時の合図は、最初の画面にも */
setTimeout(() => { try { fxAfterRender(); fxEnter(tab); } catch (e) {} }, 120);

(function init() {
  const opts = Array.from({ length: 20 }, (_, k) => `<option value="${k + 1}">${k + 1}回まで</option>`).join('');
  $('#cols').innerHTML = opts;
  $('#pCols').innerHTML = opts;
  $('#ypM').innerHTML = Array.from({ length: 12 }, (_, k) => `<option value="${k + 1}">${k + 1}月</option>`).join('');
  $('#aDate').value = today();
  syncOverdueRollover(S);
  saveLocal();
  render();
  onScroll();
  extInit();
  syncBarColor();
})();

/* ---------- 黒い吹き出しの使い方ヒント（「右下の＋で…」など）は出さない ---------- */
(() => {
  clearTimeout(tipT);
  scheduleTip = function () {};
  showTip = function () {};
  const box = document.getElementById('tipBox');
  if (box) box.hidden = true;
  const b = document.querySelector('[data-act="tipsreset"]');
  if (b) b.hidden = true;
})();

/* ---------- 端末の記録だけが消えていた時は、自動バックアップから戻す ----------
   記録は localStorage、自動バックアップは IndexedDB にある。記録が消えたり壊れたりしても、バックアップが残っていれば戻せる。
   はじめて開いた時や、サンプルのままのバックアップしか無い時は、何もしない */
(async function bringBack() {
  if (!recLost) return;
  let nr = null, day = '';
  try {
    for (const k of (await idbKeys('snap')).map(String).sort().reverse()) {
      const o = await idbGet('snap', k), r = o && JSON.parse(o.json);
      if (!r || r.fresh) continue;
      nr = normRoot(r);
      if (nr) { day = k; break; }
    }
  } catch (e) {}
  if (!nr) return;
  // 最初の1回だけ足す章や目標は、もう入っているので、もう一度足さない
  seedsRan = true;
  for (const k of ['sf_seed2_boki176', 'sf_seed2_stgoal', 'sf_seed2_cpa', 'sf_seed3_sort']) { try { localStorage.setItem(k, '1'); } catch (e) {} }
  nr.onbDone = true;
  R = nr;
  S = R.data[R.active];
  syncOverdueRollover(S);
  sid = S.subj[0].id;
  flt = 'all';
  saveLocal();
  render();
  toast(`端末の記録が消えていたので、${md(day)}の自動バックアップから戻しました`);
})();

/* ---------- 2つの画面で同時に開いた時：もう片方で変わった記録を受け取る ----------
   受け取らずに保存すると、もう片方で付けた記録を古い内容で上書きしてしまう。見ているアカウントは、この画面のまま変えない */
(() => {
  function take() {
    const text = savedText();
    if (!text || text === savedNow) return;
    let nr = null;
    try { nr = normRoot(JSON.parse(text)); } catch (e) {}
    if (!nr) return;
    savedNow = text;
    if (nr.data[R.active]) nr.active = R.active;
    R = nr;
    S = R.data[R.active];
    if (!S.subj.some(s => s.id === sid)) sid = S.subj[0].id;
    window._ds = (window._ds || 0) + 1; // 画面の作り直しが要る印（saveLocal と同じ）
    render();
    if ($('#dMenu').open) rMenu();
  }
  addEventListener('storage', e => { if (e.key === LS) take(); });
  // 裏で止まっていた間の変更は、知らせが届かないことがあるので、戻った時にも確かめる
  addEventListener('pageshow', take);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) take(); });
})();

/* ---------- 端末に保存できなかった時：保存できるようになったら、操作を待たずに保存し直す ----------
   もう片方の画面が先に保存していた時は、上書きしないように、次の操作まで待つ */
(() => {
  function again() {
    if (!saveBad) return;
    const text = savedText();
    if (text && text !== savedNow) return;
    if (saveLocal()) rSync();
  }
  setInterval(again, 5000);
  addEventListener('pagehide', again);
  document.addEventListener('visibilitychange', again);
})();

/* ---------- 開いたまま0時を過ぎた時：何も押さなくても、新しい日の画面にする ---------- */
setInterval(() => { if (!document.hidden && today() !== TD) render(); }, 5000);
