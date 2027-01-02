// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Alles, was die Magenta-Modelle in der App tun: Klopfen, Varianten, Gefühl, Wandern, gleitender Teilwechsel, Mitspielen, Mischen, Fills.
   Gerechnet wird in ki-worker.js, umgerechnet in ki-logik.js. Diese Datei wird vor dem Hauptteil in index.html geladen und enthält nur
   Vereinbarungen; kiInit() läuft am Ende des Hauptteils. Grundsatz: Der Drummer wartet nie auf ein Modell. Ist etwas nicht fertig
   oder passt der Stil nicht, spielt er wie ohne Modell weiter. */
'use strict';
const MOD_NAME={tap2:['Klopfen und Mitspielen, 2 Takte','16 MB'],tap4:['Klopfen, 4 Takte','16 MB'],hum:['Wie ein Schlagzeuger','16 MB'],groove4:['Varianten, Gleiten, Mischen','16 MB'],rnn:['Fills erfinden','12 MB'],stem:['Drum-Stem erkennen','26 MB laden, 5 MB behalten']};
const K4=64,KI_WANT=[0,.15,.28,.42];

/* ---------- Verbindung zum Hintergrund ---------- */
let kiW=null,kiSeq=0,kiErr='',kiErrT=-1e9;const kiOpen=new Map();
function kiCall(op,model,args,say){
  if(!kiW){
    kiW=new Worker('ki-worker.js?v='+VERSION.replace(/\D+/g,''));
    kiW.onmessage=e=>{const d=e.data,p=kiOpen.get(d.id);if(!p)return;if(d.say!==undefined){if(p.say)p.say(d.say);return;}kiOpen.delete(d.id);'err' in d?p.no(new Error(d.err)):p.ok(d.ok);};
    kiW.onerror=e=>{const w=new Error('Der Rechen-Prozess ist abgebrochen'+(e.message?': '+e.message:''));kiOpen.forEach(p=>p.no(w));kiOpen.clear();try{kiW.terminate();}catch(x){}kiW=null;};
  }
  return new Promise((ok,no)=>{const id=++kiSeq;kiOpen.set(id,{ok,no,say});kiW.postMessage({id,op,model,...args});});
}
/* Für alles, was nebenher läuft: Fehler merken und eine halbe Minute nicht erneut versuchen */
const kiRest=()=>performance.now()-kiErrT<30000;
function kiFail(e){kiErr=String(e&&e.message||e);kiErrT=performance.now();kiPaintState();}
async function kiBack(f){try{const r=await f();if(kiErr){kiErr='';kiPaintState();}return r;}catch(e){kiFail(e);return null;}}
const kiNet=()=>navigator.onLine?'':' Es besteht keine Netzverbindung; beim ersten Mal muss das Modell geladen werden.';

/* ---------- Was läuft gerade? ---------- */
const kiStraight=()=>S.steps===16&&!S.real&&Math.abs(swingA()-.5)<.025;
const kiFits=p=>S.real?!!(gmd[p]||gmd.A)&&(gmd[p]||gmd.A).tri!==1:kiStraight();
const kiKey=p=>S.real?'g|'+(gmd[p]||gmd.A).id+'|'+cfg.gmdLen:['s',cfg.style,p==='B'?cfg.styleB:'',p,effInt(p),effCx(),feel,coreId,cfg.bpm>135].join('|');
const kiCtx=(p,n)=>({...ectx(),part:p,E:effInt(p),barNo:n,crash:false,mute:[],mode:'play',vs:1});
/* n Takte des Teils p ab Takt start als Schläge; map merkt sich die Spielweisen (Sidestick, Ride-Glocke ...) */
function kiSrc(p,start,n){
  if(S.real){const g=gmd[p]||gmd.A,bars=Array.from({length:n},(_,k)=>g.bars[JDEngine.gBarAt(g,cfg.gmdLen,start+k)]);
    return{hits:JDKi.fromBars(bars,g.gain),map:JDKi.voiceMap(JDKi.namesOfBars(bars))};}
  const bars=Array.from({length:n},(_,k)=>ENG.makeBar(kiCtx(p,feel==='half'?k%4:k%2)).bar);
  return{hits:JDKi.fromSteps(bars),map:JDKi.voiceMap(JDKi.namesOfSteps(bars))};
}
let kiTmp=0;
/* Groove vom Modell, der über dem laufenden liegt (over) oder auf die Bühne kommt */
function kiGroove(bars,name,over,st){
  const g=gMake('tmp-'+(++kiTmp),'ki',name,cfg.bpm,bars,st);g.core=bars.map((_,i)=>i);g.own=[];g.tmp=true;if(over){g.gain=1;g.tri=0;}return g;
}
function kiPlay(g,i,crash){
  const x=ectx();return ENG.makeBar({...x,S:STYLES.gmd,groove:g,barNo:i,crash,C:S.real?x.C:5,gs:S.real?x.gs:velScale(),gset:S.real?{...x.gset,len:0}:{q:0,kick:0,min:0,len:0}}).bar;
}

/* ---------- Einsprünge aus dem Takt ---------- */
function kiBar(base,crash){
  if(barNo<0||mode!=='play')return base;
  if(kiMorph){
    if(kiMorph.style!==cfg.style||S.steps!==16)kiMorph=null;
    else{kiMorph.i++;return kiPlay(kiMorph.g,Math.min(kiMorph.n-1,kiMorph.i),crash);}
  }
  kiPrep();
  if(kiFol.on&&kiFol.g&&S.steps===16){if(kiFol.key!==kiKey(part))folBuild();            // anderer Teil, Stil oder Punkt im Feld: auf dessen Groove umsetzen
    return kiPlay(kiFol.g,Math.max(0,absBar+1-(kiFol.base||0))%2,crash);}
  if(cfg.wander&&kiWan&&kiWan.g&&(barNo>>2)===kiWan.ph&&kiWan.key===kiKey(part)&&kiFits(part))return kiPlay(kiWan.g,barNo%4,crash);
  if(cfg.human==='ki'&&kiStraight()){const t=kiHum.get(kiHumKey(part,barNo));if(t&&t.f)return JDKi.applyFeel(base,t,barNo%2);}
  return base;
}
function kiEndBar(){
  if(kiMorph&&kiMorph.i>=kiMorph.n-1){part=kiMorph.to;kiMorph=null;barNo=-1;crashNext=true;}
}
/* Vorrechnen, was gleich gebraucht wird */
function kiPrep(){
  if(kiRest())return;
  if(cfg.human==='ki'&&kiStraight()){kiHumPrep(part,barNo);if(feel==='half')kiHumPrep(part,barNo+2);if(barNo===1)kiHumPrep(part==='A'?'B':'A',0);}
  if(cfg.morph&&S.steps===16)kiMorphPrep();
  if(cfg.wander&&barNo%4<2&&(barNo>>2)%2===0&&kiFits(part))kiWanPrep((barNo>>2)+1);
  if(cfg.kiFill&&!kiFol.on&&kiFits(part))kiFillPrep();
}
function kiStopRun(){kiMorph=null;kiLog.length=0;kiFol.base=null;kiFol.pos=[];kiFol.own=[];if(kiFol.raw)kiFol.raw=[];if(kiFol.want||kiFol.tap){kiFol.want=false;kiFol.tap=null;kiFol.st='hört zu';tapLabel();folMsg('Messung abgebrochen, weil der Drummer gestoppt wurde.');}}

