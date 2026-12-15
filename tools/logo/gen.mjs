// ロゴ案を SVG で書き出す。文字はフォントからパスに変換（フォント不要で表示できる）。
import opentype from 'opentype.js';
import fs from 'fs';
const F = p => opentype.parse(fs.readFileSync(new URL('./fonts/' + p, import.meta.url)).buffer);
const lil = F('LilitaOne-Regular.ttf');
const mpB = F('MPLUSRounded1c-Black.ttf');
const out = process.argv[2];

const C = {
  ink: '#3a2e27', cream: '#fbf4e6', yel: '#f2b33d', yelS: '#d6962a',
  cop: '#d9874a', copS: '#b5652f', copL: '#eaa671',
  steel: '#d3dadd', steelS: '#aab4ba', steelD: '#6f7c84', steelL: '#eef2f3',
  wood: '#c98a4b', woodS: '#a86e38', woodL: '#dca266',
  green: '#3e8e5e', greenS: '#2f7049', hop: '#8cc152', hopS: '#6fa33a',
  red: '#d9533f', glass: '#bfe0ee', glassS: '#9cc9dd', stout: '#3a2318', floor: '#efe3cc', floor2: '#e6d6b8', wall: '#a8553b',
};

// 文字列をパスに。字間 track（em比）。中央ぞろえ用に幅を返す
function text(font, s, size, track = 0) {
  let x = 0; const parts = [];
  const glyphs = font.stringToGlyphs(s);
  glyphs.forEach((g, i) => {
    parts.push({ g, x });
    x += g.advanceWidth * size / font.unitsPerEm + (i < glyphs.length - 1 ? track * size : 0);
  });
  const w = x;
  return {
    w,
    d: (ox, oy) => parts.map(p => p.g.getPath(ox + p.x, oy, size).toPathData(2)).join(''),
  };
}
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
// 影1段：右下にずらした影色 → 上に本体
const shadowed = (t, x, y, fill, sh, dx = 0, dy = 0.06) =>
  P(t.d(x + dx, y + dy * 1), sh) + P(t.d(x, y), fill);

// ── 発酵タンク（光は左上、右1/3が影）。基準 幅60・高さ120、(x,y)が左上
function tank(x, y, s = 1, beer = C.yel) {
  const S = v => +(v * s).toFixed(2), X = v => +(x + v * s).toFixed(2), Y = v => +(y + v * s).toFixed(2);
  return [
    // 脚
    `<rect x="${X(10)}" y="${Y(96)}" width="${S(5)}" height="${S(22)}" rx="${S(2)}" fill="${C.steelD}"/>`,
    `<rect x="${X(45)}" y="${Y(96)}" width="${S(5)}" height="${S(22)}" rx="${S(2)}" fill="${C.steelD}"/>`,
    // 円すいの底
    `<path d="M${X(0)} ${Y(78)}L${X(60)} ${Y(78)}L${X(36)} ${Y(104)}L${X(24)} ${Y(104)}Z" fill="${C.steel}"/>`,
    `<path d="M${X(40)} ${Y(78)}L${X(60)} ${Y(78)}L${X(36)} ${Y(104)}L${X(31)} ${Y(104)}Z" fill="${C.steelS}"/>`,
    `<rect x="${X(26)}" y="${Y(103)}" width="${S(8)}" height="${S(6)}" rx="${S(1.5)}" fill="${C.steelD}"/>`,
    // 胴
    `<rect x="${X(0)}" y="${Y(14)}" width="${S(60)}" height="${S(66)}" fill="${C.steel}"/>`,
    `<rect x="${X(40)}" y="${Y(14)}" width="${S(20)}" height="${S(66)}" fill="${C.steelS}"/>`,
    // 帯
    `<rect x="${X(0)}" y="${Y(30)}" width="${S(40)}" height="${S(3)}" fill="${C.steelS}"/>`,
    `<rect x="${X(40)}" y="${Y(30)}" width="${S(20)}" height="${S(3)}" fill="${C.steelD}"/>`,
    // 上ぶた（楕円）
    `<ellipse cx="${X(30)}" cy="${Y(14)}" rx="${S(30)}" ry="${S(9)}" fill="${C.steelL}"/>`,
    `<rect x="${X(22)}" y="${Y(9)}" width="${S(16)}" height="${S(5)}" rx="${S(2.5)}" fill="${C.steelS}"/>`,
    // のぞき窓（ビール）
    `<rect x="${X(12)}" y="${Y(42)}" width="${S(13)}" height="${S(30)}" rx="${S(6.5)}" fill="${C.ink}"/>`,
    `<rect x="${X(15)}" y="${Y(52)}" width="${S(7)}" height="${S(17)}" rx="${S(3.5)}" fill="${beer}"/>`,
    `<rect x="${X(15)}" y="${Y(48)}" width="${S(7)}" height="${S(3)}" rx="${S(1.5)}" fill="${C.cream}"/>`,
    // 計器
    `<circle cx="${X(48)}" cy="${Y(22)}" r="${S(4.5)}" fill="${C.cream}"/>`,
    `<rect x="${X(47.5)}" y="${Y(19)}" width="${S(1.2)}" height="${S(3.5)}" fill="${C.ink}"/>`,
  ].join('');
}

