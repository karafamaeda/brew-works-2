// 入り口（試作1）：画面ループ・入力・ミニゲーム・チュートリアル・演出・セーブをつなぐ。
// 中身（core/）は DOM を使わない。ここは「見せ方」と「指」の係。
import './style.css';
import { detectLang, setLang, t } from './core/i18n.ts';
import { getMiniGame, registerMiniGame, type MiniGame } from './core/minigame.ts';
import { buy, coinsPerMin, complete, scaleUp, step, type GameEvent } from './core/model.ts';
import { makeRng } from './core/rng.ts';
import { exportString, importString, loadFrom, saveTo, SAVE_KEY } from './core/save.ts';
import { simulate, type SimOpts } from './core/sim.ts';
import { createState, type GameState, type Grade, type Job } from './core/state.ts';
import { tutAllows, tutDone, tutLine, tutLocked, tutStep, tutUi } from './core/tutorial.ts';
import { BASE_RECIPE, INGREDIENTS, STYLES, styleById } from './data/tuning.ts';
import type { StringKey } from './data/strings.ts';
import { attachPointer, type GameInput } from './input/pointer.ts';
import { focusOn, makeCamera, panBy, snapColumn, updateCam } from './view/camera.ts';
import {
  BOTTOM, FRIDGE, H, KETTLE, TOP, VIEW_H, W, WASHER, WORLD_H, WORLD_W, crateCounts, drawEdgeArrows, drawWorld, jobAnchor, makeWorldFx,
  MATERIALS, seatPos, styleColor, tankPos, tapPos, type Hit,
} from './view/world.ts';
import {
  barRect, cardById, drawBar, drawCardDrop, drawCombo, drawDiscover, drawGoals, drawGuide, drawHud, drawRecipe, drawSettings, drawShop,
  drawSpot, drawToast, drawUpgrade, drawZukan,
} from './view/ui.ts';
import { combineGrades, makeProtoRun, type ProtoRun } from './minigames/proto.ts';
import { C, Fx } from './proto/minigames/draw.ts';
import { setMuted, sfx, unlock } from './proto/minigames/sfx.ts';
import { mill } from './proto/minigames/games/mill.ts';
import { hops } from './proto/minigames/games/hops.ts';
import { racking } from './proto/minigames/games/racking.ts';
import { kegFill } from './proto/minigames/games/kegfill.ts';
import { kegWash } from './proto/minigames/games/kegwash.ts';
import { forceGlass, pour, POUR_GLASSES, type Glass } from './proto/minigames/games/pour.ts';

const SIM_DT = 0.1; // 中身は 1/10 秒きざみ（描画の速さに左右されない）
const AUTOSAVE_SEC = 10;
const params = new URLSearchParams(location.search);

// ---------- 画面 ----------
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const g = canvas.getContext('2d')!;
const dpr = Math.min(3, devicePixelRatio || 1);
canvas.width = W * dpr;
canvas.height = H * dpr;

