// ゲームの中身（セーブされるもの）。DOM には触らない。
import type { Lang } from './i18n.ts';
import { BASE_RECIPE, TUNING as T } from '../data/tuning.ts';

export type Grade = 'perfect' | 'good' | 'miss';
/** brew＝仕込み（ミル→糖化→煮沸）、rack＝おりびき、keg＝ケグ詰め、pour＝注ぐ、wash＝ケグ洗浄 */
export type JobKind = 'brew' | 'rack' | 'keg' | 'pour' | 'wash';

/** 「今やって！」1件。画面外なら端に矢印が出る（03章 3-2）。 */
export interface Job {
  id: number;
  kind: JobKind;
  area: string;
  /** 対象の設備番号（タンク何本目・席何番など） */
  slot: number;
  born: number;
  /** この時刻を過ぎるとミス扱いで消える（お客さんが帰る等）。null なら待ってくれる */
  deadline: number | null;
  /** 注ぐ：注文のスタイル */
  style?: string;
  /** チュートリアル中は待ちゲージを止める */
  frozen?: boolean;
}

export interface Tank {
  phase: 'empty' | 'ferment' | 'rack' | 'beer';
  until: number;
  dur: number;
  recipe: string[];
  /** おりびきで決まる */
  style: string | null;
  /** 仕込みの出来（0〜1）。売値に少し効く */
  q: number;
}

export interface TapSlot { style: string; left: number; q: number }

export interface Tut {
  /** 今の歩（tutorial.ts の STEPS の id）。'end' で終わり */
  step: string;
  t: number; // その歩に入った時刻
  judged: number; // 判定の一言を出した回数（最初の3回だけ）
  /** タップで進めた吹き出しの行 */
  li?: number;
  /** 一度だけ出す一言（tip.*）を出したか */
  tips: string[];
}

export interface GameState {
  v: number;
  seed: number;
  rng: number;
  time: number; // ゲーム内の経過秒
  coins: number;
  medals: number;
  strains: number;
  scale: number;
  counts: Record<string, number>; // 設備の数（配置データが参照する）
  owned: string[]; // 持っている材料
  tanks: Tank[];
  fridge: { style: string; q: number }[]; // 詰めたケグ
  taps: (TapSlot | null)[];
  kegsClean: number;
  kegsDirty: number;
  batches: number; // 仕込んだ回数
  found: string[]; // 見つけたスタイル
  cards: string[]; // 持っている知識カード
  newCards: number; // 図鑑のバッジ
  combo: number;
  jobs: Job[];
  nextJobId: number;
  nextCustomer: number;
  tut: Tut;
  stats: { done: Record<Grade, number>; earned: number; maxBusy: number; left: number; orders: number };
  /** 直近60秒の売上 [時刻, コイン]（コイン／分の表示用） */
  recent: [number, number][];
  settings: { lang: Lang; easy: boolean; sound: boolean };
}

export const SAVE_VERSION = 2;

export function createState(seed: number, lang: Lang, skipTutorial = false): GameState {
  const sc = T.scales[0];
  return {
    v: SAVE_VERSION,
    seed,
    rng: seed,
    time: 0,
    coins: 0,
    medals: 0,
    strains: 0,
    scale: 1,
    counts: { tanks: sc.tanks, taps: sc.taps, seats: sc.seats, fridgeSlots: 8, sackKinds: 5 },
    owned: [...BASE_RECIPE],
    tanks: Array.from({ length: sc.tanks }, () => ({ phase: 'empty' as const, until: 0, dur: 0, recipe: [], style: null, q: 0 })),
    fridge: [],
    taps: Array.from({ length: sc.taps }, () => null),
    // 6本のうち1本は「お店に置いてあった分」で、チュートリアルの洗浄で戻ってくる（tutorial.md S10）
    kegsClean: skipTutorial ? sc.kegs : sc.kegs - 1,
    kegsDirty: 0,
    batches: 0,
    found: [],
    cards: [],
    newCards: 0,
    combo: 0,
    jobs: [],
    nextJobId: 1,
    nextCustomer: 6,
    tut: { step: skipTutorial ? 'end' : 'welcome', t: 0, judged: 0, tips: [], li: 0 },
    stats: { done: { perfect: 0, good: 0, miss: 0 }, earned: 0, maxBusy: 0, left: 0, orders: 0 },
    recent: [],
    settings: { lang, easy: false, sound: true },
  };
}
