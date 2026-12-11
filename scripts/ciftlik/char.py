import sys, re
from PIL import Image
R='/home/claude/2miz/'
src=open(R+'src/lib/avatarArt.ts').read()+open(R+'src/lib/avatarAssets.ts').read()+open(R+'src/components/ArtAvatar.tsx').read()
m=re.search(r"HEAD_BOX\s*=\s*\{\s*x:\s*([\d.]+),\s*y:\s*([\d.]+),\s*w:\s*([\d.]+)",src); HB=tuple(map(float,m.groups()))
S=12
BODY_H=32; HEAD_W=31; HEAD_H=HEAD_W*200/280; NECK=5.6
def tint(name,color):
    m=Image.open(R+f'assets/avatar/{name}.webp').convert('RGBA'); c=Image.new('RGBA',m.size,color); c.putalpha(m.getchannel('A'))
    try: r=Image.open(R+f'assets/avatar/{name}_r.webp').convert('RGBA'); c=Image.alpha_composite(c,r)
    except Exception: pass
    return c
def head(layers):
    cv=Image.new('RGBA',(600,573),(0,0,0,0))
    for n,col in layers:
        im=tint(n,col) if col else Image.open(R+f'assets/avatar/{n}.webp').convert('RGBA')
        cv=Image.alpha_composite(cv,im)
    size=HEAD_W*1.15; sc=size/HB[2]
    box=cv.crop((int(HB[0]),int(HB[1]),int(HB[0]+HB[2]),int(HB[1]+HB[2])))
    return box.resize((round(size*S),round(size*S)),Image.LANCZOS), size
def render(layers, body, ratio, hat, scarf, hatP, scarfP):
    total=BODY_H+HEAD_H-NECK; W=60; PAD=30
    cv=Image.new('RGBA',(W*S,int((total+PAD)*S)),(150,178,90,255)); oy=PAD
    def put(im,cx,top,w,h):
        im=im.resize((round(w*S),round(h*S)),Image.LANCZOS); cv.alpha_composite(im,(round((cx-w/2)*S),round((top+oy)*S)))
    b=Image.open(R+f'assets/farm/{body}.webp').convert('RGBA'); bw=BODY_H/ratio
    put(b,30,total-BODY_H,bw,BODY_H)
    if scarf:
        s=Image.open(R+f'assets/farm/{scarf}.webp').convert('RGBA'); w=HEAD_W*scarfP[0]; h=w*s.height/s.width
        put(s,30+scarfP[2],scarfP[1],w,h)
    hd,size=head(layers); cv.alpha_composite(hd,(round((30-size/2)*S),round((-HEAD_W*0.12+oy)*S)))
    if hat:
        t=Image.open(R+f'assets/farm/{hat}.webp').convert('RGBA'); w=HEAD_W*hatP[0]; h=w*t.height/t.width
        put(t,30+hatP[2],hatP[1]-h,w,h)   # hatP[1] = şapkanın ALT kenarı
    return cv
