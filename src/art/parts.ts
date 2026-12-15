import { C } from './palette';

// flat2.py の cyl() と同じ描き方：円柱は右側を影色、上面は楕円
function cyl(cx: number, top: number, w: number, h: number, base: string, shade: string, lid: string, ry = w * 0.18): string {
  const x = cx - w / 2, sx = cx + w * 0.18;
  return `<path d="M${x},${top} v${h} a${w / 2},${ry} 0 0 0 ${w},0 v${-h} z" fill="${base}"/>
  <path d="M${sx},${top} v${h + ry * 0.98} a${w / 2},${ry} 0 0 0 ${x + w - sx},${-ry * 0.98} v${-h} z" fill="${shade}"/>
  <ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="${lid}"/>`;
}

// 見本パーツ：銅のケトル
export function kettleSvg(w = 120, h = 140): string {
  const cx = w / 2, base = h - 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <ellipse cx="${cx}" cy="${base}" rx="50" ry="14" fill="${C.shadow}"/>
  ${cyl(cx, 30, 96, 90, C.cop, C.copS, C.copL)}
  <circle cx="${cx - 22}" cy="72" r="9" fill="${C.cream}"/>
</svg>`;
}
