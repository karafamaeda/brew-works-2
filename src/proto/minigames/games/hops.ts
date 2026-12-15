// 3. 煮沸・ホップ：煮沸タイマーの目印に合わせて、ホップを上にスワイプして投げ入れる。
import { C, INK, box, cyl, floorShadow, line, shape, plain, bubble, circle, clamp, rand, type G } from '../draw';
import { sfx, buzz } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const DUR = 4.8;        // 煮沸60分をこの秒数で
const LEAD = 0.9;       // はじまる前の待ち
const PERFECT = 0.12;   // 秒
const GOOD = 0.28;
const FLIGHT = 0.32;    // 投げたホップが届くまで
const PLANS = [[60, 10], [60, 0], [60, 15, 0], [45, 5], [60, 30, 0]];

export function judgeThrow(err: number): Grade { const e = Math.abs(err); return e <= PERFECT ? 'perfect' : e <= GOOD ? 'good' : 'miss'; }
export function judgeHops(marks: Grade[]): Grade {
  const pts = marks.reduce((s, g) => s + (g === 'perfect' ? 2 : g === 'good' ? 1 : 0), 0) / (marks.length * 2);
  return pts >= 0.85 ? 'perfect' : pts >= 0.5 ? 'good' : 'miss';
}

type Mark = { min: number; at: number; res: Grade | null };
type Hop = { x0: number; y0: number; t: number; mark: Mark | null };
let ctx: Ctx;
let clock = 0, marks: Mark[] = [], hopsFly: Hop[] = [], done = false, sy = 0, swiping = false, boilA = 0, foam = 0, bagBounce = 0;
const KX = 180, KTOP = 330, KR = 112, KH = 190;
const BX0 = 36, BX1 = 354, BY = 140;
const BAG = { x: 318, y: 560 };
const markX = (m: number) => BX0 + ((60 - m) / 60) * (BX1 - BX0);

