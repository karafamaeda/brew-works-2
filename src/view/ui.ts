// 画面の上と下の帯、醸造長のひとこと、光らせ方、パネル（仕込み・仕入れ・強化・図鑑・発見・設定）。
// 上の帯と目標・案内は指で隠れないよう上に置く（オーナーのルール 2026-12-16）。
import { C, INK, box, circle, plain, rr, shape, text, coinIcon, type G } from '../proto/minigames/draw.ts';
import { drawBrewer } from '../minigames/proto.ts';
import { W, H, TOP, BOTTOM, type Hit } from './world.ts';
import { t } from '../core/i18n.ts';
import { fmt } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import type { StringKey } from '../data/strings.ts';
import { BASE_RECIPE, INGREDIENTS, STYLES, judgeStyle, styleById } from '../data/tuning.ts';
import { canScaleUp, nextScale } from '../core/model.ts';
import { tutAllows, tutBuyable, tutDone } from '../core/tutorial.ts';
import CARDS from '../data/knowledge-cards.json';

type Card = { id: string; group: string; title: string; body: string };
const ALL_CARDS = CARDS as Card[];
export const cardById = (id: string) => ALL_CARDS.find((c) => c.id === id);
export const CARD_TOTAL = ALL_CARDS.length;

const font = (size: number, w = 900) => `${w} ${size}px "Hiragino Maru Gothic ProN","M PLUS Rounded 1c",system-ui,sans-serif`;

function wrap(g: G, str: string, maxW: number, size: number, weight = 700): string[] {
  g.font = font(size, weight);
  const out: string[] = [];
  let line = '';
  for (const ch of str) {
    // 。、）などは行の頭に来ないよう、前の行に入れる（ぶら下げ）
    if (g.measureText(line + ch).width > maxW && line && !'。、，．）」！？ー・'.includes(ch)) { out.push(line); line = ''; }
    line += ch;
  }
  if (line) out.push(line);
  return out;
}

function button(g: G, hits: Hit[], id: string, x: number, y: number, w: number, h: number, label: string, fill: string, tap: () => void, enabled = true, size = 17) {
  g.globalAlpha = enabled ? 1 : 0.45;
  box(g, x, y + 4, w, h, h / 2.4, '#1e1510', undefined, 0);
  box(g, x, y, w, h, h / 2.4, fill, undefined, 3.5);
  text(g, label, x + w / 2, y + h / 2, size, '#fff');
  g.globalAlpha = 1;
  if (enabled) hits.push({ id, x, y, w, h, tap });
}

function panel(g: G, x: number, y: number, w: number, h: number, title: string, color: string = C.blue) {
  g.fillStyle = 'rgba(30,20,15,.6)'; g.fillRect(0, 0, W, H);
  box(g, x, y + 6, w, h, 22, '#1e1510', undefined, 0);
  box(g, x, y, w, h, 22, '#fffaf0', undefined, 4);
  box(g, x, y, w, 48, 22, color, undefined, 4);
  g.fillStyle = color; g.fillRect(x + 2, y + 30, w - 4, 16);
  g.fillStyle = INK; g.fillRect(x, y + 46, w, 3.5);
  text(g, title, x + w / 2, y + 25, 20, '#fff');
}

// ---------------------------------------------------------------- 上の帯
export function drawHud(g: G, s: GameState, perMin: number, coinShown: number, bump: number, hudIn: number) {
  if (hudIn <= 0) { g.fillStyle = '#3b2a20'; g.fillRect(0, 0, W, TOP); return; }
  g.save();
  g.fillStyle = '#3b2a20'; g.fillRect(0, 0, W, TOP);
  g.translate(0, -(1 - hudIn) * TOP);
  box(g, 8, 8, 210, 40, 20, '#2a1d16', undefined, 0);
  g.save(); g.translate(30, 28); const k = 1 + bump; g.scale(k, k); coinIcon(g, 0, 0, 13); g.restore();
  text(g, fmt(Math.round(coinShown)), 50, 29, 21, '#fff', 'left');
  plain(g, t('hud.perMin', { v: '+' + fmt(Math.round(perMin)) }), 210, 29, 12, C.hop, 'right', 900);
  // スタイル（図鑑）
  box(g, 226, 8, 76, 40, 20, C.cream, undefined, 3);
  g.save(); g.translate(246, 28); glassIcon(g, 0, 0, C.beer); g.restore();
  plain(g, `${s.found.length}/${STYLES.length}`, 280, 29, 15, INK, 'center', 900);
  // 規模
  box(g, 308, 8, 74, 40, 20, C.cream, undefined, 3);
  plain(g, `Lv${s.scale}`, 345, 29, 16, INK, 'center', 900);
  g.restore();
}

