// 画面なしの自動プレイ（10章）。腕前を変えて同じ種で回し、表で比べる。
// 使い方：npm run sim -- [秒=1800] [種=1]
import { simulateFresh } from '../src/core/sim.ts';

const secs = Number(process.argv[2] ?? 1800);
const seed = Number(process.argv[3] ?? 1);
const runs: [string, Parameters<typeof simulateFresh>[1]][] = [
  ['パーフェクト0%', { perfect: 0 }],
  ['パーフェクト50%', { perfect: 0.5 }],
  ['パーフェクト90%', { perfect: 0.9 }],
  ['イージー', { easy: true }],
];
console.log(`自動プレイ ${secs}秒 / 種 ${seed}（数値は仮。数値表ができたら差しかえ）`);
console.table(Object.fromEntries(runs.map(([name, o]) => {
  const r = simulateFresh(secs, { ...o, seed });
  return [name, { コイン: r.coins, '1分あたり': r.coinsPerMin, パーフェクト: r.done.perfect, グッド: r.done.good, ミス: r.done.miss, '平均の忙しさ': r.avgBusy, '最大の忙しさ': r.maxBusy }];
})));
