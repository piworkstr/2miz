"""Göz katmanlarından iris maskesi çıkarır: <ad>_i.webp (beyaz maske, tintColor) + <ad>_i_r.webp (gölge/parlama)."""
import os, sys, glob, colorsys, numpy as np
from PIL import Image
from scipy import ndimage as ni
A='/home/claude/usdaily/assets/avatar/'
def iris(n):
    im=np.array(Image.open(A+n+'.webp').convert('RGBA')).astype(float)/255
    r,g,b,a=[im[...,i] for i in range(4)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b)
    s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    yy,xx=np.mgrid[0:573,0:600]
    m=(a>0.6)&(s>0.28)&(mx>0.27)&(mx<0.9)&(yy>212)&(yy<295)
    m0=ni.binary_opening(m,iterations=2); m=ni.binary_opening(m,iterations=4)
    lab,k=ni.label(m)
    if k==0: return None
    sz=ni.sum(m,lab,range(1,k+1)); out=np.zeros_like(m)
    for i in np.argsort(sz)[::-1][:5]:
        if sz[i]<170: continue
        c=lab==i+1; ys,xs=np.nonzero(c); h=ys.max()-ys.min()+1; w=xs.max()-xs.min()+1
        if w>2.1*h or h<11 or sz[i]/(w*h)<0.46: continue   # kaş / kirpik / kapalı göz
        from scipy.spatial import ConvexHull
        from PIL import ImageDraw
        pts=np.c_[xs,ys]; hull=pts[ConvexHull(pts).vertices]
        pm=Image.new('L',(600,573),0); ImageDraw.Draw(pm).polygon([tuple(map(int,q)) for q in hull],fill=255)
        out|=ni.binary_dilation(np.array(pm)>0,iterations=3)
    if out.sum()<400: return None
    out&=a>0.5
    L=0.299*r+0.587*g+0.114*b
    if n in ('f_hasta','f_heyecanli','f_ozledim'): return None
    ref=np.percentile(L[m0&out],70)
    soft=ni.gaussian_filter(out.astype(float),0.8)
    mask=np.zeros((573,600,4),np.uint8); mask[...,:3]=255; mask[...,3]=(soft*255).astype(np.uint8)
    d=np.clip(1-L/ref,0,1)**1.25; w_=np.clip((L-ref)/(1-ref),0,1); hi=(s<0.2)&(mx>0.75)
    res=np.zeros((573,600,4),np.uint8)
    al=np.where(hi,1.0,np.where(L<ref,d,w_*0.5))*soft
    res[...,:3]=np.where((hi|(L>=ref))[...,None],255,0); res[...,3]=(al*255).astype(np.uint8)
    return mask,res
if __name__=='__main__':
    names=[os.path.basename(f)[:-5] for f in sorted(glob.glob(A+'[ef]_*.webp')) if not os.path.basename(f)[:-5].endswith(('_i','_i_r','_r'))]
    done=[]
    for n in names:
        r=iris(n)
        if r is None: print('yok',n); continue
        Image.fromarray(r[0]).save(A+n+'_i.webp','WEBP',quality=90,method=6); Image.fromarray(r[1]).save(A+n+'_i_r.webp','WEBP',quality=90,method=6); done.append(n)
    print(done)
