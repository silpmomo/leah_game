"""리아의 공주 놀이 효과음 13종. 악기 샘플 + 폴리(천·종이·셔터) 합성, 전부 스테레오."""
import numpy as np, soundfile as sf
from dsp import *
from bgm import m
J=[];LEN=4.
def inst(name,prog,notes,drum=False): # notes: (t, 음, 길이, 세기)
    ev=[]
    for t,p,d,v in notes:
        p=m(p) if isinstance(p,str) else p;ev+=[(t,'on',p,v),(t+d,'off',p,0)]
    ev.sort(key=lambda e:(e[0],e[1]=='on'));J.append(dict(name=name,ch=9 if drum else 0,bank=128 if drum else 0,prog=prog,len=LEN,ev=ev))
N=int(LEN*SR);T=np.arange(N)/SR;R=np.random.default_rng(77)
def env(t0,a,d,p=1.): # 부드러운 어택과 지수 감쇠
    x=np.clip(T-t0,0,None);return (T>=t0)*np.minimum(1,x/a)**p*np.exp(-np.clip(x-a,0,None)/d)
def noise(lo,hi):return filt(filt(R.standard_normal((N,2)),'highpass',lo),'lowpass',hi)
def sweep(f0,f1,t0,dur,q=1.2): # 중심 주파수가 움직이는 노이즈(천·바람)
    out=np.zeros((N,2));n=R.standard_normal((N,2));k=14
    for i in range(k):
        u=(i+.5)/k;f=f0*(f1/f0)**u;c=t0+dur*u;w=np.exp(-.5*((T-c)/(dur/k*1.3))**2)
        out+=signal.sosfilt(signal.butter(2,[f/2**(.5/q),f*2**(.5/q)],'band',fs=SR,output='sos'),n,axis=0)*w[:,None]
    return out/np.abs(out).max()
def move(x,p0,p1,t0,dur): # 좌우 이동
    p=p0+(p1-p0)*np.clip((T-t0)/dur,0,1);a=(p+1)*np.pi/4;return np.stack([x[:,0]*np.cos(a),x[:,1]*np.sin(a)],1)*2**.5
def dust(t0,dur,n,amp=1.,lo=88,hi=108): # 반짝이 가루: 작은 종소리를 좌우로 흩뿌린다
    o=np.zeros((N,2));sc=[p for p in range(lo,hi+1) if p%12 in(0,2,4,7,9)]
    for i in range(n):
        t=t0+dur*(i+R.random())/n;f=440*2**((R.choice(sc)-69)/12);a=(R.uniform(-.9,.9)+1)*np.pi/4;d=R.uniform(.06,.2)
        s=sum(g*np.sin(2*np.pi*f*r*np.clip(T-t,0,None))*(f*r<20000) for r,g in((1,1),(2.76,.35)))*env(t,.001,d)*(1-.6*i/n)*R.uniform(.4,1)
        o+=np.stack([s*np.cos(a),s*np.sin(a)],1)
    return o/np.abs(o).max()*amp
def click(t0,f,d,q=3):return signal.sosfilt(signal.butter(2,[f/q**.5,f*q**.5],'band',fs=SR,output='sos'),R.standard_normal((N,2))*env(t0,.0005,d)[:,None],axis=0)
def thump(t0,f0,f1,d):
    x=np.clip(T-t0,0,None);ph=2*np.pi*(f1*x+(f0-f1)*.025*(1-np.exp(-x/.025)));s=np.sin(ph)*env(t0,.002,d);return np.stack([s,s],1)
