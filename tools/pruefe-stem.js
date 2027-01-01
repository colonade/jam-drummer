// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Prüft stem-logik.js ohne Modell und Netz: Spektrum, Tempo und Eins an den 433 Aufnahmen, Umrechnung in Takte, langsam wanderndes Tempo.
   Aufruf: node tools/pruefe-stem.js */
'use strict';
const S=require('../stem-logik.js'),K=require('../ki-logik.js'),E=require('../engine.js'),fs=require('fs'),path=require('path'),dir=path.join(__dirname,'..','gmd');
let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FEHLER: '+t);}};
/* Spektrum: ein Ton liegt im richtigen Band, das Lauteste minus 80 dB ist der Boden */
for(const f of[100,1000,8000]){const x=Float32Array.from({length:S.SR},(_,i)=>.2*Math.sin(2*Math.PI*f*i/S.SR)),m=S.melspec(x),t=40*S.MEL,r=[...m.d.subarray(t,t+S.MEL)],k=r.indexOf(Math.max(...r)),
  mel=z=>2595*Math.log10(1+z/700),c=700*(10**((mel(30)+(mel(S.SR/2)-mel(30))*(k+1)/(S.MEL+1))/2595)-1);
  ok(Math.abs(c/f-1)<.12,'Ton '+f+' Hz liegt bei '+c.toFixed(0));ok(m.n===1+Math.floor(x.length/S.HOP),'Zahl der Bilder');const lo=m.d.reduce((a,b)=>Math.min(a,b)),hi=m.d.reduce((a,b)=>Math.max(a,b));ok(hi-lo<=80.001,'80 dB Umfang');}
/* Bekannte Schläge → Tempo, Eins, Takte */
const ix=JSON.parse(fs.readFileSync(path.join(dir,'index.json'))),F={},base=K.GV.map(g=>g==='bell'?'bell':['kick','snare','hat','hat','tom1','tom1','tom1','crash','ride'][K.CLS[g]]);
const make=(b,B,off)=>{const H=[];b.forEach((a,k)=>{for(let i=0;i+2<a.length;i+=3)H.push([off+(k+a[i]/ix.res/384)*B,base[a[i+1]],a[i+2],1]);});return H.sort((x,y)=>x[0]-y[0]);};
let g=0,t=0,o=0,one=0,drift=0;
for(const e of ix.grooves){if(e[4]<4)continue;const f=F[e[1]]=F[e[1]]||JSON.parse(fs.readFileSync(path.join(dir,e[1]+'.json'))),b=f[e[0]].slice(0,12),B=240/e[3],H=make(b,B,1.3);if(H.length<12)continue;
  g++;const G=S.grid(H,1.3+b.length*B,{});if(!G)continue;const r=G.bpm/e[3];if(Math.abs(r-1)<.025)t++;else if(Math.abs(r-2)<.05||Math.abs(r-.5)<.0125)o++;
  if(Math.abs(r-1)<.025){const d=[];for(let k=0;k<G.bars;k++){const q=(S.toTime(G.beats,G.one+4*k)-1.3)/B;d.push(Math.abs(q-Math.round(q)));}if(d.sort((x,y)=>x-y)[d.length>>1]<.03)one++;}
  const c=S.bars(H,G,0,Math.min(4,G.bars),K.GV);ok(c.every(a=>a.length%3===0&&a.every((x,i)=>i%3!==0||x>=0&&x<384&&(i<3||x>=a[i-3]))),'Lagen im Takt '+e[0]);}
console.log('Tempo richtig '+Math.round(100*t/g)+' %, halb oder doppelt '+Math.round(100*o/g)+' %, Eins richtig '+Math.round(100*one/g)+' % von '+g+' Aufnahmen');
ok(t/g>.85&&(t+o)/g>.93,'Tempo-Erkennung ist schlechter geworden');ok(one/g>.6,'Eins-Erkennung ist schlechter geworden');
/* Vorgabe aus zwei Takten, acht Mal, Tempo wandert von 100 auf 106: Jeder Ausschnitt ergibt wieder die Vorgabe */
{const pat=[[0,0],[2,2],[4,1],[4,2],[6,2],[8,2],[10,0],[12,1],[14,2],[16,0],[18,2],[20,1],[22,2],[23,0],[24,2],[26,0],[28,1],[30,2]],H=[];let T=.4;
 for(let s=0;s<256;s++){pat.forEach(([q,c])=>{if(q===s%32)H.push([T,['kick','snare','hat'][c],[110,105,70][c],1]);});T+=15/(100+6*s/256);}
 const G=S.grid(H,T,{}),want=pat.map(x=>x.join()).sort().join(' ');ok(G&&G.bars===16,'16 Takte: '+(G&&G.bars));
 for(let a=0;a<14;a+=2){const h=K.fromBars(S.bars(H,G,a,2,K.GV),1).map(x=>[x[0]===31&&x[3]>.45?0:x[0],x[1]].join()).sort().join(' ');ok(h===want,'Ausschnitt ab Takt '+(a+1)+' stimmt');drift++;}
 ok(Math.abs(S.barBpm(G,0,2)-100.3)<1.2&&Math.abs(S.barBpm(G,12,2)-105)<1.2,'Tempo des Ausschnitts '+S.barBpm(G,0,2).toFixed(1)+' / '+S.barBpm(G,12,2).toFixed(1));
 const bb=S.bars(H,G,0,2,K.GV);ok(E.gTri(bb.flat(),0)!==1,'gerade erkannt');ok(S.typical(H,G,2,K.GV)%2===0,'typischer Ausschnitt beginnt auf gerader Taktzahl');}
console.log(bad?bad+' von '+n+' Prüfungen fehlgeschlagen':n+' Prüfungen bestanden');process.exit(bad?1:0);
