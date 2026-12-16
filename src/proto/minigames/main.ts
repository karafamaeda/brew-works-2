// ミニゲーム8種の試作。手触り（気持ちよさ）を確かめるためだけのページ。
import { W, H, C, INK, Fx, box, text, plain, room, coinIcon, rr, shape, star, type G } from './draw';
import { sfx, unlock, buzz, setMuted, muted } from './sfx';
import type { Ctx, Grade, MiniGame } from './types';
import { mill } from './games/mill';
import { mash } from './games/mash';
import { hops } from './games/hops';
import { racking } from './games/racking';
import { kegFill } from './games/kegfill';
import { kegWash } from './games/kegwash';
import { pour } from './games/pour';
import { leak } from './games/leak';
import CARDS from '../../data/knowledge-cards.json';

type Card = { id: string; group: string; title: string; body: string; unlock: string };
const ALL = CARDS as Card[];
const byId = new Map(ALL.map((c) => [c.id, c]));
// 作業場は上の帯（78）と案内（50）の下。指で隠れないよう、案内は上に置く
const OY = 50;

// ---- 調整値 ----
const RESULT_TIME = 1.25; // 判定のあと次のラウンドまで（秒）
const COIN = { perfect: 30, good: 12, miss: 2 };
const CARD_CHANCE = 0.3; // パーフェクトで知識カードが出る確率（初回は必ず）

const GAMES: MiniGame[] = [mill, mash, hops, racking, kegFill, kegWash, pour, leak];

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const g = canvas.getContext('2d')!;
const dpr = Math.min(3, devicePixelRatio || 1);
canvas.width = W * dpr; canvas.height = H * dpr;
g.scale(dpr, dpr);

type Save = { coins: number; best: Record<string, { perfect: number; combo: number }>; cards: Record<string, number>; owned: string[] };
const SAVE_KEY = 'bw2-minigame-proto';
let save: Save = { coins: 0, best: {}, cards: {}, owned: [] };
try { const s = localStorage.getItem(SAVE_KEY); if (s) save = { ...save, ...JSON.parse(s) }; } catch { /* 保存できない環境 */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* */ } };

const fx = new Fx();
let shownCoins = save.coins;
let coinBump = 0;
fx.onCoin = (v) => { shownCoins += v; coinBump = 0.25; };

type Scene = 'menu' | 'intro' | 'play' | 'result';
let scene: Scene = 'menu';
let cur: MiniGame | null = null;
let phaseT = 0;
let combo = 0, round = 0;
let card: { title: string; group: string; body: string; n: number; t: number } | null = null;
let lastGrade: Grade | null = null;
let t = 0;

