# 左右の列の画面と、特注納品の4コマ
import make as M
import parts2 as Q
import parts3 as R
from parts2 import C
from parts_base import sack
a, rect, path = M.a, M.rect, M.path
el = lambda cx, cy, rx, ry, f, ln=False: Q.el(cx, cy, rx, ry, f, ln)
W, H, INK = M.W, M.H, C['ink']

def wall(y0, y1, base, line, step=26, vertical=True):
    rect(0, y0, W, y1-y0, base)
    if vertical:
        for xx in range(0, W, step): rect(xx, y0, 1.5, y1-y0, line)
    else:
        for yy in range(y0+step, y1, step): rect(0, yy, W, 1.5, line)

def locked_room(x0, y0, x1, y1, name, cond, sil=None):
    """まだ開いていない部屋：暗い壁、物の影（シルエット）、準備中の看板"""
    a(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#3b302a"/>')
    for xx in range(int(x0), int(x1), 22): rect(xx, y0, 1.5, y1-y0, '#342a25')
    if sil: sil()
    cx = (x0+x1)/2; cy = (y0+y1)/2
    M.box(cx-58, cy-26, 116, 50, C['cream'], 10, 2.5)
    a(f'<g transform="translate({cx-38},{cy-2})"><rect x="-8" y="-5" width="16" height="13" rx="3" fill="{C["yel"]}" stroke="{INK}" stroke-width="2"/><path d="M-5,-5 v-4 a5,5 0 0 1 10,0 v4" fill="none" stroke="{INK}" stroke-width="2.4"/></g>')
    a(f'<text x="{cx+8}" y="{cy-6}" font-size="12" font-weight="900" text-anchor="middle" fill="{INK}">{name}</text>')
    a(f'<text x="{cx+8}" y="{cy+12}" font-size="9" font-weight="800" text-anchor="middle" fill="{C["redS"]}">{cond}</text>')

def sil_rect(x, y, w, h, r=6): a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="#2c231f"/>')
def sil_circle(cx, cy, r): a(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#2c231f"/>')

def lock_icon(x, y, col=None):
    a(f'<g transform="translate({x},{y})"><rect x="-6" y="-3" width="12" height="10" rx="2.5" fill="{col or C["yel"]}" stroke="{INK}" stroke-width="1.8"/><path d="M-3.5,-3 v-3 a3.5,3.5 0 0 1 7,0 v3" fill="none" stroke="{INK}" stroke-width="2"/></g>')
def crown(x, y, s=1):
    a(f'<path transform="translate({x},{y}) scale({s})" d="M-12,6 L-14,-8 L-6,-1 L0,-11 L6,-1 L14,-8 L12,6 Z" fill="{C["yel"]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>')
def flame(x, y, s=1):
    a(f'<path transform="translate({x},{y}) scale({s})" d="M0,9 C-8,9 -9,1 -5,-4 C-4,0 -2,1 -1,-1 C-2,-6 1,-10 3,-12 C3,-6 9,-3 8,3 C7,7 4,9 0,9 Z" fill="{C["yel"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')

def divider(x, y0, y1): rect(x-4, y0, 8, y1-y0, C['hair']); rect(x-4, y0, 3, y1-y0, '#7a5236')

def frame_common(arrow_side):
    M.hud(); M.bottom_bar()
    # 真ん中の列へ戻るつまみ
    M.side_tab('R' if arrow_side == 'R' else 'L', 400, '醸造所')

R_ = dict(shop=(56, 216), ship=(216, 366), wash=(366, 516), low=(516, 664), mat=(664, 776))

# ================= 左の列 =================
def left():
    M.begin()
    y0, y1 = R_['shop']
    locked_room(0, y0, W, y1, '2号店', '規模6で開店', lambda: (sil_rect(40, y1-60, 310, 40), [sil_circle(80+k*80, y1-80, 14) for k in range(4)]))
    # 出荷：レンガの搬出口、トラック、行き先の札
    y0, y1 = R_['ship']; M.slab(y0)
    rect(0, y0, W, y1-y0, C['wall'])
    for r_, yy in enumerate(range(y0+8, y1, 12)):
        rect(0, yy, W, 2, C['wall2'])
        for xx in range((r_ % 2)*14, W, 28): rect(xx, yy-10, 2, 10, C['wall2'])
    rect(0, y1-40, W, 40, '#9a9088')                     # 搬出口の床
    for xx in range(0, W, 40): a(f'<path d="M{xx},{y1-40} l10,0 l-8,8 h-10 z" fill="{C["yel"]}"/>')
    R.truck(150, y1-6, .9, '外販')
    for k in range(3): Q.outlined(lambda k=k: Q.keg(70+k*22, y1-10, [C['yel'], C['red'], C['stout']][k], .8))
    # 行き先の札（外販だけ開いている）
    for k, (nm, open_) in enumerate((('外販', True), ('自社EC', False), ('OEM', False), ('海外', False))):
        bx = 18+k*92
        M.box(bx, y0+12, 82, 30, C['hop'] if open_ else '#8c8076', 10, 2)
        a(f'<text x="{bx+41-(0 if open_ else 8)}" y="{y0+32}" font-size="12" font-weight="900" text-anchor="middle" fill="{INK if open_ else "#e7ded2"}">{nm}</text>')
        if not open_: lock_icon(bx+66, y0+26)
    M.plate(0, y0+50, '出荷', left=True)
    # ケグ洗浄：タイルの洗い場、汚れたケグの山 → 流し → きれいなケグ
    y0, y1 = R_['wash']; M.slab(y0)
    wall(y0, y1, '#e6f0ee', '#d3e2df', 20); wall(y0, y0+0, '#fff', '#fff')
    for yy in range(y0, y1, 20): rect(0, yy, W, 1.5, '#d3e2df')
    rect(0, y1-26, W, 26, '#cfdcd9')
    for xx in range(30, W, 60): el(xx, y1-12, 10, 3, '#b8c9c5', False)
    for (dx, dy) in ((50, 0), (74, -4), (40, -30), (64, -32), (52, -60)):
        Q.outlined(lambda dx=dx, dy=dy: R.dirty_keg(dx, y1-14+dy, .9))
    M.S(215, y1-12, .85, lambda: R.wash_tub(215, y1-12))
    M.S(138, y1-12, .8, lambda: Q.person(138, y1-12, C['green'], 'short', apron=C['blue']))
    for k in range(3): Q.outlined(lambda k=k: Q.keg(300+k*26, y1-14, C['steelD'], .9))
    for k in range(3): M.sparkle(300+k*26, y1-70, 5)
    M.badge(80, y0+12, 'よごれ 5')
    M.plate(0, y0+10, 'ケグ洗浄')
    # 仕入れ・水処理
    y0, y1 = R_['low']; M.slab(y0)
    wall(y0, y1, C['floor'], C['floor2'], 22)
    for yy in range(y0, y1, 22): rect(0, yy, W, 1.5, C['floor2'])
    M.S(120, y1-10, .9, lambda: R.water_station(120, y1-10))
    # 水の味つまみ
    M.box(214, y0+40, 160, 54, C['cream'], 12, 2.5, lip=False)
    a(f'<text x="294" y="{y0+58}" font-size="10" font-weight="900" text-anchor="middle" fill="{INK}">水の味</text>')
    a(f'<rect x="230" y="{y0+68}" width="128" height="8" rx="4" fill="{C["glass"]}" stroke="{INK}" stroke-width="2"/>')
    a(f'<circle cx="318" cy="{y0+72}" r="9" fill="{C["yel"]}" stroke="{INK}" stroke-width="2.5"/>')
    a(f'<text x="232" y="{y0+90}" font-size="8" font-weight="800" fill="{INK}">まろやか</text><text x="356" y="{y0+90}" font-size="8" font-weight="800" text-anchor="end" fill="{INK}">キリッと</text>')
    M.plate(0, y0+10, '仕入れ・水処理')
    # 仕入れの窓口（材料の箱のとなり）
    y0, y1 = R_['mat']; M.slab(y0)
    rect(0, y0, W, y1-y0, '#d9b98d')
    for xx in range(0, W, 24): rect(xx, y0, 2, y1-y0, '#c9a676')
    M.box(40, y0+14, 300, 52, C['cream'], 12, 2.5)
    Q.outlined(lambda: sack(76, y0+56, '#6b4a33')); a(f'<text x="100" y="{y0+36}" font-size="11" font-weight="900" fill="{INK}">新しい麦芽：チョコレート</text>')
    a(f'<text x="100" y="{y0+54}" font-size="9" font-weight="800" fill="#8a6a4a">黒ビールの香ばしさ</text>')
    M.box(262, y0+28, 68, 28, C['green'], 14, 2); M.coin(280, y0+42, 7); a(f'<text x="310" y="{y0+47}" font-size="11" font-weight="900" text-anchor="middle" fill="#fff">800</text>')
    frame_common('R'); M.end('side-left.svg')

# ================= 右の列 =================
def right():
    M.begin()
    y0, y1 = R_['shop']
    locked_room(0, y0, W, y1, '3号店', '規模7で開店', lambda: (sil_rect(40, y1-60, 310, 40), [sil_circle(80+k*80, y1-80, 14) for k in range(4)]))
    # 缶詰め機
    y0, y1 = R_['ship']; M.slab(y0)
    wall(y0, y1, '#e9eef0', '#d8e0e3', 30)
    rect(0, y1-28, W, 28, '#d6dde0')
    M.S(195, y1-10, .95, lambda: R.canner(195, y1-10))
    for k, col in enumerate((C['yel'], C['yel'], C['red'], C['red'], C['stout'], C['stout'])):
        Q.outlined(lambda k=k, col=col: R.can(330+(k % 3)*14, y1-60+(k//3)*22, col, .9))
    M.badge(337, y0+18, '缶 6')
    M.plate(0, y0+10, '缶詰め機', left=True)
    # 試験醸造ラボ
    y0, y1 = R_['wash']; M.slab(y0)
    wall(y0, y1, '#eef1e6', '#dde3cf', 24)
    a(f'<rect x="250" y="{y0+16}" width="110" height="60" rx="6" fill="#2f3a33" stroke="{INK}" stroke-width="2.5"/>')
    for k, t in enumerate(('ペール＋？', 'ロースト＋？', '小麦＋バナナ酵母')):
        a(f'<text x="262" y="{y0+34+k*16}" font-size="9" font-weight="800" fill="#e9efe6">{t}</text>')
    M.S(150, y1-10, .95, lambda: R.pilot_bench(150, y1-10))
    M.plate(0, y0+10, '試験醸造ラボ', left=True)
    # 下の段を2つに分ける：ブライトタンク（開）／バレルエイジ（閉）
    y0, y1 = R_['low']; M.slab(y0)
    wall(y0, y1, C['steelL'], C['steel'], 40)
    rect(0, y1-22, 195, 22, '#e2e7e9')
    for k, lv in enumerate((.7, .4)): M.S(60+k*78, y1-8, .78, lambda k=k, lv=lv: R.bright_tank(60+k*78, y1-8, lv))
    M.plate(0, y0+10, 'ブライトタンク', left=True)
    locked_room(199, y0, W, y1, 'バレルエイジ', '大会でメダル1つ', lambda: [sil_circle(240+k*44, y1-36, 20) for k in range(3)])
    divider(197, y0, y1)
    # 大会／勉強
    y0, y1 = R_['mat']; M.slab(y0)
    locked_room(0, y0, 195, y1, '大会', '規模3で解放', lambda: (sil_rect(70, y1-30, 56, 26), path(f'M84,{y1-30} h28 l-4,-30 h-20 z', '#2c231f'), sil_circle(98, y1-66, 14)))
    locked_room(199, y0, W, y1, '勉強ゾーン', '規模3で解放', lambda: [sil_rect(230+k*20, y1-56+(k % 2)*6, 16, 50-(k % 2)*6, 2) for k in range(6)])
    divider(197, y0, y1)
    frame_common('L'); M.end('side-right.svg')

# ================= 特注納品の4コマ =================
def delivery():
    PW, PH = 390, 470
    M.begin(PW*2+20, PH*2+20)
    rect(0, 0, PW*2+20, PH*2+20, '#2a211c')
    def panel(px, py, n, title, fn):
        a(f'<g transform="translate({px},{py})">'); a(f'<clipPath id="pc{n}"><rect width="{PW}" height="{PH}" rx="16"/></clipPath><g clip-path="url(#pc{n})">')
        fn(); a('</g>')
        M.box(12, 12, 30, 30, C['yel'], 15, 2.5, lip=False); a(f'<text x="27" y="33" font-size="16" font-weight="900" text-anchor="middle" fill="{INK}">{n}</text>')
        M.otext(52, 34, title, 15)
        a('</g>')
    # 1 特注が届く
    def p1():
        rect(0, 0, PW, PH, C['wall'])
        for r_, yy in enumerate(range(8, PH, 14)): rect(0, yy, PW, 2, C['wall2'])
        a(f'<rect x="40" y="70" width="310" height="330" rx="14" fill="{C["woodS"]}" stroke="{INK}" stroke-width="3"/><rect x="52" y="82" width="286" height="306" rx="8" fill="#c79a5e"/>')
        a(f'<g transform="translate(195,240) rotate(-2)">')
        M.box(-120, -130, 240, 250, '#fff', 14, 3)
        a(f'<rect x="-120" y="-130" width="240" height="44" rx="14" fill="{C["yel"]}" stroke="{INK}" stroke-width="3"/>')
        crown(-56, -110, 1.1); M.otext(10, -101, 'VIP 特注', 18, '#fff', 'middle')
        a(f'<text x="-100" y="-56" font-size="13" font-weight="900" fill="{INK}">ビアバー「ホップ横丁」</text>')
        Q.outlined(lambda: [Q.keg(-80+k*28, 0, C['red'], .9) for k in range(4)]); M.otext(40, -12, '×4', 22, C['red'], 'start')
        a(f'<text x="-100" y="30" font-size="12" font-weight="900" fill="{INK}">IPA ・ 品質 ★3 以上</text>')
        a(f'<text x="-100" y="52" font-size="11" font-weight="800" fill="{C["redS"]}">のこり 2:00</text>')
        M.box(-60, 70, 120, 36, C['green'], 18, 2.5); M.coin(-30, 88, 9); M.otext(18, 95, '4,800', 15, '#fff', 'middle')
        a('</g>')
        M.dot(330, 96); M.sparkle(80, 120, 8, C['yel']); M.sparkle(320, 380, 6)
    # 2 ケグを積む
    def p2():
        rect(0, 0, PW, PH, C['wall'])
        for yy in range(8, PH, 14): rect(0, yy, PW, 2, C['wall2'])
        rect(0, 330, PW, PH-330, '#9a9088')
        for xx in range(0, PW, 40): a(f'<path d="M{xx},330 l10,0 l-8,8 h-10 z" fill="{C["yel"]}"/>')
        R.truck(40, 400, 1.6, '外販')
        # 飛びこむケグ（弧の途中）
        for k, (x, y, sc) in enumerate(((150, 290, 1.1), (230, 220, 1.2), (310, 170, 1.25))):
            Q.outlined(lambda x=x, y=y, sc=sc: Q.keg(x, y, C['red'], sc))
            a(f'<path d="M{x+20},{y-20} q20,10 30,30" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>')
        M.otext(60, 140, 'ドン！', 30, C['yel']); M.otext(250, 110, 'ドン！', 26, C['yel'])
        M.box(110, 70, 170, 30, 'rgba(58,46,39,.9)', 15, 0, lip=False); M.otext(195, 91, '3 / 4', 16, '#fff', 'middle')
    # 3 出発：暗転＋光の線
    def p3():
        rect(0, 0, PW, PH, '#2b2030')
        cx, cy = 195, 250
        for k in range(16):
            import math
            ang = k*math.pi/8; r1, r2 = 40, 420; w = .09
            pts = [(cx+r1*math.cos(ang-w), cy+r1*math.sin(ang-w)), (cx+r2*math.cos(ang-w*2), cy+r2*math.sin(ang-w*2)), (cx+r2*math.cos(ang+w*2), cy+r2*math.sin(ang+w*2)), (cx+r1*math.cos(ang+w), cy+r1*math.sin(ang+w))]
            a('<path d="M'+' L'.join(f'{x:.0f},{y:.0f}' for x, y in pts)+f' Z" fill="{C["yel"] if k % 2 == 0 else "#ffe3a0"}" opacity=".85"/>')
        el(cx, cy, 70, 70, '#fff3c8', False)
        R.truck(60, 320, 1.6, '外販')
        for k in range(4): a(f'<rect x="{10+k*8}" y="{262+k*14}" width="{40-k*6}" height="5" rx="2.5" fill="#fff" opacity=".8"/>')
        M.otext(195, 110, '納品！', 40, C['yel'], 'middle', 5)
        for (x, y, r) in ((70, 80, 9), (330, 140, 12), (300, 400, 8), (90, 420, 10)): M.sparkle(x, y, r)
    # 4 報酬：コインが降る＋連続ボーナス
    def p4():
        rect(0, 0, PW, PH, '#4a2f22')
        import random
        random.seed(3)
        for k in range(26): M.coin(random.randint(20, 370), random.randint(60, 300), random.randint(7, 12))
        M.box(55, 220, 280, 200, C['cream'], 18, 3)
        a(f'<rect x="55" y="220" width="280" height="46" rx="18" fill="{C["green"]}" stroke="{INK}" stroke-width="3"/>')
        M.otext(195, 251, '特注 達成！', 20, '#fff', 'middle')
        M.coin(120, 304, 16); M.otext(150, 314, '+9,600', 28, C['yel'], 'start', 4.5)
        a(f'<text x="195" y="340" font-size="11" font-weight="900" text-anchor="middle" fill="{INK}">VIP ×2</text>')
        M.box(95, 356, 200, 34, C['red'], 17, 2.5); flame(122, 371, 1); M.otext(204, 379, '3連続 ボーナス +20%', 13, '#fff', 'middle')
        for (x, y, r) in ((60, 210, 10), (335, 230, 8), (320, 420, 9)): M.sparkle(x, y, r, C['yel'])
    panel(0, 0, 1, '特注が届く', p1); panel(PW+20, 0, 2, 'ケグを積む（タップ連打）', p2)
    panel(0, PH+20, 3, '出発：暗転と光の線', p3); panel(PW+20, PH+20, 4, 'コインが降る', p4)
    M.end('delivery.svg')

if __name__ == '__main__':
    left(); right(); delivery()
