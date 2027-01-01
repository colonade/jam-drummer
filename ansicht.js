// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Sammlung („Grooves"), Schnellwahl auf der Bühne und Einstellungen. Wird vor dem Hauptteil in index.html geladen und enthält nur
   Vereinbarungen; aInit() läuft am Ende des Hauptteils. */
'use strict';
let setCat='gefuehl',recGrp='rock',libMax=60,libSeq=0;const libF={t:-1,g:-1};              // Filter: Tempo-Bereich, gerade oder Shuffle; -1 = alle
const shortName=e=>e[1]==='ki'?e[2]:e[2].charAt(0).toUpperCase()+e[2].slice(1);

/* ---------- Was ist gerade ausgewählt? ---------- */
const isSty=k=>pendingStyle?pendingStyle===k:!S.real&&cfg.style===k;
const isGro=id=>!!S.real&&!!gmd.A&&gmd.A.id===id;

/* Aufnahmen und Geklopftes, die zur gewählten Gruppe und den Filtern passen; danach blättern auch die Pfeile auf der Bühne */
function gList(){
  return(gIndex||[]).filter(e=>gFilter==='fav'?cfg.gmdFav.includes(e[0]):gFilter==='alle'?e[1]!=='ki':e[1]===gFilter)
    .filter(e=>gFilter==='fav'||gFilter==='ki'||(libF.t<0||(e[3]<90?0:e[3]<=120?1:2)===libF.t)&&(libF.g<0||e[6]===libF.g));
}

/* ---------- Vorschau: ein Takt als Streifen ---------- */
const stripCache=new Map();
function stripOf(key,f){
  if(!stripCache.has(key)){let t='';try{t=f();}catch(e){}stripCache.set(key,t);}
  const s=document.createElement('div');s.className='strip';s.setAttribute('aria-hidden','true');
  for(const c of stripCache.get(key)){const i=document.createElement('i');if(c!=='.')i.className=c;s.appendChild(i);}return s;
}
const cellOf=names=>names.some(n=>n==='snare'||n==='rim'||n==='stick')?'s':names.includes('kick')?'k':names.length?'h':'.';
function styStrip(k){
  const e=JDEngine.create(1),x={...ectx(),S:STYLES[k],styleB:null,part:'A',barNo:0,mode:'play',feel:'normal',E:2,C:3,vs:1,crash:false,mute:[],groove:null};e.newCore(x);
  return e.makeBar(x).bar.map(h=>cellOf(h.filter(y=>y[1]>=50).map(y=>y[0]))).join('');
}
const kiStrip=id=>{const k=cfg.ki.find(x=>x.id===id),c=new Array(16).fill('.');if(k)JDKi.fromBars([k.bars[Math.min(1,k.bars.length-1)]],1).forEach(([s,d,v])=>{const z=d===0?'k':d===1?(v>=50?'s':''):'h';if(z&&'.hks'.indexOf(z)>'.hks'.indexOf(c[s]))c[s]=z;});return c.join('');};

/* ---------- Sammlung ---------- */
function libRow(o){
  const r=document.createElement('div'),p=document.createElement('button'),n=document.createElement('button'),b=document.createElement('button'),s=document.createElement('button');
  r.className='lrow'+(o.on?' on':'');p.className='lp';p.textContent=o.on&&run?'■':'▶';p.setAttribute('aria-label',(o.on&&run?'Stoppen: ':'Hier anspielen: ')+o.name);p.addEventListener('click',()=>{if(o.on&&run){stopRun();paintLib();}else o.play();});
  n.className='ln';n.innerHTML='<b></b><small></small>';n.firstChild.textContent=o.name;n.lastChild.textContent=o.meta;n.setAttribute('aria-label',o.name+' auf die Bühne');n.addEventListener('click',o.stage);
  b.className='lb'+(o.isB?' sel':'');b.textContent='als Teil B';if(o.asB){b.disabled=!(S.real&&gmd.A);b.addEventListener('click',o.asB);}else b.style.visibility='hidden';
  s.className='ls'+(o.fav?' favOn':'');s.textContent=o.fav?'★':'☆';s.setAttribute('aria-label',o.fav?'Nicht mehr merken':'Merken');s.addEventListener('click',()=>{o.star();save();paintLib();paintQuick();paint();});
  r.append(p,n,o.strip,b,s);return r;
}
function rowSty(k){const z=STYLES[k],fav=cfg.styFav.includes(k);
  return libRow({name:z.name,meta:'Stil · Tempo '+z.bpm+' · '+(z.steps===16?'4/4':z.steps===24?'4/4 triolisch':z.spb===3?'triolisch':z.spb===6?'6/8':'3/4'),on:isSty(k),fav,strip:stripOf('s'+k,()=>styStrip(k)),
    play(){setStyle(k);if(!run)startRun();paintLib();},stage(){setStyle(k);show('play');flash(z.name);},star(){cfg.styFav=fav?cfg.styFav.filter(x=>x!==k):[...cfg.styFav,k];}});}
