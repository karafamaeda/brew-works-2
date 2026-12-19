// ゲームの進行（試作1）。1つの醸造所で
//   仕込み（ミル→糖化→煮沸）→ 発酵 → おりびき（スタイル判定）→ ケグ詰め → 冷蔵庫 → タップ → 注いで売る → 空ケグ → 洗浄
// を回し、規模アップを1回できるところまで。DOM は使わない（Node で自動プレイできる）。
import { makeRng } from './rng.ts';
import type { GameState, Grade, Job, JobKind } from './state.ts';
import { BASE_RECIPE, INGREDIENTS, judgeStyle, styleById, TUNING as T } from '../data/tuning.ts';
import { JOB_CARDS, START_CARDS } from '../data/jobcards.ts';
import { tutAllows, tutOnEvent, tutTick } from './tutorial.ts';

export type GameEvent =
  | { type: 'job'; job: Job }
  | { type: 'done'; job: Job; grade: Grade; coins: number }
  | { type: 'expired'; job: Job }
  | { type: 'discover'; style: string; bonus: number }
  | { type: 'unnamed' }
  | { type: 'near'; style: string }
  | { type: 'card'; id: string }
  | { type: 'kegged'; slot: number; style: string }
  | { type: 'tapped'; tap: number; style: string }
  | { type: 'kegEmpty'; tap: number }
  | { type: 'kegReturn' }
  | { type: 'bought'; id: string }
  | { type: 'scaleUp'; lv: number }
  | { type: 'tip'; key: string };

function addJob(s: GameState, kind: JobKind, area: string, slot: number, life: number | null = null, extra: Partial<Job> = {}): Job {
  const job: Job = { id: s.nextJobId++, kind, area, slot, born: s.time, deadline: life === null ? null : s.time + life, ...extra };
  s.jobs.push(job);
  return job;
}

const has = (s: GameState, kind: JobKind, slot = -1) => s.jobs.some((j) => j.kind === kind && (slot < 0 || j.slot === slot));

function tip(s: GameState, ev: GameEvent[], key: string) {
  if (s.tut.tips.includes(key) || s.tut.step !== 'end') return;
  s.tut.tips.push(key);
  ev.push({ type: 'tip', key });
}

export function grantCard(s: GameState, id: string, ev: GameEvent[]) {
  if (s.cards.includes(id)) return;
  s.cards.push(id);
  s.newCards++;
  ev.push({ type: 'card', id });
}

/** 冷蔵庫のケグを空いたタップへつなぐ（試作：自動。tutorial.md S08） */
function connectTaps(s: GameState, ev: GameEvent[]) {
  for (let i = 0; i < s.taps.length; i++) {
    if (s.taps[i] || !s.fridge.length) continue;
    const k = s.fridge.shift()!;
    s.taps[i] = { style: k.style, left: T.ordersPerKeg, q: k.q };
    ev.push({ type: 'tapped', tap: i, style: k.style });
  }
}

/** dt 秒進める。起きたことを返す（音・演出・テスト用）。 */
export function step(s: GameState, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const rng = makeRng(s.rng);
  s.time += dt;
  if (s.time <= dt && !s.cards.length) for (const c of START_CARDS) grantCard(s, c, ev);

  s.tanks.forEach((tk, i) => {
    if (tk.phase === 'ferment' && s.time >= tk.until) tk.phase = 'rack';
    if (tk.phase === 'rack' && !has(s, 'rack', i)) ev.push({ type: 'job', job: addJob(s, 'rack', 'fermenter', i) });
    if (tk.phase === 'beer' && !has(s, 'keg', i)) {
      if (s.kegsClean > 0 && s.fridge.length < s.counts.fridgeSlots) ev.push({ type: 'job', job: addJob(s, 'keg', 'fermenter', i) });
      else if (s.kegsClean <= 0) tip(s, ev, 'tip.kegs_out');
    }
  });
  if (s.tanks.some((t) => t.phase === 'empty') && !has(s, 'brew') && tutAllows(s, 'brew')) {
    ev.push({ type: 'job', job: addJob(s, 'brew', 'brewhouse', 0) });
  }

  // お客さん（待ちゲージつき）。タップにビールがあるときだけ来る
  const onTap = s.taps.filter((x): x is NonNullable<typeof x> => !!x);
  if (s.time >= s.nextCustomer && tutAllows(s, 'customer')) {
    const [a, b] = T.customerEverySec;
    s.nextCustomer = s.time + a + rng() * (b - a);
    const taken = new Set(s.jobs.filter((j) => j.kind === 'pour').map((j) => j.slot));
    const free: number[] = [];
    for (let i = 0; i < s.counts.seats; i++) if (!taken.has(i)) free.push(i);
    if (free.length && onTap.length) {
      const seat = free[Math.floor(rng() * free.length)];
      const style = onTap[Math.floor(rng() * onTap.length)].style;
      ev.push({ type: 'job', job: addJob(s, 'pour', 'shop', seat, T.customerPatienceSec, { style }) });
    }
  }

  // 洗浄待ち
  if (s.kegsDirty > 0 && !has(s, 'wash')) ev.push({ type: 'job', job: addJob(s, 'wash', 'kegwash', 0) });

  // 時間切れ（チュートリアル中の止めたお客さんは待ってくれる）
  for (const j of [...s.jobs]) {
    if (j.frozen && j.deadline !== null) j.deadline += dt;
    if (j.deadline !== null && s.time >= j.deadline) {
      s.jobs.splice(s.jobs.indexOf(j), 1);
      s.stats.done.miss++;
      s.stats.left++;
      s.combo = 0;
      ev.push({ type: 'expired', job: j });
      tip(s, ev, 'tip.cust_left');
    }
  }

  // イージーモード：スタッフ相当が自動でやる
  if (s.settings.easy) {
    for (const j of [...s.jobs]) if (s.time - j.born >= T.easyAutoSec) ev.push(...complete(s, j.id, 'good', { recipe: bestRecipe(s) }));
  }
  if (s.jobs.length >= 5) tip(s, ev, 'tip.easy');
  if (canScaleUp(s)) tip(s, ev, 'tip.scale_up');

  while (s.recent.length && s.time - s.recent[0][0] > 60) s.recent.shift();
  s.stats.maxBusy = Math.max(s.stats.maxBusy, s.jobs.length);
  s.rng = rng.state;
  tutTick(s, ev);
  return ev;
}

