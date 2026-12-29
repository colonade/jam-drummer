#!/usr/bin/env python3
# Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
"""Baut die eingebauten Schlagzeug-Sets des Jam-Drummers aus frei verfügbaren Aufnahmen (CC0, Karoryfer Samples).
Aufruf: python3 tools/kit_build.py <Ordner mit den geklonten Quellen> kits/
Quellen (jeweils mit: git clone --filter=blob:none --no-checkout https://github.com/sfzinstruments/<Name>):
  karoryfer.big-rusty-drums, karoryfer.unruly-drums
Je Spielweise werden drei Anschlagstufen (leise, mittel, laut) der ersten Aufnahme genommen, mehrere Mikrofone gemischt,
auf Mono gebracht, vorn beschnitten, gekürzt, ausgeblendet, auf gleichen Spitzenpegel gebracht und als Ogg Vorbis gespeichert.
Ergebnis: <id>.bin (alle Klänge hintereinander) und <id>.json (Name, Quelle, je Spielweise die Anschlagstufen, je Stufe eine oder mehrere Aufnahmen als [Anfang, Länge])."""
import sys, os, re, json, subprocess, collections, tempfile
src, out = sys.argv[1], sys.argv[2]
LEN = {'kick': .9, 'snare': 1.1, 'rim': 1.2, 'stick': .6, 'hat': .5, 'hatE': .6, 'phat': .5, 'hhat': 1.0, 'ohat': 1.8, 'ohatE': 2.0, 'ride': 2.6, 'bell': 2.6, 'rideE': 3.0,
       'crash': 3.6, 'crashE': 3.6, 'crash2': 3.6, 'crash2E': 3.6, 'tom1': 1.3, 'tom2': 1.5, 'tom3': 1.9, 'tom1r': .5, 'tom2r': .5, 'tom3r': .5}
