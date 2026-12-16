# Brew Works 2 人（お客さん・スタッフ）v1
# parts2.person を広げたもの。形のルールは parts2 と同じ（帽子なし・影は右1/3に1枚・外にふち）。
#  - 描き分けは「髪型・服の形・小物」。色だけに頼らない（色が見分けにくい人でも分かるように）。
#  - 小物は体の外に大きくはみ出さない（画面では 0.8 倍くらいで並ぶため）。
#  - 表情は目と口だけで変える：normal / happy / sad / wait / think / wow
import parts2 as Q
from parts2 import C, a, el, rect, path, shade, floor_shadow, SH, HAIRCOL, hair_back, hair_front, pint, _clip_circle

# 髪型を足す（parts2 の 5種＋3種）
HAIRCOL.update({'buzz': '#3a2e27', 'pony': '#2f2420', 'gray': '#b9b2a8'})
_hb, _hf = hair_back, hair_front
def hair_back2(kind, cx, hy, r, col):
    if kind == 'pony':
        el(cx+r+2, hy+4, 6, 11, col)                  # 横に出るポニーテール
        el(cx, hy-1, r+1.8, r+1.8, col); return
    if kind in ('buzz', 'gray'):
        el(cx, hy-1, r+(.8 if kind == 'buzz' else 1.6), r+(.8 if kind == 'buzz' else 1.6), col); return
    _hb(kind, cx, hy, r, col)
def hair_front2(kind, cx, hy, r, col):
    top = hy-r-3
    if kind == 'buzz':
        Q.fringe(cx, hy, r, col, f'M{cx-r-2},{hy-5} Q{cx},{hy-10} {cx+r+2},{hy-5} V{top} H{cx-r-2} Z'); return
    if kind == 'gray':
        Q.fringe(cx, hy, r, col, f'M{cx-r-2},{hy-2} Q{cx-5},{hy-8} {cx},{hy-6} Q{cx+6},{hy-9} {cx+r+2},{hy-3} V{top} H{cx-r-2} Z'); return
    if kind == 'pony':
        Q.fringe(cx, hy, r, col, f'M{cx-r-2},{hy} Q{cx-6},{hy-9} {cx+r+2},{hy-4} V{top} H{cx-r-2} Z'); return
    _hf(kind, cx, hy, r, col)

GLOVE = {'blue': '#5aa0d8', 'yel': C['yel']}

def person(cx, base, shirt, hair='short', s=1, **k):
    """k: face, glasses, beard, top('tee'|'hoodie'|'plaid'|'border'|'jacket'|'vest'),
          tie, pin, apron, apron_kind('bib'|'waist'), towel, boots, gloves, pants, prop, tag"""
    on = Q.LINE['on']; Q.LINE['on'] = False
    try: _person(cx, base, shirt, hair, s, k)
    finally: Q.LINE['on'] = on

