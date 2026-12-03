"""Ekinlere özel 'genç bitki' paftaları -> assets/farm/g_<ekin>.webp (olgun ekinle aynı taban genişliği)."""
import numpy as np, json
from PIL import Image, ImageEnhance as IE
from scipy import ndimage as ni
import cut
cut.NEAR=95
U='/home/claude/usdaily/assets/farm/'
SH={'g1':['bugday','havuc','domates','misir','gul','cilek','aycicegi','kabak'],
    'g2':['pamuk','patates','sogan','kavun','karpuz','sekerkamisi','yulaf','kahve'],
    'g3':['nane','lale','lavanta','vanilya','-','-','AY','-']}
def boost(im,c=1.12):
    a=im.getchannel('A'); x=np.array(im.convert('RGB')).astype(float); x[...,0]*=0.965; x[...,2]*=0.93
    r=IE.Color(Image.fromarray(np.clip(x,0,255).astype(np.uint8))).enhance(c).convert('RGBA'); r.putalpha(a); return r
meta={}
for sh,names in SH.items():
    im=Image.open(f'sheets/{sh}.png'); CW,CH=im.width//4,im.height//2
    for i,n in enumerate(names):
        if n=='-': continue
        c=im.crop(((i%4)*CW,(i//4)*CH,(i%4+1)*CW,(i//4+1)*CH)); a,al=cut.key(c)
        r,g,b=a[...,0],a[...,1],a[...,2]
        al&=~((r-g>38)&(b-g>8))            # pembe zemin döşemesi (pafta 2)
        if n=='AY':
            mx=a.max(-1); mn=a.min(-1); soil=(mx<128)&(r>=g-6)&(g>=b-6)&(mx-mn<70)&~(g>r+8)
            # toprak yalnız alt yarıda silinir (çiçeklerin kahverengi göbeği kalsın)
            H=al.shape[0]; ys=np.nonzero(al.any(1))[0]; cutY=ys.min()+(ys.max()-ys.min())*0.62
            soil[:int(cutY)]=False; al&=~ni.binary_opening(soil,iterations=1)
        lab,k=ni.label(al)
        if k:
            sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[j+1 for j in range(k) if sz[j]>90])
        a=cut.despill(a,al)
        sp=al&(r-g>18)&(b-g>-6)&(b>g*0.82)  # kalan pembe yansıma
        a[...,0]=np.where(sp,g*1.1+6,a[...,0]); a[...,2]=np.where(sp,g*0.78,a[...,2])
        out=Image.fromarray(np.dstack([a,cut.soft(al)*255]).astype(np.uint8)); out=boost(out.crop(out.getbbox()))
        ref=Image.open(U+('aycicegi' if n=='AY' else n)+'.webp'); W=ref.width if n=='AY' else round(ref.width*0.96)
        out=out.resize((W,round(out.height*W/out.width)),Image.LANCZOS)
        name='aycicegi_yeni' if n=='AY' else 'g_'+n
        out.save(f'/tmp/mk/{name}.png'); meta[name]=round(out.height/out.width,4)
        if n!='AY': out.save(f'{U}g_{n}.webp',quality=86,method=4)
json.dump(meta,open('genc_meta.json','w')); print(meta)