function rowGro(e){const fav=cfg.gmdFav.includes(e[0]);
  const r=libRow({name:shortName(e),meta:'Tempo '+e[3]+' · '+e[4]+' Takte · '+(e[1]==='ki'?(e[5]==='Stem'?'aus Drum-Stem':'vom Modell'):'Drummer '+e[5]+(e[6]?' · Shuffle':''))+(e[0]===cfg.gmdLast?' · zuletzt gespielt':''),on:isGro(e[0]),fav,isB:S.real&&cfg.gmdB===e[0],
    strip:stripOf(e[0],()=>e[1]==='ki'?kiStrip(e[0]):e[7]||''),
    async play(){if(!await gPick(e[0],false,true))return;if(!run)startRun();else if(pendingStyle==='gmd'){step=0;nextT=performance.now()+70;pend=null;fill=null;modeNext=null;}setTimeout(()=>{if(view==='lib')paintLib();},160);},
    stage(){if(isGro(e[0]))show('play');else gPick(e[0],false);},async asB(){await gPick(e[0],true,true);setTimeout(()=>{if(view==='lib')paintLib();},60);},star(){cfg.gmdFav=fav?cfg.gmdFav.filter(x=>x!==e[0]):[...cfg.gmdFav,e[0]];}});
  if(e[0]===cfg.gmdLast)r.id='gLastRow';return r;}
async function paintLib(jump){
  const L=cfg.lib,me=++libSeq,box=$('realList'),m=$('realMsg');
  gFilter=L==='rec'?recGrp:L==='sty'?gFilter:L;if(L!=='sty'&&cfg.gmdGrp!==gFilter){cfg.gmdGrp=gFilter;save();}
  [...$('libNav').querySelectorAll('button')].forEach(b=>b.classList.toggle('sel',b.dataset.l===L));
  $('libFilt').hidden=L!=='rec';$('songBox').hidden=L!=='sty';$('libSrc').hidden=L!=='rec';
  m.textContent='';m.className='msg';
  try{await gLoadIndex();}catch(e){if(me===libSeq&&L!=='sty'){m.textContent='Die Sammlung der Aufnahmen ließ sich nicht laden. Sie braucht beim ersten Mal eine Netzverbindung.';m.className='msg bad';}}
  if(me!==libSeq)return;                                                       // inzwischen wurde neu gezeichnet
  const ix=gIndex||[],cnt={fav:cfg.gmdFav.filter(x=>ix.some(e=>e[0]===x)).length+cfg.styFav.length,sty:STYLE_KEYS.length,rec:ix.filter(e=>e[1]!=='ki').length,ki:cfg.ki.length};
  [...$('libNav').querySelectorAll('button')].forEach(b=>{b.lastChild.textContent=cnt[b.dataset.l];});
  if(L==='rec'){
    const chips=$('realChips'),gr=[...new Set(ix.map(e=>e[1]))].filter(g=>g!=='ki').sort((a,b)=>GNAME[a].localeCompare(GNAME[b]));chips.textContent='';
    ['alle',...gr].forEach(g=>{const c=document.createElement('button');c.textContent=GNAME[g]+' '+ix.filter(e=>g==='alle'?e[1]!=='ki':e[1]===g).length;if(g===recGrp)c.className='sel';c.addEventListener('click',()=>{recGrp=g;libMax=60;paintLib();$('libBody').scrollTop=0;});chips.appendChild(c);});
    [...$('libTempo').querySelectorAll('button')].forEach(b=>b.classList.toggle('sel',b.dataset.t!==undefined?+b.dataset.t===libF.t:+b.dataset.g===libF.g));
  }
  const list=L==='sty'?[]:gList(),keep=$('libBody').scrollTop;box.textContent='';
  if(L==='sty')STYLE_KEYS.forEach(k=>box.appendChild(rowSty(k)));
  if(L==='fav')cfg.styFav.forEach(k=>box.appendChild(rowSty(k)));
  const last=list.findIndex(e=>e[0]===cfg.gmdLast);if(jump&&last>=libMax)libMax=last+10;
  list.slice(0,libMax).forEach(e=>box.appendChild(rowGro(e)));
  $('libCount').textContent=list.length+(list.length===1?' Treffer':' Treffer');$('libMore').hidden=list.length<=libMax;
  if(!box.children.length){const p=document.createElement('p');p.textContent=L==='fav'?'Noch nichts gemerkt. Tippe bei einem Groove auf den Stern, dann steht er auch in der Schnellwahl auf der Bühne.':L==='ki'?'Noch nichts abgelegt. Unter „Klopfen" macht das Modell aus deinem Rhythmus einen Groove.':'Kein Groove passt zu diesen Filtern.';box.appendChild(p);}
  const el=$('gLastRow');if(jump&&el)el.scrollIntoView({block:'center'});else if(!jump)$('libBody').scrollTop=keep;
}

