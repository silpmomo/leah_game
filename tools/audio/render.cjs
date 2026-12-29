// usage: node render.cjs font jobs.json outdir
const fs=require('fs');const P=require('path').dirname(require.resolve('js-synthesizer/package.json'))+'/';
const Mod=require(P+'externals/libfluidsynth-2.4.6-with-libsndfile.js');
const JS=require(P+'dist/js-synthesizer.js');
JS.Synthesizer.initializeWithFluidSynthModule(Mod);
(async()=>{await JS.waitForReady();const font=fs.readFileSync(process.argv[2]);
const font_ab=font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength);
const jobs=JSON.parse(fs.readFileSync(process.argv[3]));const SR=48000;
const s=new JS.Synthesizer();s.init(SR,{gain:0.6,polyphony:256,reverbActive:false,chorusActive:false,interpolation:7});
const id=await s.loadSFont(font_ab);
for(const j of jobs){s.midiAllSoundsOff();s.midiSystemReset?.();
 s.midiProgramSelect(j.ch,id,j.bank,j.prog);
 const N=Math.ceil(j.len*SR),L=new Float32Array(N),R=new Float32Array(N);let p=0;
 const ev=j.ev.sort((a,b)=>a[0]-b[0]);
 const run=t=>{while(p<t){const n=Math.min(t-p,8192);s.render([L.subarray(p,p+n),R.subarray(p,p+n)]);p+=n}};
 for(const e of ev){run(Math.min(N,Math.round(e[0]*SR)));
  if(e[1]=='on')s.midiNoteOn(j.ch,e[2],e[3]);else if(e[1]=='off')s.midiNoteOff(j.ch,e[2]);else s.midiControl(j.ch,e[2],e[3])}
 run(N);const o=new Float32Array(N*2);for(let i=0;i<N;i++){o[2*i]=L[i];o[2*i+1]=R[i]}
 fs.writeFileSync(process.argv[4]+'/'+j.name+'.f32',Buffer.from(o.buffer))}
process.exit(0)})();
