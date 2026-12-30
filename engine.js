// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Groove-Engine: erzeugt Takte und Fills aus Stil-Tabellen und aufgezeichneten Grooves.
   Sie kennt weder Bildschirm noch Uhr noch MIDI. Alles, was sie wissen muss, bekommt sie bei jedem Aufruf
   als Kontext x übergeben; der Zufall kommt aus einem Generator mit Startwert, damit derselbe Startwert
   dieselben Takte ergibt. Die Datei läuft im Browser (window.JDEngine) und in Node (require), siehe tools/pruefe-engine.js.

   Kontext x: S = Stil von Teil A, styleB = Stil von Teil B (oder null), part 'A'|'B', barNo (unter 0 = Vorlauf),
   mode 'play'|'break'|'pause', feel 'normal'|'half'|'double', E Energie 1–3, C Komplexität 1–5, vs Lautstärkefaktor,
   bpm, cym 'soft'|'mid'|'loud', start, countSnd, crash (Crash auf der Eins vorgemerkt),
   groove und fills (aufgezeichneter Groove des Teils und Fill-Sammlung), gset {q, kick, min, len}, gfill (Fills von selbst, 0–3),
   gs (Lautstärkefaktor für aufgezeichnete Grooves; fehlt er, gilt die Stufe E), mute (stumme Kit-Teile, siehe unten). Bei aufgezeichneten Grooves darf C zwischen zwei Stufen liegen.
   Ein aufgezeichneter Groove muss einmal durch weigh() gelaufen sein, damit die Komplexität auf ihn wirkt.

   Ein Takt ist ein Feld mit einem Eintrag je Rasterschritt; jeder Eintrag ist eine Liste von Schlägen
   [Instrument, Anschlag] oder, bei aufgezeichneten Schlägen, [Instrument, Anschlag, Versatz im Schritt]. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.JDEngine=factory();
})(typeof self!=='undefined'?self:this,function(){
'use strict';

/* ---------- Stile ----------
   steps = Rasterschritte pro Takt, spb = Schritte pro Zählzeit, pp = Schritte pro Anzeigepuls,
   sw = Länge eines Swing-Paars in Schritten (0 = kein Swing), tri = Triolenraster, swDef = Swing-Vorgabe in Prozent,
   fe = Fill-Einstiege, cells = Fill-Vokabular, kicks = Bassdrum-Muster je Teil (das erste ist das einfachste),
   extra = Zusatzschläge am Phrasenende, ghosts/gp = leise Snare-Schläge und ihre Wahrscheinlichkeit,
   cym = Becken-Schicht (Takt, Teil, Unterteilung, Zufallszahl des Kerntakts, Energie, Komplexität, Taktnummer) */
const CYMS=new Set(['hat','ohat','ride','crash']),CYMVOL={soft:.72,mid:.86,loud:1};   // Becken-Lautstärke der eigenen Stile gegenüber Snare und Bassdrum
function eighthCym(b,p,I,r,E){
  const n=b.length,o=I>=2&&r<.08*I+.05*E?n-2:-1;                       // offene Hi-Hat vor der Eins: gelegentlich, nicht in fast jedem Takt
  for(let s=0;s<n;s++){const q=s%4===0,e=s%2===0;
    if(p==='B'){
      if(q||(e&&I>=2))b[s].push(['ride',q?(E===3?106:100):E===3?80:72]);                // laute Teile: Ride mit kräftigen Vierteln statt offener Hi-Hat auf jedem Schlag
      else if(I===3&&s%4===3)b[s].push(['ride',56]);}
    else if(s===o)b[s].push(['ohat',86]);
    else if(q)b[s].push(['hat',100]);
    else if(e&&I>=2)b[s].push(['hat',I===3&&s%4===2?84:72]);
    else if(!e&&I===3&&s%8===7)b[s].push(['hat',56]);}
}
function tripCym(all){return(b,p,I,r)=>{
  const c=p==='B'?'ride':'hat',o=p==='A'&&I===3&&r<.5;
  for(let s=0;s<12;s++){const m=s%3;
    if(m===0)b[s].push([c,100]);
    else if(m===2&&I>=2)b[s].push(o&&s===11&&r<.25?['ohat',86]:[c,I===3?80:68]);
    else if(m===1&&all&&I>=2)b[s].push([c,I===3?58:48]);}};}
const G16={steps:16,spb:4,sw:4,swDef:50,fe:{tiny:12,half:8},cells:'g16'};
const G12={steps:12,spb:3,sw:0,tri:true,swDef:67,fe:{tiny:9,half:6},cells:'g12'};
const STYLES={
  rock:{name:'Rock',...G16,bpm:100,snare:[4,12],
    kicks:{A:[[0,8],[0,8,10],[0,6,8],[0,7,8],[0,10]],B:[[0,6,8,10],[0,3,8,10],[0,6,8,14],[0,8,11]]},
    extra:[7,10,11,14,15],ghosts:[1,7,9,15],gp:.12,acc:[14,7],cym:eighthCym},
  funk:{name:'Funk',...G16,sw:2,bpm:96,snare:[4,12],
    kicks:{A:[[0,7,10],[0,3,10],[0,6,7,10],[0,10,13]],B:[[0,3,6,10],[0,7,10,14],[0,2,7,10]]},
    extra:[3,6,13,14,15],ghosts:[2,6,9,11,14,15],gp:.2,acc:[7,9,14],
    cym(b,p,I,r,E,C){const o=I>=2&&r<.2*I?14:-1,x16=s=>I===3&&(C>=4||s%4===3);   // durchgehende Sechzehntel erst ab Stufe 4, davor nur Vorschläge
      for(let s=0;s<16;s++){const q=s%4===0,e=s%2===0;
        if(p==='B'){
          if(s%4===2)b[s].push(I>=2&&(s===6||s===14)?['ohat',88]:['hat',80]);              // offen nur auf 2-und und 4-und
          else if(q)b[s].push(['hat',95]);
          else if(x16(s))b[s].push(['hat',58]);}
        else if(s===o)b[s].push(['ohat',86]);
        else if(q||(e&&I>=2))b[s].push(['hat',q?100:78]);
        else if(!e&&x16(s))b[s].push(['hat',60]);}}},
  /* 16tel-Shuffle in der Funk- und Hip-Hop-Spielweise: Hi-Hat in geraden Achteln, der Shuffle kommt aus leisen Bassdrum-Auftakten und Ghost Notes
     auf den kurzen Sechzehnteln (Schritte 2 und 5 je Viertel). Swing unter der Triole und mit dem Tempo abnehmend (Auszählung Groove MIDI Dataset). */
  shuf16:{name:'16tel-Shuffle',steps:24,spb:6,sw:0,tri:true,swDef:62,swT:true,fe:{tiny:18,half:12},cells:'g24',bpm:90,snare:[6,18],
    kicks:{A:[[0,11,12]],B:[[0,9,15]]},add:{A:[15,5],B:[20,23]},kv:{11:72,5:66,23:70,20:86,9:100,15:98},
    extra:[],ghosts:[],gp:0,
    cym(b,p,I,r,E,C,n){const c=p==='B'?'ride':'hat',o=p==='A'&&E>=2&&r<(E===3?.4:.2)?21:-1,free=s=>!b[s].some(x=>x[0]==='kick'||x[0]==='snare');
      for(let s=0;s<24;s++){const m=s%6;
        if(s===o)b[s].push(['ohat',84]);
        else if(m===0)b[s].push([c,100]);
        else if(m===3)b[s].push([c,p==='B'?84:90]);
        else if(m===5&&C>=2)b[s].push([c,p==='B'?46:30]);}                                 // sehr leises "a": die Hi-Hat deutet den Shuffle nur an
      const g=C>=5?[14,23,2,8,20,17]:C===4?[14,23,2,8,20]:C===3?[14,23]:[];
      g.slice(0,E===1?Math.ceil(g.length/2):g.length).forEach((s,i)=>{if(free(s))b[s].push(['snare',26+(i*5)%11]);});
      if(C===5&&n%4===3&&free(22))b[22].push(['snare',24]);}},                          // Doppelschlag vor der nächsten Phrase
  /* Halftime-Shuffle nach Purdie, Porcaro und Bonham, langsam gezählt (Snare auf 2 und 4): Hi-Hat spielt die Shuffle-Figur,
     Ghost Notes auf der mittleren Sextole (Schritte 1 und 4 je Viertel), sehr leise. */
  hshuf:{name:'Halftime-Shuffle',steps:24,spb:6,sw:0,tri:true,swDef:65,fe:{tiny:18,half:12},cells:'g24',bpm:84,snare:[6,18],
    kicks:{A:[[0,12]],B:[[0,9,17]]},add:{A:[5,17,23,11,14],B:[5,23,14]},ck:[0,2,3,4,5],kv:{5:70,17:70,23:66,11:66,14:82,9:98},
    extra:[],ghosts:[],gp:0,
    cym(b,p,I,r,E,C){const c=p==='B'?'ride':'hat',open=p==='A'&&C>=4&&E>=2&&r<.6,busy=s=>b[s].some(x=>x[0]==='kick'||x[0]==='snare');
      for(let s=0;s<24;s++){const m=s%6;
        if(open&&s===23)b[s].push(['ohat',66]);
        else if(m===0||m===3)b[s].push([c,busy(s)?100:m===0?96:90]);
        else if(m===2||m===5)b[s].push([c,busy(s)?50:40]);}                                // kurze Sechzehntel etwa halb so laut
      const g=E===1?[]:C>=5?[4,10,16,22,1,13,7,19]:C===4?[4,10,16,22,1,13]:C===3?[4,10,16,22]:[];
      g.forEach((s,i)=>{if(!busy(s))b[s].push(['snare',20+(i*3)%8]);});}},
  disco:{name:'Disco',...G16,bpm:118,snare:[4,12],
    kicks:{A:[[0,4,8,12]],B:[[0,4,8,12]]},
    extra:[14,15,7],ghosts:[7,15],gp:.08,acc:[14],
    cym(b,p,I){for(let s=0;s<16;s++){const m=s%4;
      if(m===2)b[s].push(I>=2?['ohat',p==='B'?94:86]:['hat',85]);
      else if(m===0)b[s].push(['hat',I===1?95:75]);
      else if(I===3)b[s].push(['hat',55]);}}},
  soul:{name:'Soul',...G16,bpm:112,snare:[0,4,8,12],
    kicks:{A:[[0,8],[0,8,10],[0,6,8]],B:[[0,6,8],[0,8,10,14],[0,3,8]]},
    extra:[6,10,14],ghosts:[],gp:0,cym:eighthCym},
  train:{name:'Train',...G16,bpm:104,snare:[4,12],
    kicks:{A:[[0,8]],B:[[0,8],[0,6,8,14]]},
    extra:[6,14],ghosts:[],gp:0,
    cym(b,p,I){for(let s=0;s<16;s++){
      if(s!==4&&s!==12&&(s%2===0||I>=2))b[s].push(['snare',I===3&&(s===3||s===11)?78:s%2?40:54]);
      if(p==='B'&&s%4===0)b[s].push(['ride',85]);}}},
  reggae:{name:'Reggae',...G16,bpm:138,snare:[8],sv:'stick',
    kicks:{A:[[8]],B:[[8],[8,14]]},
    extra:[14,15,6],ghosts:[3,7,11,15],gp:.1,
    cym(b,p,I,r){for(let s=0;s<16;s++){const m=s%4;
      if(m===2)b[s].push((p==='B'||I>=2)&&s===14&&r<.35?['ohat',84]:['hat',I===1?80:90]);     // betonte Achtel zwischen den Schlägen
      else if(m===0&&I>=2)b[s].push(['hat',I===3?62:52]);}}},                                    // keine durchlaufenden Sechzehntel: bei diesem Tempo wird das zum Rattern
  bossa:{name:'Bossa',...G16,bpm:124,snare:[],
    kicks:{A:[[0,6,8,14]],B:[[0,6,8,14]]},
    extra:[],ghosts:[2,5,9,12,15],gp:.12,
    cym(b,p,I){[0,3,6,10,13].forEach(s=>b[s].push(['stick',96]));
      for(let s=0;s<16;s++){const c=p==='B'?'ride':'hat';
        if(s%4===0)b[s].push([c,88]);else if(s%2===0&&I>=2)b[s].push([c,66]);else if(s%2&&I===3)b[s].push([c,48]);}}},
  toms:{name:'Tom-Groove',...G16,bpm:84,snare:{A:[],B:[4,12]},
    kicks:{A:[[0,4,8,12],[0,4,8,12,14]],B:[[0,8,10],[0,6,8]]},
    extra:[14,15],ghosts:[],gp:0,
    cym(b,p,I,r,E){if(p==='B'){eighthCym(b,p,I,r,E);return;}
      for(let s=0;s<16;s++){
        if(s%4===0||(I>=2&&s%2===0))b[s].push(['tom3',s%4===0?98:76]);
        else if(I===3&&s%2)b[s].push(['tom3',56]);
        if(I>=2&&(s===6||s===14))b[s].push(['tom2',82]);}}},
  shuffle:{name:'Shuffle',...G12,bpm:110,snare:[3,9],
    kicks:{A:[[0,6],[0,5,6],[0,6,8],[0,6,11]],B:[[0,6,8],[0,5,6,11],[0,3,6,9]]},
    extra:[2,5,8,11],ghosts:[1,4,7,10],gp:.1,acc:[11],cym:tripCym(false)},
  blues:{name:'Slow Blues',...G12,bpm:60,snare:[3,9],
    kicks:{A:[[0,6],[0,5,6],[0,6,11]],B:[[0,6,8],[0,5,6,11]]},
    extra:[2,5,8,11],ghosts:[4,10],gp:.08,cym:tripCym(true)},
  six:{name:'6/8',steps:12,spb:6,pp:2,sw:0,swDef:50,fe:{tiny:8,half:6},cells:'g68',bpm:66,snare:[6],
    kicks:{A:[[0],[0,4],[0,10],[0,4,10]],B:[[0,10],[0,4,10],[0,3,4],[0,4,8]]},
    extra:[4,10,5,11],ghosts:[2,8,11],gp:.1,
    cym(b,p,I){const c=p==='B'?'ride':'hat';
      for(let s=0;s<12;s++){
        if(s%6===0)b[s].push([c,100]);
        else if(s%2===0)b[s].push([c,I===1?55:72]);
        else if(I===3)b[s].push(['hat',50]);}}},
  waltz:{name:'3/4',steps:12,spb:4,sw:4,swDef:50,fe:{tiny:8,half:4},cells:'g16',pre:['s...','S.s.','....','s.ss'],bpm:120,snare:[4,8],
    kicks:{A:[[0],[0,10]],B:[[0,6],[0,10],[0,6,10]]},
    extra:[6,10,11],ghosts:[7,11],gp:.1,cym:eighthCym},
  /* Platzhalter für aufgezeichnete Grooves aus dem Groove MIDI Dataset: Die Takte kommen aus gmd/*.json, nicht aus diesen Tabellen */
  gmd:{name:'Echter Groove',...G16,sw:0,real:true,bpm:100,snare:[4,12],kicks:{A:[[0,8]],B:[[0,8]]},extra:[],ghosts:[],gp:0,cym(){}}
};
const STYLE_KEYS=Object.keys(STYLES).filter(k=>!STYLES[k].real);
/* Fill-Vokabular: s Snare, S betonte Snare, h/m/f Toms von hoch nach tief, k Bassdrum, . Pause */
const CELLS={
  g16:{tiny:['ssss','s.ss','..ss','shmf','S.kk','s.s.','ss.f','.sss'],
       half:['ssssmmff','s.s.s.s.','ss.hh.ff','S.kkS.kk','..sshhff','s.s.ssss','sshhmmff','s.sshhf.','ssshhhff'],
       pre:['s...s...','S.....s.','s.s.s.s.','....s.s.','S..sS..s']},
  g12:{tiny:['sss','s.s','..s','shf','S.k'],
       half:['sssmmf','s.ss.s','ssshhf','S.kS.k','s.sm.f','..ssff'],
       pre:['s..s..','S.....','s.ss..','...s.s']},
  g24:{tiny:['s.ss.s','s..s..','s.ss.f','..ss.s','S..k.k','S...ss','S.mm.f'],
       half:['s.ss.sm.mm.f','s..s..s.ss.s','s.sh.hm.mf.f','S..k.kS..k.k','...s.sh.hf.f'],
       pre:['s.....s.....','S..........s','s..s..s..s..']},
  g68:{tiny:['s.s.','ssss','s.ff','..ss'],
       half:['s.s.s.','ssssmf','s.m.f.','sss.ff','S.k.ss'],
       pre:['s.....','S..s..','s.s.s.']}
};

/* ---------- Zufall mit Startwert (mulberry32) ---------- */
function rng(seed){
  let a=seed>>>0;
  return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}

/* Teil B darf einen anderen Stil spielen, wenn beide dasselbe Raster haben */
const styleOf=(x,p)=>{const z=p==='B'&&x.styleB;return z&&z.steps===x.S.steps&&z.spb===x.S.spb?z:x.S;};
const snareOf=(z,p)=>Array.isArray(z.snare)?z.snare:z.snare[p];
const HANDS=new Set(['snare','stick','hat','ohat','ride','crash','tom1','tom2','tom3']);
const CX_LVL=[1,2,3,3,3],CX_GHOST=[0,0,0,1.5,3.2],CX_KICK=[0,0,1,1,2],CX_NAME=['','sehr einfach','einfach','mittel','verspielt','komplex'];
const CX_REAL=['','nur das Gerüst','einfacher','Becken ruhiger','ohne Ghost Notes','wie gespielt'];   // Stufen bei aufgezeichneten Grooves

/* Ein Drummer hat zwei Hände: Crash ersetzt Hi-Hat und Ride, höchstens zwei Hand-Instrumente zugleich */
function playable(h){
  if(h.length>1){const best=new Map();h.forEach(x=>{const o=best.get(x[0]);if(!o||x[1]>o[1])best.set(x[0],x);});h=[...best.values()];}
  if(h.some(x=>x[0]==='crash'))h=h.filter(x=>!['hat','ohat','ride'].includes(x[0]));
  let hands=h.filter(x=>HANDS.has(x[0]));
  while(hands.length>2){const drop=hands.find(x=>x[0]==='hat')||hands.reduce((a,x)=>x[1]<a[1]?x:a);
    h=h.filter(x=>x!==drop);hands=hands.filter(x=>x!==drop);}
  return h;
}

/* ---------- Echte Grooves (Groove MIDI Dataset, Google LLC, CC BY 4.0): Auswertung der Aufnahmen ---------- */
const GV=['kick','snare','stick','hat','ohat','ride','crash','tom1','tom2','tom3','rim','hatE','phat','hhat','ohatE','bell','rideE','crashE','crash2','crash2E','tom1r','tom2r','tom3r'];
function gTri(a,from){let t=0,q=0;for(let i=from;i+2<a.length;i+=3){const r=a[i]%96;
    if(r>=28&&r<36||r>=52&&r<68)t++;else if(r>=16&&r<28||r>=40&&r<52||r>=68&&r<80)q++;}       // Zwischenschläge: Triolen- und Swing-Lage gegen Sechzehntel- und Achtel-Lage
  return t+q<4?-1:t/(t+q)>.55?1:0;}                                       // 1 = triolisch, 0 = gerade, -1 = zu wenig Schläge
const gScale=E=>[.8,1,1.15][E-1];
/* Länge der Schleife in Takten und der Takt der Aufnahme, der an Stelle n der Schleife spielt */
const gLen=(g,len)=>{const n=(g.core||g.bars).length;return len?Math.min(len,n):n;};
const gBarAt=(g,len,n)=>{const k=n%gLen(g,len);return g.core?g.core[k]:k;};
function gHit(x,b,p,d,v,gain,g,tri){
  const G=x.gset;
  if(G.q){const u=tri===1?32:24,near=Math.round(p/u)*u;p=Math.max(0,Math.min(383.75,p+(near-p)*G.q/100));}      // näher ans Raster: Triolen oder Sechzehntel
  const kg=d!==0?1:G.kick?Math.min(4,Math.max(1.2,[0,92,110][G.kick]/(g.k90*gain))):1.2;                                 // Bassdrum: leise gespielte Aufnahmen anheben
  const s=Math.min(15,Math.floor(p/24)),voice=GV[d],vv=v*gain*kg;if(!voice||s<0)return;
  if(d!==0&&vv<G.min*1.3)return;                                        // Schwelle gilt für die fertige Lautstärke; die Bassdrum bleibt immer erhalten, sonst entstehen Löcher
  b[s].push([voice,Math.max(1,Math.min(127,vv*(x.gs||gScale(x.E)))),(p-s*24)/24]);}

/* ---------- Wichtigkeit je Schlag: damit dünnt der Komplexitätsregler aufgezeichnete Grooves aus ----------
   Jeder Schlag bekommt eine Zahl von 0 bis 1. Auf Stufe 5 spielt alles wie aufgenommen; jede Stufe darunter lässt die Schläge
   unter ihrer Schwelle weg. Weil die Schwellen nur steigen, nimmt eine niedrigere Stufe nur weg und fügt nie etwas hinzu.
   Was stehen bleibt, behält sein Timing und seinen Anschlag.
   - Lage im Takt: Eins 1, übrige Zählzeiten 0,9, Achtel dazwischen 0,6, Sechzehntel 0,35 (im Triolenraster: dritte Triole 0,6, mittlere 0,35).
   - Becken, die die Zeit halten (Hi-Hat, Ride): nur die Lage zählt, nicht der Anschlag. So fallen alle Sechzehntel zusammen weg
     und es bleiben saubere Achtel statt Löchern. Offene Hi-Hat zählt als Akzent etwas mehr.
   - Snare und Toms: kräftige Schläge bleiben immer (Backbeat, Akzente), leise zählen nach Lage und Anschlag: Ghost Notes gehen zuerst.
   - Bassdrum: kräftige Schläge auf den Zählzeiten bleiben immer; die übrigen zählen 1,3-fach, gehen also zuletzt.
   - Crash bleibt immer.
   Stufe 4 nimmt damit vor allem Ghost Notes weg, Stufe 3 die Sechzehntel im Becken und leise Bassdrum-Vorschläge,
   Stufe 2 weitere Zwischenschläge von Bassdrum und Snare, Stufe 1 lässt das Gerüst mit Vierteln im Becken.
   Gezählt wird über die Takte der Schleife (g.core, siehe shape). */
const THIN=[.68,.55,.42,.30],THIN_KICK=[.70,.42,.25,.20];                   // Schwellen der Stufen 1 bis 4; die Bassdrum gibt erst auf den unteren Stufen ab
const G_KEEP=new Set([6,17,18,19]),G_TIME=new Set([3,4,5,11,12,13,14,15,16]),G_OPEN=new Set([4,13,14]),G_SNARE=new Set([1,2,10]);   // Nummern wie in GV
const p90=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length*.9)]||100;};
function weigh(g){
  const u=g.tri===1?32:24,cls=d=>d===0?0:G_SNARE.has(d)?1:2,vel=[[],[],[]];
  g.bars.forEach(a=>{for(let i=0;i+2<a.length;i+=3)if(!G_KEEP.has(a[i+1])&&!G_TIME.has(a[i+1]))vel[cls(a[i+1])].push(a[i+2]);});
  const ref=vel.map(p90);
  g.w=g.bars.map(a=>{const w=[];
    for(let i=0;i+2<a.length;i+=3){
      const p=a[i],d=a[i+1],k=Math.round(p/u),r=(k*u)%96,off=Math.abs(p-k*u)/u;
      const m=r===0?((k*u/96)%4===0?1:.9):(g.tri===1?r===64:r===48)?.6:.35;
      if(G_KEEP.has(d)){w.push(1);continue;}
      if(G_TIME.has(d)){w.push(Math.min(1,m+(G_OPEN.has(d)?.15:0)));continue;}
      const V=Math.min(1,a[i+2]/ref[cls(d)]),x=(off>.34?.8:1)*m*(.35+.65*V);
      if(d===0)w.push(r===0&&V>=.5?1:Math.min(1,1.3*x));
      else w.push(V>=.7?1:x);}
    return w;});
  /* Becken dürfen nicht verschwinden: Bleiben auf einer Stufe im Schnitt weniger als zwei Zeit-Schläge pro Takt übrig
     (etwa bei einer Hi-Hat nur auf den Achteln dazwischen), gilt für die Becken dieses Grooves die Schwelle der Stufe darüber. */
  shape(g);
  const t=[];g.core.forEach(b=>{const a=g.bars[b];for(let i=0;i+2<a.length;i+=3)if(G_TIME.has(a[i+1]))t.push(g.w[b][i/3]);});
  const per=T=>t.filter(x=>x>=T).length/g.core.length;
  g.tk=[0,0,0,0];
  for(let c=3;c>=0;c--){const up=c===3?0:g.tk[c+1];g.tk[c]=per(0)>=3&&per(THIN[c])<2?up:THIN[c];}
  return g;
}
/* Kerntakte und Fill-Takte einer Aufnahme. Ein Schlagzeuger streut in eine Aufnahme Fills und Ausbrüche ein; läuft die Aufnahme
   als Schleife, kehren sie an immer derselben, oft unpassenden Stelle wieder. Deshalb bekommt jeder Takt eine Neuheit:
   wie stark er vom üblichen Takt der Aufnahme abweicht, gemessen an Snare- und Tom-Schlägen (mehr = Fill) und am Becken (fehlt = Fill).
   Takte mit hoher Neuheit (g.own) laufen nicht in der Schleife mit, sondern dienen als Fills am Phrasenende; die übrigen (g.core)
   bilden in ihrer Reihenfolge die Schleife. Weicht mehr als die Hälfte der Takte ab, gibt es keinen üblichen Takt: Dann bleibt alles in der Schleife. */
