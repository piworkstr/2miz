import numpy as np, random
from PIL import Image, ImageEnhance as IE, ImageFilter, ImageDraw
random.seed(11)
bg=Image.open('sheets/bg3.png').convert('RGB'); W,H=bg.size; BAND=1152
C=Image.new('RGB',(W,H+2*BAND))
# bantların zemini: kenar şeridinin bulanık, koyulaştırılmış uzantısı
top=bg.crop((0,0,W,60)).resize((W,BAND)).filter(ImageFilter.GaussianBlur(40)); bot=bg.crop((0,H-60,W,H)).resize((W,BAND)).filter(ImageFilter.GaussianBlur(40))
C.paste(IE.Brightness(top).enhance(0.9),(0,0)); C.paste(IE.Brightness(bot).enhance(0.9),(0,H+BAND)); C.paste(bg,(0,BAND))
C=C.convert('RGBA')
def boost(im):
    a=im.getchannel('A'); x=np.array(im.convert('RGB')).astype(float); x[...,0]*=0.86; x[...,1]*=1.02; x[...,2]*=0.92
    r=IE.Brightness(IE.Color(Image.fromarray(np.clip(x,0,255).astype(np.uint8))).enhance(0.95)).enhance(0.97).convert('RGBA'); r.putalpha(a); return r
SP={n:boost(Image.open(f'out/{n}.png').convert('RGBA')) for n in ['y_mese','sus_cam','y_hus','sus_sogut','tree','y_cali','y_kaya','findik']}
POOL=['y_mese']*6+['sus_cam']*5+['y_hus']*3+['sus_sogut']*1+['tree']*5+['y_cali']*2+['y_kaya']*1+['findik']*1
items=[]
def scatter(y0,y1,n,edge):
    pts=[]
    tries=0
    while len(pts)<n and tries<n*40:
        tries+=1; x=random.uniform(-60,W+60); y=random.uniform(y0,y1)
        # resme yakın kenarda biraz seyrek: doğal geçiş
        d=abs(y-edge)/BAND
        if random.random()>0.5+0.6*d: continue
        # açıklıklar: düşük frekanslı desenle bazı bölgeler boş kalır
        if (np.sin(x/310.0+y/190.0)+np.cos(x/170.0-y/260.0))>1.25: continue
        if any((x-px)**2+((y-py)*1.8)**2<95**2 for px,py in pts[-400:]): continue
        pts.append((x,y))
    for x,y in pts:
        n_=random.choice(POOL); s=random.uniform(0.38,0.6)*(0.8 if n_ in('y_cali','y_kaya') else 1)
        items.append((y,n_,x,s,random.random()<0.5))
scatter(40,BAND+70,330,BAND); scatter(H+BAND-70,H+2*BAND+120,330,H+BAND)
sh=Image.new('RGBA',C.size,(0,0,0,0)); d=ImageDraw.Draw(sh)
for y,n,x,s,fl in items:
    w=SP[n].width*s; d.ellipse([x-w*0.5-w*0.12,y-w*0.16,x+w*0.38,y+w*0.16],fill=(20,36,14,95))
C.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
for y,n,x,s,fl in sorted(items):
    im=SP[n]; im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
    if fl: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    C.alpha_composite(im,(int(x-im.width/2),int(y-im.height*0.94)))
C=IE.Color(C.convert('RGB')).enhance(1.06)
C.save('bg_canvas.png'); D=C.copy(); dd=ImageDraw.Draw(D); cx,cy,a=1377,1883,850; dd.polygon([(cx,cy-a/2),(cx+a,cy),(cx,cy+a/2),(cx-a,cy)],outline=(255,255,0),width=6); D.resize((680,960)).save('/tmp/canvas.jpg',quality=85); print(C.size,len(items))
