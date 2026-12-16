// 配置データ（09章）。座標は書かない。「どの列の、何段目から何段ぶん」だけ。
// 画面上の座標は core/layout.ts が計算する。区画を足す・動かすときはここだけ直す。
import type { StringKey } from './strings.ts';

export type Col = 'left' | 'center' | 'right';

export interface StationSpec {
  kind: 'tank' | 'tap' | 'seat' | 'keg' | 'sack' | 'mill' | 'mash' | 'kettle' | 'washer';
  /** 数。数字か、state.counts のキー（増設で増える） */
  count: number | string;
  perRow: number;
}

export interface AreaSpec {
  id: string;
  name: StringKey;
  col: Col;
  /** 1 = 一番上（店）、下へ行くほど数が大きい */
  row: number;
  rows: number;
  /** 1段を左右2つに分けるとき：0=左半分 1=右半分 */
  half?: 0 | 1;
  unlock: { scale: number };
  /** 解放前の見せ方。'sign' = 「準備中」の看板（01章の赤枠） */
  locked?: 'sign';
  stations?: StationSpec[];
}

export const ROWS = 6;

export const AREAS: AreaSpec[] = [
  // 真ん中の列（最初の工場）。下から上へ：材料 → ブリューハウス → ファーメンター → 冷蔵庫 → タップ → 店
  { id: 'shop', name: 'area.shop', col: 'center', row: 1, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'seat', count: 'seats', perRow: 6 }] },
  { id: 'tap', name: 'area.tap', col: 'center', row: 2, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'tap', count: 'taps', perRow: 6 }] },
  { id: 'fridge', name: 'area.fridge', col: 'center', row: 3, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'keg', count: 'fridgeSlots', perRow: 8 }] },
  { id: 'fermenter', name: 'area.fermenter', col: 'center', row: 4, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'tank', count: 'tanks', perRow: 6 }] },
  { id: 'brewhouse', name: 'area.brewhouse', col: 'center', row: 5, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'mill', count: 1, perRow: 3 }, { kind: 'mash', count: 1, perRow: 3 }, { kind: 'kettle', count: 1, perRow: 3 }] },
  { id: 'materials', name: 'area.materials', col: 'center', row: 6, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'sack', count: 'sackKinds', perRow: 6 }] },

  // 左の列
  { id: 'shop2', name: 'area.shop2', col: 'left', row: 1, rows: 1, unlock: { scale: 4 }, locked: 'sign' },
  { id: 'shipping', name: 'area.shipping', col: 'left', row: 2, rows: 2, unlock: { scale: 2 }, locked: 'sign' },
  { id: 'kegwash', name: 'area.kegwash', col: 'left', row: 4, rows: 1, unlock: { scale: 1 },
    stations: [{ kind: 'washer', count: 1, perRow: 1 }] },
  { id: 'supply', name: 'area.supply', col: 'left', row: 5, rows: 2, unlock: { scale: 2 }, locked: 'sign' },

  // 右の列
  { id: 'shop3', name: 'area.shop3', col: 'right', row: 1, rows: 1, unlock: { scale: 5 }, locked: 'sign' },
  { id: 'contest', name: 'area.contest', col: 'right', row: 2, rows: 1, half: 0, unlock: { scale: 3 }, locked: 'sign' },
  { id: 'study', name: 'area.study', col: 'right', row: 2, rows: 1, half: 1, unlock: { scale: 3 }, locked: 'sign' },
  { id: 'barrel', name: 'area.barrel', col: 'right', row: 3, rows: 1, unlock: { scale: 4 }, locked: 'sign' },
  { id: 'bright', name: 'area.bright', col: 'right', row: 4, rows: 1, unlock: { scale: 3 }, locked: 'sign' },
  { id: 'canning', name: 'area.canning', col: 'right', row: 5, rows: 1, unlock: { scale: 3 }, locked: 'sign' },
  { id: 'lab', name: 'area.lab', col: 'right', row: 6, rows: 1, unlock: { scale: 2 }, locked: 'sign' },
];

/** 物の流れ（演出で物が飛ぶ道）。from → to */
export const FLOWS: [string, string][] = [
  ['materials', 'brewhouse'],
  ['brewhouse', 'fermenter'],
  ['fermenter', 'fridge'],
  ['fridge', 'tap'],
  ['tap', 'shop'],
  ['fridge', 'shipping'],
  ['tap', 'kegwash'],
  ['kegwash', 'fermenter'],
];
