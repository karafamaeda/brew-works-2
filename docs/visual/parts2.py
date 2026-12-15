# Brew Works 2 部品 v2（描き直し）
# 形のルール
#  - 見え方は少し上から。円柱の上面・下面・帯はすべて同じつぶれ方の楕円（K=縦/横）。
#    → 円柱にまっすぐの横線は引かない。帯も底も必ず下向きのカーブ。
#  - 影は「右側1/3に同じ影色を1枚重ねる」だけ。影は形の中に切り抜く（はみ出さない）。
#  - 足や配管は必ず本体につなぐ（付け根の金具まで描く）。床には同じ薄い楕円の影。
#  - 人は帽子なし。髪型と服で描き分ける。
from parts_base import C

K = 0.30                    # 楕円のつぶれ方（全部品共通）
SH = 'rgba(70,40,25,.20)'   # 影（1段）
o = []
_id = [0]
def a(s): o.append(s)
def nid():
    _id[0] += 1; return f'k{_id[0]}'

LINE = {'on': True, 'w': 1.5, 'col': C['ink'], 'outer': 2.2}
def _st(f):
    if not LINE['on'] or f.startswith('rgba') or f == 'none': return ''
    return f' stroke="{LINE["col"]}" stroke-width="{LINE["w"]}" stroke-linejoin="round"'