/* ---------- Gefühl: das Modell setzt Timing und Anschlag, die Schläge bleiben die der Engine ---------- */
const kiHum=new Map();
const kiHumKey=(p,n)=>kiKey(p)+(feel==='half'?'|'+((n>>1)%2):'');
function kiHumPrep(p,n){
  const k=kiHumKey(p,n);if(kiHum.has(k))return;if(kiHum.size>60)kiHum.clear();kiHum.set(k,{});
  const o=feel==='half'?((n>>1)%2)*2:0,hits=JDKi.fromSteps([0,1].map(i=>ENG.makeBar(kiCtx(p,o+i)).bar));
  kiBack(()=>kiCall('raw','hum',{hits,steps:32})).then(r=>{if(r)kiHum.set(k,JDKi.feelTable(hits,r));else kiHum.delete(k);kiPaintState();});
}

/* ---------- Varianten ----------
   Die Kurzbeschreibung des Grooves wird verschieden stark verrauscht; aus den Ergebnissen gewinnt das, dessen gemessener Abstand
   zur Vorlage dem gewünschten am nächsten kommt. Kräftige Bassdrum und Snare auf den Zählzeiten bleiben immer. */
async function kiVary(src,want,say){
  const [z]=await kiCall('enc','groove4',{seqs:[src.hits],steps:K4},say),zs=[.9,.85,.8,.7,.6,.5,.4,.3].map(s=>JDKi.near(z,s));
  const keep=src.hits.filter(h=>h[1]===1).map(h=>h[0]),out=(await kiCall('dec','groove4',{zs},say)).map(h=>JDKi.backbone(src.hits,JDKi.tidy(h,4,{keep})));
  return JDKi.pickNear(src.hits,out,want);
}
let kiWan=null;
function kiWanPrep(ph){
  const key=kiKey(part);if(kiWan&&kiWan.ph===ph&&kiWan.key===key)return;
  const src=kiSrc(part,ph*4,4),me=kiWan={ph,key,g:null};
  kiBack(()=>kiVary(src,KI_WANT[cfg.wander])).then(h=>{if(h&&kiWan===me)me.g=kiGroove(JDKi.toBars(h,4,src.map,false),'',true);});
}
/* Auf der Bühne: ähnlicher Groove zum laufenden, sofort */
let kiBusy=false;
async function kiVariant(){
  const g=S.real&&(gmd[part]||gmd.A);if(!g){flash('Nur bei echten Grooves');return;}
  if(g.tri===1){flash('Nicht bei Triolen');return;}
  if(kiBusy){flash('Rechnet noch');return;}
  kiBusy=true;flash('Suche Variante …');
  try{const src=kiSrc(part,barNo>0?barNo-barNo%4:0,4),h=await kiVary(src,.3,t=>{if(/Lade/.test(t))flash(t);});
    if(!S.real||(gmd[part]||gmd.A)!==g)flash('Groove gewechselt');
    else if(!h)flash('Keine Variante gefunden');
    else{const base=g.base||g.name.replace(/ · Drummer.*$/,''),v=kiGroove(JDKi.toBars(h,4,src.map,true),'Variante: '+base);v.kind='Variante';v.base=base;v.from=g.from||(g.tmp?'':g.id);v.bpm=cfg.bpm;
      if(part==='B'&&gmd.B){gmd.B=v;flash('Variante für Teil B');paint();}else kiSwap(v);}
  }catch(e){flash('Modell nicht verfügbar');kiFail(e);}
  kiBusy=false;
}
/* Groove sofort auf die Bühne, auch mitten im Takt */
function kiSwap(g){
  gQueued=null;gUse(g,false,true);
  if(run&&pendingStyle==='gmd'){step=0;nextT=performance.now()+70;pend=null;fill=null;modeNext=null;kiMorph=null;}
  flash(g.name);
}
/* Groove vom Modell dauerhaft ablegen */
function kiKeep(g){
  if(!g||!g.tmp)return;
  const kind=g.kind||'Geklopft',nr=1+cfg.ki.reduce((a,k)=>{const m=new RegExp('^'+kind+' (\\d+)').exec(k.name);return Math.max(a,m?+m[1]:0);},0),id='ki-'+Date.now().toString(36)+(kiTmp%36).toString(36);
  const bars=g.bars.map(b=>b.map((x,i)=>i%3===2?Math.min(127,Math.round(x*g.gain)):x));
  const inUse=new Set([cfg.gmdA,cfg.gmdB,...cfg.gmdFav]),all=[{id,name:(kind+' '+nr+(g.base?' ('+g.base+')':'')).slice(0,40),bpm:g.bpm,bars,taps:g.taps||[],...(g.st?{st:1}:{})},...cfg.ki];
  while(all.length>40){let i=all.length-1;while(i>0&&inUse.has(all[i].id))i--;all.splice(i||all.length-1,1);}
  cfg.ki=all;g.tmp=false;g.id=id;g.name=all[0].name;
  if(gmd.A===g){cfg.gmdA=id;cfg.gmdLast=id;cfg.song=g.name+(gmd.B?' / B: '+gmd.B.name:'');}if(gmd.B===g)cfg.gmdB=id;
  save();kiSync();if(view==='tap'){paintTap();paintMix();}paint();
}

/* ---------- Gleitender Teilwechsel ---------- */
let kiMorph=null,kiMor={key:''};
function kiMorphPrep(){
  if(!kiFits('A')||!kiFits('B'))return;
  const key=cfg.morph+'#'+kiKey('A')+'#'+kiKey('B');if(kiMor.key===key||kiKey('A')===kiKey('B'))return;
  const a=kiSrc('A',0,4),b=kiSrc('B',0,4),n=cfg.morph,me=kiMor={key};
  kiBack(async()=>{
    const [za,zb]=await kiCall('enc','groove4',{seqs:[a.hits,b.hits],steps:K4}),T=Array.from({length:n},(_,i)=>(i+1)/(n+1));
    const r=await kiCall('dec','groove4',{zs:[...T.map(t=>JDKi.slerp(za,zb,t)),...T.map(t=>JDKi.slerp(zb,za,t))]});
    const build=(rs,from,to)=>kiGroove(rs.flatMap((h,i)=>{const b0=(i%4)*16,t=T[i],near=t<.5?from:to,nh=near.hits.filter(x=>x[0]>=b0&&x[0]<b0+16);
      const bar=h.filter(x=>x[0]>=b0&&x[0]<b0+16&&x[2]>=10);return JDKi.toBars((t<.34||t>.66?JDKi.backbone(nh,bar):bar).map(x=>[x[0]-b0,x[1],x[2],x[3]]),1,near.map,false);}),'',true);
    me.B=build(r.slice(0,n),a,b);me.A=build(r.slice(n),b,a);return true;
  }).then(ok=>{if(!ok&&kiMor===me)kiMor={key:''};kiPaintState();});
}
const kiMorphReady=()=>!!cfg.morph&&kiFits('A')&&kiFits('B')&&kiMor.key===cfg.morph+'#'+kiKey('A')+'#'+kiKey('B')&&!!kiMor[part==='A'?'B':'A'];
/* Teil-Taste gedrückt: true, wenn das Gleiten übernimmt */
function kiMorphTap(){
  if(kiMorph){kiMorph=null;flash('Wechsel zurückgenommen');paint();return true;}
  if(!cfg.morph||pend||mode!=='play')return false;
  if(!kiMorphReady())return false;const to=part==='A'?'B':'A';
  kiMorph={to,g:kiMor[to],n:cfg.morph,i:-1,style:cfg.style};flash('Gleitend zu Teil '+to);paint();return true;
}