// ── ビールのジョッキ（泡つき）。幅40・高さ48
function mug(x, y, s = 1, beer = C.yel) {
  const S = v => +(v * s).toFixed(2), X = v => +(x + v * s).toFixed(2), Y = v => +(y + v * s).toFixed(2);
  return [
    // 取っ手
    `<path d="M${X(28)} ${Y(16)}h${S(6)}a${S(8)} ${S(8)} 0 0 1 0 ${S(22)}h${S(-6)}v${S(-6)}h${S(6)}a${S(2.5)} ${S(2.5)} 0 0 0 0 ${S(-10)}h${S(-6)}z" fill="${C.glassS}"/>`,
    // グラス
    `<rect x="${X(0)}" y="${Y(10)}" width="${S(30)}" height="${S(38)}" rx="${S(4)}" fill="${C.glass}"/>`,
    `<rect x="${X(3)}" y="${Y(14)}" width="${S(24)}" height="${S(31)}" rx="${S(2.5)}" fill="${beer}"/>`,
    `<rect x="${X(18)}" y="${Y(14)}" width="${S(9)}" height="${S(31)}" rx="${S(2.5)}" fill="${C.yelS}"/>`,
    `<rect x="${X(18)}" y="${Y(14)}" width="${S(3)}" height="${S(31)}" fill="${C.yelS}"/>`,
    // 泡
    `<circle cx="${X(6)}" cy="${Y(10)}" r="${S(7)}" fill="${C.cream}"/>`,
    `<circle cx="${X(16)}" cy="${Y(7)}" r="${S(8)}" fill="${C.cream}"/>`,
    `<circle cx="${X(25)}" cy="${Y(10)}" r="${S(6.5)}" fill="${C.cream}"/>`,
    `<rect x="${X(-1)}" y="${Y(10)}" width="${S(32)}" height="${S(6)}" rx="${S(3)}" fill="${C.cream}"/>`,
  ].join('');
}

