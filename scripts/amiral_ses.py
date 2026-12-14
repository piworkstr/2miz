# Amiral Battı sesleri: kredisiz, sentezle üretilir (gürültü + süzgeç + zarf). ElevenLabs sesleri gelince aynı adlarla değiştirilir.
import numpy as np, wave
from scipy.signal import butter, lfilter
SR=22050; rng=np.random.default_rng(3)
OUT='/home/claude/2miz/assets/sfx/'
def lp(x,f,o=2): b,a=butter(o,f/(SR/2),'low'); return lfilter(b,a,x)
def hp(x,f,o=2): b,a=butter(o,f/(SR/2),'high'); return lfilter(b,a,x)
def bp(x,f1,f2): b,a=butter(2,[f1/(SR/2),f2/(SR/2)],'band'); return lfilter(b,a,x)
def t(d): return np.arange(int(SR*d))/SR
def noise(d): return rng.standard_normal(int(SR*d))
def save(name,x,peak=0.9):
    x=x/np.abs(x).max()*peak; n=int(SR*0.01); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n)
    w=wave.open(OUT+name+'.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
def pad(x,d):
    y=np.zeros(int(SR*d)); y[:len(x)]=x[:len(y)]; return y
# top atışı: alçak "bum" + kısa çatırtı + uğultulu kuyruk
d=1.3; tt=t(d)
boom=np.sin(2*np.pi*(95*np.exp(-tt*5)+42)*tt)*np.exp(-tt*4.5)
crack=hp(noise(d),1800)*np.exp(-tt*38)*0.7
tail=lp(noise(d),420)*np.exp(-tt*3.2)*0.9
save('a_top',boom*1.2+crack+tail)
# su sıçraması: süzülmüş gürültü, yükselen-alçalan; damlalar
d=1.1; tt=t(d)
env=np.minimum(tt/0.03,1)*np.exp(-tt*4.2)
sp=bp(noise(d),700,5200)*env
plop=np.sin(2*np.pi*(240*np.exp(-tt*9)+90)*tt)*np.exp(-tt*14)*0.8
drops=np.zeros_like(tt)
for k in range(7):
    s=int(SR*(0.25+rng.random()*0.6)); f=1400+rng.random()*1800; dd=t(0.06)
    drops[s:s+len(dd)]+=np.sin(2*np.pi*(f+900*dd/0.06)*dd)*np.exp(-dd*70)*0.25
save('a_su',sp+plop+drops,0.75)
# isabet: patlama (alçak gövde + parlak çatırtı + moloz)
d=1.5; tt=t(d)
body=lp(noise(d),260)*np.exp(-tt*3.6)*1.6+np.sin(2*np.pi*(70*np.exp(-tt*3)+36)*tt)*np.exp(-tt*4)
bright=bp(noise(d),900,6000)*np.exp(-tt*11)*0.9
deb=bp(noise(d),2000,7000)*np.exp(-np.maximum(tt-0.15,0)*6)*(rng.random(len(tt))>0.992)*3
save('a_isabet',np.tanh((body+bright)*1.6)+lp(deb,5000))
# batış: patlama + metal inilti + köpürme
d=2.8; tt=t(d)
ex=pad(np.tanh((lp(noise(1.2),240)*np.exp(-t(1.2)*3.5)*1.6+bp(noise(1.2),900,5000)*np.exp(-t(1.2)*10))*1.5),d)
groan=np.sin(2*np.pi*(110-28*tt/d)*tt+2.5*np.sin(2*np.pi*5*tt))*np.minimum(tt/0.5,1)*np.exp(-np.maximum(tt-1.6,0)*2.2)*0.45
bub=bp(noise(d),300,2400)*(0.5+0.5*np.sin(2*np.pi*13*tt+3*np.sin(2*np.pi*2.1*tt)))*np.minimum(np.maximum(tt-0.5,0)/0.5,1)*np.exp(-np.maximum(tt-1.5,0)*1.6)*0.7
save('a_batis',ex+groan+bub)
# zafer: kısa borazan (üç yükselen nota + akor)
def tone(f,d,a=1.0):
    x=t(d); s=sum(np.sin(2*np.pi*f*h*x)/h**1.3 for h in (1,2,3,4,5)); return s*np.minimum(x/0.02,1)*np.exp(-x*2.2)*a
seq=[(392,0.16),(523.25,0.16),(659.25,0.16)]; x=np.zeros(int(SR*2.2)); p=0
for f,dd in seq:
    y=tone(f,0.5); s=int(SR*p); x[s:s+len(y)]+=y; p+=dd
for f in (523.25,659.25,783.99,1046.5):
    y=tone(f,1.6,0.6); s=int(SR*p); x[s:s+len(y)]+=y[:len(x)-s]
save('a_zafer',lp(x,5000),0.7)
# yenilgi: alçalan iki nota + uzak gürleme
x=np.zeros(int(SR*2.2)); p=0
for f,dd in [(392,0.38),(311.13,0.38),(261.63,0.0)]:
    y=tone(f,1.3,0.8); s=int(SR*p); x[s:s+len(y)]+=y[:len(x)-s]; p+=dd
x+=pad(lp(noise(2.2),160)*np.exp(-t(2.2)*1.6)*0.5,2.2)
save('a_yenilgi',lp(x,2600),0.65)
# deniz: 8 sn dalga uğultusu, baş-son uyumlu döngü
d=8; tt=t(d)
sw=0.55+0.45*np.sin(2*np.pi*tt/4-1.2)**2
n=lp(noise(d),1500)*0.8+bp(noise(d),1500,4200)*0.35*sw
x=n*sw; f=int(SR*0.8)
x[:f]=x[:f]*np.linspace(0,1,f)+x[-f:]*np.linspace(1,0,f); x=x[:-f]
w=wave.open(OUT+'a_deniz.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); x=x/np.abs(x).max()*0.6; w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
