# Şenlik dışı kış binaları (ışıksız, çelenksiz): şenlik paftasından düzenlenerek çizdirildi (sheets/kis_sade.png).
# Her bina, şenlik çizimiyle (kis_<ad>.webp) aynı kutudan kesilir ve aynı ölçüye getirilir: hizası birebir aynıdır.
import numpy as np, cut
from PIL import Image
from scipy import ndimage as ni
A='/home/claude/2miz/assets/farm/'
NAMES=['house','barn','kumes','inekahiri','agil','keciagili','kovan']
old=Image.open('/home/claude/2miz/assets/kaynak/ciftlik/kis-binalar.jpg').convert('RGB'); new=Image.open('sheets/kis_sade.png').convert('RGB')
CW,CH=new.width//4,new.height//2
def big(al):
    lab,k=ni.label(al)
    if k>1:
        sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[j+1 for j in range(k) if sz[j]>sz.max()*0.02])
    return al
for i,n in enumerate(NAMES):
    box=((i%4)*CW,(i//4)*CH,(i%4+1)*CW,(i//4+1)*CH)
    cut.NEAR=95 if n!='house' else 42
    _,alo=cut.key(old.crop(box)); alo=big(alo)
    a,al=cut.key(new.crop(box)); al=big(al); a=cut.despill(a,al)
    ys,xs=np.where(cut.soft(alo)>0); bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    ys2,xs2=np.where(cut.soft(al)>0); bb2=(xs2.min(),ys2.min(),xs2.max()+1,ys2.max()+1)
    out=Image.fromarray(np.dstack([a,cut.soft(al)*255]).astype(np.uint8)).crop(bb)
    ref=Image.open(A+'kis_'+n+'.webp')
    print(n,'eski kutu',bb,'yeni kutu',bb2,'oran',round(out.width/out.height,3),round(ref.width/ref.height,3))
    out.resize(ref.size,Image.LANCZOS).save(A+'kisd_'+n+'.webp',quality=90,method=4)
W=Image.new('RGB',(7*300,620),(226,232,238))
for i,n in enumerate(NAMES):
    for j,p in enumerate(['kisd_','kis_']):
        im=Image.open(A+p+n+'.webp').convert('RGBA'); im.thumbnail((290,300)); W.paste(im,(i*300+5,j*310+5),im)
W.save('prev_sade.jpg',quality=86)
