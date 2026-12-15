import './style.css';
import { C } from './art/palette';
import { bakeSvg } from './art/bake';
import { kettleSvg } from './art/parts';

// 論理サイズ：スマホ縦 390×800（1と同じ）
const W = 390, H = 800;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;
const dpr = devicePixelRatio || 1;
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.scale(dpr, dpr);

const kettle = await bakeSvg('kettle', kettleSvg(), 120, 140);

function frame(t: number) {
  ctx.fillStyle = C.cream;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = C.cream;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Brew Works 2', 16, 36);
  const bob = Math.sin(t / 400) * 2;
  ctx.drawImage(kettle, W / 2 - 60, 300 + bob, 120, 140);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
