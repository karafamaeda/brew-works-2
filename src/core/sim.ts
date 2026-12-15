// 自動プレイ（10章）。画面を描かずに中身だけ速回しする。ブラウザでも Node でも動く。
import { complete, step } from './model.ts';
import { makeRng } from './rng.ts';
import { createState, type GameState, type Grade } from './state.ts';

export interface SimOpts {
  /** パーフェクト率 0〜1。残りはグッドとミスを半々 */
  perfect?: number;
  /** 気づいてから手をつけるまでの秒数 */
  react?: number;
  /** 1回の作業にかかる秒数（ミニゲーム 2〜5秒） */
  work?: number;
  easy?: boolean;
  dt?: number;
  seed?: number;
}

export interface SimReport {
  seconds: number;
  coins: number;
  coinsPerMin: number;
  done: Record<Grade, number>;
  avgBusy: number;
  maxBusy: number;
  marks: [string, number][]; // [できごと, 秒]
}

export function simulate(s: GameState, seconds: number, o: SimOpts = {}): SimReport {
  const { perfect = 0.5, react = 1, work = 3, dt = 0.25 } = o;
  if (o.easy !== undefined) s.settings.easy = o.easy;
  const rng = makeRng((o.seed ?? s.seed) ^ 0x5eed);
  const start = s.time, coins0 = s.coins;
  const d0 = { ...s.stats.done };
  let busyAcc = 0, n = 0, maxBusy = 0, handsFreeAt = s.time;
  const marks: [string, number][] = [];
  const mark = (k: string) => { if (!marks.some((m) => m[0] === k)) marks.push([k, Math.round(s.time - start)]); };

  while (s.time - start < seconds) {
    step(s, dt);
    busyAcc += s.jobs.length; n++;
    maxBusy = Math.max(maxBusy, s.jobs.length);
    // 手は1本：今の作業が終わるまで次に触れない。古い順にやる。
    if (!s.settings.easy && s.time >= handsFreeAt) {
      const j = [...s.jobs].sort((a, b) => (a.deadline ?? 1e12) - (b.deadline ?? 1e12) || a.born - b.born).find((j) => s.time - j.born >= react);
      if (j) {
        const r = rng();
        const g: Grade = r < perfect ? 'perfect' : r < perfect + (1 - perfect) / 2 ? 'good' : 'miss';
        complete(s, j.id, g);
        handsFreeAt = s.time + work;
        mark('first.' + j.kind);
      }
    }
    if (s.coins >= 10_000) mark('coins.10k');
    if (s.coins >= 100_000) mark('coins.100k');
  }
  const secs = s.time - start;
  const done = { perfect: s.stats.done.perfect - d0.perfect, good: s.stats.done.good - d0.good, miss: s.stats.done.miss - d0.miss };
  return {
    seconds: Math.round(secs),
    coins: s.coins - coins0,
    coinsPerMin: Math.round(((s.coins - coins0) / secs) * 60),
    done,
    avgBusy: +(busyAcc / Math.max(1, n)).toFixed(2),
    maxBusy,
    marks,
  };
}

/** 新しい状態から回す（腕前の比較用） */
export const simulateFresh = (seconds: number, o: SimOpts = {}) => simulate(createState(o.seed ?? 1, 'ja'), seconds, o);
