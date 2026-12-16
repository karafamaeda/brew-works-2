// 描画。ゲームの中身（state）とカメラを見て描くだけ。中身は変えない。
// あわせて「押せる場所」（Hit）を毎フレーム作り、入力側に渡す。
import { C } from '../art/palette.ts';
import { center, type AreaBox, type Rect } from '../core/layout.ts';
import { fmt } from '../core/format.ts';
import { t } from '../core/i18n.ts';
import type { GameState, Job } from '../core/state.ts';
import { FLOWS } from '../data/layout.ts';
import type { StringKey } from '../data/strings.ts';
import { inView, type Camera } from './camera.ts';

export const W = 390, H = 800, TOP = 56, BOTTOM = 72;
export const VIEW_H = H - TOP - BOTTOM;

export interface Hit extends Rect { id: string; tap: () => void }

export interface Frame {
  g: CanvasRenderingContext2D;
  s: GameState;
  cam: Camera;
  areas: AreaBox[];
  parts: Map<string, CanvasImageSource>;
  now: number; // 画面の時計（点滅など）
  perMin: number;
  hits: Hit[];
  onJob: (j: Job) => void;
  onFocus: (wx: number, wy: number) => void;
  onButton: (id: string) => void;
}

const sx = (f: Frame, wx: number) => wx - f.cam.x;
const sy = (f: Frame, wy: number) => wy - f.cam.y + TOP;

/** 作業の吹き出しを出すワールド座標 */
export function jobAnchor(areas: AreaBox[], j: Job): { x: number; y: number } {
  const a = areas.find((a) => a.spec.id === j.area);
  if (!a) return { x: 0, y: 0 };
  const st = a.stations.filter((s) => s.kind !== 'mill' && s.kind !== 'mash')[j.slot] ?? a.stations[0];
  const r = st ?? a;
  return { x: r.x + r.w / 2, y: r.y + 6 };
}

