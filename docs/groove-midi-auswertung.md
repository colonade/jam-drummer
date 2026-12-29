# Auswertung des Groove MIDI Dataset für den Jam-Drummer

Stand: 29.12.2026. Diese Datei hält fest, welche Zahlen der Jam-Drummer aus echten Schlagzeug-Aufnahmen übernommen hat und woher sie stammen.

## Quelle und Lizenz

Groove MIDI Dataset, Version 1.0.0 (nur MIDI), Google LLC, Lizenz Creative Commons Attribution 4.0 International (CC BY 4.0).
Projektseite: https://magenta.tensorflow.org/datasets/groove

Zitat laut Projektseite: Jon Gillick, Adam Roberts, Jesse Engel, Douglas Eck, David Bamman: „Learning to Groove with Inverse Sequence Transformations", International Conference on Machine Learning (ICML), 2019.

Die hier genannten Kennzahlen sind aus dem Datensatz errechnet. Die Aufnahmen selbst liegen für die Ansicht „Echte Grooves" umgewandelt im Ordner `gmd/` (siehe `gmd/LIZENZ.md`). Das Skript `tools/gmd_stats.py` erzeugt sie neu: `python3 tools/gmd_stats.py <Ordner mit info.csv> ausgabe.json` (benötigt das Python-Paket `mido`).

## Was gezählt wurde

- 1150 Dateien insgesamt. Ausgewertet als Grooves: Dateien mit Kennzeichnung „beat", 4/4-Takt, mindestens 4 Takte lang und gerade gespielt (Zeitgeber und Bassdrum liegen näher am Sechzehntel- als am Triolenraster).
- Übersprungen: 44 triolisch (nicht im 16tel-Raster gezählt), 12 nicht 4/4, 82 kürzer als 4 Takte.
- Jeder Schlag wurde dem nächsten Sechzehntel zugeordnet. Ghost Note heißt hier: Snare-Schlag mit weniger als der halben Anschlagstärke des typischen Backbeats derselben Datei.
- Angegeben ist jeweils der Median über die Dateien, in Klammern der Bereich vom 10. bis zum 90. Perzentil.

Grenzen der Zählung:
- Die „beat"-Dateien sind längere Durchläufe und enthalten auch Abwandlungen und eingestreute Fills. Zusätzliche Snare-Schläge und der Synkopen-Index fallen deshalb höher aus als bei einem reinen Zwei-Takt-Groove.
- Alle Instrumente liegen im Mittel rund 10 ms vor dem Raster. Das ist vermutlich ein Versatz der Aufnahme, kein Vorauseilen der Drummer. Verwendet wurden deshalb nur die Abstände der Instrumente zueinander.
- Die Streuung von rund 20 ms je Instrument enthält neben der Spielweise auch Swing, Tempo-Schwankungen und falsch zugeordnete Schläge; sie überschätzt die reine Spielungenauigkeit.
- Zehn Drummer auf einem elektronischen Schlagzeug; die Stile sind ungleich vertreten (Rock 120 Dateien, Reggae 3).
- Der Synkopen-Index ist dieselbe eigene Umsetzung wie in der Messung der App und nur innerhalb dieser Datei vergleichbar.

## Schläge pro Takt in echten Grooves

| Kennzahl | Rock (120) | Pop (15) | Soul (28) | Funk (49) | Hip-Hop (29) | Latin (49) | alle |
|---|---|---|---|---|---|---|---|
| Bassdrum | 3.58 (2.2–5.61) | 2.53 (1.88–3.91) | 3.47 (2.0–5.23) | 4.13 (2.71–5.01) | 4.76 (2.95–6.67) | 5.27 (3.73–7.6) | 3.93 (2.0–6.05) |
| Snare (ohne Ghost Notes) | 2.89 (1.87–4.53) | 2.0 (1.73–2.63) | 2.1 (2.0–3.42) | 3.4 (2.0–4.62) | 2.32 (1.59–4.09) | 6.83 (2.98–14.51) | 3.03 (1.86–8.1) |
| Ghost Notes | 0.47 (0.0–3.25) | 1.06 (0.0–1.58) | 1.59 (0.0–4.25) | 3.2 (0.0–6.24) | 0.85 (0.0–4.63) | 0.65 (0.0–5.08) | 0.79 (0.0–4.68) |
| Hi-Hat und Ride | 7.32 (1.99–12.7) | 7.37 (6.03–8.48) | 8.33 (7.71–15.91) | 9.99 (6.54–15.83) | 10.25 (6.42–16.93) | 9.83 (3.94–13.49) | 8.23 (3.82–13.67) |
| davon offene Hi-Hat | 0.35 (0.0–1.46) | 0.13 (0.0–0.33) | 0.17 (0.0–1.38) | 0.94 (0.0–1.59) | 0.27 (0.0–3.77) | 0.07 (0.0–1.0) | 0.31 (0.0–1.63) |
| alle Schläge | 17.23 (12.84–22.33) | 13.39 (12.39–15.92) | 17.37 (12.98–25.35) | 21.4 (15.58–26.47) | 19.56 (14.48–27.61) | 27.1 (20.32–30.95) | 19.09 (12.98–28.51) |
| Synkopen-Index | 16.56 (7.69–24.07) | 12.47 (6.91–18.11) | 10.2 (5.2–22.02) | 23.94 (13.67–29.73) | 19.93 (10.02–23.75) | 19.95 (6.72–39.35) | 17.27 (7.24–28.21) |

