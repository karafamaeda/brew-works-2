// 最初の5分のチュートリアル（docs/design/tutorial.md の S01〜S15 を試作向けにまとめたもの）。
// 中身（state.tut）だけを動かす。画面は view 側が tutView() を見て描く。Node の自動プレイでも最後まで進む。
import type { GameState } from './state.ts';
import type { GameEvent } from './model.ts';
import type { StringKey } from '../data/strings.ts';
import { INGREDIENTS } from '../data/tuning.ts';

export interface TutStep {
  id: string;
  /** 順に出す吹き出し（3秒ずつ、最後のは残る） */
  lines: StringKey[];
  /** 光らせる場所：作業の吹き出し、区画、下のボタン */
  spot?: 'job:brew' | 'job:rack' | 'job:keg' | 'job:pour' | 'job:wash' | 'area:materials' | 'bar:zukan';
  /** カメラを寄せる区画 */
  focus?: string;
  /** 光らせた所しか押せない（前半だけ。後半は光るだけで、ほかも押せる） */
  lock?: boolean;
}

export const STEPS: TutStep[] = [
  { id: 'welcome', lines: ['tut.s01.1', 'tut.s01.2'], focus: 'brewhouse' },
  { id: 'brew1', lines: ['tut.s02.1'], spot: 'job:brew', focus: 'brewhouse', lock: true },
  { id: 'ferm1', lines: ['tut.s05.3', 'tut.s06.1', 'tut.s06.2'] },
  { id: 'shop1', lines: ['tut.s06.3'] },
  { id: 'arrow1', lines: ['tut.s06.4'], spot: 'job:rack', lock: true },
  { id: 'keg1', lines: ['tut.s08.1'], spot: 'job:keg', focus: 'fermenter', lock: true },
  { id: 'cust1', lines: ['tut.s08.2', 'tut.s09.c1', 'tut.s09.1'], spot: 'job:pour', focus: 'shop', lock: true },
  { id: 'free1', lines: ['tut.s09.2', 'tut.s09.3'] },
  { id: 'wash1', lines: ['tut.s10.1', 'tut.s10.2'], spot: 'job:wash' },
  { id: 'buy1', lines: ['tut.s10.3', 'tut.s11.c1', 'tut.s11.1'], spot: 'area:materials' },
  { id: 'brew2', lines: ['tut.s12.1', 'tut.s11.3'], spot: 'job:brew' },
  { id: 'busy2', lines: [] },
  { id: 'retry', lines: ['tut.s12.2'] },
  { id: 'zukan', lines: ['tut.s14.3', 'tut.s15.1'], spot: 'bar:zukan' },
  { id: 'end', lines: ['tut.s15.2'] },
];

const idx = (id: string) => STEPS.findIndex((x) => x.id === id);
const at = (s: GameState) => idx(s.tut.step);
export const tutDone = (s: GameState) => s.tut.step === 'end';

/** 何をしていいか（前半は光らせた所しか動かない） */
export function tutAllows(s: GameState, what: 'brew' | 'customer' | 'scrollV' | 'scrollH' | 'hud' | 'bar' | 'buy'): boolean {
  const i = at(s);
  switch (what) {
    case 'brew': return i === idx('brew1') || i >= idx('brew2');
    case 'customer': return i >= idx('free1');
    case 'scrollV': return i >= idx('ferm1');
    case 'scrollH': return i >= idx('wash1');
    case 'hud': return i >= idx('free1');
    case 'bar': return i >= idx('zukan');
    case 'buy': return i >= idx('buy1');
  }
}

/** チュートリアル中に買えるのはカラメルモルトだけ */
export const tutBuyable = (s: GameState, id: string) => tutDone(s) || id === 'caramel_malt';

function go(s: GameState, id: string, ev: GameEvent[]) {
  s.tut.step = id;
  s.tut.t = s.time;
  s.tut.li = 0;
  if (id === 'cust1') {
    // 最初のお客さん。待ちゲージは減らない（tutorial.md S09）
    const job = { id: s.nextJobId++, kind: 'pour' as const, area: 'shop', slot: 2, born: s.time, deadline: s.time + 30, style: s.taps.find(Boolean)?.style ?? 'pale_ale', frozen: true };
    s.jobs.push(job);
    ev.push({ type: 'job', job });
  }
  if (id === 'free1') s.nextCustomer = s.time + 2;
  if (id === 'wash1') { s.kegsDirty++; ev.push({ type: 'kegReturn' }); }
  if (id === 'end') for (const j of s.jobs) j.frozen = false;
}

