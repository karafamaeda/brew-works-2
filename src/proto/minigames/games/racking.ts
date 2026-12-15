// 4. おりびき：下のバルブを長押しで開ける。流れる色が「酵母（ベージュ）→ビール（金色）」に変わった瞬間に離す。
import { C, INK, box, cyl, floorShadow, line, pipe, shape, plain, bubble, circle, clamp, rand, mixColor, type G } from '../draw';
import { loop, buzz, sfx, type Loop } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const CHANGE_MIN = 1.0, CHANGE_MAX = 2.8; // 何秒押したら色が変わるか（毎回ランダム）
const BLEND = 0.18;   // 色が変わりきるまで
const PERFECT = [0, 0.3] as const;  // 変わってからこの間に離せばパーフェクト
const GOOD = [-0.2, 0.7] as const;
const OVER = 1.3;     // これ以上流すと強制終了

export function judgeRacking(dtAfterChange: number): Grade {
  if (dtAfterChange >= PERFECT[0] && dtAfterChange <= PERFECT[1]) return 'perfect';
  if (dtAfterChange >= GOOD[0] && dtAfterChange <= GOOD[1]) return 'good';
  return 'miss';
}

const YEAST = '#d9c29a', BEER = '#f2b33d';
let ctx: Ctx;
let holding = false, done = false, holdT = 0, change = 2, valveA = 0, yeastLeft = 1, bucketY = 0, flowX = 0, snd: Loop | null = null, tease = 0;
let blobs: { x: number; y: number; vy: number; c: string }[] = [];
const TX = 140, TTOP = 150, TR = 82, TH = 200, TIP = 470;
const VX = TX, VY = TIP + 18;
const BUX = 300, BUTOP = 540;

function flowColor() {
  const k = clamp((holdT - change) / BLEND, 0, 1);
  return mixColor(YEAST, BEER, k);
}

