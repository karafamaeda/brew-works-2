# bw2/flat2.py の部品をそのまま流用（パレット C と描き方）
# Brew Works 2 — フラットイラスト（ルール：色を絞る・影は1段・光は左上・グラデなし・輪郭線なし）
C=dict(ink='#3a2e27',floor='#efe3cc',floor2='#e6d6b8',tap='#c98a4b',tap2='#b97b3f',wall='#a8553b',wall2='#96492f',
 wood='#c98a4b',woodS='#a86e38',woodL='#dcA266',steel='#d3dadd',steelS='#aab4ba',steelD='#6f7c84',steelL='#eef2f3',
 cop='#d9874a',copS='#b5652f',copL='#eaa671',green='#3e8e5e',greenS='#2f7049',red='#d9533f',redS='#b33f2e',yel='#f2b33d',yelS='#d6962a',
 blue='#4f86c6',blueS='#3d6ea8',cream='#fbf4e6',skin='#f3c9a0',skinS='#dba97f',hair='#5a3a26',beer='#f2b33d',stout='#3a2318',glass='#bfe0ee',glassS='#9cc9dd',sack='#e2c48e',sackS='#c9a66b',hop='#8cc152',hopS='#6fa33a',shadow='rgba(120,80,40,.16)')
o=[]
def a(s):o.append(s)
def el(cx,cy,rx,ry,f):a(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{f}"/>')
def rect(x,y,w,h,f,r=0):a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}"/>')
def path(d,f):a(f'<path d="{d}" fill="{f}"/>')
def gshadow(cx,y,rx):el(cx,y,rx,rx*.28,C['shadow'])
def cyl(cx,top,w,h,base,shade,lid,ry=None):
    ry=ry or w*.18;x=cx-w/2
    path(f'M{x},{top} v{h} a{w/2},{ry} 0 0 0 {w},0 v{-h} z',base)
    sx=cx+w*.18
    path(f'M{sx},{top} v{h+ry*.98} a{w/2},{ry} 0 0 0 {x+w-sx},{-ry*.98} v{-h} z',shade)
    el(cx,top,w/2,ry,lid)
def legs(cx,y,w,h,c):
    for dx in(-w/2+4,w/2-10):rect(cx+dx,y,6,h,c,2)
# ---------------- parts ----------------
def tank(cx,base,rec,label):
    gshadow(cx,base,44);legs(cx,base-26,52,26,C['steelD'])
    path(f'M{cx-34},{base-62} L{cx+34},{base-62} L{cx+8},{base-30} L{cx-8},{base-30} Z',C['steelS']);path(f'M{cx-34},{base-62} L{cx},{base-62} L{cx},{base-30} L{cx-8},{base-30} Z',C['steel'])
    rect(cx-4,base-32,8,6,C['steelD'],2)
    cyl(cx,base-160,68,98,C['steel'],C['steelS'],C['steelL'])
    for yy in(base-138,base-104,base-78):rect(cx-34,yy,68,5,C['steelS'])
    rect(cx-9,base-132,18,46,C['ink'],9);rect(cx-6,base-118,12,29,rec,6);rect(cx-6,base-120,12,5,C['cream'],2)
    el(cx+22,base-148,6,6,C['cream']);rect(cx+21,base-152,2,5,C['ink'])
    rect(cx-14,base-168,28,6,C['steelS'],3)
    a(f'<g transform="translate({cx},{base-186})"><rect x="-38" y="-10" width="76" height="20" rx="10" fill="{C["cream"]}"/><circle cx="-26" cy="0" r="5" fill="{rec}"/><text x="4" y="4" font-size="10" font-weight="800" text-anchor="middle" fill="{C["ink"]}">{label}</text></g>')
def kettle(cx,base):
    gshadow(cx,base,52);rect(cx-42,base-20,84,16,C['steelD'],4)
    for i,fx in enumerate((-26,-10,6,22)):path(f'M{cx+fx-6},{base-20} q6,-18 12,0 z',[C['yel'],C['red']][i%2])
    cyl(cx,base-96,84,74,C['cop'],C['copS'],C['cop'])
    path(f'M{cx-42},{base-96} a42,{42*.18} 0 0 0 84,0 q0,-38 -42,-40 q-42,2 -42,40 z',C['copL'])
    path(f'M{cx+8},{base-135} q34,4 34,39 a42,7.5 0 0 1 -12,5 q0,-34 -22,-44 z',C['copS'])
    rect(cx-6,base-176,12,44,C['copS'],2);rect(cx-6,base-176,6,44,C['cop'],2);rect(cx-10,base-180,20,7,C['copS'],3)
    rect(cx-30,base-82,14,34,C['ink'],7);rect(cx-27,base-70,8,20,C['beer'],4)
    el(cx+22,base-70,7,7,C['cream']);rect(cx+21,base-75,2,6,C['ink'])
    for i,(dx,dy,r) in enumerate(((0,-188,7),(6,-200,9),(-2,-214,11))):el(cx+dx,base+dy,r,r*.85,'rgba(255,255,255,.85)')
