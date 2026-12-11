# Güz ve bahar varyasyonları: asıl çizimden otomatik (kredi gerekmez). Ölçü ve hiza aynıdır.
#  guz: yapraklar sarı-turuncu-kızıl tonlara döner, taban otu kurur.  bahar: ağaçlarda pembe-beyaz çiçek, taze açık yeşil.
import re, os, json, sys
import numpy as np, cv2
from PIL import Image
R='/home/claude/2miz/'; A=R+'assets/farm/'
farm=open(R+'src/lib/farm.ts').read()
decor=sorted(set(re.findall(r"sp: '([a-z_0-9]+)'",farm)))
trees=re.findall(r"^  ([a-z_0-9]+): \{ name: '[^']*', fruit",farm,re.M)
wild=sorted(set(re.findall(r"art: '(y_[a-z]+)'",farm)))
names=[n for n in dict.fromkeys(decor+trees+wild+['tree','posta','pazar','sepet','degirmen','house','barn','kumes','inekahiri','agil','keciagili','kovan']) if os.path.exists(A+n+'.webp') and not n.startswith('k_')]
FRUIT=set(trees); TREE=FRUIT|{'tree','y_mese','y_hus','y_sogut','sus_sogut','sus_agac'}; EVER={'sus_cam','zeytin'}
def load(n):
    im=np.array(Image.open(A+n+'.webp').convert('RGBA')); return im
def greens(im):
    hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_RGB2HSV).astype(np.float32); H,S,V=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
    return hsv,(H>48)&(H<165)&(S>0.16)&(im[...,3]>110)
def noise(h,w,sig,seed):
    r=np.random.default_rng(seed).random((h,w)).astype(np.float32); r=cv2.GaussianBlur(r,(0,0),sig); return (r-r.min())/(np.ptp(r)+1e-6)
def guz(im,n,k=None):
    h,w=im.shape[:2]; hsv,g=greens(im); nz=noise(h,w,max(3,w*0.06),len(n)*7+3)
    k=(0 if n in EVER else 0.92 if n in TREE else 0.4) if k is None else k
    target=(18+40*nz)/2                                   # 18°..58°: kızıl-turuncu-sarı (OpenCV H = derece/2)
    mix=g*k
    hsv[...,0]=hsv[...,0]*(1-mix)+target*mix
    hsv[...,1]=np.clip(hsv[...,1]*(1+0.25*mix),0,255); hsv[...,2]=np.clip(hsv[...,2]*(1+0.06*mix),0,255)
    out=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2RGB); return np.dstack([out,im[...,3]])
def bahar(im,n):
    h,w=im.shape[:2]; hsv,g=greens(im)
    hsv[...,2]=np.clip(hsv[...,2]*(1+0.07*g),0,255); hsv[...,0]=hsv[...,0]-3*g*(hsv[...,0]>35)
    rgb=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2RGB).copy()
    if n in TREE and n not in EVER:
        rng=np.random.default_rng(len(n)*13+1); ys,xs=np.where(g & (np.arange(h)[:,None]<h*0.72))
        cnt=int(len(ys)*(0.0016 if n in FRUIT else 0.0028)); r=max(2,int(w*0.011))
        for j in rng.choice(len(ys),min(cnt,len(ys)),replace=False):
            col=(255,214,228) if rng.random()<0.6 else (255,250,246)
            cv2.circle(rgb,(int(xs[j]),int(ys[j])),r,col,-1,cv2.LINE_AA); cv2.circle(rgb,(int(xs[j]),int(ys[j])),max(1,r//3),(246,196,96),-1,cv2.LINE_AA)
    return np.dstack([rgb,im[...,3]])
if __name__=='__main__':
    G=[]
    for n in names:
        im=load(n)
        _,gm=greens(im); frac=gm.sum()/max(1,(im[...,3]>110).sum())
        if frac>0.2 and n not in EVER: Image.fromarray(guz(im,n)).save(A+f'guz_{n}.webp',quality=86,method=4); G.append(n)
        if n in TREE: Image.fromarray(bahar(im,n)).save(A+f'bahar_{n}.webp',quality=86,method=4)
    # güz manzarası: orman (dokulu yerler) güz renklerine, çayır hafifçe kurumuş yeşile
    bg=np.array(Image.open(A+'manzara.webp').convert('RGBA'))
    gray=cv2.cvtColor(bg[...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32)
    var=cv2.GaussianBlur((gray-cv2.GaussianBlur(gray,(0,0),6))**2,(0,0),14); tex=np.clip((var-70)/220,0,1)
    hsv,g=greens(bg); nz=noise(*bg.shape[:2],60,5)*0.6+noise(*bg.shape[:2],14,9)*0.4
    mix=g*(0.10+0.80*tex)
    hsv[...,0]=hsv[...,0]*(1-mix)+((16+44*nz)/2)*mix; hsv[...,1]=np.clip(hsv[...,1]*(1+0.2*mix),0,255)
    Image.fromarray(cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2RGB)).save(A+'guz_manzara.webp',quality=86,method=5)
    json.dump({'guz':G,'bahar':[n for n in names if n in TREE]},open('mevsim_meta.json','w')); print(len(names))