// ── ホップ（葉っぱ＋毬花）幅24・高さ30
function hop(x, y, s = 1) {
  const S = v => +(v * s).toFixed(2), X = v => +(x + v * s).toFixed(2), Y = v => +(y + v * s).toFixed(2);
  return [
    `<path d="M${X(12)} ${Y(4)}C${X(22)} ${Y(8)} ${X(24)} ${Y(22)} ${X(12)} ${Y(30)}C${X(0)} ${Y(22)} ${X(2)} ${Y(8)} ${X(12)} ${Y(4)}Z" fill="${C.hop}"/>`,
    `<path d="M${X(12)} ${Y(4)}C${X(22)} ${Y(8)} ${X(24)} ${Y(22)} ${X(12)} ${Y(30)}Z" fill="${C.hopS}"/>`,
    `<path d="M${X(5)} ${Y(14)}Q${X(12)} ${Y(18)} ${X(19)} ${Y(14)}" stroke="${C.hopS}" stroke-width="${S(1.6)}" fill="none" stroke-linecap="round"/>`,
    `<path d="M${X(6)} ${Y(21)}Q${X(12)} ${Y(25)} ${X(18)} ${Y(21)}" stroke="${C.hopS}" stroke-width="${S(1.6)}" fill="none" stroke-linecap="round"/>`,
    `<rect x="${X(11)}" y="${Y(0)}" width="${S(2)}" height="${S(5)}" rx="${S(1)}" fill="${C.greenS}"/>`,
  ].join('');
}

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>\n`;

const files = {};

// ===== 案A「タンク」：タンク＋横組みの文字 =====
{
  const W = 680, H = 220;
  const t1 = text(lil, 'BREW', 80, 0.02), t2 = text(lil, 'WORKS', 80, 0.02);
  const jp = text(mpB, 'ブリューワークス', 26, 0.12);
  const tx = 140;
  const body = [
    `<ellipse cx="69" cy="196" rx="56" ry="8" fill="rgba(120,80,40,.16)"/>`,
    tank(30, 40, 1.3),
    shadowed(t1, tx, 108, C.yel, C.yelS, 3, 5),
    shadowed(t2, tx + t1.w + 22, 108, C.cream, C.steelS, 3, 5),
    P(jp.d(tx + 4, 160), C.cream),
    `<rect x="${tx + 4}" y="176" width="${t1.w + 22 + t2.w - 4}" height="5" rx="2.5" fill="${C.cop}"/>`,
  ].join('');
  files['logo-a-tank'] = { W, H, body };
}

// ===== 案B「ジョッキ」：WORKS の O がジョッキ =====
{
  const W = 640, H = 220, size = 96;
  const b = text(lil, 'BREW', size, 0.02), w = text(lil, 'W', size), rks = text(lil, 'RKS', size, 0.02);
  const mugW = 48, gap = 20;
  const total = b.w + gap + w.w + 6 + mugW + 8 + rks.w;
  const x0 = (W - total) / 2, base = 128;
  const xw = x0 + b.w + gap, xm = xw + w.w + 6, xr = xm + mugW + 8;
  const jp = text(mpB, 'ブリューワークス', 24, 0.14);
  const body = [
    shadowed(b, x0, base, C.yel, C.yelS, 3, 5),
    shadowed(w, xw, base, C.cream, C.steelS, 3, 5),
    mug(xm, base - 66, 1.3),
    shadowed(rks, xr, base, C.cream, C.steelS, 3, 5),
    hop(x0 - 14, 22, 1.6),
    P(jp.d((W - jp.w) / 2, 178), C.cream),
  ].join('');
  files['logo-b-mug'] = { W, H, body };
}

// ===== 案C「看板」：木の看板＋銅のケトル屋根 =====
{
  const W = 640, H = 260;
  const t = text(lil, 'BREW WORKS', 64, 0.03);
  const jp = text(mpB, 'ブリューワークス', 22, 0.14);
  const bx = 50, bw = 540, by = 92, bh = 140;
  const body = [
    // 吊り金具
    `<rect x="120" y="40" width="8" height="56" rx="4" fill="${C.steelD}"/>`,
    `<rect x="512" y="40" width="8" height="56" rx="4" fill="${C.steelD}"/>`,
    // 銅のドーム（ケトルの頭）
    `<path d="M220 96a100 72 0 0 1 200 0z" fill="${C.cop}"/>`,
    `<path d="M352 37a100 72 0 0 1 68 59h-68z" fill="${C.copS}"/>`,
    `<rect x="312" y="14" width="16" height="16" rx="3" fill="${C.cop}"/>`,
    `<rect x="322" y="14" width="6" height="16" fill="${C.copS}"/>`,
    `<circle cx="275" cy="62" r="7" fill="${C.copL}"/>`,
    // 看板
    `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="${C.wood}"/>`,
    `<rect x="${bx + bw * 0.68}" y="${by}" width="${bw * 0.32}" height="${bh}" rx="16" fill="${C.woodS}"/>`,
    `<rect x="${bx + bw * 0.68}" y="${by}" width="20" height="${bh}" fill="${C.woodS}"/>`,
    `<rect x="${bx + 10}" y="${by + 10}" width="${bw - 20}" height="${bh - 20}" rx="10" fill="${C.ink}"/>`,
    shadowed(t, (W - t.w) / 2, by + 78, C.yel, C.yelS, 0, 4),
    P(jp.d((W - jp.w) / 2, by + 112), C.cream),
    hop(bx - 14, by + 44, 1.4),
    hop(bx + bw - 20, by + 44, 1.4),
  ].join('');
  files['logo-c-sign'] = { W, H, body };
}

// ===== アプリアイコン（案Aのタンクを使う）=====
{
  const W = 512, H = 512;
  const body = [
    `<rect width="512" height="512" rx="112" fill="${C.wall}"/>`,
    `<rect y="360" width="512" height="152" fill="${C.floor2}"/>`,
    `<ellipse cx="200" cy="468" rx="120" ry="20" fill="rgba(120,80,40,.16)"/>`,
    tank(110, 60, 3.0),
    mug(300, 262, 3.4),
  ].join('');
  files['icon-a'] = { W, H, body: `<clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#r)">${body}</g>` };
}

fs.mkdirSync(out, { recursive: true });
for (const [k, v] of Object.entries(files)) {
  fs.writeFileSync(`${out}/${k}.svg`, svg(v.W, v.H, v.body));
}
// 確認用：暗い背景と明るい背景に並べたページ
const page = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#efe3cc;font-family:sans-serif}
.row{display:flex;gap:16px;padding:16px;align-items:center}.d{background:#3a2e27}.w{background:#a8553b}
img{display:block}</style>
${['logo-a-tank', 'logo-b-mug', 'logo-c-sign'].map(k => `<div class="row d"><img src="${k}.svg" width="480"></div>`).join('')}
<div class="row"><img src="icon-a.svg" width="160"><img src="icon-a.svg" width="64"><img src="icon-a.svg" width="32"></div>`;
fs.writeFileSync(`${out}/preview.html`, page);
