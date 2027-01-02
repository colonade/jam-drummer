// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Prüft ki-logik.js ohne Modell: Umrechnung, Mischen, Gerüst, Mitspielen und die Anschlag-Erkennung an künstlichen Basstönen. Aufruf: node tools/pruefe-ki.js */
'use strict';
const K=require('../ki-logik.js'),E=require('../engine.js'),fs=require('fs'),path=require('path'),dir=path.join(__dirname,'..','gmd');
let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FEHLER: '+t);}};
const rnd=E.rng(7),near=(a,b,e)=>Math.abs(a-b)<=e;
/* Hin- und Rückweg über alle Aufnahmen: Jeder Schlag landet höchstens 1/8 Schritt daneben (Rundung auf 1/4 von 1/384), nur doppelte entfallen */
const idx=JSON.parse(fs.readFileSync(path.join(dir,'index.json'))),files={};
for(const e of idx.grooves){const f=files[e[1]]=files[e[1]]||JSON.parse(fs.readFileSync(path.join(dir,e[1]+'.json'))),bars=f[e[0]].slice(0,4).map(b=>b.map((x,i)=>i%3?x:x/idx.res));
  const h=K.fromBars(bars,1),h2=K.fromBars(K.toBars(h,bars.length,null,true),1);ok(h.every(x=>x[3]>=-.5&&x[3]<=.5&&x[0]>=0&&x[0]<bars.length*16),'Wertebereich '+e[0]);
  ok(Math.abs(h.length-h2.length)<=3&&K.dist(h,h2)<.12,'Hin- und Rückweg '+e[0]+' '+h.length+'/'+h2.length);}
/* Instrumentierung: Seltenes wird hörbar, jede Fassung bringt ihr Instrument, Bassdrum und Raster bleiben */
{const base=n=>Array.from({length:n*8},(_,i)=>[i*2,2,70,0]).concat(...Array.from({length:n*2},(_,i)=>[[i*8,0,100,0],[i*8+4,1,100,0]]));
 for(const n of[2,4])for(let k=0;k<50;k++){const b=base(n),taps=b.filter(()=>rnd()<.3).map(x=>x[0]);
  for(const [kind,c] of[['offen',[3]],['ride',[8]],['toms',[4,5,6]]]){const h=K.colour(b,n,kind,taps,rnd),t=kind+' '+n;
   ok(h.some(x=>c.includes(x[1])),'Instrument fehlt: '+t);ok(h.every(x=>x[0]>=0&&x[0]<n*16&&x[2]>=1&&x[2]<=127),'Raster '+t);
   ok(b.filter(x=>x[1]===0).every(x=>h.some(y=>y[0]===x[0]&&y[1]===0)),'Bassdrum bleibt '+t);ok(new Set(h.map(x=>x[0]*9+x[1])).size===h.length,'doppelt '+t);}}
 const q=K.tidy([[0,0,90,0],[4,5,5,0],[8,7,4,0],[3,7,4,0],[6,2,5,0]],2,{});ok(q.some(x=>x[1]===5&&x[2]===80)&&q.some(x=>x[1]===7&&x[0]===8)&&!q.some(x=>x[0]===3||x[1]===2),'leise Toms und Crash an der richtigen Stelle werden hörbar');}