/* ---------- Fills vom Fortsetzungs-Modell ---------- */
let kiFil={key:'',pool:[]};
function kiFillPrep(){
  const key=kiKey(part);if(kiFil.key===key)return;
  const src=kiSrc(part,0,1),me=kiFil={key,pool:[],last:null},x0=src.hits.filter(h=>h[1]!==7).map(h=>[h[0],h[1],h[2],0]);
  if(x0.length<3)return;
  kiBack(async()=>{
    for(let tries=0;tries<4&&me.pool.length<5&&kiFil===me;tries++){
      const seqs=await kiCall('cont','rnn',{hits:x0,steps:16,add:16,temp:1+.1*tries,n:5});
      for(const f0 of seqs){if(kiFil!==me)break;const f=f0.filter(h=>h[0]<16),score=JDKi.fillScore(f,src.hits);if(!score)continue;
        const r=await kiCall('raw','hum',{hits:[...x0,...f.map(h=>[h[0]+16,h[1],90,0])],steps:32}),steps=Array.from({length:16},()=>[]);
        f.forEach(([s,c])=>{const i=(s+16)*9+c;steps[s].push([src.map[c],Math.max(42,Math.min(124,r.v[i]*140)),Math.max(-.5,Math.min(.5,r.o[i]))]);});
        me.pool.push({steps:steps.map(h=>JDEngine.playable(h)),score});}
    }
    me.pool.sort((a,b)=>a.score-b.score);return true;
  }).then(ok=>{if(!ok&&kiFil===me)kiFil={key:'',pool:[]};kiPaintState();});
}
function kiFillFor(from,want){
  if(!cfg.kiFill||S.steps!==16||from>=16||!kiFits(part)||kiFil.key!==kiKey(part)||kiFil.pool.length<2)return null;
  const loud=p=>p.steps.slice(from).filter(h=>h.some(x=>x[0]!=='kick')).length>=2;
  let p=kiFil.pool.filter(x=>x!==kiFil.last&&loud(x));if(!p.length)return null;
  if(want!==undefined&&p.length>=3){const k=Math.floor(p.length/3);p=p.slice(want*k,want===2?p.length:(want+1)*k);}
  const c=kiFil.last=p[Math.floor(Math.random()*p.length)],k=S.real?1:velScale(),f={};
  for(let s=from;s<16;s++)f[s]=c.steps[s].filter(x=>!cfg.mute.includes(JDEngine.VGROUP[x[0]])).map(x=>[x[0],x[1]*k,x[2]]);
  return f;
}

/* ---------- Mitspielen ----------
   kiLog hält fest, wann die letzten Takte begannen; daran wird jeder gehörte Anschlag eingeordnet. Alle zwei Takte geht das Gehörte
   an das Klopf-Modell; der laufende Groove bleibt, seine Bassdrum folgt ab dem nächsten Takt dem Gehörten (JDKi.follow). */
let absBar=0;const kiLog=[],kiFol={on:false,g:null,base:null,pos:[],last:null,mic:null,st:'',hitT:-1e9,own:[],raw:null,fit:null,self:0,tap:null,want:false};
function kiBarAt(t){
  absBar++;kiLog.push({n:absBar,t,d:stepDur()});if(kiLog.length>8)kiLog.shift();
  if(!kiFol.on||S.steps!==16)return;
  if(kiFol.base===null)kiFol.base=absBar;
  if(kiFol.tap){const p=kiFol.tap;p.bars.push({t,d:stepDur()});if(p.bars.length===5)setTimeout(()=>kiTapEnd(p),Math.max(0,t-performance.now()+450));return;}
  const k=absBar-kiFol.base;if(k>=2&&k%2===0){const n=absBar-2;setTimeout(()=>kiFol.raw?kiCalib():kiListen(n),Math.max(0,t-performance.now()+(kiFol.raw?520:Math.max(stepDur(),110+(kiFol.fit?kiFol.fit.lag:0)))));}
}
/* Auf der Bühne: hört der Drummer zu, und folgt er schon? Der Punkt leuchtet bei jedem gehörten Anschlag auf */
function folStage(){const b=$('folDot'),hit=performance.now()-kiFol.hitT<120;b.hidden=!kiFol.on;b.className=(kiFol.st==='folgt dir'?'ok':'')+(hit?' hit':'');b.textContent='Mitspielen: '+(kiFol.st||'hört zu');}
/* So viel später als geplant klingt das eingebaute Schlagzeug; beim Einmessen über das Mikrofon ist das schon enthalten */
const kiOutLag=()=>cfg.audio&&!out&&ac?((ac.outputLatency||ac.baseLatency||0)*1000):0;
function folBlink(){
  kiFol.hitT=performance.now();if(kiFol.on){folStage();setTimeout(folStage,140);}
  const p=$('folPad');p.classList.add('hit');setTimeout(()=>p.classList.remove('hit'),90);
}
function kiOnset(t){
  if(!kiFol.mic||kiFol.fit)folBlink();                                          // am Eingang ohne mitgehörtes Schlagzeug blinkt es schon früher, siehe kiMicStart
  if(!kiFol.on||!run)return;
  kiFol.pos.push(t-(kiFol.fit?0:kiOutLag()));if(kiFol.pos.length>400)kiFol.pos.shift();
}
/* Mikrofon: Zuerst spielt das Schlagzeug rund zwei Takte allein. Daraus ergibt sich, wie spät und wie laut es im Mikrofon ankommt;
   danach fallen seine Schläge heraus, und die übrigen Anschläge werden um dieselbe Verzögerung zurückgerechnet. */
const kiOwn=(t,d,v)=>{const o=kiFol.own;o.push([t,d,v]);if(o.length>900)o.splice(0,300);};
function kiMicOnset(t,l){
  if(!kiFol.on||!run)return;
  if(kiFol.raw){kiFol.raw.push([t,l]);return;}
  if(kiFol.fit){if(JDKi.isEcho(t,l,kiFol.own,kiFol.fit)){kiFol.self++;return;}t-=kiFol.fit.lag;}
  else{if(kiFol.tap){kiFol.tap.a.push(t-kiOutLag());tapLabel('Viertel: '+kiFol.tap.a.length+(kiFol.tap.a.length===1?' Ton':' Töne'),true);}t-=cfg.micLag;}
  kiOnset(t);
}
/* Ohne mitgehörtes Schlagzeug (Audio-Interface) ist die Verzögerung so nicht zu messen. Dafür spielt man vier Takte lang Viertel mit. */
function kiTapGo(){kiFol.want=false;kiFol.tap={a:[],bars:[]};kiFol.g=null;kiFol.last=null;kiFol.st='spiel Viertel';folStage();tapLabel('Jetzt Viertel spielen',true);flash('Viertel mitspielen');
  folMsg('Spiel jetzt auf jede Zählzeit einen kurzen Ton, genau mit dem Schlagzeug, bis hier das Ergebnis steht (rund vier Takte).');}
