// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Pedale, die beim Draufbleiben eine Serie kurzer Tritte schicken statt einer gehaltenen Taste. Kennt weder Bildschirm noch Einstellungen;
   prüfbar ohne Browser mit node tools/pruefe-pedal.js.
   lernen() erkennt eine solche Serie an ihrem gleichmäßigen Takt und liefert {first, gap}: Abstand bis zur ersten Wiederholung und Abstand danach.
   serie() fasst für eine so angelernte Taste die Tritte zusammen. Alle anderen Tasten laufen nicht hier durch und bleiben so schnell wie zuvor. */
(function(root){
'use strict';
const HOLD=450;                                                    // so lange muss eine Taste gehalten sein (ms)
const FAST=150;                                                    // schneller tritt kein Fuß zweimal: gehört sicher zu einer Serie
const QUIET=1200;                                                  // nach so viel Ruhe beginnt ein neuer Versuch
/* presses: [[Zeit des Drückens, gemeldete Haltedauer], …] einer Taste, älteste zuerst */
function lernen(presses){
  let s=presses.length-1;while(s>0&&presses[s][0]-presses[s-1][0]<QUIET)s--;
  const p=presses.slice(Math.max(0,s));if(p.length<6||p.some(x=>x[1]>=HOLD))return null;
  const g=p.slice(1).map((x,i)=>x[0]-p[i][0]),rest=g.slice(1).sort((a,b)=>a-b),gap=rest[rest.length>>1];
  if(rest[rest.length-1]>260||rest[rest.length-1]-rest[0]>(gap<FAST?90:gap*.4))return null;
  return{first:Math.round(g[0]),gap:Math.round(gap)};
}
/* cb: tap(slot), hold(slot), release(slot); hasHold(slot) sagt, ob die Taste eine Halte-Funktion hat.
   Ohne Halte-Funktion wirkt der erste Tritt sofort, und die Wiederholungen fallen weg. */
function serie(cb,clock){
  const set=clock?clock.set:(f,ms)=>setTimeout(f,ms),clear=clock?clock.clear:t=>clearTimeout(t),st={};
  const limit=s=>s.n<2?Math.max(s.r.first,s.r.gap)+Math.max(40,s.r.first*.25):s.r.gap*2+60;    // längste Pause, die noch zur Serie gehört
  const fits=(s,g)=>g<FAST||(s.n<2?Math.abs(g-s.r.first)<=Math.max(40,s.r.first*.25)||Math.abs(g-s.r.gap)<=40:g<=limit(s));
  const fire=s=>{s.fired=true;cb.hold(s.slot);};
  const end=k=>{const s=st[k];if(!s)return;clear(s.timer);delete st[k];
    if(s.fired)cb.release(s.slot);else if(s.hold)for(let i=0;i<s.taps;i++)cb.tap(s.slot);};
  return{
    down(k,t,slot,r){
      let s=st[k];
      if(s){const g=t-s.last;clear(s.timer);
        if(fits(s,g)){s.n++;s.last=t;s.down=true;
          if(g>=FAST)s.taps++;                                     // könnte auch ein zweiter Tritt gewesen sein
          if(s.hold){if(!s.fired&&s.n>2&&t-s.t0>=Math.min(HOLD,350))fire(s);}
          else if(g>=FAST&&s.n===2)cb.tap(slot);
          s.timer=set(()=>end(k),limit(s)+HOLD);return;}           // falls das Loslassen verloren geht
        end(k);}
      s=st[k]={slot,r,n:1,taps:1,t0:t,last:t,down:true,fired:false,hold:cb.hasHold(slot)};
      if(!s.hold)cb.tap(slot);
      else s.timer=set(()=>{if(st[k]===s&&s.down)fire(s);},HOLD);   // doch eine echte gehaltene Taste
    },
    up(k,t){const s=st[k];if(!s)return;s.down=false;clear(s.timer);
      if(s.fired&&s.n===1){end(k);return;}
      s.timer=set(()=>end(k),Math.max(0,limit(s)-(t-s.last)));},
    has:k=>!!st[k],
    drop(k){for(const x in st)if(k===undefined||x===k){clear(st[x].timer);delete st[x];}}
  };
}
/* Zweite Funktion per Doppeltippen statt Halten. cb: tap(slot), second(slot), has(slot) = zweite Funktion belegt,
   instant(slot) = das Tippen wirkt sofort und hat selbst eine Doppeltipp-Bedeutung; dann löst erst der dritte Tritt die zweite Funktion aus,
   ends(slot) = beendet eine laufende Funktion, die auf den nächsten Tritt wartet, und meldet, ob es eine gab. */
const WIN=350;
function doppel(cb,clock){
  const set=clock?clock.set:(f,ms)=>setTimeout(f,ms),clear=clock?clock.clear:t=>clearTimeout(t),st={};
  return{
    press(slot,t){
      if(cb.ends(slot)){this.drop();return;}
      if(!cb.has(slot)){cb.tap(slot);return;}
      const s=st[slot];
      if(cb.instant(slot)){const n=s&&t-s.t<=WIN+50?s.n+1:1;if(n>2){delete st[slot];cb.second(slot);}else{st[slot]={n,t};cb.tap(slot);}return;}
      if(s){clear(s.timer);delete st[slot];cb.second(slot);return;}
      st[slot]={timer:set(()=>{delete st[slot];cb.tap(slot);},WIN)};
    },
    drop(){for(const x in st){clear(st[x].timer);delete st[x];}}
  };
}
const api={lernen,serie,doppel,WIN,HOLD,FAST};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.JDPedal=api;
})(typeof self!=='undefined'?self:this);