/* Mitspielen: Der Groove bleibt voll und laut, die Bassdrum folgt */
{const b=[];for(let s=0;s<32;s++){if(s%2===0)b.push([s,2,70,0]);if(s%4===0)b.push([s,0,100,0]);if(s%8===4)b.push([s,1,104,0]);}
 for(let k=0;k<100;k++){const taps=Array.from({length:32},(_,s)=>s).filter(()=>rnd()<rnd()),m=k%2?[]:taps.map(s=>[s,rnd()<.5?0:1,40,0]),h=K.follow(b,m,taps,2);
  ok(b.every(x=>h.some(y=>y[0]===x[0]&&y[1]===x[1]&&y[2]>=x[2])),'Grundgroove bleibt');ok([0,1].every(t=>h.filter(x=>x[1]===0&&x[0]>>4===t&&x[0]%4).length<=3),'höchstens drei Bassdrums dazwischen');
  ok(h.filter(x=>x[1]===0&&x[0]%4).every(x=>taps.includes(x[0])&&x[2]>=75),'Bassdrum nur auf Gehörtem und hörbar');}
 ok(K.follow(b,[],[6,22],2).filter(x=>x[1]===0&&x[0]%4).length===2,'folgt ohne Modell');
 ok(K.ownEcho(b,[0,4,8,12,16,20,24,28])&&!K.ownEcho(b,[0,6,8,14,16,22])&&!K.ownEcho(b,[0]),'eigenes Schlagzeug erkannt');}
/* Mischen und Überblenden */
const v=()=>Array.from({length:256},()=>rnd()*2-1),a=v(),b=v();
ok(K.slerp(a,b,0).every((x,i)=>near(x,a[i],1e-9))&&K.slerp(a,b,1).every((x,i)=>near(x,b[i],1e-9)),'Überblenden trifft beide Enden');
{const m=K.mix([a,b],[.5,.5]);ok(near(K.norm(m),(K.norm(a)+K.norm(b))/2,1e-6),'Mischung behält die Länge');}
ok(near(K.corners(.3,.7,[1,1,1,1]).reduce((x,y)=>x+y,0),1,1e-9)&&K.corners(0,1,[1,1,1,1])[0]>.99&&K.corners(.5,.5,[1,0,0,1])[1]===0,'Gewichte der Ecken');
{const d=Array.from({length:256},(_,i)=>i===5?1:0),zs=[],val=[];for(let i=0;i<80;i++){const x=rnd()*4-2;zs.push(v().map((y,k)=>y*.3+d[k]*x));val.push(20+5*x);}const q=K.direction(zs,val);ok(q[5]>.9&&q.every((x,i)=>i===5||Math.abs(x)<.15),'Richtung „dichter" gefunden');}
/* Aufräumen, Gerüst, Gefühl */
{const h=K.tidy([[4,1,100,0],[14,1,80,0],[31,1,80,0],[30,1,80,0],[8,0,90,0],[3,2,4,0]],2,{keep:[30],kick1:true});ok(h.some(x=>x[0]===0&&x[1]===0)&&!h.some(x=>x[0]===31)&&h.some(x=>x[0]===30)&&h.some(x=>x[0]===14)&&!h.some(x=>x[0]===3),'Aufräumen');}
{const s=[[0,0,110,0],[4,1,110,0],[6,1,30,0],[12,1,112,0]],h=K.backbone(s,[[0,2,80,0]]);ok(h.length===4&&!h.some(x=>x[0]===6),'Gerüst bleibt, Ghost Notes nicht erzwungen');}
{const eng=E.create(3),x={S:E.STYLES.rock,styleB:null,part:'A',barNo:0,mode:'play',feel:'normal',E:2,C:4,vs:1,bpm:100,cym:'mid',start:'now',countSnd:'hat',mute:[]};eng.newCore(x);
  const bars=[0,1].map(i=>eng.makeBar({...x,barNo:i}).bar),h=K.fromSteps(bars),raw={h:new Array(288).fill(1),v:Array.from({length:288},()=>.3+.6*rnd()),o:Array.from({length:288},()=>rnd()-.5)},t=K.feelTable(h,raw);
  bars.forEach((b,i)=>{const c=K.applyFeel(b,t,i);ok(c.every((s,k)=>s.length===b[k].length&&s.every((y,m)=>y[0]===b[k][m][0]&&y.length===3&&y[1]>=1&&y[1]<=127)),'Gefühl ändert keine Schläge');});
  const mean=a=>a.reduce((p,q)=>p+q,0)/a.length,f=c=>h.filter(y=>y[1]===c),r=mean(f(2).map(y=>y[2]*t.f[y[0]*9+2]))/mean(f(2).map(y=>y[2]));ok(r>.85&&r<1.15,'Gesamtlautstärke der Hi-Hat bleibt ('+r.toFixed(2)+')');}
