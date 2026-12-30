#!/usr/bin/env node
// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
// Prüft die Groove-Engine (engine.js) ohne Browser. Aufruf: node tools/pruefe-engine.js
// Mit --schreiben legt das Skript die Vergleichswerte in tools/engine-referenz.json neu an; das ist nur richtig,
// wenn sich die erzeugten Takte mit Absicht geändert haben.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = require('../engine.js');
const REF = path.join(__dirname, 'engine-referenz.json'), write = process.argv.includes('--schreiben');
let bad = 0, checks = 0; const err = m => { bad++; if (bad <= 20) console.error('FEHLER: ' + m); };
const ok = (c, m) => { checks++; if (!c) err(m); };
const VOICES = new Set(E.GV), HANDS = ['snare', 'stick', 'hat', 'ohat', 'ride', 'crash', 'tom1', 'tom2', 'tom3'];
const snareOf = (z, p) => Array.isArray(z.snare) ? z.snare : z.snare[p];
const ctx = (k, o) => ({ S: E.STYLES[k], styleB: null, part: 'A', barNo: 0, mode: 'play', feel: 'normal', E: 2, C: 3, vs: .88, bpm: E.STYLES[k].bpm, cym: 'mid',
  start: 'now', countSnd: 'stick', crash: false, groove: null, fills: null, gset: { q: 0, kick: 0, min: 0, len: 0 }, ...o });
const has = (bar, s, d) => bar[s].some(h => h[0] === d);

// 1. Der Zufallsgenerator liefert Zahlen von 0 bis unter 1 und bei gleichem Startwert dieselbe Folge
{ const a = E.rng(42), b = E.rng(42), c = E.rng(43); let same = true, diff = false;
  for (let i = 0; i < 1000; i++) { const x = a(), y = b(), z = c(); ok(x >= 0 && x < 1, 'Zufallszahl außerhalb von 0 bis 1'); if (x !== y) same = false; if (x !== z) diff = true; }
  ok(same, 'gleicher Startwert ergibt nicht dieselbe Zufallsfolge'); ok(diff, 'verschiedene Startwerte ergeben dieselbe Zufallsfolge'); }