function kiTapEnd(p){
  if(!kiFol.on||!run||kiFol.tap!==p)return;
  const f=JDKi.beatFit(p.a,p.bars);kiFol.tap=null;kiFol.base=null;kiFol.pos=[];kiFol.st='hört zu';
  if(f&&f.lag<=400){cfg.micLag=Math.max(0,f.lag);$('micLag').value=cfg.micLag;save();folPaint();flash('Verzögerung: '+cfg.micLag+' ms');tapLabel(cfg.micLag+' ms gemessen');folMsg('Gemessen: Deine Töne kommen '+cfg.micLag+' ms später an ('+f.n+' von '+f.of+' Tönen passen zusammen). Das wird ab jetzt ausgeglichen. Spiel einfach weiter.','ok');}
  else{folStage();flash('Messung ungenau');tapLabel(p.a.length<6?'Zu wenig gehört':'Zu ungleichmäßig');folMsg(p.a.length<6?'Nur '+p.a.length+' Töne gehört, das reicht nicht. Stell die Empfindlichkeit höher und miss noch einmal.':'Die Töne lagen zu ungleichmäßig. Miss noch einmal und spiel nur auf die vier Zählzeiten.','bad');}
}
/* Der Knopf startet die Messung jedes Mal von vorn und zeigt selbst, was gerade dran ist */
async function kiTapStart(){
  if(S.steps!==16){folMsg('Mitspielen geht nur im 4/4-Raster. Wähle einen anderen Stil.','bad');tapLabel('Nur im 4/4-Raster');return;}
  if(!kiFol.on){tapLabel('Öffne den Eingang …');folMsg('Öffne den Eingang. Fragt der Browser nach dem Mikrofon, erlaube es.');await kiFollowToggle();if(!kiFol.on){tapLabel('Eingang geht nicht auf');return;}}
  Object.assign(kiFol,{want:true,tap:null,raw:[],fit:null,g:null,last:null,base:null,pos:[],self:0,st:'nicht spielen'});if(!run)startRun();
  folStage();flash('Nicht spielen');tapLabel('Jetzt nicht spielen …',true);folMsg('Spiel gerade nichts, rund drei Takte lang. Danach sagt der Knopf, wann du Viertel mitspielst.');
}
let tapT=0;
function tapLabel(t,keep){const b=$('micTap');clearTimeout(tapT);b.textContent=t||'Verzögerung messen';b.classList.toggle('pri',!!keep);if(t&&!keep)tapT=setTimeout(tapLabel,6000);}
function kiCalib(){
  if(!kiFol.on||!run||!kiFol.raw)return;
  const raw=kiFol.raw,f=JDKi.echoFit(raw,kiFol.own,60000/cfg.bpm);kiFol.raw=null;kiFol.fit=f;kiFol.self=0;kiFol.pos=[];kiFol.st='hört zu';folStage();flash('Jetzt dazuspielen');
  folMsg(f?'Eingemessen: Das Schlagzeug kommt '+Math.round(f.lag)+' ms später im Mikrofon an und wird ausgeblendet. Jetzt dazuspielen.':
    raw.length<4?'Das Mikrofon hört das Schlagzeug kaum, es muss nichts ausgeblendet werden. Jetzt dazuspielen.'+(cfg.micLag?'':' Landen deine Töne daneben, tippe einmal auf „Verzögerung messen“.'):'Das Schlagzeug ließ sich im Mikrofon nicht sicher erkennen. Hast du schon mitgespielt? Dann schalte Mitspielen aus und wieder ein und warte zwei Takte.',f||raw.length<4?'ok':'bad');
  if(kiFol.want){if(f){kiFol.want=false;tapLabel('Schlagzeug gehört: '+Math.round(f.lag)+' ms');folMsg('Der Eingang hört das Schlagzeug, '+Math.round(f.lag)+' ms verspätet. Das ist jetzt ausgeglichen, du musst nichts weiter messen. Hast du eben doch gespielt? Dann tippe noch einmal und warte.','ok');}else kiTapGo();}
}
async function kiListen(n){
  if(!kiFol.on||!run||kiFol.tap)return;
  const a=kiLog.find(x=>x.n===n),b=kiLog.find(x=>x.n===n+1);if(!a||!b)return;
  const pos=[];kiFol.pos.forEach(t=>{const l=t>=b.t-b.d/2?b:a,p=(t-l.t)/l.d+(l===b?16:0);if(p>=-.5&&p<32.5)pos.push(p);});
  kiFol.pos=kiFol.pos.filter(t=>t>=b.t);
  const taps=JDKi.tapsFrom(pos,32),self=kiFol.self;kiFol.self=0;
  kiFol.st=taps.length<3?(self>3?'hört nur das Schlagzeug':'hört dich nicht'):kiFol.g?'folgt dir':'hört zu';folStage();
  if(taps.length<3){folMsg(kiFol.g?'Ich höre dich gerade nicht, der Groove bleibt.':'Ich höre fast nichts ('+taps.length+' Anschläge in zwei Takten). Der Drummer spielt so weiter wie bisher.'+(cfg.folSrc!=='mic'?'':self>3?' Das Mikrofon hört vor allem das Schlagzeug. Geh näher an den Bass oder nimm ein Audio-Interface.':' Stell die Empfindlichkeit höher oder geh näher ans Mikrofon.'));return;}
  if(kiFol.g&&kiFol.last&&JDKi.dist(kiFol.last,taps)<.25){folMsg('Gleicher Rhythmus, der Groove bleibt.');return;}
  const steps=taps.map(x=>x[0]);
  if(JDKi.ownEcho(kiFol.g?JDKi.fromBars(kiFol.g.bars,1):folBase(),steps)){kiFol.last=taps;kiFol.st='passt schon';folStage();folMsg('Das passt schon zum Groove, er bleibt. Spielst du gerade gar nicht, hört das Mikrofon nur das Schlagzeug.');return;}
  /* Ohne Modell (kein Netz, noch nicht geladen) folgt die Bassdrum trotzdem; es bestimmt nur die Auswahl mit */
  let m=[];if(kiFol.ready)try{const [z]=await kiCall('enc','tap2',{seqs:[taps],steps:32});[m]=await kiCall('dec','tap2',{zs:[z],temp:+$('kiTemp').value||.5});}catch(e){kiFol.ready=false;}
  if(!kiFol.on||!run)return;
  kiFol.last=taps;kiFol.src={m,steps};folBuild();$('folKeep').disabled=false;kiFol.st='folgt dir';folStage();flash('Folgt dir');
  folMsg(taps.length+' Anschläge gehört. Die Bassdrum folgt jetzt deinem Rhythmus.','ok');
}
/* Zwei Takte des laufenden Grooves samt seinem Swing, als Grundlage zum Mitspielen */
function folBase(){const h=kiSrc(part,0,2).hits;return S.real?h:h.map(([s,c,v])=>[s,c,v,swingOff(s%16)/stepDur()]);}
function folBuild(){
  const {m,steps}=kiFol.src,map=kiSrc(part,0,2).map,h=JDKi.follow(folBase(),m,steps,2).map(x=>x[1]===0&&!S.real?[x[0],0,x[2]/1.2,x[3]]:x),      // die Engine hebt die Bassdrum aufgezeichneter Grooves um 1,2 an
    g=kiGroove(JDKi.toBars(h,2,map,true),'Mitgespielt',true);
  g.kind='Mitgespielt';g.taps=steps;kiFol.g=g;kiFol.key=kiKey(part);
}
const folMsg=(t,c)=>{const m=$('folMsg');m.textContent=t;m.className='msg'+(c?' '+c:'');};
async function kiFollowToggle(){
  if(kiFol.on){tapLabel();kiFol.on=false;kiFol.tap=null;kiFol.want=false;kiFol.g=null;kiFol.last=null;kiMicStop();folPaint();folMsg('Aus. Der Drummer spielt wieder seinen Groove.');flash('Mitspielen aus');return;}
  if(S.steps!==16){folMsg('Mitspielen geht nur im 4/4-Raster. Wähle einen anderen Stil.','bad');flash('Nur im 4/4-Raster');return;}
  if(cfg.folSrc==='mic'){if(kiFol.busy)return;kiFol.busy=true;const ok=await kiMicStart();kiFol.busy=false;if(!ok)return;}   // zweites Tippen während der Mikrofon-Freigabe zählt nicht
  const mic=cfg.folSrc==='mic';Object.assign(kiFol,{on:true,own:[],raw:mic?[]:null,fit:null,self:0,st:mic?'bitte zwei Takte warten':'hört zu',g:null,last:null,base:null,pos:[],ready:false});folPaint();
  if(!run)startRun();folMsg(mic?'Bitte zwei Takte nicht spielen: Ich messe ein, wie das Schlagzeug im Mikrofon klingt.':'Ich höre zu. Der Drummer spielt weiter, klopf einfach dazu.');flash(mic?'Zwei Takte warten':'Mitspielen an');
  kiCall('load','tap2',{}).then(()=>{kiFol.ready=true;},()=>{});
}
function folPaint(){folStage();const b=$('folBtn');b.textContent=kiFol.on?'Mitspielen aus':'Mitspielen an';b.classList.toggle('on',kiFol.on);$('micBox').hidden=cfg.folSrc!=='mic';$('folPad').hidden=cfg.folSrc==='mic';
  $('micLagL').textContent=cfg.micLag+' ms';$('micLvl').lastElementChild.style.left=(100*(micDb()+70)/70)+'%';}
