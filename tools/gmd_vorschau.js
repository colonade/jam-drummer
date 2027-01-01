// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
/* Ergänzt gmd/index.json je Aufnahme um zwei Angaben für die Liste: [6] Gefühl (1 = triolisch, 0 = gerade oder uneindeutig) und
   [7] Vorschau des zweiten Takts, ein Zeichen je Sechzehntel: s Snare, k Bassdrum, h Becken, . nichts. Nach gmd_convert.py ausführen: node tools/gmd_vorschau.js */
'use strict';
const fs=require('fs'),path=require('path'),E=require('../engine.js'),K=require('../ki-logik.js'),dir=path.join(__dirname,'..','gmd'),f=path.join(dir,'index.json');
const j=JSON.parse(fs.readFileSync(f)),files={};let tri=0;
for(const e of j.grooves){
  const all=files[e[1]]=files[e[1]]||JSON.parse(fs.readFileSync(path.join(dir,e[1]+'.json'))),bars=all[e[0]].map(b=>b.map((x,i)=>i%3?x:x/(j.res||1)));
  const cell=Array(16).fill('.');
  for(const [s,c,v] of K.fromBars([bars[Math.min(1,bars.length-1)]],1)){const z=c===0?'k':c===1?(v>=50?'s':''):'h';if(z&&'.hks'.indexOf(z)>'.hks'.indexOf(cell[s]))cell[s]=z;}
  e.length=6;e[6]=E.gTri(bars.slice(0,8).flat(),0)===1?1:0;e[7]=cell.join('');tri+=e[6];
}
fs.writeFileSync(f,JSON.stringify(j));console.log(j.grooves.length+' Aufnahmen, davon '+tri+' triolisch');
