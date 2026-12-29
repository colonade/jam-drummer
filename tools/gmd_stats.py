#!/usr/bin/env python3
# Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
"""Auswertung des Groove MIDI Dataset (Magenta, CC BY 4.0) für den Jam-Drummer.
Aufruf: python3 -I gmd_stats.py <Ordner mit info.csv> <Ausgabe.json>
Zählt für 4/4-Grooves je Stilgruppe: Schläge pro Takt je Instrument, Anschlagstärken nach Position,
Abweichung vom Raster in Millisekunden, Swing, Synkopen-Index, und für Fills Länge und Dichte."""
import sys, csv, json, os, statistics as st
from collections import defaultdict
import mido

root, outpath = sys.argv[1], sys.argv[2]
KICK = {36}; SNARE = {38, 40}; STICK = {37}
HAT = {42, 22, 44}; OHAT = {46, 26}; RIDE = {51, 59, 53}; CRASH = {49, 55, 57, 52}
TOM = {48, 50, 45, 47, 43, 58}
def inst(n):
    if n in KICK: return 'kick'
    if n in SNARE: return 'snare'
    if n in STICK: return 'stick'
    if n in HAT: return 'hat'
    if n in OHAT: return 'ohat'
    if n in RIDE: return 'ride'
    if n in CRASH: return 'crash'
    if n in TOM: return 'tom'
    return None

GROUP = {'rock': 'rock', 'punk': 'rock', 'pop': 'pop', 'funk': 'funk', 'soul': 'soul', 'hiphop': 'hiphop', 'reggae': 'reggae',
         'latin': 'latin', 'afrocuban': 'latin', 'blues': 'blues', 'jazz': 'jazz', 'neworleans': 'neworleans', 'country': 'country',
         'dance': 'dance', 'gospel': 'gospel', 'afrobeat': 'afrobeat', 'highlife': 'afrobeat', 'middleeastern': 'other'}

def load(path):
    m = mido.MidiFile(path); tpb = m.ticks_per_beat; ev = []
    for tr in m.tracks:
        t = 0
        for msg in tr:
            t += msg.time
            if msg.type == 'note_on' and msg.velocity > 0:
                i = inst(msg.note)
                if i: ev.append((t / tpb, i, msg.velocity))   # Zeit in Vierteln
    ev.sort(); return ev

W16 = lambda s: 0 if s == 0 else -1 if s % 4 == 0 else -2 if s % 2 == 0 else -3
def witek(K, S):
    n = len(K); tot = 0
    for i in range(n):
        for X, O, own in ((K, S, 2), (S, K, 1)):
            if not X[i]: continue
            w = W16(i % 16); j = i + 1
            while W16(j % 16) < w: j += 1
            jj = j % n
            if X[jj]: continue
            tot += (W16(jj % 16) - w) + (own if O[jj] else 5)
    return tot / (n / 16)

def pct(a, p):
    a = sorted(a)
    if not a: return None
    k = (len(a) - 1) * p; f = int(k); c = min(f + 1, len(a) - 1)
    return a[f] + (a[c] - a[f]) * (k - f)
def summ(a, r=2):
    a = [x for x in a if x is not None]
    if not a: return None
    return {'n': len(a), 'p10': round(pct(a, .1), r), 'p25': round(pct(a, .25), r), 'median': round(pct(a, .5), r), 'p75': round(pct(a, .75), r), 'p90': round(pct(a, .9), r)}