const ctx: Ctx = {
  fx,
  finish(grade, note, at) {
    if (scene !== 'play' || !cur) return;
    scene = 'result'; phaseT = 0; lastGrade = grade;
    const p = at ?? { x: W / 2, y: 330 };
    const b = save.best[cur.id] ?? (save.best[cur.id] = { perfect: 0, combo: 0 });
    if (grade === 'miss') {
      combo = 0;
      sfx.miss(); buzz(60); fx.shake(6, 0.25);
      fx.pop('ミス…', p.x, p.y, 40, '#b9c6cf', 1.1, 20);
      if (note) fx.pop(note, p.x, p.y + 44, 22, '#fff', 1.1, 10);
    } else {
      combo++;
      const perfect = grade === 'perfect';
      if (perfect) {
        b.perfect++;
        sfx.perfect(); buzz([15, 40, 25]); fx.flash('#fff8d8', 0.18); fx.shake(3, 0.15);
        fx.pop('PERFECT!', p.x, p.y, 50, C.yel, 1.2, 30);
        fx.burst(p.x, p.y, 26, [C.yel, '#fff', C.hop], { speed: 420, size: 9, kind: 'star', g: 300, life: 0.9 });
        fx.ring(p.x, p.y, '#fff', 90);
      } else {
        sfx.good(); buzz(20);
        fx.pop('GOOD', p.x, p.y, 44, C.hop, 1.1, 24);
        fx.burst(p.x, p.y, 10, [C.hop, '#fff'], { speed: 260, size: 6, kind: 'star', g: 300 });
      }
      if (note) fx.pop(note, p.x, p.y + 46, 22, '#fff', 1.2, 12);
      if (combo >= 2) { setTimeout(() => sfx.combo(combo), 260); }
      b.combo = Math.max(b.combo, combo);
      // 知識カード：この作業のカードを順に。全部持っていたら、まだのカードからランダム
      if (perfect && (!save.cards[cur.id] || Math.random() < CARD_CHANCE)) {
        save.cards[cur.id] = (save.cards[cur.id] ?? 0) + 1;
        const owned = new Set(save.owned);
        let id = cur.cards.find((c) => !owned.has(c) && byId.has(c));
        if (!id) { const rest = ALL.filter((c) => !owned.has(c.id)); if (rest.length) id = rest[(Math.random() * rest.length) | 0].id; }
        const c = id ? byId.get(id) : undefined;
        if (c) {
          save.owned.push(c.id);
          setTimeout(() => { card = { title: c.title, group: c.group, body: c.body, n: save.owned.length, t: 0 }; sfx.card(); }, 600);
        }
      }
    }
    const value = Math.round(COIN[grade] * (grade === 'miss' ? 1 : 1 + Math.min(combo - 1, 9) * 0.1));
    save.coins += value; persist();
    fx.coinsFly(p.x, p.y + 10, grade === 'perfect' ? 10 : grade === 'good' ? 5 : 1, value);
  },
};

