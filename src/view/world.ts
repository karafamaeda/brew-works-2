// マップの描画（v3 の見た目：B 建物の断面、太いふち、部屋ごとの背景。docs/visual）。
// ゲームの中身は見るだけで変えない。押せる場所（Hit）を毎フレーム作って入力側に渡す。
import { C, INK, box, circle, cyl, ellipse, floorShadow, line, pipe, plain, room, rr, shape, text, coinIcon, star, type G, type Room } from '../proto/minigames/draw.ts';
import type { Camera } from './camera.ts';
import { inView } from './camera.ts';
import type { GameState, Job } from '../core/state.ts';
import { styleById } from '../data/tuning.ts';
import { t } from '../core/i18n.ts';
import type { StringKey } from '../data/strings.ts';

export const W = 390, H = 800, TOP = 56, BOTTOM = 76;
export const VIEW_H = H - TOP - BOTTOM;
export const ROW = 150;
export const WORLD_W = W * 3, WORLD_H = ROW * 6;

export interface Hit { id: string; x: number; y: number; w: number; h: number; tap: () => void }

/** 演出（ワールド座標）：ケグが飛ぶ、お客さんが飲む、工事 */
export interface WorldFx {
  flyers: { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; color: string }[];
  drinking: { seat: number; t: number; color: string }[];
  build: number; // 工事の演出の残り秒
  steam: { x: number; y: number; t: number }[];
}
export const makeWorldFx = (): WorldFx => ({ flyers: [], drinking: [], build: 0, steam: [] });

export interface WorldFrame {
  g: G;
  s: GameState;
  cam: Camera;
  now: number; // 秒
  hits: Hit[];
  wfx: WorldFx;
  onJob: (j: Job) => void;
  onFocus: (wx: number, wy: number) => void;
  onArea: (id: string) => void;
}

const COLX = { left: 0, center: W, right: W * 2 };
const rowY = (r: number) => (r - 1) * ROW;

// ---------------------------------------------------------------- 位置
export function tankPos(i: number, n: number) {
  const step = Math.min(96, 300 / Math.max(2, n));
  return { x: COLX.center + 58 + i * step, y: rowY(4) + 52 };
}
export function seatPos(i: number, n: number) {
  const step = 340 / n;
  return { x: COLX.center + 25 + (i + 0.5) * step, y: rowY(1) + 150 };
}
export function tapPos(i: number, n: number) {
  const step = 300 / n;
  return { x: COLX.center + 45 + (i + 0.5) * step, y: rowY(2) + 70 };
}
export const KETTLE = { x: COLX.center + 268, y: rowY(5) + 60 };
export const WASHER = { x: COLX.left + 195, y: rowY(4) + 70 };
export const FRIDGE = { x: COLX.center + 160, y: rowY(3) + 80 };
export const MATERIALS = { x: COLX.center, y: rowY(6), w: W, h: ROW };

/** 作業の吹き出しを出すワールド座標 */
export function jobAnchor(s: GameState, j: Job): { x: number; y: number } {
  switch (j.kind) {
    case 'brew': return { x: KETTLE.x, y: KETTLE.y - 34 };
    case 'rack': case 'keg': { const p = tankPos(j.slot, s.tanks.length); return { x: p.x, y: p.y - 22 }; }
    case 'pour': { const n = s.counts.seats, p = seatPos(j.slot, n); return { x: p.x, y: p.y - 50 - (n > 6 ? (j.slot % 2) * 30 : 0) }; }
    case 'wash': return { x: WASHER.x, y: WASHER.y - 40 };
  }
}

export const styleColor = (id: string) => styleById(id)?.color ?? '#b59a6a';
const styleShort = (id: string) => t(`style.${id}` as StringKey).replace('エール', '').replace(' Ale', '') || '?';

