// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Aus einer Schlagzeugspur (Ton) wird ein Groove: alles Rechnen ohne Bildschirm und Netz. Läuft im Browser (window.JDStem), im
   Hintergrund (ki-worker.js) und in Node (tools/pruefe-stem.js).
   Modell: „Onsets and Frames" für Schlagzeug von Google Magenta (Callender, Hawthorne, Engel 2020). Genutzt werden nur die Zweige für
   Anschläge und Anschlagstärke. Es kennt sieben Klassen; offene und geschlossene Hi-Hat unterscheidet es nicht. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.JDStem=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
const SR=44100,HOP=512,NFFT=2048,MEL=250,FPS=SR/HOP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- Gewichte ----------
   Im Zip von Google liegt ein Trainingsstand mit allem, was zum Weitertrainieren nötig ist (28 MB). Gebraucht werden daraus diese
   Abschnitte, zusammen knapp 5 MB: [Name, Anfang in der Datei, Länge in Zahlen] */
const ZIP='https://storage.googleapis.com/magentadata/models/onsets_frames_transcription/e-gmd_checkpoint.zip',ZIP_DATA='model.ckpt-569400.data-00000-of-00001';
const PARTS=(()=>{
  const conv=(p,a,inn)=>{let o=a,n=[16,16,32],c=inn,out=[];n.forEach((f,i)=>{for(const k of['beta','mean','var']){out.push([p+i+k,o,f]);o+=4*f;}const w=9*c*f;out.push([p+i+'w',o,w]);o+=4*w;c=f;});return out;};
  return[...conv('o',13045416,1),['ofb',13074408,256],['ofw',13075432,1984*256],['bwb',15107048,256],['bwk',15108072,320*256],['fwb',15435752,256],['fwk',15436776,320*256],['oob',15764456,88],['oow',15764808,128*88],
    ...conv('v',25640916,1),['vfb',25669908,256],['vfw',25670932,1984*256],['vob',27702548,88],['vow',27702900,256*88]];
})();
const SIZE=PARTS.reduce((s,p)=>s+p[2],0);
/* data: Uint8Array der Datei → ein zusammenhängendes Float32Array in der Reihenfolge von PARTS */
function cut(data){const out=new Float32Array(SIZE);let o=0;for(const[,a,n]of PARTS){out.set(new Float32Array(data.slice(a,a+4*n).buffer),o);o+=n;}return out;}
function weights(all){const w={};let o=0;for(const[k,,n]of PARTS){w[k]=all.subarray(o,o+n);o+=n;}return w;}
/* Datei aus einem Zip holen (nur gepackt mit „deflate" oder ungepackt). inflate: Bytes → Bytes */
async function unzip(buf,name,inflate){
  const d=new DataView(buf),n=d.byteLength;let e=n-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('Die Modelldatei ist unvollständig');
  let p=d.getUint32(e+16,true);
  for(let k=d.getUint16(e+10,true);k--;){const nl=d.getUint16(p+28,true),nm=String.fromCharCode(...new Uint8Array(buf,p+46,nl));
    if(nm===name){const h=d.getUint32(p+42,true),s=h+30+d.getUint16(h+26,true)+d.getUint16(h+28,true),b=new Uint8Array(buf,s,d.getUint32(p+20,true));return d.getUint16(p+10,true)?inflate(b):b;}
    p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true);}
  throw new Error('In der Modelldatei fehlt ein Teil');
}

/* ---------- Spektrum ----------
   Wie librosa: Fenster Hann, Mitte auf dem Bild, 250 Bänder (HTK) ab 30 Hz mit gleicher Fläche, in dB, höchstens 80 dB unter dem Lautesten */
