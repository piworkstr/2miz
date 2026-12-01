"""Katmanlardaki artık çizgileri (omuz, boyun, kulak, baş çevresi) temizler. Maske ve _r aynı alfayla kesilir."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage as ni
A='/home/claude/usdaily/assets/avatar/'
yy,xx=np.mgrid[0:573,0:600]
def comps(keep, rule):
    lab,k=ni.label(keep>20,structure=np.ones((3,3)))
    if k==0: return keep
    sz=ni.sum(keep>20,lab,range(1,k+1)); com=ni.center_of_mass(keep>20,lab,range(1,k+1)); big=int(np.argmax(sz))
    ok=np.zeros(k+1,bool)
    for i in range(k): ok[i+1]= (i==big) or rule(com[i][1],com[i][0],sz[i])
    return keep*ok[lab]
def thin(a,r=3):
    m=a>20; o=ni.binary_opening(m,iterations=r); g=ni.binary_dilation(o,iterations=r+2)
    return a*(g&m)
BOX={'s_biyik':(215,280,385,345),'s_pala':(205,280,395,350),'s_keci':(228,280,372,392)}
YMAX={'s_ince':392,'s_kirli':392,'s_kisa':394,'s_sakal':425,'s_uzun':440}
def clean(n,a):
    a=a.astype(float)
    if n in BOX:
        x0,y0,x1,y1=BOX[n]; a*= (xx>=x0)&(xx<=x1)&(yy>=y0)&(yy<=y1)
        if n=='s_keci': a*= ~((yy>350)&(abs(xx-300)>58))
        return comps(a,lambda x,y,s: s>150)
    if n in YMAX:
        a*= (yy<=YMAX[n])&(yy>=190)&~((yy>398)&(abs(xx-300)>(105 if n=='s_uzun' else 60)))&~(((xx<172)|(xx>428))&(yy<300))
        a*= ~((yy>392)&(a<150))
        return comps(a,lambda x,y,s: 215<x<385 and s>40)
    if n.startswith('k_') and n!='k_basortu':
        a*= yy<=340
        if n!='k_bandana': a*= ~(((xx<195)|(xx>405))&(yy>(295 if n=='k_kova' else 245)))
        a=thin(a)
        return comps(a,lambda x,y,s: y<200 and s>60)
    if n.startswith('g_'):
        a*= yy<=320; return a
    if n=='a_kupe':
        a*= (yy>=255)&(yy<=370)&((xx<200)|(xx>400)); return comps(a,lambda x,y,s: s>800)
    if n=='a_kulaklik':
        a*= yy<=345; return comps(a,lambda x,y,s: False)
    return a
if __name__=='__main__':
    for f in sorted(os.listdir(A)):
        n=f[:-5]
        if n.endswith('_r') or n[0] not in 'skga': continue
        im=Image.open(A+f).convert('RGBA'); arr=np.array(im); a0=arr[...,3]
        a1=clean(n,a0)
        rp0=A+n+'_r.webp'
        if n=='k_sapka':
            R=np.array(Image.open(rp0).convert('RGBA')).astype(int)
            lt=(R[...,3]>70)&(R[...,:3].min(-1)>170)&(yy>150)
            a1=comps(a1*~ni.binary_dilation(lt,iterations=2),lambda x,y,s: False)
        if os.path.exists(rp0) and n not in ('k_basortu','s_kirli','k_sapka'):
            R=np.array(Image.open(rp0).convert('RGBA')).astype(int); r_,g_,b_,ra=[R[...,i] for i in range(4)]
            skin=(ra>90)&(r_>185)&(r_-g_>18)&(r_-g_<95)&(g_-b_>8)&(g_>115)&(b_>70)
            skin=ni.binary_dilation(ni.binary_opening(skin,iterations=1),iterations=2)&(ra>40)
            a1=a1*~skin

        if (a1==a0).all(): continue
        k=(a1>0)
        arr[...,3]=np.where(k,a0,0); Image.fromarray(arr).save(A+f,'WEBP',lossless=True) if False else Image.fromarray(arr).save(A+f,'WEBP',quality=90,method=6)
        rp=A+n+'_r.webp'
        if os.path.exists(rp):
            r=np.array(Image.open(rp).convert('RGBA')); r[...,3]=np.where(k,r[...,3],0); Image.fromarray(r).save(rp,'WEBP',quality=90,method=6)
        print(n,int((a0>20).sum()),'->',int((arr[...,3]>20).sum()))
