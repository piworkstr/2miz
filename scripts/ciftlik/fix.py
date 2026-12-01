import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ni
# pembe duvarlı binalarda anahtarlamanın yediği kenarları geri getir
import cut
sh=Image.open('sheets/w2.png'); CW,CH=sh.width//4,sh.height//2
for n,i in [('tatli',2),('sekerci',5)]:
    c=sh.crop(((i%4)*CW,(i//4)*CH,(i%4+1)*CW,(i//4+1)*CH)); a,al=cut.key(c)
    al2=ni.binary_closing(np.pad(al,40),iterations=16)[40:-40,40:-40]
    # yalnız açık pembe (duvar) olan yerleri geri al; koyu/doygun arka plan pembesi gelmesin
    r,g,b=a[...,0],a[...,1],a[...,2]; wall=(g>120)|(r<150)
    al=al|(al2&wall); al=ni.binary_opening(al,iterations=1)
    lab,k=ni.label(al); sz=ni.sum(al,lab,range(1,k+1)); al=lab==(np.argmax(sz)+1)
    a=cut.despill(a,al); out=Image.fromarray(np.dstack([a,cut.soft(al)*255]).astype(np.uint8)); out=out.crop(out.getbbox()); out.save(f'out/{n}.png'); print(n,out.size)
BOX={'meyvesuyu':[(212,48,356,144)],'tatli':[(120,98,262,208)],'cikolataci':[(130,100,262,204)],'dondurmaci':[(58,102,206,212),(216,196,304,280)],'kahveci':[(232,86,380,200)]}
for n,bs in BOX.items():
    im=Image.open(f'out/{n}.png'); a=np.array(im); rgb=a[...,:3].copy()
    for x0,y0,x1,y1 in bs:
        sub=rgb[y0:y1,x0:x1]; L=sub.astype(float)@[0.299,0.587,0.114]
        bright=np.percentile(L,75); m=(L<bright*0.74).astype(np.uint8)
        # çerçeveyi koru: kutu kenarına değen koyu bileşenleri çıkar
        lab,k=ni.label(m); edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); m=(m>0)&~np.isin(lab,list(edge-{0}))
        m=ni.binary_dilation(m,iterations=2).astype(np.uint8)*255
        rgb[y0:y1,x0:x1]=cv2.inpaint(np.ascontiguousarray(sub),m,5,cv2.INPAINT_TELEA)
    a[...,:3]=rgb; Image.fromarray(a).save(f'out/{n}.png')