Becken-Unterteilung (Zahl der Dateien mit überwiegend Vierteln / Achteln / Sechzehnteln): Rock 37/57/26; Pop 4/10/1; Soul 0/24/4; Funk 2/33/14; Hip-Hop 1/13/15; Latin 6/40/3.

Tempo und Dichte (alle geraden 4/4-Grooves):

| Tempo | Dateien | alle Schläge pro Takt | Becken pro Takt |
|---|---|---|---|
| <90 | 67 | 22.8 | 11.5 |
| 90-109 | 160 | 19.5 | 8.6 |
| 110-129 | 80 | 19.2 | 7.5 |
| 130-159 | 40 | 16.0 | 7.6 |
| 160+ | 18 | 11.9 | 3.7 |

## Vergleich mit dem Komplexitätsregler der App (Teil A, Energie normal)

| Stil | Stufe | Bassdrum | Ghost Notes | Becken | alle Schläge | Synkopen-Index |
|---|---|---|---|---|---|---|
| Rock App | 1 | 2.0 | 0.0 | 4.0 | 8.0 | 5.0 |
| Rock App | 2 | 2.0 | 0.0 | 8.0 | 12.0 | 5.0 |
| Rock App | 3 | 3.0 | 0.0 | 10.0 | 15.0 | 6.6 |
| Rock App | 4 | 3.1 | 0.8 | 10.0 | 15.9 | 6.7 |
| Rock App | 5 | 4.1 | 1.5 | 9.1 | 17.1 | 9.6 |
| **Rock echt** | Median (10.–90.) | 3.58 (2.2–5.61) | 0.47 (0.0–3.25) | 7.32 (1.99–12.7) | 17.23 (12.84–22.33) | 16.56 (7.69–24.07) |
| Funk App | 1 | 3.0 | 0.0 | 4.0 | 9.0 | 17.0 |
| Funk App | 2 | 3.0 | 0.0 | 8.0 | 13.0 | 17.0 |
| Funk App | 3 | 4.0 | 0.0 | 12.0 | 18.0 | 23.0 |
| Funk App | 4 | 4.1 | 1.6 | 16.0 | 23.6 | 23.2 |
| Funk App | 5 | 5.0 | 3.0 | 14.0 | 24.4 | 28.7 |
| **Funk echt** | Median (10.–90.) | 4.13 (2.71–5.01) | 3.2 (0.0–6.24) | 9.99 (6.54–15.83) | 21.4 (15.58–26.47) | 23.94 (13.67–29.73) |
| Soul App | 1 | 2.0 | 0.0 | 4.0 | 10.0 | 2.0 |
| Soul App | 2 | 2.0 | 0.0 | 8.0 | 14.0 | 2.0 |
| Soul App | 3 | 3.0 | 0.0 | 10.0 | 17.0 | 3.5 |
| Soul App | 4 | 3.1 | 0.0 | 10.0 | 17.1 | 3.6 |
| Soul App | 5 | 4.0 | 0.0 | 10.0 | 18.1 | 5.0 |
| **Soul echt** | Median (10.–90.) | 3.47 (2.0–5.23) | 1.59 (0.0–4.25) | 8.33 (7.71–15.91) | 17.37 (12.98–25.35) | 10.2 (5.2–22.02) |

