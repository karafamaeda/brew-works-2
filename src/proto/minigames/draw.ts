// 描画の小道具：太い濃い茶のふち、右1/3に影1枚、円柱は楕円カーブ（K=0.30）。docs/visual/README.md のルールどおり。
import { C } from '../../art/palette';
export { C };
import { sfx } from './sfx';

export const W = 390, H = 800;
export const INK: string = C.ink;
export const K = 0.3; // 円柱の楕円のつぶれ方
export const LW = 4; // ふちの太さ

export type G = CanvasRenderingContext2D;

/** path を塗って、右1/3に影を重ねて、ふちを描く */
export function shape(g: G, path: () => void, fill: string, shade?: string, box?: [number, number], lw = LW) {
  g.beginPath(); path(); g.fillStyle = fill; g.fill();
  if (shade && box) {
    g.save(); g.beginPath(); path(); g.clip();
    const [l, r] = box; g.fillStyle = shade; g.fillRect(l + (r - l) * 0.66, -2000, (r - l), 4000);
    g.restore();
  }
  if (lw > 0) { g.beginPath(); path(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}

export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill: string, shade?: string, lw = LW) {
  shape(g, () => rr(g, x, y, w, h, r), fill, shade, [x, x + w], lw);
}

/** 立った円柱。上面の楕円・底のカーブ付き。top は上面の中心の y */
export function cyl(g: G, cx: number, top: number, r: number, h: number, fill: string, shade: string, topFill?: string, bands: number[] = []) {
  const ry = r * K, bot = top + h;
  const body = () => { g.moveTo(cx - r, top); g.lineTo(cx - r, bot); g.ellipse(cx, bot, r, ry, 0, Math.PI, 0, true); g.lineTo(cx + r, top); g.ellipse(cx, top, r, ry, 0, 0, Math.PI, false); g.closePath(); };
  shape(g, body, fill, shade, [cx - r, cx + r]);
  for (const b of bands) { g.beginPath(); g.ellipse(cx, top + b, r, ry, 0, 0, Math.PI, false); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
  if (topFill) { g.beginPath(); g.ellipse(cx, top, r, ry, 0, 0, Math.PI * 2); g.fillStyle = topFill; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); }
}
export function ellipse(g: G, cx: number, cy: number, rx: number, ry: number, fill: string, lw = LW) {
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}
export function circle(g: G, x: number, y: number, r: number, fill: string, lw = LW) { ellipse(g, x, y, r, r, fill, lw); }
export function floorShadow(g: G, cx: number, y: number, rx: number) {
  g.beginPath(); g.ellipse(cx, y, rx, rx * K, 0, 0, Math.PI * 2); g.fillStyle = C.shadow; g.fill();
}
export function line(g: G, pts: number[], w = LW, color = INK) {
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.lineWidth = w; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
/** 太いパイプ（中身の色＋ふち） */
export function pipe(g: G, pts: number[], w: number, fill: string) {
  line(g, pts, w + LW * 2, INK); line(g, pts, w, fill);
}

/** ふち付きの文字（白文字に濃いふち） */
export function text(g: G, s: string, x: number, y: number, size: number, fill = '#fff', align: CanvasTextAlign = 'center', stroke = INK, sw = 0) {
  g.font = `900 ${size}px "Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Arial Rounded MT Bold",system-ui,sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = sw || Math.max(3, size / 5); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
export function plain(g: G, s: string, x: number, y: number, size: number, fill = INK, align: CanvasTextAlign = 'center', weight = 700) {
  g.font = `${weight} ${size}px "Hiragino Maru Gothic ProN","M PLUS Rounded 1c",system-ui,sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, x, y);
}

/** 吹き出し（黄色。作業の呼びかけ） */
export function bubble(g: G, s: string, x: number, y: number, t: number, fill: string = C.yel) {
  const bob = Math.sin(t * 6) * 3;
  g.font = `900 18px system-ui,sans-serif`;
  const w = g.measureText(s).width + 28, h = 36, yy = y + bob;
  shape(g, () => { rr(g, x - w / 2, yy - h, w, h, 12); g.moveTo(x - 8, yy - 1); g.lineTo(x, yy + 10); g.lineTo(x + 8, yy - 1); }, fill, undefined, undefined, 3.5);
  g.beginPath(); g.rect(x - 7, yy - 4, 14, 4); g.fillStyle = fill; g.fill();
  plain(g, s, x, yy - h / 2, 18, INK, 'center', 900);
}

/** 部屋の背景（B案：階ごとに部屋の色を変える） */
export type Room = 'tile' | 'steel' | 'cellar' | 'bar' | 'wood' | 'pipes';
export function room(g: G, kind: Room, y0: number, y1: number, floorY: number) {
  const h = y1 - y0;
  const wall: Record<Room, [string, string]> = {
    tile: ['#f4ead6', '#e8dcc2'], steel: ['#e4eaec', '#d3dbde'], cellar: ['#dcebf2', '#c6dce6'],
    bar: ['#3b2a20', '#33241b'], wood: ['#d9b27c', '#c99f68'], pipes: ['#e9e2d4', '#ddd3c1'],
  };
  const [a, b] = wall[kind];
  g.fillStyle = a; g.fillRect(0, y0, W, h);
  g.fillStyle = b;
  if (kind === 'tile' || kind === 'pipes') { for (let y = y0; y < floorY; y += 30) for (let x = ((y - y0) / 30) % 2 ? -15 : 0; x < W; x += 30) { g.fillRect(x, y, 29, 1.5); g.fillRect(x, y, 1.5, 29); } }
  if (kind === 'steel') { for (let x = 0; x < W; x += 78) g.fillRect(x, y0, 3, floorY - y0); }
  if (kind === 'cellar') { for (let y = y0 + 20; y < floorY; y += 44) g.fillRect(0, y, W, 4); }
  if (kind === 'bar') {
    for (let x = 0; x < W; x += 26) g.fillRect(x, y0, 3, floorY - y0);
    // 電球の飾り
    g.beginPath(); g.moveTo(0, y0 + 30); g.quadraticCurveTo(W / 2, y0 + 70, W, y0 + 30); g.strokeStyle = '#1e1510'; g.lineWidth = 2; g.stroke();
    const cols = [C.yel, C.red, C.green, C.yel, C.blue, C.yel, C.red];
    for (let i = 1; i < 8; i++) { const x = (W / 8) * i, t = x / W, yy = y0 + 30 + 4 * 40 * t * (1 - t) * 1.0 + 2; circle(g, x, yy + 6, 5, cols[i - 1], 0); }
  }
  if (kind === 'wood') { for (let y = y0; y < floorY; y += 34) g.fillRect(0, y, W, 3); }
  // 床
  const floorCol: Record<Room, [string, string]> = {
    tile: [C.floor, C.floor2], steel: ['#c9d1d4', '#b8c1c5'], cellar: ['#b9cfd9', '#a9c1cc'],
    bar: [C.wall, C.wall2], wood: [C.woodS, '#966030'], pipes: [C.floor, C.floor2],
  };
  const [f1, f2] = floorCol[kind];
  g.fillStyle = f1; g.fillRect(0, floorY, W, y1 - floorY);
  g.fillStyle = f2; for (let y = floorY + 14; y < y1; y += 26) g.fillRect(0, y, W, 3);
  g.fillStyle = INK; g.fillRect(0, floorY - 2, W, 4);
}

// ---------------------------------------------------------------- エフェクト
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'dot' | 'star' | 'drop' | 'ring' | 'square' | 'steam'; g: number; rot: number; vr: number };
type Pop = { s: string; x: number; y: number; life: number; max: number; size: number; color: string; rise: number };
type Coin = { x: number; y: number; t: number; dur: number; sx: number; sy: number; cx: number; cy: number; value: number };

