// ミニゲーム試作（src/proto/minigames、PR #11）を本編の MiniGame の形で動かすつなぎ。
// 画面ぜんぶを借りて、試作ページと同じ見た目（上の帯・案内の帯・部屋）で遊ぶ。
// 案内は指で隠れないよう上（オーナーのルール）。時間は本編でも進みつづける。
import type { Box, GameInput, Grade, MiniGame, MiniGameCtx } from '../core/minigame.ts';
import { C, Fx, INK, box, plain, room, text, type G } from '../proto/minigames/draw.ts';
import { buzz, sfx } from '../proto/minigames/sfx.ts';
import type { Ctx, MiniGame as ProtoGame } from '../proto/minigames/types.ts';

export const TOP_BAND = 78;
export const OY = 50; // 案内の帯のぶん、作業場を下げる
const RESULT_TIME = 1.1;

export interface Step { game: ProtoGame; title: string }

export interface ProtoRun extends MiniGame {
  /** 「あとで」で閉じた */
  cancelled(): boolean;
  /** 段ごとの結果（仕込みはミル・糖化・煮沸の3つ） */
  parts: Grade[];
  /** 判定のたびに呼ぶ（チュートリアルの一言・コンボ） */
  onGrade?: (g: Grade) => void;
  /** 今の段のミニゲームの id（チュートリアルの一言用） */
  current(): string;
}

const SCORE: Record<Grade, number> = { perfect: 2, good: 1, miss: 0 };
/** 段の結果をまとめる（平均で切る） */
export function combineGrades(parts: Grade[]): Grade {
  if (!parts.length) return 'miss';
  const m = parts.reduce((a, g) => a + SCORE[g], 0) / parts.length;
  return m >= 1.65 ? 'perfect' : m >= 0.75 ? 'good' : 'miss';
}

export function makeProtoRun(steps: Step[], opts: { guide?: () => string | null; after?: { text: string; sec: number } } = {}): ProtoRun {
  const fx = new Fx();
  let i = 0, phase: 'play' | 'result' | 'after' | 'done' = 'play', phaseT = 0, t = 0, quit = false;
  const parts: Grade[] = [];
  let run: ProtoRun;
  const ctx: Ctx = {
    fx,
    finish(grade, note, at) {
      if (phase !== 'play') return;
      phase = 'result'; phaseT = 0;
      parts.push(grade);
      const p = at ?? { x: 195, y: 330 };
      if (grade === 'miss') {
        sfx.miss(); buzz(60); fx.shake(6, 0.25);
        fx.pop('ミス…', p.x, p.y, 40, '#b9c6cf', 1.1, 20);
      } else if (grade === 'perfect') {
        sfx.perfect(); buzz([15, 40, 25]); fx.flash('#fff8d8', 0.18); fx.shake(3, 0.15);
        fx.pop('PERFECT!', p.x, p.y, 50, C.yel, 1.2, 30);
        fx.burst(p.x, p.y, 26, [C.yel, '#fff', C.hop], { speed: 420, size: 9, kind: 'star', g: 300, life: 0.9 });
        fx.ring(p.x, p.y, '#fff', 90);
      } else {
        sfx.good(); buzz(20);
        fx.pop('GOOD', p.x, p.y, 44, C.hop, 1.1, 24);
        fx.burst(p.x, p.y, 10, [C.hop, '#fff'], { speed: 260, size: 6, kind: 'star', g: 300 });
      }
      if (note) fx.pop(note, p.x, p.y + 46, 22, '#fff', 1.2, 12);
      run.onGrade?.(grade);
    },
  };
  fx.coinTarget = { x: -100, y: -100 };

  run = {
    id: 'proto',
    parts,
    cancelled: () => quit,
    current: () => steps[Math.min(i, steps.length - 1)].game.id,
    start(_c: MiniGameCtx) { steps[0].game.start(ctx); },
    update(dt) {
      t += dt;
      fx.update(dt);
      if (phase === 'play' || phase === 'result') steps[i].game.update(dt);
      if (phase === 'result') {
        phaseT += dt;
        if (phaseT > RESULT_TIME) {
          if (i + 1 < steps.length) { i++; phase = 'play'; steps[i].game.start(ctx); }
          else if (opts.after) { phase = 'after'; phaseT = 0; }
          else phase = 'done';
        }
      } else if (phase === 'after') {
        phaseT += dt;
        if (phaseT > opts.after!.sec) phase = 'done';
      }
    },
    render(g: G, b: Box) {
      const st = steps[i];
      g.save();
      g.translate(b.x, b.y);
      g.beginPath(); g.rect(0, 0, b.w, b.h); g.clip();
      if (phase === 'after') drawAfter(g, b, phaseT / opts.after!.sec, opts.after!.text);
      else {
        const [ox, oy] = fx.offset();
        g.save(); g.beginPath(); g.rect(0, TOP_BAND + OY, b.w, b.h - TOP_BAND - OY); g.clip();
        g.translate(ox, oy + OY);
        room(g, st.game.room, TOP_BAND, b.h - OY, st.game.floorY);
        st.game.draw(g, t);
        fx.draw(g);
        g.restore();
      }
      // 上の帯：作業名・何段目・あとで
      g.fillStyle = '#3b2a20'; g.fillRect(0, 0, b.w, TOP_BAND);
      // 醸造長のひとこと（チュートリアル）は上の帯に。作業場の上には重ねない
      const line = opts.guide?.();
      if (line) drawGuideLine(g, b.w, 4, line);
      else text(g, st.title, b.w / 2, 30, 22, C.yel);
      if (steps.length > 1) {
        for (let k = 0; k < steps.length; k++) {
          const x = b.w / 2 + (k - (steps.length - 1) / 2) * 22;
          g.beginPath(); g.arc(x, 60, 6, 0, Math.PI * 2);
          g.fillStyle = k < i || (k === i && phase !== 'play') ? C.yel : k === i ? '#fff' : '#6b5a4c'; g.fill();
        }
      }
      if (!line) { box(g, 10, 14, 76, 40, 14, C.cream, undefined, 3); plain(g, 'あとで', 48, 34, 15, INK, 'center', 900); }
      // 案内の帯
      if (phase !== 'after') {
        g.fillStyle = '#3b2a20'; g.fillRect(0, TOP_BAND - 2, b.w, OY + 4);
        box(g, 14, TOP_BAND + 6, b.w - 28, 38, 19, C.hopS, undefined, 0);
        box(g, 14, TOP_BAND + 2, b.w - 28, 38, 19, C.hop, undefined, 3.5);
        text(g, st.game.prompt(), b.w / 2, TOP_BAND + 21.5, 18, '#fff');
      }
      fx.drawFlash(g);
      g.restore();
    },
    onInput(ev: GameInput) {
      if (!('x' in ev)) return;
      if (ev.kind === 'down' && ev.y < TOP_BAND && ev.x < 96 && !opts.guide?.()) { quit = true; return; }
      if (phase !== 'play') return;
      const g = steps[i].game;
      if (ev.kind === 'down') g.down?.(ev.x, ev.y - OY);
      else if (ev.kind === 'move') g.move?.(ev.x, ev.y - OY);
      else if (ev.kind === 'up') g.up?.(ev.x, ev.y - OY);
    },
    done: () => (phase === 'done' ? combineGrades(parts) : null),
  };
  return run;
}

