// 5. ケグに詰める：長押しで注ぐ。量のメーターが「満タン」の線で離す。音の高さでも分かる。
import { C, INK, box, cyl, floorShadow, line, pipe, shape, text, plain, bubble, circle, rand, type G } from '../draw';
import { loop, buzz, sfx, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const RATE_MIN = 0.26, RATE_MAX = 0.42; // 1秒で何割入るか（毎回ランダム）
const FULL = 0.9;      // 満タンの線
const PERFECT = 0.022;
const GOOD_LO = 0.82, GOOD_HI = 0.95;
const SPILL = 1.0;

export function judgeKeg(level: number): Grade {
  if (Math.abs(level - FULL) <= PERFECT) return 'perfect';
  return level >= GOOD_LO && level <= GOOD_HI ? 'good' : 'miss';
}

let ctx: Ctx;
let level = 0, rate = 0.3, holding = false, done = false, holdT = 0, snd: Loop | null = null, drop = 0, kegIn = 0, kegOut = 0;
const KX = 160, KTOP = 330, KR = 92, KH = 230;
const GX = 318, GY0 = 230, GY1 = 560;

export const kegFill: MiniGame = {
  id: 'kegfill', name: 'ケグに詰める', finger: '長押し', room: 'cellar', floorY: 640,
  how: ['長押しでケグにビールを詰める', '右のメーターが満タンの線で離す', '音が高くなったら、そろそろ'],
  knowledge: [
    'ケグに詰めるときは泡を立てないのがコツ。泡が多いと中身が少なくなる。',
    'ケグは先に炭酸ガスで中を満たしておく（空気＝酸素はビールの敵）。',
    '本物の現場では、重さを量りながら詰めることが多い。',
  ],
  start(c) { ctx = c; level = 0; holding = false; done = false; holdT = 0; rate = rand(RATE_MIN, RATE_MAX); kegIn = 1; kegOut = 0; },
  prompt() { return done ? '…' : holding ? '満タンの線で離す！' : '長押しで詰める'; },
  down() { if (done || kegIn > 0.05) return; holding = true; snd = loop('fill'); buzz(10); },
  up() { if (!holding || done) return; finish(); },
  update(dt) {
    kegIn = Math.max(0, kegIn - dt * 4);
    if (done) kegOut = Math.min(1, kegOut + dt * 1.2);
    drop = Math.max(0, drop - dt);
    if (holding && !done) {
      holdT += dt;
      const ease = Math.min(1, holdT / 0.4);
      level += rate * ease * dt;
      snd?.set(level);
      if (level > 0.93) { ctx.fx.burst(KX + rand(-20, 20), KTOP - 30, 2, ['#fff', '#fff6dd'], { speed: 160, dir: -Math.PI / 2, spread: 1.6, size: 7, g: 500 }); }
      if (level >= SPILL) { level = SPILL; ctx.fx.burst(KX, KTOP - 30, 30, ['#fff', '#fff6dd', C.beer], { speed: 300, dir: -Math.PI / 2, spread: 2.4, size: 8, g: 700 }); finish(); }
    }
  },
  draw(g, t) {
    const off = (1 - (1 - kegIn) ** 3) * -300 + kegOut * kegOut * 420;
    // 上のタンクからのホース
    pipe(g, [KX, 90, KX, 180, KX + 0, 250], 14, C.steelS);
    // 充てんヘッド
    box(g, KX - 26, 240, 52, 40, 10, C.steelD, undefined, 4);
    circle(g, KX + 40, 250, 12, holding ? C.green : C.red, 3.5);
    g.save(); g.translate(off, 0);
    // ケグ
    floorShadow(g, KX, 640, 110);
    cyl(g, KX, KTOP, KR, KH, C.steel, C.steelS, C.steelL, [26, KH / 2, KH - 26]);
    box(g, KX - 44, KTOP + 70, 88, 26, 8, '#888f94', undefined, 3);
    plain(g, `${Math.round(level * 20)}L`, KX, KTOP + 83, 15, '#fff', 'center', 900);
    // 口
    g.beginPath(); g.ellipse(KX, KTOP, 22, 7, 0, 0, Math.PI * 2); g.fillStyle = C.steelD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    // 中身の色帯（ケグの中身を帯の色で）
    g.restore();
    // 流れ
    if (holding) { line(g, [KX, 280, KX, KTOP], 8, C.beer); }
    // メーター
    box(g, GX - 26, GY0 - 16, 52, GY1 - GY0 + 32, 20, C.cream, undefined, 4);
    const gh = GY1 - GY0;
    g.save(); g.beginPath(); g.roundRect(GX - 14, GY0, 28, gh, 10); g.clip();
    g.fillStyle = '#e8f3f7'; g.fillRect(GX - 14, GY0, 28, gh);
    const ly = GY1 - level * gh;
    g.fillStyle = C.beer; g.fillRect(GX - 14, ly, 28, gh);
    g.fillStyle = '#fff6dd'; g.fillRect(GX - 14, ly - 6, 28, 8);
    for (let i = 0; i < 5; i++) circle(g, GX - 8 + ((i * 7 + t * 30) % 18), GY1 - ((t * 60 + i * 50) % Math.max(1, level * gh)), 2, '#fff8', 0);
    g.restore();
    g.beginPath(); g.roundRect(GX - 14, GY0, 28, gh, 10); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    // 満タンの線と緑
    const yf = GY1 - FULL * gh;
    box(g, GX - 40, GY1 - GOOD_HI * gh, 8, (GOOD_HI - GOOD_LO) * gh, 3, C.hop, undefined, 0);
    line(g, [GX - 34, yf, GX + 34, yf], 5, C.red);
    plain(g, '満タン', GX, yf - 20, 13, C.red, 'center', 900);
    // 矢印
    shape(g, () => { g.moveTo(GX + 30, ly); g.lineTo(GX + 46, ly - 10); g.lineTo(GX + 46, ly + 10); g.closePath(); }, C.yel, undefined, undefined, 3);
    text(g, `${Math.round(level * 100)}%`, GX, GY1 + 40, 18, '#fff');
    if (!holding && !done && kegIn < 0.05) bubble(g, '長押し！', KX, 220, t);
  },
};

function finish() {
  holding = false; done = true; snd?.stop(); snd = null;
  const gr = judgeKeg(level);
  const note = level >= SPILL ? 'あふれた！' : level < GOOD_LO ? '少なすぎ' : level > GOOD_HI ? '泡が出た' : gr === 'perfect' ? 'ぴったり20L' : '';
  setTimeout(() => sfx.kegDown(), 350);
  ctx.finish(gr, note, { x: KX, y: 200 });
}
void ({} as G);
