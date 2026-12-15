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
  sack: '#e2c48e', sackS: '#c9a66b', green: '#3e8e5e', greenS: '#2f7049', hop: '#8cc152', hopS: '#6fa33a',
  red: '#d9533f', glass: '#bfe0ee', glassS: '#9cc9dd', stout: '#3a2318', floor: '#efe3cc', floor2: '#e6d6b8', wall: '#a8553b', wall2: '#96492f',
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

// ── 自家醸造のバケツ（白いバケツ＋ふた＋エアロック）幅40・高さ52
function bucket(x, y, s = 1) {
  const S = v => +(v * s).toFixed(2), X = v => +(x + v * s).toFixed(2), Y = v => +(y + v * s).toFixed(2);
  return [
    // エアロック
    `<rect x="${X(17)}" y="${Y(0)}" width="${S(6)}" height="${S(12)}" rx="${S(2)}" fill="${C.glass}"/>`,
    `<rect x="${X(18.5)}" y="${Y(5)}" width="${S(3)}" height="${S(4)}" rx="${S(1)}" fill="${C.yel}"/>`,
    // 胴（上が広い）
    `<path d="M${X(0)} ${Y(14)}L${X(40)} ${Y(14)}L${X(36)} ${Y(52)}L${X(4)} ${Y(52)}Z" fill="${C.cream}"/>`,
    `<path d="M${X(27)} ${Y(14)}L${X(40)} ${Y(14)}L${X(36)} ${Y(52)}L${X(25)} ${Y(52)}Z" fill="${C.floor2}"/>`,
    // 目盛り
    `<rect x="${X(7)}" y="${Y(26)}" width="${S(6)}" height="${S(1.6)}" fill="${C.steelS}"/>`,
    `<rect x="${X(7)}" y="${Y(33)}" width="${S(6)}" height="${S(1.6)}" fill="${C.steelS}"/>`,
    `<rect x="${X(7)}" y="${Y(40)}" width="${S(6)}" height="${S(1.6)}" fill="${C.steelS}"/>`,
    // 取っ手の金具とふた
    `<rect x="${X(-2)}" y="${Y(10)}" width="${S(44)}" height="${S(6)}" rx="${S(2)}" fill="${C.steelL}"/>`,
    `<rect x="${X(28)}" y="${Y(10)}" width="${S(14)}" height="${S(6)}" rx="${S(2)}" fill="${C.steelS}"/>`,
    `<rect x="${X(12)}" y="${Y(44)}" width="${S(10)}" height="${S(5)}" rx="${S(1.5)}" fill="${C.red}"/>`,
  ].join('');
}

// ── 工場（のこぎり屋根＋煙突）幅90・高さ70
function factory(x, y, s = 1) {
  const S = v => +(v * s).toFixed(2), X = v => +(x + v * s).toFixed(2), Y = v => +(y + v * s).toFixed(2);
  return [
    `<rect x="${X(64)}" y="${Y(0)}" width="${S(12)}" height="${S(40)}" fill="${C.wall}"/>`,
    `<rect x="${X(72)}" y="${Y(0)}" width="${S(4)}" height="${S(40)}" fill="${C.wall2}"/>`,
    `<rect x="${X(62)}" y="${Y(0)}" width="${S(16)}" height="${S(5)}" rx="${S(1.5)}" fill="${C.steelD}"/>`,
    `<path d="M${X(0)} ${Y(30)}L${X(22)} ${Y(16)}L${X(22)} ${Y(30)}L${X(44)} ${Y(16)}L${X(44)} ${Y(30)}L${X(66)} ${Y(16)}L${X(66)} ${Y(30)}L${X(90)} ${Y(30)}L${X(90)} ${Y(70)}L${X(0)} ${Y(70)}Z" fill="${C.wall}"/>`,
    `<rect x="${X(62)}" y="${Y(30)}" width="${S(28)}" height="${S(40)}" fill="${C.wall2}"/>`,
    `<rect x="${X(8)}" y="${Y(40)}" width="${S(14)}" height="${S(12)}" rx="${S(2)}" fill="${C.yel}"/>`,
    `<rect x="${X(30)}" y="${Y(40)}" width="${S(14)}" height="${S(12)}" rx="${S(2)}" fill="${C.yel}"/>`,
    `<rect x="${X(66)}" y="${Y(40)}" width="${S(14)}" height="${S(12)}" rx="${S(2)}" fill="${C.yelS}"/>`,
    `<rect x="${X(34)}" y="${Y(56)}" width="${S(20)}" height="${S(14)}" fill="${C.ink}"/>`,
  ].join('');
}