export class Fx {
  ps: P[] = [];
  pops: Pop[] = [];
  coins: Coin[] = [];
  shakeT = 0; shakeA = 0;
  flashT = 0; flashColor = '#fff';
  onCoin: (v: number) => void = () => { };
  coinTarget = { x: 44, y: 34 };

  burst(x: number, y: number, n: number, color: string | string[], o: Partial<{ speed: number; size: number; kind: P['kind']; g: number; life: number; up: number; spread: number; dir: number }> = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + (Math.random() - 0.5) * (o.spread ?? 1) : Math.random() * Math.PI * 2;
      const sp = (o.speed ?? 200) * (0.4 + Math.random() * 0.8);
      const life = (o.life ?? 0.7) * (0.6 + Math.random() * 0.6);
      const col = Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color;
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up ?? 0), life, max: life, size: (o.size ?? 5) * (0.6 + Math.random() * 0.8), color: col, kind: o.kind ?? 'dot', g: o.g ?? 500, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10 });
    }
  }
  ring(x: number, y: number, color: string, size = 60) { this.ps.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size, color, kind: 'ring', g: 0, rot: 0, vr: 0 }); }
  pop(s: string, x: number, y: number, size = 36, color = '#fff', life = 1.0, rise = 40) { this.pops.push({ s, x, y, life, max: life, size, color, rise }); }
  shake(a: number, t = 0.25) { this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t); }
  flash(color = '#fff', t = 0.15) { this.flashColor = color; this.flashT = t; }
  /** コインが弧を描いて上のコイン表示へ飛ぶ */
  coinsFly(x: number, y: number, n: number, value: number) {
    for (let i = 0; i < n; i++) {
      const sx = x + (Math.random() - 0.5) * 60, sy = y + (Math.random() - 0.5) * 30;
      this.coins.push({ x: sx, y: sy, sx, sy, t: -i * 0.05, dur: 0.55 + Math.random() * 0.2, cx: sx + (Math.random() - 0.5) * 160, cy: sy - 120 - Math.random() * 80, value: i === n - 1 ? value : 0 });
    }
  }
  update(dt: number) {
    for (const p of this.ps) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.kind === 'steam') { p.vx *= 0.98; p.size += dt * 14; } }
    this.ps = this.ps.filter((p) => p.life > 0);
    for (const p of this.pops) p.life -= dt;
    this.pops = this.pops.filter((p) => p.life > 0);
    for (const c of this.coins) {
      c.t += dt;
      const u = Math.max(0, Math.min(1, c.t / c.dur)), e = u * u;
      const tx = this.coinTarget.x, ty = this.coinTarget.y;
      c.x = (1 - e) * (1 - e) * c.sx + 2 * (1 - e) * e * c.cx + e * e * tx;
      c.y = (1 - e) * (1 - e) * c.sy + 2 * (1 - e) * e * c.cy + e * e * ty;
      if (u >= 1) { c.t = 999; sfx.coin(); this.onCoin(c.value); }
    }
    this.coins = this.coins.filter((c) => c.t < 999);
    this.shakeT -= dt; this.flashT -= dt;
  }
  offset(): [number, number] {
    if (this.shakeT <= 0) return [0, 0];
    const a = this.shakeA * Math.min(1, this.shakeT / 0.2);
    return [(Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 2 * a];
  }
  draw(g: G) {
    for (const p of this.ps) {
      const k = p.life / p.max;
      g.globalAlpha = Math.min(1, k * 2);
      if (p.kind === 'dot') circle(g, p.x, p.y, p.size * (0.5 + k * 0.5), p.color, 0);
      else if (p.kind === 'square') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); g.restore(); }
      else if (p.kind === 'drop') { g.beginPath(); g.ellipse(p.x, p.y, p.size * 0.6, p.size, Math.atan2(p.vy, p.vx) + Math.PI / 2, 0, Math.PI * 2); g.fillStyle = p.color; g.fill(); }
      else if (p.kind === 'steam') { g.globalAlpha = k * 0.7; circle(g, p.x, p.y, p.size, p.color, 0); }
      else if (p.kind === 'star') star(g, p.x, p.y, p.size * (0.4 + k * 0.6), p.color, p.rot);
      else if (p.kind === 'ring') { g.beginPath(); g.arc(p.x, p.y, p.size * (1.2 - k), 0, Math.PI * 2); g.lineWidth = 6 * k; g.strokeStyle = p.color; g.stroke(); }
    }
    g.globalAlpha = 1;
    for (const p of this.pops) {
      const age = p.max - p.life, k = p.life / p.max;
      const sc = age < 0.12 ? 0.4 + (age / 0.12) * 0.9 : age < 0.22 ? 1.3 - ((age - 0.12) / 0.1) * 0.3 : 1;
      g.save(); g.globalAlpha = Math.min(1, k * 3);
      g.translate(p.x, p.y - (1 - k) * p.rise); g.scale(sc, sc);
      text(g, p.s, 0, 0, p.size, p.color);
      g.restore();
    }
    for (const c of this.coins) if (c.t >= 0) coinIcon(g, c.x, c.y, 11);
  }
  drawFlash(g: G) {
    if (this.flashT > 0) { g.globalAlpha = Math.min(0.6, this.flashT * 4); g.fillStyle = this.flashColor; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}

export function star(g: G, x: number, y: number, r: number, color: string, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.28 : r; const a = (i / 8) * Math.PI * 2; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  g.closePath(); g.fillStyle = color; g.fill(); g.restore();
}
export function coinIcon(g: G, x: number, y: number, r: number) {
  circle(g, x, y, r, C.yel, 2.5);
  g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = C.yelS; g.stroke();
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export function mixColor(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join('');
}