def mash(cx,base):
    gshadow(cx,base,50);legs(cx,base-22,64,22,C['steelD'])
    cyl(cx,base-82,86,62,C['steel'],C['steelS'],C['steelS'])
    el(cx,base-82,37,13,C['yel']);el(cx-8,base-84,18,5,'#f7cf6e')
    rect(cx-2,base-118,4,36,C['steelD']);rect(cx-24,base-86,48,5,C['steelD'],2);rect(cx-10,base-124,20,10,C['green'],4)
    rect(cx-43,base-58,86,5,C['steelS']);el(cx+28,base-42,7,7,C['cream']);rect(cx+27,base-47,2,6,C['ink'])
    for dx,dy,r in((-14,-96,6),(-8,-108,8)):el(cx+dx,base+dy,r,r*.85,'rgba(255,255,255,.8)')
def mill(cx,base):
    gshadow(cx,base,42);legs(cx,base-20,50,20,C['steelD'])
    rect(cx-30,base-74,60,56,C['steelS'],8);rect(cx-30,base-74,40,56,C['steel'],8)
    path(f'M{cx-36},{base-126} L{cx+36},{base-126} L{cx+16},{base-74} L{cx-16},{base-74} Z',C['steelS']);path(f'M{cx-36},{base-126} L{cx+6},{base-126} L{cx},{base-74} L{cx-16},{base-74} Z',C['steel'])
    el(cx,base-126,36,9,C['steelD']);el(cx,base-127,31,6.5,C['yel'])
    el(cx-6,base-48,14,14,C['steelD']);el(cx-6,base-48,8,8,C['steelL'])
    rect(cx+30,base-62,18,26,C['green'],6);rect(cx+40,base-62,8,26,C['greenS'],4)
    path(f'M{cx-8},{base-18} l-14,18 h28 z',C['yel'])
def chiller(cx,base):
    gshadow(cx,base,42);legs(cx,base-18,54,18,C['steelD'])
    rect(cx-34,base-112,68,96,C['steelS'],6);rect(cx-34,base-112,12,96,C['steel'],6);rect(cx+22,base-112,12,96,C['steelD'],6)
    for i in range(8):rect(cx-20+i*5.2,base-104,3.2,80,C['steelL'] if i%2==0 else C['steel'],1.5)
    a(f'<path d="M{cx-34},{base-86} q-30,0 -28,40" stroke="{C["red"]}" stroke-width="9" fill="none" stroke-linecap="round"/>')
    a(f'<path d="M{cx+34},{base-42} q26,0 26,-46" stroke="{C["blue"]}" stroke-width="9" fill="none" stroke-linecap="round"/>')
    el(cx-28,base-66,6,6,C['cream'])
def keg(cx,base,band,s=1):
    gshadow(cx,base,14*s);w=24*s;cyl(cx,base-30*s,w,26*s,C['steel'],C['steelS'],C['steelL'])
    rect(cx-w/2,base-20*s,w,5*s,band);el(cx,base-30*s,4*s,2*s,C['steelD'])
def rack(cx,base):
    gshadow(cx,base,62)
    for yy in(base-12,base-66):rect(cx-56,yy,112,10,C['woodS'],2);rect(cx-56,yy,112,4,C['wood'],2)
    for dx in(-56,48):rect(cx+dx,base-120,8,118,C['woodS'],2);rect(cx+dx,base-120,4,118,C['wood'],2)
    cols=[C['beer'],C['stout'],C['red'],C['yel']]
    for r,yy in enumerate((base-12,base-66)):
        for k in range(4):keg(cx-36+k*24,yy,cols[(k+r)%4],.8)
def cooler(cx,base):
    gshadow(cx,base,48);rect(cx-40,base-128,80,124,C['steelS'],8);rect(cx-40,base-128,60,124,C['steelL'],8)
    rect(cx-32,base-118,62,98,C['glassS'],5);rect(cx-32,base-118,44,98,C['glass'],5)
    for r in range(3):
        yy=base-96+r*30;rect(cx-32,yy+8,62,3,C['steelD'])
        for k in range(4):keg(cx-22+k*14,yy+8,[C['beer'],C['stout'],C['red'],C['yel']][(k+r)%4],.45)
    rect(cx+22,base-90,5,30,C['steelD'],2);rect(cx-24,base-14,48,6,C['blue'],3)
    path(f'M{cx-28},{base-118} l14,0 l-16,98 l-14,0 z','rgba(255,255,255,.35)')
