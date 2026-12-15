// 8. トラブル（配管もれ）：もれ出した継ぎ目を素早くタップ。もぐらたたき。
import { C, INK, box, line, pipe, plain, bubble, circle, clamp, rand, star, type G } from '../draw';
import { buzz, sfx } from '../sfx';
import type { Ctx, Grade, MiniGame } from '../types';

// ---- 調整値 ----
const COUNT = 6;          // 1回でもれる数
const GAP: [number, number] = [0.35, 0.8]; // 次のもれまで（秒）
const LIFE = 1.5;         // これを過ぎるとあふれる
const FAST = 0.6;         // 平均がこれ以下ならパーフェクト候補
const HIT_R = 44;

export function judgeLeak(missed: number, avgReact: number): Grade {
  if (missed === 0 && avgReact <= FAST) return 'perfect';
  return missed <= 1 ? 'good' : 'miss';
}

type Leak = { j: number; t: number; fixed: number; lost: boolean };
let ctx: Ctx;
const JOINTS: [number, number][] = [];
const ROWS = [200, 320, 440];
for (const y of ROWS) for (const x of [70, 160, 250, 330]) JOINTS.push([x, y]);
let leaks: Leak[] = [], spawnAt = 0, spawned = 0, clock = 0, done = false, puddle = 0, reacts: number[] = [], missed = 0, alarm = 0;

export const leak: MiniGame = {
  id: 'leak', name: 'トラブル：配管もれ', finger: 'タップ', room: 'pipes', floorY: 560,
  how: ['配管の継ぎ目から水がもれる', 'もれている所をすばやくタップ', '放っておくと床が水びたしに'],
  knowledge: [
    '醸造所の配管は、洗うたびに外して組み直す。パッキンがずれると、もれの原因に。',
    '継ぎ目は「ヘルール」という金具とクランプで留めることが多い。',
    '床がぬれていると雑菌が増える。醸造所の床は水はけが大事。',
  ],
  start(c) { ctx = c; leaks = []; spawnAt = 0.7; spawned = 0; clock = 0; done = false; puddle = 0; reacts = []; missed = 0; },
  prompt() { return done ? '…' : 'もれている所をタップ！'; },
  down(x, y) {
    if (done) return;
    let hit: Leak | null = null, bd = HIT_R;
    for (const l of leaks) if (!l.fixed && !l.lost) { const [jx, jy] = JOINTS[l.j]; const d = Math.hypot(x - jx, y - jy); if (d < bd) { bd = d; hit = l; } }
    if (hit) {
      hit.fixed = clock; const r = clock - hit.t; reacts.push(r);
      const [jx, jy] = JOINTS[hit.j];
      sfx.fixed(); buzz(15); ctx.fx.ring(jx, jy, '#fff', 40);
      ctx.fx.burst(jx, jy, 8, [C.yel, '#fff'], { kind: 'star', speed: 180, size: 7, g: 100 });
      ctx.fx.pop(r < 0.45 ? 'はやい！' : 'なおった', jx, jy - 40, 18, r < 0.45 ? C.yel : '#fff', 0.7);
    } else { sfx.tap(); }
  },
  update(dt) {
    alarm += dt;
    if (done) return;
    clock += dt;
    if (spawned < COUNT && clock >= spawnAt) {
      const busy = new Set(leaks.filter((l) => !l.fixed && !l.lost).map((l) => l.j));
      let j = (Math.random() * JOINTS.length) | 0; while (busy.has(j)) j = (j + 1) % JOINTS.length;
      leaks.push({ j, t: clock, fixed: 0, lost: false }); spawned++; spawnAt = clock + rand(GAP[0], GAP[1]);
      sfx.hiss(); buzz(8);
    }
    for (const l of leaks) {
      if (l.fixed || l.lost) continue;
      const [jx, jy] = JOINTS[l.j];
      if (Math.random() < 0.8) ctx.fx.burst(jx, jy, 2, ['#8fd0f0', '#bfe8ff', '#fff'], { kind: 'drop', speed: 220, dir: Math.random() < 0.5 ? -0.4 : Math.PI + 0.4, spread: 0.7, size: 5, g: 700, life: 0.6 });
      if (clock - l.t > LIFE) { l.lost = true; missed++; puddle = Math.min(1, puddle + 0.3); sfx.miss(); ctx.fx.shake(4, 0.2); }
      else puddle = Math.min(1, puddle + dt * 0.04);
    }
    if (spawned >= COUNT && leaks.every((l) => l.fixed || l.lost)) {
      done = true;
      const avg = reacts.length ? reacts.reduce((a, b) => a + b, 0) / reacts.length : 9;
      const gr = judgeLeak(missed, avg);
      ctx.finish(gr, gr === 'perfect' ? `平均 ${avg.toFixed(2)}秒` : missed ? `${missed}か所あふれた` : '', { x: 195, y: 300 });
    }
  },
  draw(g, t) {
    // 配管
    for (const y of ROWS) pipe(g, [20, y, 370, y], 22, C.steel);
    pipe(g, [370, ROWS[0], 370, ROWS[2]], 22, C.steel);
    pipe(g, [20, ROWS[1], 20, 540], 22, C.steel);
    for (const y of ROWS) line(g, [24, y - 5, 366, y - 5], 3, C.steelL);
    // 継ぎ目
    JOINTS.forEach(([x, y], i) => {
      const lk = leaks.find((l) => l.j === i && !l.fixed && !l.lost);
      const urgency = lk ? clamp((clock - lk.t) / LIFE, 0, 1) : 0;
      const shake = lk ? Math.sin(t * 50) * 2 * (0.5 + urgency) : 0;
      box(g, x - 12 + shake, y - 20, 24, 40, 6, lk ? (urgency > 0.6 && Math.sin(t * 20) > 0 ? C.red : C.steelD) : C.steelS, undefined, 3.5);
      line(g, [x - 12 + shake, y, x + 12 + shake, y], 2.5);
      if (lk) {
        // 残り時間の輪
        g.beginPath(); g.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + (1 - urgency) * Math.PI * 2); g.lineWidth = 5; g.strokeStyle = urgency > 0.6 ? C.red : C.yel; g.stroke();
      }
      const fixed = leaks.find((l) => l.j === i && l.fixed && clock - l.fixed < 0.4);
      if (fixed) star(g, x + 16, y - 20, 10, '#fff', t * 4);
    });
    // 水たまり
    if (puddle > 0) {
      g.beginPath(); g.ellipse(195, 600, 40 + puddle * 150, 10 + puddle * 24, 0, 0, Math.PI * 2); g.fillStyle = '#8fd0f0aa'; g.fill();
      g.beginPath(); g.ellipse(170, 596, 20 + puddle * 60, 3 + puddle * 6, 0, 0, Math.PI * 2); g.fillStyle = '#ffffff66'; g.fill();
    }
    // 警告ランプ
    const live = leaks.some((l) => !l.fixed && !l.lost);
    circle(g, 195, 112, 16, live && Math.sin(alarm * 16) > 0 ? C.red : '#7a4a40', 4);
    plain(g, `${Math.min(spawned, COUNT)}/${COUNT}`, 240, 112, 16, INK, 'left', 900);
    if (clock < 0.7 && !done) bubble(g, 'もれるぞ…', 195, 150, t);
    void INK;
  },
};
void ({} as G);
