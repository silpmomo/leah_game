"""공용 DSP: 스템 렌더 호출, 공간계(스테레오 리버브), EQ, 리미터."""
import numpy as np, json, subprocess, os
from scipy import signal
SR=48000
WORK=os.environ.get('WORK','/tmp/leah_audio'); os.makedirs(WORK+'/wav',exist_ok=True)
RENDER=os.path.join(os.path.dirname(os.path.abspath(__file__)),'render.cjs'); FONT=os.environ.get('FONT','MS Basic.sf3')
def render(jobs,tag):
    d=f'{WORK}/{tag}'; os.makedirs(d,exist_ok=True); json.dump(jobs,open(d+'/jobs.json','w'))
    subprocess.run(['node',RENDER,FONT,d+'/jobs.json',d],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    return {j['name']:np.fromfile(f"{d}/{j['name']}.f32",dtype=np.float32).reshape(-1,2).astype(float) for j in jobs}
def db(x): return 10**(x/20)
def filt(x,kind,f,order=2): return signal.sosfilt(signal.butter(order,f,kind,fs=SR,output='sos'),x,axis=0)
def shelf(x,f,g,hi=True):
    A=10**(g/40);w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2*2**.5;s=1 if hi else -1;q=2*A**.5*al
    b=[A*((A+1)+s*(A-1)*c+q),-2*s*A*((A-1)+s*(A+1)*c),A*((A+1)+s*(A-1)*c-q)]
    a=[(A+1)-s*(A-1)*c+q,2*s*((A-1)-s*(A+1)*c),(A+1)-s*(A-1)*c-q]
    return signal.lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
def pan(x,p,width=1.):
    m=x.mean(1);s=(x[:,0]-x[:,1])/2*width;a=(p+1)*np.pi/4
    return np.stack([(m+s)*np.cos(a),(m-s)*np.sin(a)],1)*2**.5
def ir(t60,pre=.018,bright=6500,seed=3,early=True):
    r=np.random.default_rng(seed);n=int(SR*t60*1.2);t=np.arange(n)/SR
    x=r.standard_normal((n,2));lo=filt(x,'lowpass',900);hi=filt(x-lo,'lowpass',bright)
    y=lo*np.exp(-6.9*t/t60)[:,None]+hi*np.exp(-6.9*t/(t60*.55))[:,None]
    y*=(1-np.exp(-t/.012))[:,None]; y=filt(y,'highpass',180)
    y/=np.sqrt((y**2).sum(0)); k=int(pre*SR); y=np.vstack([np.zeros((k,2)),y])
    if early:
        for i in range(9):
            y[int((.006+.007*i+r.random()*.004)*SR),i%2]+=.22*.82**i
    return y
def conv(x,h): return np.stack([signal.fftconvolve(x[:,i],h[:,i]) for i in(0,1)],1)
def limit(x,ceil=-1.):
    c=db(ceil);pk=np.abs(signal.resample_poly(x,4,1,axis=0)).max(1);pk=pk[:len(x)*4].reshape(-1,4).max(1)
    g=np.minimum(1,c/np.maximum(pk,1e-9));w=int(.004*SR)
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    g=uniform_filter1d(minimum_filter1d(g,2*w+1,mode='wrap'),w,mode='wrap');return x*g[:,None]
