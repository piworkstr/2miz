# Kış Şenliği ışıkları: karlı (kis_) çizimin üstüne renkli ampul dizileri eklenir; yeni çizim/kredi gerekmez.
# Aynı ölçü ve hizayla "sen_<ad>.webp" yazılır; oyun yalnız şenlik süresince kis_ yerine bunu gösterir (kayıt değişmez).
import numpy as np, cv2, json
from PIL import Image
A='/home/claude/2miz/assets/farm/'
TREES=['elma','kiraz','armut','zeytin','avokado','kakao','limon','findik','tree','sus_cam','sus_sogut','y_mese','y_hus','y_cali','sus_gulcali','sus_kalpcali']
COL=[(255,214,120),(235,70,60),(255,214,120),(80,190,110),(255,214,120),(90,150,240)]
def lights(n):
    im=np.array(Image.open(A+'kis_'+n+'.webp').convert('RGBA')); h,w=im.shape[:2]
    m=im[...,3]>150
    ys,xs=np.where(m); y0,y1=ys.min(),ys.max(); H=y1-y0
    core=np.zeros((h,w,3),np.float32); glow=np.zeros((h,w,3),np.float32); wire=np.zeros((h,w),np.uint8)
    r=max(3,round(w/80)); k=0
    for gi,fy in enumerate([0.17,0.31,0.45,0.58]):
        yy=int(y0+H*fy); row=np.where(m[yy])[0]
        if len(row)<w*0.25: continue
        xl,xr=row.min(),row.max(); span=xr-xl
        tilt=(1 if gi%2==0 else -1)*H*0.035
        nb=max(5,int(span/(w/11)))
        pts=[]
        for t in np.linspace(0.07,0.93,nb):
            x=int(xl+span*t); y=int(yy+tilt*(t-0.5)*2+np.sin(np.pi*t)*H*0.045)
            if 0<=y<h and m[y,x]: pts.append((x,y))
        for a,b in zip(pts,pts[1:]): cv2.line(wire,a,b,255,1,cv2.LINE_AA)
        for (x,y) in pts:
            c=COL[k%len(COL)]; k+=1
            cv2.circle(glow,(x,y),int(r*2.6),c,-1,cv2.LINE_AA)
            cv2.circle(core,(x,y),r,c,-1,cv2.LINE_AA)
            cv2.circle(core,(x-r//3,y-r//3),max(1,r//2),(255,250,235),-1,cv2.LINE_AA)
    glow=cv2.GaussianBlur(glow,(0,0),r*1.6)
    rgb=im[...,:3].astype(np.float32)
    wa=(wire.astype(np.float32)/255*0.45)[...,None]; rgb=rgb*(1-wa)+np.array([40,60,40],np.float32)*wa
    rgb=np.clip(rgb+glow*0.55,0,255)
    ca=(core.max(axis=2)>0)[...,None]; rgb=np.where(ca,core,rgb)
    out=np.dstack([np.clip(rgb,0,255).astype(np.uint8),im[...,3]])
    Image.fromarray(out).save(A+'sen_'+n+'.webp',quality=90,method=4)
    return k
if __name__=='__main__':
    meta={n:lights(n) for n in TREES}
    json.dump(meta,open('senlik_meta.json','w')); print(meta)
    W=Image.new('RGB',(6*260,3*270),(222,230,238))
    for i,n in enumerate(TREES):
        im=Image.open(A+'sen_'+n+'.webp'); im.thumbnail((250,260)); W.paste(im,((i%6)*260+5,(i//6)*270+5),im)
    W.save('prev_senlik.jpg',quality=88)