function shape(g){
  const n=g.bars.map(a=>{let t=0,f=0;for(let i=0;i+2<a.length;i+=3){const d=a[i+1];if(G_TIME.has(d))t++;else if(d!==0&&!G_KEEP.has(d))f++;}return{t,f};});
  const med=k=>{const v=n.map(x=>x[k]).sort((a,b)=>a-b);return v[v.length>>1];},mt=med('t'),mf=med('f');
  g.nov=n.map(x=>Math.max(0,(x.f-mf)/Math.max(4,mf),mt>=3?(mt-x.t)/mt:0));
  let fb=n.map(x=>(x.f>=mf+3&&x.f>=1.6*mf)||(mt>=3&&x.t<=.4*mt&&x.f>=4));
  if(fb.filter(f=>!f).length<Math.max(2,g.bars.length/2))fb=fb.map(()=>false);
  g.core=[];g.own=[];fb.forEach((f,b)=>(f?g.own:g.core).push(b));
  // Fallen Fill-Takte heraus, soll die Schleife trotzdem eine gerade Form haben: unter acht Takten 1, 2 oder 4, darüber ein Vielfaches von vier
  if(g.own.length){const c=g.core.length;g.core=g.core.slice(0,c>=8?c-c%4:c>=4?4:c>=2?2:1);}
  return g;
}
/* Wie heftig ist ein Fill aus der Sammlung? Schläge pro Schritt, gewichtet mit Anschlag und Tom-Anteil. Damit wählt die Engine
   an kleinen Phrasengrenzen ruhige und an großen kräftige Fills. Der Wert wird am Fill gemerkt. */
