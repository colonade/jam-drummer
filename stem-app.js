// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Drum-Stem → Groove: Datei lesen, im Hintergrund erkennen lassen (ki-worker.js), Ausschnitt wählen, nachbessern, spielen, ablegen.
   Gerechnet wird in stem-logik.js. Wird wie ki-app.js vor dem Hauptteil geladen; stemInit() läuft danach. Die Tondatei verlässt das Gerät nicht. */
'use strict';
const STEM={x:null,name:'',r:null,H:[],G:null,n:2,a:0,sens:0,shift:0,bpm:0,bars:null,tri:false,g:null,busy:false,src:null,found:0,alt:0};
const STEM_MAX=8*60;                                                          // Sekunden
const STEM_ROWS=[['Crash','240,138,93',['crash']],['Ride','94,214,190',['ride','bell']],['Hi-Hat','57,182,242',['hat','ohat']],['Snare','243,241,234',['snare']],['Toms','183,156,247',['tom1','tom2','tom3']],['Bassdrum','245,179,46',['kick']]];
const stemMsg=(t,c)=>{const m=$('stMsg');m.textContent=t;m.className='msg'+(c?' '+c:'');};

/* Eine oder mehrere Dateien → eine Mono-Spur mit 44,1 kHz. Mehrere gelten als Einzelspuren derselben Aufnahme und werden übereinandergelegt */
async function stemRead(files){
  let x=null;
  for(const f of files){
    let b;try{b=await new OfflineAudioContext(1,1,JDStem.SR).decodeAudioData(await f.arrayBuffer());}catch(e){throw new Error('„'+f.name+'" lässt sich nicht als Ton lesen');}
    if(b.duration>STEM_MAX)throw new Error('„'+f.name+'" ist länger als '+STEM_MAX/60+' Minuten. Schneide die Spur vorher zu');
    const k=b.numberOfChannels;if(!x||b.length>x.length){const y=new Float32Array(b.length);if(x)y.set(x);x=y;}
    for(let c=0;c<k;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)x[i]+=d[i]/k;}
  }
  return x;
}
async function stemOpen(files){
  if(STEM.busy||!files.length)return;
  STEM.busy=true;stemQuiet();stemPaint();
  try{
    stemMsg('Lese die Datei …');const x=await stemRead(files);
    if(x.length<JDStem.SR*2)throw new Error('Die Spur ist zu kurz. Es sollten mindestens zwei Takte sein');
    if(!x.some(v=>Math.abs(v)>.002))throw new Error('Die Spur ist still');
    const t=performance.now(),r=await kiCall('stem','stem',{x},stemMsg);
    Object.assign(STEM,{x,r,name:files[0].name.replace(/\.[^.]*$/,'').slice(0,22),sens:0,shift:0,bpm:0,a:0,g:null,bars:null});$('stSens').value=0;
    stemHits();
    if(!STEM.G){STEM.r=null;throw new Error('Ich finde in der Spur zu wenige Schlagzeug-Schläge');}
    STEM.found=STEM.G.bpm;STEM.alt=0;STEM.a=JDStem.typical(STEM.H,STEM.G,stemN(),JDKi.GV);stemCut();
    stemMsg(STEM.H.length+' Schläge in '+STEM.G.bars+' Takten erkannt, in '+((performance.now()-t)/1000).toFixed(1).replace('.',',')+' s. Vorgeschlagen ist der typischste Ausschnitt.','ok');
  }catch(e){stemMsg('Das hat nicht geklappt: '+(e&&e.message||e)+'.'+(navigator.onLine?'':kiNet()),'bad');}
  STEM.busy=false;stemPaint();
}
const stemN=()=>STEM.G?Math.min(STEM.n,STEM.G.bars):STEM.n;
function stemHits(){STEM.H=JDStem.tomNames(JDStem.hits(STEM.r,STEM.sens),STEM.x);stemGrid();}
function stemGrid(){STEM.G=STEM.H.length<8?null:JDStem.grid(STEM.H,STEM.x.length/JDStem.SR,{bpm:STEM.bpm,shift:STEM.shift});}
/* Ausschnitt neu schneiden; von Hand geänderte Schläge gehen dabei verloren */
function stemCut(){
  const G=STEM.G;if(!G){STEM.bars=null;STEM.g=null;return;}
  const n=stemN();STEM.a=Math.max(0,Math.min(G.bars-n,STEM.a));STEM.bars=JDStem.bars(STEM.H,G,STEM.a,n,JDKi.GV);
  STEM.tri=JDEngine.gTri(STEM.bars.flat(),0)===1;stemMake();
}
/* Groove aus den Takten bauen. Läuft gerade die vorige Fassung, geht es ab dem nächsten Takt nahtlos mit der neuen weiter */
function stemMake(){
  const old=STEM.g,bpm=Math.max(40,Math.min(220,Math.round(JDStem.barBpm(STEM.G,STEM.a,stemN())))),some=STEM.bars.some(b=>b.length);
  if(!some){STEM.g=null;return;}
  const g=kiGroove(STEM.bars.map(b=>b.slice()),'Stem: '+STEM.name,false,true);g.kind='Stem';g.base=STEM.name;g.st=true;g.bpm=bpm;STEM.g=g;
  if(old&&run&&S.real&&gmd.A===old&&!pendingStyle){if(old.bpm!==bpm)setBpm(bpm);gmd.A=g;if(!old.tmp)cfg.gmdA='';cfg.song=g.name;paint();}
}
const stemLive=()=>run&&S.real&&!!STEM.g&&gmd.A===STEM.g;