// ---- 入力 ----
function pos(e: PointerEvent): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
}
let pressed = false;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); unlock();
  canvas.setPointerCapture?.(e.pointerId);
  const [x, y] = pos(e);
  pressed = true;
  // 上の帯
  if (y < 76) {
    if (x < 60 && scene !== 'menu') { sfx.tap(); toMenu(); return; }
    if (x > 330) { setMuted(!muted); sfx.tap(); return; }
  }
  if (card && y > H - cardH) { card = null; return; }
  if (scene === 'menu') {
    const i = cardAt(x, y);
    if (i >= 0) { sfx.tap(); cur = GAMES[i]; scene = 'intro'; }
    return;
  }
  if (scene === 'intro') { sfx.tap(); startPlay(); return; }
  if (scene === 'play') cur?.down?.(x, y - OY);
});
canvas.addEventListener('pointermove', (e) => {
  if (!pressed || scene !== 'play') return;
  const [x, y] = pos(e); cur?.move?.(x, y - OY);
});
const end = (e: PointerEvent) => {
  if (!pressed) return; pressed = false;
  if (scene !== 'play') return;
  const [x, y] = pos(e); cur?.up?.(x, y - OY);
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function startPlay() { if (!cur) return; scene = 'play'; combo = 0; round = 1; lastGrade = null; cur.start(ctx); }
function toMenu() { scene = 'menu'; cur = null; card = null; buildThumbs(); }

// ---- メニュー ----
const CW = 172, CH = 140, GX = 16, GY0 = 150, GAP = 14;
function cardRect(i: number) { const col = i % 2, row = (i / 2) | 0; return { x: GX + col * (CW + GAP), y: GY0 + row * (CH + GAP) }; }
function cardAt(x: number, y: number) { for (let i = 0; i < GAMES.length; i++) { const r = cardRect(i); if (x > r.x && x < r.x + CW && y > r.y && y < r.y + CH) return i; } return -1; }
let thumbs: HTMLCanvasElement[] = [];
const dummy: Ctx = { fx: new Fx(), finish() { } };
function buildThumbs() {
  thumbs = GAMES.map((m) => {
    const c = document.createElement('canvas'); const s = 0.36;
    c.width = Math.round(CW * dpr); c.height = Math.round((CH - 34) * dpr);
    const tg = c.getContext('2d')!; tg.scale(dpr, dpr);
    tg.fillStyle = '#3b2a20'; tg.fillRect(0, 0, CW, CH);
    const cy = m.floorY - 170;
    tg.translate(CW / 2 - (W / 2) * s, (CH - 34) / 2 - cy * s);
    tg.scale(s, s);
    m.start(dummy); room(tg, m.room, 80, 720, m.floorY); m.draw(tg, 0);
    return c;
  });
}
buildThumbs();

function drawMenu() {
  g.fillStyle = '#3b2a20'; g.fillRect(0, 0, W, H);
  text(g, 'ミニゲーム試作', W / 2, 98, 30, C.yel);
  plain(g, '8種・タップして遊ぶ', W / 2, 130, 15, '#e9d8bd');
  GAMES.forEach((m, i) => {
    const r = cardRect(i);
    const pressedNow = false;
    box(g, r.x, r.y + 5, CW, CH, 16, '#1e1510', undefined, 0);
    box(g, r.x, r.y + (pressedNow ? 4 : 0), CW, CH, 16, C.cream, undefined, 4);
    g.save(); g.beginPath(); rr(g, r.x + 6, r.y + 6, CW - 12, CH - 40, 10); g.clip();
    if (thumbs[i]) g.drawImage(thumbs[i], r.x, r.y + 4, CW, CH - 34);
    g.restore();
    g.beginPath(); rr(g, r.x + 6, r.y + 6, CW - 12, CH - 40, 10); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    plain(g, `${i + 1}. ${m.name}`, r.x + 12, r.y + CH - 18, 16, INK, 'left', 900);
    const b = save.best[m.id];
    if (b && b.perfect > 0) { star(g, r.x + CW - 18, r.y + CH - 18, 11, C.yel); }
    // 指ラベル
    g.font = '900 11px system-ui'; const fw = g.measureText(m.finger).width + 14;
    box(g, r.x + CW - fw - 10, r.y + 12, fw, 20, 10, INK, undefined, 0);
    plain(g, m.finger, r.x + CW - fw / 2 - 10, r.y + 22.5, 11, '#fff', 'center', 900);
  });
  plain(g, '音が出ます（右上でオン／オフ）', W / 2, 772, 13, '#c9b79c');
}

function drawHud() {
  // 上の帯
  g.fillStyle = '#3b2a20'; g.fillRect(0, 0, W, 78);
  if (scene !== 'menu') { box(g, 10, 16, 44, 44, 12, C.cream, undefined, 3.5); text(g, '‹', 31, 36, 34, INK, 'center', '', 0); }
  const bump = coinBump > 0 ? 1 + coinBump * 0.8 : 1;
  box(g, 64, 18, 146, 40, 20, '#2a1d16', undefined, 0);
  g.save(); g.translate(86, 38); g.scale(bump, bump); coinIcon(g, 0, 0, 14); g.restore();
  fx.coinTarget = { x: 86, y: 38 - (scene === 'menu' ? 0 : OY) };
  text(g, shownCoins.toLocaleString(), 108, 39, 22, '#fff', 'left');
  if (scene === 'play' || scene === 'result') {
    box(g, 220, 18, 104, 40, 20, combo >= 2 ? C.red : '#2a1d16', undefined, 0);
    text(g, combo >= 2 ? `${combo} コンボ` : `${round}回目`, 272, 39, 17, '#fff');
  }
  box(g, 334, 16, 44, 44, 12, muted ? '#8a7a6a' : C.cream, undefined, 3.5);
  // スピーカー（線アイコン）
  g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = INK; g.beginPath(); g.moveTo(345, 33); g.lineTo(351, 33); g.lineTo(358, 27); g.lineTo(358, 45); g.lineTo(351, 39); g.lineTo(345, 39); g.closePath(); g.fill();
  if (!muted) { g.beginPath(); g.arc(359, 36, 7, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(359, 36, 12, -0.8, 0.8); g.stroke(); }
  else { g.beginPath(); g.moveTo(362, 30); g.lineTo(372, 42); g.moveTo(372, 30); g.lineTo(362, 42); g.stroke(); }
}

function drawPrompt() {
  if (!cur) return;
  g.fillStyle = '#3b2a20'; g.fillRect(0, 76, W, OY + 4);
  const str = scene === 'intro' ? 'タップではじめる' : cur.prompt();
  box(g, 14, 84, W - 28, 38, 19, C.hopS, undefined, 0);
  box(g, 14, 80, W - 28, 38, 19, C.hop, undefined, 3.5);
  text(g, str, W / 2, 99.5, 18, '#fff');
}

function drawIntro() {
  if (!cur) return;
  g.fillStyle = 'rgba(30,20,15,.55)'; g.fillRect(0, 78, W, 642);
  const x = 30, y = 200, w = W - 60, h = 300;
  box(g, x, y + 6, w, h, 22, '#1e1510', undefined, 0);
  box(g, x, y, w, h, 22, C.cream, undefined, 4);
  text(g, cur.name, W / 2, y + 44, 32, C.yel);
  const fw = 120; box(g, W / 2 - fw / 2, y + 74, fw, 30, 15, INK, undefined, 0);
  plain(g, `指：${cur.finger}`, W / 2, y + 89.5, 15, '#fff', 'center', 900);
  cur.how.forEach((l, i) => plain(g, l, W / 2, y + 134 + i * 30, 17, INK, 'center', 700));
  const pulse = 1 + Math.sin(t * 6) * 0.04;
  g.save(); g.translate(W / 2, y + h - 36); g.scale(pulse, pulse);
  box(g, -100, -22, 200, 44, 22, C.red, C.redS, 4); text(g, 'スタート', 0, 0, 20, '#fff');
  g.restore();
}

let cardH = 0;
function wrap(str: string, maxW: number, font: string) {
  g.font = font; const out: string[] = []; let line = '';
  for (const ch of str) { if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ''; } line += ch; }
  if (line) out.push(line); return out;
}
function drawCard() {
  if (!card) return;
  const x = 18, w = W - 36;
  const lines = wrap(card.body, w - 40, '700 16px system-ui');
  const h = 116 + lines.length * 25; cardH = h + 24;
  const k = Math.min(1, card.t / 0.25), e = 1 - (1 - k) ** 3, y = H - e * (h + 14);
  box(g, x, y + 5, w, h, 18, '#1e1510', undefined, 0);
  box(g, x, y, w, h, 18, '#fffaf0', undefined, 4);
  box(g, x, y, w, 42, 18, C.blue, undefined, 4);
  text(g, `知識カード ${card.n}/${ALL.length}・${card.group}`, W / 2, y + 21, 15, '#fff');
  plain(g, card.title, x + 20, y + 66, 20, INK, 'left', 900);
  lines.forEach((l, i) => plain(g, l, x + 20, y + 98 + i * 25, 16, INK, 'left'));
  plain(g, 'タップで閉じる', W - 34, y + h - 14, 11, '#9a8a78', 'right');
}

// ---- ループ ----
let prev = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
  fx.update(dt);
  if (coinBump > 0) coinBump -= dt;
  if (card) { card.t += dt; if (card.t > 8) card = null; }
  if ((scene === 'play' || scene === 'result') && cur) cur.update(dt);
  if (scene === 'result') {
    phaseT += dt;
    if (phaseT > RESULT_TIME && cur) { scene = 'play'; round++; cur.start(ctx); }
  }

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (scene === 'menu') { drawMenu(); drawHud(); }
  else if (cur) {
    const [ox, oy] = fx.offset();
    g.save(); g.beginPath(); g.rect(0, 78 + OY, W, H - 78 - OY); g.clip();
    g.translate(ox, oy + OY);
    room(g, cur.room, 78, H - OY, cur.floorY);
    cur.draw(g, t);
    fx.draw(g);
    g.restore();
    if (scene === 'intro') drawIntro();
    drawPrompt();
    drawHud();
    if (lastGrade && scene === 'result') { /* 判定の文字は fx が出す */ }
    drawCard();
  }
  fx.drawFlash(g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// テスト用フック
(window as unknown as { __mg: unknown }).__mg = { games: GAMES, get scene() { return scene; }, open(i: number) { cur = GAMES[i]; scene = 'intro'; }, start: startPlay, testCard(id: string) { const c = byId.get(id)!; card = { title: c.title, group: c.group, body: c.body, n: 1, t: 0 }; }, cards: ALL.length };
void shape;
export type { G };