let bank=null;
function melBank(){
  if(bank)return bank;const m=f=>2595*Math.log10(1+f/700),inv=x=>700*(Math.pow(10,x/2595)-1),a=m(30),b=m(SR/2),pt=Array.from({length:MEL+2},(_,i)=>inv(a+(b-a)*i/(MEL+1)));
  bank=[];for(let i=0;i<MEL;i++){const[l,c,r]=[pt[i],pt[i+1],pt[i+2]],q=[],s=Math.max(0,Math.floor(l*NFFT/SR));let from=-1;
    for(let k=s;k<=NFFT/2&&k*SR/NFFT<r;k++){const f=k*SR/NFFT,v=Math.max(0,Math.min((f-l)/(c-l),(r-f)/(r-c)))*2/(r-l);if(from<0){if(v<=0)continue;from=k;}q.push(v);}
    bank.push([Math.max(0,from),Float64Array.from(q)]);}
  return bank;
}
function fft(re,im){
  const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  if(!fft.c||fft.n!==n){fft.n=n;fft.c=Float64Array.from({length:n/2},(_,i)=>Math.cos(2*Math.PI*i/n));fft.s=Float64Array.from({length:n/2},(_,i)=>-Math.sin(2*Math.PI*i/n));}
  const C=fft.c,S=fft.s;
  for(let L=2;L<=n;L<<=1){const h=L>>1,st=n/L;for(let i=0;i<n;i+=L)for(let k=0;k<h;k++){const c=C[k*st],s=S[k*st],a=i+k,b=a+h,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;}}
}
/* x: Mono, 44,1 kHz → {n, d: Float32Array n×250}. Der Pegel wird auf 0,9 Spitze gebracht */
function melspec(x){
  let pk=0;for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>pk)pk=a;}
  const g=pk>1e-6?.9/pk:1,n=1+Math.floor(x.length/HOP),d=new Float32Array(n*MEL),B=melBank(),re=new Float64Array(NFFT),im=new Float64Array(NFFT),P=new Float64Array(NFFT/2+1);
  const win=Float64Array.from({length:NFFT},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/NFFT));let top=-1e9;
  const at=t=>{const s=t*HOP-NFFT/2;return s;};
  for(let t=0;t<n;t+=2){                                                       // zwei Bilder je Transformation: eins im Realteil, eins im Imaginärteil
    const a=at(t),b=at(t+1);for(let i=0;i<NFFT;i++){const p=a+i,q=b+i;re[i]=p>=0&&p<x.length?x[p]*g*win[i]:0;im[i]=q>=0&&q<x.length?x[q]*g*win[i]:0;}
    fft(re,im);
    for(let u=0;u<2&&t+u<n;u++){
      for(let k=0;k<=NFFT/2;k++){const j=(NFFT-k)%NFFT,r=u?(im[k]+im[j])/2:(re[k]+re[j])/2,m=u?(re[j]-re[k])/2:(im[k]-im[j])/2;P[k]=r*r+m*m;}
      for(let i=0;i<MEL;i++){const[f,w]=B[i];let s=0;for(let k=0;k<w.length;k++)s+=w[k]*P[f+k];const v=10*Math.log10(Math.max(1e-10,s));d[(t+u)*MEL+i]=v;if(v>top)top=v;}
    }
  }
  for(let i=0;i<d.length;i++)if(d[i]<top-80)d[i]=top-80;
  return{n,d};
}

/* ---------- Modell ----------
   Faltungen rechnet TensorFlow.js (Grafikchip), die Rückkopplung läuft Bild für Bild und deshalb in einfachem JavaScript.
   Klassen in der Ausgabe: Bassdrum, Snare, Toms, Hi-Hat, Ride, Ride-Glocke, Crash */
