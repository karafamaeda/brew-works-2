// 1. 粉砕（ミル）：長押しでロールの隙間がせまくなる。メーターの緑で離す。
import { C, INK, box, circle, cyl, floorShadow, line, shape, text, plain, bubble, clamp, lerp, rand } from '../draw';
import { sfx, loop, buzz, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const SPEED0 = 0.32;   // 針が動く速さ（1秒でメーターの何割）
const ACCEL = 0.22;    // 押している間に速くなる量
const ZONE = 0.17;     // 緑の幅
const PERFECT = 0.035; // 緑の真ん中からこの範囲でパーフェクト

export function judgeMill(needle: number, center: number): Grade {
  const e = Math.abs(needle - center);
  return e <= PERFECT ? 'perfect' : e <= ZONE / 2 ? 'good' : 'miss';
}

let ctx: Ctx;
let needle = 0, center = 0.6, holding = false, done = false, holdT = 0, rollA = 0, jam = 0, bucket = 0, vib = 0;
let snd: Loop | null = null;
let grains: { x: number; y: number; vy: number; crushed: boolean }[] = [];
const MX = 195, BODY_Y = 250, MY = 660; // メーターの y

export const mill: MiniGame = {
  id: 'mill', name: '粉砕', finger: '長押し', room: 'tile', floorY: 600,
  how: ['長押しでロールがせまくなる', 'メーターの緑で指を離す', '細かすぎると詰まる！'],
  knowledge: [
    '麦芽は粉にしすぎない。殻が残ると、あとでろ過するときの「フィルター」になる。',
    '粗すぎると中のデンプンが出てこず、糖が取れない。ちょうどいい挽き具合が大事。',
    '本物のミルは2本のロールのすき間（ギャップ）で挽き具合を決める。だいたい1mm前後。',
  ],
  start(c) {
    ctx = c; needle = 0; holding = false; done = false; holdT = 0; jam = 0; bucket = 0;
    center = rand(0.42, 0.78); grains = [];
  },
  prompt() { return done ? '…' : holding ? '緑で離す！' : '長押しで挽く'; },
  down() { if (done) return; holding = true; snd = loop('grind'); buzz(10); },
  up() {
    if (!holding || done) return;
    holding = false; snd?.stop(); snd = null; done = true;
    const gr = judgeMill(needle, center);
    const note = gr !== 'miss' ? (gr === 'perfect' ? 'いい挽き具合' : '') : needle < center ? '粗すぎ…糖が出ない' : '細かすぎ…';
    if (gr !== 'miss') { ctx.fx.burst(MX, 540, 18, [C.sack, C.cream, '#fff'], { speed: 220, size: 6, kind: 'square', g: 600, up: 150 }); sfx.pof(); }
    ctx.finish(gr, note, { x: MX, y: 200 });
  },
  update(dt) {
    rollA += dt * (holding ? 14 : 1.2);
    vib = holding ? 1.6 : 0;
    if (holding && !done) {
      holdT += dt;
      needle += (SPEED0 + ACCEL * holdT) * dt;
      snd?.set(needle);
      // 麦芽の粒が落ちる
      if (Math.random() < 0.9) grains.push({ x: MX + rand(-24, 24), y: BODY_Y - 30, vy: rand(60, 120), crushed: false });
      bucket = Math.min(1, bucket + dt * 0.25);
      if (needle >= 1) {
        needle = 1; holding = false; snd?.stop(); snd = null; done = true; jam = 1;
        sfx.jam(); ctx.fx.shake(10, 0.4); buzz([40, 30, 80]);
        ctx.fx.burst(MX, 330, 30, [C.sack, C.sackS, '#8a6a3a'], { speed: 300, size: 7, kind: 'square', g: 700, up: 200 });
        ctx.finish('miss', '詰まった！', { x: MX, y: 200 });
      }
    }
    for (const p of grains) {
      p.vy += 900 * dt; p.y += p.vy * dt;
      if (!p.crushed && p.y > 325) { p.crushed = true; p.vy = 40; p.x = MX + rand(-6, 6); }
    }
    grains = grains.filter((p) => p.y < 520);
    if (jam > 0) jam = Math.max(0, jam - dt * 0.6);
  },
  draw(g, t) {
    const jx = vib ? rand(-vib, vib) : 0;
    // バケツ
    floorShadow(g, MX, 600, 62);
    cyl(g, MX, 520, 52, 74, C.blue, C.blueS, undefined, [10]);
    g.save(); g.beginPath(); g.ellipse(MX, 520, 46, 46 * 0.3, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#5a4030'; g.fillRect(MX - 60, 500, 120, 40);
    if (bucket > 0) { g.beginPath(); g.ellipse(MX, 528 - bucket * 14, 40, 10, 0, 0, Math.PI * 2); g.fillStyle = C.sack; g.fill(); }
    g.restore();
    g.beginPath(); g.ellipse(MX, 520, 52, 52 * 0.3, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    // 脚
    for (const lx of [MX - 70, MX + 70]) { line(g, [lx, 400, lx, 598], 10, INK); line(g, [lx, 400, lx, 596], 4, C.steelS); }
    floorShadow(g, MX - 70, 600, 14); floorShadow(g, MX + 70, 600, 14);
    g.save(); g.translate(jx, 0);
    // 粒
    for (const p of grains) {
      if (p.crushed) { g.fillStyle = C.cream; g.fillRect(p.x - 2, p.y - 2, 4, 4); }
      else { g.beginPath(); g.ellipse(p.x, p.y, 3, 5, 0.4, 0, Math.PI * 2); g.fillStyle = C.sack; g.fill(); }
    }
    // ホッパー
    shape(g, () => { g.moveTo(MX - 80, 150); g.lineTo(MX + 80, 150); g.lineTo(MX + 34, BODY_Y); g.lineTo(MX - 34, BODY_Y); g.closePath(); }, C.steel, C.steelS, [MX - 80, MX + 80]);
    g.beginPath(); g.ellipse(MX, 156, 70, 10, 0, 0, Math.PI * 2); g.fillStyle = C.sack; g.fill();
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(MX - 56 + i * 14, 154 + (i % 2) * 3, 4, 6, 0.5, 0, Math.PI * 2); g.fillStyle = C.sackS; g.fill(); }
    // 本体
    box(g, MX - 90, BODY_Y, 180, 150, 14, C.steel, C.steelS);
    // モーター
    box(g, MX + 88, BODY_Y + 40, 40, 64, 10, C.green, C.greenS);
    // 窓とロール
    box(g, MX - 64, BODY_Y + 26, 128, 98, 12, '#2a2320', undefined, 3);
    const gap = lerp(18, 2, needle), rr = 30;
    for (const s of [-1, 1]) {
      const cx = MX + s * (rr + gap / 2), cy = BODY_Y + 75;
      circle(g, cx, cy, rr, C.steelL, 3);
      for (let k = 0; k < 6; k++) { const a = rollA * s + (k * Math.PI) / 3; line(g, [cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, cx + Math.cos(a) * (rr - 4), cy + Math.sin(a) * (rr - 4)], 2.5, C.steelS); }
      circle(g, cx, cy, 6, C.steelD, 2.5);
    }
    if (jam > 0) { g.globalAlpha = jam; text(g, '!!', MX, BODY_Y + 75, 40, C.red); g.globalAlpha = 1; }
    // 出口
    shape(g, () => { g.moveTo(MX - 24, BODY_Y + 150); g.lineTo(MX + 24, BODY_Y + 150); g.lineTo(MX + 16, BODY_Y + 186); g.lineTo(MX - 16, BODY_Y + 186); g.closePath(); }, C.steelS, undefined, undefined);
    g.restore();
    // メーター（床の上）
    const mx0 = 40, mw = 310;
    box(g, mx0 - 8, MY - 22, mw + 16, 44, 22, C.cream, undefined, 4);
    const zx = mx0 + (center - ZONE / 2) * mw;
    box(g, zx, MY - 14, ZONE * mw, 28, 8, C.hop, undefined, 0);
    box(g, mx0 + (center - PERFECT) * mw, MY - 14, PERFECT * 2 * mw, 28, 6, C.green, undefined, 0);
    box(g, mx0 + 0.95 * mw, MY - 14, 0.05 * mw, 28, 6, C.red, undefined, 0);
    plain(g, '粗い', mx0 + 4, MY - 36, 14, INK, 'left', 900);
    plain(g, '細かい', mx0 + mw - 4, MY - 36, 14, INK, 'right', 900);
    const nx = mx0 + needle * mw;
    shape(g, () => { g.moveTo(nx, MY + 6); g.lineTo(nx - 10, MY + 28); g.lineTo(nx + 10, MY + 28); g.closePath(); }, C.yel, undefined, undefined, 3);
    line(g, [nx, MY - 18, nx, MY + 10], 5, INK);
    if (!holding && !done) bubble(g, '長押し！', MX, 140, t);
    void clamp;
  },
};
