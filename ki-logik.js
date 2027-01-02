// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Rechnen rund um die Magenta-Modelle, ohne Bildschirm, Uhr und Netz. Läuft im Browser (window.JDKi) und in Node (tools/pruefe-ki.js).
   Ein Groove ist hier eine Liste von Schlägen [Schritt, Klasse, Anschlag, Versatz]: Schritt in Sechzehnteln ab Anfang, Klasse 0 bis 8
   wie in den Modellen, Anschlag 1 bis 127, Versatz in Schritten (-0,5 bis 0,5; negativ = früher). */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.JDKi=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
/* Klassen der Modelle: Bassdrum, Snare, Hi-Hat zu, Hi-Hat offen, Standtom, Tom mittel, Tom hoch, Crash, Ride */
const PITCH=[36,38,42,46,45,48,50,49,51];
const VOICES=['kick','snare','hat','ohat','tom3','tom2','tom1','crash','ride'];
const CLS={kick:0,snare:1,stick:1,rim:1,hat:2,hatE:2,phat:2,ohat:3,hhat:3,ohatE:3,tom3:4,tom3r:4,tom2:5,tom2r:5,tom1:6,tom1r:6,crash:7,crashE:7,crash2:7,crash2E:7,ride:8,bell:8,rideE:8};
const GV=['kick','snare','stick','hat','ohat','ride','crash','tom1','tom2','tom3','rim','hatE','phat','hhat','ohatE','bell','rideE','crashE','crash2','crash2E','tom1r','tom2r','tom3r'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Je Schritt und Klasse nur der lauteste Schlag: mehr kennt das Modell nicht */
function dedupe(hits){const m=new Map();for(const h of hits){const k=h[0]*9+h[1],o=m.get(k);if(!o||h[2]>o[2])m.set(k,h);}return[...m.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);}
/* Takte im Format der Sammlung [Lage in 1/384 Takt, Spielweise, Anschlag, ...] → Schläge */
function fromBars(bars,gain){
  const n=bars.length*16,out=[];
  bars.forEach((a,b)=>{for(let i=0;i+2<a.length;i+=3){const c=CLS[GV[a[i+1]]];if(c===undefined)continue;
    const p=b*16+a[i]/24;let s=Math.round(p),o=p-s;if(s>=n){s=n-1;o=.5;}
    out.push([s,c,clamp(Math.round(a[i+2]*(gain||1)),1,127),o]);}});
  return dedupe(out);
}
/* Takte der Engine (je Schritt eine Liste [Instrument, Anschlag, Versatz?]) → Schläge */
function fromSteps(bars){
  const out=[],n=bars.length*16;
  bars.forEach((b,k)=>b.forEach((h,s)=>h.forEach(x=>{const c=CLS[x[0]];if(c===undefined)return;
    const p=k*16+s+(x[2]||0);let q=Math.round(p),o=p-q;if(q>=n){q=n-1;o=.5;}
    out.push([q,c,clamp(Math.round(x[1]),1,127),o]);})));
  return dedupe(out);
}
/* Häufigste Spielweise je Klasse, damit ein Groove mit Sidestick oder Ride-Glocke nach dem Modell nicht plötzlich anders klingt */
function voiceMap(names){const n={};names.forEach(v=>{const c=CLS[v];if(c!==undefined){n[c]=n[c]||{};n[c][v]=(n[c][v]||0)+1;}});
  return VOICES.map((d,c)=>n[c]?Object.keys(n[c]).reduce((a,v)=>n[c][v]>n[c][a]?v:a):d);}
const namesOfBars=bars=>bars.flatMap(a=>a.filter((x,i)=>i%3===1).map(d=>GV[d]));
const namesOfSteps=bars=>bars.flatMap(b=>b.flatMap(h=>h.map(x=>x[0])));
/* Schläge → Takte der Sammlung. loop: Ein Schlag knapp vor der Eins gehört ans Ende der Schleife; sonst bleibt er auf der Eins */
function toBars(hits,n,map,loop){
  const bars=Array.from({length:n},()=>[]),L=n*384;
  hits.map(([s,c,v,o])=>{let p=(s+(o||0))*24;if(p<0)p=loop?p+L:0;if(p>=L)p=loop?p-L:L-1;return[Math.round(p*4)/4,GV.indexOf((map||VOICES)[c]),clamp(Math.round(v),1,127)];})
    .sort((a,b)=>a[0]-b[0]).forEach(([p,d,v])=>{const b=Math.min(n-1,Math.floor(p/384));bars[b].push(p-b*384,d,v);});
  return bars;
}
/* Seltene Instrumente (offene Hi-Hat, Toms, Crash) schlägt das Modell fast immer so leise vor, dass sie beim Aufräumen herausfielen.
   An einer Stelle, an die sie gehören, werden sie stattdessen hörbar gemacht. */
const FLOOR={3:72,4:80,5:80,6:80,7:92};
function rescue(x){const [s,c,v,o]=x;return v>=3&&v<FLOOR[c]&&(c===7?s%8===0:c===3?s%2===0:true)?[s,c,FLOOR[c],o]:x;}
/* Aufräumen nach dem Modell. o.keep = Schritte der Vorgabe: Schnelle Snare-Schläge in den letzten drei Sechzehnteln bleiben nur, wenn sie
   vorgegeben waren; o.kick1 = Bassdrum auf der ersten Eins sicherstellen; kaum hörbare Schläge fallen weg. */
function tidy(hits,n,o){
  o=o||{};const keep=new Set(o.keep||[]),end=n*16;
  let h=hits.map(rescue).filter(x=>x[2]>=(o.min===undefined?10:o.min)&&!(x[1]===1&&x[0]>=end-3&&!keep.has(x[0])));
  if(o.kick1&&!h.some(x=>x[1]===0&&x[0]===0)){const k=h.filter(x=>x[1]===0).map(x=>x[2]).sort((a,b)=>a-b);h=[[0,0,k.length?k[k.length>>1]:96,0],...h];}
  return h;
}
/* Instrumentierung: Das Modell bleibt meist bei Bassdrum, Snare und geschlossener Hi-Hat. Diese drei Fassungen behalten seinen Rhythmus und
   verteilen ihn anders: 'offen' öffnet die Hi-Hat einmal je Takt, 'ride' spielt das Becken auf dem Ride, 'toms' endet mit einem Lauf über die Toms.
   Was das Modell davon schon selbst spielt, bleibt, wie es ist. taps = vorgegebene Schritte */
function colour(hits,n,kind,taps,rnd){
  rnd=rnd||Math.random;const cnt=c=>hits.filter(x=>c.includes(x[1])).length,at=(s,c)=>hits.some(x=>x[0]===s&&x[1]===c);let h=hits;
  if(kind==='offen'&&cnt([3])<n){
    for(let b=0;b<n;b++){if(hits.some(x=>x[1]===3&&x[0]>>4===b))continue;
      const all=[14,6,10,2].map(s=>s+b*16),on=all.filter(s=>at(s,2)),s=(on.length?on:all)[rnd()<.6?0:Math.min(1,(on.length||4)-1)];
      h=h.filter(x=>!(x[0]===s&&(x[1]===2||x[1]===8))).concat([[s,3,84,0]]);}
  }else if(kind==='ride'&&cnt([8])<6*n){
    const loud=cnt([2])>=4*n?h:h.concat(Array.from({length:n*8},(_,i)=>[i*2,2,i%2?62:80,0]).filter(x=>!at(x[0],2)));    // zu dünn für ein Ride: Achtel ergänzen
    h=loud.filter(x=>x[1]!==3).flatMap(x=>x[1]!==2?[x]:x[0]%8===4?[[x[0],8,Math.max(x[2],70),x[3]],[x[0],2,55,x[3]]]:[[x[0],8,Math.max(x[2],58),x[3]]]);
  }else if(kind==='toms'&&cnt([4,5,6])<3){
    const run=(e,len)=>{const keep=new Set(taps||[]);let st=[];for(let s=e-len;s<e;s++)if(keep.has(s)||s%2===0||s===e-1)st.push(s);
      h=h.filter(x=>!(x[0]>=e-len&&x[0]<e&&(x[1]===2||x[1]===3||x[1]===8||x[1]===1)));
      st.forEach((s,i)=>h=h.concat([[s,6-Math.min(2,Math.floor(3*i/st.length)),Math.round(82+22*i/Math.max(1,st.length-1)),0]]));};
    run(n*16,6);if(n>2){run(n*8,2);if(!at(0,7))h=h.filter(x=>!(x[0]===0&&x[1]===2)).concat([[0,7,100,0]]);}
  }
  return dedupe(h);
}
/* Das Gerüst einer Vorlage (kräftige Bassdrum und Snare auf den Zählzeiten) bleibt in jeder Variante stehen */
function backbone(src,hits){
  const top=c=>Math.max(1,...src.filter(x=>x[1]===c).map(x=>x[2])),t=[top(0),top(1)],has=new Set(hits.map(x=>x[0]*9+x[1]));
  return hits.concat(src.filter(x=>x[1]<2&&x[0]%4===0&&x[2]>=.7*t[x[1]]&&!has.has(x[0]*9+x[1]))).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
/* Abstand zweier Grooves: Anteil der Schläge, die nur einer von beiden hat (0 = gleiche Schläge, 1 = nichts gemeinsam) */
function dist(a,b){const A=new Set(a.map(x=>x[0]*9+x[1])),B=new Set(b.map(x=>x[0]*9+x[1]));let g=0;A.forEach(k=>{if(B.has(k))g++;});const u=A.size+B.size-g;return u?1-g/u:0;}
/* Aus mehreren Vorschlägen den wählen, dessen Abstand dem gewünschten am nächsten kommt; völlig gleiche und zu dünne fallen weg */
function pickNear(src,cands,want){let best=null,bd=9;cands.forEach(c=>{const d=dist(src,c);if(d<.02||c.length<src.length*.45)return;if(Math.abs(d-want)<bd){bd=Math.abs(d-want);best=c;}});return best;}

/* ---------- Rechnen mit den Kurzbeschreibungen (z) ---------- */
const norm=z=>Math.sqrt(z.reduce((s,x)=>s+x*x,0));
function slerp(a,b,t){
  const na=norm(a)||1,nb=norm(b)||1,w=Math.acos(clamp(a.reduce((s,x,i)=>s+x*b[i],0)/na/nb,-1,1)),s=Math.sin(w);
  return s<1e-4?a.map((x,i)=>x+(b[i]-x)*t):a.map((x,i)=>Math.sin((1-t)*w)/s*x+Math.sin(t*w)/s*b[i]);
}
/* Gewichtete Mischung; die Länge wird auf den gemischten Wert gebracht, sonst rutscht die Mitte ins Beliebige */
function mix(zs,w){
  const W=w.reduce((a,b)=>a+b,0)||1,o=zs[0].map((_,i)=>zs.reduce((s,z,k)=>s+z[i]*w[k],0)/W),n=norm(o),want=zs.reduce((s,z,k)=>s+norm(z)*w[k],0)/W;
  return n>1e-6?o.map(x=>x*want/n):o;
}
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r());};
const near=(z,s,r)=>z.map(x=>x*s+gauss(r||Math.random)*(1-s));
/* Richtung „dichter": wie ändert sich z im Mittel, wenn die Zahl der Schläge um eine Standardabweichung steigt? */
function direction(zs,val){
  const n=zs.length,mv=val.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(val.reduce((s,v)=>s+(v-mv)**2,0)/n)||1,mz=zs[0].map((_,i)=>zs.reduce((s,z)=>s+z[i],0)/n);
  return mz.map((m,i)=>zs.reduce((s,z,k)=>s+(z[i]-m)*(val[k]-mv),0)/n/sd);
}
const add=(z,d,a)=>z.map((x,i)=>x+d[i]*a);
/* Gewichte der vier Ecken für einen Punkt im Feld (x nach rechts, y nach oben); leere Ecken zählen nicht */
const corners=(x,y,use)=>{const w=[(1-x)*y,x*y,(1-x)*(1-y),x*(1-y)].map((v,i)=>use[i]?v+1e-6:0);const s=w.reduce((a,b)=>a+b,0)||1;return w.map(v=>v/s);};