const PITCH=[36,38,48,46,51,53,49].map(p=>p-21),NC=7;
function net(tf,all){
  const w=weights(all),branch=p=>{let c=1;const L=[16,16,32].map((f,i)=>{
      /* Die Normierung steckt in Gewichten und Verschiebung, so bleibt nur eine Faltung */
      const k=w[p+i+'w'],q=new Float32Array(k.length),b=new Float32Array(f);
      for(let j=0;j<k.length;j++)q[j]=k[j]/Math.sqrt(w[p+i+'var'][j%f]+1e-3);for(let j=0;j<f;j++)b[j]=w[p+i+'beta'][j]-w[p+i+'mean'][j]/Math.sqrt(w[p+i+'var'][j]+1e-3);
      const r=[tf.tensor4d(q,[3,3,c,f]),tf.tensor1d(b)];c=f;return r;});
    return{L,fw:tf.tensor2d(w[p+'fw'],[1984,256]),fb:tf.tensor1d(w[p+'fb'])};};
  const O=branch('o'),V=branch('v'),vw=tf.tensor2d(w.vow,[256,88]),vb=tf.tensor1d(w.vob);
  const run=(x,B)=>{B.L.forEach(([k,b],i)=>{x=tf.relu(tf.add(tf.conv2d(x,k,1,'same'),b));if(i)x=tf.maxPool(x,[1,2],[1,2],'valid');});return tf.relu(tf.add(tf.matMul(tf.reshape(x,[-1,1984]),B.fw),B.fb));};
  return{w,
    /* spec → {n, o, v}: Wahrscheinlichkeit und Stärke (0 bis 1) je Bild und Klasse */
    async run(spec,say){
      const n=spec.n,feat=new Float32Array(n*256),v=new Float32Array(n*NC),CH=512,PAD=3;
      for(let a=0;a<n;a+=CH){const e=Math.min(n,a+CH),p=Math.max(0,a-PAD),q=Math.min(n,e+PAD);
        const[f,u]=tf.tidy(()=>{const x=tf.tensor4d(spec.d.subarray(p*MEL,q*MEL),[1,q-p,MEL,1]),at=[a-p,0],sz=[e-a,-1];return[tf.slice(run(x,O),at,sz),tf.slice(tf.add(tf.matMul(run(x,V),vw),vb),at,sz)];});
        const[fd,ud]=[await f.data(),await u.data()];f.dispose();u.dispose();feat.set(fd,a*256);for(let t=0;t<e-a;t++)for(let c=0;c<NC;c++)v[(a+t)*NC+c]=ud[t*88+PITCH[c]];
        if(say)say(e/n);}
      return{n,o:onsets(w,feat,n),v};
    }};
}
/* Beide Richtungen der Rückkopplung und die Ausgabe. Tore in der Reihenfolge von TensorFlow: Eingang, Neues, Vergessen (+1), Ausgang */
function onsets(w,feat,n){
  const H=64,I=256,dir=(K,b,back)=>{
    const kt=new Float32Array(K.length);for(let i=0;i<I+H;i++)for(let j=0;j<4*H;j++)kt[j*(I+H)+i]=K[i*4*H+j];
    const out=new Float32Array(n*H),x=new Float32Array(I+H),c=new Float32Array(H),g=new Float32Array(4*H),sg=z=>1/(1+Math.exp(-z));
    for(let s=0;s<n;s++){const t=back?n-1-s:s;x.set(feat.subarray(t*I,(t+1)*I));
      for(let j=0;j<4*H;j++){let a=b[j];const r=j*(I+H);for(let i=0;i<I+H;i+=4)a+=kt[r+i]*x[i]+kt[r+i+1]*x[i+1]+kt[r+i+2]*x[i+2]+kt[r+i+3]*x[i+3];g[j]=a;}
      for(let j=0;j<H;j++){c[j]=c[j]*sg(g[2*H+j]+1)+sg(g[j])*Math.tanh(g[H+j]);const h=Math.tanh(c[j])*sg(g[3*H+j]);x[I+j]=h;out[t*H+j]=h;}}
    return out;};
  const f=dir(w.fwk,w.fwb,false),b=dir(w.bwk,w.bwb,true),o=new Float32Array(n*NC);
  for(let t=0;t<n;t++)for(let c=0;c<NC;c++){const p=PITCH[c];let a=w.oob[p];for(let j=0;j<H;j++)a+=f[t*H+j]*w.oow[j*88+p]+b[t*H+j]*w.oow[(H+j)*88+p];o[t*NC+c]=1/(1+Math.exp(-a));}
  return o;
}

/* ---------- Anschläge ----------
   → Liste [Zeit in s, Instrument, Anschlag 1 bis 127]. Instrument wie in der Engine. sens: -1 (nur Deutliches) bis 1 (auch Leises).
   Die Schwellen sind an 43 Aufnahmen mit bekannten Schlägen gewählt; Toms meldet das Modell gern zu viele, deshalb liegt ihre höher. */