/* Mitspielen: einheitliche Verzögerung wird erkannt */
{const t=[0,3,6,10,16,19,22,26].map(s=>s+.3+(rnd()-.5)*.1),q=K.tapsFrom(t,32);ok(q.map(x=>x[0]).join()==='0,3,6,10,16,19,22,26'&&q.every(x=>Math.abs(x[3])<.1),'Verzögerung von 0,3 Schritten ausgeglichen');}
/* Anschläge: Basstöne (Grundton und Obertöne, langsam ausklingend, ineinander übergehend), leises Rauschen */
{const sr=48000,bpm=110,st=60/bpm/4;let soll=0,hit=0,extra=0,worst=0,sum=0;
  for(const [pat,fr] of[[[0,4,8,12],55],[[0,3,6,10,12,14],41.2],[[0,2,4,6,8,10,12,14],82.4],[[0,2,3,6,8,10,11,14],65.4]]){
    const L=Math.round(sr*st*33),x=new Float32Array(L);for(let i=0;i<L;i++)x[i]=(rnd()-.5)*.002;
    const on=[];for(let b=0;b<2;b++)pat.forEach(s=>on.push((b*16+s)*st+.1));
    on.forEach((t,k)=>{const end=k+1<on.length?on[k+1]:t+.6;for(let i=Math.round(t*sr);i<Math.min(L,Math.round((end+.01)*sr));i++){const u=i/sr-t,env=Math.min(1,u/.004)*Math.exp(-u*2.2)*(i/sr>end?Math.max(0,1-(i/sr-end)/.01):1);
      x[i]+=.25*env*(Math.sin(2*Math.PI*fr*u)+.5*Math.sin(4*Math.PI*fr*u)+.3*Math.sin(6*Math.PI*fr*u))+.18*Math.exp(-u*90)*(rnd()-.5);}});
    const d=K.makeOnset(sr,{low:1200,thr:.01}),got=[];for(let i=0;i<L;i+=128)d.push(x.subarray(i,i+128),p=>got.push(p/sr));
    soll+=on.length;const used=new Set();on.forEach(t=>{let b=-1;got.forEach((g,i)=>{if(!used.has(i)&&Math.abs(g-t)<.035&&(b<0||Math.abs(g-t)<Math.abs(got[b]-t)))b=i;});if(b>=0){used.add(b);hit++;const e=(got[b]-t)*1000;sum+=e;worst=Math.max(worst,Math.abs(e));}});extra+=got.length-used.size;}
  console.log('Anschlag-Erkennung an künstlichen Basstönen: '+hit+' von '+soll+' erkannt, '+extra+' falsche, im Mittel '+(sum/hit).toFixed(1)+' ms spät, höchstens '+worst.toFixed(1)+' ms');
  ok(hit>=.9*soll&&extra<=.1*soll,'Anschlag-Erkennung');}