/* Mikrofon: Die Anschlag-Erkennung (JDKi.makeOnset) läuft im AudioWorklet; hierher kommen nur Zeitpunkte und der Pegel */
const micDb=()=>-15-cfg.micThr/2;                                              // Schwelle in dB: -15 (taub) bis -65 (empfindlich)
async function kiMicStart(){
  initAudio();if(!ac||!ac.audioWorklet||!navigator.mediaDevices){folMsg('Dieser Browser gibt das Mikrofon nicht frei. Die Seite muss über https geöffnet sein.','bad');return false;}
  let st;const id=$('micSel').value;
  try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,latency:{ideal:0},...(id?{deviceId:{exact:id}}:{})}});}
  catch(e){folMsg(e.name==='NotAllowedError'?'Das Mikrofon ist für diese Seite nicht erlaubt. Tippe auf das Schloss neben der Adresse und erlaube es.':'Kein Zugriff auf den Eingang: '+(e.message||e.name),'bad');return false;}
  try{
    if(!ac.jdOnset){
      const code='const mk='+JDKi.makeOnset.toString()+';registerProcessor("jd-onset",class extends AudioWorkletProcessor{constructor(o){super();this.d=mk(sampleRate,o.processorOptions);this.n=0;this.on=true;this.port.onmessage=e=>{if(e.data.stop)this.on=false;else this.d.set(e.data);};}'+
        'process(i){const c=i[0];let x=c[0];if(x&&c[1]){x=x.slice();for(let k=0;k<x.length;k++)x[k]+=c[1][k];}if(x){const b=currentTime-this.d.pos()/sampleRate;this.d.push(x,(p,l)=>this.port.postMessage({o:b+p/sampleRate,v:l}),()=>this.port.postMessage({b:1}));}if(++this.n%16===0)this.port.postMessage({l:this.d.level()});return this.on;}});';
      const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));await ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);ac.jdOnset=true;}
    const src=ac.createMediaStreamSource(st),node=new AudioWorkletNode(ac,'jd-onset',{processorOptions:{low:1200,thr:Math.pow(10,micDb()/20)}}),z=ac.createGain();z.gain.value=0;
    node.port.onmessage=e=>{const d=e.data;if(d.l!==undefined){$('micLvl').firstElementChild.style.width=Math.max(0,Math.min(100,100*(20*Math.log10(d.l+1e-6)+70)/70))+'%';return;}
      if(d.b){if(!kiFol.fit&&!kiFol.raw)folBlink();return;}                       // sofort zeigen; der Pegel (30 ms später) zählt nur beim Aussortieren
      kiMicOnset(performance.now()-(ac.currentTime-d.o)*1000,d.v);};
    src.connect(node);node.connect(z);z.connect(ac.destination);kiFol.mic={st,src,node,z};
    navigator.mediaDevices.enumerateDevices().then(l=>{const s=$('micSel'),v=s.value;s.textContent='';[['','Standard'],...l.filter(x=>x.kind==='audioinput'&&x.deviceId!=='default').map((x,i)=>[x.deviceId,x.label||'Eingang '+(i+1)])].forEach(([a,b])=>s.add(new Option(b,a)));s.value=v;});
    return true;
  }catch(e){st.getTracks().forEach(t=>t.stop());folMsg('Die Anschlag-Erkennung ließ sich nicht starten: '+e.message,'bad');return false;}
}
function kiMicStop(){const m=kiFol.mic;if(!m)return;kiFol.mic=null;m.node.port.postMessage({stop:1});m.st.getTracks().forEach(t=>t.stop());[m.src,m.node,m.z].forEach(n=>n.disconnect());$('micLvl').firstElementChild.style.width='0';}