def nz(x,g=1.):return x/max(np.abs(x).max(),1e-9)*g
CEL,GLK,BOX,VIB,MAR,XYL,HRP,PIZ,TPT,BRS,STR,TMP=8,9,10,11,12,13,46,45,56,61,48,47
# ── 악기 층 ──
inst('tap_a',MAR,[(0,'E5',.1,70),(.045,'A5',.15,84)]);inst('tap_b',CEL,[(0,'E6',.08,40),(.045,'A6',.15,52)])
inst('wear_a',HRP,[(.02,'C5',.5,84),(.085,'E5',.5,88),(.15,'A5',.8,98)]);inst('wear_b',GLK,[(.15,'A6',.6,62),(.21,'E7',.5,46)])
inst('remove_a',MAR,[(0,'A4',.1,84),(.08,'E4',.3,78)]);inst('remove_b',HRP,[(0,'A4',.2,60),(.08,'E4',.4,58)])
inst('sparkle_a',CEL,[(0,'E6',.3,82),(.06,'G6',.3,86),(.12,'C7',.7,96)]);inst('sparkle_b',BOX,[(0,'E6',.3,60),(.06,'G6',.3,64),(.12,'C7',.7,70)])
inst('gem_a',GLK,[(0,'G6',.3,92),(.05,'D7',.9,100)]);inst('gem_b',VIB,[(0,'G5',.3,58),(.05,'D6',.8,66)])
inst('camera_a',GLK,[(.17,'C7',.5,60),(.23,'G7',.5,52)])
inst('star_a',GLK,[(0,'G5',.2,98),(.075,'C6',.9,110)]);inst('star_b',CEL,[(0,'G6',.2,80),(.075,'C7',.9,90)]);inst('star_c',HRP,[(.075,'C5',.8,80),(.075,'E5',.8,76),(.075,'G5',.8,80)])
B=.125;fan=['C5','E5','G5','C6',0,'G5','C6','E6']
def seq(tr,v,last=1.1):return [(i*B,m(p)+tr,(last if i==7 else B*2.2 if i==3 else B*.9),v+(8 if i in(3,7) else 0)) for i,p in enumerate(fan) if p]
inst('cheer_tpt',TPT,seq(0,96));inst('cheer_tpt2',TPT,[(3*B,'E5',B*2.2,86),(3*B,'G5',B*2.2,86),(7*B,'G5',1.1,92),(7*B,'C6',1.1,92)])
inst('cheer_brs',BRS,[(0,q,B*2.5,86) for q in('C4','E4','G4')]+[(3*B,q,B*2.5,92) for q in('F4','A4','C5')]+[(5*B,q,B*2,92) for q in('G4','B4','D5')]+[(7*B,q,1.15,104) for q in('C4','G4','C5','E5')])
inst('cheer_str',STR,seq(0,90)+[(7*B,q,1.3,92) for q in('C4','G4','C5','G5')]);inst('cheer_glk',GLK,seq(12,84))
inst('cheer_tmp',TMP,[(0,'C3',.3,100),(3*B,'F2',.3,96),(5*B,'G2',.3,96)]+[(7*B+i*.055,'C3',.1,104-i*4) for i in range(12)])
inst('cheer_cym',0,[(7*B,49,2,104),(0,38,.2,60),(5*B,38,.1,64),(6*B,38,.1,74)],True)
inst('cheer_hrp',HRP,[(6*B+i*.028,p,1.,70+i*2) for i,p in enumerate([60,64,67,72,76,79,84,88,91,96])])
S_=.085;inst('sticker_a',GLK,[(.03+i*S_,p,.5 if i==3 else .2,88+i*5) for i,p in enumerate(['E5','A5','C6','E6'])]);inst('sticker_b',PIZ,[(.03+i*S_,p,.2,92+i*4) for i,p in enumerate(['E5','A5','C6','E6'])]);inst('sticker_c',HRP,[(.03+3*S_,p,.9,78) for p in('A4','C5','E5','A5')])
inst('place_a',MAR,[(0,'D4',.2,90),(.06,'G4',.4,96)]);inst('place_b',PIZ,[(0,'D4',.2,70),(.06,'G4',.4,76)])
inst('poof_a',HRP,[(.0+i*.03,p,.3,58-i*5) for i,p in enumerate(['G5','E5','C5','A4'])])
inst('page_a',VIB,[(.05,'A5',.2,46),(.1,'D6',.3,52)])
mg=['C5','E5','G5','C6','E6','G6'];inst('magic_a',CEL,[(i*.05,p,.9 if i==5 else .3,80+i*5) for i,p in enumerate(mg)]);inst('magic_b',HRP,[(i*.025,p,1.,60+i*3) for i,p in enumerate([60,64,67,69,72,76,79,81,84,88,91,93])]);inst('magic_c',0,[(.2,84,2.,84)],True);inst('magic_d',STR,[(.1,q,.7,56) for q in('C5','G5','E6')])
st=render(J,'sfx');g=lambda k,p=0,w=1.,a=1.:pan(nz(st[k],a),p,w)
FX=dict(
 # 이름: (소리, 길이 s, 잔향량 dB, 최대 피크 dB)
 tap=(g('tap_a',-.1)+g('tap_b',.25,1,.4)+click(0,2200,.004)*.25,.45,-20,-9),
 wear=(g('wear_a',-.15,1.3,.8)+g('wear_b',.35,1,.4)+move(sweep(900,4200,0,.26),-.7,.7,0,.26)*.28+dust(.18,.45,12,.22),1.2,-12,-6),
 remove=(g('remove_a',-.1,1,.8)+g('remove_b',.25,1.2,.5)+move(sweep(3600,700,0,.22),.7,-.7,0,.22)*.3,.8,-14,-8),
 sparkle=(g('sparkle_a',-.25,1,.8)+g('sparkle_b',.35,1,.5)+dust(.08,.75,26,.4),1.5,-9,-8),
 gem=(g('gem_a',.15,1,.8)+g('gem_b',-.25,1,.5)+click(.0,5200,.003)*.35+dust(.06,.35,9,.25),1.3,-10,-7),
 camera=(nz(click(0,2600,.007)+click(.012,900,.012)*1.2,.9)+nz(click(.085,3400,.006)+click(.095,1300,.014)*1.1,.7)+move(sweep(2500,5000,.02,.07),-.4,.4,.02,.07)*.12+g('camera_a',.3,1,.3),.8,-18,-6),
 star=(g('star_a',.1,1,.8)+g('star_b',-.35,1,.45)+g('star_c',0,1.5,.45)+dust(.1,.6,18,.28),1.5,-10,-6),
 cheer=(g('cheer_tpt',.12,1,.62)+g('cheer_tpt2',-.25,1,.45)+g('cheer_brs',.3,1.3,.5)+g('cheer_str',-.3,1.4,.42)+g('cheer_glk',.4,1,.25)+g('cheer_tmp',-.05,1,.5)+g('cheer_cym',0,1.5,.32)+g('cheer_hrp',-.45,1.2,.3)+dust(.95,1.2,40,.2),3.4,-9,-3),
 sticker=(g('sticker_a',.2,1,.7)+g('sticker_b',-.25,1,.55)+g('sticker_c',0,1.5,.45)+nz(thump(0,900,320,.018),.5)+dust(.3,.7,20,.25),1.7,-10,-5),
 place=(g('place_a',-.1,1,.6)+g('place_b',.2,1.2,.35)+nz(thump(0,190,85,.055),.75)+nz(click(0,700,.012),.3),.7,-16,-6),
 poof=(nz(noise(180,2600)*env(0,.012,.09)[:,None],.8)+move(sweep(2600,500,.02,.3),-.6,.6,.02,.3)*.35+nz(thump(0,240,90,.05),.45)+g('poof_a',0,1.4,.22),.9,-13,-7),
 page=(move(sweep(1500,6500,0,.17,.8),.8,-.8,0,.17)*.6+nz(click(.16,2800,.01),.2)+g('page_a',.1,1,.4),.6,-17,-10),
 magic=(g('magic_a',-.2,1,.7)+g('magic_b',.2,1.5,.5)+g('magic_c',.3,1.5,.4)+g('magic_d',0,1.5,.22)+dust(.15,1.3,46,.35)+move(sweep(1200,7000,0,.5),-.8,.8,0,.5)*.1,2.4,-7,-5))
h=ir(1.1,pre=.012,bright=8000,seed=9)
for k,(x,L,wet,pk) in FX.items():
    x=filt(x,'highpass',60);y=x+conv(x,h)[:N]*db(wet);n=int(L*SR);y=y[:n].copy()
    f=int(min(.35,L*.4)*SR);y[-f:]*=(np.cos(np.linspace(0,np.pi,f))*.5+.5)[:,None]
    y[:48]*=np.linspace(0,1,48)[:,None];y=y/np.abs(y).max()*db(pk);sf.write(f'{WORK}/wav/sfx_{k}.wav',y,SR,subtype='PCM_16')
    a=np.abs(y).max(1);on=np.argmax(a>.1*a.max())/SR*1000;s=(y[:,0]-y[:,1]);mm=y.sum(1)
    print(f'{k:8s} {L:.2f}s onset {on:.1f}ms side/mid {10*np.log10((s**2).sum()/(mm**2).sum()):.1f} rms {20*np.log10(np.sqrt((y**2).mean())):.1f}')
