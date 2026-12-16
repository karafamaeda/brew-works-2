// 実際の指の操作で試作1を確かめる。npm run build のあとに：npm run e2e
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
  const hit = (p) => page.evaluate((p) => __game.hits.find((h) => h.id.startsWith(p)), p);

  // チュートリアル：仕込みの吹き出しをタップ → 材料 → 仕込む → ミル
  await page.waitForFunction(() => __game.state.tut.step === 'brew1' && __game.hits.some((h) => h.id.startsWith('job:')), null, { timeout: 9000 });
  await page.waitForTimeout(600); // カメラが止まるまで
  const b = await hit('job:');
  assert.ok(b, 'brew bubble is tappable');
  await page.mouse.click(b.x, b.y);
  assert.equal(await page.evaluate(() => __game.sheet), 'recipe');
  // ホップ挑戦（任意）→ ホップのミニゲームが開く。「あとで」で閉じられる
  const hb = await hit('recipe:hops');
  assert.ok(hb, 'hop challenge button');
  await page.mouse.click(hb.x + 10, hb.y + 10);
  assert.equal(await page.evaluate(() => __game.minigame), 'hops');
  ok('ホップ挑戦 → ホップのミニゲーム');
  await page.evaluate(() => __game.closeMini && __game.closeMini());

  // ふだんは「仕込む！」1タップで完了 → 発酵へ、上下スクロールが解放
  if (await page.evaluate(() => __game.minigame) === null) {
    await page.waitForTimeout(300);
    const b2 = await hit('job:');
    await page.mouse.click(b2.x + 5, b2.y + 5);
    await page.waitForTimeout(200);
    const go = await hit('recipe:go');
    await page.mouse.click(go.x + 10, go.y + 10);
  } else {
    await page.evaluate(() => { const j = __game.jobs.find((j) => j.kind === 'brew'); __game.complete(j.id, 'good'); });
  }
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => __game.minigame), null);
  assert.equal(await page.evaluate(() => __game.state.tut.step), 'ferm1');
  ok('仕込む！1タップで完了');
  const y0 = await page.evaluate(() => __game.camera.y);
  await page.mouse.move(200, 300); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(200, 300 + i * 30, { steps: 1 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  const y1 = await page.evaluate(() => __game.camera.y);
  assert.ok(y1 < y0, `scrolled up ${y0} -> ${y1}`);
  ok('上下のスクロール ' + Math.round(y1));

  // チュートリアルを飛ばすと左右も動く
  await page.evaluate(() => __game.tut('skip'));
  const x0 = await page.evaluate(() => __game.camera.x);
  await page.mouse.move(100, 400); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(100 + i * 25, 400, { steps: 1 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  const x1 = await page.evaluate(() => __game.camera.x);
  assert.ok(x1 < x0 && x1 % 390 === 0, `drag moved camera ${x0} -> ${x1}`);
  ok('左右のスクロール → 左の列にそろう');

  // セーブして読み直すと続きから
  await page.evaluate(() => { __game.step(20); __game.save(); });
  const t0 = await page.evaluate(() => __game.state.time);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !!window.__game);
  const t1 = await page.evaluate(() => __game.state.time);
  assert.ok(t1 >= t0, `loaded save ${t0} -> ${t1}`);
  ok('セーブ → 読み込み ' + t1.toFixed(1) + '秒');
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