// ---------------------------------------------------------------- 部品
function keg(g: G, x: number, y: number, r: number, band?: string) {
  floorShadow(g, x, y + r * 1.9, r * 1.1);
  cyl(g, x, y, r, r * 1.8, C.steel, C.steelS, C.steelL, [r * 0.45, r * 1.3]);
  if (band) { g.save(); g.beginPath(); g.rect(x - r, y + r * 0.7, r * 2, r * 0.35); g.clip(); g.beginPath(); g.ellipse(x, y + r * 0.85, r, r * 0.6, 0, 0, Math.PI * 2); g.fillStyle = band; g.fill(); g.restore(); g.beginPath(); g.ellipse(x, y + r * 0.7, r - 1, r * 0.3, 0, 0, Math.PI); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
}

function person(g: G, x: number, y: number, seed: number, happy: boolean) {
  const hair = ['#5a3a26', '#2b2b2b', '#c9562a', '#e0b050', '#8a6a4a'];
  const shirt = [C.red, C.blue, C.green, '#8a5ab0', '#e08a3a'];
  box(g, x - 20, y - 6, 40, 40, 14, shirt[seed % 5], undefined, 3);
  circle(g, x, y - 24, 17, C.skin, 3);
  g.beginPath(); g.arc(x, y - 28, 17, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = hair[(seed * 7) % 5]; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(x - 6, y - 22, 2, 0, 7); g.fill(); g.beginPath(); g.arc(x + 6, y - 22, 2, 0, 7); g.fill();
  g.beginPath(); if (happy) g.arc(x, y - 17, 5, 0.1, Math.PI - 0.1); else g.arc(x, y - 14, 2.5, 0, 7); g.lineWidth = 2.5; g.stroke();
}

function glass(g: G, x: number, y: number, color: string) {
  shape(g, () => { g.moveTo(x - 9, y - 26); g.lineTo(x - 7, y); g.lineTo(x + 7, y); g.lineTo(x + 9, y - 26); g.closePath(); }, color, undefined, undefined, 2.5);
  g.fillStyle = '#fffaf0'; g.fillRect(x - 8, y - 26, 16, 6); g.lineWidth = 2.5; g.strokeStyle = INK; g.strokeRect(x - 8.5, y - 26, 17, 0.1);
}

function label(g: G, s: string, x: number, y: number, fill: string = C.cream, color: string = INK, size = 13) {
  g.font = `900 ${size}px system-ui,sans-serif`;
  const w = g.measureText(s).width + 22;
  box(g, x - w / 2, y - 12, w, 24, 12, fill, undefined, 2.5);
  plain(g, s, x, y, size, color, 'center', 900);
}

function lockSign(g: G, x: number, y: number, name: string, sub: string) {
  box(g, x - 100, y - 32, 200, 64, 12, C.cream, undefined, 3);
  // 鍵（線のアイコン）
  g.beginPath(); g.arc(x - 72, y - 6, 8, Math.PI, 0); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  box(g, x - 84, y - 6, 24, 20, 4, C.yel, undefined, 3);
  plain(g, name, x + 16, y - 10, 15, INK, 'center', 900);
  plain(g, sub, x + 16, y + 13, 11, C.red, 'center', 900);
}

// ---------------------------------------------------------------- 部屋
function roomAt(g: G, col: number, row: number, rows: number, kind: Room) {
  g.save(); g.translate(col * W, 0);
  room(g, kind, rowY(row), rowY(row) + rows * ROW, rowY(row) + rows * ROW - 20);
  g.restore();
}

function lockedRoom(g: G, col: number, row: number, rows: number, name: StringKey, lv: number, soon: boolean) {
  const x = col * W, y = rowY(row), h = rows * ROW;
  g.fillStyle = '#3b2a20'; g.fillRect(x, y, W, h);
  g.fillStyle = '#33241b'; for (let k = x; k < x + W; k += 26) g.fillRect(k, y, 3, h);
  g.fillStyle = INK; g.fillRect(x, y + h - 4, W, 4);
  lockSign(g, x + W / 2, y + h / 2, t(name), soon ? t('sign.soon') : t('sign.unlock', { n: lv }));
}

function drawTaproom(f: WorldFrame) {
  const { g, s, now } = f;
  const x0 = COLX.center, y0 = 0;
  roomAt(g, 1, 1, 2, 'bar');
  // 窓（夜）
  for (const wx of [x0 + 22, x0 + 298]) { box(g, wx, y0 + 36, 70, 56, 8, '#203a63', undefined, 3); g.fillStyle = C.yel; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(wx + 12 + k * 15, y0 + 50 + (k % 2) * 18, 2.5, 0, 7); g.fill(); } }
  // 看板
  box(g, x0 + 130, y0 + 28, 130, 34, 17, '#2a1d16', undefined, 0);
  text(g, 'TAPROOM', x0 + 195, y0 + 46, 18, C.yel, 'center', '', 0);
  // お客さん（注文待ち・飲んでいる人）
  const n = s.counts.seats;
  for (let i = 0; i < n; i++) {
    const p = seatPos(i, n);
    const job = s.jobs.find((j) => j.kind === 'pour' && j.slot === i);
    const dr = f.wfx.drinking.find((d) => d.seat === i);
    const sc = Math.min(1, 340 / n / 46);
    g.save(); g.translate(p.x, p.y); g.scale(sc, sc);
    if (job) person(g, 0, 0, job.id, false);
    else if (dr) { person(g, 0, 0, i + 3, true); glass(g, 16, 26, dr.color); }
    g.restore();
  }
  // カウンター
  box(g, x0 + 10, y0 + 150, W - 20, 64, 10, C.wood, C.woodS, 4);
  g.fillStyle = C.woodS; for (let k = 1; k < 4; k++) g.fillRect(x0 + 10 + k * 92, y0 + 160, 3, 50);
  box(g, x0 + 4, y0 + 146, W - 8, 14, 7, C.woodL, undefined, 3.5);
  // OPEN の札（まだ売っていないとき）
  if (!s.taps.some(Boolean) && !s.stats.orders) { box(g, x0 + 160, y0 + 168, 70, 28, 6, C.green, undefined, 3); plain(g, 'OPEN', x0 + 195, y0 + 182, 14, '#fff', 'center', 900); }
  // タップ（カウンターの下、レンガの壁）
  g.fillStyle = C.wall; g.fillRect(x0, y0 + 214, W, 66);
  g.fillStyle = C.wall2; for (let yy = y0 + 222; yy < y0 + 280; yy += 14) for (let xx = x0 + ((yy / 14) % 2 ? 0 : 14); xx < x0 + W; xx += 28) g.fillRect(xx, yy, 26, 2);
  const nt = s.taps.length;
  pipe(g, [x0 + 30, y0 + 270, x0 + W - 30, y0 + 270], 8, C.steel);
  for (let i = 0; i < nt; i++) {
    const p = tapPos(i, nt), tap = s.taps[i];
    const col = tap ? styleColor(tap.style) : C.steelS;
    line(g, [p.x, y0 + 270, p.x, y0 + 252], 6, INK);
    box(g, p.x - 7, y0 + 218, 14, 30, 6, col, undefined, 3);
    if (tap) {
      const k = tap.left / 20;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(p.x - 18, y0 + 274, 36, 6);
      g.fillStyle = C.hop; g.fillRect(p.x - 18, y0 + 274, 36 * k, 6);
      text(g, styleShort(tap.style), p.x, y0 + 262, 11, '#fff', 'center', INK, 3);
    } else plain(g, t('tap.empty'), p.x, y0 + 262, 11, '#e9d8bd', 'center', 700);
  }
  g.fillStyle = INK; g.fillRect(x0, y0 + 296, W, 4);
  void now;
}

function drawFridge(f: WorldFrame) {
  const { g, s } = f;
  const x0 = COLX.center, y0 = rowY(3);
  roomAt(g, 1, 3, 1, 'cellar');
  box(g, x0 + 14, y0 + 26, 262, 100, 14, '#eef7fb', undefined, 4);
  box(g, x0 + 24, y0 + 36, 242, 80, 8, '#bfe0ee', undefined, 0);
  const m = s.counts.fridgeSlots;
  for (let i = 0; i < m; i++) {
    const k = s.fridge[i];
    const kx = x0 + 44 + i * 29, ky = y0 + 58;
    if (k) keg(g, kx, ky, 11, styleColor(k.style));
    else { g.globalAlpha = 0.25; keg(g, kx, ky, 11); g.globalAlpha = 1; }
  }
  label(g, t('fridge.n', { n: s.fridge.length, m }), x0 + 145, y0 + 26, C.cream);
  label(g, t('area.fridge'), x0 + 330, y0 + 36);
  box(g, x0 + 300, y0 + 62, 60, 26, 13, C.blue, undefined, 2.5); plain(g, '2℃', x0 + 330, y0 + 75, 13, '#fff', 'center', 900);
}

function drawFermenters(f: WorldFrame) {
  const { g, s, now } = f;
  const x0 = COLX.center, y0 = rowY(4);
  roomAt(g, 1, 4, 1, 'steel');
  pipe(g, [x0, y0 + 14, x0 + W, y0 + 14], 6, C.blue);
  label(g, t('area.fermenter'), x0 + 320, y0 + 30);
  const n = s.tanks.length;
  const r = n > 2 ? 20 : 26;
  s.tanks.forEach((tk, i) => {
    const p = tankPos(i, n);
    floorShadow(g, p.x, y0 + 128, r + 6);
    // 脚
    line(g, [p.x - r + 4, p.y + 56, p.x - r - 2, y0 + 128], 4); line(g, [p.x + r - 4, p.y + 56, p.x + r + 2, y0 + 128], 4);
    // 円すいの底
    shape(g, () => { g.moveTo(p.x - r, p.y + 44); g.lineTo(p.x, p.y + 74); g.lineTo(p.x + r, p.y + 44); g.closePath(); }, C.steel, C.steelS, [p.x - r, p.x + r]);
    cyl(g, p.x, p.y, r, 46, C.steel, C.steelS, C.steelL, [16]);
    // のぞき窓：中身の色
    const fill = tk.phase === 'empty' ? '#dfe6e9' : tk.phase === 'ferment' ? '#e2c48e' : styleColor(tk.style ?? 'pale_ale');
    box(g, p.x - 5, p.y + 8, 10, 28, 5, fill, undefined, 2.5);
    if (tk.phase === 'ferment') {
      const k = 1 - Math.max(0, tk.until - s.time) / Math.max(1, tk.dur);
      box(g, p.x - r, p.y - 34, r * 2, 10, 5, '#ffffffcc', undefined, 2);
      g.fillStyle = C.hop; g.beginPath(); rr(g, p.x - r + 1.5, p.y - 32.5, (r * 2 - 3) * Math.min(1, k), 7, 3.5); g.fill();
      // ぷくぷく
      for (let b = 0; b < 3; b++) { const ph = (now * 1.4 + b * 0.33 + i * 0.2) % 1; g.globalAlpha = 1 - ph; circle(g, p.x - 8 + b * 8, p.y - 8 - ph * 16, 3, '#fff', 1.5); g.globalAlpha = 1; }
    }
    if (tk.phase === 'beer' || tk.phase === 'rack') {
      if (tk.style) label(g, styleShort(tk.style), p.x, p.y - 30, C.cream, INK, 11);
    }
  });
}

function drawBrewhouse(f: WorldFrame) {
  const { g, s, now } = f;
  const x0 = COLX.center, y0 = rowY(5);
  roomAt(g, 1, 5, 1, 'tile');
  label(g, t('area.brewhouse'), x0 + 70, y0 + 20);
  pipe(g, [x0, y0 + 46, x0 + W, y0 + 46], 6, C.steel);
  // ミル
  const mx = x0 + 52, fy = y0 + 128;
  floorShadow(g, mx, fy, 28);
  shape(g, () => { g.moveTo(mx - 26, y0 + 52); g.lineTo(mx + 26, y0 + 52); g.lineTo(mx + 10, y0 + 78); g.lineTo(mx - 10, y0 + 78); g.closePath(); }, C.steel, C.steelS, [mx - 26, mx + 26]);
  box(g, mx - 20, y0 + 78, 40, 38, 6, C.steel, C.steelS);
  box(g, mx + 18, y0 + 86, 14, 20, 4, C.green, undefined, 3);
  circle(g, mx, y0 + 96, 8, C.steelL, 3);
  line(g, [mx - 14, y0 + 116, mx - 16, fy], 4); line(g, [mx + 14, y0 + 116, mx + 16, fy], 4);
  // マッシュタン
  const tx = x0 + 150;
  floorShadow(g, tx, fy, 34);
  line(g, [tx - 22, y0 + 110, tx - 24, fy], 4); line(g, [tx + 22, y0 + 110, tx + 24, fy], 4);
  cyl(g, tx, y0 + 70, 32, 40, C.steel, C.steelS, s.jobs.some((j) => j.kind === 'brew') ? C.steelL : '#e9c46a', [14]);
  circle(g, tx - 12, y0 + 96, 6, C.cream, 2.5);
  // 今日の仕込み
  box(g, x0 + 196, y0 + 60, 26, 52, 5, C.steelD, undefined, 3);
  box(g, x0 + 200, y0 + 66, 18, 12, 3, C.green, undefined, 2);
  // ケトル
  const kx = KETTLE.x;
  floorShadow(g, kx, fy, 38);
  line(g, [kx - 26, y0 + 112, kx - 28, fy], 4); line(g, [kx + 26, y0 + 112, kx + 28, fy], 4);
  pipe(g, [kx, y0 + 46, kx, y0 + 70], 10, C.steel);
  cyl(g, kx, y0 + 74, 36, 40, C.steel, C.steelS, C.steelL, [16]);
  circle(g, kx - 4, y0 + 98, 9, '#e9c46a', 3);
  // 湯気（仕込み中・待ち）
  for (let b = 0; b < 3; b++) { const ph = (now * 0.8 + b * 0.33) % 1; g.globalAlpha = (1 - ph) * 0.7; circle(g, kx - 10 + b * 10, y0 + 40 - ph * 30, 5 + ph * 6, '#fff', 0); g.globalAlpha = 1; }
  // 冷却（表示だけ。03章の決定）
  const cx = x0 + 350;
  box(g, cx - 14, y0 + 58, 28, 44, 5, C.steel, C.steelS, 3);
  g.fillStyle = INK; for (let k = 0; k < 5; k++) g.fillRect(cx - 9 + k * 4.5, y0 + 64, 1.6, 32);
  pipe(g, [cx - 14, y0 + 70, kx + 30, y0 + 70], 4, C.red);
  label(g, t('area.cooling'), cx, y0 + 116, C.blue, '#fff', 11);
}

const CRATES: { group: 'malt' | 'hop' | 'yeast' | 'water' | 'adj'; key: StringKey; color: string }[] = [
  { group: 'malt', key: 'group.malt', color: C.sack },
  { group: 'hop', key: 'group.hop', color: C.hop },
  { group: 'yeast', key: 'group.yeast', color: '#8fa7d6' },
  { group: 'water', key: 'group.water', color: '#cfe7f2' },
  { group: 'adj', key: 'group.adj', color: '#d8c9b4' },
];

export function crateCounts(s: GameState, ingGroup: (id: string) => string): Record<string, number> {
  const c: Record<string, number> = {};
  for (const id of s.owned) { const gr = ingGroup(id); c[gr] = (c[gr] ?? 0) + 1; }
  return c;
}

function drawMaterials(f: WorldFrame, counts: Record<string, number>) {
  const { g } = f;
  const x0 = COLX.center, y0 = rowY(6);
  roomAt(g, 1, 6, 1, 'wood');
  label(g, t('area.materials'), x0 + 340, y0 + 22);
  CRATES.forEach((c, i) => {
    const x = x0 + 10 + i * 66, y = y0 + 44;
    const locked = c.group === 'adj' || c.group === 'water';
    g.globalAlpha = locked ? 0.55 : 1;
    // 中身（袋・ホップ・ビン）
    if (c.group === 'malt') { shape(g, () => { g.moveTo(x + 10, y + 26); g.quadraticCurveTo(x + 30, y - 4, x + 52, y + 26); g.closePath(); }, C.sack, C.sackS, [x + 10, x + 52]); }
    if (c.group === 'hop') for (let k = 0; k < 3; k++) ellipse(g, x + 16 + k * 14, y + 18, 9, 12, C.hop, 2.5);
    if (c.group === 'yeast') for (let k = 0; k < 2; k++) box(g, x + 14 + k * 18, y + 4, 14, 24, 4, k ? '#a58bd0' : C.blue, undefined, 2.5);
    if (c.group === 'water') box(g, x + 22, y, 18, 28, 5, '#cfe7f2', undefined, 2.5);
    box(g, x, y + 24, 60, 50, 6, C.wood, C.woodS, 3.5);
    plain(g, t(c.key), x + 30, y + 54, 13, INK, 'center', 900);
    g.globalAlpha = 1;
    const n = counts[c.group] ?? 0;
    if (!locked && n) { circle(g, x + 54, y + 26, 11, C.yel, 2.5); plain(g, String(n), x + 54, y + 26, 12, INK, 'center', 900); }
    if (locked) { g.beginPath(); g.arc(x + 30, y + 6, 7, Math.PI, 0); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); box(g, x + 21, y + 6, 18, 14, 3, C.steelD, undefined, 2.5); }
  });
  f.hits.push({ id: 'area:materials', x: MATERIALS.x, y: MATERIALS.y, w: MATERIALS.w, h: MATERIALS.h, tap: () => f.onArea('materials') });
}