/** 1分あたりのコイン（直近60秒の平均） */
export function coinsPerMin(s: GameState): number {
  const sum = s.recent.reduce((a, [, c]) => a + c, 0);
  return (sum / Math.min(60, Math.max(10, s.time))) * 60;
}

/** 1回の注文の売値 */
export function orderPrice(s: GameState, style: string, q: number, grade: Grade): number {
  const st = styleById(style);
  const kinds = new Set(s.taps.filter(Boolean).map((t) => t!.style)).size;
  const variety = 1 + T.tapVarietyBonus * Math.max(0, kinds - 1);
  const combo = 1 + Math.min(T.comboMax, s.combo * T.comboStep);
  const quality = 0.9 + 0.2 * q;
  return Math.round(T.cupCoin * T.cupsPerOrder * (st ? st.price : T.unnamedPrice) * T.gradeMul[grade] * variety * combo * quality);
}

const GRADE_Q: Record<Grade, number> = { perfect: 1, good: 0.6, miss: 0.2 };

export interface CompleteOpts {
  /** 仕込み：使う材料 */
  recipe?: string[];
  /** 仕込み：ミル・糖化・煮沸それぞれの結果 */
  parts?: Grade[];
}

/** 作業を終える（ミニゲームの結果を入れる）。 */
export function complete(s: GameState, jobId: number, grade: Grade, o: CompleteOpts = {}): GameEvent[] {
  const i = s.jobs.findIndex((j) => j.id === jobId);
  if (i < 0) return [];
  const job = s.jobs[i];
  s.jobs.splice(i, 1);
  const ev: GameEvent[] = [];
  let coins = 0;
  const lists = JOB_CARDS[job.kind];
  switch (job.kind) {
    case 'brew': {
      const ti = s.tanks.findIndex((t) => t.phase === 'empty');
      const tk = s.tanks[ti];
      if (tk) {
        const recipe = (o.recipe ?? BASE_RECIPE).filter((r) => s.owned.includes(r));
        for (const b of BASE_RECIPE) if (!recipe.includes(b)) recipe.push(b);
        const tf = T.tutorialFermentSec[s.batches];
        tk.phase = 'ferment';
        tk.dur = s.tut.step !== 'end' && tf ? tf : T.fermentSec;
        tk.until = s.time + tk.dur;
        tk.recipe = recipe;
        tk.style = null;
        const parts = o.parts ?? [grade];
        tk.q = parts.reduce((a, g) => a + GRADE_Q[g], 0) / parts.length;
        s.batches++;
        // 香りの目印でグッド以上なら「入れる時間で役目が変わる」（tutorial.md S05）
        if (parts[2] && parts[2] !== 'miss') grantCard(s, 'k_hop_timing', ev);
      }
      break;
    }
    case 'rack': {
      const tk = s.tanks[job.slot];
      if (tk && tk.phase === 'rack') {
        const style = judgeStyle(tk.recipe);
        tk.style = style;
        tk.phase = 'beer';
        tk.q = (tk.q * 2 + GRADE_Q[grade]) / 3;
        if (style === 'unnamed') ev.push({ type: 'unnamed' });
        else if (!s.found.includes(style)) {
          s.found.push(style);
          const bonus = T.discoverBonusOrders * orderPrice(s, style, 1, 'good');
          coins += bonus;
          ev.push({ type: 'discover', style, bonus });
          grantCard(s, styleById(style)!.card, ev);
        }
        // 「あと1つ！」：アンバーを見つけていないのにカラメルを持っていて、入れなかった
        if (style === 'pale_ale' && s.owned.includes('caramel_malt') && !s.found.includes('amber_ale')) {
          ev.push({ type: 'near', style: 'amber_ale' });
          tip(s, ev, 'tip.near');
        }
      }
      break;
    }
    case 'keg': {
      const tk = s.tanks[job.slot];
      if (tk && tk.phase === 'beer' && s.kegsClean > 0) {
        s.kegsClean--;
        s.fridge.push({ style: tk.style ?? 'unnamed', q: tk.q });
        ev.push({ type: 'kegged', slot: job.slot, style: tk.style ?? 'unnamed' });
        tk.phase = 'empty';
        tk.style = null;
        tk.recipe = [];
        connectTaps(s, ev);
      }
      break;
    }
    case 'pour': {
      let ti = s.taps.findIndex((t) => t && t.style === job.style);
      if (ti < 0) ti = s.taps.findIndex((t) => !!t);
      const tap = s.taps[ti];
      if (tap) {
        if (grade === 'perfect') s.combo++;
        coins = orderPrice(s, tap.style, tap.q, grade);
        tap.left--;
        s.stats.orders++;
        if (tap.left <= 0) {
          s.taps[ti] = null;
          s.kegsDirty++;
          ev.push({ type: 'kegEmpty', tap: ti });
          connectTaps(s, ev);
        }
      }
      break;
    }
    case 'wash':
      if (s.kegsDirty > 0) { s.kegsDirty--; s.kegsClean++; }
      break;
  }
  if (job.kind !== 'pour') s.combo = grade === 'perfect' ? s.combo + 1 : 0;
  else if (grade !== 'perfect') s.combo = 0;
  // 知識カード：作業ごとの束から。初回は必ず、あとはパーフェクトのとき3割
  for (const list of lists) {
    const next = list.find((c) => !s.cards.includes(c));
    if (!next) continue;
    const firstTime = !list.some((c) => s.cards.includes(c));
    const r = makeRng(s.rng ^ job.id)();
    if (firstTime || (grade === 'perfect' && r < 0.3)) grantCard(s, next, ev);
  }
  s.coins += coins;
  s.stats.earned += coins;
  if (coins) s.recent.push([s.time, coins]);
  s.stats.done[grade]++;
  ev.unshift({ type: 'done', job, grade, coins });
  tutOnEvent(s, ev);
  return ev;
}