function glassIcon(g: G, x: number, y: number, color: string) {
  shape(g, () => { g.moveTo(x - 8, y - 11); g.lineTo(x - 6, y + 11); g.lineTo(x + 6, y + 11); g.lineTo(x + 8, y - 11); g.closePath(); }, color, undefined, undefined, 2.5);
  g.fillStyle = '#fffaf0'; g.fillRect(x - 7, y - 10, 14, 5);
}

// ---------------------------------------------------------------- 下の帯
export const BAR = [
  { id: 'staff', key: 'bar.staff' as StringKey, color: C.yel },
  { id: 'upgrade', key: 'bar.upgrade' as StringKey, color: '#4cb8c4' },
  { id: 'zukan', key: 'bar.zukan' as StringKey, color: '#4cb8c4' },
  { id: 'settings', key: 'bar.settings' as StringKey, color: '#4cb8c4' },
];
export const barRect = (i: number) => { const bw = W / BAR.length; return { x: i * bw + 6, y: H - BOTTOM + 8, w: bw - 12, h: BOTTOM - 16 }; };

export function drawBar(g: G, s: GameState, hits: Hit[], barIn: number, colDots: number, onButton: (id: string) => void) {
  g.fillStyle = '#3b2a20'; g.fillRect(0, H - BOTTOM, W, BOTTOM);
  if (barIn <= 0) {
    // まだボタン帯がない：列の位置だけ
    dots(g, colDots);
    return;
  }
  g.save(); g.translate(0, (1 - barIn) * BOTTOM);
  BAR.forEach((b, i) => {
    const r = barRect(i);
    const locked = b.id === 'staff';
    g.globalAlpha = locked ? 0.6 : 1;
    box(g, r.x, r.y + 4, r.w, r.h, 14, '#1e1510', undefined, 0);
    box(g, r.x, r.y, r.w, r.h, 14, b.color, undefined, 3.5);
    icon(g, b.id, r.x + r.w / 2, r.y + 20);
    text(g, t(b.key), r.x + r.w / 2, r.y + r.h - 13, 13, '#fff');
    g.globalAlpha = 1;
    if (locked) { g.beginPath(); g.arc(r.x + r.w - 14, r.y + 10, 5, Math.PI, 0); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); box(g, r.x + r.w - 21, r.y + 10, 14, 11, 2, C.steelD, undefined, 2); }
    const badge = b.id === 'zukan' ? s.newCards : b.id === 'upgrade' && canScaleUp(s) ? -1 : 0;
    if (badge) { circle(g, r.x + r.w - 6, r.y + 2, badge > 0 ? 12 : 8, C.red, 2.5); if (badge > 0) plain(g, String(Math.min(99, badge)), r.x + r.w - 6, r.y + 2, 11, '#fff', 'center', 900); }
    hits.push({ id: 'bar:' + b.id, ...r, tap: () => onButton(b.id) });
  });
  g.restore();
}

function dots(g: G, col: number) {
  for (let i = 0; i < 3; i++) { g.fillStyle = i === col ? C.cream : 'rgba(251,244,230,.3)'; g.beginPath(); g.arc(W / 2 + (i - 1) * 16, H - BOTTOM / 2, 4, 0, Math.PI * 2); g.fill(); }
}