const G_TOM=new Set([7,8,9,20,21,22]);
function fillInt(a){
  if(a.int===undefined){let n=0,v=0,t=0;for(let i=1;i+2<a.length;i+=3){n++;v+=a[i+2];if(G_TOM.has(a[i+1]))t++;}
    a.int=n?n/Math.max(1,a[0])*(.6+.4*v/n/127)*(1+.5*t/n):0;}
  return a.int;
}
/* Spielt dieser Schlag auf Stufe C mit? C darf zwischen zwei Stufen liegen (stufenloses Feld): Dann liegt die Schwelle
   anteilig zwischen den beiden; auf den ganzen Stufen gilt genau deren Schwelle, ab 5 spielt alles. */
const thinAt=(T,C)=>{const lo=Math.max(1,Math.floor(C)),t=Math.max(0,C-lo),a=T[lo-1],b=lo>=4?0:T[lo];return a+(b-a)*t;};
const gKeeps=(g,b,i,d,C)=>C>=5||!g.w||g.w[b][i]>=thinAt(d===0?THIN_KICK:G_TIME.has(d)?g.tk:THIN,C);

/* ---------- Kit-Teile stummschalten ----------
   x.mute nennt die Gruppen, die schweigen sollen: 'kick', 'snare' (mit Rand und Sidestick), 'cym' (Hi-Hat und Ride),
   'toms', 'crash'. Der Einzähler bleibt immer hörbar. */
