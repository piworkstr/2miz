import numpy as np, json, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
U='/home/claude/usdaily/'; A=U+'assets/avatar/'
SP={n:Image.open(f'mock/{n}.png') for n in ['house','soil','wheat','dirt','cobble','barn','coop','oak']}
from PIL import ImageEnhance
_s=SP['soil']; _a=_s.getchannel('A'); _s=ImageEnhance.Brightness(ImageEnhance.Color(_s.convert('RGB')).enhance(0.75)).enhance(1.28).convert('RGBA'); _s.putalpha(_a); SP['soil']=_s
bg=Image.open('bg.png').convert('RGBA'); W0,H0=bg.size
TW,TH=124,62; CX,CY=1343,835-7*31
def cen(r,c): return (CX+(c-r)*TW/2, CY+(c+r)*TH/2)
world=bg.copy()
def diamond_mask(w,h,feather):
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).polygon([(w/2,feather),(w-feather*2,h/2),(w/2,h-feather),(feather*2,h/2)],fill=255); return m.filter(ImageFilter.GaussianBlur(feather*0.6))
def flat(name,r,c,grow=1.12):
    s=SP[name]; w=int(TW*grow); k=w/s.width; im=s.resize((w,int(s.height*k)),Image.LANCZOS)
    top=im.crop((0,0,w,int(w*0.5))); m=diamond_mask(top.width,top.height,5)
    a=np.minimum(np.array(top.getchannel('A')),np.array(m)); top.putalpha(Image.fromarray(a))
    x,y=cen(r,c); world.alpha_composite(top,(int(x-w/2),int(y-top.height/2)))
def bed(name,r,c):
    s=SP[name]; w=int(TW*1.0); k=w/s.width; im=s.resize((w,int(s.height*k)),Image.LANCZOS)
    x,y=cen(r,c); base=w*0.5   # üst yüzün yüksekliği
    extra=im.height-(SP['soil'].height*k) if name!='soil' else 0
    world.alpha_composite(im,(int(x-w/2),int(y-base/2-extra-2)))
def shadow(x,y,rx,ry,op=90):
    L=Image.new('RGBA',world.size,(0,0,0,0)); ImageDraw.Draw(L).ellipse([x-rx,y-ry,x+rx,y+ry],fill=(40,50,30,op)); world.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)))
def obj(name,r,c,span,scale,dy=0):
    s=SP[name]; w=int(TW*span*scale); k=w/s.width; im=s.resize((w,int(s.height*k)),Image.LANCZOS)
    x,y=cen(r+span-1,c+span-1); fy=y+TH/2   # ön köşe
    cx=cen(r+(span-1)/2,c+(span-1)/2)
    shadow(cx[0]-w*0.12,cx[1]+TH*0.2,w*0.5,w*0.2)
    world.alpha_composite(im,(int(cx[0]-w/2),int(fy-im.height+dy)))
# yollar
cob=[(7,7),(7,6),(7,5),(7,4),(6,4),(5,4),(4,4),(3,4),(3,3),(3,2)]
dirt=[(3,5),(3,6),(2,7),(3,7),(5,3),(5,2),(5,1)]
for r,c in sorted(dirt,key=lambda t:t[0]+t[1]): flat('dirt',r,c,1.2)
for r,c in sorted(cob,key=lambda t:t[0]+t[1]): flat('cobble',r,c,1.1)
beds=[(r,c) for r in (4,5,6) for c in (5,6,7)]
wheat={(4,6),(4,7),(5,7),(5,6),(4,5)}
items=[]
for r,c in beds: items.append((r+c,0,lambda r=r,c=c: bed('wheat' if (r,c) in wheat else 'soil',r,c)))
items.append((1+2+2+3,1,lambda: obj('house',1,2,2,1.12,6)))
items.append((0+1+5+6,1,lambda: obj('barn',0,5,2,0.95,4)))
items.append((0.5+7.5,1,lambda: obj('coop',0.5,7.5,1,1.15,4)))
items.append((4+0.4,1,lambda: obj('oak',4,0.2,1,1.7,10)))
items.append((6.8+1.6,1,lambda: obj('oak',6.8,1.6,1,1.5,10)))
# karakterler
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def lay(n,t=None):
    m=Image.open(A+n+'.webp').convert('RGBA')
    if t is None or not os.path.exists(A+n+'_r.webp'): return m
    c=Image.new('RGBA',m.size,hx(t)+(255,)); c.putalpha(m.getchannel('A')); c.alpha_composite(Image.open(A+n+'_r.webp').convert('RGBA')); return c
def head(parts):
    c=Image.new('RGBA',(600,573),(0,0,0,0))
    for p in parts: c.alpha_composite(lay(*p))
    return c.crop((100,0,500,400))
def char(body,parts,r,c,dx=0):
    b=Image.open(U+f'assets/farm/{body}.webp').convert('RGBA'); bh=int(175*TW/188*1.25); b=b.resize((int(b.width*bh/b.height),bh),Image.LANCZOS)
    hs=int(bh*0.74); h=head(parts).resize((hs,hs),Image.LANCZOS)
    x,y=cen(r,c); x+=dx; shadow(x,y+6,30,10,110)
    world.alpha_composite(b,(int(x-b.width/2),int(y-bh+12))); world.alpha_composite(h,(int(x-hs/2),int(y-bh+12-hs*0.75)))
items.append((5.6+3.2,2,lambda: char('body_f0',[('base','#f3cfa8'),('e_kadin',),('m_dolgun',),('h_uzundalga','#a0714f')],5.6,3.2,0)))
items.append((5.2+3.9,2,lambda: char('body_m0',[('base','#e8b98c'),('e_erkek',),('m_gulus',),('s_kisa','#3a2a22'),('h_dalgali','#3a2a22')],5.2,3.9,0)))
for _,_,f in sorted(items,key=lambda t:(t[0],t[1])): f()
world.save('mock/world.png')

# telefon ekranı
PW,PH=1170,2532; S=1.25
w2=world.resize((int(W0*S),int(H0*S)),Image.LANCZOS).convert('RGB')
ph=Image.new('RGB',(PW,PH),(0,0,0))
oy=250; ox=int(PW/2-1343*S)
ph.paste(w2,(ox,oy))
# üst: göğü yukarı uzat (ilk satırları esnet), alt: son satırları esnet
topc=w2.crop((-ox,0,-ox+PW,6)).resize((PW,oy)).filter(ImageFilter.GaussianBlur(30)); ph.paste(topc,(0,0))
by=oy+w2.height
if by<PH:
    bot=w2.crop((-ox,w2.height-140,-ox+PW,w2.height)).resize((PW,PH-by+40)).filter(ImageFilter.GaussianBlur(6)); ph.paste(bot,(0,by-40))
    ph.paste(w2.crop((-ox,w2.height-60,-ox+PW,w2.height)),(0,by-60),Image.linear_gradient('L').rotate(180).resize((PW,60)))
ph.save('mock/phone_raw.png'); print(ox,oy,by)
