from sim import *
import os
A='/home/claude/usdaily/assets/avatar/'
W,off=world(); O=9
items=[]  # (z, fn)
def add(z,fn): items.append((z,fn))
zOf=lambda r,c:(r+c)*10
def soil(r,c): x,y=cen(r,c); add(3+(r+c)/1000,lambda: spr(W,off,'soil',x,y+TH/2+1,TW+2))
def path(r,c): x,y=cen(r,c); add(2+(r+c)/1000,lambda: spr(W,off,'yol_tas',x,y+TH/2+1,TW+2))
def crop(r,c,a): soil(r,c); x,y=cen(r,c); add(zOf(r,c)+5,lambda: spr(W,off,a,x,y+TH*0.42,TW*0.9))
def up(r,c,a,w,sh=True):
    x,y=cen(r,c)
    if sh: add(4,lambda: shadow(W,off,x-w*TW*0.06,y+TH*0.18,w*TW*0.9))
    add(zOf(r,c)+6,lambda: spr(W,off,a,x,y+TH*0.32,TW*w))
PEN={'agil':(440,343,[[120,262],[215,285],[165,302]],96,'koyun'),'inekahiri':(440,356,[[140,262],[250,274],[195,304]],120,'inek'),'keciagili':(440,332,[[110,238],[215,252],[160,278]],92,'keci'),'kumes':(346,356,[[310,318],[60,332],[130,352]],62,'tavuk')}
def build(r,c,a,w):
    x,y=cen(r,c); by=y+TH*0.57; bw=TW*w
    add(4,lambda: shadow(W,off,x-bw*0.05,y+TH*0.25,bw*0.95))
    add(zOf(r,c)+6,lambda: spr(W,off,a,x,by,bw))
    if a in PEN:
        sw,sh_,sl,px,an=PEN[a]; bh=bw*sh_/sw
        for k,(sx,sy) in enumerate(sl): add(zOf(r,c)+7+sy/1000,lambda sx=sx,sy=sy: spr(W,off,an,x-bw/2+sx/sw*bw,by-bh+sy/sh_*bh,px/sw*bw))
def fixed(r,c,a):
    ax,ay=cen(r,c); bx,by=cen(r-1,c-1); x=(ax+bx)/2
    add(4,lambda: shadow(W,off,x-TW*0.1,(ay+by)/2+TH*0.3,TW*2.0))
    add(zOf(r,c)+6,lambda: spr(W,off,a,x,ay+TH*0.55,TW*2.05))
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def lay(n,t=None):
    m=Image.open(A+n+'.webp').convert('RGBA')
    if t is None or not os.path.exists(A+n+'_r.webp'): return m
    c=Image.new('RGBA',m.size,hx(t)+(255,)); c.putalpha(m.getchannel('A')); c.alpha_composite(Image.open(A+n+'_r.webp').convert('RGBA')); return c
def char(r,c,body,parts,S=1.0):
    x,y=cen(r,c); y+=TH*0.36
    def f():
        BH=35*K*S; HW=34*K*S; b=Image.open(U+body+'.webp').convert('RGBA'); b=b.resize((int(b.width*BH/b.height),int(BH)),Image.LANCZOS)
        hd=Image.new('RGBA',(600,573),(0,0,0,0))
        for p in parts: hd.alpha_composite(lay(*p))
        hs=int(HW*1.15); hd=hd.crop((100,0,500,400)).resize((hs,hs),Image.LANCZOS)
        shadow(W,off,x,y,28*K,90)
        W.alpha_composite(b,(int(x-b.width/2+off[0]),int(y-BH+off[1])))
        W.alpha_composite(hd,(int(x-hs/2+off[0]),int(y-BH-hs*0.78+off[1])))
    add(zOf(r,c)+8,f)
# sahne (iç çiftlik O..O+9)
fixed(O+1,O+1,'house'); fixed(O+1,O+5,'barn')
for c in range(0,6): path(O+2,O+c)
for r in range(3,10): path(O+r,O+3)
cr=['bugday','havuc','domates','misir','gul','cilek','aycicegi','kabak','sprout','young','lale','lavanta']
k=0
for r in range(3,6):
    for c in range(0,3): crop(O+r,O+c,cr[k]); k+=1
for c in range(0,3): soil(O+6,O+c)
up(O+0,O+3,'elma',1.15); up(O+4,O+5,'limon',1.2); up(O+0,O+8,'tree',1.25)
build(O+3,O+7,'kumes',1.45); build(O+5,O+7,'agil',1.7); build(O+7,O+7,'inekahiri',1.95); build(O+7,O+5,'kovan',1.3)
up(O+5,O+5,'fountain',1.05); up(O+6,O+4,'bench',0.85); up(O+8,O+1,'salincak',1.15); up(O+8,O+4,'lamba',0.7); up(O+9,O+6,'firin',1.3); up(O+9,O+8,'degirmen',1.3); up(O+7,O+0,'sus_gulcali',0.9); up(O+9,O+0,'cardak',1.4); up(O+7,O+2,'golet',1.3); up(O+4,O+4,'sus_kusevi',0.5)
char(O+6,O+3,'body_f0',[('base','#f3cfa8'),('e_kadin',),('m_dolgun',),('h_uzundalga','#a0714f')]); char(O+5.7,O+3.7,'body_m0',[('base','#e8b98c'),('e_erkek',),('m_gulus',),('s_kisa','#3a2a22'),('h_dalgali','#3a2a22')])
# tarla çerçevesi
fields={(O+r,O+c) for r in range(3,7) for c in range(0,3)}
def frame():
    L=Image.new('RGBA',W.size,(0,0,0,0)); d=ImageDraw.Draw(L); o=lambda p:(p[0]+off[0],p[1]+off[1])
    for r,c in sorted(fields,key=lambda t:t[0]+t[1]):
        x,y=cen(r,c); T=(x,y-TH/2); R=(x+TW/2,y); B=(x,y+TH/2); Lf=(x-TW/2,y); dn=lambda p:(p[0],p[1]+4*K)
        if (r+1,c) not in fields: d.polygon([o(Lf),o(B),o(dn(B)),o(dn(Lf))],fill=(120,84,56,255))
        if (r,c+1) not in fields: d.polygon([o(B),o(R),o(dn(R)),o(dn(B))],fill=(98,68,46,255))
    for r,c in fields:
        x,y=cen(r,c); T=(x,y-TH/2); R=(x+TW/2,y); B=(x,y+TH/2); Lf=(x-TW/2,y)
        for nb,(p,q) in {(r-1,c):(T,R),(r,c+1):(R,B),(r+1,c):(B,Lf),(r,c-1):(Lf,T)}.items():
            if nb not in fields: d.line([o(p),o(q)],fill=(186,140,92,255),width=int(2.6*K)); d.line([o((p[0],p[1]-K*0.6)),o((q[0],q[1]-K*0.6))],fill=(214,172,120,255),width=K)
            else: d.line([o(p),o(q)],fill=(70,48,36,130),width=max(1,K//2))
    W.alpha_composite(L)
add(3.9,frame)
for z,f in sorted(items,key=lambda t:t[0]): f()
x0,y0=cen(O,O); x1,y1=cen(O+9,O+9)
box=(int(cen(O+9,O)[0]-TW+off[0]),int(y0-TW*2.2+off[1]),int(cen(O,O+9)[0]+TW+off[0]),int(y1+TW*1.2+off[1]))
W.crop(box).convert('RGB').save('/tmp/sim.jpg',quality=88); print(W.crop(box).size)
