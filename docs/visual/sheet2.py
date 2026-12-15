import parts2 as Q
Q._id[0] = 1000
from parts2 import C, a, rect, keg, mash_tun, kettle, fermenter, mill, chiller, pint, person
FONT='font-family="Hiragino Sans,Noto Sans CJK JP,IPAGothic,sans-serif"'
def t(x,y,s,size=13): a(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="800" text-anchor="middle" fill="{C["ink"]}">{s}</text>')
Q.o.clear(); W,H=780,820
a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" {FONT}>'); rect(0,0,W,H,C['floor'])
a(f'<text x="24" y="38" font-size="20" font-weight="900" fill="{C["ink"]}">部品 v2（描き直し）</text>')
mill(90,300); t(90,330,'ミル'); mash_tun(250,300); t(250,330,'マッシュタン'); kettle(430,300); t(430,330,'ケトル'); chiller(620,300); t(620,330,'熱交換器')
fermenter(90,600,C['beer'],'ペール',.8); fermenter(220,600,C['stout'],'スタウト',.35); t(155,630,'発酵タンク（液面＝進み具合）')
for k,c in enumerate((C['yel'],C['stout'],C['red'],C['steelD'])): keg(330+k*40,600,c)
t(390,630,'ケグ（帯＝中身／灰＝空）')
for k,c in enumerate((C['beer'],C['stout'],C['red'])): pint(510+k*26,600,c,1.3)
t(536,630,'グラス')
person(100,780,C['blue'],'short',apron=C['green']); t(100,808,'スタッフ（前掛け）')
for k,(sc,hr) in enumerate((('#8e5ad6','bob'),('#3e9e9a','bun'),(C['yel'],'long'),(C['red'],'curly'))): person(250+k*60,780,sc,hr)
t(340,808,'お客さん（髪型と服で描き分け）')
a('</svg>'); open('parts.svg','w').write(''.join(Q.o))