/* ---------- Grooves mischen ---------- */
const MIX={x:.5,y:.5,z:new Map(),busy:false,again:false};
function paintMix(){
  const box=$('mixSel'),old=[...box.querySelectorAll('select')].map(s=>s.value);if(!gIndex){gLoadIndex().then(paintMix).catch(()=>{});return;}
  const ids=new Set([...cfg.gmdFav,...cfg.ki.map(k=>k.id)]),opt=[['','leer'],['now','gerade laufend'],...gIndex.filter(e=>ids.has(e[0])).map(e=>[e[0],e[2]+' · '+e[3]])];
  box.textContent='';
  for(let i=0;i<4;i++){const l=document.createElement('label'),s=document.createElement('select');l.className='fld';l.style.flex='1 1 10em';l.textContent='Ecke '+(i+1);opt.forEach(([v,t])=>s.add(new Option(t,v)));
    s.value=old[i]||'';if(s.selectedIndex<0)s.value='';s.addEventListener('change',()=>{MIX.z.delete(i);if(MIX.live)mixGo();});l.appendChild(s);box.appendChild(l);}
}
const mixMsg=(t,c)=>{const m=$('mixMsg');m.textContent=t;m.className='msg'+(c?' '+c:'');};
async function mixCorner(i){
  const v=$('mixSel').querySelectorAll('select')[i].value;if(!v)return null;
  const o=MIX.z.get(i);if(o&&o.v===v)return o;
  let src;
  if(v==='now'){if(!kiFits(part))throw new Error('Der laufende Groove passt nicht ins gerade 4/4-Raster (Ecke '+(i+1)+')');src=kiSrc(part,0,4);}
  else{const g=await gLoad(v);if(!g)throw new Error('Groove in Ecke '+(i+1)+' ließ sich nicht laden');if(g.tri===1)throw new Error('Der Groove in Ecke '+(i+1)+' ist triolisch und passt nicht ins Raster');
    const bars=Array.from({length:4},(_,k)=>g.bars[JDEngine.gBarAt(g,0,k)]);src={hits:JDKi.fromBars(bars,g.gain),map:JDKi.voiceMap(JDKi.namesOfBars(bars)),bpm:g.bpm};}
  const [z]=await kiCall('enc','groove4',{seqs:[src.hits],steps:K4},mixMsg),r={...src,z,v};MIX.z.set(i,r);return r;
}
/* Richtung „dichter" aus bis zu 160 geraden Aufnahmen; einmal berechnet, danach gespeichert */
async function mixDir(){
  if(MIX.dir)return MIX.dir;
  try{const d=JSON.parse(localStorage.getItem('jdDicht1'));if(Array.isArray(d)&&d.length>8&&d.every(Number.isFinite))return MIX.dir=d;}catch(e){}
  const idx=(await gLoadIndex()).filter(e=>e[1]!=='ki'&&e[4]>=4),stepN=Math.max(1,idx.length/220),seqs=[];
  for(let k=0;k<idx.length&&seqs.length<160;k+=stepN){const g=await gLoad(idx[Math.floor(k)][0]);if(g&&g.tri!==1&&g.core.length>=4)seqs.push(JDKi.fromBars(g.core.slice(0,4).map(b=>g.bars[b]),g.gain));}
  const zs=[];for(let i=0;i<seqs.length;i+=16){mixMsg('Werte Aufnahmen aus: '+i+' von '+seqs.length);zs.push(...await kiCall('enc','groove4',{seqs:seqs.slice(i,i+16),steps:K4}));}
  const d=JDKi.direction(zs,seqs.map(h=>h.length)).map(x=>Math.round(x*1e4)/1e4);try{localStorage.setItem('jdDicht1',JSON.stringify(d));}catch(e){}
  return MIX.dir=d;
}
async function mixGo(){
  if(MIX.busy){MIX.again=true;return;}
  MIX.busy=true;
  try{do{MIX.again=false;
    const c=[];for(let i=0;i<4;i++)c.push(await mixCorner(i));
    const use=c.map(x=>!!x);if(use.filter(x=>x).length<2){mixMsg('Lege erst in mindestens zwei Ecken einen Groove.','bad');break;}
    const w=JDKi.corners(MIX.x,MIX.y,use),on=c.filter(x=>x),z=JDKi.mix(on.map(x=>x.z),w.filter((_,i)=>use[i]));
    /* „dichter": ein Stück weit in beide Richtungen probieren und die Fassung nehmen, die der gewünschten Zahl von Schlägen am nächsten kommt */
    const a=+$('mixD').value;let zs=[z];if(a){const d=await mixDir();zs=[z,...[-3,-2,-1.3,-.7,.7,1.3,2,3].map(k=>JDKi.add(z,d,k))];}
    const hs=(await kiCall('dec','groove4',{zs},mixMsg)).map(h=>h.filter(x=>x[2]>=8)),goal=hs[0].length*(1+.22*a),t=hs.reduce((b,h)=>Math.abs(h.length-goal)<Math.abs(b.length-goal)?h:b);
    if(t.length<8){mixMsg('An dieser Stelle kommt fast nichts heraus. Zieh den Punkt etwas weiter.','bad');continue;}
    const top=c[w.indexOf(Math.max(...w))],g=kiGroove(JDKi.toBars(t,4,top.map,true),'Mischung');g.kind='Mischung';g.mix=true;
    if(run&&S.real&&gmd.A&&gmd.A.mix&&gmd.A.tmp&&!pendingStyle){g.bpm=cfg.bpm;gmd.A=g;part='A';paint();}                // beim Ziehen nahtlos ab dem nächsten Takt
    else{g.bpm=run?cfg.bpm:(top.bpm||cfg.bpm);kiSwap(g);if(!run)startRun();}
    MIX.live=true;$('mixKeep').disabled=false;
    mixMsg('Anteile: '+w.map((x,i)=>use[i]?'Ecke '+(i+1)+' '+Math.round(x*100)+' %':'').filter(Boolean).join(', ')+' · '+Math.round(t.length/4)+' Schläge pro Takt','ok');
  }while(MIX.again);}catch(e){mixMsg('Das hat nicht geklappt: '+e.message+'.'+kiNet(),'bad');}
  MIX.busy=false;
}

