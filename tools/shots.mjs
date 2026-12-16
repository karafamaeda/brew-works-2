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

const shots = [
  ['01-start', 'ja', async () => {}],
  ['02-busy', 'ja', async (p) => { await p.evaluate(() => { __game.simulate(150, { perfect: 0, react: 40 }); __game.focus('fermenter'); }); }],
  ['03-shop', 'ja', async (p) => { await p.evaluate(() => { __game.simulate(240, { perfect: 0.5, react: 6, work: 6 }); __game.focus('shop'); }); }],
  ['03b-arrows', 'ja', async (p) => { await p.evaluate(() => { __game.simulate(240, { perfect: 0.5, react: 6, work: 6 }); __game.focus('materials'); }); }],
  ['04-left', 'ja', async (p) => { await p.evaluate(() => { __game.camera.x = 0; }); }],
  ['05-right', 'ja', async (p) => { await p.evaluate(() => { __game.camera.x = 780; __game.camera.y = 0; }); }],
  ['06-minigame', 'ja', async (p) => { await p.evaluate(() => { __game.step(1); __game.startJob(__game.jobs[0].id); }); }],
  ['07-settings-en', 'en', async (p) => { await p.evaluate(() => __game.openSettings()); }],
  ['08-scale3', 'ja', async (p) => { await p.evaluate(() => { __game.setScale(3); __game.camera.x = 780; __game.camera.y = 0; }); }],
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