/* ---------- Gefühl vom humanize-Modell ----------
   raw = {h,v,o} mit 32×9 Werten (Wahrscheinlichkeit, Anschlag 0 bis 1, Versatz in Schritten). Die Schläge selbst bleiben die der Engine;
   übernommen werden Versatz und die Abstufung des Anschlags innerhalb eines Instruments, nicht die Lautstärke insgesamt. */
function feelTable(hits,raw){
  const mean=(c,f)=>{const a=hits.filter(x=>x[1]===c).map(f);return a.length?a.reduce((s,x)=>s+x,0)/a.length:1;};
  const on=x=>raw.h[x[0]*9+x[1]]>.15,mv={},me={},f=new Array(288).fill(1);
  for(let c=0;c<9;c++){const a=hits.filter(x=>x[1]===c&&on(x));mv[c]=a.length?a.reduce((s,x)=>s+raw.v[x[0]*9+c],0)/a.length:0;me[c]=mean(c,x=>x[2]);}
  hits.forEach(x=>{const i=x[0]*9+x[1],c=x[1];if(on(x)&&mv[c]>.02)f[i]=clamp(Math.sqrt((raw.v[i]/mv[c])/(x[2]/me[c])),.6,1.5);});
  return{f,o:raw.o.map(x=>clamp(x,-.5,.5))};
}
function applyFeel(bar,t,k){return bar.map((h,s)=>h.map(x=>{if(x.length>2)return x;const c=CLS[x[0]];if(c===undefined)return x;const i=((k%2)*16+s)*9+c;return[x[0],clamp(x[1]*t.f[i],1,127),t.o[i]];}));}

