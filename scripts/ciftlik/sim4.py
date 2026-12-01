from sim import *
import random
random.seed(4)
W,off=world(); items=[]
ARTS=[('y_mese',1.7),('sus_cam',1.25),('y_hus',1.1),('y_mese',1.5),('y_kaya',1.15),('sus_sogut',1.6),('y_cali',1.0),('sus_cam',1.4)]
t=-3
while t<=N+2:
    for side in range(4):
        if random.random()<0.46: continue
        d=0.6+random.randint(0,30)/10; tt=t+random.randint(-10,10)/10
        r,c=[(-d,tt),(tt,-d),(N-1+d,tt),(tt,N-1+d)][side]; art,w=random.choice(ARTS); x,y=cen(r,c); ww=TW*w*(0.8+random.randint(0,39)/100)
        items.append(((r+c),art,x,y,ww,random.random()<0.5))
    t+=0.85
for r,c in [(-2.2,N*0.72),(N*0.3,N+1.6)]:
    x,y=cen(r,c); items.append((r+c-0.1,'golet',x,y+TH*0.08,TW*2.1,False)); x,y=cen(r-0.6,c+0.9); items.append((r+c,'y_kaya',x,y,TW*1.2,False))
for z,art,x,y,ww,fl in sorted(items,key=lambda q:q[0]):
    shadow(W,off,x,y+TH*0.2,ww*0.7); spr(W,off,art,x,y+TH*0.32,ww,fl)
d=ImageDraw.Draw(W); O=9
Q=[cen(O,O),cen(O,O+9),cen(O+9,O+9),cen(O+9,O)]; Q=[(Q[0][0],Q[0][1]-TH/2),(Q[1][0]+TW/2,Q[1][1]),(Q[2][0],Q[2][1]+TH/2),(Q[3][0]-TW/2,Q[3][1])]
d.polygon([(x+off[0],y+off[1]) for x,y in Q],outline=(255,230,0,255),width=5)
W.convert('RGB').resize((W.width//5,W.height//5)).save('/tmp/whole.jpg',quality=85)
