// 6. ケグ洗浄：①汚れをこすって落とす（スワイプ往復）→ ②殺菌のゲージを長押しで緑まで。
import { C, INK, box, cyl, floorShadow, line, shape, text, plain, bubble, circle, clamp, rand, star, type G } from '../draw';
import { loop, buzz, sfx, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const SPOTS = 6;
const RUB = 260;         // 1つの汚れを落とすのに必要なこすり量（px）
const SCRUB_PERFECT = 2.4, SCRUB_LIMIT = 6; // 秒
const SAN_SPEED = 0.5;   // 殺菌ゲージの上がる速さ
const ZONE: [number, number] = [0.62, 0.82];
const SAN_PERFECT = 0.035;

export function judgeWash(scrubTime: number, san: number): Grade {
  if (scrubTime > SCRUB_LIMIT) return 'miss';
  const mid = (ZONE[0] + ZONE[1]) / 2;
  const s: Grade = Math.abs(san - mid) <= SAN_PERFECT ? 'perfect' : san >= ZONE[0] && san <= ZONE[1] ? 'good' : 'miss';
  if (s === 'miss') return 'miss';
  return s === 'perfect' && scrubTime <= SCRUB_PERFECT ? 'perfect' : 'good';
}

type Spot = { x: number; y: number; r: number; hp: number; shape: number[] };
let ctx: Ctx;
let phase: 'scrub' | 'san' | 'done' = 'scrub', spots: Spot[] = [], scrubT = 0, lastX = 0, lastY = 0, down = false, san = 0, holding = false, snd: Loop | null = null, shine = 0, fingerX = 0, fingerY = 0, rubSpeed = 0;
const KX = 195, KTOP = 220, KR = 112, KH = 290;
const SY = 680, SX0 = 40, SW = 310;

export const kegWash: MiniGame = {
  id: 'kegwash', name: 'ケグ洗浄', finger: 'こする＋長押し', room: 'pipes', floorY: 640,
  how: ['① 汚れの上を指で往復してこする', '② 長押しで殺菌、ゲージの緑で離す', '早くて正確ならパーフェクト'],
  knowledge: [
    '醸造の仕事の大半は「洗うこと」と言われるほど、衛生は大事。',
    '雑菌が残ったケグに詰めると、次のビールがすっぱくなったり濁ったりする。',
    '本物はアルカリ洗剤で汚れを落とし、酸ですすぎ、最後に殺菌する。',
  ],
  start(c) {
    ctx = c; phase = 'scrub'; scrubT = 0; san = 0; holding = false; shine = 0; rubSpeed = 0;
    spots = [];
    for (let i = 0; i < SPOTS; i++) {
      const col = i % 2, row = (i / 2) | 0;
      spots.push({ x: KX - 46 + col * 92 + rand(-16, 16), y: KTOP + 60 + row * 76 + rand(-10, 10), r: rand(22, 32), hp: 1, shape: Array.from({ length: 9 }, () => rand(0.7, 1.2)) });
    }
  },
  prompt() { return phase === 'scrub' ? '汚れをこすって落とす！' : phase === 'san' ? (holding ? '緑で離す！' : '長押しで殺菌') : '…'; },
  down(x, y) {
    if (phase === 'scrub') { down = true; lastX = x; lastY = y; fingerX = x; fingerY = y; snd?.stop(); snd = loop('scrub'); }
    else if (phase === 'san') { holding = true; snd?.stop(); snd = loop('sanitize'); buzz(8); }
  },
  move(x, y) {
    if (phase !== 'scrub' || !down) return;
    const d = Math.hypot(x - lastX, y - lastY);
    rubSpeed = Math.min(1, rubSpeed + d / 60);
    for (const s of spots) {
      if (s.hp <= 0) continue;
      if (Math.hypot(x - s.x, y - s.y) < s.r + 22) {
        s.hp -= d / RUB; sfx.squeak();
        if (Math.random() < 0.5) ctx.fx.burst(x, y, 1, ['#ffffff', '#e8f6ff'], { speed: 80, size: 7, g: -60, life: 0.6 });
        if (s.hp <= 0) { sfx.bubble(); buzz(12); ctx.fx.burst(s.x, s.y, 10, ['#fff', '#dff3ff'], { speed: 160, size: 8, g: -40, life: 0.7 }); }
      }
    }
    lastX = x; lastY = y; fingerX = x; fingerY = y;
  },
  up() {
    down = false;
    if (phase === 'scrub') { snd?.stop(); snd = null; }
    if (phase === 'san' && holding) finishSan();
  },
  update(dt) {
    shine = Math.max(0, shine - dt);
    rubSpeed = Math.max(0, rubSpeed - dt * 4);
    if (phase === 'scrub') {
      scrubT += dt;
      snd?.set(rubSpeed);
      if (spots.every((s) => s.hp <= 0)) {
        phase = 'san'; snd?.stop(); snd = null; shine = 1; down = false; sfx.ding();
        ctx.fx.pop('ピカピカ！', KX, KTOP + 120, 30, '#fff', 0.9);
        for (let i = 0; i < 4; i++) ctx.fx.burst(KX + rand(-80, 80), KTOP + rand(40, 240), 4, ['#fff'], { kind: 'star', speed: 80, size: 12, g: 0, life: 0.7 });
      } else if (scrubT > SCRUB_LIMIT) { phase = 'done'; snd?.stop(); snd = null; ctx.finish('miss', '時間切れ', { x: KX, y: 200 }); }
    } else if (phase === 'san' && holding) {
      san += SAN_SPEED * dt; snd?.set(san);
      if (Math.random() < dt * 30) ctx.fx.burst(KX + rand(-KR, KR), KTOP + rand(0, KH), 1, '#ffffff', { kind: 'steam', speed: 20, g: -30, size: 10, life: 0.8 });
      if (san >= 1) { san = 1; finishSan(); }
    }
  },
  draw(g, t) {
    floorShadow(g, KX, 640, 130);
    cyl(g, KX, KTOP, KR, KH, C.steel, C.steelS, C.steelL, [30, KH / 2, KH - 30]);
    g.beginPath(); g.ellipse(KX, KTOP, 24, 8, 0, 0, Math.PI * 2); g.fillStyle = C.steelD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    // 汚れ
    for (const s of spots) {
      if (s.hp <= 0) continue;
      g.globalAlpha = clamp(s.hp, 0, 1) * 0.9 + 0.1;
      g.beginPath();
      s.shape.forEach((k, i) => { const a = (i / s.shape.length) * Math.PI * 2; const x = s.x + Math.cos(a) * s.r * k, y = s.y + Math.sin(a) * s.r * k * 0.8; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath(); g.fillStyle = '#8a6a43'; g.fill();
      circle(g, s.x - s.r * 0.3, s.y - s.r * 0.2, s.r * 0.25, '#6d522f', 0);
      g.globalAlpha = 1;
    }
    if (shine > 0) { g.globalAlpha = shine; star(g, KX - 60, KTOP + 80, 20, '#fff', t); star(g, KX + 50, KTOP + 190, 14, '#fff', -t); g.globalAlpha = 1; }
    // スポンジ
    if (phase === 'scrub' && down) {
      g.save(); g.translate(fingerX, fingerY - 10); g.rotate(Math.sin(t * 30) * 0.15 * rubSpeed);
      box(g, -26, -18, 52, 36, 10, C.yel, C.yelS, 3.5); box(g, -26, 6, 52, 12, 6, C.green, undefined, 3);
      g.restore();
    }
    // 殺菌ゲージ
    if (phase !== 'scrub') {
      box(g, SX0 - 8, SY - 22, SW + 16, 44, 22, C.cream, undefined, 4);
      box(g, SX0 + ZONE[0] * SW, SY - 14, (ZONE[1] - ZONE[0]) * SW, 28, 8, C.hop, undefined, 0);
      const mid = (ZONE[0] + ZONE[1]) / 2;
      box(g, SX0 + (mid - SAN_PERFECT) * SW, SY - 14, SAN_PERFECT * 2 * SW, 28, 6, C.green, undefined, 0);
      box(g, SX0, SY - 10, san * SW, 20, 8, C.blue, undefined, 0);
      line(g, [SX0 + san * SW, SY - 18, SX0 + san * SW, SY + 18], 5);
      plain(g, '殺菌', SX0, SY - 36, 14, INK, 'left', 900);
    } else {
      const left = spots.filter((s) => s.hp > 0).length;
      text(g, `のこり ${left}`, KX, 680, 22, '#fff');
      const tl = clamp(1 - scrubT / SCRUB_LIMIT, 0, 1);
      box(g, 30, 96, 330, 12, 6, '#0002', undefined, 0); box(g, 30, 96, 330 * tl, 12, 6, scrubT < SCRUB_PERFECT ? C.yel : tl < 0.3 ? C.red : C.blue, undefined, 0);
    }
    if (phase === 'scrub' && !down && scrubT < 0.8) bubble(g, 'こする！', KX, KTOP - 30, t);
    if (phase === 'san' && !holding) bubble(g, '長押しで殺菌！', KX, KTOP - 30, t, C.blue);
    void shape;
  },
};

function finishSan() {
  holding = false; phase = 'done'; snd?.stop(); snd = null;
  const gr = judgeWash(scrubT, san);
  const note = san < ZONE[0] ? '殺菌が足りない' : san > ZONE[1] ? 'やりすぎ（薬品のムダ）' : gr === 'perfect' ? `${scrubT.toFixed(1)}秒でピカピカ` : scrubT > SCRUB_PERFECT ? 'こするのがもう少し早ければ' : '';
  if (gr !== 'miss') sfx.ding();
  ctx.finish(gr, note, { x: KX, y: 190 });
}
void ({} as G);
