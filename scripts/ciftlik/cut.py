"""Pafta -> parça. Kullanım: cut.py sheet.png ad1,ad2,...(8 ad; '-' atla) [crop]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni
NEAR=42
def key(im):
    a=np.array(im.convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    pink=((r-g>80)&(b-g>25))|((r-g>28)&(b-g>14)&(a.max(-1)<165)&(r>b*0.95))
    lab,k=ni.label(pink); edge=set(lab[0,:])|set(lab[-1,:])|set(lab[:,0])|set(lab[:,-1]); edge.discard(0)
    bgm=ni.binary_dilation(np.isin(lab,list(edge)),iterations=1)
    bgc=np.median(np.concatenate([a[:12,:12].reshape(-1,3),a[:12,-12:].reshape(-1,3),a[-12:,:12].reshape(-1,3)]),0)
    near=(np.abs(a-bgc).sum(-1)<NEAR)
    near=ni.binary_opening(near,iterations=2)
    al=~bgm & ~ni.binary_dilation(near,iterations=2)
    lab,k=ni.label(al)
    if k:
        sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[i+1 for i in range(k) if sz[i]>350])
    return a,al
def soft(al): 
    s=ni.gaussian_filter(al.astype(float),1.0); return np.clip((s-0.45)*4,0,1)
def despill(a,al):
    # kenarda kalan pembe yansımayı azalt
    r,g,b=a[...,0],a[...,1],a[...,2]; edge=al&~ni.binary_erosion(al,iterations=3)
    sp=edge&(r-g>25)&(b-g>5)
    m=(r+g)/2; a[...,2]=np.where(sp,np.minimum(b,g*1.05),b); a[...,0]=np.where(sp,np.minimum(r,g*1.25+20),r); return a
if __name__=='__main__':
    sh=Image.open(sys.argv[1]); names=sys.argv[2].split(','); mode=sys.argv[3] if len(sys.argv)>3 else ''
    cols=int(sys.argv[4]) if len(sys.argv)>4 else 4; rows=(len(names)+cols-1)//cols
    CW,CH=sh.width//cols,sh.height//rows
    for i,n in enumerate(names):
        if n=='-': continue
        NEAR=42 if n.rstrip('!') in ('sus_gulcali','sus_kalpheykel','sus_cicekbahce','tatli','sekerci','lale','cardak','house','dondurmaci','sus_piknikortu','sus_elarabasi','planter','cicekci','posta','gul','body_f0','body_f1','body_f2','body_m0','body_m1','body_m2','elmas','kalpaltin','cilek','domates') else 95
        c=sh.crop(((i%cols)*CW,(i//cols)*CH,(i%cols+1)*CW,(i//cols+1)*CH)); a,al=key(c)
        if mode=='crop' or n.endswith('!'):
            n=n.rstrip('!')
            r,g,b=a[...,0],a[...,1],a[...,2]; mx=a.max(-1); mn=a.min(-1)
            soil=(mx<128)&(r>=g-6)&(g>=b-6)&(mx-mn<70)&~((g>r+8))
            soil=ni.binary_opening(soil,iterations=1)
            al=al&~soil
            lab,k=ni.label(al)
            if k:
                sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[j+1 for j in range(k) if sz[j]>60])
            al=ni.binary_dilation(ni.binary_opening(al,iterations=2),iterations=2)&al
        if n in ('elmas','kalpaltin'):
            lab,k=ni.label(al); sz=ni.sum(al,lab,range(1,k+1)); al=lab==(np.argmax(sz)+1)
        a=despill(a,al)
        if n in ('yulaf','sera','sekerkamisi','sprout','young','lavanta'):
            r,g,b=a[...,0],a[...,1],a[...,2]; sp=(r-g>22)&(b-g>-8)&(b>g*0.8)
            a[...,0]=np.where(sp,g*1.12+8,r); a[...,2]=np.where(sp,g*0.78,b)
        out=Image.fromarray(np.dstack([a,soft(al)*255]).astype(np.uint8)); out=out.crop(out.getbbox()); out.save(f'out/{n}.png'); print(n,out.size)
