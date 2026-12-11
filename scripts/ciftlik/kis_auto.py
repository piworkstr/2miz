# Mevsim varyasyonu (kış): mevcut çizimden otomatik üretilir; yeni çizim/kredi gerekmez.
#  1) tabandaki yeşil zemin parçası kara döner, 2) üstte kalan kenarlara kar birikir, 3) yapraklar hafif kırağılanır.
# Aynı ölçü ve aynı hizayla "kis_<ad>.webp" yazılır; oyun, şenlikte asıl çizimin yerine bunu çizer (kayıt değişmez).
import re, sys, os, json
import numpy as np, cv2
from PIL import Image
R='/home/claude/2miz/'; A=R+'assets/farm/'
farm=open(R+'src/lib/farm.ts').read()
decor=sorted(set(re.findall(r"sp: '([a-z_0-9]+)'",farm)))
trees=re.findall(r"^  ([a-z_0-9]+): \{ name: '[^']*', fruit",farm,re.M)
wild=sorted(set(re.findall(r"art: '(y_[a-z]+)'",farm)))
KEEP={'house','barn','kumes','inekahiri','agil','keciagili','kovan','manzara'}
names=[n for n in dict.fromkeys(decor+trees+wild+['tree','posta','pazar','sepet','degirmen','yol_tas']) if os.path.exists(A+n+'.webp') and not n.startswith('k_') and n not in KEEP]
FRUIT=set(trees)
rng=np.random.default_rng(7)
PRE='kis_'
def winter(n):
    im=np.array(Image.open(A+n+'.webp').convert('RGBA')); h,w=im.shape[:2]
    al=im[...,3].astype(np.float32); m=al>110
    hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_RGB2HSV).astype(np.float32); H,Sa,V=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
    rgb=im[...,:3].astype(np.float32); lum=V
    tree=n in FRUIT or n in ('tree','y_mese','y_hus','y_sogut','sus_cam','sus_sogut','sus_agac')
    green=(H>48)&(H<165)&(Sa>0.16)&m                    # sarı-yeşilden yeşile: çim, yaprak
    noise=cv2.GaussianBlur(rng.random((h,w)).astype(np.float32),(0,0),max(2,w*0.025)); noise=(noise-noise.min())/(np.ptp(noise)+1e-6)
    ys=np.where(m.any(1))[0]; y0,y1=ys[0],ys[-1]; yrel=np.clip((np.arange(h)[:,None]-y0)/max(1,y1-y0),0,1)*np.ones((1,w),np.float32)
    snowc=np.stack([236+14*lum,241+12*lum,250+5*lum],-1)*(0.80+0.2*lum[...,None])
    # 1) taban: alttaki yeşil zemin parçası kara döner (gölgeler mavimsi kalır)
    z=0.78 if tree else 0.56
    t=np.clip((yrel-z)/0.07,0,1)*green
    t=cv2.GaussianBlur(t.astype(np.float32),(0,0),1.2)*m
    rgb=rgb*(1-t[...,None]*0.94)+snowc*t[...,None]*0.94
    # 2) üstte kalan kenarlara kar birikintisi (kalınlığı yer yer değişir)
    T=max(4,int(round(h*0.05))); mm=m.astype(np.uint8); cap=np.zeros((h,w),np.float32)
    for k,wgt in ((T,1.0),(int(T*1.6),0.55)):
        up=np.zeros_like(mm); up[k:,:]=mm[:-k,:]
        cap=np.maximum(cap,((mm==1)&(up==0)).astype(np.float32)*wgt*(noise>(0.25 if wgt==1 else 0.55)))
    cap=np.clip(cv2.GaussianBlur(cap,(0,0),max(1.2,T*0.35))*1.9,0,1)*m
    # 3) ışık alan yüzeylere serpilmiş kar: çatı ve yaprak kümelerinin aydınlık üstleri
    lit=np.clip((lum-0.50)/0.28,0,1)*np.clip((0.72-yrel)/0.3,0,1)
    if tree: dust=lit*green*(0.34 if n in FRUIT else 0.62)*(0.5+0.5*noise)
    else: dust=lit*(Sa<0.5)*0.5*(0.4+0.6*noise)*m
    dust=cv2.GaussianBlur(dust.astype(np.float32),(0,0),1.0)
    if n in FRUIT: cap*=0.6
    s_=np.clip(np.maximum(cap,dust),0,1)
    under=np.clip(cv2.GaussianBlur(cap,(0,0),T*0.7)-cap,0,1)
    rgb=rgb*(1-under[...,None]*0.22)+np.array([150,170,205])*under[...,None]*0.22
    white=np.stack([246+0*lum,249+0*lum,255+0*lum],-1)
    rgb=rgb*(1-s_[...,None]*0.95)+white*s_[...,None]*0.95
    # 4) kalan yeşiller hafif soğur (kış ışığı); meyve, çiçek ve ahşap renkleri korunur
    g2=(green*(1-np.clip(t+s_,0,1)))[...,None]*(0.10 if n in FRUIT else 0.26)
    grey=np.stack([lum*225+12,lum*232+14,lum*228+16],-1)
    rgb=rgb*(1-g2)+grey*g2
    out=np.dstack([np.clip(rgb,0,255),al]).astype(np.uint8)
    Image.fromarray(out).save(A+PRE+n+'.webp',quality=88,method=4)
    return h/w
if __name__=='__main__':
    meta={n:round(winter(n),3) for n in names}
    json.dump(meta,open('kis_auto_meta.json','w')); print(len(meta),'çizim')
