// 指の動きの見分け方（03章 3-1）。DOM を使わない純粋な関数なのでテストできる。
// タップ＝選ぶ / 長押し＝作業 / スワイプ＝材料を投げる / ドラッグ＝画面を動かす
export const GESTURE = {
  tapMaxMs: 250,
  moveSlop: 10, // これ以上動いたら「動かした」
  pressMs: 180, // これ以上止まって押していたら長押し開始
  swipeMinSpeed: 0.6, // px/ms。離す直前の速さ
};

export type GestureKind = 'tap' | 'press' | 'swipe' | 'drag';

export interface PointerSample { x: number; y: number; t: number }

/** 押している途中：今の時点で何をしているか（null = まだ決まらない） */
export function classifyLive(down: PointerSample, now: PointerSample): 'press' | 'drag' | null {
  const moved = Math.hypot(now.x - down.x, now.y - down.y) > GESTURE.moveSlop;
  if (moved) return 'drag';
  if (now.t - down.t >= GESTURE.pressMs) return 'press';
  return null;
}

/** 離したとき：最終的に何だったか */
export function classifyEnd(down: PointerSample, up: PointerSample, recent: PointerSample | null, wasPress: boolean): GestureKind {
  if (wasPress) return 'press';
  const dist = Math.hypot(up.x - down.x, up.y - down.y);
  if (dist <= GESTURE.moveSlop) return up.t - down.t <= GESTURE.tapMaxMs ? 'tap' : 'press';
  const ref = recent ?? down;
  const dt = Math.max(1, up.t - ref.t);
  const speed = Math.hypot(up.x - ref.x, up.y - ref.y) / dt;
  return speed >= GESTURE.swipeMinSpeed ? 'swipe' : 'drag';
}
