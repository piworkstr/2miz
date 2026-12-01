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

MAP=['HHgTBBgLLL','HHgpBBgLLL','ppppppgLLL','sssPggdLLL','sssPgggLLL','sssPgFgLLL','LLLpLLLLLL','LLLpLLLLLL','LLLpLLLLLL','LLLpLLLLLL']
import sys
PHASE=sys.argv[1] if len(sys.argv)>1 else 'gunduz'
fields=set(); locked=[]; glows=[]
fixed(O+1,O+1,'house'); fixed(O+1,O+5,'barn')
cr=['bugday','havuc','domates','bugday','young','sprout','misir','cilek','gul']; k=0
for r,row in enumerate(MAP):
    for c,ch in enumerate(row):
        R,C=O+r,O+c
        if ch in 'pP': path(R,C)
        elif ch=='s':
            fields.add((R,C))
            if k<7: crop(R,C,cr[k])
            else: soil(R,C)
            k+=1
        elif ch=='T': up(R,C,'tree',1.25)
        elif ch=='d': up(R,C,'planter',0.92)
        elif ch=='F': up(R,C,'fountain',1.05)
        elif ch=='L': locked.append((R,C))
build(O+3,O+5,'kumes',1.45); up(O+4,O+4,'elma',1.15); up(O+5,O+6,'bench',0.85); up(O+4,O+6,'lamba',0.7); build(O+0,O+6,'firin',1.3) if False else up(O+2,O+6,'firin',1.3)
glows+= [(cen(O+4,O+6),0.7*TW,0.82,'lamba'),(cen(O+2,O+6),1.3*TW,0.32,'firin')]
char(O+2.2,O+2.4,'body_f0',[('base','#f3cfa8'),('e_kadin',),('m_dolgun',),('h_uzundalga','#a0714f')],0.91); char(O+2.0,O+3.2,'body_m0',[('base','#e8b98c'),('e_erkek',),('m_gulus',),('s_kisa','#3a2a22'),('h_dalgali','#3a2a22')],0.91)
DEC=['z_papatya1','z_ot1','z_pembe','z_ot2','z_cicek1','z_papatya2','z_kaya','z_ot3','z_cicek2','z_lavanta','z_taslar']
used={(O+r,O+c) for r,row in enumerate(MAP) for c,ch in enumerate(row) if ch not in 'gL'}
def decor():
    for r in range(N):
        for c in range(N):
            if (r,c) in used: continue
            i=r*N+c; v=((i+11)*2654435761)&0xffffffff; x,y=cen(r,c)
            if v%14==0:
                light=(v>>4)%2==0; w=TW*(3.2+((v>>6)%20)/10); im=Image.open(U+('acik' if light else 'golge')+'.webp').convert('RGBA').resize((int(w),int(w/2)))
                a=im.getchannel('A').point(lambda q:int(q*(0.5 if light else 0.3))); im.putalpha(a); W.alpha_composite(im,(int(x-w/2+off[0]),int(y-w/4+off[1])))
            if v%100>=26: continue
            art=DEC[(v>>8)%len(DEC)]; im=Image.open(U+art+'.webp').convert('RGBA'); w=TW*(0.5+((v>>12)%30)/100); h=w*im.height/im.width
            dx=(((v>>16)%21)-10)*(TW/60); dy=(((v>>20)%11)-5)*(TH/30)
            W.alpha_composite(im.resize((int(w),int(h)),Image.LANCZOS),(int(x+dx-w/2+off[0]),int(y+dy-h/2+off[1])))
add(0.5,decor)
ARTS=[('y_mese',1.7),('sus_cam',1.25),('y_hus',1.1),('y_mese',1.5),('y_kaya',1.15),('sus_sogut',1.6),('y_cali',1.0),('sus_cam',1.4)]
kk_=0
def put(r,c,k):
    v=((k+7)*2654435761)&0xffffffff; art,w=ARTS[v%len(ARTS)]; x,y=cen(r+((v>>5)%10)/12,c+((v>>9)%10)/12); ww=TW*w*(0.85+((v>>13)%30)/100)
    add(max(5,(r+c)*10+6),lambda: (shadow(W,off,x,y+TH*0.2,ww*0.7), spr(W,off,art,x,y+TH*0.32,ww,(v>>3)%2==1)))
for d in (1,2):
    step=2.6 if d==1 else 1.8; t=-d
    while t<=N-1+d:
        put(-d-0.3,t,kk_); kk_+=1; put(t,-d-0.3,kk_); kk_+=1; put(N-1+d+0.3,t,kk_); kk_+=1; put(t,N-1+d+0.3,kk_); kk_+=1; t+=step
def veil():
    L=Image.new('RGBA',W.size,(0,0,0,0)); d=ImageDraw.Draw(L)
    for r,c in locked:
        x,y=cen(r,c); d.polygon([(x+off[0],y-TH/2+off[1]),(x+TW/2+off[0],y+off[1]),(x+off[0],y+TH/2+off[1]),(x-TW/2+off[0],y+off[1])],fill=(34,52,20,51))
    W.alpha_composite(L)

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
if PHASE!='gunduz':
    ov=Image.new('RGBA',W.size,(16,26,72,112) if PHASE=='gece' else (255,112,72,33)); W.alpha_composite(ov)
if PHASE=='gece':
    g=Image.open(U+'isik.webp').convert('RGBA')
    hx_,hy_=cen(O+1,O+1); bx,by_=cen(O,O)
    gl=glows+[(((hx_+bx)/2,hy_+TH*0.55-0.32*TW),2.05*TW,0.36,'house')]
    for (x,y),w,gy,n in gl:
        im=Image.open(U+n+'.webp'); h=w*im.height/im.width; gw=int(w*0.95); gg=g.resize((gw,gw))
        yy=(y+TH*0.32 if n!='house' else hy_+TH*0.55)-h*gy
        W.alpha_composite(gg,(int(x-gw/2+off[0]),int(yy-gw/2+off[1])))
# kamera (telefon 390x844 pt, 3x)
ZOOM=float(sys.argv[2]) if len(sys.argv)>2 else 1.0
PW,PH=1170,2532; S=0.602*ZOOM; top=(47+84)*3; bottom=(122+34)*3
x0=cen(O+9,O)[0]-TW/2-4*K; x1=cen(O,O+9)[0]+TW/2+4*K; y0=cen(O,O)[1]-TH/2-TW*1.7; y1=cen(O+9,O+9)[1]+TH/2+TW*0.4
if ZOOM>1: x0,y0=cen(O+5,O)[0],cen(O,O)[1]-TW*1.2; x1,y1=cen(O,O+6)[0],cen(O+6,O+5)[1]
cx=(x0+x1)/2+off[0]; cy=(y0+y1)/2+off[1]
Ws=W.resize((int(W.width*S),int(W.height*S)),Image.LANCZOS)
sx=int(cx*S-PW/2); sy=int(cy*S-(top+(PH-top-bottom)/2))
ph=Image.new('RGB',(PW,PH),(143,195,234)); ph.paste(Ws.convert('RGB'),(-sx,-sy))
ph.save(f'/tmp/phone_{PHASE}.png'); print(sx,sy,Ws.size)
if len(sys.argv)>3: W.convert('RGB').resize((W.width//5,W.height//5)).save('/tmp/whole.jpg',quality=85)