// ---------- 保存先（埋め込み表示などで localStorage が使えないときはメモリ） ----------
const mem = new Map<string, string>();
const store = (() => {
  try { localStorage.setItem('bw2.test', '1'); localStorage.removeItem('bw2.test'); return localStorage; } catch {
    return { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  }
})();

// ---------- 状態 ----------
function freshState(seed = Number(params.get('seed') ?? Date.now() % 1e9), skip = params.has('skiptut')): GameState {
  return createState(seed, (params.get('lang') as 'ja' | 'en') ?? detectLang(navigator.languages), skip);
}
let s: GameState = (params.has('fresh') ? null : loadFrom(store)?.state) ?? freshState();
if (params.get('lang') === 'ja' || params.get('lang') === 'en') s.settings.lang = params.get('lang') as 'ja' | 'en';
setLang(s.settings.lang);
setMuted(!s.settings.sound);

const cam = makeCamera(W, VIEW_H, WORLD_W, WORLD_H);
cam.minY = -70; // 店の上に屋根のぶん。吹き出しの下にお客さんが見える
cam.x = W; // 真ん中の列
cam.y = WORLD_H - VIEW_H; // いちばん下（材料〜ブリューハウス）
const ingGroup = (id: string) => INGREDIENTS.find((i) => i.id === id)?.group ?? 'malt';

// ---------- 演出 ----------
const fx = new Fx(); // 画面座標：コインが上の帯へ飛ぶ・文字が跳ねる
fx.coinTarget = { x: 30, y: 28 };
const wfx = makeWorldFx(); // ワールド座標：ケグが飛ぶ・飲む・工事
let coinShown = s.coins, coinBump = 0;
fx.onCoin = () => { coinBump = 0.25; };
let toast = { text: '', until: 0 };
const showToast = (text: string, sec = 1.8) => (toast = { text, until: clock + sec });
let say: { key: StringKey; until: number } | null = null; // 醸造長の一言（チュートリアルの台本より優先）
const sayNow = (key: StringKey, sec = 3) => (say = { key, until: clock + sec });
let discover: { style: string; bonus: number; k: number; big: boolean }[] = [];
let drops: { title: string; k: number }[] = [];
let hudIn = tutAllows(s, 'hud') ? 1 : 0, barIn = tutAllows(s, 'bar') ? 1 : 0;
let clock = 0; // 画面の時計（秒）

// ---------- パネル ----------
type Sheet = null | 'recipe' | 'shop' | 'upgrade' | 'zukan' | 'settings';
let sheet: Sheet = null;
let recipePick: string[] = [...BASE_RECIPE];
let pendingBrew: Job | null = null;
let goalsOpen = false;

// ---------- ミニゲーム ----------
// 本編の作業 → 試作のミニゲーム（仕込みはミル・糖化・煮沸の3つ続けて、冷却は自動）
const TITLES: Record<string, StringKey> = { mill: 'mg.mill', mash: 'mg.mash', hops: 'mg.hops', racking: 'mg.racking', kegfill: 'mg.kegfill', kegwash: 'mg.kegwash', pour: 'mg.pour' };
const step1 = (game: typeof mill) => ({ game, title: t(TITLES[game.id]) });
const TUT_LINE: Record<string, StringKey[]> = {
  mill: ['tut.s03.1'], mash: ['tut.s04.1', 'tut.s04.2'], hops: ['tut.s05.1', 'tut.s05.2'], racking: ['tut.s07.1', 'tut.s07.2'],
  kegfill: ['tut.s08.1'], pour: ['tut.s09.1'], kegwash: ['tut.s10.2'],
};
const tutSeen = new Set<string>();
let judgeSay: { key: StringKey; until: number } | null = null;

function guideFor(run: () => ProtoRun, first: boolean) {
  let startedAt = 0, id = '';
  return () => {
    if (judgeSay && clock < judgeSay.until) return t(judgeSay.key);
    if (tutDone(s) || !first) return null;
    const cur = run().current();
    if (cur !== id) { id = cur; startedAt = clock; }
    const lines = TUT_LINE[cur];
    if (!lines) return null;
    return t(lines[Math.min(lines.length - 1, Math.floor((clock - startedAt) / 2.6))]);
  };
}

function makeRun(kind: Job['kind'], job: Job): ProtoRun {
  let r: ProtoRun;
  const guide = guideFor(() => r, !tutSeen.has(kind));
  switch (kind) {
    case 'brew': r = makeProtoRun([step1(hops)], { guide, after: { text: t('mg.cooling'), sec: 1.2 } }); break; // ホップだけ（任意）
    case 'rack': r = makeProtoRun([step1(racking)], { guide }); break;
    case 'keg': r = makeProtoRun([step1(kegFill)], { guide }); break;
    case 'wash': r = makeProtoRun([step1(kegWash)], { guide }); break;
    case 'pour': default: forceGlass(glassFor(job.style ?? 'pale_ale')); r = makeProtoRun([step1(pour)], { guide }); break;
  }
  r.onGrade = (gr: Grade) => {
    if (!tutDone(s) && s.tut.judged < 3) { s.tut.judged++; judgeSay = { key: `tut.judge.${gr}` as StringKey, until: clock + 1.6 }; }
  };
  return r;
}

/** 注文のスタイル → グラス（ミニゲーム試作の6種から。泡の量はスタイルで決まる） */
function glassFor(style: string): Glass {
  const st = styleById(style);
  const pint = POUR_GLASSES[2];
  const name = t(`style.${style}` as StringKey);
  if (style === 'amber_ale') return { ...POUR_GLASSES[4], order: `${name}ひとつ！`, beer: st!.color };
  return { ...pint, beer: st?.color ?? '#c9a060', order: `${name}ください`, foam: st?.foam ?? 'finger' };
}

for (const k of ['brew', 'rack', 'keg', 'pour', 'wash'] as const) registerMiniGame(k, () => makeRun(k, curJob!));
let curJob: Job | null = null;
let mg: { game: ProtoRun; job: Job; recipe?: string[] } | null = null;
const MG_BOX = { x: 0, y: 0, w: W, h: H };
const uiRng = makeRng(s.seed ^ 0x1234);

function startJob(j: Job) {
  if (j.kind === 'brew') {
    pendingBrew = j;
    recipePick = [...BASE_RECIPE];
    sheet = 'recipe';
    sfx.tap();
    return;
  }
  openMini(j);
}
/** ミニゲームは「たまに・任意」（2026-12-16 オーナー決定）。ふだんの仕事はタップ1回で終わる。 */
function quickDone(j: Job, recipe?: string[]) {
  const a = toScreen(jobAnchor(s, j));
  sfx.clink();
  fx.burst(a.x, a.y, 10, [C.yel, '#fff'], { kind: 'star', speed: 220, size: 6, g: 300 });
  handle(complete(s, j.id, 'good', { recipe, parts: j.kind === 'brew' ? ['good'] : undefined }));
}
function openMini(j: Job, recipe?: string[], challenge = false) {
  if (!challenge) { quickDone(j, recipe); return; }
  curJob = j;
  const f = getMiniGame(j.kind);
  if (!f) return;
  const game = f() as ProtoRun;
  game.start({ rng: uiRng, t, sfx: () => {} });
  mg = { game, job: j, recipe };
  tutSeen.add(j.kind);
}

// ---------- 入力 ----------
let hits: Hit[] = [];
const hitAt = (x: number, y: number) => [...hits].reverse().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
let downOnUi = false;

function onInput(e: GameInput) {
  if (e.kind === 'down') unlock();
  if (mg) { (mg.game as MiniGame).onInput(e); return; }
  if (sheet || discover.length) { if (e.kind === 'tap') { const h = hitAt(e.x, e.y); if (h) { sfx.tap(); h.tap(); } else if (sheet && sheet !== 'recipe') closeSheet(); } return; }
  switch (e.kind) {
    case 'down': downOnUi = e.y < TOP || e.y > H - BOTTOM; break;
    case 'tap': {
      const h = hitAt(e.x, e.y);
      if (h) h.tap();
      else if (say && clock < say.until) say = null; // ひとことはタップで消える
      else if (!tutDone(s)) handle(tutUi(s, 'next')); // タップで次の説明へ
      break;
    }
    case 'drag': if (!downOnUi) panBy(cam, tutAllows(s, 'scrollH') ? e.dx : 0, tutAllows(s, 'scrollV') ? e.dy : 0); break;
    case 'drag-end':
      if (downOnUi) break;
      cam.vy = tutAllows(s, 'scrollV') ? -e.vy * 1000 : 0;
      if (tutAllows(s, 'scrollH')) { cam.vx = -e.vx * 1000; snapColumn(cam); } else cam.tx = W;
      break;
    case 'wheel': panBy(cam, tutAllows(s, 'scrollH') ? -e.dx : 0, tutAllows(s, 'scrollV') ? -e.dy : 0); if (!tutAllows(s, 'scrollH')) cam.x = W; break;
  }
}
attachPointer(canvas, W, H, onInput);
addEventListener('keydown', (e) => {
  if (!tutAllows(s, 'scrollH')) return;
  if (e.key === 'ArrowLeft') cam.tx = Math.max(0, cam.x - W);
  if (e.key === 'ArrowRight') cam.tx = Math.min(WORLD_W - W, cam.x + W);
});

function closeSheet() {
  if (sheet === 'zukan') handle(tutUi(s, 'zukan_closed'));
  if (sheet === 'recipe') pendingBrew = null;
  sheet = null;
}

function onButton(id: string) {
  sfx.tap();
  if (id === 'settings') sheet = 'settings';
  else if (id === 'zukan') { sheet = 'zukan'; s.newCards = 0; }
  else if (id === 'upgrade') sheet = 'upgrade';
  else if (id === 'staff') showToast(t('toast.locked'));
}
function onArea(id: string) {
  if (id === 'materials' && tutAllows(s, 'buy')) { sfx.tap(); sheet = 'shop'; }
}

function onSetting(id: string) {
  if (id === 'lang') { s.settings.lang = s.settings.lang === 'ja' ? 'en' : 'ja'; setLang(s.settings.lang); }
  if (id === 'easy') s.settings.easy = !s.settings.easy;
  if (id === 'sound') { s.settings.sound = !s.settings.sound; setMuted(!s.settings.sound); }
  if (id === 'skip') { handle(tutUi(s, 'skip')); hudIn = barIn = 1; sheet = null; }
  if (id === 'reset') { s = freshState(Date.now() % 1e9, false); setLang(s.settings.lang); mg = null; sheet = null; hudIn = barIn = 0; coinShown = 0; cam.x = W; cam.y = WORLD_H - VIEW_H; discover = []; }
  if (id === 'close') sheet = null;
  save();
}

// ---------- できごと → 演出 ----------
const toScreen = (p: { x: number; y: number }) => ({ x: p.x - cam.x, y: p.y - cam.y + TOP });
let lastStep = s.tut.step;

function handle(evs: GameEvent[]) {
  for (const e of evs) {
    switch (e.type) {
      case 'done': {
        if (e.job.kind === 'pour') {
          const p = toScreen(seatPos(e.job.slot, s.counts.seats));
          if (e.coins) { fx.coinsFly(p.x, p.y - 40, e.grade === 'perfect' ? 8 : 4, e.coins); fx.pop('+' + e.coins.toLocaleString(), p.x, p.y - 70, 24, C.yel, 1.1, 40); }
          wfx.drinking.push({ seat: e.job.slot, t: 2.6, color: styleColor(e.job.style ?? 'pale_ale') });
          sfx.clink();
        }
        break;
      }
      case 'expired': {
        const p = toScreen(jobAnchor(s, e.job));
        fx.pop(e.job.kind === 'pour' ? '…' : 'ミス', p.x, p.y, 26, '#b9c6cf', 1, 20);
        break;
      }
      case 'kegged': {
        const a = tankPos(e.slot, s.tanks.length);
        wfx.flyers.push({ x0: a.x, y0: a.y + 30, x1: FRIDGE.x, y1: FRIDGE.y - 20, t: 0, dur: 0.8, color: styleColor(e.style) });
        if (!tutDone(s)) focusOn(cam, W + 195, 150 + VIEW_H / 2 - 100);
        break;
      }
      case 'tapped': {
        const b = tapPos(e.tap, s.taps.length);
        wfx.flyers.push({ x0: FRIDGE.x, y0: FRIDGE.y - 20, x1: b.x, y1: b.y + 160, t: -0.7, dur: 0.7, color: styleColor(e.style) });
        break;
      }
      case 'kegReturn':
        wfx.flyers.push({ x0: W + 195, y0: 240, x1: WASHER.x - 140, y1: WASHER.y + 20, t: 0, dur: 1.2, color: '#8a7a5a' });
        break;
      case 'discover':
        discover.push({ style: e.style, bonus: e.bonus, k: 0, big: e.style !== 'pale_ale' });
        sfx.card();
        if (e.bonus) setTimeout(() => fx.coinsFly(W / 2, H / 2, 14, e.bonus), 600);
        break;
      case 'unnamed': showToast(t('discover.unnamed'), 2.4); break;
      case 'near': showToast(t('discover.near')); if (!tutDone(s)) sayNow('tut.s12.2'); break;
      case 'card': { const c = cardById(e.id); if (c) drops.push({ title: c.title, k: 0 }); break; }
      case 'tip': sayNow(e.key as StringKey, 4); break;
      case 'bought': sfx.perfect(); fx.burst(W / 2, H - 160, 20, [C.yel, '#fff'], { kind: 'star', speed: 300, size: 8, g: 300 }); break;
      case 'scaleUp':
        wfx.build = 2.6;
        focusOn(cam, W + 195, WORLD_H / 2);
        setTimeout(() => {
          fx.flash('#fff8d8', 0.3); sfx.perfect(); fx.shake(8, 0.4);
          fx.pop(t('scale.done', { n: e.lv, name: t('scale.nano') }), W / 2, H / 2 - 40, 30, C.yel, 2.6, 40);
          fx.pop(t('scale.after'), W / 2, H / 2 + 10, 16, '#fff', 2.6, 30);
          fx.burst(W / 2, H / 2, 60, [C.yel, C.red, C.hop, C.blue, '#fff'], { kind: 'square', speed: 600, size: 10, g: 500, life: 1.6 });
        }, 2400);
        break;
    }
  }
  if (s.tut.step !== lastStep) onTutStep();
}

function onTutStep() {
  lastStep = s.tut.step;
  const st = tutStep(s);
  if (st?.focus) focusArea(st.focus);
  if (s.tut.step === 'wash1') { /* 左へのスクロールは自分で（矢印でもよい） */ }
  if (s.tut.step === 'zukan') sfx.card();
}

function focusArea(id: string) {
  const ys: Record<string, number> = { shop: 0, fridge: 300, fermenter: 450, brewhouse: 600, materials: 750 };
  const y = ys[id];
  if (y === undefined) return;
  cam.tx = W;
  cam.ty = id === 'shop' ? -70 : Math.max(0, Math.min(WORLD_H - VIEW_H, y + 75 - VIEW_H / 2));
}

// ---------- セーブ ----------
function save() { return saveTo(store, s, Date.now()); }
setInterval(save, AUTOSAVE_SEC * 1000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());

// ---------- ループ ----------
let paused = false;
let acc = 0, last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += dt;
  if (!paused) {
    acc = Math.min(acc + dt, 5);
    while (acc >= SIM_DT) { handle(step(s, SIM_DT)); acc -= SIM_DT; }
  }
  updateCam(cam, dt);
  if (!tutAllows(s, 'scrollH') && cam.tx === null) cam.x = W;
  // スクロールで店を見た（チュートリアル S06）
  if (cam.y < 120) handle(tutUi(s, 'saw_shop'));
  if (mg) {
    mg.game.update(dt);
    const r = mg.game.done();
    if (mg.game.cancelled()) mg = null;
    else if (r) {
      const parts = mg.job.kind === 'brew' ? [...mg.game.parts] : undefined;
      const grade = parts ? combineGrades(parts) : r;
      const job = mg.job, recipe = mg.recipe;
      mg = null;
      handle(complete(s, job.id, grade, { recipe, parts }));
    } else if (!s.jobs.some((j) => j.id === mg!.job.id)) mg = null; // 時間切れ（お客さんが帰った）
  }
  fx.update(dt);
  for (const f of wfx.flyers) f.t += dt;
  wfx.flyers = wfx.flyers.filter((f) => f.t < f.dur);
  for (const d of wfx.drinking) d.t -= dt;
  wfx.drinking = wfx.drinking.filter((d) => d.t > 0);
  if (wfx.build > 0) wfx.build -= dt;
  for (const d of drops) d.k += dt / 1.6;
  drops = drops.filter((d) => d.k < 1);
  if (discover[0]) discover[0].k += dt;
  coinShown += (s.coins - coinShown) * Math.min(1, dt * 6);
  if (Math.abs(s.coins - coinShown) < 1) coinShown = s.coins;
  if (coinBump > 0) coinBump -= dt;
  hudIn = tutAllows(s, 'hud') ? Math.min(1, hudIn + dt * 3) : 0;
  barIn = tutAllows(s, 'bar') ? Math.min(1, barIn + dt * 3) : 0;
  render();
  requestAnimationFrame(frame);
}

