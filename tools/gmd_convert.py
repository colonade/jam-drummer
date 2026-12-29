#!/usr/bin/env python3
# Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
"""Wandelt das Groove MIDI Dataset (Google LLC, CC BY 4.0) in kompakte JSON-Dateien für den Jam-Drummer um.
Aufruf: python3 tools/gmd_convert.py <Ordner mit info.csv> gmd/
Grooves: Kennzeichnung "beat", 4/4, mindestens 4 ganze Takte. Je Takt eine flache Liste [Position, Instrument, Anschlag, ...],
Position in 1/384 Takt (24 je Sechzehntel), Instrument als Index in VOICES. Fills: [Länge in Sechzehnteln, Position, Instrument, Anschlag, ...]."""
import sys, csv, json, os
from collections import defaultdict
import mido

root, out = sys.argv[1], sys.argv[2]
VOICES = ['kick', 'snare', 'stick', 'hat', 'ohat', 'ride', 'crash', 'tom1', 'tom2', 'tom3']
MAP = {36: 0, 38: 1, 40: 1, 37: 2, 42: 3, 22: 3, 44: 3, 46: 4, 26: 4, 51: 5, 59: 5, 53: 5, 49: 6, 55: 6, 57: 6, 52: 6, 48: 7, 50: 7, 45: 8, 47: 8, 43: 9, 58: 9}
GROUP = {'rock': 'rock', 'punk': 'rock', 'pop': 'pop', 'funk': 'funk', 'soul': 'soul', 'hiphop': 'hiphop', 'reggae': 'reggae', 'latin': 'latin', 'afrocuban': 'latin',
         'blues': 'blues', 'jazz': 'jazz', 'neworleans': 'neworleans', 'country': 'andere', 'dance': 'andere', 'gospel': 'andere', 'afrobeat': 'afrobeat',
         'highlife': 'afrobeat', 'middleeastern': 'andere'}

def load(path):
    m = mido.MidiFile(path); tpb = m.ticks_per_beat; ev = []
    for tr in m.tracks:
        t = 0
        for msg in tr:
            t += msg.time
            if msg.type == 'note_on' and msg.velocity > 0 and msg.note in MAP:
                v = msg.velocity if msg.note != 44 else max(1, round(msg.velocity * .6))     # getretene Hi-Hat leiser
                ev.append((t / tpb, MAP[msg.note], v))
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
        for t, d, v in ev: a += [min(L * 24 - 1, max(0, round((t - start) * 96))), d, v]
        fills[g].append(a); continue
    nb = int(ev[-1][0] // 4)
    if nb < 4: continue
    bars = [[] for _ in range(nb)]
    for t, d, v in ev:
        p = round(t * 96); b = p // 384
        if 0 <= b < nb: bars[b] += [p - b * 384, d, v]
    while bars and not bars[0]: bars.pop(0)
    while bars and not bars[-1]: bars.pop()
    if len(bars) < 4: continue
    gid = r['id'].replace('drummer', 'd').replace('/eval_session/', '-e').replace('/session', '-s').replace('/', '-')
    files[g][gid] = bars; nev += sum(len(b) for b in bars) // 3
    index.append([gid, g, style[0] + (' ' + style[1] if len(style) > 1 else ''), int(float(r['bpm'])), len(bars), int(r['drummer'].replace('drummer', ''))])

os.makedirs(out, exist_ok=True)
dump = lambda o, n: json.dump(o, open(os.path.join(out, n), 'w'), separators=(',', ':'))
for g, d in files.items(): dump(d, g + '.json')
dump({'voices': VOICES, 'grooves': sorted(index, key=lambda e: (e[1], e[3], e[0]))}, 'index.json')
dump(fills, 'fills.json')
print(len(index), 'Grooves,', nev, 'Schläge,', sum(len(v) for v in fills.values()), 'Fills')
for n in sorted(os.listdir(out)): print(' ', n, os.path.getsize(os.path.join(out, n)) // 1024, 'KB')
