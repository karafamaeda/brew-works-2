// 種（シード）つき乱数。同じ種なら同じ結果（10章）。
// mulberry32。状態は数値1つなのでセーブに入れられる。
export interface Rng {
  (): number;
  state: number;
}

export function makeRng(seed: number): Rng {
  const r = (() => {
    let t = (r.state = (r.state + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  r.state = seed | 0;
  return r;
}

export const pick = <T>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