export const hops: MiniGame = {
  id: 'hops', name: '煮沸・ホップ', finger: 'スワイプ', room: 'tile', floorY: 620,
  how: ['針がホップの目印に来たら', '上にスワイプして投げ入れる', '始め＝苦味、終わり＝香り'],
  knowledge: [
    '煮沸の始めに入れたホップは、長く煮られて苦味になる（アルファ酸が変わる）。',
    '終わりの方に入れたホップは、香りが飛ばずに残る。IPAの華やかな香りはこっち。',
    '煮沸はふつう60分。麦汁の殺菌と、いらない香りを飛ばす役目もある。',
  ],
  start(c) {
    ctx = c; clock = -LEAD; done = false; hopsFly = []; swiping = false;
    const plan = PLANS[(Math.random() * PLANS.length) | 0];
    marks = plan.map((m) => ({ min: m, at: ((60 - m) / 60) * DUR, res: null }));
  },
  prompt() { return done ? '…' : clock < 0 ? 'よーい…' : '目印で上にスワイプ！'; },
  down(_x, y) { if (done) return; swiping = true; sy = y; },
  move(x, y) {
    if (!swiping || done) return;
    if (sy - y > 36) { swiping = false; throwHop(x, y); }
  },
  up() { swiping = false; },
  update(dt) {
    boilA += dt; foam = Math.max(0, foam - dt * 1.5); bagBounce = Math.max(0, bagBounce - dt * 4);
    if (!done) clock += dt;
    for (const m of marks) if (!m.res && clock > m.at + GOOD + 0.05) { m.res = 'miss'; ctx.fx.pop('遅い！', markX(m.min), BY + 44, 20, '#b9c6cf', 0.8); sfx.miss(); }
    for (const h of hopsFly) {
      h.t += dt;
      if (h.t >= FLIGHT && h.t - dt < FLIGHT) {
        sfx.pof(); foam = 1; buzz(12);
        ctx.fx.burst(KX, KTOP, 14, [C.hop, C.hopS, '#fff'], { speed: 220, size: 6, g: 600, up: 200, kind: 'dot' });
        if (h.mark) ctx.fx.pop(h.mark.min >= 30 ? '苦味！' : '香り！', KX, KTOP - 60, 26, h.mark.min >= 30 ? C.yel : C.hop, 0.9);
      }
    }
    hopsFly = hopsFly.filter((h) => h.t < FLIGHT + 0.05);
    if (Math.random() < dt * 14) ctx.fx.burst(KX + rand(-70, 70), KTOP - 10, 1, '#fff', { kind: 'steam', speed: 30, dir: -Math.PI / 2, spread: 0.4, g: -50, size: 12, life: 1.3 });
    if (!done && marks.every((m) => m.res) && hopsFly.length === 0) {
      done = true;
      const gr = judgeHops(marks.map((m) => m.res!));
      ctx.finish(gr, gr === 'perfect' ? '苦味と香りがぴったり' : '', { x: KX, y: 250 });
    }
  },
  draw(g, t) {
    // タイマー
    box(g, BX0 - 14, BY - 26, BX1 - BX0 + 28, 52, 26, C.cream, undefined, 4);
    box(g, BX0, BY - 8, BX1 - BX0, 16, 8, '#e3d3b6', undefined, 0);
    const p = clamp(clock / DUR, 0, 1);
    box(g, BX0, BY - 8, (BX1 - BX0) * p, 16, 8, '#e6a04a', undefined, 0);
    plain(g, '60分', BX0, BY - 40, 13, INK, 'center', 900);
    plain(g, '0分', BX1, BY - 40, 13, INK, 'center', 900);
    for (const m of marks) {
      const mx = markX(m.min);
      const c = m.res === 'perfect' ? C.yel : m.res === 'good' ? C.hop : m.res === 'miss' ? '#9aa' : C.hop;
      circle(g, mx, BY, 14, c, 3.5);
      g.beginPath(); g.ellipse(mx, BY, 5, 8, 0, 0, Math.PI * 2); g.fillStyle = m.res ? '#fff' : C.hopS; g.fill();
      plain(g, `${m.min}`, mx, BY + 28, 12, INK, 'center', 900);
    }
    const cx = BX0 + (BX1 - BX0) * p;
    line(g, [cx, BY - 22, cx, BY + 22], 6, INK); line(g, [cx, BY - 20, cx, BY + 20], 2, '#fff');
    // ケトル
    floorShadow(g, KX, 620, 130);
    for (const lx of [KX - 80, KX + 80]) { line(g, [lx, KTOP + KH, lx, 616], 10); line(g, [lx, KTOP + KH, lx, 614], 4, C.steelS); }
    cyl(g, KX, KTOP, KR, KH, C.steel, C.steelS, undefined, [36, KH - 30]);
    g.beginPath(); g.ellipse(KX, KTOP, KR, KR * 0.3, 0, 0, Math.PI * 2); g.fillStyle = C.steelD; g.fill();
    g.beginPath(); g.ellipse(KX, KTOP + 4, KR - 10, (KR - 10) * 0.3, 0, 0, Math.PI * 2); g.fillStyle = '#c9822f'; g.fill();
    for (let i = 0; i < 8; i++) { const a = i * 0.8 + boilA * 3; const r = 4 + ((Math.sin(boilA * 9 + i * 3) + 1) * 3); circle(g, KX + Math.cos(a) * 60, KTOP + 4 + Math.sin(a * 1.3) * 14, r, '#e3a04a', 0); }
    if (foam > 0) { g.globalAlpha = foam; for (let i = 0; i < 9; i++) circle(g, KX - 64 + i * 16, KTOP + Math.sin(i) * 6, 10 + foam * 6, '#f6ecd0', 0); g.globalAlpha = 1; }
    g.beginPath(); g.ellipse(KX, KTOP, KR, KR * 0.3, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    // 飛んでいるホップ
    for (const h of hopsFly) {
      const u = clamp(h.t / FLIGHT, 0, 1);
      const x = h.x0 + (KX - h.x0) * u, y = h.y0 + (KTOP - h.y0) * u - Math.sin(u * Math.PI) * 120;
      hopCone(g, x, y, 14 - u * 4, u * 8);
    }
    // ホップの袋
    const bb = 1 + bagBounce * 0.15;
    g.save(); g.translate(BAG.x, BAG.y); g.scale(bb, 2 - bb);
    floorShadow(g, 0, 58, 44);
    shape(g, () => { g.moveTo(-40, 56); g.lineTo(-34, -20); g.quadraticCurveTo(0, -36, 34, -20); g.lineTo(40, 56); g.closePath(); }, C.sack, C.sackS, [-40, 40]);
    for (let i = 0; i < 3; i++) hopCone(g, -16 + i * 16, -26 - (i % 2) * 6, 12, 0);
    plain(g, 'HOP', 0, 22, 16, INK, 'center', 900);
    g.restore();
    if (clock < 0 && !done) bubble(g, 'よーい…', KX, 270, t);
    else if (!done) { const a = (Math.sin(t * 8) + 1) / 2; g.globalAlpha = 0.4 + a * 0.5; line(g, [BAG.x, BAG.y - 60, BAG.x, BAG.y - 110], 6, '#fff'); shape(g, () => { g.moveTo(BAG.x - 12, BAG.y - 104); g.lineTo(BAG.x, BAG.y - 122); g.lineTo(BAG.x + 12, BAG.y - 104); g.closePath(); }, '#fff', undefined, undefined, 0); g.globalAlpha = 1; }
  },
};

function throwHop(x: number, y: number) {
  bagBounce = 1; sfx.whoosh();
  // いちばん近い、まだのホップの目印
  let best: Mark | null = null, be = 1e9;
  for (const m of marks) if (!m.res) { const e = Math.abs(clock - m.at); if (e < be) { be = e; best = m; } }
  let mark: Mark | null = null;
  if (best && be <= GOOD + 0.25) {
    const r = judgeThrow(clock - best.at);
    best.res = r; mark = best;
    const mx = markX(best.min);
    if (r === 'perfect') { ctx.fx.pop('ぴったり', mx, BY + 50, 20, C.yel, 0.8); ctx.fx.burst(mx, BY, 10, [C.yel, '#fff'], { kind: 'star', speed: 200, size: 7, g: 200 }); sfx.ding(); }
    else if (r === 'good') ctx.fx.pop('OK', mx, BY + 50, 20, C.hop, 0.8);
    else ctx.fx.pop(clock < best.at ? '早い' : '遅い', mx, BY + 50, 20, '#b9c6cf', 0.8);
  } else ctx.fx.pop('まだ！', x, y - 30, 20, '#b9c6cf', 0.7);
  hopsFly.push({ x0: clamp(x, 40, 350), y0: Math.min(y, BAG.y - 40), t: 0, mark });
}

function hopCone(g: G, x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  shape(g, () => { g.moveTo(0, -s); g.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s); g.closePath(); }, C.hop, C.hopS, [-s, s], 2.5);
  line(g, [-s * 0.4, -s * 0.1, s * 0.4, -s * 0.1], 1.5); line(g, [-s * 0.3, s * 0.35, s * 0.3, s * 0.35], 1.5);
  g.restore();
}