/* ---------- Fills aus dem Fortsetzungs-Modell ----------
   Brauchbar ist eine Fortsetzung, wenn ihre zweite Hälfte wie ein Fill aussieht: genug Snare und Toms, mehr als im Groove, kein Dauerfeuer */
function fillScore(fill,src){
  const n=(h,a)=>h.filter(x=>x[0]>=a&&x[1]!==0&&[1,4,5,6].includes(x[1])).length,f=n(fill,8),g=n(src,8),steps=new Set(fill.filter(x=>x[0]>=8).map(x=>x[0])).size;
  return f<3||f<=g||steps<3||fill.filter(x=>x[0]>=8).length>24?0:f+2*new Set(fill.filter(x=>x[0]>=8&&x[1]>=4&&x[1]<=6).map(x=>x[1])).size;
}

/* ---------- Mitspielen: gehörte Anschläge ----------
   Gemeinsamer Zeitversatz aller Anschläge gegen das Raster (Kreismittel): Verzögerung von Mikrofon oder Finger, sofern er einheitlich ist */
function commonShift(pos){
  if(pos.length<4)return 0;let c=0,s=0;pos.forEach(p=>{const a=2*Math.PI*p;c+=Math.cos(a);s+=Math.sin(a);});
  const R=Math.hypot(c,s)/pos.length;return R<.5?0:Math.atan2(s,c)/2/Math.PI;
}
/* Mitspielen: Der laufende Groove bleibt stehen (Becken, Snare, Bassdrum auf den Zählzeiten); dem Gehörten folgen die Bassdrum-Schläge
   dazwischen, höchstens drei je Takt. Zuerst zählt, wo auch das Modell eine Bassdrum setzt, dann Achtel vor Sechzehnteln. Vom Modell kommen
   außerdem leise Snare-Schläge. So wird der Drummer nie dünner oder leiser als vorher, auch wenn das Modell fehlt (model = []). */