def _person(cx, base, shirt, hair, s, k):
    a(f'<g transform="translate({cx},{base}) scale({s}) translate({-cx},{-base})">')
    floor_shadow(cx, base, 15)
    pants = k.get('pants') or C['ink']
    hy, r = base-60, 13; hc = HAIRCOL[hair]; hair_back2(hair, cx, hy, r, hc)
    top = k.get('top', 'tee')
    if top == 'hoodie':                                   # 首の後ろのフード
        rect(cx-12, base-50, 24, 8, shirt, 4)
    prop = k.get('prop')
    if prop == 'tote': _tote(cx, base, k.get('tote_col', C['cream']))
    # 足
    rect(cx-9, base-22, 7, 22, pants, 3); rect(cx+2, base-22, 7, 22, pants, 3)
    if k.get('boots'):
        bc = k['boots']
        rect(cx-10, base-11, 9, 11, bc, 2.5); rect(cx+1, base-11, 9, 11, bc, 2.5)
        rect(cx+1, base-11, 9, 11, SH, 2.5)
    else:
        el(cx-5.5, base-1, 5, 2.5, C['ink']); el(cx+5.5, base-1, 5, 2.5, C['ink'])
    tor = f'M{cx-13},{base-20} v-16 a11,11 0 0 1 11,-11 h4 a11,11 0 0 1 11,11 v16 z'
    sleeve = C['ink'] if top == 'jacket' else shirt
    rect(cx-19, base-44, 8, 22, sleeve, 4); rect(cx+11, base-44, 8, 22, sleeve, 4)
    hand = GLOVE.get(k.get('gloves'), C['skin'])
    el(cx-15, base-21, 4.5, 4.5, hand); el(cx+15, base-21, 4.5, 4.5, hand)
    path(tor, shirt)
    _top_detail(cx, base, tor, top, shirt, k)
    ap = k.get('apron')
    if ap:
        if k.get('apron_kind') == 'waist':
            rect(cx-12, base-30, 24, 4, ap, 2); rect(cx-10, base-28, 20, 16, ap, 3)
        else:
            rect(cx-9, base-40, 18, 26, ap, 4); rect(cx-1, base-46, 2, 7, ap)
            rect(cx-5, base-30, 10, 6, 'rgba(0,0,0,.14)', 2)          # ポケット
    if k.get('tag'):                                   # 団体の名札
        rect(cx-11, base-40, 9, 7, C['cream'], 1.5); rect(cx-10, base-38.5, 7, 1.5, k['tag'])
    if k.get('pin'):                                   # VIP の金のピン（星）
        _star(cx-7, base-37, 3.2, C['yel'])
    shade(tor, cx+5); rect(cx+11, base-44, 8, 22, SH, 4)
    if k.get('towel'):                                 # 肩のタオル
        rect(cx+8, base-46, 8, 18, C['cream'], 3); rect(cx+8, base-40, 8, 2, C['blue'])
    _prop(cx, base, prop, k)
    # 頭
    el(cx, hy, r, r, C['skin'])
    if k.get('beard'):
        bc = HAIRCOL[hair] if hair != 'buzz' else C['hair']
        i = _clip_circle(cx, hy, r+.5)
        a(f'<path d="M{cx-r},{hy+1} Q{cx-r+1},{hy+r+3} {cx},{hy+r+2} Q{cx+r-1},{hy+r+3} {cx+r},{hy+1} '
          f'L{cx+r-3},{hy+4} Q{cx},{hy+8} {cx-r+3},{hy+4} Z" fill="{bc}" clip-path="url(#{i})"/>')
    hair_front2(hair, cx, hy, r, hc)
    shade(f'M{cx-r-3},{hy} a{r+3},{r+3} 0 1 0 {2*r+6},0 a{r+3},{r+3} 0 1 0 {-2*r-6},0', cx+6)
    _face(cx, hy, k.get('face', 'normal'), k)
    a('</g>')