const MUTE_GROUPS=['kick','snare','cym','toms','crash'];
const VGROUP={kick:'kick',snare:'snare',rim:'snare',stick:'snare',hat:'cym',ohat:'cym',hatE:'cym',phat:'cym',hhat:'cym',ohatE:'cym',ride:'cym',bell:'cym',rideE:'cym',
  tom1:'toms',tom2:'toms',tom3:'toms',tom1r:'toms',tom2r:'toms',tom3r:'toms',crash:'crash',crashE:'crash',crash2:'crash',crash2E:'crash'};
const audible=(hits,mute)=>hits.filter(h=>!mute.includes(VGROUP[h[0]]));

/* ---------- Eine Engine mit eigenem Zufall und eigenen Kerntakten ---------- */
function create(seed){
  seed=seed>>>0;
  let rnd=rng(seed),core={};
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const shuffled=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

  /* Kerntakte: je Teil zwei feste Takte, damit die Bassdrum-Figur vorhersehbar bleibt.
     Gespeichert werden nur Zufallszahlen; welche Figur daraus wird, hängt von der Komplexität ab:
     Die Bassdrum-Muster jedes Stils sind von einfach nach synkopiert geordnet, höhere Stufen öffnen mehr davon. */
  function newCore(x){
    core={};
    for(const p of['A','B']){
      const z=styleOf(x,p),base=z.kicks[p][0],sn=snareOf(z,p);
      const fig=[...new Set(z.kicks[p].flat())].filter(s=>!base.includes(s)),ext=z.extra.filter(s=>!base.includes(s)&&!fig.includes(s)&&!sn.includes(s));
      const cls=s=>s%z.spb===0?0:z.spb%2===0&&s%(z.spb/2)===0?1:2;            // Zählzeit, Achtel-Offbeat, feiner
      const ord=()=>shuffled(fig).sort((a,b)=>cls(a)-cls(b)).concat(shuffled(ext).sort((a,b)=>cls(a)-cls(b))),o0=ord();
      const o1=rnd()<.5?o0:[o0[0],...ord().filter(s=>s!==o0[0])].filter(s=>s!==undefined);   // Takt 2 teilt den ersten Zusatz mit Takt 1
      const fix=z.add&&z.add[p];                                             // Stile mit fester Reihenfolge der Zusatzschläge
      core[p]={ax:rnd(),ord:fix?[fix,fix]:[o0,o1],g:[0,1].map(()=>z.ghosts.map(()=>rnd())),o:[rnd(),rnd()]};}
  }
  /* Jede Stufe behält alle Schläge der Stufe darunter und fügt nur hinzu: Grundfigur, dann 1, 2, 3 Zusatzschläge */
  function kickOf(z,p,ci,C){return z.kicks[p][0].concat(core[p].ord[C<=2?0:ci].slice(0,(z.ck||CX_KICK)[C-1]));}
  function coreEv(x,ci,C){
    const part=x.part,z=styleOf(x,part),sn=snareOf(z,part),c=core[part],k=kickOf(z,part,ci,C),ev=[];
    const base=z.kicks[part][0];
    k.forEach(s=>ev.push([s,'kick',z.kv&&z.kv[s]?z.kv[s]:s%x.S.spb===0?118:base.includes(s)?98:92]));   // Zusatzschläge leiser als die Grundfigur
    sn.forEach(s=>ev.push([s,z.sv||'snare',118]));
    z.ghosts.forEach((s,i)=>{if(!k.includes(s)&&!sn.includes(s)&&c.g[ci][i]<z.gp*CX_GHOST[C-1])ev.push([s,'snare',30+c.g[ci][i]*24]);});
    // Stufe 5: ein einzelner zusätzlicher Snare-Akzent neben dem Backbeat, nur im zweiten Kerntakt und immer an derselben Stelle
    if(C===5&&ci===1&&z.acc){const s=z.acc[Math.floor(c.ax*z.acc.length)];if(!k.includes(s)&&!sn.includes(s))ev.push([s,'snare',96]);}
    return ev;
  }
  function gmdBar(x){
    const g=x.groove,b=Array.from({length:16},()=>[]);
    if(g){const n=gBarAt(g,x.gset.len,x.barNo),a=g.bars[n];for(let i=0;i+2<a.length;i+=3)if(gKeeps(g,n,i/3,a[i+1],x.C))gHit(x,b,a[i],a[i+1],a[i+2],g.gain,g,g.tri);}
    if(x.crash)b[0].push(['crash',112,0]);
    return{bar:b,crashUsed:true};
  }
  /* Liefert {bar, crashUsed}: crashUsed sagt, ob der vorgemerkte Crash verbraucht ist (im Vorlauf, in Break und Pause bleibt er stehen) */
  function makeBar(x){
    const S=x.S,part=x.part,barNo=x.barNo,E=x.E,C=x.C,vs=x.vs,n=S.steps,b=Array.from({length:n},()=>[]);
    const L=Math.min(CX_LVL[C-1],x.bpm>135&&S.spb===4?2:3);           // über 135 spielen echte Drummer kaum noch Sechzehntel auf dem Becken
    if(barNo<0){if(x.start==='count')for(let s=0;s<n;s+=S.spb)b[s].push([x.countSnd,s===0?112:92]);return{bar:b,crashUsed:false};}
    if(x.mode==='pause')return{bar:b,crashUsed:false};
    if(x.mode==='break'){for(let s=0;s<n;s+=S.spb){b[s].push(['kick',100*vs]);b[s].push(['hat',72*vs]);}return{bar:b,crashUsed:false};}
    if(S.real)return gmdBar(x);
    let ev;
    if(x.feel==='half'&&n===16){const ci=(barNo>>1)%2,p=barNo%2;
      ev=coreEv(x,ci,C).filter(e=>((e[0]*2/n)|0)===p).map(e=>[(e[0]*2)%n,e[1],e[2]]);}
    else if(x.feel==='double'&&n===16){ev=[];
      [0,1].forEach(ci=>coreEv(x,ci,C).forEach(e=>{if(e[0]%2===0)ev.push([e[0]/2+ci*8,e[1],e[2]]);}));}
    else ev=coreEv(x,barNo%2,C);
    const z=styleOf(x,part),px=barNo%4!==3?0:C===4?.4:C===5?.6:0;   // Zufallszusatz nur am Phrasenende und nur auf den oberen Stufen
    if(px&&z.extra.length&&rnd()<px){const c=pick(z.extra);if(!ev.some(e=>e[0]===c))ev.push([c,'kick',100]);}
    ev.forEach(e=>b[e[0]].push([e[1],e[2]]));
    z.cym(b,part,L,core[part].o[barNo%2],E,C,barNo);
    if(C===5&&n===16)for(let s=1;s<n;s+=2)if(b[s].some(h=>h[0]==='snare'))b[s]=b[s].filter(h=>h[0]!=='hat');   // Stufe 5: Hi-Hat weicht der Snare auf den Zwischenschlägen
    if(x.crash||(E===3&&barNo>0&&barNo%(part==='B'?4:8)===0))b[0].push(['crash',x.crash?112:104]);   // Crash nach Fills und Wechseln; sonst nur in lauten Teilen alle 4 oder 8 Takte
    // Becken: unbetonte Schläge liegen bei echten Drummern näher an den betonten (rund 0,84 und 0,76 statt 0,72 und 0,58)
    for(let s=0;s<n;s++){b[s]=playable(b[s]);b[s].forEach(h=>{if((h[0]==='hat'||h[0]==='ride')&&h[1]<100)h[1]=100-(100-h[1])*.8;if(CYMS.has(h[0]))h[1]*=CYMVOL[x.cym]||.86;h[1]*=vs;});}
    return{bar:b,crashUsed:true};
  }
  /* Fill zu einem aufgezeichneten Groove, ans Taktende gelegt. Hat die Aufnahme eigene Fill-Takte, kommt in der Hälfte der Fälle
     das Ende eines solchen Takts: derselbe Schlagzeuger, dasselbe Gefühl. Sonst ein Fill aus der Sammlung; want wählt daraus
     das ruhige (0), mittlere (1) oder kräftige (2) Drittel, ohne want irgendeines. Ohne geladene Sammlung erzeugt die Engine selbst einen. */
  function gmdFill(x,from,want){
    const g=x.groove,F=x.fills;if(!g)return null;
    const tail=b=>{let n=0;const a=g.bars[b];for(let i=0;i+2<a.length;i+=3)if(a[i]>=from*24&&a[i+1]!==0&&!G_TIME.has(a[i+1])&&!G_KEEP.has(a[i+1]))n++;return n;};
    const mine=(g.own||[]).filter(b=>tail(b)>=3);
    if(mine.length&&(!F||rnd()<.5)){
      const a=g.bars[pick(mine)],f={},tmp=Array.from({length:16},()=>[]);
      for(let i=0;i+2<a.length;i+=3)if(a[i]>=from*24)gHit(x,tmp,a[i],a[i+1],a[i+2],g.gain,g,g.tri);
      for(let s=from;s<16;s++)f[s]=tmp[s];
      return f;
    }
    if(!F)return null;
    const need=16-from,fits=a=>{if(a.tri===undefined)a.tri=gTri(a,1);return g.tri<0||a.tri<0||a.tri===g.tri;};
    const own=(F[g.grp]||[]).filter(fits),any=Object.values(F).flat();
    const all=own.length>=4?own:any.filter(fits).length>=4?any.filter(fits):any;      // Fills müssen zum Gefühl passen: triolisch oder gerade
    const sounds=a=>{let n=0;for(let i=1;i+2<a.length;i+=3)if(a[i]+(16-a[0])*24>=from*24)n++;return n>=2;};   // im gespielten Stück muss etwas zu hören sein
    const fit=all.filter(a=>a[0]>=need&&a[0]<=16&&sounds(a));let pool=fit.length?fit:all;if(!pool.length)return null;
    if(want!==undefined&&pool.length>=6){const by=[...pool].sort((p,q)=>fillInt(p)-fillInt(q)),k=Math.floor(by.length/3);pool=by.slice(want*k,want===2?by.length:(want+1)*k);}
    const a=pick(pool),shift=(16-a[0])*24,f={};
    for(let s=from;s<16;s++)f[s]=[];
    const tmp=Array.from({length:16},()=>[]);
    for(let i=1;i+2<a.length;i+=3){const p=a[i]+shift;if(p>=from*24&&p<384)gHit(x,tmp,p,a[i+1],a[i+2],g.gain,g,a.tri<0?g.tri:a.tri);}
    for(let s=from;s<16;s++)f[s]=tmp[s];
    return f;
  }
  /* Liefert ein Objekt Schritt -> Schläge für die Schritte ab from */
  function buildFill(x,from,size,want){
    const S=x.S;
    if(S.real){const f=gmdFill(x,from,want);if(f)return f;}
    const C=x.C,vs=x.vs,lib=CELLS[S.cells],len=S.steps-from;
    const cand=l=>{const c=C<=2?l.filter(t=>t.includes('.')):l;return pick(c.length?c:l);};
    let str=size==='full'?cand(S.pre||lib.pre)+cand(lib.half):cand(lib[size]);
    str=str.slice(-len).padStart(len,'.');
    const f={};let prev=false,alt=0;
    for(let i=0;i<len;i++){
      const c=str[i],s=from+i,h=[],pos=len>1?i/(len-1):1;
      if(c==='.')prev=false;
      else{
        alt=prev?alt^1:0;prev=true;
        if(c==='k')h.push(['kick',105*vs]);
        else{let v=c==='S'?Math.max(110,74+40*pos):74+40*pos;if(alt)v-=9;
          h.push([C<=2?'snare':{s:'snare',S:'snare',h:'tom1',m:'tom2',f:'tom3'}[c],v*vs]);}
      }
      if(C>=4&&s%S.spb===0&&c!=='k')h.push(['kick',96*vs]);
      f[s]=h;
    }
    return f;
  }
  /* Phrasenbogen für aufgezeichnete Grooves: Phrasen von vier Takten, die sich zu acht und sechzehn gruppieren. Am Ende einer Phrase
     kommt mit einer Wahrscheinlichkeit ein Fill, die mit der Bedeutung der Grenze steigt (nach 4, 8, 16 Takten) und mit x.gfill
     (0 aus, 1 selten, 2 öfter, 3 oft). Größere Grenzen bekommen längere und kräftigere Fills. Liefert null oder {size, want}
     für den Takt x.barNo, der gleich beginnt. */
  const FILL_P=[[0,.35,1],[.15,.7,1],[.4,1,1]];
  function autoFill(x){
    if(!x.S.real||!x.groove||!x.gfill||x.barNo<0||(x.barNo+1)%4)return null;
    const lvl=(x.barNo+1)%16===0?2:(x.barNo+1)%8===0?1:0,p=FILL_P[x.gfill-1][lvl];
    if(!p||rnd()>=p)return null;
    return{size:lvl===0||x.E===1?'tiny':'half',want:lvl};
  }
  const muted=x=>x.mute&&x.mute.length&&x.barNo>=0;
  return{
    get seed(){return seed;},
    reseed(s){seed=s>>>0;rnd=rng(seed);core={};},
    hasCore:()=>!!core.A,
    newCore,autoFill,
    makeBar(x){const r=makeBar(x);if(muted(x))r.bar=r.bar.map(h=>audible(h,x.mute));return r;},
    buildFill(x,from,size,want){const f=buildFill(x,from,size,want);if(muted(x))for(const s in f)f[s]=audible(f[s],x.mute);return f;}
  };
}

return{STYLES,STYLE_KEYS,CELLS,GV,CX_NAME,CX_REAL,THIN,MUTE_GROUPS,VGROUP,rng,gTri,gLen,gBarAt,weigh,fillInt,gKeeps,playable,create};
});
