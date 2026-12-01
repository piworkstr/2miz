import numpy as np, json, sys
from PIL import Image, ImageDraw, ImageFilter
U='/home/claude/usdaily/assets/farm/'
K=3; N=28; TW=64*K; TH=TW//2
OX=(N*TW)/2+TW*2; OY=TW*2.6; WW=int(N*TW+TW*4); WH=int(OY+N*TH+TW*5)
cen=lambda r,c:(OX+(c-r)*TW/2, OY+(c+r)*TH/2)
BGC=(1032.75,1412.25); BGW=1275; BW_,BH_=2040,2880   # manzarada (2720x1536) arazinin merkezi ve tam genişliği
kk=(N*TW)/BGW
def world(view=None):
    cx,cy=cen((N-1)/2,(N-1)/2)
    bg=Image.open(U+'manzara.webp').convert('RGBA'); bw,bh=int(BW_*kk),int(BH_*kk)
    x0,y0=int(cx-BGC[0]*kk),int(cy-BGC[1]*kk)
    W=Image.new('RGBA',(max(WW,x0+bw)+0,max(WH,y0+bh)),(150,190,220,255))
    off=(max(0,-x0),max(0,-y0)); W=Image.new('RGBA',(W.width+off[0],W.height+off[1]),(150,190,220,255))
    W.paste(bg.resize((bw,bh),Image.LANCZOS),(x0+off[0],y0+off[1])); return W,off
def spr(W,off,art,x,y,w,flip=False,op=1.0):
    im=Image.open(U+art+'.webp').convert('RGBA'); h=int(w*im.height/im.width); im=im.resize((int(w),h),Image.LANCZOS)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    W.alpha_composite(im,(int(x-w/2+off[0]),int(y-h+off[1])))
def shadow(W,off,x,y,w,op=70):
    L=Image.new('RGBA',W.size,(0,0,0,0)); ImageDraw.Draw(L).ellipse([x-w*0.5+off[0],y-w*0.2+off[1],x+w*0.5+off[0],y+w*0.2+off[1]],fill=(30,45,20,op)); W.alpha_composite(L.filter(ImageFilter.GaussianBlur(w*0.06)))
if __name__=='__main__':
    W,off=world(); d=ImageDraw.Draw(W)
    P=[cen(0,0),cen(0,N-1),cen(N-1,N-1),cen(N-1,0)]
    P=[(P[0][0],P[0][1]-TH/2),(P[1][0]+TW/2,P[1][1]),(P[2][0],P[2][1]+TH/2),(P[3][0]-TW/2,P[3][1])]
    d.polygon([(x+off[0],y+off[1]) for x,y in P],outline=(255,255,255,255),width=6)
    O=9; Q=[cen(O,O),cen(O,O+9),cen(O+9,O+9),cen(O+9,O)]
    Q=[(Q[0][0],Q[0][1]-TH/2),(Q[1][0]+TW/2,Q[1][1]),(Q[2][0],Q[2][1]+TH/2),(Q[3][0]-TW/2,Q[3][1])]
    d.polygon([(x+off[0],y+off[1]) for x,y in Q],outline=(255,230,0,255),width=6)
    W.convert('RGB').resize((W.width//5,W.height//5)).save('/tmp/simbg.jpg',quality=85); print(W.size,off)
