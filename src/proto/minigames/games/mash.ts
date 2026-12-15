// 2. 糖化（マッシュタン）：押す＝加熱、離す＝冷める。温度を目標の帯にキープ。
import { C, INK, box, cyl, floorShadow, line, shape, text, plain, bubble, clamp, rand, mixColor, type G } from '../draw';
import { sfx, loop, buzz, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const T0 = 58, TMIN = 55, TMAX = 76;
const HEAT = 5.5;   // 押している間の上がる速さ（℃/秒）
const COOL = 3.2;   // 離している間の下がる速さ
const LAG = 0.45;   // 火を変えてから温度が追いつくまで（秒）。これが難しさ
const KEEP = 2.2;   // 目標の帯にこれだけいれば完了（秒）
const LIMIT = 8;    // 制限時間
const BURN = 74;    // これを超えると失敗

export function judgeMash(kept: number, outside: number, burned: boolean): Grade {
  if (burned) return 'miss';
  if (kept >= KEEP) return outside <= 0.6 ? 'perfect' : 'good';
  return kept >= KEEP * 0.6 ? 'good' : 'miss';
}

let ctx: Ctx;
let temp = T0, rate = 0, holding = false, done = false, el = 0, kept = 0, outside = 0, entered = false, lo = 63, hi = 65.5, label = '';
let started = false;
let paddle = 0, snd: Loop | null = null, steamT = 0, inBand = false;
const TX = 160, TOP = 250, R = 96, TH = 210;
const KX0 = 60;
const GX = 330, GY0 = 140, GY1 = 560;
const ty = (v: number) => GY1 - ((v - TMIN) / (TMAX - TMIN)) * (GY1 - GY0);

export const mash: MiniGame = {
  id: 'mash', name: '糖化', finger: '長押し', room: 'tile', floorY: 620,
  how: ['押している間は火がつく', '離すと冷める（少し遅れて効く）', '温度を目標の帯にキープ！'],
  knowledge: [
    '糖化は、麦芽の酵素がデンプンを糖に変える工程。だいたい62〜68℃。',
    '低め（63℃前後）だと酵母が食べやすい糖が増えて、ドライでキレのある味に。',
    '高め（67℃前後）だと甘みとコクが残る。同じ材料でも温度で味が変わる。',
  ],
  start(c) {
    ctx = c; temp = T0 + rand(-1, 1); rate = 0; holding = false; done = false; el = 0; kept = 0; outside = 0; entered = false; started = false;
    if (Math.random() < 0.5) { lo = 63; hi = 65.5; label = 'ドライに'; } else { lo = 66; hi = 68.5; label = 'コクを出す'; }
  },
  prompt() { return done ? '…' : `${label}：${lo}〜${hi}℃ をキープ`; },
  down() { if (done) return; holding = true; started = true; snd?.stop(); snd = loop('heat'); buzz(8); },
  up() { holding = false; snd?.stop(); snd = null; },
  update(dt) {
    paddle += dt * 2.2;
    steamT += dt;
    if (done) return;
    if (!started) return;
    el += dt;
    const target = holding ? HEAT : -COOL;
    rate += (target - rate) * Math.min(1, dt / LAG);
    temp = clamp(temp + rate * dt, TMIN, TMAX);
    snd?.set((temp - TMIN) / (TMAX - TMIN));
    const nowIn = temp >= lo && temp <= hi;
    if (nowIn) { kept += dt; entered = true; } else if (entered) outside += dt;
    if (nowIn && !inBand) sfx.tap();
    inBand = nowIn;
    if (Math.random() < dt * (2 + (temp - 55) * 0.6)) ctx.fx.burst(TX + rand(-60, 60), TOP - 10, 1, '#ffffff', { kind: 'steam', speed: 20, dir: -Math.PI / 2, spread: 0.5, g: -40, size: 10, life: 1.2 });
    let finish: Grade | null = null, note = '';
    if (temp >= BURN) { finish = 'miss'; note = '熱すぎ！酵素がこわれた'; }
    else if (kept >= KEEP) { finish = judgeMash(kept, outside, false); note = label === 'ドライに' ? 'キレのある麦汁' : 'コクのある麦汁'; }
    else if (el >= LIMIT) { finish = judgeMash(kept, outside, false); note = finish === 'miss' ? '時間切れ' : ''; }
    if (finish) {
      done = true; holding = false; snd?.stop(); snd = null;
      if (finish !== 'miss') ctx.fx.burst(TX, TOP, 20, [C.yel, '#fff'], { speed: 260, kind: 'star', size: 8, g: 200 });
      ctx.finish(finish, note, { x: TX + 20, y: 170 });
    }
  },
  draw(g, t) {
    // かまど・火
    floorShadow(g, TX, 620, 120);
    box(g, TX - 110, 540, 220, 76, 10, '#6b6f73', '#55595c');
    if (holding) {
      for (let i = 0; i < 7; i++) {
        const fx = TX - 84 + i * 28, h = 22 + Math.sin(t * 30 + i * 2) * 8;
        shape(g, () => { g.moveTo(fx - 10, 548); g.quadraticCurveTo(fx - 8, 548 - h * 0.6, fx, 548 - h); g.quadraticCurveTo(fx + 8, 548 - h * 0.6, fx + 10, 548); g.closePath(); }, i % 2 ? C.yel : '#f08a3a', undefined, undefined, 0);
      }
    } else {
      for (let i = 0; i < 7; i++) { const fx = TX - 84 + i * 28; g.fillStyle = '#3a3a3a'; g.fillRect(fx - 6, 544, 12, 4); }
    }
    // タン
    cyl(g, TX, TOP, R, TH, C.steel, C.steelS, undefined, [40, TH - 40]);
    // 中身（上面）
    const hot = clamp((temp - 55) / 20, 0, 1);
    g.beginPath(); g.ellipse(TX, TOP, R, R * 0.3, 0, 0, Math.PI * 2); g.fillStyle = C.steelD; g.fill();
    g.beginPath(); g.ellipse(TX, TOP + 4, R - 8, (R - 8) * 0.3, 0, 0, Math.PI * 2); g.fillStyle = mixColor('#c9a66b', '#b07a3a', hot); g.fill();
    for (let i = 0; i < 6; i++) { const a = paddle * 0.7 + i; g.beginPath(); g.arc(TX + Math.cos(a) * 50, TOP + 4 + Math.sin(a) * 14, 3 + hot * 3, 0, Math.PI * 2); g.fillStyle = '#e8cc95'; g.fill(); }
    g.beginPath(); g.ellipse(TX, TOP, R, R * 0.3, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    // かき混ぜ棒
    const px = TX + Math.cos(paddle) * 30, py = TOP + Math.sin(paddle) * 8;
    line(g, [px, py, px + 30, TOP - 110], 12, INK); line(g, [px, py, px + 30, TOP - 110], 6, C.wood);
    // 温度計
    box(g, GX - 22, GY0 - 20, 44, GY1 - GY0 + 40, 22, C.cream, undefined, 4);
    const bandCol = '#cfe3b5';
    box(g, GX - 14, ty(68), 28, ty(62) - ty(68), 4, bandCol, undefined, 0);
    box(g, GX - 14, ty(hi), 28, ty(lo) - ty(hi), 4, C.hop, undefined, 0);
    box(g, GX - 14, ty(76), 28, ty(BURN) - ty(76), 4, C.red, undefined, 0);
    for (const v of [55, 60, 65, 70, 75]) { line(g, [GX - 30, ty(v), GX - 22, ty(v)], 2.5); plain(g, `${v}`, GX - 34, ty(v), 12, INK, 'right', 900); }
    const yy = ty(temp);
    shape(g, () => { g.moveTo(GX + 24, yy); g.lineTo(GX + 40, yy - 10); g.lineTo(GX + 40, yy + 10); g.closePath(); }, C.yel, undefined, undefined, 3);
    line(g, [GX - 16, yy, GX + 16, yy], 5, INK);
    text(g, `${temp.toFixed(1)}℃`, GX - 4, GY1 + 44, 20, inBand ? C.hop : '#fff');
    plain(g, label, GX - 4, GY0 - 36, 14, INK, 'center', 900);
    // キープの丸い進み
    const k = clamp(kept / KEEP, 0, 1);
    g.beginPath(); g.arc(KX0, 170, 28, 0, Math.PI * 2); g.fillStyle = C.cream; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(KX0, 170); g.arc(KX0, 170, 22, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.closePath(); g.fillStyle = C.hop; g.fill();
    plain(g, 'キープ', KX0, 128, 13, INK, 'center', 900);
    // 時間
    const tl = clamp(1 - el / LIMIT, 0, 1);
    box(g, 30, 96, 230, 12, 6, '#0002', undefined, 0); box(g, 30, 96, 230 * tl, 12, 6, tl < 0.3 ? C.red : C.blue, undefined, 0);
    if (!holding && !done && !started) bubble(g, '長押しで加熱！', TX, 214, t);
  },
};
void ({} as G);