def el(cx, cy, rx, ry, f, ln=True): a(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{f}"{_st(f) if ln else ""}/>')
def rect(x, y, w, h, f, r=0, ln=True): a(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}"{_st(f) if ln else ""}/>')
def path(d, f, ln=True): a(f'<path d="{d}" fill="{f}"{_st(f) if ln else ""}/>')
def floor_shadow(cx, y, rx): a(f'<ellipse data-s="1" cx="{cx:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{rx*K*.9:.1f}" fill="{C["shadow"]}"/>')

def outline_defs():
    r = LINE['outer']
    a(f'<defs><filter id="ol" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="{r}" result="d"/>'
      f'<feFlood flood-color="{LINE["col"]}"/><feComposite in2="d" operator="in" result="o"/>'
      f'<feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>')
def outlined(fn):
    """部品のまわりに太いふち。床の影はふちの外に出す"""
    if not LINE['on']: fn(); return
    i = len(o); fn(); body = o[i:]; del o[i:]
    sh = [x for x in body if 'data-s="1"' in x]; rest = [x for x in body if 'data-s="1"' not in x]
    o.extend(sh); o.append('<g filter="url(#ol)">'); o.extend(rest); o.append('</g>')

def shade(clip_d, x0, x1=9999, y0=-9999, y1=9999):
    """clip_d の形の中だけ、x0 より右に影を1枚重ねる"""
    i = nid()
    a(f'<clipPath id="{i}"><path d="{clip_d}"/></clipPath>')
    a(f'<rect x="{x0:.1f}" y="{y0}" width="{x1-x0:.1f}" height="{y1-y0}" fill="{SH}" clip-path="url(#{i})"/>')

# ---- 円柱の基本形 ----
def cyl_d(cx, top, rx, h):
    ry = rx*K
    return f'M{cx-rx:.1f},{top:.1f} V{top+h:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {cx+rx:.1f},{top+h:.1f} V{top:.1f} Z'
def band_d(cx, y, rx, t):
    """円柱の正面をぐるっと回る帯（上下とも下向きカーブ）"""
    ry = rx*K
    return (f'M{cx-rx:.1f},{y:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {cx+rx:.1f},{y:.1f} V{y+t:.1f} '
            f'A{rx:.1f},{ry:.1f} 0 0 1 {cx-rx:.1f},{y+t:.1f} Z')
def cylinder(cx, top, rx, h, body, lid, bands=(), shade_from=.33):
    """bands: [(y からの距離, 太さ, 色)]"""
    d = cyl_d(cx, top, rx, h); path(d, body)
    for dy, t, col in bands: path(band_d(cx, top+dy, rx, t), col)
    shade(d, cx+rx*shade_from)
    el(cx, top, rx, rx*K, lid)
    return d

def leg(x, y0, y1, w=5, col=None):
    col = col or C['steelD']
    rect(x-w/2, y0, w, y1-y0, col, 2); el(x, y1, w*.9, w*.35, col)

# ================= ケグ =================
def keg(cx, base, band, s=1.0):
    w = LINE['w']; LINE['w'] = w if s >= .8 else 1.1   # 小さいときは線を少し細く
    try: _keg(cx, base, band, s)
    finally: LINE['w'] = w
def _keg(cx, base, band, s):
    rx, h = 14*s, 34*s; top = base-h-rx*K
    floor_shadow(cx, base, rx+3*s)
    cylinder(cx, top, rx, h, C['steel'], C['steelL'],
             bands=[(4*s, 3*s, C['steelS']), (h*.42, 7*s, band), (h-6*s, 3*s, C['steelS'])])
    el(cx, top, rx*.72, rx*.72*K, C['steel'])          # 上のくぼみ
    el(cx, top+.5*s, 2.6*s, 2.6*s*K*1.6, C['steelD'])   # 口金
    path(f'M{cx-rx*.62:.1f},{top-.8*s:.1f} a{3*s:.1f},{2.2*s:.1f} 0 0 1 {6*s:.1f},0 z', C['steelS'])  # 取っ手穴
    path(f'M{cx+rx*.62-6*s:.1f},{top-.8*s:.1f} a{3*s:.1f},{2.2*s:.1f} 0 0 1 {6*s:.1f},0 z', C['steelS'])

# ================= マッシュタン =================
def mash_tun(cx, base):
    rx, h = 44, 52; top = base-26-h-rx*K
    floor_shadow(cx, base, rx+6)
    # 足（本体の底のカーブから床へ。付け根は本体の下に隠れる）
    by = lambda x: top+h+rx*K*(1-((x-cx)/rx)**2)**.5
    for lx in (cx-rx*.72, cx+rx*.72): leg(lx, by(lx)-6, base-3)
    leg(cx, by(cx)-4, base+2, 6)                        # 手前の足
    cylinder(cx, top, rx, h, C['steel'], C['steelL'], bands=[(h-10, 4, C['steelS'])])
    el(cx, top+1, rx-5, (rx-5)*K, C['steelD'])          # ふちの内側
    el(cx, top+3, rx-8, (rx-8)*K, C['yel'])             # もろみ
    el(cx-10, top+1.5, 12, 3, '#f7cf6e')
    # 撹拌機：ふちに渡した梁＋モーター＋軸
    rect(cx-rx+2, top-5, 2*rx-4, 6, C['steelD'], 3)
    rect(cx-3, top-2, 6, 10, C['steelD'], 2)
    rect(cx-12, top-24, 24, 20, C['green'], 5); rect(cx+4, top-24, 8, 20, C['greenS'], 4)
    # 出口バルブ（正面の下）
    rect(cx-4, by(cx)-2, 8, 8, C['steelD'], 2); rect(cx-9, by(cx)+3, 18, 4, C['red'], 2)
    # 温度計
    el(cx-rx*.45, top+h*.45, 7, 7, C['cream']); rect(cx-rx*.45-1, top+h*.45-5, 2, 6, C['ink'])
    for dx, dy, r in ((-26, -6, 6), (-32, -18, 8)): el(cx+dx, top+dy, r, r*.85, '#ffffff')

# ================= ケトル（ステンレス・今どき） =================
def kettle(cx, base):
    rx, h, legh = 44, 62, 22
    bot = base-legh; top = bot-h-rx*K
    floor_shadow(cx, base, rx+8)
    by = lambda x: top+h+rx*K*(1-((x-cx)/rx)**2)**.5
    for lx in (cx-rx+6, cx+rx-6): leg(lx, by(lx)-8, base-2, 6)
    leg(cx+rx*.3, by(cx+rx*.3)-4, base-7, 5, C['steelS'])
    body = cyl_d(cx, top, rx, h); path(body, C['steel'])
    path(band_d(cx, top+h-16, rx, 5), C['steelS'], False)
    # 正面のマンホール（丸い窓つきの扉）
    el(cx-6, top+28, 17, 15, C['steelL']); el(cx-6, top+28, 11, 9.5, C['ink']); el(cx-6, top+31, 9, 6, C['beer'], False)
    rect(cx+10, top+24, 7, 9, C['steelD'], 2)
    el(cx+rx*.62, top+18, 6, 6, C['cream']); rect(cx+rx*.62-1, top+13, 2, 5, C['ink'], 0, False)
    shade(body, cx+rx*.33)
    # 皿形のふた（浅いドーム）
    dh = 18; ry = rx*K
    dome = f'M{cx-rx},{top} A{rx},{ry:.1f} 0 0 0 {cx+rx},{top} A{rx},{dh} 0 0 0 {cx-rx},{top} Z'
    path(dome, C['steelL']); shade(dome, cx+rx*.33)
    # 排気筒（細いステンレス）
    ctop = top-dh-40
    cylinder(cx+8, ctop, 6, 36, C['steel'], C['steelL'])
    cylinder(cx+8, ctop-5, 8.5, 5, C['steelS'], C['steelL'])
    for dx, dy, r in ((8, -12, 7), (14, -24, 9), (6, -38, 11)): el(cx+dx, ctop+dy, r, r*.85, '#ffffff')

def panel(cx, base):
    """ブリューハウスの操作盤（タッチパネル）"""
    floor_shadow(cx, base, 16); leg(cx, base-34, base-2, 7)
    rect(cx-16, base-72, 32, 40, C['steelS'], 5); rect(cx-12, base-68, 24, 18, C['ink'], 3)
    rect(cx-9, base-65, 10, 4, C['hop'], 1, False); rect(cx-9, base-59, 16, 3, C['yel'], 1, False)
    el(cx-6, base-42, 3.5, 3.5, C['green']); el(cx+6, base-42, 3.5, 3.5, C['red'])

# ================= 発酵タンク =================
def fermenter(cx, base, beer, label, lvl=.7):
    rx, h, cone = 34, 96, 34; legh = 30
    joint = base-legh-cone            # 円柱と円すいのつなぎ目（正面の一番下）
    top = joint-h
    floor_shadow(cx, base, rx+10)
    ry = rx*K
    # 円すい（下の口は細い円）
    r2 = 7; cb = joint+cone
    cone_d = (f'M{cx-rx},{joint-ry:.1f} A{rx},{ry:.1f} 0 0 0 {cx+rx},{joint-ry:.1f} '
              f'L{cx+r2},{cb} A{r2},{r2*K:.1f} 0 0 1 {cx-r2},{cb} Z')
    # 足：つなぎ目のリングから床まで。リングの金具に溶接
    for lx in (cx-rx+3, cx+rx-3): leg(lx, joint-ry-2, base-2, 6)
    leg(cx+rx*.35, joint-ry+6, base-8, 5, C['steelS'])  # 奥の足（少し短く・薄く）
    path(cone_d, C['steel']); shade(cone_d, cx+rx*.33)
    # 出口バルブ
    rect(cx-3, cb-2, 6, 9, C['steelD'], 2); rect(cx-8, cb+5, 16, 4, C['red'], 2)
    # 本体
    d = cyl_d(cx, top, rx, h-ry); path(d, C['steel'])
    path(band_d(cx, top+14, rx, 4), C['steelS']); path(band_d(cx, top+h-ry-26, rx, 4), C['steelS'])
    # つなぎ目のリング（足の金具）
    path(band_d(cx, joint-ry-4, rx+1.5, 6), C['steelD'])
    for lx in (cx-rx+3, cx+rx-3): rect(lx-5, joint-ry-4+rx*K*(1-((lx-cx)/rx)**2)**.5, 10, 7, C['steelD'], 2)
    # 窓（液面＝進み具合）
    wx, wy, wh = cx-rx*.4, top+22, 44
    rect(wx-7, wy, 14, wh, C['ink'], 7); lh = (wh-6)*lvl
    rect(wx-4, wy+wh-3-lh, 8, lh, beer, 4); rect(wx-4, wy+wh-5-lh, 8, 3, C['cream'], 1.5)
    el(cx+rx*.45, top+20, 6, 6, C['cream']); rect(cx+rx*.45-1, top+15, 2, 5, C['ink'])
    shade(d, cx+rx*.33)
    # 上面：ふた＋マンホール＋圧力弁
    el(cx, top, rx, ry, C['steelL'])
    cylinder(cx-6, top-6, 11, 5, C['steel'], C['steelL'])
    rect(cx+15, top-12, 4, 10, C['steelD'], 2); el(cx+17, top-12, 4, 2, C['red'])
    # 名札
    a(f'<g transform="translate({cx},{top-30})"><rect x="-40" y="-11" width="80" height="22" rx="11" fill="{C["cream"]}"/>'
      f'<circle cx="-28" cy="0" r="5" fill="{beer}"/><text x="5" y="4" font-size="11" font-weight="800" text-anchor="middle" fill="{C["ink"]}">{label}</text></g>')

# ================= ミル =================
def mill(cx, base):
    floor_shadow(cx, base, 40)
    for lx in (cx-24, cx+20): leg(lx, base-26, base-2, 6)
    # 箱（正面＋上の細い面）
    bx, by, bw, bh = cx-30, base-82, 60, 58
    rect(bx, by, bw, bh, C['steel'], 6); rect(bx+3, by-6, bw-6, 8, C['steelL'], 3)
    el(cx-4, by+30, 14, 14, C['steelD']); el(cx-4, by+30, 8, 8, C['steelL'])
    box = f'M{bx},{by} h{bw} v{bh} h{-bw} z'; shade(box, bx+bw*.67)
    # モーター（横の小さな円柱を正面から＝丸い面だけ）
    rect(bx+bw, by+14, 14, 26, C['green'], 4); el(bx+bw+14, by+27, 5, 13, C['greenS'])
    # ホッパー（逆さの円すい：上は楕円、正面の線は下で細くなる）
    ht, hr, hb, r2 = by-58, 38, by-6, 12
    hop = f'M{cx-hr},{ht} A{hr},{hr*K:.1f} 0 0 0 {cx+hr},{ht} L{cx+r2},{hb} A{r2},{r2*K:.1f} 0 0 1 {cx-r2},{hb} Z'
    path(hop, C['steel']); shade(hop, cx+hr*.2)
    el(cx, ht, hr, hr*K, C['steelS']); el(cx, ht+2, hr-5, (hr-5)*K, C['yel'])
    path(f'M{cx-8},{base-24} l-12,22 h28 z', C['yel'])

# ================= 熱交換器 =================
def chiller(cx, base):
    floor_shadow(cx, base, 40)
    for lx in (cx-26, cx+26): leg(lx, base-22, base-2, 6)
    fx, fy, fw, fh = cx-32, base-118, 64, 98
    rect(fx, fy, fw, fh, C['steelD'], 6); rect(fx+3, fy-5, fw-6, 7, C['steelS'], 3)
    for i in range(9): rect(fx+8+i*5.6, fy+8, 3.6, fh-16, C['steelL'] if i % 2 == 0 else C['steel'], 1.5)
    shade(f'M{fx},{fy} h{fw} v{fh} h{-fw} z', fx+fw*.67)
    for (x, y) in ((fx, fy+24), (fx+fw, fy+fh-24)):
        rect(x-6, y-6, 12, 12, C['steelS'], 3)
    a(f'<path d="M{fx-6},{fy+24} q-28,0 -26,44" stroke="{C["red"]}" stroke-width="9" fill="none" stroke-linecap="round"/>')
    a(f'<path d="M{fx+fw+6},{fy+fh-24} q24,0 24,-48" stroke="{C["blue"]}" stroke-width="9" fill="none" stroke-linecap="round"/>')

# ================= グラス =================
def pint(cx, base, beer, s=1):
    rt, rb, h = 8*s, 6*s, 26*s; top = base-h
    d = f'M{cx-rt},{top} L{cx-rb},{base} A{rb},{rb*K:.1f} 0 0 0 {cx+rb},{base} L{cx+rt},{top} Z'
    path(d, beer); shade(d, cx+rt*.33)
    el(cx, top, rt, rt*K, C['cream']); path(f'M{cx-rt},{top} v{5*s} q{rt},{rt*K*1.6} {2*rt},0 v{-5*s} z', C['cream'])
    rect(cx-rt*.6, top+8*s, 2.5*s, h-12*s, 'rgba(255,255,255,.35)', 1.2*s)

# ================= 人（帽子なし） =================
def _clip_circle(cx, cy, r):
    i = nid(); a(f'<clipPath id="{i}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>'); return i
def fringe(cx, hy, r, col, d):
    """前髪：頭の円の中に切り抜くので、はみ出さない"""
    i = _clip_circle(cx, hy, r+.5); a(f'<path d="{d}" fill="{col}" clip-path="url(#{i})"/>')
def hair_back(kind, cx, hy, r, col):
    if kind == 'bob':  rect(cx-r-3, hy-r+2, 2*r+6, r+10, col, 9)
    if kind == 'long': rect(cx-r-3, hy-r+2, 2*r+6, r+22, col, 9)
    if kind == 'bun':  el(cx, hy-r-3, 7, 6.5, col)
    if kind == 'curly':
        for dx, dy in ((-12, -1), (-9, -9), (-1, -13), (8, -11), (13, -3), (14, 5), (-14, 6)): el(cx+dx, hy+dy, 6.5, 6.5, col)
    el(cx, hy-1, r+1.8, r+1.8, col)            # 頭のまわりの髪の厚み
def hair_front(kind, cx, hy, r, col):
    top = hy-r-3
    shapes = {
        'short': f'M{cx-r-2},{hy-1} Q{cx-6},{hy-9} {cx+2},{hy-5} Q{cx+8},{hy-10} {cx+r+2},{hy-2} V{top} H{cx-r-2} Z',
        'bob':   f'M{cx-r-2},{hy+2} Q{cx-r+4},{hy-5} {cx-2},{hy-5} H{cx+r-4} Q{cx+r},{hy-4} {cx+r+2},{hy+2} V{top} H{cx-r-2} Z',
        'long':  f'M{cx-r-2},{hy} Q{cx-4},{hy-10} {cx+r+2},{hy-6} V{top} H{cx-r-2} Z',
        'bun':   f'M{cx-r-2},{hy-1} Q{cx},{hy-11} {cx+r+2},{hy-1} V{top} H{cx-r-2} Z',
        'curly': f'M{cx-r-2},{hy-2} Q{cx-7},{hy-5} {cx-4},{hy-9} Q{cx+1},{hy-4} {cx+5},{hy-9} Q{cx+8},{hy-4} {cx+r+2},{hy-3} V{top} H{cx-r-2} Z',
    }
    fringe(cx, hy, r, col, shapes[kind])
HAIRCOL = {'short': C['hair'], 'bob': '#2f2420', 'long': '#c9773d', 'bun': C['stout'], 'curly': '#6b4a33'}

def person(cx, base, shirt, hair='short', apron=None, pants=None, s=1):
    on = LINE['on']; LINE['on'] = False   # 人は中の線なし（外のふちだけ）。小さいので顔がつぶれない
    try: _person(cx, base, shirt, hair, apron, pants, s)
    finally: LINE['on'] = on
def _person(cx, base, shirt, hair, apron, pants, s):
    a(f'<g transform="translate({cx},{base}) scale({s}) translate({-cx},{-base})">')
    floor_shadow(cx, base, 15)
    pants = pants or C['ink']
    hy, r = base-60, 13; hc = HAIRCOL[hair]; hair_back(hair, cx, hy, r, hc)
    rect(cx-9, base-22, 7, 22, pants, 3); rect(cx+2, base-22, 7, 22, pants, 3)
    el(cx-5.5, base-1, 5, 2.5, C['ink']); el(cx+5.5, base-1, 5, 2.5, C['ink'])
    tor = f'M{cx-13},{base-20} v-16 a11,11 0 0 1 11,-11 h4 a11,11 0 0 1 11,11 v16 z'
    rect(cx-19, base-44, 8, 22, shirt, 4); rect(cx+11, base-44, 8, 22, shirt, 4)   # 腕
    el(cx-15, base-21, 4.5, 4.5, C['skin']); el(cx+15, base-21, 4.5, 4.5, C['skin'])
    path(tor, shirt)
    if apron: rect(cx-9, base-40, 18, 26, apron, 4); rect(cx-1, base-46, 2, 7, apron)
    shade(tor, cx+5); rect(cx+11, base-44, 8, 22, SH, 4)
    el(cx, hy, r, r, C['skin']); hair_front(hair, cx, hy, r, hc)
    shade(f'M{cx-r-3},{hy} a{r+3},{r+3} 0 1 0 {2*r+6},0 a{r+3},{r+3} 0 1 0 {-2*r-6},0', cx+6)
    el(cx-4.5, hy+2, 1.7, 2.3, C['ink']); el(cx+4.5, hy+2, 1.7, 2.3, C['ink'])
    el(cx-8.5, hy+7, 2.6, 1.6, 'rgba(217,83,63,.35)'); el(cx+8.5, hy+7, 2.6, 1.6, 'rgba(217,83,63,.35)')
    a(f'<path d="M{cx-2.5},{hy+7} q2.5,2.4 5,0" stroke="{C["ink"]}" stroke-width="1.3" fill="none" stroke-linecap="round"/>')
    a('</g>')