function follow(base,model,taps,n){
  const top=c=>Math.max(0,...base.filter(x=>x[1]===c).map(x=>x[2])),k=top(0)||100,sn=top(1)||100,out=base.filter(x=>x[1]!==0||x[0]%4===0);
  const has=(l,s,c)=>l.some(x=>x[0]===s&&x[1]===c),big=(s)=>out.some(x=>x[0]===s&&x[1]===1&&x[2]>=.6*sn);
  for(let b=0;b<n;b++){
    taps.filter(s=>s>>4===b&&s%4!==0&&!big(s)).map(s=>[s,(has(model,s,0)?2:0)+(s%2===0?1:0)]).sort((a,c)=>c[1]-a[1]||a[0]-c[0]).slice(0,3).forEach(([s])=>out.push([s,0,Math.round(k*(s%2?.8:.9)),0]));
    model.filter(x=>x[1]===1&&x[0]>>4===b&&x[0]%4!==0&&!big(x[0])&&!has(out,x[0],0)).slice(0,2).forEach(x=>out.push([x[0],1,Math.round(sn*.38),0]));
    if(!out.some(x=>x[1]===0&&x[0]>>4===b))out.push([b*16,0,k,0]);
  }
  return dedupe(out);
}
/* Hört das Mikrofon nur das Schlagzeug selbst? Dann decken sich die Anschläge fast ganz mit dessen kräftigen Schlägen */
function ownEcho(base,taps){
  const top=c=>Math.max(1,...base.filter(x=>x[1]===c).map(x=>x[2])),own=new Set(base.filter(x=>x[1]<2&&x[2]>=.6*top(x[1])).map(x=>x[0])),T=new Set(taps),both=[...T].filter(s=>own.has(s)).length;
  return own.size>0&&both>=.85*T.size&&both>=.8*own.size;
}
/* Eigenes Schlagzeug im Mikrofon. on = gehörte Anschläge [Zeit ms, Pegel], own = gespielte Schläge [Zeit ms, Instrument, Anschlag].
   echoFit wertet ein Stück aus, in dem nur das Schlagzeug spielt: um wie viel später kommt es im Mikrofon an, und wie laut ist jedes
   Instrument dort (auf Anschlag 100 bezogen; nie gehört = der leiseste Anschlag)? null = das Schlagzeug ist im Mikrofon nicht zu erkennen. */
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0;},loudV=v=>Math.pow(v/100,1.5);
function echoFit(on,own,beat){
  const main=own.filter(x=>CLS[x[1]]<2&&x[2]>=60);if(on.length<4||main.length<4)return null;
  const ref=[...on].map(x=>x[1]).sort((a,b)=>a-b)[Math.floor(on.length*.75)]||1e-9;let best=0,lag=0;
  for(let L=-10;L<=Math.min(450,(beat||600)*.85);L+=4){let s=-L*.0004;for(const m of main){let b=0;for(const o of on)if(Math.abs(o[0]-m[0]-L)<=24)b=Math.max(b,Math.min(1,o[1]/ref));s+=b;}if(s>best){best=s;lag=L;}}
  if(best<.55*main.length)return null;
  lag+=med(main.flatMap(m=>on.filter(o=>Math.abs(o[0]-m[0]-lag)<=30).map(o=>o[0]-m[0]-lag)));
  const at=t=>on.filter(o=>Math.abs(o[0]-t-lag)<=35),lev={},seen={},low=Math.min(...on.map(x=>x[1]));
  for(const x of own){if(own.some(y=>y!==x&&Math.abs(y[0]-x[0])<=45&&(CLS[y[1]]<2||CLS[x[1]]>1)))if(CLS[x[1]]>1||own.some(y=>y!==x&&Math.abs(y[0]-x[0])<=45&&CLS[y[1]]<2&&y[2]>x[2]))continue;   // nur Schläge, die dort den Ton angeben
    const o=at(x[0]);(seen[x[1]]=seen[x[1]]||[]).push(o.length?Math.max(...o.map(y=>y[1]))/loudV(x[2]):0);}
  for(const d in seen)lev[d]=med(seen[d].filter(x=>x>0))||low;   // selten gehört heißt: liegt knapp an der Schwelle
  return{lag,lev,top:Math.max(...Object.values(lev),0)};
}
/* Ist dieser Anschlag das eigene Schlagzeug? Ja, wenn dort ein eigener Schlag zu erwarten ist und er nicht deutlich lauter ist als dieser.
   Für Instrumente, die beim Einmessen nicht vorkamen, gilt vorsichtig der lauteste Wert, für Becken die Hälfte. */
