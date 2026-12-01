import json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ph=Image.open('mock/phone_raw.png').convert('RGBA'); PW,PH=ph.size
IT='/home/claude/usdaily/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/'
G=json.load(open(IT+'glyphmaps/Ionicons.json'))
def ic(n,s): return chr(G[n]), ImageFont.truetype(IT+'Fonts/Ionicons.ttf',s)
B=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
PF=lambda s: ImageFont.truetype('/tmp/fx/node_modules/@expo-google-fonts/playfair-display/700Bold/PlayfairDisplay_700Bold.ttf',s)
def panel(box,r,fill,sh=True,outline=None):
    L=Image.new('RGBA',ph.size,(0,0,0,0)); d=ImageDraw.Draw(L)
    if sh:
        S=Image.new('RGBA',ph.size,(0,0,0,0)); ImageDraw.Draw(S).rounded_rectangle([box[0],box[1]+10,box[2],box[3]+14],r,fill=(60,40,20,90)); ph.alpha_composite(S.filter(ImageFilter.GaussianBlur(14)))
    d.rounded_rectangle(box,r,fill=fill,outline=outline,width=4 if outline else 0); ph.alpha_composite(L)
d=ImageDraw.Draw(ph)
CREAM=(255,250,240,245); INK=(62,44,36); WOOD=(176,112,63); MUTED=(140,116,104)
# durum çubuğu
d.text((70,52),'16:40',font=B(46),fill=INK)
# üst: geri, seviye, altın
panel((48,150,148,250),50,CREAM); d=ImageDraw.Draw(ph); g,f=ic('chevron-back',54); d.text((98,200),g,font=f,fill=INK,anchor='mm')
panel((176,150,640,250),50,CREAM); d=ImageDraw.Draw(ph)
d.ellipse((184,158,268,242),fill=(118,170,96)); d.text((226,200),'49',font=B(40),fill='white',anchor='mm')
d.text((290,170),'Gül Bahçesi Çiftliği',font=PF(34),fill=INK)
d.rounded_rectangle((290,218,610,234),8,fill=(232,220,200)); d.rounded_rectangle((290,218,500,234),8,fill=(118,170,96))
panel((860,150,1122,250),50,CREAM); d=ImageDraw.Draw(ph)
d.ellipse((872,162,948,238),fill=(232,184,74),outline=(196,146,42),width=5); d.text((1035,200),'12.480',font=B(42),fill=INK,anchor='mm')
# sağ yan: görev ve hediye kısa yolları
for i,(n,col) in enumerate([('heart',(214,104,120)),('gift',(176,112,63))]):
    y=300+i*130; panel((1016,y,1122,y+106),53,CREAM); d=ImageDraw.Draw(ph); g,f=ic(n,52); d.text((1069,y+53),g,font=f,fill=col,anchor='mm')
# balon: hasat hazır
panel((690,1228,930,1310),41,(255,250,240,250)); d=ImageDraw.Draw(ph); d.polygon([(770,1308),(810,1308),(790,1340)],fill=(255,250,240)); d.text((810,1269),'5 ürün hazır',font=B(32),fill=(118,140,60),anchor='mm')
# alt menü
panel((36,2212,PW-36,2456),64,CREAM); d=ImageDraw.Draw(ph)
items=[('storefront','Dükkan'),('cube','Depo'),('construct','Düzenle'),('clipboard','Görevler'),('map','Harita')]
cw=(PW-72)/5
for i,(n,l) in enumerate(items):
    cx=36+cw*(i+0.5); on=i==0
    if on: d.rounded_rectangle((cx-92,2234,cx+92,2434),44,fill=(244,228,206))
    g,f=ic(n,84); d.text((cx,2306),g,font=f,fill=WOOD if on else MUTED,anchor='mm'); d.text((cx,2392),l,font=B(31),fill=INK if on else MUTED,anchor='mm')
d.rounded_rectangle((PW/2-200,2494,PW/2+200,2508),7,fill=(40,30,26))
ph.convert('RGB').resize((780,1688),Image.LANCZOS).save('/home/claude/ciftlik/ciftlik_oyun_ici_deneme.png')