const NAME=['kick','snare','tom','hat','ride','bell','crash'],THR=[.3,.3,.5,.3,.2,.2,.2],LAG=.009;
function hits(r,sens){
  const out=[],k=Math.pow(2.2,-(sens||0)),at=(t,c)=>t<0||t>=r.n?0:r.o[t*NC+c];
  for(let c=0;c<NC;c++){const thr=clamp(THR[c]*k,.04,.93);let last=-9;
    for(let t=0;t<r.n;t++){const a=at(t,c);if(a<thr||a<at(t-1,c)||a<at(t-2,c)||a<=at(t+1,c)||a<at(t+2,c)||t-last<3)continue;
      const l=at(t-1,c),h=at(t+1,c),q=l-2*a+h,f=q<-1e-6?clamp(.5*(l-h)/q,-.5,.5):0;last=t;
      out.push([Math.max(0,(t+f)/FPS+LAG),NAME[c],clamp(Math.round(r.v[t*NC+c]*127),12,127),a]);}}
  /* Ein Becken-Schlag ist eins von beiden: Bogen und Glocke des Ride zugleich gibt es nicht */
  return out.sort((a,b)=>a[0]-b[0]).filter((x,i,A)=>!(x[1]==='ride'||x[1]==='bell')||!A.some((y,j)=>j!==i&&(y[1]==='ride'||y[1]==='bell')&&Math.abs(y[0]-x[0])<.03&&(y[3]>x[3]||y[3]===x[3]&&j<i)));
}
/* Welches Tom? Nach der Tonhöhe der Trommel: stärkste Stelle zwischen 60 und 300 Hz kurz nach dem Schlag, Toms der Spur untereinander verglichen */
function tomNames(H,x){
  const T=H.filter(h=>h[1]==='tom');if(!T.length)return H;
  const pit=T.map(h=>{const n=4096,re=new Float64Array(n),im=new Float64Array(n),s=Math.round((h[0]+.015)*SR);for(let i=0;i<n;i++)re[i]=(x[s+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));fft(re,im);
    let b=6,m=0;for(let k=Math.ceil(60*n/SR);k<300*n/SR;k++){const p=re[k]*re[k]+im[k]*im[k];if(p>m){m=p;b=k;}}return b*SR/n;});
  T.forEach((h,i)=>{h[1]=pit[i]<105?'tom3':pit[i]<150?'tom2':'tom1';});return H;
}