function isEcho(t,l,own,fit){
  let e=-1;for(const x of own)if(Math.abs(t-fit.lag-x[0])<=45){const c=CLS[x[1]],v=fit.lev[x[1]]!==undefined?fit.lev[x[1]]:c===2||c===3||c>6?fit.top*.5:fit.top;e=Math.max(e,v*loudV(x[2]));}
  return e>0&&l<=1.7*e;
}
/* Verzögerung des Eingangs aus mitgespielten Vierteln: on = Zeiten in ms, bars = Takte {t Beginn, d Dauer eines Sechzehntels}.
   Gesucht ist der gemeinsame Abstand zur Zählzeit, von 40 ms davor bis knapp vor die nächste. null = zu wenige oder zu ungleichmäßige Töne. */
function beatFit(on,bars){
  const a=[];let beat=0;for(const t of on){const b=bars.filter(x=>x.t<=t+40).pop();if(!b)continue;beat=4*b.d;const r=t-b.t+40;a.push(r-Math.floor(r/beat)*beat-40);}
  if(a.length<6)return null;
  const off=(x,c)=>{const d=x-c;return d-Math.round(d/beat)*beat;},n=c=>a.filter(x=>Math.abs(off(x,c))<=40).length,
    c=a.reduce((p,x)=>n(x)>n(p)?x:p),g=a.map(x=>off(x,c)).filter(x=>Math.abs(x)<=40);
  if(g.length<6||g.length<.6*a.length)return null;
  const L=c+med(g);return{lag:Math.round(L),n:g.length,of:a.length};
}
/* Lagen in Schritten (ab Fensteranfang) → Klopfschläge für das Modell, je Schritt höchstens einer */
function tapsFrom(pos,n){
  const sh=commonShift(pos),m=new Map();pos.forEach(p=>{const q=p-sh,s=Math.round(q);if(s>=0&&s<n&&(!m.has(s)||Math.abs(q-s)<Math.abs(m.get(s))))m.set(s,q-s);});
  return[...m].sort((a,b)=>a[0]-b[0]).map(([s,o])=>[s,2,90,o]);
}
/* Anschlag-Erkennung für ein Mikrofon- oder Instrumentsignal: Hochpass 35 Hz, Tiefpass, Spitzenwert in Blöcken von rund 5 ms, gehalten über
   25 ms (eine volle Schwingung der tiefsten Saite, sonst sieht jede Schwingung wie ein Anschlag aus). Ein Anschlag ist ein Anstieg um gut ein
   Viertel gegenüber der Zeit davor. Der Quelltext dieser Funktion läuft auch im AudioWorklet, deshalb ohne Bezug nach außen. */
