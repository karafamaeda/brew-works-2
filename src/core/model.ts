// ゲームの進行（仮の流れ）。仕込み → 発酵 → ケグ詰め → 注ぐ → 洗浄 の最小ループで、
// 「同時にやることがいくつもある」状態と画面外の矢印、セーブ、自動プレイを動かす。
// 本物の工程・数値は設計書の各章どおりに、あとでここを差しかえる。
import { makeRng } from './rng.ts';
import type { GameState, Grade, Job, JobKind } from './state.ts';
import { TUNING as T } from '../data/tuning.ts';

export type GameEvent =
  | { type: 'job'; job: Job }
  | { type: 'done'; job: Job; grade: Grade; coins: number }
  | { type: 'expired'; job: Job };

function addJob(s: GameState, kind: JobKind, area: string, slot: number, life: number | null = null): Job {
  const job: Job = { id: s.nextJobId++, kind, area, slot, born: s.time, deadline: life === null ? null : s.time + life };
  s.jobs.push(job);
  return job;
}

const has = (s: GameState, kind: JobKind, slot = -1) => s.jobs.some((j) => j.kind === kind && (slot < 0 || j.slot === slot));

/** dt 秒進める。起きたことを返す（音・演出・テスト用）。 */
export function step(s: GameState, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const rng = makeRng(s.rng);
  s.time += dt;

  // 発酵が終わったら「ケグ詰め」待ち
  s.tanks.forEach((tk, i) => {
    if (tk.phase === 'ferment' && s.time >= tk.until) tk.phase = 'ready';
    if (tk.phase === 'ready' && s.kegsClean > 0 && !has(s, 'keg', i)) ev.push({ type: 'job', job: addJob(s, 'keg', 'fermenter', i) });
    if (tk.phase === 'empty' && !has(s, 'brew')) ev.push({ type: 'job', job: addJob(s, 'brew', 'brewhouse', i) });
  });

  // お客さん（待ちゲージつき）
  if (s.time >= s.nextCustomer) {
    const [a, b] = T.customerEverySec;
    s.nextCustomer = s.time + a + rng() * (b - a);
    const taken = new Set(s.jobs.filter((j) => j.kind === 'pour').map((j) => j.slot));
    let seat = 0;
    while (taken.has(seat)) seat++;
    if (seat < s.counts.seats && (s.pourLeft > 0 || s.kegsFull > 0)) {
      ev.push({ type: 'job', job: addJob(s, 'pour', 'shop', seat, T.customerPatienceSec) });
    }
  }

  // 洗浄待ち
  if (s.kegsDirty > 0 && !has(s, 'wash')) ev.push({ type: 'job', job: addJob(s, 'wash', 'kegwash', 0) });

  // 時間切れ
  for (const j of [...s.jobs]) {
    if (j.deadline !== null && s.time >= j.deadline) {
      s.jobs.splice(s.jobs.indexOf(j), 1);
      s.stats.done.miss++;
      ev.push({ type: 'expired', job: j });
    }
  }

  // イージーモード：スタッフ相当が自動でやる
  if (s.settings.easy) {
    for (const j of [...s.jobs]) if (s.time - j.born >= T.easyAutoSec) ev.push(...complete(s, j.id, 'good'));
  }

  while (s.recent.length && s.time - s.recent[0][0] > 60) s.recent.shift();
  s.stats.maxBusy = Math.max(s.stats.maxBusy, s.jobs.length);
  s.rng = rng.state;
  return ev;
}

/** 1分あたりのコイン（直近60秒の平均） */
export function coinsPerMin(s: GameState): number {
  const sum = s.recent.reduce((a, [, c]) => a + c, 0);
  return (sum / Math.min(60, Math.max(10, s.time))) * 60;
}

/** 作業を終える（ミニゲームの結果を入れる）。 */
export function complete(s: GameState, jobId: number, grade: Grade): GameEvent[] {
  const i = s.jobs.findIndex((j) => j.id === jobId);
  if (i < 0) return [];
  const job = s.jobs[i];
  s.jobs.splice(i, 1);
  let coins = 0;
  switch (job.kind) {
    case 'brew': {
      const tk = s.tanks.find((t) => t.phase === 'empty');
      if (tk) { tk.phase = 'ferment'; tk.until = s.time + T.fermentSec; }
      break;
    }
    case 'keg': {
      const tk = s.tanks[job.slot];
      if (tk && s.kegsClean > 0) { tk.phase = 'empty'; s.kegsClean--; s.kegsFull++; }
      break;
    }
    case 'pour': {
      if (s.pourLeft <= 0 && s.kegsFull > 0) { s.kegsFull--; s.pourLeft = T.pintsPerKeg; }
      if (s.pourLeft > 0) {
        s.pourLeft--;
        coins = Math.round(T.pintPrice * T.gradeMul[grade]);
        if (s.pourLeft === 0) s.kegsDirty++;
      }
      break;
    }
    case 'wash':
      if (s.kegsDirty > 0) { s.kegsDirty--; s.kegsClean++; }
      break;
  }
  s.coins += coins;
  s.stats.earned += coins;
  if (coins) s.recent.push([s.time, coins]);
  s.stats.done[grade]++;
  return [{ type: 'done', job, grade, coins }];
}