function spotRect(): { x: number; y: number; w: number; h: number } | null {
  const st = tutStep(s);
  if (!st?.spot || tutDone(s)) return null;
  if (st.spot.startsWith('job:')) {
    const kind = st.spot.slice(4);
    const j = s.jobs.find((x) => x.kind === kind);
    if (!j) return null;
    const p = toScreen(jobAnchor(s, j));
    if (p.y < TOP || p.y > H - BOTTOM) return null;
    return { x: p.x - 40, y: p.y - 36, w: 80, h: 44 };
  }
  if (st.spot === 'area:materials') { const p = toScreen(MATERIALS); return { x: p.x, y: p.y, w: MATERIALS.w, h: MATERIALS.h }; }
  if (st.spot === 'bar:zukan' && barIn >= 1) return barRect(2);
  return null;
}

function render() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const h: Hit[] = [];
  g.fillStyle = '#3b2a20'; g.fillRect(0, 0, W, H);
  const [ox, oy] = fx.offset();
  g.save(); g.translate(ox, oy);
  const wf = { g, s, cam, now: clock, hits: h, wfx, onJob: startJob, onFocus: (x: number, y: number) => { if (!tutAllows(s, 'scrollV')) return; focusOn(cam, x, y); }, onArea };
  drawWorld(wf, crateCounts(s, ingGroup));
  drawEdgeArrows(wf);
  g.restore();
  // 光らせる（S02〜S10 前半）
  const spot = spotRect();
  if (spot && !mg && !sheet && !discover.length) {
    drawSpot(g, spot, clock);
  }
  if (spot && tutLocked(s) && !mg && !sheet && !discover.length) {
    // 前半だけ：光らせた所しか押せない
    const keep = h.filter((x) => x.x < spot.x + spot.w + 10 && x.x + x.w > spot.x - 10 && x.y < spot.y + spot.h + 10 && x.y + x.h > spot.y - 10);
    h.length = 0; h.push(...keep);
  }
  drawHud(g, s, coinsPerMin(s), coinShown, Math.max(0, coinBump), hudIn);
  if (tutDone(s) && !mg) drawGoals(g, s, h, goalsOpen, () => (goalsOpen = !goalsOpen));
  drawCombo(g, s, tutDone(s) ? TOP + 42 : TOP + 8);
  drawBar(g, s, h, barIn, Math.round(cam.x / W), onButton);
  // 醸造長のひとこと（上。指で隠れない）
  if (!mg && !sheet) {
    const key = say && clock < say.until ? say.key : judgeSay && clock < judgeSay.until ? judgeSay.key : tutLine(s);
    if (key) drawGuide(g, t(key), key.includes('.c1'), 1, tutDone(s) ? (goalsOpen ? 140 : 38) : 0);
  }
  fx.draw(g);
  for (const d of drops) drawCardDrop(g, d.title, d.k, barIn > 0);
  if (sheet === 'recipe') drawRecipe(g, s, h, recipePick, {
    toggle: (id) => { recipePick = recipePick.includes(id) ? recipePick.filter((x) => x !== id) : [...recipePick, id]; },
    go: () => { const j = pendingBrew; sheet = null; pendingBrew = null; if (j && s.jobs.includes(j)) openMini(j, [...recipePick]); },
    hops: () => { const j = pendingBrew; sheet = null; pendingBrew = null; if (j && s.jobs.includes(j)) openMini(j, [...recipePick], true); },
    close: closeSheet,
  });
  if (sheet === 'shop') drawShop(g, s, h, { buy: (id) => { handle(buy(s, id)); sheet = null; save(); }, close: closeSheet });
  if (sheet === 'upgrade') drawUpgrade(g, s, h, { scaleUp: () => { sheet = null; handle(scaleUp(s)); save(); }, close: closeSheet });
  if (sheet === 'zukan') drawZukan(g, s, h, closeSheet);
  if (sheet === 'settings') drawSettings(g, s, h, onSetting);
  if (discover[0] && !mg) {
    const d = discover[0];
    drawDiscover(g, d.style, d.bonus, d.k, d.big, h, () => {
      discover.shift();
      if (d.style === 'pale_ale') sayNow('tut.s07.3', 3);
      if (d.style === 'amber_ale' && !tutDone(s)) sayNow('tut.s14.1', 2.5);
    }, clock);
  }
  if (mg) (mg.game as MiniGame).render(g, MG_BOX);
  drawToast(g, toast.text, (toast.until - clock) * 3);
  fx.drawFlash(g);
  hits = mg ? [] : (sheet || discover.length) ? h.filter((x) => /^(pick|recipe|buy|shop|up|zukan|set|discover):/.test(x.id)) : h;
  void KETTLE; void STYLES;
}
requestAnimationFrame(frame);
onTutStep();