// ── リアル寄りのホップの毬花（苞が重なる松ぼっくり形）。原点＝茎の上、下向きに約64
function hopCone() {
  const rows = [[16, 2], [26, 3], [32, 3], [34, 3], [31, 3], [25, 2], [15, 1]];
  const h = 15, out = [];
  // 下の段から描いて、上の段の苞が下の段の根元にかぶるようにする
  for (let i = rows.length - 1; i >= 0; i--) {
    const [rw, n] = rows[i], y = 6 + i * 7.6;
    const w = rw / n + 5;
    for (let j = 0; j < n; j++) {
      const cx = -rw / 2 + (rw / n) * (j + 0.5) + (i % 2 ? 1.5 : -1.5);
      const d = (ox, oy) => `M${(cx - w / 2 + ox).toFixed(1)} ${(y + oy).toFixed(1)}L${(cx + w / 2 + ox).toFixed(1)} ${(y + oy).toFixed(1)}Q${(cx + w / 2 + ox).toFixed(1)} ${(y + h * 0.75 + oy).toFixed(1)} ${(cx + ox).toFixed(1)} ${(y + h + oy).toFixed(1)}Q${(cx - w / 2 + ox).toFixed(1)} ${(y + h * 0.75 + oy).toFixed(1)} ${(cx - w / 2 + ox).toFixed(1)} ${(y + oy).toFixed(1)}Z`;
      const shade = cx > rw * 0.12;
      out.push(`<path d="${d(0.8, 2.2)}" fill="${C.greenS}"/>`);
      out.push(`<path d="${d(0, 0)}" fill="${shade ? C.hopS : C.hop}"/>`);
    }
  }
  out.push(`<rect x="-1.6" y="-8" width="3.2" height="15" rx="1.6" fill="${C.greenS}"/>`);
  return out.join('');
}

