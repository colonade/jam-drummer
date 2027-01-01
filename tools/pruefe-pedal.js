// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Prüft pedal.js mit künstlichen Tritten und einer gestellten Uhr. Aufruf: node tools/pruefe-pedal.js */
'use strict';
const P=require('../pedal.js');
let n=0,bad=0;const eq=(a,b,t)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('FEHLER: '+t+': '+JSON.stringify(a)+' statt '+JSON.stringify(b));}};
/* presses: [[Zeit, Dauer], …]; liefert, was ausgelöst wurde, mit Zeitpunkt */
function play(presses,r,hasHold=true){
  let now=0,id=0;const q=new Map(),out=[],clock={set:(f,ms)=>{q.set(++id,[now+ms,f]);return id;},clear:i=>q.delete(i)};
  const s=P.serie({hasHold:()=>hasHold,tap:()=>out.push(['T',now]),hold:()=>out.push(['H',now]),release:()=>out.push(['R',now])},clock);
  const until=t=>{for(;;){let b=null;for(const [i,x] of q)if(x[0]<=t&&(!b||x[0]<b[1]))b=[i,x[0],x[1]];if(!b)break;q.delete(b[0]);now=b[1];b[2]();}now=t;};
  presses.flatMap(([t,d])=>[[t,1],[t+d,0]]).sort((a,b)=>a[0]-b[0]).forEach(([t,d])=>{until(t);if(d)s.down('x',t,0,r);else s.up('x',t);});
  until(1e6);return out;
}
const names=o=>o.map(x=>x[0]).join('');
const series=(r,len,jit=0)=>{const p=[[0,12]];for(let t=r.first,i=0;t<len;t+=r.gap,i++)p.push([t+(i%2?jit:-jit),12]);return p;};
for(const r of [{first:500,gap:100},{first:500,gap:33},{first:100,gap:100},{first:250,gap:50},{first:50,gap:50},{first:200,gap:200}]){
  const t=JSON.stringify(r),h=series(r,3000,Math.min(20,r.gap/5)),o=play(h,r),last=h[h.length-1][0];
  eq(names(o),'HR','Serie ist ein Halten '+t);
  n++;if(!(o[1]&&o[1][1]>last&&o[1][1]-last<=r.gap*2+70)){bad++;console.log('FEHLER: Loslassen zu spät '+t);}
  eq(names(play([[0,40]],r)),'T','ein Tritt '+t);
  for(const g of [180,250,300,400])eq(names(play([[0,40],[g,40]],r)),'TT','Doppeltritt '+g+' '+t);
  eq(names(play([[0,800]],r)),'HR','echtes Halten '+t);
  eq(names(play([...h,[6000,40]],r)),'HRT','Tritt nach Halten '+t);
  eq(names(play(h.filter((x,i)=>i!==8),r)),'HR','ein verlorener Tritt '+t);
  const l=P.lernen(h);n++;if(!l||Math.abs(l.first-r.first)>25||Math.abs(l.gap-r.gap)>45){bad++;console.log('FEHLER: lernen '+t+' '+JSON.stringify(l));}
}
eq(names(play(series({first:100,gap:100},250),{first:100,gap:100})),'T','kurzer Tritt mit schneller Wiederholung ist ein Tritt');
eq(names(play(series({first:500,gap:100},3000),{first:500,gap:100},false)),'TT','ohne Halte-Funktion keine Tritt-Flut');
eq(play([[0,40]],{first:500,gap:100},false),[['T',0]],'ohne Halte-Funktion sofort');
/* Fuß und Finger dürfen nicht als Serie gelten */
eq(P.lernen([0,300,610,890,1200,1490,1800].map(t=>[t,60])),null,'gleichmäßiges Tippen');
eq(P.lernen([0,180,420,560,800,1010].map(t=>[t,60])),null,'schnelles ungleichmäßiges Tippen');
eq(P.lernen([[0,12],[3000,12]]),null,'einzelne Tritte');
/* Doppeltippen als zweite Funktion */
function dbl(times,o={}){
  let now=0,id=0,on=false;const q=new Map(),out=[],clock={set:(f,ms)=>{q.set(++id,[now+ms,f]);return id;},clear:i=>q.delete(i)};
  const d=P.doppel({has:()=>!o.none,instant:()=>!!o.instant,tap:()=>out.push(['T',now]),second:()=>{out.push(['H',now]);on=!!o.trans;},ends:()=>{const w=on;if(w)out.push(['R',now]);on=false;return w;}},clock);
  const until=t=>{for(const [i,x] of [...q])if(x[0]<=t){q.delete(i);now=x[0];x[1]();}now=t;};
  times.forEach(t=>{until(t);d.press(0,t);});until(1e6);return out;
}
eq(dbl([0]),[['T',P.WIN]],'einzelner Tritt wartet das Fenster ab');
eq(dbl([0,250]),[['H',250]],'Doppeltippen');
eq(names(dbl([0,600])),'TT','zwei langsame Tritte');
eq(names(dbl([0,200,2000],{trans:true})),'HR','Übergang endet beim nächsten Tritt');
eq(dbl([0],{none:true}),[['T',0]],'ohne zweite Funktion sofort');
eq(dbl([0,250],{instant:true}),[['T',0],['T',250]],'eine Taste: zweimal schnell bleibt Schluss');
eq(names(dbl([0,250,500,3000],{instant:true,trans:true})),'TTHR','eine Taste: dreimal schnell ist der Übergang');
console.log(bad?bad+' von '+n+' Prüfungen fehlgeschlagen':n+' Prüfungen in Ordnung');process.exit(bad?1:0);
