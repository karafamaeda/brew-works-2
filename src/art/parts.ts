import { C } from './palette.ts';

// flat2.py の cyl() と同じ描き方：円柱は右側を影色、上面は楕円
function cyl(cx: number, top: number, w: number, h: number, base: string, shade: string, lid: string, ry = w * 0.18): string {
  const x = cx - w / 2, sx = cx + w * 0.18;
  return `<path d="M${x},${top} v${h} a${w / 2},${ry} 0 0 0 ${w},0 v${-h} z" fill="${base}"/>
  <path d="M${sx},${top} v${h + ry * 0.98} a${w / 2},${ry} 0 0 0 ${x + w - sx},${-ry * 0.98} v${-h} z" fill="${shade}"/>
  <ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="${lid}"/>`;
}

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

// 見本パーツ：ケトル（今どきのステンレス。03章の決定で銅はやめた）
export function kettleSvg(w = 120, h = 140): string {
  const cx = w / 2, base = h - 10;
  return svg(w, h, `<ellipse cx="${cx}" cy="${base}" rx="50" ry="14" fill="${C.shadow}"/>
  ${cyl(cx, 30, 96, 90, C.steel, C.steelS, C.steelL)}
  <circle cx="${cx - 22}" cy="72" r="9" fill="${C.cream}"/>`);
}

// ↓ ここから下は「仮の絵」。見た目スレッド（docs/visual）の本番パーツで差しかえる。
// 大きさの基準：100×100 で描き、置く場所の大きさに合わせて縮める。
export const PART_SVGS: Record<string, string> = {
  tank: svg(100, 100, `<ellipse cx="50" cy="92" rx="30" ry="7" fill="${C.shadow}"/>
    ${cyl(50, 18, 52, 58, C.steel, C.steelS, C.steelL, 8)}
    <path d="M24,76 L50,90 L76,76 z" fill="${C.steelS}"/>`),
  mill: svg(100, 100, `<ellipse cx="50" cy="92" rx="30" ry="7" fill="${C.shadow}"/>
    <path d="M28,20 h44 l-10,26 h-24 z" fill="${C.steel}"/><path d="M58,20 h14 l-10,26 h-4 z" fill="${C.steelS}"/>
    <rect x="34" y="46" width="32" height="40" fill="${C.steelD}"/>`),
  mash: svg(100, 100, `<ellipse cx="50" cy="92" rx="34" ry="8" fill="${C.shadow}"/>${cyl(50, 30, 60, 52, C.steel, C.steelS, C.steelL, 10)}`),
  kettle: svg(100, 100, `<ellipse cx="50" cy="92" rx="34" ry="8" fill="${C.shadow}"/>${cyl(50, 26, 64, 56, C.steel, C.steelS, C.steelL, 11)}
    <rect x="46" y="8" width="8" height="18" fill="${C.steelD}"/>`),
  keg: svg(100, 100, `<ellipse cx="50" cy="92" rx="22" ry="6" fill="${C.shadow}"/>${cyl(50, 24, 40, 62, C.steelL, C.steelS, C.steel, 7)}
    <rect x="30" y="40" width="40" height="5" fill="${C.steelS}"/><rect x="30" y="66" width="40" height="5" fill="${C.steelS}"/>`),
  tap: svg(100, 100, `<rect x="20" y="22" width="60" height="12" fill="${C.wood}"/><rect x="20" y="30" width="60" height="4" fill="${C.woodS}"/>
    <rect x="44" y="34" width="12" height="24" fill="${C.steel}"/><rect x="50" y="34" width="6" height="24" fill="${C.steelS}"/>
    <rect x="45" y="4" width="10" height="18" fill="${C.red}"/>`),
  seat: svg(100, 100, `<ellipse cx="50" cy="92" rx="22" ry="5" fill="${C.shadow}"/><rect x="47" y="52" width="6" height="38" fill="${C.steelD}"/>
    <ellipse cx="50" cy="50" rx="22" ry="8" fill="${C.wall}"/><path d="M50,42 a22,8 0 0 1 22,8 a22,8 0 0 1 -22,8 z" fill="${C.wall2}"/>`),
  sack: svg(100, 100, `<ellipse cx="50" cy="92" rx="30" ry="7" fill="${C.shadow}"/>
    <path d="M24,30 q26,-14 52,0 l6,58 h-64 z" fill="${C.sack}"/><path d="M58,26 q10,1 18,4 l6,58 h-24 z" fill="${C.sackS}"/>`),
  washer: svg(100, 100, `<ellipse cx="50" cy="92" rx="36" ry="7" fill="${C.shadow}"/>
    <rect x="16" y="36" width="68" height="50" fill="${C.blue}"/><rect x="62" y="36" width="22" height="50" fill="${C.blueS}"/>
    <rect x="28" y="20" width="18" height="16" fill="${C.steel}"/>`),
  customer: svg(100, 100, `<circle cx="50" cy="30" r="16" fill="${C.skin}"/><path d="M58,16 a16,16 0 0 1 0,28 z" fill="${C.skinS}"/>
    <path d="M34,22 q16,-18 32,0 z" fill="${C.hair}"/><rect x="30" y="48" width="40" height="40" rx="6" fill="${C.green}"/>
    <rect x="54" y="48" width="16" height="40" fill="${C.greenS}"/>`),
};