// ── ホップの葉（3つに分かれ、ふちがギザギザ）。原点＝つけ根、上向きに約56
function hopLeaf() {
  // 片側の輪郭（ギザギザ）を作って左右に使う
  const pts = [[0, 0], [-8, -6], [-14, -4], [-20, -10], [-26, -9], [-30, -16], [-36, -18], [-33, -24], [-28, -24], [-24, -30],
    [-18, -30], [-14, -38], [-10, -38], [-8, -46], [-4, -48], [0, -58]];
  const L = pts.map(([x, y]) => `${x} ${y}`).join('L');
  const R = pts.slice().reverse().map(([x, y]) => `${-x} ${y}`).join('L');
  return [
    `<path d="M${L}L${R}Z" fill="${C.green}"/>`,
    `<path d="M0 0L${R}Z" fill="${C.greenS}"/>`,
    `<path d="M0 -2L0 -52M0 -8L-24 -24M0 -8L24 -24" stroke="${C.greenS}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  ].join('');
}

// ── 麦の穂（大麦：粒が2列＋長いのぎ）。原点＝茎の下、上向き
function barley() {
  const out = [];
  out.push(`<rect x="-1.5" y="-70" width="3" height="70" rx="1.5" fill="${C.sackS}"/>`);
  const n = 7;
  // のぎ（先に描いて粒の下に）
  for (let i = 0; i < n; i++) {
    const y = -70 - i * 9;
    out.push(`<path d="M-5 ${y - 6}L-16 ${y - 46}M5 ${y - 10}L16 ${y - 50}" stroke="${C.sackS}" stroke-width="1.4" stroke-linecap="round"/>`);
  }
  for (let i = 0; i < n; i++) {
    const y = -70 - i * 9;
    const g = (x, rot, fill) => `<ellipse cx="${x}" cy="${y - 6}" rx="5" ry="9" transform="rotate(${rot} ${x} ${y - 6})" fill="${fill}"/>`;
    out.push(g(-5, -18, C.sack));
    out.push(g(5, 18, C.sackS));
    out.push(`<ellipse cx="-6.5" cy="${y - 8}" rx="1.6" ry="4" transform="rotate(-18 -6.5 ${y - 8})" fill="${C.cream}"/>`);
  }
  out.push(`<ellipse cx="0" cy="${-70 - n * 9 - 4}" rx="4" ry="7" fill="${C.sack}"/>`);
  return out.join('');
}

const at = (x, y, rot, s, body) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`;
// 看板の横に付ける飾り：麦の穂2本＋ホップの葉＋毬花2つ
function sprig(x, y, k) {
  // k: -1=左, 1=右。看板のふちから外側へ広がる
  return [
    at(x + k * 4, y + 56, k * 30, 1.0, barley()),
    at(x + k * 14, y + 64, k * 58, 0.92, barley()),
    at(x + k * 30, y + 70, k * 122, 1.2, hopLeaf()),
    at(x + k * 34, y - 34, k * 18, 1.15, hopCone()),
    at(x + k * 66, y + 2, k * 8, 1.0, hopCone()),
  ].join('');
}

const SUB_JP = '自家醸造から、工場まで。';

// ===== 案A「だんだん大きく」：バケツ→タンク→工場、文字も小→大 =====
{
  const W = 780, H = 260;
  const t1 = text(lil, 'HOMEBREW', 54, 0.03), t2 = text(lil, 'to', 40), t3 = text(lil, 'FACTORY', 96, 0.02);
  const jp = text(mpB, SUB_JP, 24, 0.1);
  const tx = 300;
  const body = [
    `<ellipse cx="140" cy="232" rx="132" ry="10" fill="rgba(120,80,40,.16)"/>`,
    bucket(14, 176, 1.05),
    tank(70, 118, 0.95),
    factory(150, 148, 1.15),
    shadowed(t1, tx, 76, C.yel, C.yelS, 2, 4),
    shadowed(t2, tx + t1.w + 14, 76, C.cop, C.copS, 2, 4),
    shadowed(t3, tx - 4, 172, C.cream, C.steelS, 3, 6),
    P(jp.d(tx, 222), C.cream),
  ].join('');
  files['logo-a-grow'] = { W, H, body };
}

// ===== 案B「ジョッキ」：FACTORY の O がジョッキ =====
{
  const W = 720, H = 260;
  const t1 = text(lil, 'HOMEBREW', 64, 0.03), t2 = text(lil, 'to', 44);
  const fact = text(lil, 'FACT', 100, 0.02), ry = text(lil, 'RY', 100, 0.02);
  const mugW = 52;
  const total2 = fact.w + 8 + mugW + 10 + ry.w;
  const x2 = (W - total2) / 2;
  const total1 = t1.w + 14 + t2.w, x1 = (W - total1) / 2;
  const jp = text(mpB, SUB_JP, 24, 0.12);
  const body = [
    shadowed(t1, x1, 74, C.yel, C.yelS, 2, 4),
    shadowed(t2, x1 + t1.w + 14, 74, C.cop, C.copS, 2, 4),
    shadowed(fact, x2, 180, C.cream, C.steelS, 3, 6),
    mug(x2 + fact.w + 8, 180 - 70, 1.4),
    shadowed(ry, x2 + fact.w + 8 + mugW + 10, 180, C.cream, C.steelS, 3, 6),
    hop(x1 - 40, 26, 1.5),
    P(jp.d((W - jp.w) / 2, 230), C.cream),
  ].join('');
  files['logo-b-mug'] = { W, H, body };
}

// ===== 案C「看板」：木の看板＋ホップと麦の穂 =====
{
  const W = 840, H = 300;
  const t1 = text(lil, 'HOMEBREW to', 46, 0.03), t2 = text(lil, 'FACTORY', 76, 0.04);
  const jp = text(mpB, SUB_JP, 20, 0.12);
  const bw = 520, bx = (W - bw) / 2, by = 60, bh = 196;
  const body = [
    `<rect x="${bx + 60}" y="0" width="8" height="${by + 4}" rx="4" fill="${C.steelD}"/>`,
    `<rect x="${bx + bw - 68}" y="0" width="8" height="${by + 4}" rx="4" fill="${C.steelD}"/>`,
    sprig(bx + 6, by + 90, -1),
    sprig(bx + bw - 6, by + 90, 1),
    `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="${C.wood}"/>`,
    `<rect x="${bx + bw * 0.68}" y="${by}" width="${bw * 0.32}" height="${bh}" rx="16" fill="${C.woodS}"/>`,
    `<rect x="${bx + bw * 0.68}" y="${by}" width="20" height="${bh}" fill="${C.woodS}"/>`,
    `<rect x="${bx + 10}" y="${by + 10}" width="${bw - 20}" height="${bh - 20}" rx="10" fill="${C.ink}"/>`,
    shadowed(t1, (W - t1.w) / 2, by + 66, C.yel, C.yelS, 0, 3),
    shadowed(t2, (W - t2.w) / 2, by + 136, C.cream, C.steelS, 0, 4),
    P(jp.d((W - jp.w) / 2, by + 174), C.cop),
  ].join('');
  files['logo-c-sign'] = { W, H, body };
}

// ===== アプリアイコン：バケツ→タンク（育つ）=====
{
  const W = 512, H = 512;
  const body = [
    `<rect width="512" height="512" fill="${C.wall}"/>`,
    `<rect y="370" width="512" height="142" fill="${C.floor2}"/>`,
    `<ellipse cx="270" cy="470" rx="200" ry="20" fill="rgba(120,80,40,.16)"/>`,
    bucket(52, 300, 2.6),
    tank(206, 60, 3.4),
  ].join('');
  files['icon'] = { W, H, body: `<clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#r)">${body}</g>` };
}

fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (f.endsWith('.svg')) fs.unlinkSync(`${out}/${f}`);
for (const [k, v] of Object.entries(files)) {
  fs.writeFileSync(`${out}/${k}.svg`, svg(v.W, v.H, v.body));
}
// 確認用ページ
const page = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#efe3cc;font-family:sans-serif}
.row{display:flex;gap:16px;padding:16px;align-items:center}.d{background:#3a2e27}
img{display:block}</style>
${['logo-c-sign', 'logo-a-grow', 'logo-b-mug'].map(k => `<div class="row d"><img src="${k}.svg" width="500"></div>`).join('')}
<div class="row"><img src="icon.svg" width="160"><img src="icon.svg" width="64"><img src="icon.svg" width="32"></div>`;
fs.writeFileSync(`${out}/preview.html`, page);
