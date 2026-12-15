// 配置データ → 画面上の四角。純粋な計算だけ（テストしやすいように DOM を使わない）。
import { AREAS, ROWS, type AreaSpec, type Col, type StationSpec } from '../data/layout.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface StationBox extends Rect { kind: StationSpec['kind']; index: number }
export interface AreaBox extends Rect { spec: AreaSpec; unlocked: boolean; stations: StationBox[] }

export interface LayoutOpts {
  colW: number; // 1列＝スマホ1画面の幅
  rowH: number;
  pad: number; // 区画どうしのすき間
}
export const DEFAULT_LAYOUT: LayoutOpts = { colW: 390, rowH: 150, pad: 6 };

const COL_INDEX: Record<Col, number> = { left: 0, center: 1, right: 2 };

export function worldSize(o: LayoutOpts = DEFAULT_LAYOUT) {
  return { w: o.colW * 3, h: o.rowH * ROWS };
}

export function areaRect(a: AreaSpec, o: LayoutOpts = DEFAULT_LAYOUT): Rect {
  let x = COL_INDEX[a.col] * o.colW;
  let w = o.colW;
  if (a.half !== undefined) {
    w = o.colW / 2;
    x += a.half * w;
  }
  const y = (a.row - 1) * o.rowH;
  return { x: x + o.pad / 2, y: y + o.pad / 2, w: w - o.pad, h: a.rows * o.rowH - o.pad };
}

/** 区画の中の設備を「横に何個」で自動で並べる。数が増えたら行を増やして縮める。 */
export function placeStations(r: Rect, specs: StationSpec[], counts: Record<string, number>): StationBox[] {
  const items: { kind: StationSpec['kind']; perRow: number }[] = [];
  let perRow = 1;
  for (const s of specs) {
    const n = typeof s.count === 'number' ? s.count : (counts[s.count] ?? 0);
    for (let i = 0; i < n; i++) items.push({ kind: s.kind, perRow: s.perRow });
    perRow = Math.max(perRow, s.perRow);
  }
  if (!items.length) return [];
  const top = 26; // 区画名の帯
  const inner = { x: r.x + 8, y: r.y + top, w: r.w - 16, h: r.h - top - 8 };
  const cols = Math.min(perRow, items.length);
  const rows = Math.ceil(items.length / cols);
  const cw = inner.w / cols, ch = inner.h / rows;
  return items.map((it, i) => {
    const cx = i % cols, cy = Math.floor(i / cols);
    return { kind: it.kind, index: i, x: inner.x + cx * cw + 3, y: inner.y + cy * ch + 3, w: cw - 6, h: ch - 6 };
  });
}

export function computeLayout(scale: number, counts: Record<string, number>, o: LayoutOpts = DEFAULT_LAYOUT): AreaBox[] {
  return AREAS.map((spec) => {
    const r = areaRect(spec, o);
    const unlocked = scale >= spec.unlock.scale;
    return { ...r, spec, unlocked, stations: unlocked && spec.stations ? placeStations(r, spec.stations, counts) : [] };
  });
}

export const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
