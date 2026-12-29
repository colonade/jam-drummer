#!/usr/bin/env python3
# Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
"""Wandelt das Groove MIDI Dataset (Google LLC, CC BY 4.0) in kompakte JSON-Dateien für den Jam-Drummer um.
Aufruf: python3 tools/gmd_convert.py <Ordner mit info.csv> gmd/
Grooves: Kennzeichnung "beat", 4/4, mindestens 4 Takte. Je Takt eine flache Liste [Position, Instrument, Anschlag, ...],
Position in 1/(384*RES) Takt (24*RES je Sechzehntel), Instrument als Index in VOICES. Fills: [Länge in Sechzehnteln, Position, Instrument, Anschlag, ...]."""
import sys, csv, json, os
from collections import defaultdict
import mido

root, out = sys.argv[1], sys.argv[2]
RES = 4                                   # Positionen in 1/(384*RES) Takt: fein genug für Vorschläge und Wirbel
BAR = 384 * RES
# Die ersten zehn sind die Grundklänge; danach die feineren Spielweisen des Roland TD-11, die die App auf eigene Noten legen kann.
VOICES = ['kick', 'snare', 'stick', 'hat', 'ohat', 'ride', 'crash', 'tom1', 'tom2', 'tom3',
          'rim', 'hatE', 'phat', 'hhat', 'ohatE', 'bell', 'rideE', 'crashE', 'crash2', 'crash2E', 'tom1r', 'tom2r', 'tom3r']
MAP = {36: 0, 38: 1, 40: 10, 37: 2, 42: 3, 22: 11, 44: 12, 46: 4, 26: 14, 51: 5, 59: 16, 53: 15, 49: 6, 55: 17, 57: 18, 52: 19,
       48: 7, 50: 20, 45: 8, 47: 21, 43: 9, 58: 22}
HALF = 16   # Controller 4 (Hi-Hat-Pedal): 0 = ganz offen, etwa 90 = geschlossen. Ab diesem Wert gilt ein "offener" Schlag als halb offen.
GROUP = {'rock': 'rock', 'punk': 'rock', 'pop': 'pop', 'funk': 'funk', 'soul': 'soul', 'hiphop': 'hiphop', 'reggae': 'reggae', 'latin': 'latin', 'afrocuban': 'latin',
         'blues': 'blues', 'jazz': 'jazz', 'neworleans': 'neworleans', 'country': 'andere', 'dance': 'andere', 'gospel': 'andere', 'afrobeat': 'afrobeat',
         'highlife': 'afrobeat', 'middleeastern': 'andere'}

def load(path):
    m = mido.MidiFile(path); tpb = m.ticks_per_beat; raw = []; n = 0
    for tr in m.tracks:
        t = 0
        for msg in tr:
            t += msg.time; n += 1
            if msg.type == 'control_change' and msg.control == 4: raw.append((t, n, None, msg.value))
            elif msg.type == 'note_on' and msg.velocity > 0 and msg.note in MAP: raw.append((t, n, msg.note, msg.velocity))
    raw.sort(); ev = []; cc = 0; lag = tpb * .12                             # etwa 100 ms bei Tempo 72
    for i, (t, _, note, v) in enumerate(raw):
        if note is None: cc = v; continue
        d = MAP[note]
        if note in (46, 26):
            # Das Modul wählt die Note nach der Pedalstellung im Moment des Schlags, die Controller-Meldung kommt oft erst kurz danach:
            # deshalb zählt auch der erste Pedalwert kurz nach dem Schlag
            nxt = next((x[3] for x in raw[i + 1:i + 12] if x[2] is None and x[0] - t <= lag), cc)
            if min(cc, nxt) >= HALF: d = 13                               # halb offene Hi-Hat
        ev.append((t / tpb, d, v))
    ev.sort(); return ev

index = []; files = defaultdict(dict); fills = defaultdict(list); nev = 0
for r in csv.DictReader(open(os.path.join(root, 'info.csv'))):
    style = r['style'].split('/'); g = GROUP.get(style[0], 'andere')
    try: ev = load(os.path.join(root, r['midi_filename']))
    except Exception: continue
    if not ev or r['time_signature'] != '4-4': continue
    if r['beat_type'] == 'fill':
        last = ev[-1][0]
        # Schlussschlag auf der folgenden Eins weglassen: den Crash setzt die App selbst
        if abs(last - round(last)) < .12 and round(last) % 1 == 0:
            cut = [e for e in ev if e[0] < round(last) - .12]
            if len(cut) >= 3: ev = cut
        end = int(-(-(ev[-1][0] + .05) // 1)); start = max(int(ev[0][0] // 1), end - 4)
        ev = [e for e in ev if e[0] >= start]
        if len(ev) < 3: continue
        L = (end - start) * 4; a = [L]
        for t, d, v in ev: a += [min(L * 24 * RES - 1, max(0, round((t - start) * 96 * RES))), d, v]
        fills[g].append(a); continue
    nb = int(-(-(ev[-1][0] + .05) // 4))                                 # auch der letzte, nicht ganz gefüllte Takt gehört zur Aufnahme
    tail = [e for e in ev if e[0] >= (nb - 1) * 4 - .12]
    if nb > 1 and all(e[0] < (nb - 1) * 4 + .5 for e in tail): nb -= 1; ev = [e for e in ev if e[0] < nb * 4 - .12]   # nur ein Schlussschlag auf der Eins: weglassen
    if nb < 4: continue
    bars = [[] for _ in range(nb)]
    for t, d, v in ev:
        p = round(t * 96 * RES); b = p // BAR
        if 0 <= b < nb: bars[b] += [p - b * BAR, d, v]
        elif b == nb and p - b * BAR < 12 * RES and nb: bars[nb - 1] += [BAR - 1, d, v]
    while bars and not bars[0]: bars.pop(0)
    while bars and not bars[-1]: bars.pop()
    # Schleife ohne Loch: ein letzter Takt, der vor Schlag 3,75 abbricht, und ein erster Takt, der erst nach Schlag 2,9 einsetzt (Auftakt), fallen weg
    if len(bars) > 4 and max(bars[-1][0::3]) < 264 * RES: bars.pop()
    if len(bars) > 4 and min(bars[0][0::3]) >= 180 * RES: bars.pop(0)
    if len(bars) < 4: continue
    gid = r['id'].replace('drummer', 'd').replace('/eval_session/', '-e').replace('/session', '-s').replace('/', '-')
    files[g][gid] = bars; nev += sum(len(b) for b in bars) // 3
    index.append([gid, g, style[0] + (' ' + style[1] if len(style) > 1 else ''), int(float(r['bpm'])), len(bars), int(r['drummer'].replace('drummer', ''))])

os.makedirs(out, exist_ok=True)
dump = lambda o, n: json.dump(o, open(os.path.join(out, n), 'w'), separators=(',', ':'))
for g, d in files.items(): dump(d, g + '.json')
dump({'voices': VOICES, 'res': RES, 'grooves': sorted(index, key=lambda e: (e[1], e[3], e[0]))}, 'index.json')
dump(fills, 'fills.json')
print(len(index), 'Grooves,', nev, 'Schläge,', sum(len(v) for v in fills.values()), 'Fills')
for n in sorted(os.listdir(out)): print(' ', n, os.path.getsize(os.path.join(out, n)) // 1024, 'KB')