// 2. Alle Stile, Teile, Energie- und Komplexitätsstufen: feste Eigenschaften jedes Takts
const sums = {};
for (const k of E.STYLE_KEYS) {
  const z = E.STYLES[k], hash = crypto.createHash('sha256');
  for (const seed of [1, 2, 3]) for (const part of ['A', 'B']) for (let En = 1; En <= 3; En++) for (let C = 1; C <= 5; C++) for (const feel of z.steps === 16 ? ['normal', 'half', 'double'] : ['normal']) {
    const eng = E.create(seed), twin = E.create(seed), at = `${k} Teil ${part} Energie ${En} Stufe ${C} ${feel} Startwert ${seed}`;
    const o = { part, E: En, C, feel, vs: [.72, .88, 1][En - 1] };
    eng.newCore(ctx(k, o)); twin.newCore(ctx(k, o));
    for (let barNo = 0; barNo < 16; barNo++) {
      const x = ctx(k, { ...o, barNo, crash: barNo === 0 }), r = eng.makeBar(x), bar = r.bar, json = JSON.stringify(bar);
      hash.update(json);
      ok(json === JSON.stringify(twin.makeBar(x).bar), `${at}, Takt ${barNo}: gleicher Startwert ergibt nicht denselben Takt`);
      ok(r.crashUsed === true, `${at}: vorgemerkter Crash wurde nicht verbraucht`);
      ok(bar.length === z.steps, `${at}: Takt hat ${bar.length} statt ${z.steps} Schritte`);
      bar.forEach((hits, s) => {
        hits.forEach(h => { ok(VOICES.has(h[0]), `${at}: unbekanntes Instrument ${h[0]}`); ok(h[1] > 0 && h[1] <= 127, `${at}, Schritt ${s}: Anschlag ${h[1]} bei ${h[0]}`); });
        ok(new Set(hits.map(h => h[0])).size === hits.length, `${at}, Schritt ${s}: ein Instrument doppelt`);
        ok(hits.filter(h => HANDS.includes(h[0])).length <= 2, `${at}, Schritt ${s}: mehr als zwei Hände`);
        ok(!(has(bar, s, 'crash') && (has(bar, s, 'hat') || has(bar, s, 'ohat') || has(bar, s, 'ride'))), `${at}, Schritt ${s}: Crash zusammen mit Hi-Hat oder Ride`);
      });
      if (barNo === 0) ok(has(bar, 0, 'crash'), `${at}: vorgemerkter Crash fehlt auf der Eins`);
      if (feel === 'normal') {                                                     // Grundfigur und Backbeat bleiben auf jeder Stufe stehen
        z.kicks[part][0].forEach(s => ok(has(bar, s, 'kick'), `${at}, Takt ${barNo}: Bassdrum der Grundfigur fehlt auf Schritt ${s}`));
        snareOf(z, part).forEach(s => ok(has(bar, s, z.sv || 'snare'), `${at}, Takt ${barNo}: Backbeat fehlt auf Schritt ${s}`));
      }
    }
    // Fills: nur Schritte ab dem Einstieg, gültige Schläge
    for (const size of ['tiny', 'half', 'full']) {
      const from = size === 'full' ? 0 : z.fe[size], f = eng.buildFill(ctx(k, o), from, size), steps = Object.keys(f).map(Number);
      hash.update(JSON.stringify(f));
      ok(steps.length === z.steps - from && steps.every(s => s >= from && s < z.steps), `${at}: Fill ${size} belegt falsche Schritte`);
      ok(steps.some(s => f[s].length), `${at}: Fill ${size} ist leer`);
      steps.forEach(s => f[s].forEach(h => ok(VOICES.has(h[0]) && h[1] > 0 && h[1] <= 127, `${at}: Fill ${size}, Schritt ${s}: ${h[0]} ${h[1]}`)));
    }
  }
  sums[k] = hash.digest('hex').slice(0, 16);

  // 3. Mehr Komplexität nimmt der Bassdrum nie einen Schlag weg (Takte ohne Zufallszusatz am Phrasenende)
  for (const part of ['A', 'B']) for (let barNo = 0; barNo < 3; barNo++) {
    let prev = null;
    for (let C = 1; C <= 5; C++) {
      const eng = E.create(5), o = { part, C, barNo }; eng.newCore(ctx(k, o));
      const kicks = eng.makeBar(ctx(k, o)).bar.map((h, s) => h.some(x => x[0] === 'kick') ? s : -1).filter(s => s >= 0);
      if (prev) ok(prev.every(s => kicks.includes(s)), `${k} Teil ${part} Takt ${barNo}: Stufe ${C} verliert Bassdrum-Schläge der Stufe ${C - 1}`);
      prev = kicks;
    }
  }
  // Stumme Kit-Teile: genau diese Gruppen fehlen, alles andere bleibt, der Einzähler bleibt hörbar
  for (const mute of [['cym'], ['toms', 'crash'], ['kick', 'snare', 'cym', 'toms', 'crash']]) {
    const a = E.create(4), b = E.create(4), o = { C: 4, E: 3, vs: 1, crash: true }; a.newCore(ctx(k, o)); b.newCore(ctx(k, o));
    for (let barNo = 0; barNo < 4; barNo++) {
      const full = a.makeBar(ctx(k, { ...o, barNo })).bar, part = b.makeBar(ctx(k, { ...o, barNo, mute })).bar;
      ok(JSON.stringify(part) === JSON.stringify(full.map(h => h.filter(x => !mute.includes(E.VGROUP[x[0]])))), `${k}: stumm ${mute} stimmt nicht in Takt ${barNo}`);
    }
    const f1 = a.buildFill(ctx(k, o), z.fe.half, 'half'), f2 = b.buildFill(ctx(k, { ...o, mute }), z.fe.half, 'half');
    ok(Object.keys(f2).length === Object.keys(f1).length && Object.values(f2).every(h => h.every(x => !mute.includes(E.VGROUP[x[0]]))), `${k}: Fill trotz stumm ${mute}`);
    ok(b.makeBar(ctx(k, { barNo: -1, start: 'count', mute })).bar.some(h => h.length), `${k}: Einzähler ist stumm`);
  }
  ok(E.GV.every(v => E.MUTE_GROUPS.includes(E.VGROUP[v])), 'ein Instrument gehört zu keiner Gruppe');
  const eng = E.create(9); eng.newCore(ctx(k));
  let r = eng.makeBar(ctx(k, { barNo: -1, start: 'count', crash: true }));
  ok(!r.crashUsed && r.bar.filter(h => h.length).length === z.steps / z.spb, `${k}: Einzähler stimmt nicht`);
  r = eng.makeBar(ctx(k, { mode: 'pause', crash: true })); ok(!r.crashUsed && r.bar.every(h => !h.length), `${k}: Pause ist nicht still`);
  r = eng.makeBar(ctx(k, { mode: 'break', crash: true })); ok(!r.crashUsed && r.bar.every((h, s) => (s % z.spb === 0) === (h.length === 2)), `${k}: Break stimmt nicht`);
}