Lesart:
- **Funk** deckt der Regler gut ab: Stufe 3 bis 5 liegen bei Bassdrum, Becken, Gesamtdichte und Synkopen-Index im Bereich der echten Funk-Grooves; Stufe 5 erreicht bei den Ghost Notes knapp den Median.
- **Rock** liegt unter den echten Grooves: Stufe 5 entspricht bei Bassdrum und Gesamtdichte etwa dem Median, bei den Ghost Notes liegt sie darüber, beim Synkopen-Index bleibt die App deutlich darunter. Echte Rock-Durchläufe enthalten mehr Bassdrum-Schläge abseits der Zählzeiten und zusätzliche Snare-Schläge; ein Teil davon sind eingestreute Fills.
- Das ist gewollt so belassen: Die Bassdrum-Figur soll für den Bass vorhersehbar bleiben.

## Anschlagstärken

| Kennzahl | echte Grooves, alle (Median, 10.–90.) | App vorher | App jetzt |
|---|---|---|---|
| Becken auf dem „und“ relativ zur Zählzeit | 0.84 (0.5–1.52) | 0,72 | 0,83 |
| Becken auf Sechzehnteln relativ zur Zählzeit | 0.76 (0.42–1.08) | 0,58 | 0,75 |
| Bassdrum abseits der Zählzeit relativ zur Zählzeit | 0.83 (0.61–1.02) | 0,88 (Zusätze 0,80) | 0,83 (Zusätze 0,78) |
| Ghost Note relativ zum Backbeat | 0.29 (0.17–0.38) | 0,39–0,59 | 0,25–0,37 |
| Backbeat, Anschlagstärke | 113.77 (51.2–126.71) | 118 | 118 |

Fills (647 Dateien): Länge 3.7 (2.25–7.34) Viertel, 4.34 (2.98–6.49) Schläge pro Viertel, Anteil Snare 0.43 (0.14–0.71), Toms 0.28 (0.0–0.53), Bassdrum 0.1 (0.0–0.26); mittlere Anschlagstärke im ersten Drittel 68.5 (41.78–96.5), im letzten Drittel 89.0 (59.09–115.18). Die App lässt ihre Fills jetzt etwas leiser beginnen (74 statt 80) und weiter anschwellen.

## Timing

| Instrument | Abstand zur Hi-Hat auf der Zählzeit in ms (Median der Datei-Mittelwerte) | App jetzt |
|---|---|---|
| Bassdrum | +2.7 | +3 |
| Snare | +5.0 | +5 |
| Ghost Note | +10.3 | +10 |
| Becken auf dem „und“ | -1.2 | 0 |
| Becken auf Sechzehnteln | +13.0 | +4 |

Streuung innerhalb einer Datei (Median): Bassdrum 23.38 ms, Snare 21.44 ms, Becken auf der Zählzeit 18.81 ms. Wegen der oben genannten Grenzen übernimmt die App diese Werte nicht voll: Die Einstellung „Timing" unter „Groove" bietet „exakt auf dem Raster" (kein Versatz, keine Streuung), „leicht menschlich" (Versatz wie oben, 3 ms Streuung je Schlag, 4 ms langsame Drift; Vorgabe) und „menschlich" (7 ms und 9 ms). Beim Becken auf Sechzehnteln steckt im gemessenen Abstand auch Swing; die App nimmt deshalb nur 4 ms.

Swing der Sechzehntel (Lage der ungeraden Sechzehntel, 50 % = gerade, 67 % = Triole): Median 49.51 %, 10.–90. Perzentil 44.19–62.32 %.

## Was die App daraus übernommen hat

1. Lautstärke-Verhältnisse von Becken, Bassdrum und Ghost Notes wie in der Tabelle oben.
2. Versatz je Instrument und die Einstellung „Timing".
3. Funk: durchgehende Sechzehntel auf dem Becken erst ab Komplexität 4 (in den echten Funk-Grooves überwiegen Achtel); Stufe 3 spielt Achtel mit einzelnen Vorschlägen.
4. Über Tempo 135 keine Sechzehntel auf dem Becken mehr (echte Grooves werden mit steigendem Tempo dünner).
5. Etwas mehr Ghost Notes auf den Stufen 4 und 5.
6. Fills beginnen leiser.

Die erzeugten Stile spielen weiter eigene Figuren. Die aufgezeichneten Grooves selbst lassen sich seit dem 29.12.2026 in der Ansicht „Echte Grooves" auswählen und abspielen.
