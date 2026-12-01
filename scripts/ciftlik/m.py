import numpy as np, json, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ni
U='/home/claude/usdaily/'
def key(im):
    a=np.array(im.convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    mag=np.minimum(r,b)-g   # magenta/pembe: r ve b yüksek, g düşük
    pink=(r-g>35)&(b-g>12)
    lab,k=ni.label(pink); edge=set(lab[0,:])|set(lab[-1,:])|set(lab[:,0])|set(lab[:,-1]); edge.discard(0)
    bgm=np.isin(lab,list(edge)); bgm=ni.binary_dilation(bgm,iterations=1)
    al=~bgm & ~ni.binary_dilation((r>190)&(g<110)&(b>110)&(r-g>110),iterations=2)
    lab,k=ni.label(al)
    if k:
        sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[i+1 for i in range(k) if sz[i]>2000])
    al=ni.gaussian_filter(al.astype(float),1.0); al=np.clip((al-0.45)*4,0,1)
    out=np.dstack([a,al*255]).astype(np.uint8); return Image.fromarray(out)
sh=Image.open('sheet1.png'); CW,CH=sh.width//4,sh.height//2
names=['house','soil','wheat','dirt','cobble','barn','coop','oak']; SP={}
for i,n in enumerate(names):
    c=key(sh.crop(((i%4)*CW,(i//4)*CH,(i%4+1)*CW,(i//4+1)*CH))); SP[n]=c.crop(c.getbbox()); SP[n].save(f'mock/{n}.png'); print(n,SP[n].size)
