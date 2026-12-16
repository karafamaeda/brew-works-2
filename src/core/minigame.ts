// ミニゲームの差し込み口。06章の各ミニゲームはこの形で作る（試作スレッドと共通）。
// 判定は「入力 → Grade」の純粋な関数に分けて、テストを書く（10章）。
import type { GameInput } from '../input/pointer.ts';
import type { Grade } from './state.ts';
import type { Rng } from './rng.ts';
import type { t as translate } from './i18n.ts';

export type { Grade, GameInput };

export interface Box { x: number; y: number; w: number; h: number }

export interface MiniGameCtx {
  rng: Rng;
  t: typeof translate;
  sfx: (name: string) => void;
  /** 強化や規模で変わる値（判定の幅など） */
  params?: Record<string, number>;
}

export interface MiniGame {
  id: string;
  start(ctx: MiniGameCtx): void;
  update(dt: number): void;
  /** box はミニゲームに貸す画面の四角（論理座標） */
  render(g: CanvasRenderingContext2D, box: Box): void;
  /** 座標は box の左上を 0,0 にした値で届く */
  onInput(ev: GameInput): void;
  /** 終わったら結果、まだなら null */
  done(): Grade | null;
}

export type MiniGameFactory = () => MiniGame;

const registry = new Map<string, MiniGameFactory>();
export const registerMiniGame = (id: string, f: MiniGameFactory) => void registry.set(id, f);
export const getMiniGame = (id: string): MiniGameFactory | undefined => registry.get(id);
export const miniGameIds = () => [...registry.keys()];
