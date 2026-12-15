// 7. 注ぐ：長押しでグラスに注ぐ。泡3：ビール7、泡のてっぺんがフチに来るように離す。
// 離したあとも泡が少しだけ盛り上がるので、ほんの少し手前で離すのがコツ。
import { C, INK, box, floorShadow, line, shape, text, plain, bubble, circle, clamp, rand, lerp, type G } from '../draw';
import { loop, buzz, sfx, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const RATE_MIN = 0.36, RATE_MAX = 0.5;  // 1秒でグラスの何割
const RISE = 0.05;      // 離したあとに泡が盛り上がる量
const PERFECT: [number, number] = [0.97, 1.03];
const GOOD: [number, number] = [0.88, 1.07];
const FOAM = 0.3;

export function judgePour(top: number): Grade {
  if (top >= PERFECT[0] && top <= PERFECT[1]) return 'perfect';
  return top >= GOOD[0] && top <= GOOD[1] ? 'good' : 'miss';
}

type Glass = { name: string; top: number; bot: number; h: number; beer: string; order: string };
const GLASSES: Glass[] = [
  { name: 'パイント', top: 58, bot: 44, h: 170, beer: C.beer, order: 'ペールエールください' },
  { name: 'チューリップ', top: 48, bot: 34, h: 150, beer: '#c9562a', order: 'アンバーひとつ！' },
  { name: 'ジョッキ', top: 54, bot: 54, h: 150, beer: '#f5c84a', order: 'ピルスナー！' },
  { name: 'パイント', top: 58, bot: 44, h: 170, beer: C.stout, order: 'スタウトを' },
];

let ctx: Ctx;
let gl = GLASSES[0], level = 0, rate = 0.4, holding = false, done = false, holdT = 0, after = 0, extra = 0, snd: Loop | null = null, slide = 0, handle = 0, wob = 0, customer = 0;
const GX = 150, GB = 520; // グラスの底の中心
const FX = 150, FY = 270;  // 注ぎ口

const hair = ['#5a3a26', '#2b2b2b', '#c9562a', '#e0b050'];
const shirt = [C.red, C.blue, C.green, '#8a5ab0'];

function glassPath(g: G, inset = 0) {
  const h = gl.h, t = gl.top - inset, b = gl.bot - inset;
  g.moveTo(GX - t, GB - h); g.lineTo(GX - b, GB - inset); g.lineTo(GX + b, GB - inset); g.lineTo(GX + t, GB - h); g.closePath();
}
const halfW = (y: number) => lerp(gl.bot, gl.top, (GB - y) / gl.h);

export const pour: MiniGame = {
  id: 'pour', name: '注ぐ', finger: '長押し', room: 'bar', floorY: 540,
  how: ['長押しでビールを注ぐ', '泡のてっぺんがフチに来たら離す', '離したあと泡が少し盛り上がる！'],
  knowledge: [
    '泡はビールのふた。香りと炭酸を閉じこめて、ビールが空気にふれるのを防ぐ。',
    'ビール7：泡3 がおいしく見えて飲みやすいと言われる比率。',
    'グラスは洗剤や油が残っていると泡がすぐ消える。泡もちはグラスのきれいさのしるし。',
  ],
  start(c) {
    ctx = c; gl = GLASSES[(Math.random() * GLASSES.length) | 0]; level = 0; holding = false; done = false; holdT = 0; after = 0; extra = 0; slide = 0;
    rate = rand(RATE_MIN, RATE_MAX); customer = (Math.random() * 4) | 0;
  },
  prompt() { return done ? '…' : holding ? '泡がフチの少し手前で離す！' : '長押しで注ぐ'; },
  down() { if (done) return; holding = true; snd = loop('pour'); buzz(8); },
  up() {
    if (!holding || done) return;
    holding = false; snd?.stop(); snd = null; done = true; after = 0.001;
  },
  update(dt) {
    handle += ((holding ? 1 : 0) - handle) * Math.min(1, dt * 14);
    wob += dt;
    if (holding && !done) {
      holdT += dt;
      level += rate * Math.min(1, holdT / 0.3) * dt;
      snd?.set(level);
      if (level + extra > 1.08) { holding = false; snd?.stop(); snd = null; done = true; after = 0.001; }
    }
    if (after > 0) {
      after += dt;
      if (after < 0.45) extra = RISE * Math.sin((after / 0.45) * Math.PI / 2);
      if (level + extra > 1.03 && Math.random() < 0.5) {
        ctx.fx.burst(GX + (Math.random() < 0.5 ? -1 : 1) * (gl.top + 2), GB - gl.h, 1, ['#fffaf0', '#fff'], { speed: 40, dir: Math.PI / 2, spread: 0.5, size: 6, g: 500, kind: 'drop' });
      }
      if (after >= 0.5 && after - dt < 0.5) {
        const top = level + extra;
        const gr = judgePour(top);
        const note = top > GOOD[1] ? 'あふれた！' : top < GOOD[0] ? '少ない…' : gr === 'perfect' ? '泡3：ビール7' : '';
        if (gr !== 'miss') { setTimeout(() => sfx.clink(), 450); ctx.fx.burst(GX, GB - gl.h - 10, 12, ['#fff', C.yel], { kind: 'star', speed: 200, size: 8, g: 200 }); }
        ctx.finish(gr, note, { x: 195, y: 180 });
      }
      if (after > 0.65) slide = Math.min(1, slide + dt * 2.5);
    }
  },
  draw(g, t) {
    // お客さん（カウンターの向こう）
    const cx = 322, cy = 380;
    box(g, cx - 40, cy + 30, 80, 90, 26, shirt[customer], undefined, 4);
    circle(g, cx, cy, 34, C.skin, 4);
    g.beginPath(); g.arc(cx, cy - 6, 34, Math.PI, 0); g.fillStyle = hair[customer]; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    circle(g, cx - 12, cy + 6, 3.5, INK, 0); circle(g, cx + 12, cy + 6, 3.5, INK, 0);
    const happy = done && after > 0.6;
    g.beginPath(); if (happy) g.arc(cx, cy + 14, 9, 0.1, Math.PI - 0.1); else g.arc(cx, cy + 20, 5, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    // カウンター
    box(g, -10, GB, W2(), 40, 6, C.wood, undefined, 4);
    // タップタワー
    box(g, FX - 30, 88, 60, 140, 12, C.steel, C.steelS);
    box(g, FX - 10, 220, 20, 40, 6, C.steelD, undefined, 3.5);
    g.save(); g.translate(FX, 150); g.rotate(-0.15 - handle * 0.6);
    box(g, -9, -78, 18, 78, 8, C.wood, C.woodS, 3.5); box(g, -12, -92, 24, 24, 8, gl.beer === C.stout ? '#2a1a12' : C.yel, undefined, 3.5);
    g.restore();
    // ビールの流れ
    if (holding) { const top = GB - Math.min(level, 1) * gl.h; line(g, [FX, FY - 10, GX + Math.sin(t * 30) * 1.5, top], 7, gl.beer); }
    // グラス
    g.save(); g.translate(slide * slide * 160, -slide * 10);
    floorShadow(g, GX, GB + 4, gl.bot + 10);
    shape(g, () => glassPath(g), '#e8f6fb');
    g.save(); g.beginPath(); glassPath(g, 5); g.clip();
    const total = level + extra;
    const topY = GB - total * gl.h;
    const foamH = Math.min(total, FOAM * total + 0.02) * gl.h;
    g.fillStyle = gl.beer; g.fillRect(GX - 80, topY + foamH, 160, 400);
    for (let i = 0; i < 6; i++) circle(g, GX - 30 + i * 12, GB - ((t * 80 + i * 37) % Math.max(1, total * gl.h - foamH)) - 8, 2, '#fff7', 0);
    g.fillStyle = '#fffaf0'; g.fillRect(GX - 80, topY, 160, foamH + 1);
    g.restore();
    // 泡があふれた盛り上がり
    if (total > 0.98) {
      const hw = halfW(GB - gl.h) + 4;
      g.beginPath(); g.moveTo(GX - hw, GB - gl.h);
      const dome = clamp((total - 0.98) * 600, 0, 22);
      g.quadraticCurveTo(GX, GB - gl.h - dome * 1.6, GX + hw, GB - gl.h); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    } else if (total > 0) {
      const y = GB - total * gl.h; const hw = halfW(y) - 5;
      g.beginPath(); for (let i = 0; i <= 6; i++) { const x = GX - hw + (i / 6) * hw * 2; g.arc(x, y + 1, 5, Math.PI, 0); } g.fillStyle = '#fffaf0'; g.fill();
    }
    // ガラスのふちと光
    g.beginPath(); glassPath(g); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    line(g, [GX - gl.top + 14, GB - gl.h + 16, GX - gl.bot + 12, GB - 20], 5, '#ffffffaa');
    g.restore();
    // ガイド（フチとビール7の線）
    if (!done || after < 0.6) {
      const rimY = GB - gl.h, beerY = GB - gl.h * 0.7;
      plain(g, 'フチ ▶', GX - gl.top - 10, rimY, 13, '#fff', 'right', 900);
      g.setLineDash([6, 6]); line(g, [GX - gl.top - 60, beerY, GX - halfW(beerY) - 4, beerY], 2, '#ffffff88'); g.setLineDash([]);
      plain(g, 'ビール7', GX - gl.top - 10, beerY - 12, 11, '#ffffffaa', 'right', 900);
    }
    // 注文の吹き出し
    bubble(g, gl.order, 300, 322, t * 0.5, '#fff');
    if (!holding && !done) bubble(g, '長押し！', GX, GB - gl.h - 14, t);
    text(g, gl.name, GX, GB + 62, 16, '#fff');
  },
};
const W2 = () => 410;

void ({} as G);