function drawKegwash(f: WorldFrame) {
  const { g, s } = f;
  const x0 = COLX.left, y0 = rowY(4);
  roomAt(g, 0, 4, 1, 'pipes');
  label(g, t('area.kegwash'), x0 + 320, y0 + 22);
  // よごれ
  for (let k = 0; k < Math.min(4, s.kegsDirty); k++) keg(g, x0 + 40 + (k % 2) * 30, y0 + 60 - Math.floor(k / 2) * 30 + 20, 12, '#8a7a5a');
  label(g, t('kegwash.dirty', { n: s.kegsDirty }), x0 + 58, y0 + 22, C.cream, INK, 11);
  // 洗い場
  floorShadow(g, WASHER.x, y0 + 128, 56);
  line(g, [WASHER.x - 40, y0 + 110, WASHER.x - 42, y0 + 128], 4); line(g, [WASHER.x + 40, y0 + 110, WASHER.x + 42, y0 + 128], 4);
  box(g, WASHER.x - 52, y0 + 70, 104, 42, 8, C.steel, C.steelS);
  box(g, WASHER.x - 44, y0 + 72, 88, 10, 5, C.blue, undefined, 2.5);
  if (s.jobs.some((j) => j.kind === 'wash')) for (let k = 0; k < 4; k++) circle(g, WASHER.x - 30 + k * 18, y0 + 70, 8, '#fff', 2.5);
  pipe(g, [WASHER.x + 40, y0 + 70, WASHER.x + 40, y0 + 46, WASHER.x + 20, y0 + 46], 5, C.steel);
  // きれい
  for (let k = 0; k < Math.min(4, s.kegsClean); k++) keg(g, x0 + 282 + (k % 2) * 30, y0 + 80 - Math.floor(k / 2) * 30, 12);
  label(g, t('kegwash.clean', { n: s.kegsClean }), x0 + 300, y0 + 122, C.cream, INK, 11);
}