/** 自動（イージー・自動プレイ）で使うレシピ：まだ見つけていないスタイルを優先 */
export function bestRecipe(s: GameState): string[] {
  const extras = s.owned.filter((o) => !BASE_RECIPE.includes(o));
  // 見つけていないスタイルで、材料がそろうもの
  for (const id of ['amber_ale', 'stout', 'porter', 'brown_ale', 'ipa']) {
    if (s.found.includes(id)) continue;
    const st = styleById(id)!;
    if (st.needs.every((n) => extras.includes(n))) return [...BASE_RECIPE, ...st.needs];
  }
  // 全部見つけたら、売値の高いもの
  let best: string[] = [...BASE_RECIPE], bp = 1;
  for (const id of s.found) {
    const st = styleById(id)!;
    if (st.needs.every((n) => extras.includes(n)) && st.price > bp) { bp = st.price; best = [...BASE_RECIPE, ...st.needs]; }
  }
  return best;
}

export function buy(s: GameState, id: string): GameEvent[] {
  const ing = INGREDIENTS.find((x) => x.id === id);
  if (!ing || s.owned.includes(id) || s.coins < ing.cost) return [];
  s.coins -= ing.cost;
  s.owned.push(id);
  const ev: GameEvent[] = [{ type: 'bought', id }];
  tutOnEvent(s, ev);
  return ev;
}

export const nextScale = (s: GameState) => T.scales.find((x) => x.lv === s.scale + 1);

export function canScaleUp(s: GameState): boolean {
  const n = nextScale(s);
  return !!n && s.tut.step === 'end' && s.coins >= n.cost && s.found.length >= n.needStyles;
}

/** 規模アップ（03章 3-5：その場で工事して作り替わる） */
export function scaleUp(s: GameState): GameEvent[] {
  const n = nextScale(s);
  if (!n || !canScaleUp(s)) return [];
  const cur = T.scales.find((x) => x.lv === s.scale)!;
  s.coins -= n.cost;
  s.scale = n.lv;
  while (s.tanks.length < n.tanks) s.tanks.push({ phase: 'empty', until: 0, dur: 0, recipe: [], style: null, q: 0 });
  while (s.taps.length < n.taps) s.taps.push(null);
  s.counts.tanks = n.tanks;
  s.counts.taps = n.taps;
  s.counts.seats = n.seats;
  s.kegsClean += n.kegs - cur.kegs;
  const ev: GameEvent[] = [{ type: 'scaleUp', lv: n.lv }];
  grantCard(s, 'k_hist_ancient', ev);
  grantCard(s, 'k_proc_gravity_meter', ev);
  connectTaps(s, ev);
  return ev;
}
