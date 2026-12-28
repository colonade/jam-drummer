# Jam-Drummer

Eine kleine Web-App als Drummer-Ersatz zum Jammen. Sie erzeugt Drum-Grooves, die sich von Takt zu Takt leicht verändern, und schickt sie per Web-MIDI an einen Drumcomputer oder ein anderes MIDI-Gerät (entwickelt mit einer Alesis SR18). Fills, Teilwechsel und Schluss löst man per Taste oder Fußpedal aus.

Die App ist eine einzelne Datei (`index.html`) ohne Abhängigkeiten und ohne Server-Teil. Einstellungen bleiben nur im eigenen Browser gespeichert.

## Voraussetzungen

- Ein Browser mit Web-MIDI, zum Beispiel Chrome oder ein anderer Chromium-Browser
- Aufruf der Seite über `https://` (lokal geöffnete Dateien bekommen auf Android keinen MIDI-Zugriff)
- Ein USB-MIDI-Interface; der Stecker „OUT" des Kabels gehört in die Buchse MIDI IN des Drumcomputers

## Einrichtung an der Alesis SR18

1. System Setup, Seite 2: `DRUM IN` auf `ON V1` stellen.
2. System Setup, Seite 1: MIDI-Kanal der Drums passend zum Kanal in der App einstellen (`00` = alle Kanäle).
3. In der App „MIDI verbinden" wählen und mit den Einzeltest-Tasten prüfen, ob jedes Instrument klingt. Abweichende Notennummern lassen sich unter „MIDI-Noten und Hinweise" anpassen.

## Bedienung

| Aktion | Standardtasten |
|---|---|
| Start, danach Fill | Pfeil rechts, Bild ab, Enter |
| Teil wechseln (A/B), zweimal = Schluss | Pfeil links, Bild auf |
| Start/Stopp sofort | Leertaste |
| Schluss | Ende, Esc |
| Intensität | Pfeil hoch / runter |
| Stil | Ziffern 1–6 |

Die Belegung lässt sich in der App unter „Pedal und Tasten" anlernen: „Lernen" antippen, dann das Pedal treten. So passt jedes Pedal, egal welche Tasten es sendet.

Als Fußpedal eignet sich ein Bluetooth- oder USB-Umblätterpedal, das Tastendrücke sendet.

Stile: Rock, Funk, Halftime, Disco, Shuffle, 6/8. Ein Stilwechsel im laufenden Spiel greift zum nächsten Takt. Bei 6/8 zählt das Tempo die punktierte Viertel.

Ohne MIDI-Gerät lässt sich die Logik mit „Testton aus dem Gerät" anhören.

## Lizenz

Copyright (C) 2026 colonade

Dieses Programm ist freie Software unter der GNU General Public License, Version 3 oder (nach Ihrer Wahl) jeder späteren Version (`GPL-3.0-or-later`). Es wird ohne jede Gewährleistung bereitgestellt. Der vollständige Lizenztext steht in [LICENSE](LICENSE).