/* ---------- Tempo und Takt ---------- */
const WT={kick:1,snare:1,crash:.6,ride:.5,bell:.5,hat:.5},wt=h=>(WT[h[1]]||.3)*(.3+h[2]/127);
/* Schläge pro Minute aus den Abständen: Wie gut passt die Spur, um ein, zwei und vier Viertel verschoben, auf sich selbst? */
function tempo(H){
  if(H.length<8)return 0;
  const bin=.01,n=Math.ceil(H[H.length-1][0]/bin)+8,mk=f=>{const e=new Float32Array(n);H.forEach(h=>{if(!f(h))return;const p=h[0]/bin,w=wt(h);for(let k=-3;k<=3;k++){const i=Math.round(p)+k;if(i>=0&&i<n)e[i]+=w*Math.exp(-((i-p)**2)/4);}});return e;};
  const low=mk(h=>h[1]==='kick'),sn=mk(h=>h[1]==='snare'),hi=mk(h=>h[1]!=='kick'&&h[1]!=='snare');
  const ac=(e,l)=>{const a=Math.floor(l),f=l-a;let s=0;for(let i=0;i+a+1<n;i++)if(e[i])s+=e[i]*(e[i+a]*(1-f)+e[i+a+1]*f);return s;},z=[low,sn,hi].map(e=>ac(e,0)||1);
  let best=0,bs=-1;const sc=b=>{const P=60/b/bin;let s=0;[low,sn,hi].forEach((e,k)=>{s+=[1,1,.7][k]*(.5*ac(e,P)+ac(e,2*P)+ac(e,4*P))/z[k];});return s*Math.exp(-.5*(Math.log2(b/108)/.55)**2);};
  for(let b=55;b<=200;b*=1.006){const s=sc(b);if(s>bs){bs=s;best=b;}}
  /* Verwandte Tempi (drei gegen vier, zwei gegen drei) passen auf sich selbst fast genauso gut. Es entscheidet, in welchem Raster die Schläge liegen */
  const W=H.map(wt),fit=b=>{let m=0;for(const u of[4,3]){const P=60/b/u,win=16*60/b;let s=0,w=0;
      for(let a=0;a<H.length;){let c=0,d=0,q=0,i=a;for(;i<H.length&&H[i][0]<H[a][0]+win;i++){const z=2*Math.PI*H[i][0]/P;c+=W[i]*Math.cos(z);d+=W[i]*Math.sin(z);q+=W[i];}s+=Math.hypot(c,d);w+=q;a=i;}
      m=Math.max(m,s/w*(u===3?.7:1));}return m;};
  const fine=b=>{let s=sc(b);for(const d of[.003,.0015,.0007])for(const f of[1-d,1+d]){const x=sc(b*f);if(x>s){s=x;b*=f;}}return[b,s*(.15+fit(b))];};
  return[1,3/4,4/3,2/3,3/2].map(f=>best*f).filter(b=>b>50&&b<210).map(fine).reduce((a,b)=>b[1]>a[1]?b:a)[0];
}
/* Zählzeiten über die ganze Spur. Der Abstand darf sich langsam ändern (Aufnahmen ohne Klick): Jede Zählzeit wird an den Schlägen in ihrer Nähe nachgestellt */
function beats(H,bpm,len){
  let P=60/bpm;const W=H.map(wt),c=[0,0,0,0].map(()=>0);
  /* Anfangslage: Winkel auf dem Achtelraster, dann die Hälfte mit mehr Bassdrum, Snare und Becken */
  const win=H.filter(h=>h[0]<H[0][0]+16*P);let best=0,bs=-1;
  for(let k=0;k<48;k++){const o=k*P/48;let s=0;win.forEach(h=>{const d=(h[0]-o)/P,r=d-Math.round(d),q=2*d-Math.round(2*d),w=wt(h);s+=w*(Math.exp(-((r/.05)**2))+.35*Math.exp(-((q/.1)**2)));});if(s>bs){bs=s;best=o;}}
  let b=best;while(b>H[0][0]-.3*P)b-=P;while(b<H[0][0]-.75*P)b+=P;
  const out=[];let i0=0;
  for(let g=0;b<len+P&&g<5000;g++){
    let s=0,w=0;while(i0<H.length&&H[i0][0]<b-P)i0++;
    for(let i=i0;i<H.length&&H[i][0]<b+2.2*P;i++){const d=(H[i][0]-b)/P,r=d-Math.round(2*d)/2,half=Math.round(2*d)%2;if(Math.abs(r)<.11){const x=W[i]*(half?.4:1);s+=x*r;w+=x;}}
    const r=w>.3?s/w:0;b+=.3*r*P;P=clamp(P*(1+.04*r),60/bpm*.94,60/bpm*1.06);out.push(b);b+=P;}
  /* Glätten: Gerade durch die Nachbarn. Sonst wackelt das Raster mit dem Timing des Drummers, und das soll gerade erhalten bleiben */
  const fit=(v,i)=>{let n=0,x=0,y=0,xx=0,xy=0;for(let k=Math.max(0,i-10);k<=Math.min(v.length-1,i+10);k++){const w=Math.exp(-(((k-i)/6)**2)),d=k-i;n+=w;x+=w*d;y+=w*v[k];xx+=w*d*d;xy+=w*d*v[k];}const q=n*xx-x*x;return q>1e-9?(y*xx-x*xy)/q:v[i];};
  const sm=out.map((_,i)=>fit(out,i));
  /* Die Nachführung hinkt bei wanderndem Tempo etwas nach: den Rest aus den Schlägen nahe der Zählzeiten bestimmen und ebenso geglättet abziehen */
  const e=sm.map(()=>[0,0]);H.forEach((h,i)=>{const p=toBeat(sm,h[0]),k=Math.round(p),d=p-k;if(k>=0&&k<sm.length&&Math.abs(d)<.13){e[k][0]+=W[i]*d;e[k][1]+=W[i];}});
  return sm.map((t,i)=>{let a=0,w=1e-6;for(let k=Math.max(0,i-8);k<=Math.min(sm.length-1,i+8);k++){const g=Math.exp(-(((k-i)/4)**2));a+=g*e[k][0];w+=g*e[k][1];}return t+a/w*(60/bpm);});
}
/* Zeit → Lage in Vierteln auf den Zählzeiten (auch davor und dahinter) */
function toBeat(B,t){
  let a=0,b=B.length-1;if(b<1)return 0;while(b-a>1){const m=(a+b)>>1;if(B[m]<=t)a=m;else b=m;}return a+(t-B[a])/(B[b]-B[a]);
}
const toTime=(B,p)=>{const i=clamp(Math.floor(p),0,B.length-2);return B[i]+(p-i)*(B[i+1]-B[i]);};
/* Wo ist die Eins? Bassdrum und Crash sprechen für die erste Zählzeit, Snare für zwei und vier */
function downbeat(H,B){
  const s=[0,0,0,0];H.forEach(h=>{const p=toBeat(B,h[0]),k=Math.round(p);if(Math.abs(p-k)>.13)return;const v=h[2]/127,m=j=>((k-j)%4+4)%4;
    if(h[1]==='kick'){s[m(0)]+=v;s[m(2)]+=.55*v;}else if(h[1]==='snare'){s[m(1)]+=v;s[m(3)]+=v;s[m(0)]-=.6*v;s[m(2)]-=.6*v;}else if(h[1]==='crash')s[m(0)]+=2.5*v;});
  /* Aufnahmen und Schleifen beginnen meist auf der Eins: ein kleiner Zuschlag */
  {const p=Math.round(toBeat(B,H[0][0]));s[((p%4)+4)%4]+=.07*H.reduce((a,h)=>a+(h[1]==='kick'||h[1]==='snare'?h[2]/127:0),0);}
  /* s[j]: Beleg dafür, dass die Zählzeiten j, j+4 … Einsen sind */
  return s.indexOf(Math.max(...s));
}
/* Alles zusammen. o: {bpm: vorgegeben oder 0, shift: Verschiebung der Eins in Vierteln} → {bpm, beats, one, bars} */
function grid(H,len,o){
  const bpm=(o&&o.bpm)||tempo(H);if(!bpm)return null;
  const B=beats(H,bpm,len);if(B.length<5)return null;
  const one=downbeat(H,B)+((o&&o.shift)||0),first=Math.ceil((-.25-one)/4),bars=Math.max(1,Math.floor((toBeat(B,H[H.length-1][0])-one-first*4)/4+.9));
  return{bpm,beats:B,one:one+first*4,bars};
}
/* Takte im Format der Sammlung [Lage in 1/384 Takt, Spielweise, Anschlag, ...] ab Takt a. Ein Schlag knapp vor der Eins gehört ans Ende der Schleife. gv: Liste der Spielweisen (JDKi.GV) */
function bars(H,G,a,n,gv){
  const out=Array.from({length:n},()=>[]),L=n*384,s=G.one+a*4,seen=new Map();
  H.forEach(h=>{let p=Math.round((toBeat(G.beats,h[0])-s)*96*4)/4;if(p<-12||p>=L-12)return;if(p<0)p+=L;p=Math.min(p,L-1);
    const d=gv.indexOf(h[1]);if(d<0)return;const k=d+'|'+Math.round(p/12),o=seen.get(k);if(o){if(h[2]>o[2])o[2]=h[2];return;}const e=[p,d,h[2]];seen.set(k,e);const b=Math.floor(p/384);e[0]=p-b*384;out[b].push(e);});
  return out.map(b=>b.sort((x,y)=>x[0]-y[0]).flat());
}
const barBpm=(G,a,n)=>{const s=G.one+a*4;return 240*n/(toTime(G.beats,s+4*n)-toTime(G.beats,s));};
/* Der typischste Ausschnitt: n Takte, die den übrigen im Schnitt am ähnlichsten sind und nicht leer. Erster und letzter Takt zählen weniger */
function typical(H,G,n,gv){
  const N=G.bars;if(N<=n)return 0;const S=bars(H,G,0,N,gv).map(b=>{const s=new Set();for(let i=0;i<b.length;i+=3)s.add(Math.round(b[i]/24)*32+b[i+1]);return s;});
  const sim=(a,b)=>{let c=0;a.forEach(x=>{if(b.has(x))c++;});const u=a.size+b.size-c;return u?c/u:0;},m=S.map((a,i)=>a.size<3?0:S.reduce((s,b,j)=>i===j?s:s+sim(a,b),0)/(N-1)-(i===0||i===N-1?.05:0));
  let best=0,bs=-1;for(let i=0;i+n<=N;i++){let s=0;for(let k=0;k<n;k++)s+=m[i+k];s/=n;if(i%n===0)s+=.01;if(s>bs+1e-9){bs=s;best=i;}}return best;
}
return{SR,HOP,MEL,NC,ZIP,ZIP_DATA,SIZE,cut,unzip,melspec,net,onsets,hits,tomNames,tempo,beats,toBeat,toTime,downbeat,grid,bars,barBpm,typical};
});