/* ---------- Original anhören ---------- */
function stemQuiet(){if(!STEM.src)return;const s=STEM.src;STEM.src=null;try{s.stop();}catch(e){}s.disconnect();if(view==='tap')stemPaint();}
function stemOrig(){
  if(STEM.src){stemQuiet();return;}
  if(!STEM.G)return;if(run)stopRun();initAudio();if(!ac)return;
  const G=STEM.G,p=G.one+STEM.a*4,t0=Math.max(0,JDStem.toTime(G.beats,p)),t1=Math.min(STEM.x.length/JDStem.SR,JDStem.toTime(G.beats,p+4*stemN())),a=Math.round(t0*JDStem.SR),l=Math.max(1,Math.round((t1-t0)*JDStem.SR));
  const b=ac.createBuffer(1,l,JDStem.SR),s=ac.createBufferSource();b.copyToChannel(STEM.x.subarray(a,a+l),0);s.buffer=b;s.loop=true;s.connect(ac.destination);s.start();STEM.src=s;stemPaint();
}

/* ---------- Anzeige ---------- */
function stemPaint(){
  const G=STEM.G,on=!!(G&&STEM.bars)&&!STEM.busy,n=stemN();
  $('stPick').disabled=STEM.busy;$('stPick').textContent=STEM.busy?'Rechnet …':STEM.r?'Andere Datei':'Drum-Stem wählen';$('stEdit').hidden=!(G&&STEM.bars);
  if(!on)return;
  $('stBpm').textContent=Math.round(JDStem.barBpm(G,STEM.a,n));
  [...$('stLen').children].forEach(b=>{b.classList.toggle('sel',+b.dataset.n===n);b.disabled=+b.dataset.n>G.bars;});
  const r=$('stFrom');r.max=G.bars-n;r.value=STEM.a;r.disabled=G.bars<=n;$('stFromL').textContent=(n>1?'Takt '+(STEM.a+1)+' bis '+(STEM.a+n):'Takt '+(STEM.a+1))+' von '+G.bars;
  $('stOrig').textContent=STEM.src?'Original stoppen':'Original anhören';$('stOrig').classList.toggle('sel',!!STEM.src);
  $('stPlay').disabled=!STEM.g;$('stPlay').textContent=stemLive()?'Auf die Bühne':'Groove spielen';$('stKeep').disabled=!STEM.g||!STEM.g.tmp;$('stKeep').textContent=STEM.g&&!STEM.g.tmp?'Abgelegt':'Ablegen';
  stemLanes();
}
/* Raster zum Nachbessern: je Instrument eine Zeile, je Sechzehntel (bei Triolen je Achteltriole) ein Feld */
function stemLanes(){
  const box=$('stLanes'),n=STEM.bars.length,per=STEM.tri?12:16,u=384/per,N=n*per,L=n*384,sc=box.scrollLeft;box.textContent='';box.style.setProperty('--n',N);
  const at={};STEM.bars.forEach((b,k)=>{for(let i=0;i<b.length;i+=3){const c=Math.round((k*384+b[i])/u)%N,v=JDKi.GV[b[i+1]],q=STEM_ROWS.findIndex(r=>r[2].includes(v));if(q<0)continue;const o=at[q+'|'+c];if(!o||b[i+2]>o.v)at[q+'|'+c]={v:b[i+2],d:v};}});
  STEM_ROWS.forEach(([t,col,vs],q)=>{
    const r=document.createElement('div'),s=document.createElement('span');s.textContent=t;r.appendChild(s);
    for(let c=0;c<N;c++){const o=at[q+'|'+c],e=document.createElement('button');e.className=(c%per===0?'one ':'')+(c%(per/4)===0?'q':'');
      e.setAttribute('aria-label',t+', Takt '+(Math.floor(c/per)+1)+', Feld '+(c%per+1)+(o?', belegt':', leer'));
      if(o){const a='rgba('+col+','+(.3+.7*o.v/127).toFixed(2)+')';if(o.d==='ohat'){e.style.boxShadow='inset 0 0 0 3px '+a;e.style.background='none';}else e.style.background=a;if(vs.length>2)e.textContent={tom1:'h',tom2:'m',tom3:'t'}[o.d];}
      e.addEventListener('click',()=>stemTap(q,c,o&&o.d,u,L));r.appendChild(e);}
    box.appendChild(r);});
  box.scrollLeft=sc;
}
/* Feld antippen: leer → Schlag → (offene Hi-Hat, tiefere Toms) → leer */
function stemTap(q,c,cur,u,L){
  const vs=STEM_ROWS[q][2].filter(v=>v!=='bell'),ids=STEM_ROWS[q][2].map(v=>JDKi.GV.indexOf(v)),N=L/u,all=[],same=[];
  STEM.bars.forEach((b,k)=>{for(let i=0;i<b.length;i+=3)all.push([k*384+b[i],b[i+1],b[i+2]]);});
  const here=h=>ids.includes(h[1])&&Math.round(h[0]/u)%N===c;let old=null;
  all.forEach(h=>{if(ids.includes(h[1]))same.push(h[2]);if(here(h)&&(!old||h[2]>old[2]))old=h;});
  const next=cur?vs[vs.indexOf(cur==='bell'?'ride':cur)+1]:vs[0],out=all.filter(h=>!here(h));
  if(next)out.push([old?old[0]:c*u,JDKi.GV.indexOf(next),old?old[2]:same.length?same.sort((a,b)=>a-b)[same.length>>1]:92]);
  STEM.bars=STEM.bars.map((_,k)=>out.filter(h=>Math.floor(h[0]/384)===k).sort((a,b)=>a[0]-b[0]).flatMap(h=>[h[0]-k*384,h[1],h[2]]));
  stemMake();stemPaint();
}
function stemSet(f){if(!STEM.r||STEM.busy)return;stemQuiet();f();stemCut();stemPaint();}
function stemInit(){
  const on=(id,ev,f)=>$(id).addEventListener(ev,f);
  on('stPick','click',()=>$('stFile').click());on('stFile','change',e=>{const f=[...e.target.files];e.target.value='';stemOpen(f);});
  /* Nach einer Tempo-Änderung zeigt derselbe Taktbeginn auf eine andere Stelle; gesucht wird deshalb der Takt, der dort jetzt liegt */
  const again=f=>stemSet(()=>{const t=JDStem.toTime(STEM.G.beats,STEM.G.one+4*STEM.a);f();stemGrid();if(STEM.G)STEM.a=Math.round((JDStem.toBeat(STEM.G.beats,t)-STEM.G.one)/4);});
  const tempo=k=>again(()=>{const b=STEM.G.bpm*k;if(b<35||b>300){stemMsg('Weiter geht es in diese Richtung nicht.');return;}STEM.bpm=b;STEM.shift=0;});
  on('stHalf','click',()=>tempo(.5));on('stDouble','click',()=>tempo(2));
  /* Verwandte Tempi der Reihe nach, zuletzt wieder das erkannte: hilft, wenn drei gegen vier verwechselt wurde */
  on('stOther','click',()=>again(()=>{STEM.alt=(STEM.alt+1)%5;STEM.bpm=STEM.found*[1,3/4,4/3,2/3,3/2][STEM.alt];STEM.shift=0;}));
  const one=d=>stemSet(()=>{STEM.shift+=d;STEM.G=JDStem.grid(STEM.H,STEM.x.length/JDStem.SR,{bpm:STEM.bpm,shift:STEM.shift});});
  on('stOneL','click',()=>one(-.5));on('stOneR','click',()=>one(.5));
  [...$('stLen').children].forEach(b=>b.addEventListener('click',()=>stemSet(()=>{STEM.n=+b.dataset.n;})));
  on('stFrom','input',e=>stemSet(()=>{STEM.a=+e.target.value;}));
  on('stSens','change',e=>again(()=>{STEM.sens=+e.target.value;if(!STEM.bpm)STEM.bpm=STEM.G.bpm;STEM.H=JDStem.tomNames(JDStem.hits(STEM.r,STEM.sens),STEM.x);}));
  on('stOrig','click',stemOrig);
  on('stPlay','click',()=>{if(!STEM.g)return;stemQuiet();if(stemLive()){show('play');return;}kiSwap(STEM.g);if(!run)startRun();setTimeout(stemPaint,160);});
  on('stKeep','click',()=>{if(STEM.g&&STEM.g.tmp){kiKeep(STEM.g);stemMsg('„'+STEM.g.name+'" abgelegt. Er steht jetzt unter Grooves → Geklopft.','ok');stemPaint();}});
  stemPaint();
}