// ---------------------------------------------------------------- 吹き出し・矢印
function urgency(s: GameState, j: Job): number {
  if (j.deadline === null || j.frozen) return 0.2;
  return 1 - (j.deadline - s.time) / (j.deadline - j.born);
}
const jobText = (j: Job) => (j.kind === 'pour' && j.style ? styleShort(j.style) : t(`job.${j.kind}` as StringKey));

function drawBubble(f: WorldFrame, j: Job) {
  const { g, s, now } = f;
  const p = jobAnchor(s, j);
  const u = urgency(s, j);
  const fill = u > 0.7 ? C.red : u > 0.45 ? C.yel : '#fffaf0';
  const label2 = jobText(j);
  g.font = '900 15px system-ui,sans-serif';
  const w = Math.max(56, g.measureText(label2).width + 26), h = 30;
  const bob = Math.sin(now * 5 + j.id) * 2.5;
  const x = p.x, y = p.y + bob;
  shape(g, () => { rr(g, x - w / 2, y - h, w, h, 13); g.moveTo(x - 7, y - 1); g.lineTo(x, y + 9); g.lineTo(x + 7, y - 1); }, fill, undefined, undefined, 3);
  g.fillStyle = fill; g.fillRect(x - 6, y - 4, 12, 4);
  plain(g, label2, x, y - h / 2, 15, u > 0.7 ? '#fff' : INK, 'center', 900);
  // 待ちゲージ（お客さん）
  if (j.deadline !== null && !j.frozen) {
    g.fillStyle = 'rgba(58,46,39,.35)'; g.fillRect(x - w / 2 + 8, y - 6, w - 16, 3);
    g.fillStyle = u > 0.7 ? '#fff' : C.green; g.fillRect(x - w / 2 + 8, y - 6, (w - 16) * (1 - u), 3);
  }
  f.hits.push({ id: 'job:' + j.id, x: x - w / 2 - 8, y: y - h - 10, w: w + 16, h: h + 30, tap: () => f.onJob(j) });
}

