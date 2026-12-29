import soundfile as sf,numpy as np,subprocess,glob,os
from dsp import WORK
W=WORK+'/wav/';O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/audio/');PAD=9600  # src/core/audio.ts 의 LOOP_PAD_S × 48000
for f in sorted(glob.glob(W+'*.wav')):
    k=os.path.basename(f)[:-4];y,sr=sf.read(f);src=f
    if k.startswith('bgm'):
        y=np.vstack([y[-PAD:],y,y[:PAD]]);src=f'{WORK}/{k}_pad.wav';sf.write(src,y,sr,subtype='PCM_16');print(k,(len(y)-2*PAD)/sr)
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-c:a','libmp3lame','-q:a','3' if k[0]=='b' else '4','-map_metadata','-1',O+k+'.mp3'],check=True)