def counter(cx,base):
    gshadow(cx,base,100);rect(cx-92,base-58,184,54,C['woodS'],6);rect(cx-92,base-58,120,54,C['wood'],6)
    for k in range(5):rect(cx-70+k*36,base-50,3,40,C['woodS'])
    rect(cx-98,base-70,196,14,C['woodL'],6);rect(cx-98,base-62,196,6,C['wood'],3)
    rect(cx-44,base-102,88,8,C['steelS'],3);rect(cx-44,base-102,60,8,C['steel'],3)
    for dx in(-42,36):rect(cx+dx,base-96,6,28,C['steelS'],2)
    for i,col in enumerate((C['yel'],C['stout'],C['red'],C['green'])):x=cx-30+i*20;rect(x-1,base-94,3,12,C['steelD']);rect(x-4,base-126,8,26,col,4)
    for gx,col in((cx-72,C['beer']),(cx+66,C['stout'])):rect(gx-8,base-96,16,26,col,3);rect(gx-8,base-98,16,7,C['cream'],3);rect(gx-8,base-90,5,18,'rgba(255,255,255,.3)',2)
def sack(cx,base,col):
    path(f'M{cx-11},{base} q-4,-22 6,-26 l-3,-6 h14 l-3,6 q10,4 6,26 z',C['sack']);path(f'M{cx+3},{base} q4,-20 -2,-26 l3,-1 q10,4 6,27 z',C['sackS'])
    rect(cx-6,base-27,12,3,C['woodS'],1);el(cx-1,base-12,4.5,4.5,col)
def hopc(cx,base):
    path(f'M{cx},{base} q-11,-10 -8,-20 q8,-8 16,0 q3,10 -8,20 z',C['hop']);path(f'M{cx},{base} q6,-8 8,-20 q3,10 -8,20 z',C['hopS'])
    rect(cx-1,base-24,2,5,C['greenS'])
def jar(cx,base,col):rect(cx-8,base-20,16,20,C['glass'],4);rect(cx-8,base-12,16,12,col,4);rect(cx-9,base-24,18,6,col,2)
def shelf(cx,base):
    gshadow(cx,base,62)
    rect(cx-54,base-128,108,126,C['woodS'],6);rect(cx-54,base-128,70,126,C['wood'],6)
    for yy in(base-122,base-82,base-42):rect(cx-48,yy,96,34,C['cream'],3)
    for k in range(3):sack(cx-30+k*30,base-88,[C['yel'],C['stout'],'#f3dea0'][k]);hopc(cx-30+k*30,base-48);jar(cx-30+k*30,base-8,[C['blue'],'#8e5ad6',C['red']][k])
def silo(cx,base):
    gshadow(cx,base,40);legs(cx,base-26,48,26,C['steelD'])
    path(f'M{cx-30},{base-58} L{cx+30},{base-58} L{cx+6},{base-28} L{cx-6},{base-28} Z',C['steelS'])
    cyl(cx,base-170,60,112,C['steel'],C['steelS'],C['steel'])
    path(f'M{cx-30},{base-170} L{cx},{base-196} L{cx+30},{base-170} a30,10.8 0 0 1 -60,0 z',C['steelL']);path(f'M{cx},{base-196} L{cx+30},{base-170} a30,10.8 0 0 1 -30,10 z',C['steelS'])
    for yy in range(base-150,base-60,18):rect(cx-30,yy,60,3,C['steelS'])
    for yy in range(base-160,base-62,10):rect(cx+20,yy,8,2,C['steelD'])
    rect(cx-20,base-116,32,18,C['yel'],4);rect(cx-20,base-102,32,4,C['yelS'],2)
def person(cx,base,shirt,shirtS,cap,capS,carry=None,apron=False):
    gshadow(cx,base,16)
    rect(cx-9,base-20,7,20,C['ink'],3);rect(cx+2,base-20,7,20,C['ink'],3)
    rect(cx-14,base-46,28,30,shirtS,11);rect(cx-14,base-46,19,30,shirt,11)
    if apron:rect(cx-9,base-40,18,24,C['cream'],4)
    el(cx,base-60,15,15,C['skinS']);el(cx-2,base-61,13,13.5,C['skin'])
    path(f'M{cx-15},{base-62} a15,15 0 0 1 30,0 z',cap);path(f'M{cx+2},{base-76} a15,15 0 0 1 13,14 h6 v-3 h-6 z',capS);rect(cx+8,base-64,14,4,capS,2)
    el(cx-6,base-58,1.8,2.4,C['ink']);el(cx+3,base-58,1.8,2.4,C['ink']);el(cx-11,base-53,3,2,'rgba(217,83,63,.35)')
    if carry:carry(cx,base-80)
