# Daten in diesem Ordner

Die Dateien in diesem Ordner sind eine umgewandelte Fassung des **Groove MIDI Dataset**, Version 1.0.0 (nur MIDI), © Google LLC, lizenziert unter der [Creative Commons Attribution 4.0 International License (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

Quelle: https://magenta.tensorflow.org/datasets/groove

Zitat: Jon Gillick, Adam Roberts, Jesse Engel, Douglas Eck, David Bamman: „Learning to Groove with Inverse Sequence Transformations", International Conference on Machine Learning (ICML), 2019.

## Änderungen gegenüber dem Original

Umgewandelt mit `tools/gmd_convert.py`:

- Enthalten sind nur Aufnahmen im 4/4-Takt: 409 Grooves (Kennzeichnung „beat", mindestens vier ganze Takte) und 646 Fills.
- Die MIDI-Dateien wurden in JSON umgeschrieben: je Takt eine Liste aus Position (in 1/384 Takt), Instrument und Anschlagstärke.
- Die Notennummern des Roland-Schlagzeugs wurden auf zehn Instrumente zusammengefasst (zum Beispiel Snare-Fell und Snare-Rand zu „Snare"); die getretene Hi-Hat ist um 40 % leiser eingetragen.
- Unvollständige Takte am Ende und leere Takte am Anfang wurden entfernt. Bei Fills wurde ein Schlussschlag auf der folgenden Eins entfernt.
- Tempoangabe, Stilbezeichnung und Drummer-Nummer stammen aus `info.csv`. Controller-Daten (Öffnungsgrad der Hi-Hat) und Audiodateien sind nicht enthalten.

Diese Daten stehen weiter unter CC BY 4.0. Der Programmcode des Jam-Drummers steht unter GPL-3.0-or-later.
