# Erweitertes Drum-Set an der Alesis SR18

Die Aufnahmen der Ansicht „Echte Grooves“ unterscheiden 23 Spielweisen. Die SR18 kann sie alle auf eigenen Pads spielen, wenn ein Drum-Set neben den zwölf Drums-Pads auch die zwölf Percussion-Pads belegt. Die App schickt dann jede Spielweise auf die Werksnote des passenden Pads. Eingeschaltet wird das unter „Einrichten“ mit dem Haken „Erweitertes Drum-Set mit 24 Klängen nutzen“.

Die Klangnamen sind Vorschläge nach der Klangliste von Alesis und nicht angehört; wähle am Gerät nach Gehör. Für Tom-Ränder, Ride-Kante und die Unterscheidung Fläche/Kante hat die SR18 keine eigenen Klänge. Dort hilft ein ähnlicher Klang oder derselbe Klang ein zweites Mal, mit leicht anderer Stimmung oder Lautstärke.

## Einstellungen im System Setup

| Seite | Einstellung | Wert |
|---|---|---|
| 1 MIDI CH | Drums und Perc | derselbe Kanal wie in der App; Bass auf einem anderen |
| 2 DRUM IN, PERC IN | Notenempfang | ON V1 |
| 2 BASS IN | Notenempfang | OFF |
| 4 NOTE | Pad-Noten | Werksnoten lassen (siehe Tabelle) |
| 8 PRG CHNG | Programmwechsel | ON, wenn die App das Drum-Set wählen soll |
| 10 NOTE MAP | Notenzuordnung | NORMAL |
| 11 SET MODE | Set-Bindung | MANUAL |

## Belegung

| Pad | Note | Spielweise | Klangvorschlag | ASN MODE |
|---|---|---|---|---|
| Drums 1 | 36 | Bassdrum | akustische Bassdrum | Single |
| Drums 2 | 38 | Snare Fell | RatlSnr1, FullSnr, SolidSnr | Multi |
| Drums 3 | 37 | Sidestick | AmbStik1/2, GoodStik, RoomStik | Single |
| Drums 4 | 42 | Hi-Hat zu, Fläche | ClHat01–10, AmbHatCl, RmHatCl | Gruppe 1 |
| Drums 5 | 44 | Hi-Hat getreten | PedalHat, FootHat | Gruppe 1 |
| Drums 6 | 46 | Hi-Hat offen, Fläche | OpHat1–6, OAmbHat1 | Gruppe 1 |
| Drums 7 | 48 | Hi-Hat zu, Kante | HvyHatCl oder zweite, kräftigere ClHat | Gruppe 1 |
| Drums 8 | 47 | Hi-Hat halb offen | MidHat1–6, MedHat, RmHatMd1/2 | Gruppe 1 |
| Drums 9 | 41 | Hi-Hat offen, Kante | zweite, längere OpHat | Gruppe 1 |
| Drums 10 | 49 | Crash 1 | 16CrshMF, CrashPP | Multi |
| Drums 11 | 51 | Ride Fläche | 20Ride1–4, AmbRide1 | Multi |
| Drums 12 | 53 | Ride Glocke | 20RdBel1–5, BellRide | Multi |
| Perc 1 | 60 | Snare Rand (Rimshot) | RimShot1/2, AmbRim1/2 | Multi |
| Perc 2 | 61 | Tom hoch | AmbTomH1, RoomTomH | Single |
| Perc 3 | 63 | Tom hoch Rand | Rim-Klang, hoch gestimmt, oder dasselbe Tom | Single |
| Perc 4 | 64 | Tom mittel | AmbTomM1, RoomTomM | Single |
| Perc 5 | 62 | Tom mittel Rand | wie oben, tiefer | Single |
| Perc 6 | 75 | Standtom | AmbTomL1, RoomTomL | Single |
| Perc 7 | 67 | Standtom Rand | wie oben, noch tiefer | Single |
| Perc 8 | 68 | Crash 1 Kante | 16Crash1–4 | Multi |
| Perc 9 | 65 | Crash 2 | 17CrshMF | Multi |
| Perc 10 | 66 | Crash 2 Kante | 18Crash1–4 | Multi |
| Perc 11 | 69 | Ride Kante | SizlCym oder dunkles Crash | Multi |
| Perc 12 | 80 | frei |  |  |

Alle sechs Hi-Hat-Pads liegen auf der Drums-Ebene und in derselben Gruppe, damit ein Schlag den vorigen abschneidet. Danach das Set auf einem Benutzer-Platz speichern (SAVE/COPY halten, dann REC). Ein Werksreset löscht Benutzer-Sets, deshalb die Belegung notieren.

## Drum-Set von der App aus wählen

Mit dem Haken „Drum-Set an der SR18 von hier aus wählen“ sendet die App Bank Select (Controller 0 = 0, Controller 32 = 1 für Benutzer-Sets, 0 für Werks-Sets) und danach den Programmwechsel mit der Set-Nummer 0–99. Gesendet wird beim Verbinden, beim Ändern der Nummer und mit „Jetzt senden“, aber nicht, während ein Groove läuft.

## Noch am Gerät zu prüfen

- ob der Programmwechsel das gewünschte Benutzer-Set trifft und wie der Wechsel klingt
- ob leise Anschläge (Ghost Notes) hörbar leiser sind
- ob die Hi-Hat-Gruppe sauber abschneidet

Hintergrund: Handbuch der SR18 (System Setup, Seiten 1–11) und die Klangliste von Alesis.

## Multi-Drumset-Modus testen

Unter „Einrichten“ gibt es das Feld „Multi-Drumset-Modus testen“ mit 120 Tasten für die Noten 0 bis 119. Mit NOTE MAP auf MULTI-DRUMSET liegt laut Handbuch jedes Benutzer-Set einer Zehnergruppe auf zwölf Noten: Note = 12 × Endziffer des Sets + Pad − 1. Zu klären ist am Gerät, ob die Percussion-Pads mitspielen, ob sich Hi-Hats über Set-Grenzen abschneiden und welche Zehnergruppe gilt.