const JOB_KEY: Record<Job['kind'], StringKey> = { brew: 'job.brew', keg: 'job.keg', pour: 'job.pour', wash: 'job.wash' };

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function drawWorld(f: Frame) {
  const { g, s, cam, areas } = f;
  g.save();
  g.beginPath();
  g.rect(0, TOP, W, VIEW_H);
  g.clip();
  // 床：列ごとに少し色を変える
  for (let c = 0; c < 3; c++) {
    g.fillStyle = c === 1 ? C.floor : C.floor2;
    g.fillRect(sx(f, c * cam.viewW), TOP, cam.viewW, VIEW_H);
  }
  // 物の流れ（矢印）
  g.fillStyle = 'rgba(168,85,59,.35)';
  for (const [a, b] of FLOWS) {
    const A = areas.find((x) => x.spec.id === a), B = areas.find((x) => x.spec.id === b);
    if (!A || !B || !A.unlocked || !B.unlocked) continue;
    const p = center(A), q = center(B);
    const ang = Math.atan2(q.y - p.y, q.x - p.x);
    // 区画の境目に小さな三角
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    g.save();
    g.translate(sx(f, mx), sy(f, my));
    g.rotate(ang);
    g.beginPath(); g.moveTo(9, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.fill();
    g.restore();
  }
  for (const a of areas) {
    const x = sx(f, a.x), y = sy(f, a.y);
    if (x > W || x + a.w < 0 || y > H || y + a.h < TOP) continue;
    if (!a.unlocked) {
      if (a.spec.locked === 'sign') drawSign(f, a, x, y);
      continue;
    }
    g.fillStyle = C.cream;
    roundRect(g, x, y, a.w, a.h, 10);
    g.fillStyle = C.ink;
    g.font = 'bold 13px sans-serif';
    g.fillText(t(a.spec.name), x + 10, y + 18);
    for (const st of a.stations) {
      const img = f.parts.get(st.kind);
      const size = Math.min(st.w, st.h);
      if (img) g.drawImage(img, sx(f, st.x + (st.w - size) / 2), sy(f, st.y + (st.h - size) / 2), size, size);
      if (st.kind === 'tank') drawTankState(f, s.tanks[st.index], st);
      if (st.kind === 'seat' && s.jobs.some((j) => j.kind === 'pour' && j.slot === st.index)) {
        const img2 = f.parts.get('customer');
        if (img2) g.drawImage(img2, sx(f, st.x + (st.w - size) / 2), sy(f, st.y + (st.h - size) / 2 - size * 0.2), size, size);
      }
    }
    if (a.spec.id === 'fridge') drawCount(f, a, `🛢 ${s.kegsFull}`);
    if (a.spec.id === 'kegwash') drawCount(f, a, `✓${s.kegsClean}  ✗${s.kegsDirty}`);
    if (a.spec.id === 'tap') drawCount(f, a, s.pourLeft ? `${s.pourLeft}/10` : '—');
  }
  // 冷却（表示だけ）：ケトルとファーメンターの間
  const bh = areas.find((a) => a.spec.id === 'brewhouse'), fe = areas.find((a) => a.spec.id === 'fermenter');
  if (bh && fe) {
    const label = `❄ ${t('area.cooling')} 20°C`;
    g.font = 'bold 11px sans-serif';
    const w = g.measureText(label).width + 14;
    const cx = sx(f, bh.x + bh.w - 8) - w, cy = sy(f, (fe.y + fe.h + bh.y) / 2) - 10;
    g.fillStyle = C.blue; roundRect(g, cx, cy, w, 20, 10);
    g.fillStyle = C.cream;
    g.fillText(label, cx + 7, cy + 14);
  }
  // 作業の吹き出し（画面内のもの）
  for (const j of s.jobs) {
    const p = jobAnchor(areas, j);
    if (!inView(cam, p.x, p.y, -30)) continue;
    drawBubble(f, j, sx(f, p.x), sy(f, p.y));
  }
  g.restore();
}

function drawSign(f: Frame, a: AreaBox, x: number, y: number) {
  const { g } = f;
  g.fillStyle = 'rgba(217,83,63,.10)';
  roundRect(g, x, y, a.w, a.h, 10);
  const w = Math.min(a.w - 20, 150), h = 54;
  const bx = x + (a.w - w) / 2, by = y + (a.h - h) / 2;
  g.fillStyle = C.wood; roundRect(g, bx, by, w, h, 6);
  g.fillStyle = C.woodS; g.fillRect(bx + w - 10, by + 4, 6, h - 8);
  g.fillStyle = C.cream; g.textAlign = 'center';
  g.font = 'bold 13px sans-serif';
  g.fillText(t(a.spec.name), bx + w / 2, by + 20);
  g.font = '11px sans-serif';
  g.fillText(`${t('sign.soon')}・${t('sign.unlock', { n: a.spec.unlock.scale })}`, bx + w / 2, by + 40);
  g.textAlign = 'left';
  f.hits.push({ id: 'area:' + a.spec.id, x: bx, y: by, w, h, tap: () => f.onButton('locked') });
}

function drawTankState(f: Frame, tk: GameState['tanks'][number] | undefined, r: Rect) {
  if (!tk) return;
  const { g, s } = f;
  const x = sx(f, r.x + r.w * 0.2), y = sy(f, r.y + r.h - 8), w = r.w * 0.6;
  g.fillStyle = C.floor2; g.fillRect(x, y, w, 5);
  if (tk.phase === 'ferment') {
    const p = 1 - Math.max(0, tk.until - s.time) / 45;
    g.fillStyle = C.beer; g.fillRect(x, y, w * Math.min(1, p), 5);
  } else if (tk.phase === 'ready') {
    g.fillStyle = C.green; g.fillRect(x, y, w, 5);
  }
}

function drawCount(f: Frame, a: AreaBox, text: string) {
  const { g } = f;
  g.fillStyle = C.ink; g.font = '12px sans-serif'; g.textAlign = 'right';
  g.fillText(text, sx(f, a.x + a.w - 10), sy(f, a.y + 18));
  g.textAlign = 'left';
}

function urgency(s: GameState, j: Job): number {
  if (j.deadline === null) return 0.3;
  return 1 - (j.deadline - s.time) / (j.deadline - j.born);
}

function drawBubble(f: Frame, j: Job, x: number, y: number) {
  const { g, s } = f;
  const label = t(JOB_KEY[j.kind]);
  g.font = 'bold 12px sans-serif';
  const w = Math.max(44, g.measureText(label).width + 16), h = 24;
  const u = urgency(s, j);
  const bob = Math.sin(f.now / 200 + j.id) * 2;
  const bx = x - w / 2, by = y - h - 4 + bob;
  g.fillStyle = u > 0.7 ? C.red : u > 0.4 ? C.yel : C.green;
  roundRect(g, bx, by, w, h, 12);
  g.beginPath(); g.moveTo(x - 5, by + h); g.lineTo(x + 5, by + h); g.lineTo(x, by + h + 6); g.fill();
  g.fillStyle = C.cream; g.textAlign = 'center';
  g.fillText(label, x, by + 16);
  g.textAlign = 'left';
  f.hits.push({ id: 'job:' + j.id, x: bx - 6, y: by - 6, w: w + 12, h: h + 14, tap: () => f.onJob(j) });
}

/** 画面外の「今やって！」を、端の矢印で知らせる（03章 3-2） */
function drawEdgeArrows(f: Frame) {
  const { g, s, cam, areas } = f;
  const cx = W / 2, cy = TOP + VIEW_H / 2;
  const used: { x: number; y: number }[] = [];
  for (const j of s.jobs) {
    const p = jobAnchor(areas, j);
    if (inView(cam, p.x, p.y, -30)) continue;
    const dx = sx(f, p.x) - cx, dy = sy(f, p.y) - cy;
    const m = 22;
    const kx = (W / 2 - m) / Math.abs(dx || 1e-6), ky = (VIEW_H / 2 - m) / Math.abs(dy || 1e-6);
    const k = Math.min(kx, ky);
    let ax = cx + dx * k, ay = cy + dy * k;
    // 重なったら少しずらす
    for (const u of used) if (Math.hypot(u.x - ax, u.y - ay) < 34) { if (Math.abs(dx) > Math.abs(dy)) ay += 36; else ax += 46; }
    used.push({ x: ax, y: ay });
    const u = urgency(s, j);
    const blink = u > 0.7 && Math.floor(f.now / 250) % 2 === 0;
    g.save();
    g.translate(ax, ay);
    g.fillStyle = blink ? C.redS : u > 0.7 ? C.red : u > 0.4 ? C.yelS : C.ink;
    g.beginPath(); g.arc(0, 0, 17, 0, Math.PI * 2); g.fill();
    g.rotate(Math.atan2(dy, dx));
    g.beginPath(); g.moveTo(24, 0); g.lineTo(14, -7); g.lineTo(14, 7); g.fill();
    g.restore();
    g.fillStyle = C.cream; g.font = 'bold 9px sans-serif'; g.textAlign = 'center';
    g.fillText(t(JOB_KEY[j.kind]).slice(0, 4), ax, ay + 3);
    g.textAlign = 'left';
    f.hits.push({ id: 'edge:' + j.id, x: ax - 22, y: ay - 22, w: 44, h: 44, tap: () => f.onFocus(p.x, p.y) });
  }
}

function drawHud(f: Frame) {
  const { g, s } = f;
  g.fillStyle = C.ink; g.fillRect(0, 0, W, TOP);
  g.fillStyle = C.yel; g.beginPath(); g.arc(22, 28, 10, 0, Math.PI * 2); g.fill();
  g.fillStyle = C.cream; g.font = 'bold 20px sans-serif';
  g.fillText(fmt(s.coins), 40, 35);
  g.font = '12px sans-serif'; g.fillStyle = C.floor2;
  g.fillText(t('hud.perMin', { v: fmt(f.perMin) }), 40, 50);
  g.textAlign = 'right'; g.font = 'bold 13px sans-serif'; g.fillStyle = C.cream;
  g.fillText(`🏅${s.medals}  🧬${s.strains}`, W - 12, 26);
  g.font = '11px sans-serif'; g.fillStyle = C.floor2;
  g.fillText(`Lv${s.scale}${s.settings.easy ? ' EASY' : ''}`, W - 12, 44);
  g.textAlign = 'left';
}

const BAR: { id: string; key: StringKey }[] = [
  { id: 'staff', key: 'bar.staff' }, { id: 'upgrade', key: 'bar.upgrade' },
  { id: 'zukan', key: 'bar.zukan' }, { id: 'settings', key: 'bar.settings' },
];

function drawBar(f: Frame) {
  const { g } = f;
  const y = H - BOTTOM;
  g.fillStyle = C.ink; g.fillRect(0, y, W, BOTTOM);
  const bw = W / BAR.length;
  BAR.forEach((b, i) => {
    const x = i * bw;
    g.fillStyle = C.wall; roundRect(g, x + 6, y + 10, bw - 12, BOTTOM - 22, 10);
    g.fillStyle = C.cream; g.font = 'bold 13px sans-serif'; g.textAlign = 'center';
    g.fillText(t(b.key), x + bw / 2, y + BOTTOM / 2 + 3);
    g.textAlign = 'left';
    f.hits.push({ id: 'bar:' + b.id, x: x + 6, y: y + 10, w: bw - 12, h: BOTTOM - 22, tap: () => f.onButton(b.id) });
  });
  // 列の位置（左・真ん中・右）
  const col = Math.round(f.cam.x / f.cam.viewW);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i === col ? C.cream : 'rgba(251,244,230,.35)';
    g.beginPath(); g.arc(W / 2 + (i - 1) * 12, y + BOTTOM - 6, 3, 0, Math.PI * 2); g.fill();
  }
}