def _top_detail(cx, base, tor, top, shirt, k):
    if top == 'hoodie':
        a(f'<path d="M{cx-3},{base-44} v8 M{cx+3},{base-44} v8" stroke="{C["cream"]}" stroke-width="1.6" stroke-linecap="round"/>')
        rect(cx-8, base-30, 16, 7, 'rgba(0,0,0,.12)', 3)               # 前のポケット
    if top == 'plaid':                                                 # チェックのシャツ
        i = Q.nid(); a(f'<clipPath id="{i}"><path d="{tor}"/></clipPath><g clip-path="url(#{i})" opacity=".55">')
        for x in range(-12, 14, 7): rect(cx+x, base-48, 2.6, 30, C['ink'], 0, False)
        for y in range(-44, -18, 7): rect(cx-14, base+y, 28, 2.6, C['ink'], 0, False)
        a('</g>')
    if top == 'border':                                                # ボーダー
        i = Q.nid(); a(f'<clipPath id="{i}"><path d="{tor}"/></clipPath><g clip-path="url(#{i})">')
        for y in range(-42, -18, 6): rect(cx-14, base+y, 28, 2.6, C['cream'], 0, False)
        a('</g>')
    if top == 'jacket':                                                # 前を開けた上着＋シャツ
        path(f'M{cx-6},{base-45} L{cx},{base-34} L{cx+6},{base-45} V{base-20} H{cx-6} Z', C['cream'])
        if k.get('tie'): path(f'M{cx-1.8},{base-42} h3.6 l1.4,14 l-3.2,3 l-3.2,-3 z', k['tie'])
        a(f'<path d="M{cx-6},{base-45} L{cx-2},{base-34} M{cx+6},{base-45} L{cx+2},{base-34}" stroke="{C["ink"]}" stroke-width="1.2"/>')
    if top == 'vest':                                                  # 反射ベスト（出荷）
        path(f'M{cx-13},{base-20} v-16 a11,11 0 0 1 7,-10 L{cx-3},{base-20} Z', k.get('vest', '#f2d23d'))
        path(f'M{cx+13},{base-20} v-16 a11,11 0 0 0 -7,-10 L{cx+3},{base-20} Z', k.get('vest', '#f2d23d'))
        rect(cx-13, base-30, 9, 2.5, C['steelL'], 0); rect(cx+4, base-30, 9, 2.5, C['steelL'], 0)

def _star(x, y, r, col):
    import math
    pts = ' '.join(f'{x+math.cos(math.pi/2*3+i*math.pi/5)*(r if i%2==0 else r*.45):.1f},'
                   f'{y+math.sin(math.pi/2*3+i*math.pi/5)*(r if i%2==0 else r*.45):.1f}' for i in range(10))
    a(f'<polygon points="{pts}" fill="{col}" stroke="{C["ink"]}" stroke-width=".8" stroke-linejoin="round"/>')

def _tote(cx, base, col):
    a(f'<path d="M{cx-24},{base-30} q4,-12 8,0" stroke="{C["ink"]}" stroke-width="1.4" fill="none"/>')
    rect(cx-27, base-30, 14, 15, col, 2)
    el(cx-20, base-23, 3.2, 3.2, C['hop'])                 # ホップの絵
    a(f'<path d="M{cx-20},{base-26.5} v-1.6" stroke="{C["hopS"]}" stroke-width="1"/>')

def _prop(cx, base, prop, k):
    hx, hy = cx+15, base-21
    if prop == 'pint': pint(hx+2, hy+7, k.get('beer', C['beer']), .75)
    if prop == 'menu':
        rect(cx-24, base-34, 13, 17, C['cream'], 2); rect(cx-22, base-31, 9, 1.6, C['ink']); rect(cx-22, base-28, 7, 1.6, C['ink'])
        rect(cx-22, base-25, 8, 1.6, C['ink'])
    if prop == 'clip':                                     # バインダー（発酵の記録）
        rect(cx+11, base-36, 13, 17, C['woodS'], 2); rect(cx+13, base-33, 9, 12, C['cream'], 1)
        rect(cx+15, base-38, 5, 3, C['steelD'], 1)
        for y in (-30, -27, -24): rect(cx+14.5, base+y, 6, 1.2, C['ink'])
    if prop == 'paddle':                                   # 仕込みのかい
        rect(hx-1.5, base-62, 3, 44, C['wood'], 1.5); rect(hx-4, base-24, 8, 14, C['woodS'], 3)
    if prop == 'hose':                                     # 洗浄のホース
        a(f'<path d="M{hx},{hy} q10,6 6,20" stroke="{C["green"]}" stroke-width="4" fill="none" stroke-linecap="round"/>')
        rect(hx-2, hy-7, 4, 8, C['steelD'], 1.5)
    if prop == 'can':
        rect(hx-4, hy-12, 8, 13, k.get('can', C['red']), 2); rect(hx-4, hy-12, 8, 2.2, C['steelS'], 1)
    if prop == 'box':                                      # 出荷の段ボール（両手で下から持つ）
        rect(cx-15, base-36, 30, 17, C['sack'], 2); rect(cx-15, base-36, 30, 4, C['sackS'], 1)
        rect(cx-3, base-36, 6, 17, 'rgba(255,255,255,.35)', 0)
        hand = GLOVE.get(k.get('gloves'), C['skin'])
        el(cx-14, base-21, 4.5, 4.5, hand); el(cx+14, base-21, 4.5, 4.5, hand)

