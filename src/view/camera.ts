// カメラ（画面の移動）。上下＝工程、左右＝増築エリア。キャラは歩かず、画面が動く。
// ドラッグで動かし、離すと慣性で少し流れる。focus() で指定の場所へスッと飛ぶ。
export interface Camera {
  x: number; y: number; // 見ている左上（ワールド座標）
  vx: number; vy: number; // 慣性（px/秒）
  tx: number | null; ty: number | null; // 飛び先
  viewW: number; viewH: number;
  worldW: number; worldH: number;
  /** 上にどれだけはみ出して見られるか（醸造長の吹き出しの下に店が来るように） */
  minY?: number;
}

export function makeCamera(viewW: number, viewH: number, worldW: number, worldH: number): Camera {
  return { x: 0, y: 0, vx: 0, vy: 0, tx: null, ty: null, viewW, viewH, worldW, worldH };
}

export function clampCam(c: Camera) {
  c.x = Math.max(0, Math.min(c.worldW - c.viewW, c.x));
  c.y = Math.max(c.minY ?? 0, Math.min(Math.max(0, c.worldH - c.viewH), c.y));
}

export function panBy(c: Camera, dx: number, dy: number) {
  c.tx = c.ty = null;
  c.vx = c.vy = 0;
  c.x -= dx; c.y -= dy;
  clampCam(c);
}

export function fling(c: Camera, vx: number, vy: number) {
  c.vx = -vx * 1000; c.vy = -vy * 1000;
}

/** 列の真ん中にそろえる（左右は1画面ずつ止まると見やすい） */
export function snapColumn(c: Camera) {
  const col = Math.round((c.x + c.vx * 0.25) / c.viewW);
  c.tx = Math.max(0, Math.min(c.worldW - c.viewW, col * c.viewW));
  c.vx = 0;
}

export function focusOn(c: Camera, wx: number, wy: number) {
  c.tx = Math.max(0, Math.min(c.worldW - c.viewW, Math.floor(wx / c.viewW) * c.viewW));
  c.ty = Math.max(c.minY ?? 0, Math.min(Math.max(0, c.worldH - c.viewH), wy - c.viewH / 2));
}

export function updateCam(c: Camera, dt: number) {
  if (c.tx !== null || c.ty !== null) {
    const k = 1 - Math.exp(-dt * 10);
    if (c.tx !== null) { c.x += (c.tx - c.x) * k; if (Math.abs(c.tx - c.x) < 0.5) { c.x = c.tx; c.tx = null; } }
    if (c.ty !== null) { c.y += (c.ty - c.y) * k; if (Math.abs(c.ty - c.y) < 0.5) { c.y = c.ty; c.ty = null; } }
  }
  if (c.vx || c.vy) {
    c.x += c.vx * dt; c.y += c.vy * dt;
    const f = Math.exp(-dt * 5);
    c.vx *= f; c.vy *= f;
    if (Math.abs(c.vx) < 5) c.vx = 0;
    if (Math.abs(c.vy) < 5) c.vy = 0;
  }
  clampCam(c);
}

/** ワールドの点が画面の中にあるか */
export const inView = (c: Camera, wx: number, wy: number, m = 0) =>
  wx >= c.x + m && wx <= c.x + c.viewW - m && wy >= c.y + m && wy <= c.y + c.viewH - m;