KITS = {
 'rock': dict(name='Rock (Big Rusty Drums)', repo='karoryfer.big-rusty-drums', quelle='Big Rusty Drums, Karoryfer Samples, CC0',
   v=dict(kick='k', snare='sn_center', rim='sn_rims', stick='sn_ss', hat='ht_cl', hatE='ht_cl_s', phat='ht_chik', hhat='ht_ho', ohat='ht_open', ride='rd', bell='rd_bl', rideE='rd_ed',
          ohatE='ht_open', crash='cr', crashE='cr', crash2='crs', crash2E='crs', tom1='t14', tom2='t15', tom3='t18', tom1r='t14_rc', tom2r='t15_rc', tom3r='t18_rc')),
 'trocken': dict(name='Trocken (Unruly Drums)', repo='karoryfer.unruly-drums', quelle='Unruly Drums, Karoryfer Samples, CC0',
   v=dict(kick='kick_clean', snare='s14_center', rim='s14_rimshot', stick='s14_sstick', hat='hh_closed_tip', hatE='hh_closed_shank', phat='hh_footchik', hhat='hh_half_tip', ohat='hh_open_tip',
          ohatE='hh_open_shank', ride='ride_bow', bell='ride_bell', rideE='ride_edge', crash='cr_edge', crashE='cr_edge', crash2='ride_edge', crash2E='ride_edge', tom1='s13_tom_clean', tom2='s14_tom_clean', tom3='s22_tom_clean',
          tom1r='s13_rctip', tom2r='s14_rctip', tom3r='s22_rctip')),
 'besen': dict(name='Besen (Unruly Drums)', repo='karoryfer.unruly-drums', quelle='Unruly Drums, Karoryfer Samples, CC0',
   v=dict(kick='kick_clean', snare='s14_b_center', rim='s14_b_rimshot', stick='s14_sstick', hat='hh_closed_brush', hatE='hh_tight_brush', phat='hh_footchik', hhat='hh_half_brush', ohat='hh_open_brush',
          ohatE='hh_loose_brush', ride='ride_brush', bell='ride_bell', rideE='ride_edge', crash='cr_brush', crashE='cr_brush', crash2='cr_bow', crash2E='cr_bow',
          tom1='s13_b_center', tom2='s22_b_center', tom3='s22_b_edge', tom1r='s13_rctip', tom2r='s14_rctip', tom3r='s22_rctip')),
}
RR = {'snare': 4, 'rim': 2, 'hat': 3, 'hatE': 3, 'phat': 2, 'kick': 2, 'tom1': 2, 'tom2': 2, 'tom3': 2, 'ride': 2}   # mehrere Aufnahmen desselben Schlags, damit Wirbel nicht nach Maschine klingen
NL = {'snare': 5, 'hat': 4, 'hatE': 4}                                                                              # Anschlagstufen (sonst 3)
MIC = {'cl': 1.0, 'oh': .7}      # Mischung, wenn eine Aufnahme mit mehreren Mikrofonen vorliegt
def run(*a, **k): return subprocess.run(a, check=True, capture_output=True, **k)
for kid, K in KITS.items():
    if len(sys.argv) > 3 and kid not in sys.argv[3:]: continue
    repo = os.path.join(src, K['repo'])
    tree = run('git', '-C', repo, 'ls-tree', '-r', '--name-only', 'HEAD').stdout.decode().split('\n')
    plan = {}
    for voice, base in K['v'].items():
        rx = re.compile(r'(^|/)' + re.escape(base) + r'_vl(\d+)_rr(\d+)\.(flac|wav)$'); by = collections.defaultdict(lambda: collections.defaultdict(list))
        for p in tree:
            m = rx.search(p)
            if m and '/wet' not in p: by[int(m.group(2))][int(m.group(3))].append(p)
        if not by: sys.exit(f'{kid}: keine Aufnahme für {voice} ({base})')
        vls = sorted(by); n = len(vls); k = NL.get(voice, 3)
        pick = sorted({vls[min(n - 1, max(0, round(n * (.2 + .72 * i / (k - 1))) - 1))] for i in range(k)})
        plan[voice] = [[by[v][r] for r in sorted(by[v])[:RR.get(voice, 1)]] for v in pick]
    need = sorted({p for ls in plan.values() for l in ls for r in l for p in r})
    with tempfile.NamedTemporaryFile('w', delete=False) as f: f.write('\n'.join(need))
    run('git', '-C', repo, 'checkout', 'HEAD', '--pathspec-from-file=' + f.name)
    blob = bytearray(); idx = {}; done = {}
    for voice, layers in plan.items():
        idx[voice] = []
        for rrs in layers:
          lay = []; idx[voice].append(lay)
          for files in rrs:
            key = (tuple(files), LEN[voice])
            if key in done: lay.append(done[key]); continue       # derselbe Klang für zwei Spielweisen: nur einmal ablegen
            ins = []; w = []
            for p in files:
                ins += ['-i', os.path.join(repo, p)]; mic = os.path.basename(os.path.dirname(p)); w.append(MIC.get(mic, 1.0))
            L = LEN[voice]
            # Stereo oder Mono auf Mono; Stille vorn weg; kürzen; ausblenden; Spitzenpegel angleichen
            def render(thr):
                trim = f'silenceremove=start_periods=1:start_threshold={thr}dB:start_silence=0.002,' if thr else ''
                fc = ''.join(f'[{i}:a]aformat=channel_layouts=mono,volume={w[i]}[m{i}];' for i in range(len(files))) + ''.join(f'[m{i}]' for i in range(len(files))) + \
                     f'amix=inputs={len(files)}:normalize=0,{trim}atrim=0:{L},afade=t=out:st={L*.7:.3f}:d={L*.3:.3f}[a]'
                tmp = tempfile.mktemp(suffix='.wav'); run('ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', fc, '-map', '[a]', '-ar', '44100', tmp)
                vd = subprocess.run(['ffmpeg', '-v', 'info', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True).stderr.decode()
                return tmp, re.search(r'max_volume: (-?[\d.]+) dB', vd)
            lead = ()
            if voice == 'phat':                                            # getretene Hi-Hat: Pedalgeräusch vor dem eigentlichen Klang wegschneiden
                t0, m0 = render(0); os.remove(t0); lead = (round(float(m0.group(1)) - 16),) if m0 else ()
            for thr in lead + (-48, -62, 0):                                     # sehr leise Aufnahmen: Schwelle senken, notfalls nicht beschneiden
                tmp, m = render(thr)
                if m: break
                os.remove(tmp)
            peak = float(m.group(1)); og = tempfile.mktemp(suffix='.ogg')
            run('ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', f'volume={-1.5 - peak:.2f}dB', '-c:a', 'libvorbis', '-q:a', '4', og)
            b = open(og, 'rb').read(); done[key] = [len(blob), len(b)]; lay.append(done[key]); blob += b; os.remove(tmp); os.remove(og)
    open(os.path.join(out, kid + '.bin'), 'wb').write(blob)
    json.dump({'name': K['name'], 'quelle': K['quelle'], 'voices': idx}, open(os.path.join(out, kid + '.json'), 'w'), separators=(',', ':'))
    print(kid, len(idx), 'Spielweisen,', len(blob) // 1024, 'KB')