export const racking: MiniGame = {
  id: 'racking', name: 'おりびき', finger: '長押し', room: 'steel', floorY: 640,
  how: ['長押しでタンクの下のバルブが開く', 'ベージュの酵母が流れ出る', '金色のビールに変わったら離す！'],
  knowledge: [
    '発酵が終わると酵母はタンクの底（円すいの先）に沈む。これを抜くとビールが澄む。',
    '抜いた酵母は元気なら次の仕込みに使える（リピッチ）。本物の醸造所でもやる。',
    '酵母を残したままだと、時間がたつと酵母が分解して変な味が出ることがある。',
  ],
  start(c) {
    ctx = c; holding = false; done = false; holdT = 0; change = rand(CHANGE_MIN, CHANGE_MAX); yeastLeft = 1; bucketY = 0; flowX = 0; blobs = []; tease = 0;
  },
  prompt() { return done ? '…' : holding ? '金色になったら離す！' : '長押しでバルブを開ける'; },
  down() { if (done) return; holding = true; snd = loop('gurgle'); sfx.clank(); buzz(10); },
  up() { if (!holding || done) return; finish(); },
  update(dt) {
    valveA += ((holding ? 1 : 0) - valveA) * Math.min(1, dt * 12);
    if (holding && !done) {
      holdT += dt;
      flowX = Math.min(1, flowX + dt * 5);
      const beer = holdT > change;
      snd?.set(beer ? 0.75 : 0.08);
      yeastLeft = clamp(1 - holdT / change, 0, 1);
      bucketY = Math.min(1, bucketY + dt * 0.3);
      // 変わる前に、たまに少し明るくなる「フェイント」
      if (!beer && Math.random() < dt * 1.2) tease = 0.35;
      if (Math.random() < dt * 30) blobs.push({ x: BUX + rand(-18, 18), y: BUTOP - 10, vy: rand(0, 40), c: flowColor() });
      if (holdT - change > OVER) finish();
    } else flowX = Math.max(0, flowX - dt * 4);
    tease = Math.max(0, tease - dt * 3);
    for (const b of blobs) { b.vy += 800 * dt; b.y += b.vy * dt; }
    blobs = blobs.filter((b) => b.y < BUTOP + 30);
  },
  draw(g, t) {
    // 脚
    floorShadow(g, TX, 640, 100);
    for (const lx of [TX - 70, TX + 70]) { line(g, [lx, TTOP + TH - 10, lx + (lx < TX ? -12 : 12), 636], 10); line(g, [lx, TTOP + TH - 10, lx + (lx < TX ? -12 : 12), 634], 4, C.steelS); }
    // 円すい
    shape(g, () => { g.moveTo(TX - TR, TTOP + TH); g.lineTo(TX - 12, TIP); g.lineTo(TX + 12, TIP); g.lineTo(TX + TR, TTOP + TH); g.closePath(); }, C.steel, C.steelS, [TX - TR, TX + TR]);
    // 窓（円すいの中の酵母が見える）
    g.save(); g.beginPath(); g.moveTo(TX - 40, TTOP + TH + 8); g.lineTo(TX - 14, TIP - 10); g.lineTo(TX + 14, TIP - 10); g.lineTo(TX + 40, TTOP + TH + 8); g.closePath(); g.clip();
    g.fillStyle = '#f5d778'; g.fillRect(TX - 50, TTOP + TH, 100, 300);
    const yh = 70 * yeastLeft;
    g.fillStyle = YEAST; g.fillRect(TX - 50, TIP - 10 - yh, 100, yh + 20);
    g.restore();
    g.beginPath(); g.moveTo(TX - 40, TTOP + TH + 8); g.lineTo(TX - 14, TIP - 10); g.lineTo(TX + 14, TIP - 10); g.lineTo(TX + 40, TTOP + TH + 8); g.closePath(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    // 本体
    cyl(g, TX, TTOP, TR, TH, C.steel, C.steelS, C.steelL, [30, TH - 24]);
    circle(g, TX, TTOP - 40, 10, C.steelD, 3); line(g, [TX, TTOP - 30, TX, TTOP - 8], 6);
    // 冷却ジャケット
    box(g, TX - TR + 10, TTOP + 70, 30, 60, 6, C.blue, C.blueS, 3);
    plain(g, '発酵おわり', TX, TTOP + 100, 13, INK, 'center', 900);
    // ホース（透明）：バルブ → 右 → バケツ
    const fc = flowColor();
    const liquid = mixColor(fc, '#ffffff', tease);
    pipe(g, [VX + 14, VY, BUX, VY, BUX, BUTOP - 30], 18, C.glass);
    if (flowX > 0) {
      const L1 = BUX - VX - 14, L2 = BUTOP - 30 - VY, L = (L1 + L2) * flowX;
      const pts = [VX + 14, VY, VX + 14 + Math.min(L, L1), VY];
      if (L > L1) pts.push(BUX, VY + (L - L1));
      line(g, pts, 12, liquid);
      // 流れのつぶつぶ
      for (let i = 0; i < 8; i++) { const u = ((t * 2.4 + i / 8) % 1); const d = u * (L1 + L2) * flowX; const px = d < L1 ? VX + 14 + d : BUX, py = d < L1 ? VY : VY + d - L1; if (d < L) circle(g, px, py, 2.5, holdT > change ? '#fff6' : '#b49a6e', 0); }
    }
    // バルブ
    box(g, VX - 14, VY - 14, 28, 28, 6, C.steelD, undefined, 3);
    g.save(); g.translate(VX, VY - 22); g.rotate(-valveA * Math.PI / 2);
    box(g, -4, -36, 8, 36, 4, C.red, C.redS, 3);
    g.restore();
    // バケツ
    floorShadow(g, BUX, 640, 50);
    cyl(g, BUX, BUTOP, 42, 92, C.steel, C.steelS, undefined, [12]);
    g.save(); g.beginPath(); g.ellipse(BUX, BUTOP, 36, 10, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = '#4a3a30'; g.fillRect(BUX - 50, BUTOP - 20, 100, 40);
    if (bucketY > 0) { g.beginPath(); g.ellipse(BUX, BUTOP + 4, 32, 8, 0, 0, Math.PI * 2); g.fillStyle = YEAST; g.fill(); }
    g.restore();
    g.beginPath(); g.ellipse(BUX, BUTOP, 42, 42 * 0.3, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    for (const b of blobs) circle(g, b.x, b.y, 3, b.c, 0);
    // 色の見本
    box(g, 236, 150, 126, 80, 14, C.cream, undefined, 3.5);
    box(g, 248, 162, 30, 22, 6, YEAST, undefined, 2.5); plain(g, '酵母', 286, 173, 13, INK, 'left', 900);
    box(g, 248, 196, 30, 22, 6, BEER, undefined, 2.5); plain(g, 'ビール→離す', 286, 207, 12, INK, 'left', 900);
    if (!holding && !done) bubble(g, '長押し！', VX, VY - 70, t);
  },
};

function finish() {
  holding = false; done = true; snd?.stop(); snd = null; sfx.clank();
  const d = holdT - change;
  const gr = judgeRacking(d);
  let note = '';
  if (d < GOOD[0]) note = 'まだ酵母が残ってる';
  else if (d < 0) note = 'ちょっと早い';
  else if (d > GOOD[1]) note = 'ビールを捨てすぎ…';
  else if (gr === 'perfect') note = 'ピッタリ！澄んだビールに';
  if (gr !== 'miss') ctx.fx.burst(TX, TTOP + 60, 16, [C.yel, '#fff'], { kind: 'star', speed: 240, size: 8, g: 200 });
  ctx.finish(gr, note, { x: 260, y: 330 });
}
void ({} as G);
