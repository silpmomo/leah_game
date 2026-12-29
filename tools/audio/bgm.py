"""리아의 공주 놀이 BGM. 원래 게임 멜로디 4마디를 주제로 살려 확장 편곡했다."""
import numpy as np, sys, soundfile as sf
from dsp import *
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s): return NN[s[0]]+(1 if '#' in s else 0)+12*(int(s[-1])+1)
CH={'C':[0,4,7],'F':[5,9,12],'G':[7,11,14],'Am':[9,12,16],'Em':[4,7,11],'Dm':[2,5,9],'G7':[7,11,14,17],'Dm7':[2,5,9,12],'Fj':[5,9,12,16],'Am7':[9,12,16,19],'Em7':[4,7,11,14],'Gs':[7,12,14]}
class Song:
    def __init__(s,bpm,bars,seed): s.st=60/bpm/4;s.bars=bars;s.p={};s.r=np.random.default_rng(seed);s.L=bars*16*s.st;s.cc={}
    def n(s,part,step,pitch,ln,vel,hum=.006,sw=0):
        t=step*s.st+max(-.01,s.r.normal(0,hum)); 
        if sw and int(step)%2: t+=sw*s.st
        s.p.setdefault(part,[]).append((max(0,t),ln*s.st,int(pitch),int(np.clip(vel+s.r.normal(0,3),12,125))))
    def mel(s,part,bar,txt,vel,tr=0,leg=.97):
        for i,b in enumerate(txt.split('|')):
            for q in b.split():
                a,p,l=q.split(':');a=float(a)
                s.n(part,(bar+i)*16+a,m(p)+tr,float(l)*leg,vel+(5 if a==0 else 0)+(m(p)-76)*.5)
def voic(name,lo):  # 가까운 보이싱: lo 이상 한 옥타브에 모은다
    return sorted({lo+((x-lo)%12) for x in CH[name]})
def mixdown(S,parts,rev,wet_db,name,target,seed=3,air=0.):
    tail=5.; jobs=[]
    for i,(k,c) in enumerate(parts.items()):
        ev=[]
        for t,d,p,v in S.p[k]: ev+= [(t,'on',p,v),(t+max(.04,d),'off',p,0)]
        # 같은 음이 겹칠 때 뒤 음이 잘리지 않게 off 를 먼저 보낸다
        ev.sort(key=lambda e:(e[0],e[1]=='on'))
        for t,v in S.cc.get(k,[]): ev.append((t,'cc',11,int(v)))
        jobs.append(dict(name=k,ch=9 if c.get('drum') else 0,bank=128 if c.get('drum') else c.get('bank',0),prog=c['prog'],len=S.L+tail,ev=ev))
    st=render(jobs,name);h=ir(rev,seed=seed);n=int(round(S.L*SR));N=n+int(8*SR)
    dry=np.zeros((N,2));send=np.zeros((N,2))
    for k,c in parts.items():
        x=filt(st[k],'highpass',c.get('hp',90));
        if 'lp' in c:x=filt(x,'lowpass',c['lp'],1)
        if 'air' in c:x=shelf(x,5000,c['air'])
        rms=np.sqrt((x**2).mean(1));act=rms[rms>rms.max()*.05];x=x/np.sqrt((act**2).mean())*db(c['db']-20)
        x=pan(x,c['pan'],c.get('w',1.));dry[:len(x)]+=x;send[:len(x)]+=x*db(c.get('rv',-8))
    wet=conv(send,h)[:N]*db(wet_db);y=dry+wet
    # 끝 울림을 앞에 겹쳐 이음새 없는 루프로 만든다
    out=y[:n].copy();rest=y[n:];out[:len(rest)]+=rest
    # 버스 컴프(느리게) — 루프가 이어지도록 두 번 돌린 뒤 뒤쪽을 쓴다
    e=np.sqrt(signal.lfilter([1-np.exp(-1/(.12*SR))],[1,-np.exp(-1/(.12*SR))],np.tile((out**2).mean(1),2)))[n:]
    th=np.sqrt((out**2).mean())*1.15;out*=((np.maximum(e,th)/th)**(-.35))[:,None]
    out=np.tile(out,(2,1));out=shelf(shelf(shelf(out,3000,air),9000,2.),160,-1.,False)[n:]
    import subprocess,re
    for _ in range(2):
        sf.write(WORK+'/'+name+'.wav',out.clip(-4,4),SR,subtype='FLOAT')
        o=subprocess.run(['ffmpeg','-hide_banner','-i',WORK+'/'+name+'.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
        i=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]);out=limit(out*db(target-i))
    return out