/* Eigenes Schlagzeug im Mikrofon: Verzögerung finden, eigene Schläge aussortieren, Bass behalten */
{let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,LV={kick:.3,snare:.4,hat:.02,ohat:.04},G={rock:[[0,'kick'],[8,'kick'],[10,'kick'],[4,'snare'],[12,'snare']],disco:[[0,'kick'],[4,'kick'],[8,'kick'],[12,'kick'],[4,'snare'],[12,'snare'],[2,'ohat'],[10,'ohat']]};
  let worst=0,echo=0,kept=0,want=0;
  for(const g in G)for(const bpm of[80,104,140])for(const lag of[15,60,130,220,300]){const st=15000/bpm,own=[],hear=(t,own)=>{const o=[];for(const[x,d,v]of own)if(x>=t[0]&&x<t[1]&&!(own.some(y=>y!==own&&y[0]===x&&LV[y[1]]>LV[d])))if(d!=='hat'||R()<.5)o.push([x+lag+R()*16-8,LV[d]*Math.pow(v/100,1.5)*(.85+R()*.3)]);return o;};
    for(let b=0;b<6;b++){for(const[s,d]of G[g])own.push([(b*16+s)*st,d,95+R()*20]);for(let s=0;s<16;s+=2)own.push([(b*16+s)*st,'hat',60+R()*30]);}
    const two=32*st,f=K.echoFit(hear([0,two],own),own.filter(x=>x[0]<two),60000/bpm);ok(f,'Einmessen '+g+' '+bpm+' '+lag);if(!f)continue;
    worst=Math.max(worst,Math.abs(f.lag-lag));ok(Math.abs(f.lag-lag)<=14,'Verzögerung '+g+' '+bpm+' '+lag+' statt '+f.lag);
    const e=hear([two,6*16*st],own);echo+=e.filter(x=>!K.isEcho(x[0],x[1],own,f)).length;
    for(let b=2;b<6;b++)for(const s of[3,7,9,15]){want++;if(!K.isEcho((b*16+s)*st+lag,.2,own,f))kept++;}
    ok(!K.isEcho(two+lag,1.2,own,f),'lauter Bass auf der Bassdrum bleibt');}
  ok(echo===0,'eigene Schläge übrig: '+echo);ok(kept===want,'Bass neben den Schlägen behalten: '+kept+' von '+want);
  ok(K.echoFit([],[[0,'kick',100]],600)===null,'ohne Schlagzeug im Mikrofon kein Einmessen');
  ok(K.echoFit(Array.from({length:14},(_,i)=>[i*271+R()*90,.3]),Array.from({length:8},(_,i)=>[i*577,i%2?'snare':'kick',100]),577)===null,'fremde Anschläge werden nicht als Schlagzeug eingemessen');
  console.log('Eigenes Schlagzeug im Mikrofon: Verzögerung auf '+worst.toFixed(0)+' ms genau, '+echo+' eigene Schläge übrig, '+kept+' von '+want+' Basstönen behalten');}
/* Verzögerung aus mitgespielten Vierteln, auch mit einzelnen falschen Tönen */
{let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;let worst=0;
  for(const bpm of[70,104,140])for(const lag of[0,20,80,150,250,350]){const d=15000/bpm,bars=[0,1,2,3,4].map(b=>({t:1000+b*16*d,d})),on=[];if(lag>4*d-70)continue;
    for(let q=0;q<16;q++)if(q%7!==3)on.push(1000+q*4*d+lag+R()*30-15);on.push(1000+9.5*d,1000+22.3*d);on.sort((a,b)=>a-b);
    const f=K.beatFit(on,bars);ok(f&&Math.abs(f.lag-lag)<=12,'Viertel '+bpm+' '+lag+' statt '+(f&&f.lag));if(f)worst=Math.max(worst,Math.abs(f.lag-lag));}
  const d=144,bars=[0,1,2,3].map(b=>({t:b*16*d,d}));ok(K.beatFit([0,577,1154],bars)===null,'zu wenige Viertel');
  ok(K.beatFit(Array.from({length:16},(_,i)=>i*577+(i*211)%577),bars)===null,'ungleichmäßige Töne');
  console.log('Verzögerung aus Vierteln: auf '+worst+' ms genau');}
/* Jede Programmdatei trägt die Nummer der Fassung, sonst mischen sich nach einem Update alte und neue Dateien */
{const h=require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8'),v=h.match(/VERSION='[^']*Stand (\d+)'/)[1],l=[...h.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  l.forEach(u=>ok(u.endsWith('?v='+v),'Nummer der Fassung fehlt: '+u+' (Stand '+v+')'));}
console.log(bad?bad+' Fehler bei '+n+' Prüfungen':'In Ordnung: '+n+' Prüfungen');process.exit(bad?1:0);