/** 時間で進む歩 */
export function tutTick(s: GameState, ev: GameEvent[]) {
  const st = s.tut.step, dt = s.time - s.tut.t;
  if (st === 'welcome' && dt > 5) go(s, 'brew1', ev);
  if (st === 'free1' && dt > 6 && s.stats.orders >= 3) go(s, 'wash1', ev);
  if (st === 'shop1' && s.jobs.some((j) => j.kind === 'rack')) go(s, 'arrow1', ev);
  if (st === 'free1' && dt > 15) go(s, 'wash1', ev);
}

/** できごとで進む歩 */
export function tutOnEvent(s: GameState, evs: GameEvent[]) {
  const ev: GameEvent[] = [];
  for (const e of evs) {
    const st = s.tut.step;
    if (e.type === 'done') {
      const k = e.job.kind;
      if (st === 'brew1' && k === 'brew') go(s, 'ferm1', ev);
      else if ((st === 'ferm1' || st === 'shop1' || st === 'arrow1') && k === 'rack') go(s, 'keg1', ev);
      else if (st === 'keg1' && k === 'keg') go(s, 'cust1', ev);
      else if (st === 'cust1' && k === 'pour') go(s, 'free1', ev);
      else if (st === 'wash1' && k === 'wash') go(s, 'buy1', ev);
      else if (st === 'brew2' && k === 'brew') go(s, 'busy2', ev);
      else if (st === 'retry' && k === 'brew') go(s, 'busy2', ev);
    }
    if (e.type === 'bought' && st === 'buy1') go(s, 'brew2', ev);
    if (e.type === 'discover' && e.style === 'amber_ale' && (st === 'busy2' || st === 'retry' || st === 'brew2')) go(s, 'zukan', ev);
    if ((e.type === 'near' || e.type === 'unnamed') && st === 'busy2') go(s, 'retry', ev);
  }
  evs.push(...ev);
}

/** 画面側からのできごと（スクロールで店を見た、図鑑を閉じた、飛ばす） */
export function tutUi(s: GameState, what: 'saw_shop' | 'zukan_closed' | 'skip' | 'next'): GameEvent[] {
  const ev: GameEvent[] = [];
  // タップで次の吹き出しへ（サクサク進む。オーナー 2026-12-16）
  if (what === 'next' && !tutDone(s)) {
    const n = tutLines(s).length;
    const cur = tutLineIndex(s);
    if (cur < n - 1) s.tut.li = cur + 1;
    else if (s.tut.step === 'welcome') go(s, 'brew1', ev);
  }
  if (what === 'saw_shop' && s.tut.step === 'ferm1' && tutLineIndex(s) >= 2) go(s, 'shop1', ev);
  if (what === 'zukan_closed' && s.tut.step === 'zukan') go(s, 'end', ev);
  if (what === 'skip' && !tutDone(s)) {
    if (at(s) < idx('wash1')) s.kegsClean++; // 戻ってくるはずだったケグ
    go(s, 'end', ev);
  }
  return ev;
}

const LINE_SEC = 3.2;

function tutLines(s: GameState): StringKey[] {
  const st = STEPS[at(s)];
  if (!st) return [];
  const lines = [...st.lines];
  const cost = INGREDIENTS.find((x) => x.id === 'caramel_malt')!.cost;
  if (st.id === 'buy1' && s.coins < cost && s.time - s.tut.t > 6) lines.push('tut.s11.2');
  return lines;
}
/** 何行目か：時間がたつか、タップで進む */
function tutLineIndex(s: GameState): number {
  const n = tutLines(s).length;
  return Math.min(n - 1, Math.max(s.tut.li ?? 0, Math.floor((s.time - s.tut.t) / LINE_SEC)));
}

/** 今の歩で出す吹き出し */
export function tutLine(s: GameState): StringKey | null {
  const st = STEPS[at(s)];
  if (!st) return null;
  const dt = s.time - s.tut.t;
  if (st.id === 'end' && dt > 6) return null;
  if (st.id === 'busy2') return null;
  const lines = tutLines(s);
  if (!lines.length) return null;
  return lines[tutLineIndex(s)];
}

/** 光らせた所しか押せないか */
export const tutLocked = (s: GameState) => !!STEPS[at(s)]?.lock;

export const tutStep = (s: GameState) => STEPS[at(s)];