// 5. Aufgezeichnete Grooves: auf Stufe 5 kommt jeder Schlag der Aufnahme an, mit Versatz innerhalb seines Schritts
{ const G = path.join(__dirname, '..', 'gmd'), idx = JSON.parse(fs.readFileSync(path.join(G, 'index.json'), 'utf8')), res = idx.res || 1;
  const fills = JSON.parse(fs.readFileSync(path.join(G, 'fills.json'), 'utf8')); for (const g in fills) for (const a of fills[g]) for (let i = 1; i < a.length; i += 3) a[i] /= res;
  const hash = crypto.createHash('sha256'), thin = []; let n = 0;
  for (const grp of [...new Set(idx.grooves.map(e => e[1]))]) {
    const file = JSON.parse(fs.readFileSync(path.join(G, grp + '.json'), 'utf8'));
    for (const e of idx.grooves.filter(e => e[1] === grp)) {
      const bars = file[e[0]]; ok(Array.isArray(bars) && bars.length > 0, `Groove ${e[0]} fehlt in ${grp}.json`); if (!Array.isArray(bars)) continue;
      const g = { id: e[0], grp, bars: bars.map(b => b.map((v, i) => i % 3 ? v : v / res)), k90: 100, gain: 1 }; g.tri = E.gTri(g.bars.slice(0, 8).flat(), 0);
      E.weigh(g);
      const eng = E.create(1), o = { groove: g, fills, C: 5 }; n++;
      // Kerntakte und Fill-Takte teilen die Aufnahme auf; die Schleife hat eine gerade Form
      ok([...g.core, ...g.own].every(b => b >= 0 && b < g.bars.length) && new Set([...g.core, ...g.own]).size === g.core.length + g.own.length && g.core.length >= 1 && g.nov.length === g.bars.length, `Groove ${e[0]}: Kern- und Fill-Takte stimmen nicht`);
      if (g.own.length) ok(g.core.length % 4 === 0 || [1, 2].includes(g.core.length), `Groove ${e[0]}: Schleife aus ${g.core.length} Takten`); else ok(g.core.length === g.bars.length, `Groove ${e[0]}: ohne Fill-Takte fehlen Takte in der Schleife`);
      ok(E.gLen(g, 0) === g.core.length && E.gLen(g, 2) === Math.min(2, g.core.length), `Groove ${e[0]}: Länge der Schleife`);
      g.core.forEach((src, barNo) => {
        const a = g.bars[src], bar = eng.makeBar(ctx('gmd', { ...o, barNo })).bar, count = bar.reduce((t, h) => t + h.length, 0);
        if (n % 20 === 0) hash.update(JSON.stringify(bar));
        ok(bar.length === 16 && count === a.length / 3, `Groove ${e[0]}, Takt ${barNo}: ${count} statt ${a.length / 3} Schläge`);
        bar.forEach(hits => hits.forEach(h => ok(VOICES.has(h[0]) && h[1] >= 1 && h[1] <= 127 && h[2] >= 0 && h[2] < 1, `Groove ${e[0]}, Takt ${barNo}: ${JSON.stringify(h)}`)));
      });
      // Ausdünnen: Stufe 5 spielt alles, jede Stufe darunter nimmt nur weg, und es bleibt ein Gerüst stehen
      ok(g.w.length === g.bars.length && g.w.every((w, b) => w.length === g.bars[b].length / 3 && w.every(v => v >= 0 && v <= 1)), `Groove ${e[0]}: Wichtigkeiten passen nicht zu den Schlägen`);
      const kept = C => g.core.map((a, barNo) => eng.makeBar(ctx('gmd', { ...o, C, barNo })).bar.map(h => h.map(x => x[0] + x[2]).sort().join()));
      const isTime = d => /hat|ride|bell/.test(d), count = (k, f) => k.reduce((t, bar) => t + bar.reduce((u, h) => u + (h ? h.split(',').filter(f).length : 0), 0), 0);
      let above = kept(5); const full = above, all = count(full, () => true);
      for (let C = 4; C >= 1; C--) {
        const now = kept(C);
        ok(now.every((bar, b) => bar.every((h, s) => !h || h.split(',').every(x => above[b][s].split(',').includes(x)))), `Groove ${e[0]}: Stufe ${C} spielt Schläge, die Stufe ${C + 1} nicht spielt`);
        if (count(full, isTime) / g.core.length >= 3) ok(count(now, isTime) / g.core.length >= 2, `Groove ${e[0]}: auf Stufe ${C} bleibt vom Becken zu wenig übrig`);
        if (n % 7 === 0) {                                                        // zwischen zwei Stufen: nie weniger als die untere, nie mehr als die obere
          const mid = kept(C + .5), inside = (x, y) => x.every((bar, b) => bar.every((h, s) => !h || h.split(',').every(v => y[b][s].split(',').includes(v))));
          ok(inside(now, mid) && inside(mid, above), `Groove ${e[0]}: zwischen Stufe ${C} und ${C + 1} stimmt das Ausdünnen nicht`);
        }
        above = now;
      }
      const least = count(above, () => true); thin.push(least / all);
      const drums = k => count(k, d => d.startsWith('kick')) + count(k, d => /^(snare|rim|stick)/.test(d));
      ok(least > 0 && (drums(above) > 0 || drums(full) === 0), `Groove ${e[0]}: auf Stufe 1 bleibt weder Bassdrum noch Snare`);
      if (n % 5 === 0) for (const from of [8, 12]) for (const want of [undefined, 0, 1, 2]) {
        const f = eng.buildFill(ctx('gmd', o), from, 'half', want), steps = Object.keys(f).map(Number);
        ok(steps.length === 16 - from && steps.every(s => s >= from && s < 16) && steps.some(s => f[s].length), `Groove ${e[0]}: Fill ab Schritt ${from} stimmt nicht`);
      }
    }
  }
  sums.gmd = hash.digest('hex').slice(0, 16);
  ok(n === idx.grooves.length, 'nicht alle Grooves geprüft');
  // Sammlung: kräftig gewählte Fills sind im Mittel heftiger als ruhig gewählte
  { const all = Object.values(fills).flat().map(E.fillInt).sort((a, b) => a - b); ok(all.every(v => v >= 0) && all[all.length - 1] > all[0], 'Heftigkeit der Fills fehlt'); }
  // Phrasenbogen: Fills nur am Phrasenende, an großen Grenzen häufiger, ohne Einstellung keine
  { const g = { id: 't', grp: 'rock', bars: [[0, 0, 100, 96, 1, 100]], k90: 100, gain: 1, tri: 0 }; E.weigh(g);
    for (const gfill of [0, 1, 2, 3]) { const eng = E.create(11), hits = [0, 0, 0];
      for (let barNo = 0; barNo < 1600; barNo++) { const r = eng.autoFill(ctx('gmd', { groove: g, gfill, barNo }));
        if (r) { ok((barNo + 1) % 4 === 0, `Fill mitten in der Phrase (Takt ${barNo})`); ok(['tiny', 'half'].includes(r.size) && r.want === ((barNo + 1) % 16 === 0 ? 2 : (barNo + 1) % 8 === 0 ? 1 : 0), 'Fill-Größe passt nicht zur Grenze'); hits[r.want]++; } }
      ok(gfill ? hits[2] === 100 && hits[1] / 100 >= hits[0] / 200 : hits.every(h => !h), `Fills von selbst, Einstellung ${gfill}: ${hits}`);
      ok(eng.autoFill(ctx('rock', { gfill: 3, barNo: 15 })) === null && eng.autoFill(ctx('gmd', { groove: g, gfill: 3, barNo: -1 })) === null, 'Fill von selbst außerhalb echter Grooves'); } }
  thin.sort((a, b) => a - b); console.log(`Ausdünnen: Auf Stufe 1 bleiben im Mittel ${Math.round(thin[thin.length >> 1] * 100)} % der Schläge (kleinster Wert ${Math.round(thin[0] * 100)} %).`); }

// 6. Vergleich mit den festgehaltenen Takten: fällt auf, sobald sich das Erzeugte ändert
if (write) { fs.writeFileSync(REF, JSON.stringify(sums, null, 1) + '\n'); console.log('Vergleichswerte neu geschrieben: ' + path.relative(process.cwd(), REF)); }
else if (!fs.existsSync(REF)) err('tools/engine-referenz.json fehlt (anlegen mit --schreiben)');
else { const ref = JSON.parse(fs.readFileSync(REF, 'utf8'));
  for (const k of new Set([...Object.keys(ref), ...Object.keys(sums)])) ok(ref[k] === sums[k], `${k}: erzeugte Takte weichen von den festgehaltenen ab (gewollt? dann --schreiben)`); }
console.log(bad ? `${bad} Fehler bei ${checks} Prüfungen` : `In Ordnung: ${E.STYLE_KEYS.length} Stile und alle aufgezeichneten Grooves, ${checks} Prüfungen`);
process.exit(bad ? 1 : 0);
