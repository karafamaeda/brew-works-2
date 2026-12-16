# お客さん・スタッフの一覧 → people.svg（node render.cjs . people.svg で PNG）
import parts2 as Q
Q._id[0] = 3000
from parts2 import C, a, rect, el, path
from people import person, bubble
FONT = 'font-family="Hiragino Sans,Noto Sans CJK JP,IPAGothic,sans-serif"'
def t(x, y, s, size=13, w=800, anchor='middle', col=None):
    a(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" text-anchor="{anchor}" fill="{col or C["ink"]}">{s}</text>')
O = Q.outlined
P = lambda *ar, **kw: O(lambda: person(*ar, **kw))
Q.o.clear(); W, H = 900, 1180
a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" {FONT}>'); Q.outline_defs()
rect(0, 0, W, H, C['floor'], 0, False)
t(28, 40, 'お客さんとスタッフ v1', 22, 900, 'start')
t(28, 62, '帽子なし。髪型・服の形・小物で描き分ける（色だけに頼らない）', 13, 600, 'start')

# ---- 1. お客さん ----
t(28, 102, '① お客さん（6種）', 16, 900, 'start')
B = 250
rect(20, 112, W-40, 200, 'rgba(255,255,255,.35)', 14, False)
# ふつう（毎回 髪・服・色をランダムに組み合わせる）
P(70, B, '#8e5ad6', 'bob'); P(115, B, C['blue'], 'short', top='border'); P(160, B, '#3e9e9a', 'pony', top='hoodie')
bubble(115, 150, '● ×2'); el(103, 150, 5, 5, C['beer'])
t(115, 290, 'ふつう', 14, 900); t(115, 306, '髪・服を毎回くみ合わせ', 11, 600)
# ビギナー
P(265, B, '#f29fb5', 'long', top='hoodie', face='think', prop='menu')
bubble(265, 150, '？', C['yel'])
t(265, 290, 'ビギナー', 14, 900); t(265, 306, 'メニュー＋？', 11, 600)
# 常連
P(375, B, C['red'], 'gray', top='plaid', beard=True, prop='pint', beer=C['stout'])
bubble(375, 150, 'いつもの')
t(375, 290, '常連', 14, 900); t(375, 306, 'ひげ・チェック', 11, 600)
# ビアギーク
P(490, B, '#4a4f5a', 'curly', glasses=True, prop='tote')
bubble(490, 150, '★ 新作？', C['hop'])
t(490, 290, 'ビアギーク', 14, 900); t(490, 306, 'メガネ・トート', 11, 600)
# 団体予約（同じ色のTシャツ＋名札）
for i, (x, hr) in enumerate(((580, 'buzz'), (622, 'bun'), (664, 'short'))):
    P(x, B, C['blue'], hr, tag=C['red'], face='happy' if i == 1 else 'normal')
bubble(622, 150, '予約 19:00')
t(622, 290, '団体予約', 14, 900); t(622, 306, 'おそろいの服＋名札', 11, 600)
# VIP
P(780, B, C['ink'], 'short', top='jacket', tie=C['red'], pin=True)
bubble(780, 150, 'VIP', C['yel'])
t(780, 290, 'VIP', 14, 900); t(780, 306, '上着・ネクタイ・金のピン', 11, 600)

# ---- 2. 表情 ----
t(28, 352, '② 表情（目と口だけで変える）', 16, 900, 'start')
rect(20, 362, W-40, 170, 'rgba(255,255,255,.35)', 14, False)
faces = [('normal', 'ふつう'), ('think', '考え中（ビギナー）'), ('wait', 'まだ？（待ちゲージ少）'), ('happy', '大正解！'), ('wow', 'おどろき（新発見）'), ('sad', 'うーん…（待ちきれず帰る）')]
for i, (f, lab) in enumerate(faces):
    x = 95+i*140
    P(x, 495, '#f29fb5', 'long', top='hoodie', face=f, s=1.35)
    t(x, 520, lab, 12, 800)

# ---- 3. スタッフ ----
t(28, 572, '③ スタッフ（担当ごとに服と道具）', 16, 900, 'start')
rect(20, 582, W-40, 200, 'rgba(255,255,255,.35)', 14, False)
NAVY = '#34506e'
B2 = 715
staff = [
    (90,  dict(shirt=C['cream'], hair='short', apron=NAVY, boots=C['cream'], prop='paddle'), '仕込み', 'かい・白い長靴'),
    (210, dict(shirt='#3e9e9a', hair='bob', apron=NAVY, boots=C['cream'], prop='clip', glasses=True), '発酵', 'バインダー（記録）'),
    (330, dict(shirt=C['yel'], hair='buzz', apron=NAVY, boots=C['yel'], gloves='blue', prop='hose'), 'ケグ洗浄', 'ホース・青い手袋'),
    (450, dict(shirt=C['red'], hair='pony', apron=NAVY, boots=C['cream'], prop='can', can=C['blue']), '缶詰め', '缶を持つ'),
    (570, dict(shirt=C['cream'], hair='curly', apron=C['ink'], apron_kind='waist', towel=True, prop='pint', pants='#6b7480'), '店（注ぐ）', '腰の黒エプロン・タオル'),
    (690, dict(shirt=C['blue'], hair='long', top='vest', gloves='yel', prop='box'), '出荷', '反射ベスト・段ボール'),
    (810, dict(shirt='#7a5230', hair='bun', apron=C['woodS'], prop='clip', face='happy'), '醸造長', '案内役の顔アイコン用'),
]
for x, d, lab, sub in staff:
    sh = d.pop('shirt'); hr = d.pop('hair')
    P(x, B2, sh, hr, s=1.25, **d)
    t(x, 750, lab, 14, 900); t(x, 767, sub, 11, 600)
t(W/2, 604, '醸造所の4人：紺の胸当てエプロン＋長靴（本物の醸造所の服装）／店：腰エプロン／出荷：ベスト', 12, 700)

# ---- 4. 実寸 ----
t(28, 827, '④ 実寸（ゲーム画面の大きさ 0.8倍）で見分けがつくか', 16, 900, 'start')
rect(20, 837, W-40, 210, '#2b2230', 14, False)       # 夜のバー
rect(20, 987, W-40, 60, C['wood'], 0, False); rect(20, 987, W-40, 8, C['woodL'], 0, False)
xs = [70, 135, 200, 265, 330, 395, 460, 525]
row = [
    ('#8e5ad6', 'bob', {}), ('#f29fb5', 'long', dict(top='hoodie', face='think', prop='menu')),
    (C['red'], 'gray', dict(top='plaid', beard=True, prop='pint', beer=C['stout'])),
    ('#4a4f5a', 'curly', dict(glasses=True, prop='tote')),
    (C['blue'], 'buzz', dict(tag=C['red'])), (C['blue'], 'bun', dict(tag=C['red'], face='happy')),
    (C['ink'], 'short', dict(top='jacket', tie=C['red'], pin=True)), (C['blue'], 'short', dict(top='border', face='wait')),
]
for x, (sh, hr, d) in zip(xs, row): P(x, 995, sh, hr, s=.8, **d)
bubble(135, 915, '？', C['yel']); bubble(330, 915, '★', C['hop']); bubble(525, 915, '…', C['cream'])
P(690, 995, C['cream'], 'curly', s=.8, apron=C['ink'], apron_kind='waist', towel=True, prop='pint', pants='#6b7480')
P(780, 995, C['yel'], 'buzz', s=.8, apron=NAVY, boots=C['yel'], gloves='blue', prop='hose')
t(735, 1030, 'スタッフ', 12, 800, col=C['cream'])
t(W/2, 1075, '左から：ふつう／ビギナー／常連／ギーク／団体×2／VIP／ふつう（待ちくたびれ）', 12, 700)
t(W/2, 1100, '画面では種類の印（？・★・時計・VIP）を吹き出しにも出すので、小さくても迷わない', 12, 700)
a('</svg>'); open('people.svg', 'w').write(''.join(Q.o))