/** 画面外の「今やって！」を、端の矢印で知らせる（03章 3-2） */
export function drawEdgeArrows(f: WorldFrame) {
  const { g, s, cam } = f;
  const cx = W / 2, cy = TOP + VIEW_H / 2;
  const used: { x: number; y: number }[] = [];
  for (const j of s.jobs) {
    const p = jobAnchor(s, j);
    if (inView(cam, p.x, p.y, 10)) continue;
    const dx = p.x - cam.x - cx, dy = p.y - cam.y + TOP - cy;
    const m = 30;
    const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (VIEW_H / 2 - m) / Math.abs(dy || 1e-6));
    let ax = cx + dx * k, ay = cy + dy * k;
    // 上は醸造長の吹き出しと目標の帯があるので、少し下に出す
    ay = Math.max(TOP + 96, Math.min(TOP + VIEW_H - 30, ay));
    // 重なったら、重ならなくなるまでずらす
    for (let tries = 0; tries < 8 && used.some((u) => Math.hypot(u.x - ax, u.y - ay) < 48); tries++) {
      if (Math.abs(dx) > Math.abs(dy)) ay += 50; else ax += ax > W / 2 ? -54 : 54;
    }
    used.push({ x: ax, y: ay });
    const u = urgency(s, j);
    const blink = u > 0.7 && Math.floor(f.now * 4) % 2 === 0;
    const fill = blink ? C.redS : u > 0.7 ? C.red : u > 0.45 ? C.yel : C.cream;
    g.save(); g.translate(ax, ay); g.rotate(Math.atan2(dy, dx));
    shape(g, () => { g.moveTo(30, 0); g.lineTo(16, -11); g.lineTo(16, 11); g.closePath(); }, fill, undefined, undefined, 3);
    g.restore();
    circle(g, ax, ay, 21, fill, 3);
    plain(g, jobText(j).slice(0, 4), ax, ay, 10, u > 0.7 ? '#fff' : INK, 'center', 900);
    f.hits.push({ id: 'edge:' + j.id, x: ax - 26, y: ay - 26, w: 52, h: 52, tap: () => f.onFocus(p.x, p.y) });
  }
}