/* ---------- Klopfen ---------- */
let kiN=2,kiTaps=new Array(32).fill(false),kiRec=null,kiQuiet=0,kiLock=0,kiCands=[];
/* Nach der Aufnahme klopft man leicht noch einen Schlag zu viel. Bis kurz nach dem letzten Schlag startet deshalb nichts neu */
const kiLate=()=>{const t=performance.now();if(t>=kiLock)return false;kiLock=Math.max(kiLock,t+1000);return true;};
function kiUnlock(){const r=kiLock-performance.now();if(r>0){setTimeout(kiUnlock,r+10);return;}$('kiPad').classList.remove('done');if(!kiRec)paintTap();}
function kiSync(){if(!gIndex)return;gIndex=gIndex.filter(e=>e[1]!=='ki').concat(cfg.ki.map(k=>[k.id,'ki',k.name,k.bpm,k.bars.length,k.st?'Stem':'Modell']));gFiles.ki={};cfg.ki.forEach(k=>{gFiles.ki[k.id]=k.bars;});}
function kiMsg(t,c){const m=$('kiMsg');m.textContent=t;m.className='msg'+(c?' '+c:'');}
let tapPart='tpTap',kiShow=null;                                             // kiShow: der Groove, den Spalte 3 zeigt
function paintTap(){
  for(const k of['tpTap','tpStem','tpPlay','tpMix'])$(k).hidden=k!==tapPart;
  [...$('tapNav').children].forEach(b=>b.classList.toggle('sel',b.dataset.t===tapPart));if(tapPart==='tpStem')stemPaint();else stemQuiet();
  if(document.activeElement!==$('kiBpm'))$('kiBpm').value=cfg.bpm;[...$('kiBars').children].forEach(b=>b.classList.toggle('sel',+b.dataset.n===kiN));folPaint();
  [...$('kiFree').children].forEach(b=>b.classList.toggle('sel',b.dataset.f===$('kiTemp').value));
  const g=$('kiGrid');g.textContent='';
  kiTaps.forEach((on,i)=>{const c=document.createElement('i');c.className=(i%4===0?'q ':'')+(on?'on':'');c.addEventListener('click',()=>{if(kiRec)return;kiTaps[i]=!kiTaps[i];paintTap();});g.appendChild(c);});
  if(!kiRec&&!/run|done/.test($('kiPad').className))kiPadText('KLOPFEN',kiTaps.some(x=>x)?'Antippen, um neu aufzunehmen':'Antippen: erst zählt ein Takt vor, dann klopfst du');
  const live=S.real&&gmd.A&&(kiCands.includes(gmd.A)||gmd.A.grp==='ki')?gmd.A:null;if(live)kiShow=live;
  const cb=$('kiCands'),c=kiShow;cb.textContent='';cb.hidden=!kiCands.length;
  kiCands.forEach((x,i)=>{const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label','Vorschlag '+(i+1));if(c===x)b.className='sel';b.addEventListener('click',()=>kiHear(x));cb.appendChild(b);});
  $('kiName').textContent=c?c.name:'Anhören';
  const playing=run&&live===c&&!!c;$('kiPlayBtn').disabled=!c;$('kiPlayBtn').textContent=playing?'Auf die Bühne':'Spielen';$('kiKeepBtn').disabled=!c||!c.tmp;$('kiKeepBtn').textContent=c&&!c.tmp?'Abgelegt':'Ablegen';
  kiLanes(c);
  const l=$('kiList');l.textContent='';
  if(!cfg.ki.length){const p=document.createElement('p');p.textContent='Noch nichts abgelegt. Abgelegtes steht auch unter „Grooves".';l.appendChild(p);}
  cfg.ki.forEach(k=>{const r=document.createElement('div'),a=document.createElement('button'),d=document.createElement('button');
    a.textContent=(cfg.gmdFav.includes(k.id)?'★ ':'')+k.name+' · '+k.bpm+' · '+k.bars.length+' Takte';if(S.real&&cfg.gmdA===k.id)a.className='sel';
    a.addEventListener('click',async()=>{await gLoadIndex();if(await gPick(k.id,false,true)){if(!run)startRun();setTimeout(paintTap,160);}});r.appendChild(a);
    if(k.taps.length){const t=document.createElement('button');t.textContent='Rhythmus holen';t.addEventListener('click',()=>{if(kiRec)return;kiN=k.bars.length>2?4:2;kiTaps=new Array(kiN*16).fill(false);k.taps.forEach(s=>{if(s<kiTaps.length)kiTaps[s]=true;});setBpm(k.bpm);paintTap();});r.appendChild(t);}
    d.textContent='✕';d.setAttribute('aria-label','Löschen');d.addEventListener('click',()=>{
      if(S.real&&(cfg.gmdA===k.id||cfg.gmdB===k.id)){kiMsg('Dieser Groove läuft gerade. Wähle erst einen anderen.','bad');return;}
      if(!d.dataset.sure){d.dataset.sure='1';d.textContent='Löschen?';setTimeout(()=>{if(d.isConnected){delete d.dataset.sure;d.textContent='✕';}},3000);return;}
      cfg.ki=cfg.ki.filter(x=>x.id!==k.id);cfg.gmdFav=cfg.gmdFav.filter(x=>x!==k.id);if(cfg.gmdLast===k.id)cfg.gmdLast='';save();kiSync();paintTap();paintMix();paintQuick();});
    r.appendChild(d);l.appendChild(r);});
}
function kiHear(g){kiShow=g;kiSwap(g);if(!run)startRun();setTimeout(paintTap,160);}
function kiPadText(a,b){const p=$('kiPad');p.children[0].textContent=a;p.children[1].textContent=b;}
/* Bild des Grooves: eine Zeile je Instrument, kräftiger = lauter; ein Ring ist die offene Hi-Hat */
function kiLanes(g){
  const box=$('kiLanes');box.textContent='';if(!g){box.textContent='Hier erscheint, was das Modell aus deinem Rhythmus macht.';return;}
  const n=g.bars.length*16,h=JDKi.fromBars(g.bars,g.gain),basic=['Hi-Hat','Snare','Bassdrum'];
  [['Crash','240,138,93',[7]],['Ride','94,214,190',[8]],['Hi-Hat','57,182,242',[2,3]],['Snare','243,241,234',[1]],['Toms','183,156,247',[4,5,6]],['Bassdrum','245,179,46',[0]]].forEach(([t,c,cl])=>{
    const v=new Array(n).fill(0);h.forEach(x=>{if(cl.includes(x[1]))v[x[0]]=Math.max(v[x[0]],x[2]);});if(!basic.includes(t)&&!v.some(x=>x))return;
    const open=t==='Hi-Hat'?new Set(h.filter(x=>x[1]===3).map(x=>x[0])):null;
    const r=document.createElement('div'),s=document.createElement('span'),st=document.createElement('div');s.textContent=t;st.className='strip';st.style.display='grid';
    v.forEach((x,i)=>{const e=document.createElement('i');if(i%4===0)e.className='q';if(x)e.style.setProperty('--c','rgba('+c+','+(.25+.75*x/127).toFixed(2)+')');if(open&&open.has(i))e.classList.add('op');st.appendChild(e);});r.appendChild(s);r.appendChild(st);box.appendChild(r);});
}
/* Einklopfen: ein Takt Vorzähler, dann kiN Takte aufnehmen und auf Sechzehntel runden */
function kiClick(t,strong){
  if(out||cfg.audio){hit('stick',strong?115:80,t,true);return;}
  initAudio();const at=ac.currentTime+Math.max(0,(t-performance.now())/1000),o=ac.createOscillator(),g=ac.createGain();
  o.frequency.value=strong?1500:1000;g.gain.setValueAtTime(.25,at);g.gain.exponentialRampToValueAtTime(.001,at+.05);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+.06);
}
function kiStart(){
  if(kiRec)return;if(run)stopRun();if(cfg.audio)initAudio();
  const beat=60000/cfg.bpm,t0=performance.now()+250,start=t0+4*beat,n=kiN*4,pad=$('kiPad');
  for(let i=0;i<4+n;i++)kiClick(t0+i*beat,i%4===0);
  kiTaps=new Array(kiN*16).fill(false);paintTap();
  kiRec={start,step:beat/4,n:kiN*16};kiQuiet=start+n*beat+500;
  pad.classList.add('run');kiPadText('1 · 2 · 3 · 4','Vorzählen, gleich geht es los');
  const dots=[...pad.querySelectorAll('.dots i')];
  for(let i=0;i<4+n;i++)setTimeout(()=>{if(!kiRec)return;dots.forEach((d,k)=>d.classList.toggle('on',k===i%4));if(i>=4)kiPadText('KLOPFEN','Takt '+(Math.floor(i/4))+' von '+kiN+' · Finger, Taste oder Pedal');},Math.max(0,t0+i*beat-performance.now()));
  setTimeout(()=>{if(kiRec){pad.classList.add('rec');kiPadText('JETZT','Finger, Taste oder Pedal');}},Math.max(0,start-performance.now()-beat/2));
  setTimeout(()=>{kiRec=null;pad.classList.remove('rec','run');pad.classList.add('done');kiLock=performance.now()+Math.max(1500,2*beat);
    const c=kiTaps.filter(x=>x).length;kiPadText('FERTIG',c?c+' Schläge aufgenommen':'Nichts aufgenommen');paintTap();kiUnlock();kiMsg(c?c+' Schläge aufgenommen. Jetzt erzeugen.':'Nichts aufgenommen.',c?'ok':'bad');},start+n*beat+beat/4-performance.now());
}
function kiTap(ts){
  if(!kiRec)return;
  const lag=cfg.audio&&!out&&ac?((ac.outputLatency||ac.baseLatency||0)*1000):0;      // der Vorzähler kommt aus dem Lautsprecher etwas später an
  const s=Math.round(((ts||performance.now())-lag-kiRec.start)/kiRec.step);
  if(s>=-1&&s<=kiRec.n){const i=(s+kiRec.n)%kiRec.n;kiTaps[i]=true;const c=$('kiGrid').children[i];if(c)c.classList.add('on');const p=$('kiPad');p.classList.add('hit');setTimeout(()=>p.classList.remove('hit'),80);}
}
async function kiGen(){
  if(kiBusy)return;kiLock=0;
  const taps=kiTaps.map((on,i)=>on?i:-1).filter(i=>i>=0);
  if(!taps.length){kiMsg('Erst einen Rhythmus vorgeben: einklopfen oder Kästchen antippen.','bad');return;}
  kiBusy=true;$('kiGen').disabled=true;
  try{
    const n=kiN,mod='tap'+n,t=performance.now(),temp=+$('kiTemp').value||.5,[z]=await kiCall('enc',mod,{seqs:[taps.map(s=>[s,2,80,0])],steps:n*16},kiMsg);
    /* Der erste Vorschlag ist die naheliegendste Fassung, die übrigen entfernen sich Schritt für Schritt von der Vorgabe */
    const ok=$('kiTidy').checked,list=[];
    for(let r=0;r<3&&list.length<4;r++)list.push(...(await kiCall('dec',mod,{zs:[z,z,JDKi.near(z,1-.15*temp),JDKi.near(z,1-.35*temp)],temp},kiMsg)).map(h=>ok?JDKi.tidy(h,n,{keep:taps,kick1:true}):h).filter(h=>h.length>=6*n&&Array.from({length:n},(_,b)=>h.some(x=>x[0]>>4===b)).every(x=>x)));
    list.length=Math.min(4,list.length);if(!list.length)throw new Error('Das Modell hat zu wenige Schläge geliefert. Versuch es mit mehr Freiheit oder einem volleren Rhythmus');
    /* Nummer 1 bleibt, wie das Modell sie spielt; die übrigen bringen weitere Instrumente ins Spiel */
    const KIND=[['',''],['offen','offene Hi-Hat'],['ride','Ride'],['toms','Toms']];
    kiCands=KIND.map(([k,t],i)=>{const src=list[i%list.length],h=k?JDKi.colour(src,n,k,taps):src,g=kiGroove(JDKi.toBars(h,n,null,true),(i+1)+(t?' · '+t:' · wie vom Modell'));g.taps=taps;g.kind='Geklopft';return g;});
    kiShow=kiCands[0];kiSwap(kiCands[0]);if(!run)startRun();
    kiMsg('4 Vorschläge in '+Math.round(performance.now()-t)+' ms. Nummer 1 läuft.','ok');setTimeout(paintTap,160);
  }catch(e){kiMsg('Das hat nicht geklappt: '+(e&&e.message||e)+'.'+kiNet(),'bad');}
  kiBusy=false;$('kiGen').disabled=false;
}

/* ---------- Anzeige und Modell-Verwaltung ---------- */
function kiPaintState(){
  const m=$('kiState');if(!m)return;const any=cfg.human==='ki'||cfg.wander||cfg.morph||cfg.kiFill,L=[];
  if(any){
    if(!kiFits(part))L.push('Der laufende Stil passt nicht ins gerade 4/4-Raster; die Funktionen pausieren.');
    else{if(cfg.human==='ki')L.push(S.real?'Timing: Echte Aufnahmen behalten ihr eigenes.':'Timing: '+((kiHum.get(kiHumKey(part,Math.max(0,barNo)))||{}).f?'bereit.':'noch nicht berechnet.'));
      if(cfg.morph)L.push('Gleiten: '+(kiMor.A&&kiMor.B?'bereit.':kiKey('A')===kiKey('B')?'Erst Teil B wählen („als Teil B" unter Grooves).':'noch nicht berechnet, bis dahin Wechsel mit Fill.'));
      if(cfg.kiFill)L.push('Fills: '+(kiFil.pool.length>1?kiFil.pool.length+' bereit.':'noch keine.'));}
    if(!run)L.push('Gerechnet wird, sobald der Drummer läuft.');
  }
  if(kiErr)L.push('Modell nicht verfügbar: '+kiErr+'.'+kiNet());
  m.textContent=L.join(' ');m.className='msg'+(kiErr?' bad':'');
  if(view==='set'&&setCat==='modelle')modPaint();
}
async function modPaint(){
  const box=$('modList');let h={};try{h=await kiCall('have');}catch(e){}
  box.textContent='';for(const k in MOD_NAME){const r=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=MOD_NAME[k][0]+' ('+MOD_NAME[k][1]+')';b.textContent=h[k]?'gespeichert':'nicht geladen';b.style.color=h[k]?'var(--go)':'var(--dim)';r.appendChild(a);r.appendChild(b);box.appendChild(r);}
}
const modMsg=(t,c)=>{const m=$('modMsg');m.textContent=t;m.className='msg'+(c?' '+c:'');};
async function modAll(){
  $('modAll').disabled=true;const bad=[];let be='';try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();}catch(e){}
  for(const k in MOD_NAME){const t=performance.now();modMsg('Lade „'+MOD_NAME[k][0]+'" …');try{be=(await kiCall('load',k)).backend;}catch(e){bad.push(MOD_NAME[k][0]+': '+e.message);}await modPaint();}
  modMsg(bad.length?'Nicht geladen: '+bad.join('; ')+'.'+kiNet():'Alle Modelle sind gespeichert. Gerechnet wird mit '+(be==='webgl'?'dem Grafikchip.':'dem Hauptprozessor ('+be+'), das ist langsamer.'),bad.length?'bad':'ok');$('modAll').disabled=false;
}
function kiInit(){
  const on=(id,ev,f)=>$(id).addEventListener(ev,f);
  [...$('tapNav').children].forEach(b=>b.addEventListener('click',()=>{tapPart=b.dataset.t;paintTap();paintMix();}));
  [...$('kiFree').children].forEach(b=>b.addEventListener('click',()=>{$('kiTemp').value=b.dataset.f;paintTap();}));
  on('kiMinus','click',()=>{setBpm(cfg.bpm-1);paintTap();});on('kiPlus','click',()=>{setBpm(cfg.bpm+1);paintTap();});
  on('kiPlayBtn','click',()=>{if(!kiShow)return;if(run&&S.real&&gmd.A===kiShow)show('play');else kiHear(kiShow);});
  on('kiKeepBtn','click',()=>{if(kiShow&&kiShow.tmp){kiKeep(kiShow);kiMsg('„'+kiShow.name+'" abgelegt.','ok');}});
  [['wander',1],['morph',1]].forEach(([k])=>{$(k).value=cfg[k];on(k,'change',e=>{cfg[k]=+e.target.value||0;kiErrT=-1e9;kiWan=null;save();kiPaintState();});});
  $('kiFill').checked=cfg.kiFill;on('kiFill','change',e=>{cfg.kiFill=e.target.checked;kiErrT=-1e9;save();kiPaintState();});
  on('human','change',()=>{kiErrT=-1e9;kiPaintState();});
  on('stVar','click',kiVariant);
  $('folSrc').value=cfg.folSrc;on('folSrc','change',e=>{if(kiFol.on)kiFollowToggle();cfg.folSrc=e.target.value==='mic'?'mic':'tap';save();folPaint();});
  on('folBtn','click',kiFollowToggle);on('folPad','pointerdown',e=>{e.preventDefault();kiOnset(e.timeStamp);});
  on('folKeep','click',()=>{const g=kiFol.g;if(!g){folMsg('Gerade läuft kein mitgespielter Groove.','bad');return;}if(!g.tmp){folMsg('Ist schon abgelegt.');return;}g.bpm=cfg.bpm;kiKeep(g);folMsg('„'+g.name+'" abgelegt.','ok');});
  $('micThr').value=cfg.micThr;on('micThr','input',e=>{cfg.micThr=+e.target.value;save();folPaint();if(kiFol.mic)kiFol.mic.node.port.postMessage({thr:Math.pow(10,micDb()/20)});});
  on('micTap','click',kiTapStart);$('micLag').value=cfg.micLag;on('micLag','input',e=>{cfg.micLag=+e.target.value;save();folPaint();});
  on('micSel','change',()=>{if(kiFol.on&&cfg.folSrc==='mic'){kiMicStop();kiMicStart();}});
  const pad=$('mixPad');let drag=false;
  const at=e=>{const r=pad.getBoundingClientRect();MIX.x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));MIX.y=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));const d=pad.firstElementChild.style;d.left=MIX.x*100+'%';d.top=(1-MIX.y)*100+'%';if(MIX.live)mixGo();};
  on('mixPad','pointerdown',e=>{e.preventDefault();drag=true;try{pad.setPointerCapture(e.pointerId);}catch(x){}at(e);});on('mixPad','pointermove',e=>{if(drag)at(e);});['pointerup','pointercancel'].forEach(n=>on('mixPad',n,()=>{drag=false;}));
  on('mixD','input',e=>{$('mixDL').textContent=+e.target.value?(+e.target.value>0?'+':'')+String(e.target.value).replace('.',','):'';});on('mixD','change',()=>{if(MIX.live)mixGo();});
  on('mixGo','click',mixGo);on('mixKeep','click',()=>{const g=S.real&&gmd.A;if(!g||!g.mix){mixMsg('Gerade läuft keine Mischung.','bad');return;}if(!g.tmp){mixMsg('Ist schon abgelegt.');return;}kiKeep(g);mixMsg('„'+g.name+'" abgelegt.','ok');});
  on('modAll','click',modAll);on('modWipe','click',async()=>{try{await kiCall('wipe');}catch(e){}kiHum.clear();kiMor={key:''};kiFil={key:'',pool:[]};modMsg('Modelle gelöscht.');modPaint();});
}