/* ---------- Schnellwahl: Gemerktes, der letzte Groove, dann die übrigen Stile ---------- */
let quickSig='';
function paintQuick(){
  const box=$('styles'),ix=gIndex||[],items=[];
  const gro=id=>{const e=ix.find(x=>x[0]===id);if(e)items.push({id,t:shortName(e),s:(e[1]==='ki'?(e[5]==='Stem'?'aus Drum-Stem':'vom Modell'):'Aufnahme')+' · '+e[3]});},sty=k=>items.push({k,t:STYLES[k].name,s:'Stil'+(cfg.styFav.includes(k)?' ★':'')});
  if(!gIndex&&(cfg.gmdFav.length||cfg.gmdLast)&&!paintQuick.load){paintQuick.load=true;gLoadIndex().then(()=>{paintQuick();}).catch(()=>{});}
  if(cfg.gmdLast&&!cfg.gmdFav.includes(cfg.gmdLast))gro(cfg.gmdLast);
  cfg.styFav.forEach(sty);cfg.gmdFav.slice(0,24).forEach(gro);STYLE_KEYS.filter(k=>!cfg.styFav.includes(k)).forEach(sty);
  const sig=JSON.stringify(items);
  if(sig!==quickSig){quickSig=sig;box.textContent='';items.forEach(o=>{const b=document.createElement('button');b.innerHTML='<b></b><small></small>';b.firstChild.textContent=o.t;b.lastChild.textContent=o.s;if(o.k)b.dataset.k=o.k;else b.dataset.g=o.id;
    b.addEventListener('click',()=>{if(o.k)setStyle(o.k);else if(!isGro(o.id))gPick(o.id,false,true).then(ok=>{if(!ok)flash('Nicht ladbar');});});box.appendChild(b);});}
  [...box.children].forEach(b=>{const on=b.dataset.k?!S.real&&b.dataset.k===cfg.style:isGro(b.dataset.g),nx=!!pendingStyle&&(b.dataset.k?b.dataset.k===pendingStyle:pendingStyle==='gmd'&&b.dataset.g===gNextId);b.classList.toggle('sel',on);b.classList.toggle('next',nx&&!on);});
}

/* ---------- Einstellungen ---------- */
/* Auswahllisten mit wenigen Möglichkeiten als Tastenreihe zeigen; die Liste bleibt im Hintergrund die Quelle */
const SEGS=['human','cymSel','energy','wander','morph','start','countSnd','endType','gmdKick','gmdQ','gfill','gmdMin','soundSel','curveSel'];
function segMake(id){
  const s=$(id),d=document.createElement('div');d.className='optseg';d.setAttribute('role','group');
  [...s.options].forEach(o=>{const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.dataset.o=o.value;b.addEventListener('click',e=>{e.preventDefault();if(s.value===o.value)return;s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));segSync();});d.appendChild(b);});
  const l=s.closest('label');if(l){const w=document.createElement('div');w.className=l.className;w.style.cssText=l.style.cssText;w.style.maxWidth='none';while(l.firstChild)w.appendChild(l.firstChild);l.replaceWith(w);}
  s.hidden=true;s.after(d);
}
function segSync(){SEGS.forEach(id=>{const s=$(id);[...s.nextElementSibling.children].forEach(b=>{const on=b.dataset.o===s.value;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on);});});}
function paintSet(){
  [...$('setNav').children].forEach(b=>b.classList.toggle('sel',b.dataset.c===setCat));
  [...$('setBody').children].forEach(x=>{x.hidden=x.dataset.c!==setCat;});
  const n=cfg.pedal.slots.filter(l=>l.length).length,sub={gefuehl:'Swing, Fills, Anfang und Schluss',klang:cfg.audio?'im Gerät: '+$('soundSel').selectedOptions[0].textContent.split(':')[0]:'Schlagzeug im Gerät: aus',
    drum:out?'verbunden · Kanal '+cfg.ch:'nicht verbunden',pedal:n?n+(n===1?' Taste belegt':' Tasten belegt'):'noch nicht belegt',real:'Bassdrum, Timing, Schleife',modelle:'Google Magenta, offline',sichern:'Voreinstellungen, '+VERSION.split(', ')[1]};
  [...$('setNav').children].forEach(b=>{b.lastChild.textContent=sub[b.dataset.c];});
  segSync();kiPaintState();
}
function aInit(){
  [...$('libNav').querySelectorAll('button')].forEach(b=>b.addEventListener('click',()=>{cfg.lib=b.dataset.l;libMax=60;save();paintLib();$('libBody').scrollTop=0;}));
  [...$('libTempo').querySelectorAll('button')].forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.t!==undefined?'t':'g',v=+b.dataset[k];libF[k]=libF[k]===v?-1:v;libMax=60;paintLib();}));
  $('libMore').addEventListener('click',()=>{libMax+=100;paintLib();});
  $('quickAll').addEventListener('click',()=>show('lib'));
  SEGS.forEach(segMake);
  [...$('setNav').children].forEach(b=>b.addEventListener('click',()=>{if(learn!==null){learn=null;paintSlots();}setCat=b.dataset.c;paintSet();$('setBody').scrollTop=0;}));
}
