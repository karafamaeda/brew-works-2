# 部品 v3 の追加分：左右の列と特注納品で使うもの
# 形のルールは parts2.py と同じ（円柱の帯・底は楕円カーブ、影は右1/3、足は本体につなぐ）
import parts2 as Q
from parts2 import C, K, a, el, rect, path, floor_shadow, shade, cyl_d, band_d, cylinder, leg, nid

INK = C['ink']

def dirty_keg(cx, base, s=1.0):
    """汚れたケグ：ケグの胴の中にだけ茶色のしみ"""
    Q.keg(cx, base, C['steelD'], s)
    rx, h = 14*s, 34*s; top = base-h-rx*K
    i = nid(); a(f'<clipPath id="{i}"><path d="{cyl_d(cx, top, rx, h)}"/></clipPath>')
    for dx, dy, r in ((-6, .35, 5), (5, .6, 6), (-2, .85, 4)):
        a(f'<ellipse cx="{cx+dx*s:.1f}" cy="{top+h*dy:.1f}" rx="{r*s:.1f}" ry="{r*.7*s:.1f}" fill="#8a6a3e" clip-path="url(#{i})"/>')

def can(cx, base, col, s=1.0):
    rx, h = 7*s, 22*s; top = base-h-rx*K
    cylinder(cx, top, rx, h, C['steel'], C['steelL'], bands=[(4*s, h-8*s, col)])
    el(cx, top, rx*.6, rx*.6*K, C['steel'])

def wash_tub(cx, base):
    """ケグ洗浄の流し：正面の箱＋上から見える水面＋あわ"""
    floor_shadow(cx, base, 60)
    for lx in (cx-46, cx+46): leg(lx, base-30, base-2, 6)
    rect(cx-56, base-66, 112, 40, C['steel'], 6)
    shade(f'M{cx-56},{base-66} h112 v40 h-112 z', cx+18)
    rect(cx-58, base-76, 116, 14, C['steelL'], 6)          # ふち（上の面）
    rect(cx-50, base-74, 100, 9, C['blue'], 4)               # 水
    for bx, by, r in ((-34, -80, 6), (-22, -86, 8), (-8, -80, 5), (10, -84, 7), (26, -79, 5), (38, -86, 6)):
        el(cx+bx, base+by, r, r, '#ffffff')
    # 蛇口
    rect(cx+40, base-104, 6, 28, C['steelS'], 3); rect(cx+24, base-106, 22, 6, C['steelS'], 3)
    rect(cx+40, base-112, 10, 5, C['red'], 2)

def canner(cx, base):
    """缶詰め機：上に注ぎ口、下にベルトコンベア、缶が流れる"""
    floor_shadow(cx, base, 110)
    for lx in (cx-96, cx-30, cx+30, cx+96): leg(lx, base-22, base-2, 6)
    # ベルト
    rect(cx-110, base-34, 220, 14, C['steelD'], 7)
    for k in range(9): el(cx-96+k*24, base-27, 4, 4, C['steelS'])
    # 本体（注ぐ所）
    rect(cx-46, base-116, 92, 60, C['steel'], 8)
    shade(f'M{cx-46},{base-116} h92 v60 h-92 z', cx+16)
    rect(cx-46, base-124, 92, 10, C['steelL'], 5)
    rect(cx-34, base-108, 30, 18, C['ink'], 4); rect(cx-30, base-104, 14, 4, C['hop'], 1, False); rect(cx-30, base-98, 20, 3, C['yel'], 1, False)
    for k in range(3): rect(cx+8+k*12, base-58, 6, 14, C['steelS'], 2)
    el(cx+30, base-100, 6, 6, C['green'])
    # 流れる缶
    for k, col in enumerate((C['yel'], C['yel'], C['red'], C['red'], C['stout'])):
        can(cx-88+k*16 if k < 2 else cx+44+(k-2)*20, base-34, col, .9)

def truck(x, base, s=1.0, logo='BREW'):
    """出荷のトラック（横から）。右が前"""
    def body():
        rect(x, base-70*s, 120*s, 58*s, C['cream'], 6*s)          # 荷台
        rect(x+6*s, base-62*s, 50*s, 18*s, C['yel'], 4*s)
        a(f'<text x="{x+31*s}" y="{base-48*s}" font-size="{11*s}" font-weight="900" text-anchor="middle" fill="{INK}">{logo}</text>')
        rect(x+122*s, base-56*s, 40*s, 44*s, C['red'], 8*s)        # 運転席
        rect(x+138*s, base-50*s, 20*s, 16*s, C['glass'], 4*s)
        rect(x-2*s, base-16*s, 168*s, 8*s, C['steelD'], 3*s)
        for wx in (x+26*s, x+136*s):
            el(wx, base-8*s, 12*s, 12*s, INK); el(wx, base-8*s, 5*s, 5*s, C['steelL'])
    floor_shadow(x+84*s, base+2, 84*s)
    Q.outlined(body)