/** 煮沸のあとの冷却（自動・2秒）：温度がシューっと下がる表示 */
function drawAfter(g: G, b: Box, k: number, label: string) {
  g.fillStyle = '#e4eaec'; g.fillRect(0, 0, b.w, b.h);
  const temp = Math.round(100 - 80 * Math.min(1, k * 1.3));
  const cx = b.w / 2, cy = b.h / 2;
  box(g, cx - 120, cy - 90, 240, 180, 24, C.blue, C.blueS);
  text(g, `${temp}℃`, cx, cy - 10, 60, '#fff');
  plain(g, label, cx, cy + 56, 16, '#fff', 'center', 900);
  for (let n = 0; n < 6; n++) {
    const y = cy - 140 - ((k * 200 + n * 40) % 120);
    g.globalAlpha = 0.5; g.beginPath(); g.arc(cx - 60 + n * 24, y, 10, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1;
  }
}

export function drawGuideLine(g: G, w: number, y: number, line: string) {
  g.font = '800 15px system-ui,sans-serif';
  const tw = Math.min(w - 74, g.measureText(line).width + 24);
  const two = g.measureText(line).width + 24 > w - 74;
  const h = two ? 56 : 40;
  box(g, 64, y + (two ? 6 : 14), tw, h, 14, '#fffaf0', undefined, 3);
  if (two) {
    const cut = Math.ceil(line.length / 2);
    plain(g, line.slice(0, cut), 76, y + 23, 14, INK, 'left', 800);
    plain(g, line.slice(cut), 76, y + 45, 14, INK, 'left', 800);
  } else plain(g, line, 76, y + 34, 15, INK, 'left', 800);
  drawBrewer(g, 34, y + 36, 22);
}

/** 醸造長の顔アイコン（people.md：茶の胸当てエプロン。帽子はかぶせない） */
export function drawBrewer(g: G, x: number, y: number, r: number) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = C.skin; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  // 髪
  g.beginPath(); g.arc(x, y - r * 0.1, r, Math.PI * 1.05, Math.PI * 1.95); g.quadraticCurveTo(x, y - r * 0.55, x - r * 0.98, y - r * 0.4); g.fillStyle = '#5a3a26'; g.fill(); g.stroke();
  // 目と口
  g.fillStyle = INK; g.beginPath(); g.arc(x - r * 0.35, y + r * 0.05, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x + r * 0.35, y + r * 0.05, 2.5, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y + r * 0.3, r * 0.3, 0.2, Math.PI - 0.2); g.lineWidth = 2.5; g.stroke();
}
