// 画面のスクショを自動で撮る（10章）。npm run build のあとに：npm run shots
// vite preview を立てて、390×800 で場面ごとに撮る。出力：docs/dev/shots/
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT = 'docs/dev/shots';
mkdirSync(OUT, { recursive: true });
const port = 4199;
const srv = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) {
  try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 200));
}

const B = ['base_malt', 'bitter_hop', 'ale_yeast'];
const job = (k) => `__game.jobs.find((j) => j.kind === '${k}')?.id`;
const shots = [
  ['01-start', 'ja', async (p) => { await p.waitForTimeout(5500); }],
  ['02-recipe', 'ja', async (p) => { await p.evaluate(() => __game.step(6)); await p.evaluate(`__game.startJob(${job('brew')})`); }],
  ['03-mill', 'ja', async (p) => { await p.evaluate(() => __game.step(6)); await p.evaluate(`__game.startJob(${job('brew')})`); await p.waitForTimeout(300); const h = await p.evaluate(() => __game.hits.find((x) => x.id === 'recipe:go')); await p.mouse.click(h.x, h.y); }],
  ['04-shop-taproom', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.found = ['pale_ale', 'amber_ale']; __game.state.taps = [{ style: 'pale_ale', left: 14, q: 0.8 }, { style: 'amber_ale', left: 6, q: 0.8 }]; __game.step(40); __game.focus('shop'); }); }],
  ['05-discover', 'ja', async (p) => { await p.evaluate((B) => { __game.step(6); __game.complete(__game.jobs.find((j) => j.kind === 'brew').id, 'good', B); __game.step(16); __game.complete(__game.jobs.find((j) => j.kind === 'rack').id, 'perfect'); }, B); await p.waitForTimeout(1500); }],
  ['06-pour', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.taps = [{ style: 'amber_ale', left: 14, q: 0.8 }, null]; __game.step(20); }); await p.evaluate(`__game.startJob(${job('pour')})`); }],
  ['07-kegwash', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.kegsDirty = 3; __game.step(1); __game.camera.x = 0; __game.camera.y = 300; }); }],
  ['08-zukan', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.found = ['pale_ale', 'amber_ale']; __game.open('zukan'); }); }],
  ['09-upgrade', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.found = ['pale_ale', 'amber_ale']; __game.state.coins = 120000; __game.open('upgrade'); }); }],
  ['10-scale2', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.state.found = ['pale_ale', 'amber_ale']; __game.state.coins = 120000; __game.scaleUp(); }); await p.waitForTimeout(4500); await p.evaluate(() => __game.focus('fermenter')); }],
  ['11-right', 'ja', async (p) => { await p.evaluate(() => { __game.tut('skip'); __game.camera.x = 780; __game.camera.y = 0; }); }],
  ['12-settings-en', 'en', async (p) => { await p.evaluate(() => __game.open('settings')); }],
];

const browser = await chromium.launch();
try {
  for (const [name, lang, prep] of shots) {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://localhost:${port}/?fresh=1&seed=7&lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => __game.pause());
    await prep(page);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    if (errs.length) console.error(name, errs);
    console.log('撮影', name);
    await page.close();
  }
} finally {
  await browser.close();
  srv.kill();
}