def bright_tank(cx, base, lvl=.6):
    """ブライトタンク：皿形の上下、のぞき窓に澄んだビールと泡"""
    rx, h, legh = 30, 84, 24
    floor_shadow(cx, base, rx+8)
    bot = base-legh; top = bot-h
    by = lambda x: bot+rx*K*(1-((x-cx)/rx)**2)**.5
    for lx in (cx-rx+5, cx+rx-5): leg(lx, by(lx)-8, base-2, 6)
    d = cyl_d(cx, top, rx, h); path(d, C['steel'])
    path(band_d(cx, top+12, rx, 4), C['steelS'])
    wx, wy, wh = cx-10, top+22, 46
    rect(wx-7, wy, 14, wh, C['ink'], 7); lh = (wh-6)*lvl
    rect(wx-4, wy+wh-3-lh, 8, lh, '#f6c548', 4)
    for k in range(3): el(wx-1+(k % 2)*2, wy+wh-8-k*7, 1.4, 1.4, '#fff', False)
    el(cx+16, top+24, 6, 6, C['cream']); rect(cx+15, top+19, 2, 5, C['ink'], 0, False)
    a(f'<g transform="translate({cx+16},{top+46})"><rect x="-9" y="-6" width="18" height="12" rx="6" fill="{C["blue"]}"/><text y="3.5" font-size="7" font-weight="900" text-anchor="middle" fill="#fff">CO2</text></g>')
    shade(d, cx+rx*.33)
    dome = f'M{cx-rx},{top} A{rx},{rx*K:.1f} 0 0 0 {cx+rx},{top} A{rx},14 0 0 0 {cx-rx},{top} Z'
    path(dome, C['steelL']); shade(dome, cx+rx*.33)

def barrel_end(cx, cy, r=22):
    """寝かせた木樽を正面から（丸い底板が見える）"""
    el(cx, cy, r, r, C['wood'])
    i = nid(); a(f'<clipPath id="{i}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>')
    for k in range(-3, 4): a(f'<rect x="{cx+k*r*.3-0.6:.1f}" y="{cy-r}" width="1.2" height="{2*r}" fill="{C["woodS"]}" clip-path="url(#{i})"/>')
    a(f'<circle cx="{cx}" cy="{cy}" r="{r-3}" fill="none" stroke="{C["steelD"]}" stroke-width="3"/>')
    el(cx, cy+r*.45, 3, 3, C['woodS'])
    shade(f'M{cx-r},{cy} a{r},{r} 0 1 0 {2*r},0 a{r},{r} 0 1 0 {-2*r},0', cx+r*.35)

def barrel_rack(cx, base):
    floor_shadow(cx, base, 70)
    rect(cx-66, base-12, 132, 10, C['woodS'], 3)
    for k in range(3): barrel_end(cx-44+k*44, base-34)
    for k in range(2): barrel_end(cx-22+k*44, base-72)

def pilot_bench(cx, base):
    """試験醸造ラボ：作業台に小さな釜3つ、フラスコ、レシピカード"""
    floor_shadow(cx, base, 90)
    for lx in (cx-80, cx+80): leg(lx, base-40, base-2, 6, C['woodS'])
    rect(cx-90, base-48, 180, 12, C['woodL'], 4)
    for k, col in enumerate((C['yel'], '#c9773d', C['stout'])):
        kx = cx-60+k*42
        cylinder(kx, base-48-24-14*K, 14, 24, C['steel'], C['steelL'])
        el(kx, base-48-24-14*K+1, 10, 10*K, col, False)
        el(kx-4, base-48-24-14*K-8, 4, 3.5, '#fff')
    # フラスコ
    fx = cx+70
    path(f'M{fx-4},{base-80} v12 l-11,18 h30 l-11,-18 v-12 z', C['glass'])
    path(f'M{fx-11},{base-56} l-4,6 h30 l-4,-6 z', C['hop'], False)
    # レシピカード
    a(f'<g transform="translate({cx+50},{base-112}) rotate(-6)"><rect x="-26" y="-16" width="52" height="32" rx="4" fill="#fff" stroke="{INK}" stroke-width="2"/>'
      f'<text y="-3" font-size="8" font-weight="900" text-anchor="middle" fill="{INK}">？＋？＋？</text><text y="10" font-size="7" font-weight="800" text-anchor="middle" fill="{C["red"]}">新しい組み合わせ</text></g>')

def water_station(cx, base):
    """仕入れ・水処理：水のタンク＋塩の袋＋つまみ（まろやか⇔キリッと）"""
    floor_shadow(cx, base, 80)
    for lx in (cx-60, cx-20): leg(lx, base-24, base-2, 6)
    cylinder(cx-40, base-24-70-26*K, 26, 70, C['blue'], '#7fb0e0', bands=[(16, 4, C['blueS']), (50, 4, C['blueS'])])
    el(cx-48, base-70, 5, 8, '#cfe3f6', False)
    for k, (lab, col) in enumerate((('石膏', '#f3f0e8'), ('塩カル', '#e8eef3'))):
        sx = cx+20+k*36
        path(f'M{sx-14},{base} q-4,-26 4,-32 h20 q8,6 4,32 z', col)
        a(f'<text x="{sx}" y="{base-12}" font-size="8" font-weight="900" text-anchor="middle" fill="{INK}">{lab}</text>')