// ---------------------------------------------------------------- 全体
export function drawWorld(f: WorldFrame, counts: Record<string, number>) {
  const { g, s, cam } = f;
  g.save();
  g.beginPath(); g.rect(0, TOP, W, VIEW_H); g.clip();
  g.translate(-Math.round(cam.x), TOP - Math.round(cam.y));
  const vis = (x: number, y: number, w: number, h: number) => x < cam.x + W && x + w > cam.x && y < cam.y + VIEW_H && y + h > cam.y;
  // 屋根（店の上。吹き出しの下に店が来るように見られる）
  if (cam.y < 0) {
    g.fillStyle = '#2a1d16'; g.fillRect(0, cam.y, WORLD_W, -cam.y);
    g.fillStyle = C.wall2; for (let x = 0; x < WORLD_W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 20, -18); g.lineTo(x + 40, 0); g.fill(); }
  }
  // 真ん中
  if (vis(W, 0, W, 300)) drawTaproom(f);
  if (vis(W, rowY(3), W, ROW)) drawFridge(f);
  if (vis(W, rowY(4), W, ROW)) drawFermenters(f);
  if (vis(W, rowY(5), W, ROW)) drawBrewhouse(f);
  if (vis(W, rowY(6), W, ROW)) drawMaterials(f, counts);
  // 左右（試作1で動くのはケグ洗浄だけ。ほかは看板）
  if (vis(0, 0, W, WORLD_H)) {
    lockedRoom(g, 0, 1, 1, 'area.shop2', 4, false);
    lockedRoom(g, 0, 2, 2, 'area.shipping', 2, s.scale >= 2);
    drawKegwash(f);
    lockedRoom(g, 0, 5, 2, 'area.supply', 2, s.scale >= 2);
  }
  if (vis(W * 2, 0, W, WORLD_H)) {
    lockedRoom(g, 2, 1, 1, 'area.shop3', 5, false);
    lockedRoom(g, 2, 2, 1, 'area.contest', 3, false);
    lockedRoom(g, 2, 3, 1, 'area.barrel', 4, false);
    lockedRoom(g, 2, 4, 1, 'area.bright', 3, false);
    lockedRoom(g, 2, 5, 1, 'area.canning', 3, false);
    lockedRoom(g, 2, 6, 1, 'area.lab', 2, s.scale >= 2);
  }
  // 列の境目
  g.fillStyle = '#1e1510'; g.fillRect(W - 3, 0, 6, WORLD_H); g.fillRect(W * 2 - 3, 0, 6, WORLD_H);
  // 飛ぶケグ
  for (const fl of f.wfx.flyers) {
    if (fl.t < 0) continue;
    const k = Math.min(1, fl.t / fl.dur), e = k * k * (3 - 2 * k);
    const x = fl.x0 + (fl.x1 - fl.x0) * e, y = fl.y0 + (fl.y1 - fl.y0) * e - Math.sin(k * Math.PI) * 60;
    keg(g, x, y, 13, fl.color);
  }
  // 吹き出し
  for (const j of s.jobs) {
    const p = jobAnchor(s, j);
    if (inView(cam, p.x, p.y, -40)) {
      // ヒットはスクリーン座標で積むので、描く前に座標変換をはさむ
      const before = f.hits.length;
      drawBubble(f, j);
      for (let k = before; k < f.hits.length; k++) { f.hits[k].x -= cam.x; f.hits[k].y += TOP - cam.y; }
    }
  }
  // 工事の演出（足場と煙）
  if (f.wfx.build > 0) drawBuild(f);
  g.restore();
  // 区画のヒット（材料）をスクリーン座標へ
  for (const h of f.hits) if (h.id.startsWith('area:')) { h.x -= cam.x; h.y += TOP - cam.y; }
}

function drawBuild(f: WorldFrame) {
  const { g, now } = f;
  const k = f.wfx.build;
  const x0 = W;
  g.globalAlpha = Math.min(1, k);
  // 足場
  g.strokeStyle = '#c98a4b'; g.lineWidth = 6;
  for (let x = x0 + 20; x < x0 + W; x += 70) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, WORLD_H); g.stroke(); }
  for (let y = 40; y < WORLD_H; y += 80) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W, y); g.stroke(); }
  // 煙
  for (let n = 0; n < 18; n++) {
    const ph = (now * 0.6 + n / 18) % 1;
    const x = x0 + ((n * 97) % W), y = WORLD_H - ((n * 53 + ph * 600) % WORLD_H);
    g.globalAlpha = Math.min(1, k) * (1 - ph) * 0.8;
    circle(g, x, y, 24 + ph * 30, '#efe3cc', 0);
  }
  g.globalAlpha = 1;
}

/** 星やコインの小物（HUD から使う） */
export { coinIcon, star };