function makeOnset(sr,opt){
  const hop=Math.max(32,Math.round(sr*.005)),kh=Math.exp(-2*Math.PI*35/sr),kl=1-Math.exp(-2*Math.PI*opt.low/sr),pk=[],hold=[];
  let hp=0,px=0,l1=0,l2=0,m=0,n=0,last=-1e9,pos=0,lvl=0,wait=null;
  return{set(o){if(o.thr!==undefined)opt.thr=o.thr;},
    push(x,cb,now){for(let i=0;i<x.length;i++){hp=kh*(hp+x[i]-px);px=x[i];l1+=kl*(hp-l1);l2+=kl*(l1-l2);const a=l2<0?-l2:l2;if(a>m)m=a;pos++;
      if(++n===hop){const p=m;m=0;n=0;lvl=Math.max(p,lvl*.9);pk.push(p);if(pk.length>6)pk.shift();
        const h=Math.max(...pk),ref=hold.length>=5?Math.min(...hold.slice(0,5)):0;
        if(p===h&&h>opt.thr&&h>1.28*ref&&pos-last>sr*.09){last=pos;wait={at:pos-hop,l:p,k:7};if(now)now();}
        if(wait){wait.l=Math.max(wait.l,p);if(--wait.k===0){cb(wait.at,wait.l);wait=null;}}      // Pegel = Spitze der ersten 30 ms
        hold.push(h);if(hold.length>9)hold.shift();}}},
    level:()=>lvl,pos:()=>pos};
}
return{PITCH,VOICES,CLS,GV,dedupe,fromBars,fromSteps,voiceMap,namesOfBars,namesOfSteps,toBars,tidy,colour,backbone,dist,pickNear,norm,slerp,mix,near,direction,add,corners,feelTable,applyFeel,fillScore,commonShift,follow,ownEcho,echoFit,isEcho,beatFit,tapsFrom,makeOnset};
});
