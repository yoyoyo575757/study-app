// 公開前の確認: node tools/check.js [アプリのフォルダ] [スクショの保存先]
// 準備（最初の1回）: npm install --prefix tools。Edge か Chrome があれば、それで動く。無ければ npx --prefix tools playwright install chromium
// 見本の記録で開き、全画面・ベル・採点後の保存・オフラインを試す。失敗したら終了コード1
const http = require('http'), fs = require('fs'), path = require('path');
const load = () => { for (const m of ['playwright', '/opt/node-tools/node_modules/playwright']) try { return require(m); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } console.error('先に npm install --prefix tools を実行してください'); process.exit(1); };
const { chromium } = load();
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), out = path.resolve(process.argv[3] || path.join(require('os').tmpdir(), 'study-app-check'));
const launch = async () => { let err; for (const channel of [undefined, 'msedge', 'chrome']) try { return await chromium.launch({ channel }); } catch (e) { err = err || e; } throw err; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const git = a => { try { return require('child_process').execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const bad = [], ok = (c, m) => { console.log(c ? 'ok  ' : 'NG  ', m); if (!c) bad.push(m); };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  // 版の番号を上げ忘れると、前の版を覚えている端末に変更が届かない
  const diff = (git(['diff', '--name-only', 'origin/main']) || '').split('\n').filter(f => f && !f.startsWith('tools/')).join('\n'); // tools/ はアプリの中身ではない
  if (diff && /\.(js|css|html|txt|png|webmanifest)$/m.test(diff)) {
    const pick = (f, re) => [re.exec(git(['show', 'origin/main:' + f]) || '')?.[1], re.exec(fs.readFileSync(path.join(dir, f), 'utf8'))?.[1]];
    const v = pick('index.html', /SF_PWA_VER='([^']+)'/), c = pick('sw.js', /const CACHE = '([^']+)'/);
    for (const f of ['app1.js', 'app1.css', 'app2.css', 'design.js', 'design.css', 'updates-data.js']) { // 書き込みの失敗で中身が消えていないか
      const was = Buffer.byteLength(git(['show', 'origin/main:' + f]) || ''), now = fs.statSync(path.join(dir, f)).size;
      ok(now > was * .8, `${f} の中身が減りすぎていない ${was} → ${now}`);
    }
    ok(v[0] !== v[1], `SF_PWA_VER を上げた ${v.join(' → ')}`); ok(c[0] !== c[1], `CACHE を上げた ${c.join(' → ')}`);
    if (/^(snd-.*\.txt|icon-.*\.png)$/m.test(diff)) { const k = pick('sw.js', /const KEEP = '([^']+)'/); ok(k[0] !== k[1], `音かアイコンを変えたので KEEP を上げた ${k.join(' → ')}`); }
  }
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(path.join(dir, path.normalize(p)), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : b); });
  }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const url = `http://localhost:${srv.address().port}/`;
  const br = await launch();
  const cx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const pg = await cx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  const shot = n => pg.screenshot({ path: path.join(out, n + '.png') });
  const open = () => pg.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id));
  await pg.goto(url); await pg.waitForTimeout(3000);
  const first = await open(); console.log('初回に開く画面:', first);
  await pg.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  await pg.reload(); await pg.waitForTimeout(2500);
  ok(!(await open()).includes('dUpd') && !(await open()).includes('dNew'), '開き直しても自動で画面が出ない');
  await pg.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  for (const t of ['dash', 'rev', 'time', 'ana', 'sch']) {
    await pg.evaluate(t => document.querySelector(`#bnav [data-act="tab"][data-id="${t}"], [data-act="tab"][data-id="${t}"]`).click(), t);
    await pg.waitForTimeout(700); await shot(t);
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), t + ' 横にはみ出さない');
  }
  ok(await pg.evaluate(() => { const r = document.querySelector('#bellBtn').getBoundingClientRect(); return r.width >= 40 && r.right <= innerWidth && r.left >= 0; }), 'ベルが画面内にある');
  ok(await pg.evaluate(() => document.querySelector('#bellBtn').classList.contains('has-new')), '未読の点が付く');
  await pg.click('#bellBtn'); await pg.waitForTimeout(700); await shot('bell');
  ok((await open()).includes('dUpd'), 'ベルで開く');
  for (const s of await pg.$$('#updBody .upd-m > summary')) await s.evaluate(e => e.click()); // たたんだ所は、開いた時に中身ができる
  ok(await pg.evaluate(() => document.querySelectorAll('#updBody .upd').length === SF_UPDATES.length && SF_UPDATES.every((u, i, a) => /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(u.at) && (!i || a[i - 1].at >= u.at))), '履歴がすべて新しい順に出る');
  ok(await pg.evaluate(() => { const v = SF_UPDATES[0].v; return !v || v === SF_PWA_VER; }), '版の表示と履歴が一致');
  await pg.click('#dUpd [data-act="close"]'); await pg.waitForTimeout(500);
  ok(!(await open()).length, '閉じられる');
  ok(!(await pg.evaluate(() => document.querySelector('#bellBtn').classList.contains('has-new'))), '見たら点が消える');
  const before = await pg.evaluate(() => { const k = Object.keys(localStorage).filter(x => x !== 'sf_place').sort(); return JSON.stringify(k.map(x => [x, localStorage[x]])); /* sf_place は見ていた画面の位置で、記録ではない */ });
  await pg.reload(); await pg.waitForTimeout(2000);
  const after = await pg.evaluate(() => { const k = Object.keys(localStorage).filter(x => x !== 'sf_place').sort(); return JSON.stringify(k.map(x => [x, localStorage[x]])); /* sf_place は見ていた画面の位置で、記録ではない */ });
  ok(before === after, '開き直しても記録がそのまま'); if (before !== after) console.log(before.length, after.length, JSON.parse(after).filter((x, i) => JSON.stringify(x) !== JSON.stringify(JSON.parse(before)[i])).map(x => x[0]));
  await pg.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
  srv.closeAllConnections(); await new Promise(r => srv.close(r));
  await pg.reload().catch(e => errs.push('offline: ' + e.message)); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => !!document.querySelector('#bellBtn') && !!window.SF_UPDATES), 'オフラインでも開く');
  ok(!errs.length, 'エラーなし ' + errs.join(' | '));
  console.log('スクショ:', out); await br.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