/** 線のアイコン（絵文字は使わない） */
function icon(g: G, id: string, x: number, y: number) {
  g.lineWidth = 3; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  if (id === 'staff') { g.arc(x - 5, y - 4, 5, 0, 7); g.moveTo(x - 14, y + 9); g.quadraticCurveTo(x - 5, y - 2, x + 4, y + 9); g.moveTo(x + 10, y - 4); g.arc(x + 6, y - 4, 4, 0, 7); g.moveTo(x + 5, y + 2); g.quadraticCurveTo(x + 12, y + 1, x + 14, y + 9); }
  if (id === 'upgrade') { g.moveTo(x, y + 9); g.lineTo(x, y - 8); g.moveTo(x - 7, y - 1); g.lineTo(x, y - 8); g.lineTo(x + 7, y - 1); g.moveTo(x - 10, y + 10); g.lineTo(x + 10, y + 10); }
  if (id === 'zukan') { g.moveTo(x, y - 6); g.quadraticCurveTo(x - 7, y - 10, x - 13, y - 8); g.lineTo(x - 13, y + 8); g.quadraticCurveTo(x - 7, y + 6, x, y + 10); g.quadraticCurveTo(x + 7, y + 6, x + 13, y + 8); g.lineTo(x + 13, y - 8); g.quadraticCurveTo(x + 7, y - 10, x, y - 6); g.lineTo(x, y + 10); }
  if (id === 'settings') { g.arc(x, y, 5, 0, 7); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); } }
  g.stroke();
}