def _face(cx, hy, face, k):
    ink = C['ink']; L, R = cx-4.5, cx+4.5; ey = hy+2
    st = f'stroke="{ink}" stroke-width="1.4" fill="none" stroke-linecap="round"'
    if face == 'happy':
        a(f'<path d="M{L-2.2},{ey+.8} q2.2,-3.2 4.4,0 M{R-2.2},{ey+.8} q2.2,-3.2 4.4,0" {st}/>')
    elif face == 'wow':
        el(L, ey, 2, 2.6, ink); el(R, ey, 2, 2.6, ink)
    else:
        el(L, ey, 1.7, 2.3, ink); el(R, ey, 1.7, 2.3, ink)
    if face == 'sad':
        a(f'<path d="M{L-2.5},{ey-4.5} l3.5,-1.2 M{R+2.5},{ey-4.5} l-3.5,-1.2" {st}/>')
    if face == 'think':
        a(f'<path d="M{L-2.5},{ey-4} q2.5,-2.4 5,0 M{R-2.5},{ey-5} q2.5,-2.4 5,0" {st}/>')
    if face == 'wait':
        a(f'<path d="M{L-2.5},{ey-5.5} l4,1.4 M{R+2.5},{ey-5.5} l-4,1.4" {st}/>')
    if k.get('glasses'):
        gc = k.get('glasses') if isinstance(k.get('glasses'), str) else ink
        a(f'<circle cx="{L}" cy="{ey}" r="4.2" stroke="{gc}" stroke-width="1.5" fill="rgba(255,255,255,.25)"/>'
          f'<circle cx="{R}" cy="{ey}" r="4.2" stroke="{gc}" stroke-width="1.5" fill="rgba(255,255,255,.25)"/>'
          f'<path d="M{L+4.2},{ey} h0.6 M{cx-.3},{ey} h0.6" stroke="{gc}" stroke-width="1.5"/>')
    if face not in ('sad', 'wait'):
        el(cx-8.5, hy+7, 2.6, 1.6, 'rgba(217,83,63,.35)'); el(cx+8.5, hy+7, 2.6, 1.6, 'rgba(217,83,63,.35)')
    my = hy+7
    if k.get('beard'): my = hy+6.5
    if face == 'happy':
        path(f'M{cx-3.5},{my-.5} h7 q0,4.8 -3.5,4.8 q-3.5,0 -3.5,-4.8 z', '#8a3b2e', False)
    elif face == 'sad':
        a(f'<path d="M{cx-2.5},{my+1.8} q2.5,-2.4 5,0" {st}/>')
    elif face == 'wait':
        a(f'<path d="M{cx-2.5},{my+.8} h5" {st}/>')
        path(f'M{cx+10},{hy-7} q-2.4,3.6 0,4.8 q2.4,-1.2 0,-4.8 z', '#7fc4ea', False)   # 汗
    elif face in ('think', 'wow'):
        el(cx, my+1, 1.6 if face == 'think' else 2.4, 1.8 if face == 'think' else 3, '#8a3b2e', False)
    else:
        a(f'<path d="M{cx-2.5},{my} q2.5,2.4 5,0" {st}/>')

# ---------- 吹き出し ----------
def bubble(cx, y, text, col=None, w=None):
    col = col or C['cream']; w = w or max(30, 12*len(text)+14)
    rect(cx-w/2, y-13, w, 26, col, 13)
    path(f'M{cx-5},{y+12} l5,7 l5,-7 z', col)
    a(f'<text x="{cx}" y="{y+5}" font-size="13" font-weight="900" text-anchor="middle" fill="{C["ink"]}">{text}</text>')