// ---------- 自動プレイ・テスト用の口（window.__game） ----------
declare global { interface Window { __game: unknown } }
window.__game = {
  get state() { return s; },
  get jobs() { return s.jobs; },
  get camera() { return cam; },
  get sheet() { return sheet; },
  get minigame() { return mg ? mg.game.current() : null; },
  closeMini() { mg = null; },
  get hits() { return hits.map((x) => ({ id: x.id, x: x.x + x.w / 2, y: x.y + x.h / 2 })); },
  step(sec: number) { for (let t2 = 0; t2 < sec; t2 += SIM_DT) handle(step(s, SIM_DT)); },
  simulate(sec: number, o?: SimOpts) { return simulate(s, sec, o); },
  complete(jobId: number, grade: Grade, recipe?: string[]) { handle(complete(s, jobId, grade, { recipe })); },
  startJob(jobId: number) { const j = s.jobs.find((x) => x.id === jobId); if (j) startJob(j); return !!j; },
  tut(what: 'saw_shop' | 'zukan_closed' | 'skip') { handle(tutUi(s, what)); },
  buy(id: string) { handle(buy(s, id)); },
  scaleUp() { handle(scaleUp(s)); },
  open(sh: Sheet) { sheet = sh; },
  closeDiscover() { discover = []; },
  pause(p = true) { paused = p; },
  focus(id: string) { focusArea(id); if (cam.ty !== null) { cam.y = cam.ty; cam.ty = null; } if (cam.tx !== null) { cam.x = cam.tx; cam.tx = null; } },
  setLang(l: 'ja' | 'en') { s.settings.lang = l; setLang(l); },
  setEasy(on: boolean) { s.settings.easy = on; },
  save,
  load() { const f = loadFrom(store); if (f) { s = f.state; setLang(s.settings.lang); } return !!f; },
  reset(seed?: number, skip = false) { s = freshState(seed, skip); setLang(s.settings.lang); store.removeItem(SAVE_KEY); lastStep = s.tut.step; },
  exportState: () => exportString(s, Date.now()),
  importState(code: string) { const f = importString(code); if (f) { s = f.state; setLang(s.settings.lang); } return !!f; },
};
