// 仮のミニゲーム：長押しでゲージがたまり、緑の帯で離す。
// 本物の8種（試作スレッド）ができたら、作業ごとに差しかえる。
import type { Box, GameInput, Grade, MiniGame, MiniGameCtx } from '../core/minigame.ts';
import { C } from '../art/palette.ts';

/** 判定（純粋）：ゲージの値 0〜1 と帯 → 結果 */
export function judgeHold(v: number, lo: number, hi: number, perfectW = 0.04): Grade {
  const mid = (lo + hi) / 2;
  if (Math.abs(v - mid) <= perfectW) return 'perfect';
  if (v >= lo && v <= hi) return 'good';
  return 'miss';
}

export function makeHold(label: string): MiniGame {
  let ctx: MiniGameCtx;
  let v = 0, holding = false, result: Grade | null = null, lo = 0.55, hi = 0.75, speed = 0.6, after = 0;
  return {
    id: 'hold',
    start(c) {
      ctx = c;
      lo = 0.45 + c.rng() * 0.3;
      hi = lo + 0.18;
      speed = 0.5 + c.rng() * 0.3;
    },
    update(dt) {
      if (result) { after += dt; return; }
      if (holding) v = Math.min(1.05, v + speed * dt);
      if (v >= 1.05) { holding = false; result = 'miss'; ctx.sfx('miss'); }
    },
    render(g, b: Box) {
      g.fillStyle = 'rgba(58,46,39,.55)';
      g.fillRect(b.x, b.y, b.w, b.h);
      const px = b.x + 24, pw = b.w - 48, py = b.y + b.h / 2 - 90;
      g.fillStyle = C.cream;
      g.fillRect(px, py, pw, 180);
      g.fillStyle = C.ink;
      g.font = 'bold 18px sans-serif';
      g.textAlign = 'center';
      g.fillText(label, b.x + b.w / 2, py + 34);
      g.font = '14px sans-serif';
      g.fillText(ctx.t('mg.hold'), b.x + b.w / 2, py + 58);
      const bx = px + 20, bw = pw - 40, by = py + 80, bh = 28;
      g.fillStyle = C.floor2; g.fillRect(bx, by, bw, bh);
      g.fillStyle = C.green; g.fillRect(bx + bw * lo, by, bw * (hi - lo), bh);
      g.fillStyle = C.yel; g.fillRect(bx, by + bh / 2 - 4, bw * Math.min(1, v), 8);
      g.fillStyle = C.ink; g.fillRect(bx + bw * Math.min(1, v) - 2, by - 6, 4, bh + 12);
      if (result) {
        g.fillStyle = result === 'perfect' ? C.yelS : result === 'good' ? C.greenS : C.redS;
        g.font = 'bold 26px sans-serif';
        g.fillText(ctx.t(`grade.${result}`), b.x + b.w / 2, py + 152);
      }
      g.textAlign = 'left';
    },
    onInput(ev: GameInput) {
      if (result) return;
      if (ev.kind === 'press-start' || ev.kind === 'down') holding = true;
      if (ev.kind === 'press-end' || ev.kind === 'tap') {
        holding = false;
        if (v > 0.02) { result = judgeHold(v, lo, hi); ctx.sfx(result); }
      }
    },
    done: () => (result && after > 0.6 ? result : null),
  };
}