per = defaultdict(lambda: defaultdict(list))      # Gruppe → Kennzahl → Werte je Datei
fills = defaultdict(list); skipped = defaultdict(int); nfiles = defaultdict(int)
tempo_dens = []
rows = list(csv.DictReader(open(os.path.join(root, 'info.csv'))))
for r in rows:
    g = GROUP.get(r['style'].split('/')[0], 'other'); bpm = float(r['bpm'])
    try: ev = load(os.path.join(root, r['midi_filename']))
    except Exception as e: skipped['unlesbar'] += 1; continue
    if not ev: skipped['leer'] += 1; continue
    if r['beat_type'] == 'fill':
        dur = ev[-1][0] - ev[0][0]
        fills['beats'].append(dur + .25); fills['notes'].append(len(ev))
        fills['per_beat'].append(len(ev) / max(dur + .25, .5))
        c = defaultdict(int)
        for _, i, _ in ev: c[i] += 1
        for k in ('snare', 'tom', 'kick', 'crash', 'hat', 'ride', 'ohat'): fills['share_' + k].append(c[k] / len(ev))
        fills['vel_first'].append(st.mean(v for _, _, v in ev[:max(1, len(ev) // 3)])); fills['vel_last'].append(st.mean(v for _, _, v in ev[-max(1, len(ev) // 3):]))
        continue
    if r['time_signature'] != '4-4': skipped['nicht 4/4'] += 1; continue
    nb = int(ev[-1][0] // 4)                                   # ganze Takte
    if nb < 4: skipped['kürzer als 4 Takte'] += 1; continue
    ms = 60000 / bpm                                           # Millisekunden pro Viertel
    # Gerade oder triolisch? Abstand zum Sechzehntel- und zum Triolenraster vergleichen (nur Zeitgeber und Bassdrum)
    def dev(div):
        d = [abs(t * div - round(t * div)) / div for t, i, _ in ev if i in ('hat', 'ride', 'kick', 'ohat')]
        return st.mean(d) if d else 9
    d16, d12 = dev(4), dev(3)
    feel = 'gerade' if d16 <= d12 else 'triolisch'
    per[g]['anteil_triolisch'].append(1 if feel == 'triolisch' else 0)
    if feel != 'gerade': skipped['triolisch (nicht im 16tel-Raster gezählt)'] += 1; continue
    nfiles[g] += 1
    n = nb * 16; K = [False] * n; S = [False] * n
    cnt = defaultdict(int); velpos = defaultdict(list); offs = defaultdict(list); hatsteps = set()
    back = [v for t, i, v in ev if i == 'snare' and round(t * 4) % 8 == 4 and abs(t * 4 - round(t * 4)) < .35]
    ref = st.median(back) if len(back) >= 4 else None           # typische Backbeat-Stärke dieser Datei
    for t, i, v in ev:
        s = round(t * 4)
        if s >= n: continue
        off = (t * 4 - s) / 4 * ms; p = s % 16
        cls = 'beat' if p % 4 == 0 else 'and' if p % 2 == 0 else '16'
        if i == 'kick':
            cnt['kick'] += 1; K[s] = True; velpos['kick_' + cls].append(v); offs['kick'].append(off)
        elif i in ('snare', 'stick'):
            ghost = ref is not None and i == 'snare' and v < .5 * ref
            if ghost: cnt['ghost'] += 1; velpos['ghost'].append(v); offs['ghost'].append(off)
            else:
                cnt['snare'] += 1; S[s] = True; offs['snare'].append(off)
                if p in (4, 12): velpos['backbeat'].append(v)
                else: cnt['snare_extra'] += 1
        elif i in ('hat', 'ohat', 'ride'):
            cnt['cym'] += 1; hatsteps.add(s); velpos['cym_' + cls].append(v); offs['cym_' + cls].append(off)
            if i == 'ohat': cnt['ohat'] += 1
        elif i == 'tom': cnt['tom'] += 1; S[s] = True
        elif i == 'crash': cnt['crash'] += 1
    P = per[g]
    for k in ('kick', 'snare', 'snare_extra', 'ghost', 'cym', 'ohat', 'tom', 'crash'): P[k + '_pro_takt'].append(cnt[k] / nb)
    tot = sum(cnt[k] for k in ('kick', 'snare', 'ghost', 'cym', 'tom', 'crash')); P['schlaege_pro_takt'].append(tot / nb)
    tempo_dens.append((bpm, tot / nb, cnt['cym'] / nb, g))
    P['synkopen_index'].append(witek(K, S)); P['bpm'].append(bpm)
    sub = [0, 0, 0]
    for s in hatsteps: sub[0 if s % 4 == 0 else 1 if s % 2 == 0 else 2] += 1
    P['becken_16tel_anteil'].append(sub[2] / max(1, len(hatsteps)))
    P['becken_unterteilung'].append(16 if sub[2] / nb >= 4 else 8 if sub[1] / nb >= 2 else 4)
    m = lambda k: st.mean(velpos[k]) if len(velpos[k]) >= 4 else None
    cb = m('cym_beat')
    if cb:
        P['vel_becken_zaehlzeit'].append(cb)
        if m('cym_and'): P['vel_becken_und_rel'].append(m('cym_and') / cb)
        if m('cym_16'): P['vel_becken_16_rel'].append(m('cym_16') / cb)
    kb = m('kick_beat')
    if kb:
        P['vel_kick_zaehlzeit'].append(kb)
        off_k = velpos['kick_and'] + velpos['kick_16']
        if len(off_k) >= 4: P['vel_kick_offbeat_rel'].append(st.mean(off_k) / kb)
    if m('backbeat'):
        P['vel_backbeat'].append(m('backbeat'))
        if m('ghost'): P['vel_ghost_rel'].append(m('ghost') / m('backbeat'))
    for k, name in (('kick', 'kick'), ('snare', 'snare'), ('ghost', 'ghost'), ('cym_beat', 'becken_zaehlzeit'), ('cym_and', 'becken_und'), ('cym_16', 'becken_16')):
        if len(offs[k]) >= 8:
            P['versatz_ms_' + name].append(st.mean(offs[k])); P['streuung_ms_' + name].append(st.pstdev(offs[k]))
    # Swing der Sechzehntel: Lage der ungeraden Sechzehntel zwischen ihren Achteln (50 % = gerade, 67 % = Triole)
    sw = [(.5 + (t * 4 - round(t * 4)) / 2) for t, i, _ in ev if i in ('hat', 'ride') and round(t * 4) % 2 == 1]
    if len(sw) >= 16: P['swing_16tel_prozent'].append(100 * st.mean(sw))

out = {'dateien_gesamt': len(rows), 'uebersprungen': dict(skipped), 'gezaehlte_grooves_je_gruppe': dict(nfiles), 'gruppen': {}, 'fills': {k: summ(v) for k, v in fills.items()}}
for g, P in per.items():
    out['gruppen'][g] = {k: (round(st.mean(v), 3) if k in ('anteil_triolisch',) else
                              {str(x): P[k].count(x) for x in (4, 8, 16)} if k == 'becken_unterteilung' else summ(v)) for k, v in P.items()}
# alle geraden 4/4-Grooves zusammen
allp = defaultdict(list)
for P in per.values():
    for k, v in P.items():
        if k not in ('anteil_triolisch', 'becken_unterteilung'): allp[k] += v
out['alle'] = {k: summ(v) for k, v in allp.items()}
# Tempo gegen Dichte
bands = defaultdict(list)
for bpm, d, c, g in tempo_dens: bands['<90' if bpm < 90 else '90-109' if bpm < 110 else '110-129' if bpm < 130 else '130-159' if bpm < 160 else '160+'].append((d, c))
out['tempo_gegen_dichte'] = {k: {'n': len(v), 'schlaege_pro_takt_median': round(st.median(x[0] for x in v), 1), 'becken_pro_takt_median': round(st.median(x[1] for x in v), 1)} for k, v in bands.items()}
json.dump(out, open(outpath, 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: out[k] for k in ('dateien_gesamt', 'uebersprungen', 'gezaehlte_grooves_je_gruppe', 'tempo_gegen_dichte')}, ensure_ascii=False, indent=1))
