# Brew Works 2 見た目モック生成（ゲームコードではない。見た目を決めるための絵）
# 使い方: python3 make.py  → *.svg を出す。PNG は render.cjs で。
import parts_base as P
from parts_base import C, a, el, rect, path, gshadow, cyl, sack, hopc, jar
import parts2 as Q
Q.o = P.o   # 同じ出力先に描く
from parts2 import keg, person as person2

W, H = 390, 844
FONT = 'font-family="Hiragino Sans,Noto Sans CJK JP,IPAGothic,WenQuanYi Zen Hei,sans-serif"'

def begin(w=W, h=H):
    P.o.clear(); a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" {FONT}>'); Q.outline_defs()
def end(name):
    a('</svg>'); open(name, 'w').write(''.join(P.o))
def S(cx, base, sc, f):
    a(f'<g transform="translate({cx},{base}) scale({sc}) translate({-cx},{-base})">'); Q.outlined(f); a('</g>')
def text(x, y, s, size=11, col=None, w=800, anchor='start', op=1):
    a(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" text-anchor="{anchor}" fill="{col or C["ink"]}" opacity="{op}">{s}</text>')

# ---------- 追加パーツ ----------
def ferm(cx, base, rec, label, lvl=.7):
    """発酵タンク（flat2 の tank を少し整理：ラベルを低く、液面の高さで進み具合）"""
    gshadow(cx, base, 44); P.legs(cx, base-26, 52, 26, C['steelD'])
    path(f'M{cx-34},{base-62} L{cx+34},{base-62} L{cx+8},{base-30} L{cx-8},{base-30} Z', C['steelS'])
    path(f'M{cx-34},{base-62} L{cx},{base-62} L{cx},{base-30} L{cx-8},{base-30} Z', C['steel'])
    cyl(cx, base-160, 68, 98, C['steel'], C['steelS'], C['steelL'])
    for yy in (base-138, base-78): rect(cx-34, yy, 68, 5, C['steelS'])
    rect(cx-9, base-132, 18, 46, C['ink'], 9); h = 34*lvl
    rect(cx-6, base-90-h, 12, h, rec, 6); rect(cx-6, base-92-h, 12, 4, C['cream'], 2)
    el(cx+22, base-148, 6, 6, C['cream']); rect(cx+21, base-152, 2, 5, C['ink'])
    rect(cx-14, base-168, 28, 6, C['steelS'], 3)
    a(f'<g transform="translate({cx},{base-188})"><rect x="-40" y="-11" width="80" height="22" rx="11" fill="{C["cream"]}"/><circle cx="-28" cy="0" r="5" fill="{rec}"/><text x="5" y="4" font-size="11" font-weight="800" text-anchor="middle" fill="{C["ink"]}">{label}</text></g>')

def empty_slot(cx, base, w=56, h=110, dark=False):
    """まだ買っていない場所：床に薄い四角と＋（輪郭線は使わない）"""
    rect(cx-w/2, base-h, w, h, 'rgba(58,46,39,.07)' if not dark else 'rgba(255,255,255,.08)', 12)
    el(cx, base-h/2, 14, 14, 'rgba(58,46,39,.12)' if not dark else 'rgba(255,255,255,.14)')
    rect(cx-6, base-h/2-1.5, 12, 3, C['cream'], 1.5); rect(cx-1.5, base-h/2-6, 3, 12, C['cream'], 1.5)

def walkin(x, y, w, h, cold_wall=True):
    """冷蔵庫（ウォークイン）：ガラス戸の向こうにケグが並ぶ"""
    rect(x, y, w, h, C['steelS'], 10); rect(x, y, w-14, h, C['steelL'], 10)
    gx, gy, gw, gh = x+10, y+10, w-34, h-24
    rect(gx, gy, gw, gh, C['glassS'], 6); rect(gx, gy, gw*.72, gh, C['glass'], 6)
    cols = [C['beer'], C['stout'], C['red'], C['yel'], C['green']]
    n = int(gw // 22)
    for k in range(n): keg(gx+14+k*22, gy+gh-4, cols[k % 5], .62)
    path(f'M{gx+10},{gy} l18,0 l-22,{gh} l-18,0 z', 'rgba(255,255,255,.35)')
    rect(x+w-20, y+h/2-18, 5, 36, C['steelD'], 2)
    a(f'<g transform="translate({x+w-14},{y+16})"><rect x="-14" y="-8" width="28" height="16" rx="8" fill="{C["blue"]}"/><text x="0" y="4" font-size="9" font-weight="900" text-anchor="middle" fill="#fff">2℃</text></g>')

def tapwall(x, y, w, cols):
    """タップの列：取っ手の色＝つないでいるビール"""
    rect(x, y+16, w, 10, C['steelS'], 4); rect(x, y+16, w, 5, C['steel'], 3)
    n = len(cols); gap = w/(n+1)
    for i, col in enumerate(cols):
        tx = x+gap*(i+1)
        rect(tx-4, y-14, 8, 30, col, 4); rect(tx-4, y-14, 4, 30, 'rgba(255,255,255,.22)', 2)
        rect(tx-1.5, y+24, 3, 8, C['steelD'], 1)

def glass(cx, base, col, s=1):
    rect(cx-7*s, base-22*s, 14*s, 22*s, col, 3*s); rect(cx-7*s, base-24*s, 14*s, 6*s, C['cream'], 3*s)
    rect(cx-7*s, base-16*s, 4*s, 13*s, 'rgba(255,255,255,.3)', 2*s)

def counter2(cx, base, w=250):
    gshadow(cx, base, w/2)
    rect(cx-w/2, base-46, w, 44, C['woodS'], 6); rect(cx-w/2, base-46, w*.66, 44, C['wood'], 6)
    for k in range(1, 6): rect(cx-w/2+k*w/6, base-40, 3, 32, C['woodS'])
    rect(cx-w/2-6, base-56, w+12, 12, C['woodL'], 6); rect(cx-w/2-6, base-50, w+12, 6, C['wood'], 3)

def stool(cx, base):
    rect(cx-2, base-20, 4, 20, C['steelD'], 2); el(cx, base-22, 10, 4, C['red']); el(cx, base, 8, 2.5, C['shadow'])

def bubble(x, y, s):
    w = 11*len(s)+30
    path(f'M{x},{y+11} l10,-6 v12 z', C['yel']); rect(x+8, y, w, 22, C['yel'], 11)
    el(x+20, y+11, 7, 7, C['ink']); text(x+20, y+15, '!', 11, C['yel'], 900, 'middle'); text(x+32, y+15, s, 10, C['ink'], 900)

def coin_pop(cx, cy, val):
    el(cx, cy, 9, 9, C['yelS']); el(cx-1, cy-1, 8, 8, C['yel']); el(cx-3, cy-3, 2.5, 2.5, '#fbe29a')
    text(cx+13, cy+4, f'+{val}', 11, '#fff' if val else C['ink'], 900)

def sackpile(cx, base, col, n=3):
    for k in range(n): sack(cx-14+k*14, base-(k % 2)*4, col)

def mill2(cx, base): Q.mill(cx, base)
def mash2(cx, base): Q.mash_tun(cx, base)
def kettle2(cx, base): Q.kettle(cx, base)
def chiller2(cx, base): Q.chiller(cx, base)

# ---------- UI（上下の帯、名札、横の矢印） ----------
ICON = {  # 線アイコン（24x24）
 'staff': 'M9 4a4 4 0 110 8a4 4 0 010-8M2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 010 8M22 21c0-3-2-5-4-6',
 'up': 'M12 20V5M6 11l6-6 6 6M5 20h14',
 'book': 'M2 5h7a3 3 0 013 3v13a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z',
 'gear': 'M12 8a4 4 0 110 8a4 4 0 010-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
 'medal': 'M12 10a6 6 0 110 12a6 6 0 010-12M8 3l4 7 4-7',
 'yeast': 'M9 6a5 5 0 110 10a5 5 0 010-10M17 13a3.5 3.5 0 110 7a3.5 3.5 0 010-7',
}
def icon(name, x, y, col='#fff', sc=1, sw=2.2):
    a(f'<g transform="translate({x},{y}) scale({sc})"><path d="{ICON[name]}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/></g>')

INK = C['ink']
def otext(x, y, s, size=12, col='#fff', anchor='start', sw=3.2):
    """ふち付き文字（参考ゲームのように白文字＋濃いふち）"""
    a(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="900" text-anchor="{anchor}" fill="{col}" stroke="{INK}" stroke-width="{sw}" paint-order="stroke" stroke-linejoin="round">{s}</text>')
def box(x, y, w, h, fill, r=12, bw=2.5, lip=True):
    """太いふちのボタン・札。下に一段濃い「厚み」を付けて押せそうに見せる"""
    if lip: a(f'<rect x="{x}" y="{y+3}" width="{w}" height="{h}" rx="{r}" fill="{INK}"/>')
    a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{INK}" stroke-width="{bw}"/>')
def dot(x, y):
    a(f'<circle cx="{x}" cy="{y}" r="6" fill="{C["red"]}" stroke="{INK}" stroke-width="2"/>')
def coin(cx, cy, r=9):
    a(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{C["yel"]}" stroke="{INK}" stroke-width="2"/>')
    a(f'<circle cx="{cx}" cy="{cy}" r="{r*.55}" fill="none" stroke="{C["yelS"]}" stroke-width="{r*.22}"/>')
    el(cx-r*.35, cy-r*.4, r*.22, r*.22, '#fff6d0')

def hud():
    rect(0, 0, W, 56, '#3f281d')
    box(8, 10, 200, 36, '#4a3c33', 18, lip=False); coin(28, 28, 12)
    otext(46, 35, '12,480', 20); otext(196, 34, '+320/分', 11, '#9be38f', 'end')
    box(216, 12, 76, 32, C['cream'], 16, lip=False); icon('medal', 222, 16, INK, .95, 2.6); otext(250, 34, '3', 15)
    box(298, 12, 84, 32, C['cream'], 16, lip=False); icon('yeast', 304, 16, INK, .95, 2.6); otext(332, 34, '5/24', 14)

def quest_bar():
    """いまの目標（参考の『レモンを収穫する』の帯にあたる）"""
    box(40, 734, 310, 36, C['hop'], 18)
    a(f'<circle cx="62" cy="749" r="13" fill="{C["cream"]}" stroke="{INK}" stroke-width="2"/>')
    icon('up', 53, 740, INK, .75, 3)
    otext(338, 746, 'ペールエールを仕込む', 13, '#fff', 'end'); otext(338, 762, '(2/4)', 11, C['yel'], 'end')
    dot(346, 732)

def bottom_bar():
    rect(0, 776, W, 68, '#3f281d')
    cols = [C['yel'], '#56c2c9', '#56c2c9', '#56c2c9']
    for i, (ic, lab) in enumerate((('staff', 'スタッフ'), ('up', '強化'), ('book', '図鑑'), ('gear', '設定'))):
        x = 14+i*93
        box(x, 780, 80, 54, cols[i], 16)
        a(f'<g transform="translate({x+28},{785}) scale(1)"><path d="{ICON[ic]}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="{ICON[ic]}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>')
        otext(x+40, 827, lab, 11, '#fff', 'middle', 3)
        if i in (1, 2): dot(x+76, 782)

def plate(x, y, s, dark=False, left=False):
    w = 12*len(s)+20; x = 30 if left else W-30-w
    box(x, y, w, 22, C['cream'], 11, 2, lip=False)
    a(f'<text x="{x+w/2}" y="{y+15.5}" font-size="11" font-weight="900" text-anchor="middle" fill="{INK}">{s}</text>')

def side_tab(side, y, s, locked=False):
    x = -14 if side == 'L' else W-24
    box(x, y, 38, 30+13*len(s), C['cream'] if not locked else '#cfc3b2', 12, lip=False)
    cx = x+(24 if side == 'L' else 13)
    otext(cx, y+19, '‹' if side == 'L' else '›', 18, C['yel'], 'middle')
    for i, ch in enumerate(s): a(f'<text x="{cx}" y="{y+36+i*13}" font-size="10" font-weight="900" text-anchor="middle" fill="{INK}">{ch}</text>')
    if locked: icon('gear', cx-6, y+38+13*len(s), INK, .5) if False else None

def badge(cx, y, s, col=None):
    """建物の上の数字バッジ（在庫・進み具合）"""
    w = 9*len(s)+18
    box(cx-w/2, y, w, 20, col or C['cream'], 10, 2, lip=False)
    a(f'<text x="{cx}" y="{y+14.5}" font-size="11" font-weight="900" text-anchor="middle" fill="{INK}">{s}</text>')

def toast(x, y, w, s):
    box(x, y, w, 32, 'rgba(58,46,39,.92)', 10, 0, lip=False)
    a(f'<circle cx="{x+20}" cy="{y+16}" r="11" fill="{C["hop"]}" stroke="{INK}" stroke-width="2"/>')
    otext(x+38, y+22, s, 13, '#fff'); otext(x+w-12, y+22, '完了！', 13, C['yel'], 'end')

def sparkle(x, y, r, col='#fff'):
    a(f'<path d="M{x},{y-r} Q{x+r*.18},{y-r*.18} {x+r},{y} Q{x+r*.18},{y+r*.18} {x},{y+r} Q{x-r*.18},{y+r*.18} {x-r},{y} Q{x-r*.18},{y-r*.18} {x},{y-r} Z" fill="{col}" stroke="{INK}" stroke-width="1.5"/>')

def coin_trail(x0, y0, x1, y1, n=6):
    """お客さんのコインが上のコイン表示へ飛んでいく途中（弧を描く）"""
    for k in range(n):
        t = (k+1)/(n+1); x = x0+(x1-x0)*t; y = y0+(y1-y0)*t+30*4*t*(1-t)
        coin(x, y, 5+4*t)

def need_tag(cx, y, s):
    w = 11*len(s)+20
    rect(cx-w/2, y, w, 22, C['cream'], 11); text(cx, y+15, s, 10, C['ink'], 800, 'middle')
    path(f'M{cx-5},{y+22} l5,6 l5,-6 z', C['cream'])

# ---------- 行の位置（上→下） ----------
#  店 56-226 / タップ 226-286 / 冷蔵庫 286-386 / ファーメンター 386-536 / ブリューハウス 536-686 / 材料 686-776
ROWS = dict(shop=(56, 226), tap=(226, 286), fridge=(286, 386), ferm=(386, 536), brew=(536, 686), mat=(686, 776))

def row_contents(night_shop):
    y0, y1 = ROWS['shop']
    # 店：カウンターの奥にお客さん
    for sx, col, hr in ((60, '#8e5ad6', 'bob'), (150, '#3e9e9a', 'bun'), (240, C['yel'], 'long'), (326, C['red'], 'curly')):
        S(sx, y1-26, .85, lambda sx=sx, col=col, hr=hr: person2(sx, y1-26, col, hr))
    Q.outlined(lambda: counter2(195, y1+2, 330))
    for gx, gc in ((82, C['beer']), (172, C['stout']), (262, C['red']), (348, C['beer'])): S(gx, y1-50, .9, lambda gx=gx, gc=gc: Q.pint(gx, y1-50, gc))
    # タップ
    ty0, ty1 = ROWS['tap']
    Q.outlined(lambda: tapwall(40, ty0+20, 310, [C['beer'], C['stout'], C['red'], C['green'], None and 0 or C['steelS'], C['steelS']]))
    # 冷蔵庫
    fy0, fy1 = ROWS['fridge']
    Q.outlined(lambda: walkin(30, fy0+12, 250, fy1-fy0-20))
    keg(310, fy1-10, C['steelD'], .9); keg(336, fy1-14, C['steelD'], .9); keg(358, fy1-8, C['steelD'], .9)
    # ファーメンター
    my0, my1 = ROWS['ferm']
    S(80, my1-6, .6, lambda: Q.fermenter(80, my1-6, C['beer'], 'ペール', .8))
    S(160, my1-6, .6, lambda: Q.fermenter(160, my1-6, C['stout'], 'スタウト', .45))
    bubble(190, my0+30, 'ドライホップ！') if False else None
    empty_slot(265, my1-10, 52, 84); empty_slot(335, my1-10, 52, 84)
    # ブリューハウス
    by0, by1 = ROWS['brew']
    S(52, by1-8, .62, lambda: mill2(52, by1-8)); S(140, by1-8, .66, lambda: mash2(140, by1-8))
    S(212, by1-8, .66, lambda: Q.panel(212, by1-8)); S(285, by1-8, .66, lambda: kettle2(285, by1-8))
    # 冷却：ケトルからファーメンターへの配管の途中に小さく
    pd = f'M{312},{by1-52} H{356} V{by0-6}'
    a(f'<path d="{pd}" stroke="{C["ink"]}" stroke-width="7" fill="none" stroke-linejoin="round"/>')
    a(f'<path d="{pd}" stroke="{C["steelS"]}" stroke-width="3.5" fill="none" stroke-linejoin="round"/>')
    S(356, by0+58, .34, lambda: chiller2(356, by0+58))
    a(f'<g transform="translate(356,{by0+70})"><rect x="-17" y="-8" width="34" height="16" rx="8" fill="{C["blue"]}"/><text x="0" y="4" font-size="9" font-weight="900" text-anchor="middle" fill="#fff">冷却</text></g>')
    # 材料
    ay0, ay1 = ROWS['mat']
    mb = ay0+40
    Q.outlined(lambda: (sackpile(56, mb, C['yel']), sackpile(126, mb, C['stout'])))
    for k in range(3): S(196+k*16, mb+2, 1, lambda k=k: hopc(196+k*16, mb+2))
    Q.outlined(lambda: [jar(270+k*22, mb+2, jc) for k, jc in enumerate((C['blue'], '#8e5ad6'))])
    # スタッフ
    S(345, by1-4, .75, lambda: person2(345, by1-4, C['blue'], 'short', apron=C['green']))

def effects():
    y0, y1 = ROWS['shop']
    coin_trail(236, y0+70, 30, 46, 5)
    otext(250, y0+64, '+60', 16, C['yel'], 'middle', 3.5); otext(78, y0+82, '+24', 13, C['yel'], 'middle', 3)
    for x, y, r in ((236, y0+72, 6), (268, y0+60, 4), (92, y0+70, 4)): sparkle(x, y, r)
    badge(160, ROWS['fridge'][0]+6, '9/12')
    toast(190, ROWS['ferm'][0]+92, 180, 'ドライホップ')
    sparkle(140, ROWS['brew'][1]-100, 6, C['yel'])

# ================= 案A：明るい工場（1と同じ一続きの床） =================
def screen_a():
    begin()
    rect(0, 0, W, H, C['floor'])
    y0, y1 = ROWS['shop']
    rect(0, y0, W, 70, C['wall'])
    for yy in range(y0+8, y0+70, 14): rect(0, yy, W, 2, C['wall2'])
    rect(0, y0+70, W, y1-y0-70+60, C['tap'])
    for xx in range(0, W, 40): rect(xx, y0+70, 2, y1-y0-10, C['tap2'])
    for yy in range(ROWS['fridge'][0], 776, 44): rect(0, yy, W, 1.5, C['floor2'])
    for xx in range(0, W, 44): rect(xx, ROWS['fridge'][0], 1.5, 776-ROWS['fridge'][0], C['floor2'])
    for r in ('ferm', 'brew', 'mat'):
        yy = ROWS[r][0]; rect(0, yy-4, W, 7, C['steelS'], 2); rect(0, yy-4, W, 3, C['steel'], 2)
    row_contents(False)
    for r, lab in (('fridge', '冷蔵庫'), ('ferm', 'ファーメンター'), ('brew', 'ブリューハウス'), ('mat', '材料')):
        plate(8, ROWS[r][0]+6, lab, left=(r == 'brew'))
    side_tab('L', 430, 'ケグ洗浄'); side_tab('R', 300, '缶詰め', True)
    hud(); effects(); quest_bar(); bottom_bar(); end('screen-a.svg')

# ================= 案B：建物の断面（階ごとに部屋の色を変える。上ほど派手） =================
def room(r, base, accent=None):
    y0, y1 = ROWS[r]; rect(0, y0, W, y1-y0, base)
def slab(y):
    rect(0, y-5, W, 10, C['hair']); rect(0, y-5, W, 3, '#7a5236')

def screen_b():
    begin()
    # 店：夜のバー（濃い木の壁、電球、窓の夜空）
    y0, y1 = ROWS['shop']
    rect(0, y0, W, y1-y0, '#4a2f22')
    for xx in range(0, W, 30): rect(xx, y0, 2, y1-y0, '#3f281d')
    for wx in (30, 290): rect(wx, y0+14, 70, 56, '#2b3f63', 8); rect(wx+33, y0+14, 4, 56, '#4a2f22'); el(wx+18, y0+30, 2, 2, '#fbe29a'); el(wx+52, y0+24, 1.6, 1.6, '#fbe29a')
    a(f'<path d="M0,{y0+10} Q97,{y0+34} 195,{y0+12} T390,{y0+12}" stroke="{C["ink"]}" stroke-width="1.5" fill="none"/>')
    for k in range(14):
        x = 14+k*27; yy = y0+14+10*abs(((k % 7)-3.5))/3.5*1.4
        el(x, yy+6, 4, 4, [C['yel'], C['red'], C['hop'], C['yel']][k % 4])
    a(f'<rect x="145" y="{y0+22}" width="100" height="30" rx="15" fill="{C["ink"]}"/>')
    text(195, y0+43, 'TAPROOM', 15, C['yel'], 900, 'middle')
    for lx in (110, 280): el(lx, y1-40, 90, 40, 'rgba(255,214,140,.10)')
    # タップ：レンガ
    ty0, ty1 = ROWS['tap']; rect(0, ty0, W, ty1-ty0, C['wall'])
    for yy in range(ty0+6, ty1, 12): rect(0, yy, W, 2, C['wall2'])
    # 冷蔵庫：冷たい青白タイル
    fy0, fy1 = ROWS['fridge']; rect(0, fy0, W, fy1-fy0, '#dcebf0')
    for xx in range(0, W, 26): rect(xx, fy0, 1.5, fy1-fy0, '#c6dde6')
    # ファーメンター：ステンレスの壁
    my0, my1 = ROWS['ferm']; rect(0, my0, W, my1-my0, C['steelL'])
    for xx in range(0, W, 65): rect(xx, my0, 2, my1-my0, C['steel'])
    rect(0, my1-24, W, 24, '#e2e7e9')
    # ブリューハウス：クリームのタイル
    by0, by1 = ROWS['brew']; rect(0, by0, W, by1-by0, C['floor'])
    for yy in range(by0, by1, 22): rect(0, yy, W, 1.5, C['floor2'])
    for xx in range(0, W, 22): rect(xx, by0, 1.5, by1-by0, C['floor2'])
    # 材料：木の倉庫
    ay0, ay1 = ROWS['mat']; rect(0, ay0, W, ay1-ay0, C['woodL'])
    for yy in range(ay0+14, ay1, 16): rect(0, yy, W, 2, C['wood'])
    for yy in (ROWS['tap'][0], ROWS['fridge'][0], ROWS['ferm'][0], ROWS['brew'][0], ROWS['mat'][0]): slab(yy)
    row_contents(True)
    for r, lab in (('fridge', '冷蔵庫'), ('ferm', 'ファーメンター'), ('brew', 'ブリューハウス'), ('mat', '材料')):
        plate(8, ROWS[r][0]+8, lab, left=(r == 'brew'))
    side_tab('L', 430, 'ケグ洗浄'); side_tab('R', 300, '缶詰め', True)
    hud(); effects(); quest_bar(); bottom_bar(); end('screen-b.svg')

# ================= パレット =================
def palette():
    begin(780, 470)
    rect(0, 0, 780, 470, C['cream'])
    text(24, 40, 'パレット（明るい色 / 影の色 の2段だけ）', 20, C['ink'], 900)
    fams = [('木', 'woodL', 'wood', 'woodS'), ('ステンレス', 'steelL', 'steel', 'steelS', 'steelD'), ('銅', 'copL', 'cop', 'copS'),
            ('緑（買う）', 'green', 'greenS'), ('赤', 'red', 'redS'), ('黄（強調）', 'yel', 'yelS'), ('青', 'blue', 'blueS'),
            ('ガラス・冷', 'glass', 'glassS'), ('ホップ', 'hop', 'hopS'), ('麻袋', 'sack', 'sackS'), ('肌', 'skin', 'skinS'),
            ('レンガ', 'wall', 'wall2'), ('床', 'floor', 'floor2'), ('文字・帯', 'ink', 'cream'), ('スタウト', 'stout', 'hair')]
    for i, f in enumerate(fams):
        col, row = i % 3, i//3; x = 24+col*250; y = 66+row*78
        text(x, y+12, f[0], 12, C['ink'], 800)
        for k, key in enumerate(f[1:]):
            rect(x+k*58, y+20, 52, 40, C[key], 8); text(x+k*58+26, y+74, C[key], 8.5, C['ink'], 600, 'middle', .6)
    end('palette.svg')

if __name__ == '__main__':
    screen_a(); screen_b(); palette()
    import sheet2  # 部品一覧 parts.svg
