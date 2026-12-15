// SVG パーツを一度だけ画像に焼いて、Canvas では drawImage するだけにする。
const cache = new Map<string, HTMLCanvasElement>();

export async function bakeSvg(key: string, svg: string, w: number, h: number, scale = devicePixelRatio || 1): Promise<HTMLCanvasElement> {
  const hit = cache.get(key);
  if (hit) return hit;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  cache.set(key, c);
  return c;
}
