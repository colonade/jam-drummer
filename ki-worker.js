// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Rechnet die Magenta-Modelle im Hintergrund, damit Takt und Bedienung nicht stocken. Die Bibliotheken liegen in lib/ (Apache 2.0),
   die Gewichte kommen beim ersten Mal von Googles Speicher und bleiben danach im Browser (Cache „jd-modelle-1"), auch ohne Netz.
   Anfrage {id, op, model, ...}, Antwort {id, ok} oder {id, err}; dazwischen {id, say} mit dem Ladestand. */
'use strict';
const BASE='https://storage.googleapis.com/magentadata/js/checkpoints/',STORE='jd-modelle-1';
const MODELS={tap2:'groovae/tap2drum_2bar',tap4:'groovae/tap2drum_4bar',hum:'music_vae/groovae_2bar_humanize',groove4:'music_vae/groovae_4bar',rnn:'music_rnn/drum_kit_rnn'};
/* Abrufe unter BASE zuerst aus dem Speicher beantworten */
const netFetch=self.fetch.bind(self);
self.fetch=async(req,init)=>{
  const url=typeof req==='string'?req:req.url;if(!url.startsWith(BASE))return netFetch(req,init);
  let c=null;try{c=await caches.open(STORE);const hit=await c.match(url);if(hit)return hit;}catch(e){}
  let r;try{r=await netFetch(url);}catch(e){throw new Error('Googles Speicher ist nicht erreichbar');}
  if(!r.ok)throw new Error('Googles Speicher antwortet mit Fehler '+r.status);
  if(c)try{await c.put(url,r.clone());}catch(e){}                            // Speicher voll: dann eben ohne
  return r;
};
let libs=false,tfOk=false;const live={};
function loadTf(){if(!tfOk)importScripts('lib/tf-2.8.6.min.js');tfOk=true;}
function load(){if(libs)return;loadTf();importScripts('lib/magenta-core-1.23.1.js','lib/magenta-music_vae-1.23.1.js','lib/magenta-music_rnn-1.23.1.js');libs=true;}
async function model(k,say){
  if(live[k])return live[k];
  const p=(async()=>{say('Lade Bibliothek …');load();await tf.ready();say('Lade Modell …');
    const m=k==='rnn'?new music_rnn.MusicRNN(BASE+MODELS[k]):new music_vae.MusicVAE(BASE+MODELS[k]);await m.initialize();return m;})();
  live[k]=p;p.catch(()=>{delete live[k];});return p;
}
/* Drum-Stem-Erkennung: Google bietet nur das Zip mit dem ganzen Trainingsstand an (26 MB). Behalten werden die 5 MB, die gebraucht werden */
const STEM_KEY=BASE+'jam-drummer/oaf-drums-1.bin';
async function stemWeights(say){
  let c=null;try{c=await caches.open(STORE);const h=await c.match(STEM_KEY);if(h){const b=await h.arrayBuffer();if(b.byteLength===JDStem.SIZE*4)return new Float32Array(b);}}catch(e){}
  if(typeof DecompressionStream==='undefined')throw new Error('Dieser Browser ist dafür zu alt');
  say('Lade Modell (einmalig 26 MB) …');let r;try{r=await netFetch(JDStem.ZIP);}catch(e){throw new Error('Googles Speicher ist nicht erreichbar');}
  if(!r.ok)throw new Error('Googles Speicher antwortet mit Fehler '+r.status);
  const all=+r.headers.get('Content-Length')||25658703,rd=r.body.getReader(),parts=[];let n=0,p=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;const q=Math.min(99,Math.floor(100*n/all));if(q>=p+5){p=q;say('Lade Modell (einmalig 26 MB) … '+q+' %');}}
  say('Entpacke Modell …');
  const data=await JDStem.unzip(await new Blob(parts).arrayBuffer(),JDStem.ZIP_DATA,async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
  const w=JDStem.cut(data);if(!w.every(Number.isFinite))throw new Error('Die Modelldatei hat sich geändert und passt nicht mehr');
  if(c)try{await c.put(STEM_KEY,new Response(w.buffer));}catch(e){}
  return w;
}
function stemNet(say){
  if(live.stem)return live.stem;
  const p=(async()=>{say('Lade Bibliothek …');loadTf();if(typeof JDStem==='undefined')importScripts('stem-logik.js'+self.location.search);await tf.ready();return JDStem.net(tf,await stemWeights(say));})();
  live.stem=p;p.catch(()=>{delete live.stem;});return p;
}
const PITCH=[36,38,42,46,45,48,50,49,51],CLASS={};PITCH.forEach((p,c)=>{CLASS[p]=c;});
const SL=.125;                                                                // Länge eines Sechzehntels bei Tempo 120
const seq=(hits,n)=>({notes:hits.map(([s,c,v,o])=>({pitch:PITCH[c],quantizedStartStep:s,quantizedEndStep:s+1,startTime:(s+(o||0))*SL,endTime:(s+1)*SL,velocity:v,isDrum:true})),
  quantizationInfo:{stepsPerQuarter:4},totalQuantizedSteps:n,tempos:[{time:0,qpm:120}]});
const back=ns=>ns.notes.map(x=>{const p=x.startTime/SL,s=Math.max(0,Math.round(p));return[s,CLASS[x.pitch],Math.max(1,x.velocity||1),p-s];}).filter(h=>h[1]!==undefined);
const rows=async t=>{const a=await t.array();t.dispose();return a;};
const OPS={
  load:async(m)=>({backend:tf.getBackend(),z:m.zDims||0}),
  enc:async(m,q)=>{const out=[];for(let i=0;i<q.seqs.length;i+=8)out.push(...await rows(await m.encode(q.seqs.slice(i,i+8).map(h=>seq(h,q.steps)))));return out;},
  dec:async(m,q)=>{const out=[];for(let i=0;i<q.zs.length;i+=8){const z=tf.tensor2d(q.zs.slice(i,i+8)),r=await m.decode(z,q.temp||undefined,undefined,4,120);z.dispose();out.push(...r.map(back));}return out;},
  /* Rohwerte des humanize-Modells: Anschlag und Versatz für jedes Feld, auch dort, wo es selbst nicht schlagen würde */
  raw:async(m,q)=>{const z=await m.encode([seq(q.hits,q.steps)]),t=await m.decodeTensors(z);z.dispose();
    const d=await t.data(),split=t.shape[2]===3;t.dispose();const h=[],v=[],o=[];
    for(let s=0;s<q.steps;s++)for(let c=0;c<9;c++){const b=s*27,i=split?[b+c*3,b+c*3+1,b+c*3+2]:[b+c,b+9+c,b+18+c];h.push(d[i[0]]);v.push(d[i[1]]);o.push(-d[i[2]]/2);}
    return{h,v,o};},
  cont:async(m,q)=>{const out=[];for(let i=0;i<q.n;i++){const r=await m.continueSequence(seq(q.hits,q.steps),q.add,q.temp);out.push(r.notes.map(x=>[x.quantizedStartStep,CLASS[x.pitch],90,0]).filter(h=>h[1]!==undefined));}return out;}
};
async function have(){const c=await caches.open(STORE),out={};
  for(const k in MODELS){const u=BASE+MODELS[k],man=await c.match(u+'/weights_manifest.json');let ok=!!man&&!!await c.match(u+'/config.json');
    if(ok)for(const g of await man.json())for(const p of g.paths)if(!await c.match(u+'/'+p))ok=false;
    out[k]=ok;}
  out.stem=!!await c.match(STEM_KEY);
  return out;}
let chain=Promise.resolve();                                                 // eine Rechnung nach der anderen
self.onmessage=e=>{const q=e.data,say=t=>postMessage({id:q.id,say:t});
  chain=chain.then(async()=>{try{let r;
    if(q.op==='have')r=await have();
    else if(q.op==='wipe'){for(const k in live)delete live[k];r=await caches.delete(STORE);}
    else if(q.model==='stem'){const m=await stemNet(say);if(q.op==='load')r={backend:tf.getBackend()};else{say('Höre die Spur durch …');const s=JDStem.melspec(q.x);r=await m.run(s,f=>say('Erkenne Schläge … '+Math.round(100*f)+' %'));}}
    else{const m=await model(q.model,say);say('Rechne …');r=await OPS[q.op](m,q);}
    postMessage({id:q.id,ok:r});}catch(err){postMessage({id:q.id,err:String(err&&err.message||err)});}});};