export function drawFrame(f: Frame) {
  f.hits.length = 0;
  f.g.fillStyle = C.ink;
  f.g.fillRect(0, 0, W, H);
  drawWorld(f);
  drawEdgeArrows(f);
  drawHud(f);
  drawBar(f);
}

export function drawToast(g: CanvasRenderingContext2D, text: string, alpha: number) {
  if (alpha <= 0) return;
  g.globalAlpha = Math.min(1, alpha);
  g.font = 'bold 14px sans-serif';
  const w = g.measureText(text).width + 28;
  g.fillStyle = C.ink;
  roundRect(g, (W - w) / 2, TOP + 12, w, 32, 16);
  g.fillStyle = C.cream; g.textAlign = 'center';
  g.fillText(text, W / 2, TOP + 33);
  g.textAlign = 'left';
  g.globalAlpha = 1;
}

/** 設定パネル（仮）。押せる場所を返す */
export function drawSettings(g: CanvasRenderingContext2D, s: GameState, hits: Hit[], on: (id: string) => void) {
  g.fillStyle = 'rgba(58,46,39,.6)'; g.fillRect(0, 0, W, H);
  const px = 30, py = 200, pw = W - 60, ph = 330;
  g.fillStyle = C.cream; roundRect(g, px, py, pw, ph, 14);
  g.fillStyle = C.ink; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
  g.fillText(t('settings.title'), W / 2, py + 40);
  const rows: [string, string][] = [
    ['lang', t('settings.lang')],
    ['easy', t(s.settings.easy ? 'settings.easy.on' : 'settings.easy.off')],
    ['reset', t('settings.reset')],
    ['close', t('settings.close')],
  ];
  rows.forEach(([id, label], i) => {
    const y = py + 66 + i * 62;
    g.fillStyle = id === 'close' ? C.ink : id === 'reset' ? C.red : C.wall;
    roundRect(g, px + 24, y, pw - 48, 48, 10);
    g.fillStyle = C.cream; g.font = 'bold 16px sans-serif';
    g.fillText(label, W / 2, y + 30);
    hits.push({ id: 'set:' + id, x: px + 24, y, w: pw - 48, h: 48, tap: () => on(id) });
  });
  g.textAlign = 'left';
}
