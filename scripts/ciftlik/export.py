import os, glob, json, numpy as np, sys
from PIL import Image, ImageEnhance as IE, ImageDraw
sys.path.insert(0,'mock')
U='/home/claude/usdaily/assets/farm/'
SKIP={'soil_raw','dirt_raw','cobble_raw','cit_raw','duvar_raw'}
meta={}
def boost(im,c=1.12):
    a=im.getchannel('A'); x=np.array(im.convert('RGB')).astype(float); x[...,0]*=0.965; x[...,2]*=0.93
    r=IE.Color(Image.fromarray(np.clip(x,0,255).astype(np.uint8))).enhance(c).convert('RGBA'); r.putalpha(a); return r
for f in sorted(glob.glob('out/*.png')):
    n=os.path.basename(f)[:-4]
    if n in SKIP: continue
    im=boost(Image.open(f).convert('RGBA'))
    if n.startswith('body_'): k=300/im.height
    elif n in ('elmas','kalpaltin'): k=160/im.width
    elif n in ('tavuk','koyun','inek','keci','ari','dog'): k=260/im.width
    elif n.startswith('z_'): k=200/im.width
    else: k=min(1,520/im.width)
    im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
    im.save(U+n+'.webp',quality=90,method=4); meta[n]=(im.width,im.height)
# zemin dokuları: tam eşkenar dörtgen (256x128)
def coef(dst,src):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]); A.append([0,0,0,x,y,1,-v*x,-v*y]); B+=[u,v]
    return np.linalg.solve(np.array(A,float),np.array(B,float))
def topface(sp):
    a=np.array(sp.getchannel('A'))>128; ys,xs=np.nonzero(a)
    y0=ys.min(); T=(xs[ys==y0].mean(),y0)
    x0=xs.min(); col=ys[xs<=x0+3]; L=(x0,col.min()); th=col.max()-col.min()
    x1=xs.max(); col=ys[xs>=x1-3]; R=(x1,col.min())
    y1=ys.max(); Bm=(xs[ys==y1].mean(),y1-th); return T,R,Bm,L
def tile(name,inset,out,bright=1.0,sat=1.1):
    sp=Image.open(f'out/{name}.png'); q=topface(sp); cx=sum(p[0] for p in q)/4; cy=sum(p[1] for p in q)/4
    T,R,Bm,L=[(cx+(p[0]-cx)*inset,cy+(p[1]-cy)*inset) for p in q]; w,h=768,384
    dst=[(w/2,0),(w,h/2),(w/2,h),(0,h/2)]
    im=sp.convert('RGB').transform((w,h),Image.PERSPECTIVE,coef(dst,[T,R,Bm,L]),Image.BICUBIC)
    im=IE.Brightness(IE.Color(im).enhance(sat)).enhance(bright)
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).polygon(dst,fill=255)
    im=im.resize((256,128),Image.LANCZOS).convert('RGBA'); im.putalpha(m.resize((256,128),Image.LANCZOS)); im.save(U+out+'.webp',quality=92,method=4); meta[out]=(256,128)
tile('soil_raw',0.84,'soil',1.22,0.85); tile('cobble_raw',0.8,'yol_tas'); tile('dirt_raw',0.8,'yol_toprak')
# manzara
import sys
if '--bg' not in sys.argv: json.dump(meta,open('meta.json','w'),indent=0); print(len(meta)); sys.exit()
bg=Image.open('sheets/bg2.png').convert('RGB'); bg=IE.Color(bg).enhance(1.12); bg.save(U+'manzara.webp',quality=84,method=6); meta['manzara']=bg.size
json.dump(meta,open('meta.json','w'),indent=0); print(len(meta), sum(os.path.getsize(U+k+'.webp') for k in meta)//1024,'KB')
