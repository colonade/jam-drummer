#!/usr/bin/env node
// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
// Prüft die Tabellen in engine.js und index.html: Schritte im Raster, Fill-Längen, Songvorlagen. Aufruf: node tools/pruefe-tabellen.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const { STYLES, CELLS } = require('../engine.js');
const src = html.match(/<script>([\s\S]*)<\/script>/)[1];
const from = src.indexOf('/* ---------- Songvorlagen'), to = src.indexOf('/* ---------- Einstellungen');
const { SONGS } = new Function(src.slice(from, to) + ';return {SONGS};')();
let bad = 0; const err = m => { bad++; console.error('FEHLER: ' + m); };
for (const [k, z] of Object.entries(STYLES)) {
  const inGrid = s => Number.isInteger(s) && s >= 0 && s < z.steps;
  for (const p of ['A', 'B']) {
    z.kicks[p].forEach(pat => pat.forEach(s => inGrid(s) || err(`${k}: Bassdrum-Schritt ${s} außerhalb des Rasters`)));
    (Array.isArray(z.snare) ? z.snare : z.snare[p]).forEach(s => inGrid(s) || err(`${k}: Snare-Schritt ${s}`));
  }
  [...z.extra, ...z.ghosts].forEach(s => inGrid(s) || err(`${k}: Zusatz- oder Ghost-Schritt ${s}`));
  if (z.steps % z.spb) err(`${k}: steps nicht durch spb teilbar`);
  const lib = CELLS[z.cells]; if (!lib) { err(`${k}: Fill-Vokabular ${z.cells} fehlt`); continue; }
  const want = { tiny: z.steps - z.fe.tiny, half: z.steps - z.fe.half };
  for (const size of ['tiny', 'half']) lib[size].forEach(c => c.length === want[size] || err(`${k}: Fill ${size} "${c}" hat Länge ${c.length} statt ${want[size]}`));
  (z.pre || lib.pre).forEach(c => c.length === z.fe.half || err(`${k}: Vorlauf "${c}" hat Länge ${c.length} statt ${z.fe.half}`));
  for (const size of ['tiny', 'half', 'pre']) (size === 'pre' ? (z.pre || lib.pre) : lib[size]).forEach(c => /^[sShmfk.]+$/.test(c) || err(`${k}: unbekanntes Zeichen in "${c}"`));
  // Becken-Schicht auf allen Stufen ausführen
  for (const p of ['A', 'B']) for (let L = 1; L <= 3; L++) for (let E = 1; E <= 3; E++) {
    const b = Array.from({ length: z.steps }, () => []); z.cym(b, p, L, 0.1, E);
    if (b.length !== z.steps) err(`${k}: Becken-Schicht schreibt außerhalb des Takts`);
  }
}
SONGS.forEach(s => {
  const z = STYLES[s.st]; if (!z) return err(`Song ${s.t}: Stil ${s.st} fehlt`);
  if (s.b && (!STYLES[s.b] || STYLES[s.b].steps !== z.steps || STYLES[s.b].spb !== z.spb)) err(`Song ${s.t}: Stil für Teil B passt nicht zum Raster`);
  if (!(s.bpm >= 40 && s.bpm <= 220)) err(`Song ${s.t}: Tempo ${s.bpm}`);
  if (s.sw && !(s.sw >= 50 && s.sw <= 75)) err(`Song ${s.t}: Swing ${s.sw}`);
});
console.log(bad ? `${bad} Fehler` : `In Ordnung: ${Object.keys(STYLES).length} Stile, ${SONGS.length} Songvorlagen`);
process.exit(bad ? 1 : 0);
