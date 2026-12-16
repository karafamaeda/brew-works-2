// 自動プレイ（10章）。画面を描かずに中身だけ速回しする。ブラウザでも Node でも動く。
import { bestRecipe, buy, canScaleUp, complete, scaleUp, step } from './model.ts';
import { tutUi } from './tutorial.ts';
import { INGREDIENTS } from '../data/tuning.ts';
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
  /** 材料を買う・規模アップする（既定：する） */
  shop?: boolean;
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
    // 画面側のできごと（スクロールで店を見る・図鑑を閉じる）は、少し待ってから起きたことにする
    if (s.tut.step === 'ferm1' && s.time - s.tut.t > 6) tutUi(s, 'saw_shop');
    if (s.tut.step === 'zukan' && s.time - s.tut.t > 6) tutUi(s, 'zukan_closed');
    if (o.shop !== false) {
      for (const ing of INGREDIENTS) if (!s.owned.includes(ing.id) && s.coins >= ing.cost + 20_000 && (s.tut.step === 'end' || ing.id === 'caramel_malt') && s.tut.step !== 'welcome') { buy(s, ing.id); mark('buy.' + ing.id); }
      if (s.tut.step === 'buy1' && s.coins >= 15_000) buy(s, 'caramel_malt');
      if (canScaleUp(s)) { scaleUp(s); mark('scale.' + s.scale); }
    }
    if (s.tut.step === 'end') mark('tutorial.end');
    busyAcc += s.jobs.length; n++;
    maxBusy = Math.max(maxBusy, s.jobs.length);
    // 手は1本：今の作業が終わるまで次に触れない。古い順にやる。
    if (!s.settings.easy && s.time >= handsFreeAt) {
      const j = [...s.jobs].sort((a, b) => (a.deadline ?? 1e12) - (b.deadline ?? 1e12) || a.born - b.born).find((j) => s.time - j.born >= react);
      if (j) {
        const r = rng();
        const g: Grade = r < perfect ? 'perfect' : r < perfect + (1 - perfect) / 2 ? 'good' : 'miss';
        complete(s, j.id, g, { recipe: bestRecipe(s) });
        handsFreeAt = s.time + work;
        mark('first.' + j.kind);
      }
    }
    if (s.found.length >= 2) mark('styles.2');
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
