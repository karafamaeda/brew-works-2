// 入り口：画面ループ・入力・セーブ・自動プレイの口（window.__game）をつなぐ。
import './style.css';
import { bakeSvg } from './art/bake.ts';
import { PART_SVGS } from './art/parts.ts';
import { detectLang, setLang, t } from './core/i18n.ts';
import { computeLayout, worldSize } from './core/layout.ts';
import { getMiniGame, miniGameIds, registerMiniGame, type MiniGame } from './core/minigame.ts';
import { coinsPerMin, complete, step } from './core/model.ts';
import { makeRng } from './core/rng.ts';
import { exportString, importString, loadFrom, saveTo, SAVE_KEY } from './core/save.ts';
import { simulate, type SimOpts } from './core/sim.ts';
import { createState, type GameState, type Grade, type Job } from './core/state.ts';
import { AREAS } from './data/layout.ts';
import type { StringKey } from './data/strings.ts';
import { attachPointer, type GameInput } from './input/pointer.ts';
import { makeHold } from './minigames/hold.ts';
import { fling, focusOn, makeCamera, panBy, snapColumn, updateCam } from './view/camera.ts';
import { drawFrame, drawSettings, drawToast, H, TOP, VIEW_H, W, type Hit } from './view/render.ts';

const SIM_DT = 0.1; // 中身は 1/10 秒きざみで進める（描画の速さに左右されない）
const AUTOSAVE_SEC = 10;
const params = new URLSearchParams(location.search);

// ---------- 画面 ----------
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const g = canvas.getContext('2d')!;
const dpr = Math.min(3, devicePixelRatio || 1);
canvas.width = W * dpr;
canvas.height = H * dpr;
g.scale(dpr, dpr);

// ---------- 状態 ----------
function freshState(seed = Number(params.get('seed') ?? Date.now() % 1e9)): GameState {
  return createState(seed, (params.get('lang') as 'ja' | 'en') ?? detectLang(navigator.languages));
}
let s: GameState = (params.has('fresh') ? null : loadFrom(localStorage)?.state) ?? freshState();
if (params.get('lang') === 'ja' || params.get('lang') === 'en') s.settings.lang = params.get('lang') as 'ja' | 'en';
setLang(s.settings.lang);

const world = worldSize();
const cam = makeCamera(W, VIEW_H, world.w, world.h);
cam.x = W; // 真ん中の列から
cam.y = world.h - VIEW_H; // 一番下（材料）から見る
let areas = computeLayout(s.scale, s.counts);
const relayout = () => (areas = computeLayout(s.scale, s.counts));

// ---------- 絵（SVG → 一度だけ Canvas に焼く） ----------
const parts = new Map<string, CanvasImageSource>();
await Promise.all(Object.entries(PART_SVGS).map(async ([k, svg]) => parts.set(k, await bakeSvg(k, svg, 100, 100, dpr))));

// ---------- ミニゲーム ----------
for (const k of ['brew', 'keg', 'pour', 'wash'] as const) registerMiniGame(k, () => makeHold(t(`job.${k}` as StringKey)));
let mg: { game: MiniGame; job: Job } | null = null;
const MG_BOX = { x: 0, y: TOP, w: W, h: VIEW_H };
const uiRng = makeRng(s.seed ^ 0x1234);

function startJob(j: Job) {
  const f = getMiniGame(j.kind);
  if (!f) return;
  const game = f();
  game.start({ rng: uiRng, t, sfx: () => {} });
  mg = { game, job: j };
}

// ---------- 小さなお知らせ ----------
let toast = { text: '', until: 0 };
const showToast = (key: StringKey, vars?: Record<string, string | number>) => (toast = { text: t(key, vars), until: performance.now() + 1600 });

// ---------- 入力 ----------
let hits: Hit[] = [];
let settingsOpen = false;
const hitAt = (x: number, y: number) => [...hits].reverse().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);

function onInput(e: GameInput) {
  if (mg) {
    const { x, y } = e as { x: number; y: number };
    mg.game.onInput({ ...e, x: x - MG_BOX.x, y: y - MG_BOX.y } as GameInput);
    return;
  }
  if (settingsOpen) {
    if (e.kind === 'tap') hitAt(e.x, e.y)?.tap();
    return;
  }
  switch (e.kind) {
    case 'tap':
      hitAt(e.x, e.y)?.tap();
      break;
    case 'drag':
      if (e.y > TOP) panBy(cam, e.dx, e.dy);
      break;
    case 'drag-end':
      fling(cam, e.vx, 0);
      cam.vy = -e.vy * 1000;
      snapColumn(cam);
      break;
    case 'wheel':
      panBy(cam, -e.dx, -e.dy);
      break;
  }
}
attachPointer(canvas, W, H, onInput);
// PC：矢印キーで列を移る
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { cam.tx = Math.max(0, cam.x - W); }
  if (e.key === 'ArrowRight') { cam.tx = Math.min(world.w - W, cam.x + W); }
});

