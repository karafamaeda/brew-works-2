// 実際の指の操作で土台を確かめる。npm run build のあとに：npm run e2e
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const port = 4198;
const srv = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) {
  try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await chromium.launch();
const ok = (m) => console.log('OK', m);
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`http://localhost:${port}/?fresh=1&seed=5&lang=ja`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => { __game.pause(); __game.step(1); });

  // ドラッグで画面が動く（離すと列にそろう）
  const x0 = await page.evaluate(() => __game.camera.x);
  await page.mouse.move(300, 400); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(300 + i * 25, 400, { steps: 1 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  const x1 = await page.evaluate(() => __game.camera.x);
  assert.ok(x1 < x0, `drag moved camera ${x0} -> ${x1}`);
  assert.equal(x1 % 390, 0, 'snapped to a column');
  ok('ドラッグ → 左の列へ移動してそろう ' + x1);

  // 真ん中へ戻して、仕込みの吹き出しをタップ → ミニゲーム → 長押しで終わる
  await page.evaluate(() => { __game.camera.x = 390; __game.camera.y = 900 - 672; });
  await page.waitForTimeout(100);
  const brew = await page.evaluate(() => { const j = __game.jobs.find((j) => j.kind === 'brew'); const a = __game.layout.find((a) => a.spec.id === 'brewhouse'); const st = a.stations[2]; return { id: j.id, x: st.x + st.w / 2 - __game.camera.x, y: st.y - 12 - __game.camera.y + 56 }; });
  await page.mouse.click(brew.x, brew.y);
  await page.waitForTimeout(100);
  // 長押し（約1秒）
  await page.mouse.move(195, 420); await page.mouse.down(); await page.waitForTimeout(1000); await page.mouse.up();
  await page.waitForTimeout(1000);
  const gone = await page.evaluate((id) => !__game.jobs.some((j) => j.id === id), brew.id);
  assert.ok(gone, 'brew job completed via minigame');
  const done = await page.evaluate(() => __game.state.stats.done);
  ok('吹き出しタップ → ミニゲーム → 長押しで完了 ' + JSON.stringify(done));

  // セーブして読み直すと続きから
  await page.evaluate(() => { __game.step(20); __game.save(); });
  const t0 = await page.evaluate(() => __game.state.time);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !!window.__game);
  const t1 = await page.evaluate(() => __game.state.time);
  assert.ok(t1 >= t0, `loaded save ${t0} -> ${t1}`);
  ok('セーブ → 読み込み ' + t1.toFixed(1) + '秒');

  // 書き出し・読み込み
  const code = await page.evaluate(() => __game.exportState());
  await page.evaluate(() => __game.reset(9));
  assert.ok(await page.evaluate((c) => __game.importState(c), code));
  ok('書き出し文字列で引っ越し');
  assert.deepEqual(errs, []);
  ok('エラーなし');
} finally {
  await browser.close();
  srv.kill();
}