def closet():
    S=Song(104,32,11);A="0:E5:4 4:G5:4 8:A5:6 14:G5:2|0:F5:4 4:A5:4 8:C6:6 14:A5:2|0:G5:4 4:E5:4 8:D5:6 14:E5:2|0:C5:4 4:E5:4 8:G5:8"
    A2="0:E5:4 4:G5:4 8:A5:6 14:G5:2|0:F5:4 4:A5:4 8:C6:6 14:D6:2|0:B5:4 4:G5:4 8:D5:4 12:F5:4|0:E5:4 4:D5:4 8:C5:8"
    B="0:C6:4 4:B5:4 8:A5:6 14:E5:2|0:G5:8 8:B5:4 12:G5:4|0:A5:4 4:G5:4 8:F5:6 14:C5:2|0:E5:12 12:G5:4|0:F5:4 4:A5:4 8:D6:6 14:C6:2|0:B5:4 4:G5:4 8:D5:8|0:C6:4 4:A5:4 8:F5:4 12:A5:4|0:G5:6 6:A5:2 8:B5:4 12:D6:4"
    C="0:C6:6 6:A5:2 8:F5:8|0:D6:6 6:B5:2 8:G5:8|0:E6:6 6:B5:2 8:G5:4 12:B5:4|0:C6:8 8:A5:8|0:F5:4 4:A5:4 8:C6:4 12:A5:4|0:B5:4 4:A5:4 8:G5:4 12:F5:4|0:E5:4 4:G5:4 8:C6:8|0:G5:8"
    ca=['C','C','Fj','F','G','Em','C','G','C','Am7','F','Dm7','G','G7','C','C']
    cb=['Am','Am','Em','Em','F','F','C','C','Dm','Dm7','G','G7','F','Fj','Gs','G']
    cc=['F','Fj','G','G','Em7','Em','Am','Am7','Dm7','Dm7','G7','G7','C','C','C','G7']
    prog=ca+cb+ca+cc
    # 주선율: 첼레스타+오르골, B는 플루트, 재현부는 플루트+바이올린이 함께
    S.mel('celesta',0,A,82);S.mel('celesta',4,A2,84);S.mel('mbox',4,A2,60,12)
    S.mel('flute',8,B,80);S.mel('celesta',12,"|".join(B.split('|')[4:]),58,12)
    S.mel('celesta',16,A,80);S.mel('celesta',20,A2,82);S.mel('flute',16,A+'|'+A2,84);S.mel('violin',16,A+'|'+A2,66)
    S.mel('mbox',24,C,84);S.mel('flute',28,"|".join(C.split('|')[4:]),64)
    # 대선율
    S.mel('clar',4,"8:C5:4 12:E5:4|8:A4:8|0:B4:6 8:B4:8|0:G4:8 8:E4:8",58)
    S.mel('cello',16,"0:C4:8 8:E4:8|0:F4:8 8:A4:8|0:G4:8 8:G3:8|0:E4:8 8:D4:8|0:C4:8 8:A3:8|0:F3:8 8:D4:8|0:D4:8 8:B3:8|0:C4:16",74)
    for h,c in enumerate(prog):
        b=h//2;s0=h*8;sec=b//8;v=voic(c,60);arp=v+[v[0]+12,v[1]+12]
        # 하프 아르페지오
        pat=[0,2,1,3,2,4,3,1] if sec!=3 else [0,1,2,3,4,3,2,1]
        for i in range(8):
            if sec==0 and i%2: continue
            S.n('harp',s0+i,arp[pat[i]%len(arp)]-(12 if i==0 else 0),6,58+(10 if i==0 else 0),sw=.12)
        # 나일론 기타: 가벼운 보사 느낌의 콤핑
        if sec in(1,2) or b in range(4,8):
            for a,l in((2,2),(6,2)) if h%2==0 else((1,2),(4,3)):
                for j,q in enumerate(voic(c,55)): S.n('gtr',s0+a+j*.07,q,l,54,sw=.12)
        # 피아노 받침
        if sec!=3:
            for q in voic(c,57): S.n('piano',s0,q,7.6,44)
        root=36+CH[c][0]%12;root+=12 if root<40 and sec==3 else 0
        S.n('bass',s0,root+(0 if root>=40 else 12) if sec==3 else root+12*(root<40),6,74)
        if sec in(1,2) and h%2: S.n('bass',s0+6,root+12*(root<40)+7 if root<45 else root,1.8,58)
        if sec>=1:
            q=voic(c,55 if sec!=2 else 60)
            for x in q: S.n('strings',s0,x,8.05,56 if sec!=2 else 64)
            t=s0*S.st
        if b>=4 and sec!=3:
            for a in(0,4): S.n('pizz',s0+a,v[(a//4)%len(v)],1,56)
    for b in range(32):
        S.cc.setdefault('strings',[]).extend([(b*16*S.st+f*16*S.st/8,78+30*np.sin(np.pi*f/8)) for f in range(8)])
        sec=b//8;s=b*16
        if b>=4 and sec!=3:
            for i in range(0,16,2):S.n('perc',s+i,82 if True else 0,1,(50 if i%4==2 else 34),sw=.12)   # 셰이커
            for i,v in((0,50),(8,42)):S.n('drum',s+i,36,1,v+ (8 if sec==2 else 0))
            for i in(4,12):S.n('drum',s+i,37 if sec!=2 else 38,1,34)
        if sec in(1,2) and b%2: S.n('perc',s+12,81,3,40)         # 트라이앵글
        if b in(8,16,24):
            S.n('perc',s,84,8,50)                                 # 벨트리
        if b in(7,15,31):                                        # 하프 글리산도로 다음 단락을 연다
            for i,q in enumerate([55,57,59,60,62,64,65,67,69,71,72,74,76,77,79,81]):S.n('gliss',s+8+i*.5,q+(5 if b==7 else 0) if q%12 not in() else q,6,40+i*2.4,hum=.002)
    P=dict(celesta=dict(prog=8,db=-1,pan=-.12,rv=-6,air=2),mbox=dict(prog=10,db=-6,pan=.35,rv=-4,air=2),flute=dict(prog=73,db=-3,pan=.18,rv=-5),violin=dict(prog=48,db=-9,pan=-.3,rv=-4,hp=200),
     clar=dict(prog=71,db=-10,pan=.4,rv=-5),cello=dict(prog=42,db=-8,pan=.32,rv=-6),harp=dict(prog=46,db=-7,pan=-.45,rv=-6,w=1.2),gliss=dict(prog=46,db=-9,pan=.2,rv=-3),
     gtr=dict(prog=24,db=-10,pan=.5,rv=-10,hp=140),piano=dict(prog=0,db=-13,pan=-.2,rv=-8,hp=160,w=1.2),bass=dict(prog=32,db=-5,pan=0,rv=-20,hp=35,w=.3),
     strings=dict(prog=48,db=-9,pan=0,rv=-4,w=1.5,hp=180),pizz=dict(prog=45,db=-13,pan=-.6,rv=-6),perc=dict(prog=0,drum=1,db=-17,pan=.45,rv=-8,hp=500),drum=dict(prog=40,drum=1,db=-12,pan=0,rv=-12,hp=40))
    return mixdown(S,P,2.1,-9,'closet',-18,air=3.)
def show():
    S=Song(138,40,23)
    A="0:C5:2 2:E5:2 4:G5:2 6:C6:2 8:B5:2 10:G5:2 12:E5:4|0:D5:2 2:F5:2 4:A5:2 6:D6:2 8:C6:2 10:A5:2 12:F5:4|0:E5:2 2:G5:2 4:C6:2 6:E6:2 8:D6:4 12:C6:4|0:G5:2 2:E5:2 4:C5:2 6:E5:2 8:G5:4 12:C6:4"
    A2="|".join(A.split('|')[:3])+"|0:G5:2 2:A5:2 4:B5:2 6:D6:2 8:C6:8"
    B="0:A5:6 6:E5:2 8:C6:6 14:B5:2|0:A5:8 8:C6:4 12:A5:4|0:G5:6 6:E5:2 8:C6:6 14:D6:2|0:B5:12 12:G5:2 14:A5:2|0:C6:6 6:B5:2 8:A5:6 14:E6:2|0:D6:4 4:C6:4 8:A5:8|0:F5:2 2:A5:2 4:D6:4 8:C6:4 12:A5:4|0:B5:4 4:C6:4 8:D6:8"
    C="0:C6:2 2:A5:2 4:F5:4 10:A5:2 12:C6:4|0:D6:2 2:B5:2 4:G5:4 10:B5:2 12:D6:4|0:E6:2 2:B5:2 4:G5:4 10:G5:2 12:B5:4|0:C6:4 4:B5:4 8:A5:8|0:C6:2 2:A5:2 4:F5:4 10:A5:2 12:C6:4|0:D6:2 2:B5:2 4:G5:4 10:B5:2 12:D6:4|0:E6:4 4:D6:4 8:C6:4 12:A5:4|0:B5:4 4:C6:4 8:D6:8"
    ca=['C','C','Dm','F','C','Am','Fj','G','C','C','Dm','F','C','Am','G','C'];cb=['Am','Am','F','F','C','C','G','G','Am','Am','F','F','Dm','Dm','Gs','G'];cc=['F','F','G','G','Em','Em','Am','Am','F','F','G','G','Am','Am','G','G7']
    prog=ca+ca+cb+cc+ca
    S.mel('piano',0,A+'|'+A2,92);S.mel('xylo',0,A+'|'+A2,74,0,.7)
    for b0 in(8,32):
        S.mel('violins',b0,A+'|'+A2,92,0,.85);S.mel('trumpet',b0,A+'|'+A2,80,-12,.8);S.mel('glock',b0,A+'|'+A2,66,12)
    S.mel('piano',32,A+'|'+A2,84,12)
    S.mel('violins',16,B,96);S.mel('horn',16,B,78,-12);S.mel('glock',20,"|".join(B.split('|')[4:]),60,12)
    S.mel('clar',24,C,88,0,.75);S.mel('xylo',24,C,70,12,.6);S.mel('violins',28,"|".join(C.split('|')[4:]),70,0,.6)
    # 브라스 응답구
    for b in(9,11,33,35):S.mel('brass',b,"13:G4:1 14:C5:2",92)
    for b in(16,18,20,22):S.mel('brass',b,"8:C5:1 10:C5:1 11:E5:3" if b in(16,20) else("8:G4:1 10:G4:1 11:C5:3" if b==18 else "8:A4:1 10:A4:1 11:D5:3"),76)
    for h,c in enumerate(prog):
        b=h//2;s0=h*8;sec=b//8;v=voic(c,60);root=36+CH[c][0]%12;root+=12*(root<40);f=root+7 if root<45 else root-5
        for a,q,l in((0,root,2),(3,root,1),(4,f,2),(6,root,2)) if sec!=3 else((0,root,2),(4,f,2)): S.n('bass',s0+a,q,l*.85,90 if a==0 else 76,.004)
        for a in(2,6) if sec in(0,3) else(2,3,6):
            for q in v: S.n('comp',s0+a,q,1,66,.004)
        if sec in(1,4):
            for i in range(0,8,1):S.n('stac',s0+i,v[[0,1,2,1][i%4]%len(v)]+12*(i%4==2 and 0),.8,72 if i%4==0 else 54,.004)
        if sec==2 or sec==4 or sec==1:
            for q in voic(c,57):S.n('strings',s0,q,8.05,66)
        if sec==3:
            for i in(0,2,4,6):S.n('pizz',s0+i,(v+[v[0]+12])[i//2],1,74)
        if sec==2:
            for i in range(8):S.n('harp',s0+i,(v+[x+12 for x in v])[i%6],3,60)
    for b in range(40):
        s=b*16;sec=b//8;v=1 if sec in(1,2,4) else .8
        for a in(0,8)+((6,) if b%2 else())+((10,) if sec in(1,4) else()):S.n('drum',s+a,36,1,100*v,.003)
        if sec!=3 or b>=28:
            for a in(4,12):S.n('drum',s+a,40 if sec else 38,1,88*v,.003)
        for a in(4,12):S.n('clap',s+a,39,1,78 if sec!=2 else 60,.005)
        for a in range(0,16,1 if sec in(1,4) else 2):S.n('hat',s+a,46 if a==14 and sec!=3 else 42,1,(74 if a%4==2 else 52 if a%2==0 else 34),.003)
        for a in range(0,16,2):
            if sec in(1,2,4):S.n('tamb',s+a,54,1,66 if a%4==2 else 40,.004)
        if b in(8,16,24,32):S.n('cym',s,49,12,92);S.n('timp',s,48 if b!=16 else 45,4,90)
        if b in(7,15,23,39):
            for i,(a,q) in enumerate(((8,50),(9,50),(10,48),(11,48),(12,45),(13,45),(14,43),(15,43))):S.n('drum',s+a,q,1,70+i*4,.003)
        if b==31:
            for i in range(32):S.n('drum',s+i*.5,38,.5,34+i*2.2,.002)
            for i in range(12):S.n('timp',s+8+i*.67,43,.6,46+i*4)
            for i,q in enumerate([55,57,59,60,62,64,65,67,69,71,72,74,76,77,79,81]):S.n('harp',s+8+i*.5,q,5,56+i*3,.002)
    for b in range(40):S.cc.setdefault('strings',[]).extend([((b*16+f*2)*S.st,86+f*4) for f in range(8)])
    P=dict(piano=dict(prog=0,db=-4,pan=-.15,rv=-12,hp=200,air=2,w=1.1),xylo=dict(prog=13,db=-9,pan=.4,rv=-8),violins=dict(prog=48,db=-3,pan=-.3,rv=-6,hp=220,w=1.3,air=3),trumpet=dict(prog=56,db=-9,pan=.28,rv=-6),
     glock=dict(prog=9,db=-12,pan=.5,rv=-6),horn=dict(prog=60,db=-8,pan=.3,rv=-5),clar=dict(prog=71,db=-4,pan=-.1,rv=-8),brass=dict(prog=61,db=-9,pan=.35,rv=-7,w=1.2),bass=dict(prog=33,db=-3,pan=0,rv=-30,hp=38,w=.2),
     comp=dict(prog=25,db=-11,pan=-.55,rv=-14,hp=200),stac=dict(prog=48,db=-11,pan=.5,rv=-8,hp=250),strings=dict(prog=48,db=-10,pan=0,rv=-5,w=1.6,hp=200),pizz=dict(prog=45,db=-7,pan=.45,rv=-8),harp=dict(prog=46,db=-11,pan=-.5,rv=-6),
     drum=dict(prog=0,drum=1,db=-1,pan=0,rv=-18,hp=38,w=1.),clap=dict(prog=0,drum=1,db=-9,pan=.08,rv=-9,hp=400),hat=dict(prog=0,drum=1,db=-17,pan=.3,rv=-22,hp=3000),tamb=dict(prog=0,drum=1,db=-17,pan=-.45,rv=-12,hp=1500),
     cym=dict(prog=0,drum=1,db=-12,pan=-.2,rv=-8,hp=350,w=1.3),timp=dict(prog=47,db=-8,pan=.1,rv=-6,hp=50))
    return mixdown(S,P,1.5,-10,'show',-16)
if __name__=='__main__':
    k=sys.argv[1];y=dict(closet=closet,show=show)[k]();sf.write(f'{WORK}/wav/bgm_{k}.wav',y,SR,subtype='PCM_16');print(k,len(y)/SR)