function onButton(id: string) {
  if (id === 'settings') settingsOpen = true;
  else showToast('toast.notYet');
}

function onSetting(id: string) {
  if (id === 'lang') { s.settings.lang = s.settings.lang === 'ja' ? 'en' : 'ja'; setLang(s.settings.lang); }
  if (id === 'easy') s.settings.easy = !s.settings.easy;
  if (id === 'reset') { s = freshState(); setLang(s.settings.lang); relayout(); mg = null; }
  if (id === 'close') settingsOpen = false;
  save();
}

// ---------- セーブ ----------
function save() {
  const ok = saveTo(localStorage, s, Date.now());
  return ok;
}
setInterval(save, AUTOSAVE_SEC * 1000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());

// ---------- ループ ----------
let paused = false;
let acc = 0, last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!paused) {
    acc = Math.min(acc + dt, 5);
    while (acc >= SIM_DT) {
      step(s, SIM_DT);
      acc -= SIM_DT;
    }
  }
  updateCam(cam, dt);
  if (mg) {
    mg.game.update(dt);
    const r = mg.game.done();
    if (r) {
      complete(s, mg.job.id, r);
      mg = null;
    } else if (!s.jobs.some((j) => j.id === mg!.job.id)) mg = null; // 時間切れで消えた
  }
  render(now);
  requestAnimationFrame(frame);
}

function render(now: number) {
  const h: Hit[] = [];
  drawFrame({
    g, s, cam, areas, parts, now, perMin: coinsPerMin(s), hits: h,
    onJob: startJob,
    onFocus: (wx, wy) => focusOn(cam, wx, wy),
    onButton,
  });
  if (mg) mg.game.render(g, MG_BOX);
  if (settingsOpen) drawSettings(g, s, h, onSetting);
  drawToast(g, toast.text, (toast.until - now) / 300);
  hits = settingsOpen ? h.filter((x) => x.id.startsWith('set:')) : h;
}
requestAnimationFrame(frame);

// ---------- 自動プレイ・テスト用の口（1 と同じく window.__game） ----------
declare global { interface Window { __game: unknown } }
window.__game = {
  get state() { return s; },
  get jobs() { return s.jobs; },
  get camera() { return cam; },
  get layout() { return areas; },
  areas: AREAS,
  /** 中身だけ sec 秒進める（描画なし） */
  step(sec: number) { for (let t2 = 0; t2 < sec; t2 += SIM_DT) step(s, SIM_DT); },
  simulate(sec: number, o?: SimOpts) { const r = simulate(s, sec, o); relayout(); return r; },
  complete(jobId: number, grade: Grade) { complete(s, jobId, grade); },
  startJob(jobId: number) { const j = s.jobs.find((x) => x.id === jobId); if (j) startJob(j); return !!j; },
  minigames: miniGameIds,
  pause(p = true) { paused = p; },
  focus(areaId: string) { const a = areas.find((x) => x.spec.id === areaId); if (a) { focusOn(cam, a.x + a.w / 2, a.y + a.h / 2); cam.x = cam.tx ?? cam.x; cam.y = cam.ty ?? cam.y; cam.tx = cam.ty = null; } },
  setScale(n: number) { s.scale = n; relayout(); },
  setLang(l: 'ja' | 'en') { s.settings.lang = l; setLang(l); },
  setEasy(on: boolean) { s.settings.easy = on; },
  openSettings(open = true) { settingsOpen = open; },
  save,
  load() { const f = loadFrom(localStorage); if (f) { s = f.state; setLang(s.settings.lang); relayout(); } return !!f; },
  reset(seed?: number) { s = freshState(seed); setLang(s.settings.lang); relayout(); localStorage.removeItem(SAVE_KEY); },
  exportState: () => exportString(s, Date.now()),
  importState(code: string) { const f = importString(code); if (f) { s = f.state; setLang(s.settings.lang); relayout(); } return !!f; },
};
