import json,sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
IT='/home/claude/usdaily/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/'
G=json.load(open(IT+'glyphmaps/Ionicons.json'))
def ic(n,s): return chr(G[n]), ImageFont.truetype(IT+'Fonts/Ionicons.ttf',s)
B=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
U='/home/claude/usdaily/assets/farm/'
def hud(path,out):
    ph=Image.open(path).convert('RGBA'); PW,PH=ph.size; K=3
    CREAM=(255,250,240,245); INK=(62,44,36); MUTED=(140,116,104)
    def panel(box,r,fill=CREAM):
        S=Image.new('RGBA',ph.size,(0,0,0,0)); ImageDraw.Draw(S).rounded_rectangle([box[0],box[1]+9,box[2],box[3]+9],r,fill=(60,40,20,56)); ph.alpha_composite(S.filter(ImageFilter.GaussianBlur(14)))
        L=Image.new('RGBA',ph.size,(0,0,0,0)); ImageDraw.Draw(L).rounded_rectangle(box,r,fill=fill); ph.alpha_composite(L)
    top=47*K+4*K
    panel((10*K,top,50*K,top+40*K),20*K); d=ImageDraw.Draw(ph); g,f=ic('chevron-back',22*K); d.text((30*K,top+20*K),g,font=f,fill=INK,anchor='mm')
    panel((58*K,top,PW-10*K,top+40*K),20*K); d=ImageDraw.Draw(ph)
    d.ellipse((62*K,top+4*K,94*K,top+36*K),fill=(118,170,96)); d.text((78*K,top+20*K),'49',font=B(14*K),fill='white',anchor='mm')
    d.text((102*K,top+7*K),'Bizim Çiftlik',font=B(13*K),fill=INK)
    d.rounded_rectangle((102*K,top+27*K,PW-22*K,top+32*K),3*K,fill=(232,220,200)); d.rounded_rectangle((102*K,top+27*K,102*K+150*K,top+32*K),3*K,fill=(118,170,96))
    y=top+46*K; x=PW-10*K
    for kind,txt in [('heart','1.240'),('elmas','51'),('kalpaltin','12.480')]:
        w=int((26+len(txt)*8.6+12)*K); panel((x-w,y,x,y+30*K),15*K); d=ImageDraw.Draw(ph)
        if kind=='heart': g,f=ic('heart',16*K); d.text((x-w+17*K,y+15*K),g,font=f,fill=(224,96,122),anchor='mm')
        else:
            im=Image.open(U+kind+'.webp').convert('RGBA'); im.thumbnail((20*K,20*K)); ph.alpha_composite(im,(x-w+8*K,y+15*K-im.height//2)); d=ImageDraw.Draw(ph)
        d.text((x-w+32*K,y+15*K),txt,font=B(14*K),fill=INK,anchor='lm'); x-=w+6*K
    by=PH-34*K-8*K-58*K
    cy=by-8*K-36*K; cx=PW//2
    for i,(n,l,col) in enumerate([('water','Sula · 3',(74,155,208)),('basket','Topla · 4',(94,154,74))]):
        w=110*K; x0=cx-w-4*K if i==0 else cx+4*K; panel((x0,cy,x0+w,cy+36*K),18*K); d=ImageDraw.Draw(ph)
        g,f=ic(n,17*K); d.text((x0+22*K,cy+18*K),g,font=f,fill=col,anchor='mm'); d.text((x0+36*K,cy+18*K),l,font=B(14*K),fill=INK,anchor='lm')
    panel((10*K,by,PW-10*K,by+58*K),24*K); d=ImageDraw.Draw(ph)
    its=[('storefront','Dükkan'),('cube','Depo'),('construct','Düzenle'),('clipboard','Görevler'),('map','Harita')]; cw=(PW-32*K)/5
    for i,(n,l) in enumerate(its):
        x=16*K+cw*(i+0.5)
        g,f=ic(n,22*K); d.text((x,by+21*K),g,font=f,fill=MUTED,anchor='mm'); d.text((x,by+43*K),l,font=B(11*K),fill=MUTED,anchor='mm')
        if n=='clipboard':
            d.ellipse((x+8*K,by+3*K,x+25*K,by+20*K),fill=(224,96,122)); d.text((x+16.5*K,by+11.5*K),'2',font=B(10*K),fill='white',anchor='mm')
    d.text((24*K,16*K),'16:40',font=B(15*K),fill=INK)
    d.rounded_rectangle((PW/2-66*K,PH-13*K,PW/2+66*K,PH-8*K),3*K,fill=(40,30,26))
    ph.convert('RGB').resize((780,1688),Image.LANCZOS).save(out)
hud('/tmp/phone_gunduz.png','ciftlik_yeni_gunduz.png'); hud('/tmp/phone_gece.png','ciftlik_yeni_gece.png')
