import type { Fx, G, Room } from './draw';

export type Grade = 'perfect' | 'good' | 'miss';

export interface Ctx {
  fx: Fx;
  /** ラウンドを終える。at は判定の文字を出す位置 */
  finish(grade: Grade, note?: string, at?: { x: number; y: number }): void;
}

/** 試作のミニゲーム1つ分。画面は 390×800、作業場は y=80〜720 */
export interface MiniGame {
  id: string;
  name: string;
  finger: '長押し' | 'スワイプ' | 'タップ' | 'こする＋長押し';
  room: Room;
  floorY: number;
  how: string[];
  /** この作業に関係する知識カードの id（src/data/knowledge-cards.json）。出す順 */
  cards: string[];
  start(ctx: Ctx): void;
  update(dt: number): void;
  draw(g: G, t: number): void;
  prompt(): string;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(x: number, y: number): void;
}

/** 3段階の判定を数値から決める共通の形（10章：判定は純粋な関数に） */
export function gradeBy(err: number, perfect: number, good: number): Grade {
  const e = Math.abs(err);
  return e <= perfect ? 'perfect' : e <= good ? 'good' : 'miss';
}
