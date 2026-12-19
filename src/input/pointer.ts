// ブラウザの指・マウスを、ゲーム用の入力（GameInput）に変える。
// 座標は論理サイズ（390×800）にそろえる。PC：ホイール＝スクロール、クリック＝タップ、押しっぱなし＝長押し。
import { classifyEnd, classifyLive, type PointerSample } from './gestures.ts';

export type GameInput =
  | { kind: 'tap'; x: number; y: number }
  | { kind: 'press-start'; x: number; y: number }
  | { kind: 'press-end'; x: number; y: number; dur: number }
  | { kind: 'drag'; x: number; y: number; dx: number; dy: number }
  | { kind: 'drag-end'; x: number; y: number; vx: number; vy: number }
  | { kind: 'swipe'; x: number; y: number; dx: number; dy: number; vx: number; vy: number; x0: number; y0: number }
  | { kind: 'wheel'; x: number; y: number; dx: number; dy: number }
  | { kind: 'down'; x: number; y: number }
  // 生の指の動き（ミニゲーム用。仕分けの前に必ず届く）
  | { kind: 'move'; x: number; y: number }
  | { kind: 'up'; x: number; y: number };

export function attachPointer(canvas: HTMLCanvasElement, W: number, H: number, emit: (e: GameInput) => void, now = () => performance.now()) {
  let down: PointerSample | null = null;
  let last: PointerSample | null = null;
  let recent: PointerSample[] = [];
  let pressing = false, dragging = false, pid = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const toLocal = (e: { clientX: number; clientY: number }): PointerSample => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, t: now() };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (down) return; // 指は1本だけ見る
    pid = e.pointerId;
    canvas.setPointerCapture(pid);
    down = last = toLocal(e);
    recent = [down];
    pressing = dragging = false;
    emit({ kind: 'down', x: down.x, y: down.y });
    timer = setTimeout(() => {
      if (down && !dragging && !pressing && last && classifyLive(down, { ...last, t: now() }) === 'press') {
        pressing = true;
        emit({ kind: 'press-start', x: down.x, y: down.y });
      }
    }, 180);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== pid) return;
    const p = toLocal(e);
    emit({ kind: 'move', x: p.x, y: p.y });
    recent.push(p);
    while (recent.length > 2 && p.t - recent[0].t > 80) recent.shift();
    if (!pressing && !dragging && classifyLive(down, p) === 'drag') dragging = true;
    if (dragging) emit({ kind: 'drag', x: p.x, y: p.y, dx: p.x - last!.x, dy: p.y - last!.y });
    last = p;
  });

  const end = (e: PointerEvent, cancel = false) => {
    if (!down || e.pointerId !== pid) return;
    clearTimeout(timer);
    const up = toLocal(e);
    emit({ kind: 'up', x: up.x, y: up.y });
    const ref = recent[0] ?? down;
    const dt = Math.max(1, up.t - ref.t);
    const vx = (up.x - ref.x) / dt, vy = (up.y - ref.y) / dt;
    const kind = cancel ? (pressing ? 'press' : 'drag') : classifyEnd(down, up, ref, pressing);
    if (kind === 'tap') emit({ kind: 'tap', x: up.x, y: up.y });
    else if (kind === 'press') {
      if (!pressing) emit({ kind: 'press-start', x: down.x, y: down.y });
      emit({ kind: 'press-end', x: up.x, y: up.y, dur: up.t - down.t });
    } else if (kind === 'swipe') emit({ kind: 'swipe', x: up.x, y: up.y, x0: down.x, y0: down.y, dx: up.x - down.x, dy: up.y - down.y, vx, vy });
    if (dragging || kind === 'swipe') emit({ kind: 'drag-end', x: up.x, y: up.y, vx, vy });
    down = last = null;
    pressing = dragging = false;
  };
  canvas.addEventListener('pointerup', (e) => end(e));
  canvas.addEventListener('pointercancel', (e) => end(e, true));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = toLocal(e);
    emit({ kind: 'wheel', x: p.x, y: p.y, dx: e.shiftKey ? e.deltaY : e.deltaX, dy: e.shiftKey ? 0 : e.deltaY });
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
