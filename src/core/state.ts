// ゲームの中身（セーブされるもの）。DOM には触らない。
import type { Lang } from './i18n.ts';

export type Grade = 'perfect' | 'good' | 'miss';
export type JobKind = 'brew' | 'keg' | 'pour' | 'wash';

/** 「今やって！」1件。画面外なら端に矢印が出る（03章 3-2）。 */
export interface Job {
  id: number;
  kind: JobKind;
  area: string;
  /** 対象の設備番号（タンク何本目など） */
  slot: number;
  born: number;
  /** この時刻を過ぎるとミス扱いで消える（お客さんが帰る等）。null なら待ってくれる（JSON に Infinity は入らないので null） */
  deadline: number | null;
}

export interface Tank { phase: 'empty' | 'ferment' | 'ready'; until: number }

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
  tanks: Tank[];
  kegsFull: number;
  kegsClean: number;
  kegsDirty: number;
  pourLeft: number; // つないだケグの残り杯数
  jobs: Job[];
  nextJobId: number;
  nextCustomer: number;
  stats: { done: Record<Grade, number>; earned: number; maxBusy: number };
  /** 直近60秒の売上 [時刻, コイン]（コイン／分の表示用） */
  recent: [number, number][];
  settings: { lang: Lang; easy: boolean; sound: boolean };
}

export const SAVE_VERSION = 1;

export function createState(seed: number, lang: Lang): GameState {
  return {
    v: SAVE_VERSION,
    seed,
    rng: seed,
    time: 0,
    coins: 0,
    medals: 0,
    strains: 0,
    scale: 1,
    counts: { tanks: 2, taps: 2, seats: 6, fridgeSlots: 8, sackKinds: 3 },
    tanks: [{ phase: 'empty', until: 0 }, { phase: 'empty', until: 0 }],
    kegsFull: 0,
    kegsClean: 4,
    kegsDirty: 0,
    pourLeft: 0,
    jobs: [],
    nextJobId: 1,
    nextCustomer: 6,
    stats: { done: { perfect: 0, good: 0, miss: 0 }, earned: 0, maxBusy: 0 },
    recent: [],
    settings: { lang, easy: false, sound: true },
  };
}