// ---------------------------------------------------------------- 醸造長のひとこと・お客さんのつぶやき
export function drawGuide(g: G, line: string, cust: boolean, k: number, below = 0) {
  if (k <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, k);
  const y = TOP + 8 + below;
  const lines = wrap(g, line, W - 110, 15, 800);
  const h = 18 + lines.length * 20;
  box(g, 58, y, W - 70, h, 16, cust ? '#fff3c4' : '#fffaf0', undefined, 3);
  g.beginPath(); g.moveTo(60, y + 16); g.lineTo(48, y + 24); g.lineTo(60, y + 30); g.fillStyle = cust ? '#fff3c4' : '#fffaf0'; g.fill();
  lines.forEach((l, i) => plain(g, l, 72, y + 19 + i * 20, 15, INK, 'left', 800));
  if (cust) { circle(g, 28, y + 24, 20, C.skin, 3); g.beginPath(); g.arc(28, y + 20, 20, Math.PI * 1.05, Math.PI * 1.95); g.fillStyle = '#c9562a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  else drawBrewer(g, 28, y + 24, 20);
  g.restore();
}

/** 次の目標（チュートリアルのあと）。緑のゲージ1本、タップで3つ */
export function drawGoals(g: G, s: GameState, hits: Hit[], open: boolean, toggle: () => void) {
  const n = nextScale(s);
  const y = TOP + 6;
  let label: string, k: number;
  if (!n) { label = t('up.max'); k = 1; }
  else if (canScaleUp(s)) { label = t('goal.scale2.ready'); k = 1; }
  else { label = t('goal.scale2', { v: fmt(Math.max(0, n.cost - s.coins)) }); k = Math.min(1, s.coins / n.cost); }
  box(g, 10, y, W - 20, 30, 15, '#2a1d16', undefined, 2.5);
  g.save(); g.beginPath(); rr(g, 12, y + 2, W - 24, 26, 13); g.clip();
  g.fillStyle = C.green; g.fillRect(12, y + 2, (W - 24) * k, 26);
  g.restore();
  plain(g, label, W / 2, y + 15, 13, '#fff', 'center', 900);
  hits.push({ id: 'goals', x: 10, y, w: W - 20, h: 30, tap: toggle });
  if (open) {
    const items: [string, boolean][] = [
      [t('goal.next_style'), s.found.length >= STYLES.length],
      [n ? t('goal.scale2', { v: fmt(Math.max(0, n.cost - s.coins)) }) : t('up.max'), !n],
      [t('goal.combo5'), s.combo >= 5],
    ];
    box(g, 10, y + 36, W - 20, 20 + items.length * 26, 14, '#fffaf0', undefined, 3);
    plain(g, t('goal.title'), 24, y + 50, 12, '#8a7a6a', 'left', 900);
    items.forEach(([txt, done], i) => {
      circle(g, 30, y + 74 + i * 26, 8, done ? C.green : '#fff', 2.5);
      plain(g, txt, 46, y + 74 + i * 26, 14, INK, 'left', 800);
    });
  }
}

export function drawCombo(g: G, s: GameState, y: number) {
  if (s.combo < 2) return;
  box(g, W - 110, y, 100, 30, 15, C.red, undefined, 3);
  text(g, t('hud.combo', { n: s.combo }), W - 60, y + 15, 15, '#fff');
}

/** 光らせる（まわりを暗く、対象だけ明るく、白い枠が脈打つ） */
export function drawSpot(g: G, r: { x: number; y: number; w: number; h: number }, now: number) {
  const pad = 8 + Math.sin(now * 5) * 3;
  g.save();
  g.beginPath(); g.rect(0, 0, W, H);
  rr(g, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 16);
  g.fillStyle = 'rgba(20,12,8,.5)'; g.fill('evenodd');
  g.beginPath(); rr(g, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 16);
  g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- パネル
export function drawRecipe(g: G, s: GameState, hits: Hit[], pick: string[], on: { toggle: (id: string) => void; go: () => void; hops: () => void; close: () => void }) {
  const x = 18, y = 150, w = W - 36, h = 430;
  panel(g, x, y, w, h, t('recipe.title'), C.green);
  const groups: ('malt' | 'hop' | 'yeast')[] = ['malt', 'hop', 'yeast'];
  let yy = y + 74;
  for (const gr of groups) {
    plain(g, t(`group.${gr}` as StringKey), x + 20, yy, 14, '#8a7a6a', 'left', 900);
    let xx = x + 20;
    yy += 16;
    const owned = INGREDIENTS.filter((i) => i.group === gr && s.owned.includes(i.id));
    for (const ing of owned) {
      const on2 = pick.includes(ing.id);
      const name = t(`ing.${ing.id}` as StringKey);
      g.font = font(14);
      const cw = g.measureText(name).width + 30;
      if (xx + cw > x + w - 16) { xx = x + 20; yy += 44; }
      box(g, xx, yy, cw, 36, 18, on2 ? C.yel : '#eee4d2', undefined, 3);
      plain(g, name, xx + cw / 2, yy + 18, 14, INK, 'center', 900);
      if (ing.base) plain(g, t('recipe.base'), xx + cw / 2, yy + 46, 10, '#8a7a6a', 'center', 700);
      else hits.push({ id: 'pick:' + ing.id, x: xx, y: yy, w: cw, h: 36, tap: () => on.toggle(ing.id) });
      // 新しい材料はキラッ（チュートリアル S12：暗くせず光るだけ）
      if (!ing.base && !on2 && !s.found.includes('amber_ale') && ing.id === 'caramel_malt') { g.lineWidth = 3; g.strokeStyle = C.yel; g.beginPath(); rr(g, xx - 4, yy - 4, cw + 8, 44, 22); g.stroke(); }
      xx += cw + 10;
    }
    yy += 70;
  }
  const st = judgeStyle(pick);
  const known = st !== 'unnamed' && s.found.includes(st);
  plain(g, known ? t('recipe.guess', { name: t(`style.${st}` as StringKey) }) : t('recipe.unknown'), W / 2, y + h - 104, 16, INK, 'center', 900);
  // ふだんはタップ1回で仕込み完了。ホップのタイミングゲームは任意（うまいと品質アップ）
  button(g, hits, 'recipe:go', x + 24, y + h - 80, (w - 60) * 0.58, 54, t('recipe.go'), C.red, on.go);
  button(g, hits, 'recipe:hops', x + 36 + (w - 60) * 0.58, y + h - 80, (w - 60) * 0.42, 54, t('recipe.hops'), C.green, on.hops, true, 15);
  button(g, hits, 'recipe:close', x + w - 60, y + 6, 50, 36, '×', C.steelD, on.close, true, 20);
}

export function drawShop(g: G, s: GameState, hits: Hit[], on: { buy: (id: string) => void; close: () => void }) {
  const x = 18, y = 140, w = W - 36;
  const list = INGREDIENTS.filter((i) => !i.base);
  const h = 90 + list.length * 64;
  panel(g, x, y, w, h, t('shop.title'), C.wood);
  list.forEach((ing, i) => {
    const yy = y + 66 + i * 64;
    box(g, x + 14, yy, w - 28, 54, 12, '#f3ead8', undefined, 2.5);
    plain(g, t(`ing.${ing.id}` as StringKey), x + 30, yy + 18, 16, INK, 'left', 900);
    plain(g, t(`group.${ing.group}` as StringKey), x + 30, yy + 39, 12, '#8a7a6a', 'left', 700);
    if (s.owned.includes(ing.id)) plain(g, t('shop.owned'), x + w - 70, yy + 27, 14, C.green, 'center', 900);
    else if (!tutBuyable(s, ing.id)) plain(g, t('shop.later'), x + w - 84, yy + 27, 11, '#8a7a6a', 'center', 700);
    else {
      const ok = s.coins >= ing.cost;
      g.globalAlpha = ok ? 1 : 0.5;
      box(g, x + w - 140, yy + 9, 112, 36, 18, C.green, undefined, 3);
      coinIcon(g, x + w - 120, yy + 27, 9);
      plain(g, fmt(ing.cost), x + w - 76, yy + 27, 15, '#fff', 'center', 900);
      g.globalAlpha = 1;
      if (ok) hits.push({ id: 'buy:' + ing.id, x: x + w - 140, y: yy + 9, w: 112, h: 36, tap: () => on.buy(ing.id) });
      if (ing.id === 'caramel_malt' && !tutDone(s)) { g.lineWidth = 3.5; g.strokeStyle = C.yel; g.beginPath(); rr(g, x + 10, yy - 4, w - 20, 62, 14); g.stroke(); }
    }
  });
  button(g, hits, 'shop:close', x + w - 60, y + 6, 50, 36, '×', C.steelD, on.close, true, 20);
}

export function drawUpgrade(g: G, s: GameState, hits: Hit[], on: { scaleUp: () => void; close: () => void }) {
  const x = 18, y = 170, w = W - 36, h = 330;
  panel(g, x, y, w, h, t('up.title'), '#4cb8c4');
  const n = nextScale(s);
  if (n) {
    plain(g, t('up.scale', { n: n.lv, name: t(`scale.${n.id}` as StringKey) }), W / 2, y + 86, 18, INK, 'center', 900);
    plain(g, t('up.need', { n: n.needStyles, v: fmt(n.cost) }), W / 2, y + 118, 14, '#8a7a6a', 'center', 800);
    // 進み具合
    const k = Math.min(1, s.coins / n.cost);
    box(g, x + 30, y + 140, w - 60, 26, 13, '#2a1d16', undefined, 2.5);
    g.fillStyle = C.green; g.beginPath(); rr(g, x + 32, y + 142, (w - 64) * k, 22, 11); g.fill();
    const short = s.found.length < n.needStyles ? t('up.styles', { n: n.needStyles - s.found.length }) : s.coins < n.cost ? t('up.short', { v: fmt(n.cost - s.coins) }) : '';
    plain(g, short || '✓', W / 2, y + 153, 13, '#fff', 'center', 900);
    plain(g, `${t('area.fermenter')} ${s.tanks.length}→${n.tanks}  /  ${t('area.shop')} ${s.counts.seats}→${n.seats}`, W / 2, y + 190, 13, INK, 'center', 800);
    button(g, hits, 'up:scale', x + 40, y + 214, w - 80, 56, t('up.go'), C.red, on.scaleUp, canScaleUp(s));
  } else {
    plain(g, t('up.max'), W / 2, y + 120, 17, INK, 'center', 900);
  }
  plain(g, t('up.more'), W / 2, y + h - 26, 12, '#8a7a6a', 'center', 700);
  button(g, hits, 'up:close', x + w - 60, y + 6, 50, 36, '×', C.steelD, on.close, true, 20);
}

export function drawZukan(g: G, s: GameState, hits: Hit[], close: () => void) {
  const x = 12, y = 70, w = W - 24, h = H - 160;
  panel(g, x, y, w, h, t('zukan.title'), '#4cb8c4');
  plain(g, t('zukan.styles', { n: s.found.length, m: STYLES.length }), x + 20, y + 70, 14, '#8a7a6a', 'left', 900);
  STYLES.forEach((st, i) => {
    const yy = y + 86 + i * 58;
    const found = s.found.includes(st.id);
    box(g, x + 12, yy, w - 24, 52, 12, found ? '#f3ead8' : '#e3dccd', undefined, 2.5);
    g.save(); g.translate(x + 38, yy + 26); glassIcon(g, 0, 0, found ? st.color : '#9a8f80'); g.restore();
    plain(g, found ? t(`style.${st.id}` as StringKey) : '？？？', x + 62, yy + 17, 15, INK, 'left', 900);
    const sub = found ? t(`taste.${st.id}` as StringKey) : t(`hint.${st.id}` as StringKey);
    const ls = wrap(g, sub, w - 90, 11, 700);
    plain(g, ls[0] + (ls.length > 1 ? '…' : ''), x + 62, yy + 37, 11, '#6a5a4c', 'left', 700);
  });
  const cy = y + 86 + STYLES.length * 58 + 12;
  plain(g, t('zukan.cards', { n: s.cards.length, m: CARD_TOTAL }), x + 20, cy, 14, '#8a7a6a', 'left', 900);
  const recent = s.cards.slice(-6).reverse();
  recent.forEach((id, i) => {
    const c = cardById(id);
    if (!c) return;
    const col = i % 2, row = (i / 2) | 0;
    const bx = x + 12 + col * ((w - 30) / 2 + 6), by = cy + 14 + row * 34;
    box(g, bx, by, (w - 30) / 2, 28, 8, '#fff', undefined, 2);
    plain(g, c.title.slice(0, 11), bx + 8, by + 14, 12, INK, 'left', 800);
  });
  button(g, hits, 'zukan:close', x + 40, y + h - 66, w - 80, 48, t('zukan.close'), C.blue, close);
}

/** スタイル発見（カードめくり）。big＝アンバー以降の派手な版 */
export function drawDiscover(g: G, style: string, bonus: number, k: number, big: boolean, hits: Hit[], close: () => void, now: number) {
  g.fillStyle = `rgba(20,12,8,${Math.min(0.7, k * 2)})`; g.fillRect(0, 0, W, H);
  const st = styleById(style);
  const flip = Math.min(1, k / (big ? 0.8 : 0.45));
  const sx = Math.abs(Math.cos(flip * Math.PI)) || 0.02;
  const front = flip >= 0.5;
  const cw = W - 50, ch = 480, cx = W / 2, cy = 390;
  if (big && front) {
    // 光の線
    g.save(); g.translate(cx, cy); g.rotate(now * 0.4);
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = 'rgba(255,220,120,.18)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -420); g.lineTo(30, -420); g.fill(); }
    g.restore();
  }
  g.save(); g.translate(cx, cy); g.scale(sx, 1);
  if (!front) {
    box(g, -cw / 2, -ch / 2, cw, ch, 22, C.blue, C.blueS, 4);
    text(g, '?', 0, 0, 90, '#fff');
  } else {
    box(g, -cw / 2, -ch / 2 + 6, cw, ch, 22, '#1e1510', undefined, 0);
    box(g, -cw / 2, -ch / 2, cw, ch, 22, '#fffaf0', undefined, 4);
    box(g, -cw / 2, -ch / 2, cw, 46, 22, C.yel, undefined, 4);
    g.fillStyle = C.yel; g.fillRect(-cw / 2 + 2, -ch / 2 + 28, cw - 4, 16); g.fillStyle = INK; g.fillRect(-cw / 2, -ch / 2 + 44, cw, 3.5);
    text(g, t('discover.new'), 0, -ch / 2 + 23, 19, '#fff');
    // グラス
    g.save(); g.translate(0, -ch / 2 + 120); g.scale(3.2, 3.2); glassIcon(g, 0, 0, st?.color ?? C.beer); g.restore();
    text(g, t(`style.${style}` as StringKey), 0, -ch / 2 + 196, 28, st?.color ?? C.beer);
    const lines = wrap(g, t(`desc.${style}` as StringKey), cw - 40, 14, 700);
    lines.forEach((l, i) => plain(g, l, -cw / 2 + 20, -ch / 2 + 234 + i * 21, 14, INK, 'left', 700));
    plain(g, t(`taste.${style}` as StringKey), 0, -ch / 2 + 250 + lines.length * 21, 13, '#8a6a3a', 'center', 900);
    // 知識カード（裏の1枚）
    const card = st ? cardById(st.card) : undefined;
    if (card) {
      const by = -ch / 2 + 280 + lines.length * 21;
      box(g, -cw / 2 + 14, by, cw - 28, 82, 12, '#e7f0fb', undefined, 2.5);
      plain(g, card.title, -cw / 2 + 26, by + 16, 13, C.blueS, 'left', 900);
      wrap(g, card.body, cw - 56, 11, 700).slice(0, 3).forEach((l, i) => plain(g, l, -cw / 2 + 26, by + 34 + i * 15, 11, INK, 'left', 700));
    }
    if (bonus) { const bt = t('discover.bonus', { v: fmt(bonus) }); g.font = font(15); const bw = g.measureText(bt).width; coinIcon(g, -bw / 2 - 6, ch / 2 - 28, 10); plain(g, bt, 10, ch / 2 - 28, 15, C.greenS, 'center', 900); }
  }
  g.restore();
  if (front && k > (big ? 1.4 : 0.8)) {
    plain(g, t('discover.tap'), W / 2, cy + ch / 2 + 26, 13, '#e9d8bd', 'center', 800);
    hits.push({ id: 'discover:close', x: 0, y: 0, w: W, h: H, tap: close });
  }
}

/** 知識カードが図鑑へポトン（開かない） */
export function drawCardDrop(g: G, title: string, k: number, barShown: boolean) {
  if (k >= 1) return;
  const tx = barShown ? barRect(2).x + barRect(2).w / 2 : W - 40, ty = barShown ? H - BOTTOM + 20 : H - 40;
  const e = k < 0.35 ? 0 : (k - 0.35) / 0.65;
  const x = W / 2 + (tx - W / 2) * e * e, y = H - 180 + (ty - (H - 180)) * e * e;
  const sc = 1 - e * 0.7;
  g.save(); g.globalAlpha = 1 - Math.max(0, e - 0.8) * 5; g.translate(x, y); g.scale(sc, sc);
  box(g, -90, -24, 180, 48, 12, '#e7f0fb', undefined, 3);
  plain(g, t('card.got'), 0, -9, 11, C.blueS, 'center', 900);
  plain(g, title.slice(0, 12), 0, 10, 14, INK, 'center', 900);
  g.restore();
}

export function drawSettings(g: G, s: GameState, hits: Hit[], on: (id: string) => void) {
  const x = 30, y = 170, w = W - 60;
  const rows: [string, string, string][] = [
    ['lang', t('settings.lang'), C.blue],
    ['easy', t(s.settings.easy ? 'settings.easy.on' : 'settings.easy.off'), C.blue],
    ['sound', t(s.settings.sound ? 'settings.sound.on' : 'settings.sound.off'), C.blue],
    ...(tutDone(s) ? [] : [['skip', t('settings.skipTut'), C.wood] as [string, string, string]]),
    ['reset', t('settings.reset'), C.red],
    ['close', t('settings.close'), C.steelD],
  ];
  const h = 80 + rows.length * 62;
  panel(g, x, y, w, h, t('settings.title'), C.steelD);
  rows.forEach(([id, label, col], i) => button(g, hits, 'set:' + id, x + 24, y + 70 + i * 62, w - 48, 48, label, col, () => on(id), true, 16));
  plain(g, t('proto.banner'), W / 2, y + h - 14, 10, '#b0a090', 'center', 700);
}

export function drawToast(g: G, str: string, alpha: number) {
  if (alpha <= 0 || !str) return;
  g.globalAlpha = Math.min(1, alpha);
  g.font = font(15);
  const w = g.measureText(str).width + 32;
  box(g, (W - w) / 2, H / 2 - 24, w, 44, 22, '#2a1d16', undefined, 3);
  plain(g, str, W / 2, H / 2 - 2, 15, '#fff', 'center', 900);
  g.globalAlpha = 1;
}

export { BASE_RECIPE, tutAllows };
