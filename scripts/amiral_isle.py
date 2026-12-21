# Amiral Battı varlıkları: ElevenLabs paftalarından (assets/kaynak/amiral) oyun dosyalarına (assets/amiral).
# Kullanım: python3 isle.py   (kaynaklar src/ altında)
import sys, numpy as np, cv2
sys.path.insert(0,'/home/claude/2miz/scripts/ciftlik'); import cut
from PIL import Image
from scipy import ndimage as ni
OUT='/home/claude/2miz/assets/amiral/'
import os; os.makedirs(OUT,exist_ok=True)

def ships(sheet,prefix):
    im=Image.open(sheet).convert('RGB'); cut.NEAR=60
    a,al=cut.key(im); a=cut.despill(a,al)
    # pembe gölgeyi de at: pembemsi her şey zemin
    r,g,b=a[...,0],a[...,1],a[...,2]
    pinkish=(r-g>35)&(b-g>10)&(r>g*1.35)
    al=al&~pinkish; al=ni.binary_opening(al,iterations=1)
    lab,k=ni.label(al); sz=ni.sum(al,lab,range(1,k+1))
    big=sorted([i+1 for i in range(k) if sz[i]>20000],key=lambda j:ni.center_of_mass(lab==j)[0])
    assert len(big)==4,len(big)
    boxes=[]
    for n,j in zip([4,3,2,1],big):
        m=ni.binary_fill_holes(ni.binary_closing(lab==j,iterations=3))
        ys,xs=np.where(m); bb=(xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3)
        rgba=np.dstack([a,cut.soft(m)*255]).astype(np.uint8)
        c=Image.fromarray(rgba).crop(bb); w=900 if n>1 else 600
        c=c.resize((w,round(c.height*w/c.width)),Image.LANCZOS); c.save(f'{OUT}{prefix}{n}.webp',quality=90,method=4)
        boxes.append((n,c.size)); 
    print(prefix,boxes)

def cover(src,name,box,w,q=84):
    im=Image.open(src).convert('RGB'); W,H=im.size
    c=im.crop((round(box[0]*W),round(box[1]*H),round(box[2]*W),round(box[3]*H)))
    c=c.resize((w,round(c.height*w/c.width)),Image.LANCZOS); c.save(OUT+name,quality=q,method=4); print(name,c.size,os.path.getsize(OUT+name)//1024,'KB')

def fx():
    im=cv2.cvtColor(cv2.imread('src/efekt.png'),cv2.COLOR_BGR2RGB).astype(np.float32)/255; H,W=im.shape[:2]
    lum=im.max(-1); S=256
    for row,name in [(0,'pat'),(1,'su')]:
        band=lum[:H//2] if row==0 else lum[H//2:]; y0=0 if row==0 else H//2
        ys=np.where(band.mean(1)>0.03)[0]; cy=y0+(ys.min()+ys.max())//2; half=min(W//12-4,(ys.max()-ys.min())//2+16)
        for k in range(6):
            cx=round((k+0.5)*W/6); c=im[cy-half:cy+half,cx-half:cx+half]; l=c.max(-1)
            yy,xx=np.mgrid[-1:1:c.shape[0]*1j,-1:1:c.shape[1]*1j]; rad=np.sqrt(xx*xx+yy*yy)
            feather=np.clip((0.98-rad)/0.22,0,1)
            if row==0: al=np.clip((l-0.06)/0.5,0,1)**0.8
            else: al=np.clip((l-0.16)/0.42,0,1)
            al=al*feather
            rgb=np.clip(c/np.maximum(l,0.25)[...,None]*np.maximum(l,0.25)[...,None]**0.7,0,1) if row==0 else np.clip(c*1.15+0.05,0,1)
            out=np.dstack([rgb,al]); out=cv2.resize((out*255).astype(np.uint8),(S,S),interpolation=cv2.INTER_AREA)
            Image.fromarray(out).save(f'{OUT}{name}{k+1}.webp',quality=86,method=4)
    print('fx ok')

if __name__=='__main__':
    ships('src/gemiler.png','gemi'); ships('src/enkaz.png','enkaz')
    cover('src/deniz.png','deniz.webp',(0.22,0,0.22+1536/2720,1),1024,82)
    cover('src/baslik.png','baslik.webp',(0,0.20,1,0.72),1400,84)
    cover('src/zafer.png','zafer.webp',(0.1,0,0.9,1),1500,84)
    cover('src/yenilgi.png','yenilgi.webp',(0.1,0,0.9,1),1500,84)
    fx()
    # önizleme
    P=Image.new('RGB',(1500,1100),(20,70,100)); y=10
    for pre in ['gemi','enkaz']:
        x=10
        for n in [4,3,2,1]:
            s=Image.open(f'{OUT}{pre}{n}.webp'); s.thumbnail((360,200)); P.paste(s,(x,y),s); x+=s.width+10
        y+=90
    x=10
    for name in ['pat','su']:
        for k in range(6):
            s=Image.open(f'{OUT}{name}{k+1}.webp').resize((120,120)); P.paste(s,(x,y),s); x+=122
    y+=130
    for n,wd in [('baslik',1480),('zafer',730),('yenilgi',730)]:
        s=Image.open(OUT+n+'.webp'); s.thumbnail((wd,420)); P.paste(s,(10 if n!='yenilgi' else 760,y)); 
        if n=='baslik': y+=s.height+10
    P.save('onizleme.jpg',quality=85)
