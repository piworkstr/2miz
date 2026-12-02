"""Hayvan animasyon paftaları -> hizalı kareler. Her hayvanın bütün kareleri aynı tuvalde, ayak ortası aynı noktada durur."""
import sys, json, os, numpy as np
from PIL import Image, ImageEnhance as IE
from scipy import ndimage as ni
import cut
cut.NEAR=95
U='/home/claude/usdaily/assets/farm/anim/'; os.makedirs(U,exist_ok=True)
SHEETS={
 'a_tavuk':['tavuk.idle','tavuk.blink','tavuk.peck','tavuk.flap','tavuk.walk','civciv.idle','civciv.peck','civciv.walk'],
 'a_inek':['inek.idle','inek.blink','inek.graze','inek.chew','inek.lie','inek.sleep','inek.walk','yalak.idle'],
 'a_koyun':['koyun.idle','koyun.graze','koyun.lie','koyun.blink','keci.idle','-','keci.jump','-'],
 'a_kopek':['dog.sit','dog.happy','dog.stand','dog.run1','dog.run2','dog.sleep','dog.bow','dog.blink'],
 'a_cevre':['mill.tower','mill.sails','ari.up','ari.down','kus.up','kus.down','yemlik.idle','kova.idle'],
}
# temel karenin (ilk kare) hedef genişliği, piksel
BASEW={'tavuk':170,'civciv':84,'inek':300,'yalak':200,'koyun':250,'keci':250,'dog':200,'mill':330,'ari':90,'kus':120,'yemlik':200,'kova':120}
CENTER={'ari','kus','mill'}  # ayak hizası yok: kutu ortası
def boost(im,c=1.12):
    a=im.getchannel('A'); x=np.array(im.convert('RGB')).astype(float); x[...,0]*=0.965; x[...,2]*=0.93
    r=IE.Color(Image.fromarray(np.clip(x,0,255).astype(np.uint8))).enhance(c).convert('RGBA'); r.putalpha(a); return r
groups={}
for sh,names in SHEETS.items():
    im=Image.open(f'sheets/{sh}.png'); CW,CH=im.width//4,im.height//2
    for i,n in enumerate(names):
        if n=='-': continue
        c=im.crop(((i%4)*CW,(i//4)*CH,(i%4+1)*CW,(i//4+1)*CH)); a,al=cut.key(c)
        lab,k=ni.label(al)
        if k>1:
            sz=ni.sum(al,lab,range(1,k+1)); al=np.isin(lab,[j+1 for j in range(k) if sz[j]>sz.max()*0.02])
        a=cut.despill(a,al)
        out=Image.fromarray(np.dstack([a,cut.soft(al)*255]).astype(np.uint8)); bb=out.getbbox(); out=out.crop(bb)
        A=np.array(out.getchannel('A'))>100; H,W=A.shape
        g,f=n.split('.')
        if g in CENTER: ax=W/2
        else:
            rows=A[int(H*0.9):]; xs=np.nonzero(rows.any(0))[0]; ax=(xs.min()+xs.max())/2 if len(xs) else W/2
        groups.setdefault(g,[]).append((f,out,ax))
meta={}
for g,fr in groups.items():
    k=BASEW[g]/fr[0][1].width
    L=max(ax for _,_,ax in fr); R=max(o.width-ax for _,o,ax in fr); Hm=max(o.height for _,o,_ in fr)
    W=int(np.ceil((L+R)*k))+2; Hc=int(np.ceil(Hm*k))+2
    meta[g]={'w':W,'h':Hc,'ax':round((L*k+1)/W,4),'k':round(W/BASEW[g],4),'f':[f for f,_,_ in fr]}
    for f,o,ax in fr:
        o=boost(o); o=o.resize((max(1,round(o.width*k)),max(1,round(o.height*k))),Image.LANCZOS)
        cv=Image.new('RGBA',(W,Hc),(0,0,0,0))
        y=(Hc-o.height)//2 if g in CENTER and g!='mill' else Hc-1-o.height
        x=round(L*k+1-ax*k)
        if g=='mill': x=(W-o.width)//2; y=Hc-1-o.height if f=='tower' else (Hc-o.height)//2
        cv.alpha_composite(o,(x,y))
        if g=='mill': cv=o  # kule ve kanat ayrı ölçüde kullanılır
        cv.save(f'{U}{g}_{f}.webp',quality=88,method=4)
    if g=='mill': meta[g]={'tower':[fr[0][1].width*k,fr[0][1].height*k],'sails':[fr[1][1].width*k,fr[1][1].height*k]}
json.dump(meta,open('anim_meta.json','w'),indent=1); print(json.dumps(meta))
