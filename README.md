# Jam-Drummer

Eine kleine Web-App als Drummer-Ersatz zum Jammen. Sie erzeugt Drum-Grooves, die sich von Takt zu Takt leicht verändern, und schickt sie per Web-MIDI an einen Drumcomputer oder ein anderes MIDI-Gerät (entwickelt mit einer Alesis SR18). Fills, Teilwechsel, Break und Schluss löst man per Pedal, Tastatur oder Finger aus.

Die App braucht keinen Server-Teil. Einstellungen bleiben nur im eigenen Browser gespeichert.

## Voraussetzungen

- Ein Browser mit Web-MIDI, zum Beispiel Chrome oder ein anderer Chromium-Browser
- Aufruf der Seite über `https://` (lokal geöffnete Dateien bekommen auf Android keinen MIDI-Zugriff)
- Ein USB-MIDI-Interface; der Stecker „OUT" des Kabels gehört in die Buchse MIDI IN des Drumcomputers. Beim Roland UM-ONE muss der Schalter für Android auf TAB stehen.

## Die fünf Ansichten

- **Spielen:** Die Bühnenanzeige trägt die Farbe des Teils (A gelb, B blau) und zeigt Takt in der Phrase, Zählzeit und was als Nächstes kommt. Daneben Tempo, Dichte, Halftime/Doubletime und Stilwahl, darunter die Aktionen. In der Bühne liegt ein Feld mit einem Punkt: nach oben lauter, nach rechts komplexer. Seine drei Zeilen und fünf Spalten sind die Stufen der Knöpfe für Energie und Komplexität; Knöpfe, Pedal und Vorlagen bewegen den Punkt mit. Stufenlos wirken die Lautstärke und, bei echten Grooves, das Ausdünnen; die Figuren der erzeugten Stile wechseln an den Spaltengrenzen. Eigene Voreinstellungen merken sich die Lage des Punkts. Auf schmalen Bildschirmen (Handy) fehlt das Feld.
- **Songvorlagen** (unter Grooves → Stile): 55 Vorlagen (The Doors, The Beatles, The Rolling Stones, The Police, Pixies, The Velvet Underground, Air, B.B. King, Stevie Wonder, Herbie Hancock). Eine Vorlage stellt nur Stil, Tempo, Swing, Energie, Komplexität und Fill-Abstand ein; sie spielt keine Aufnahme nach. Tempi stammen überwiegend aus Tempo-Datenbanken, Stilzuordnung und Swing sind Einschätzungen.
- **Grooves:** eine Sammlung für Stile, Aufnahmen, Geklopftes und Gemerktes; ▶ spielt direkt in der Liste an, der Name bringt den Groove auf die Bühne. Gemerktes steht auf der Bühne in der Schnellwahl. Songvorlagen liegen unten bei den Stilen.
- **Aufnahmen:** 433 Aufnahmen echter Schlagzeuger aus dem Groove MIDI Dataset, nach Stil sortiert, mit ihrem eigenen Timing und Anschlag. Ein Groove läuft als Schleife; ein zweiter lässt sich als Teil B wählen, der Stern merkt Favoriten. Fill, Teilwechsel, Break, Pause und Schluss funktionieren wie sonst, die Fills stammen ebenfalls aus den Aufnahmen. Fills und Ausbrüche, die in einer Aufnahme stecken, laufen nicht in der Schleife mit: Der Drummer zählt in Phrasen von vier Takten und spielt sie und andere Fills von selbst am Phrasenende (Einstellung „Fills von selbst“: aus, selten, öfter, oft). Die Komplexität dünnt die Aufnahme aus (siehe unten); Swing und Halftime gibt es in diesem Modus nicht. Die Daten werden beim ersten Öffnen nachgeladen.
- **Eingebautes Schlagzeug:** Drei Sets aus echten Aufnahmen (Rock, Trocken, Besen) spielen direkt aus dem Gerät, ohne Drumcomputer. Sie kennen alle 23 Spielweisen der echten Grooves, haben drei Anschlagstufen und eine Hi-Hat, die sich abschneidet. Die Aufnahmen stammen von Karoryfer Samples (CC0); siehe [kits/LIZENZ.md](kits/LIZENZ.md).
- **Feinere Klänge:** Die Aufnahmen unterscheiden 23 Spielweisen (Snare-Rand, getretene und halb offene Hi-Hat, Ride-Glocke, Tom-Ränder, zweites Crash). Mit einem eigenen Drum-Set an der Alesis SR18, das auch die zwölf Percussion-Pads belegt, bekommt jede eine eigene Note; ohne dieses Set spielen sie auf den zehn Grundklängen. Die App kann außerdem das Drum-Set an der SR18 per Bank- und Programmwechsel wählen. Anleitung: [docs/sr18-erweitertes-set.md](docs/sr18-erweitertes-set.md).
- **Groove:** Kit-Teile stummschalten (Bassdrum, Snare, Hi-Hat und Ride, Toms, Crash), Swing oder Shuffle-Tiefe, Timing (exakt, leicht menschlich, menschlich), Lautstärke, automatischer Fill, Startart, Schlussart, Auto-Jam und eigene Voreinstellungen. Eine Voreinstellung ist ein Profil für einen Song oder eine Spielweise: Sie merkt sich Stil oder echten Groove (auch mit Teil B), Tempo, die Lage im Feld, stumme Kit-Teile und die Fill-Einstellungen; mit den Pfeilen oben oder per Pedal schaltet man zwischen ihnen, auch im Spiel.
- **Einstellungen** (Symbol mit den zwei Reglern oben rechts), in sieben Bereichen: verbinden, Ton prüfen, Pedal belegen; außerdem Einstellungen als Text sichern und laden. „Jetzt neu laden“ holt die App frisch aus dem Netz und zeigt danach an, ob eine neue Fassung gekommen ist und welche jetzt läuft.

## Einrichtung an der Alesis SR18

1. System Setup, Seite 2: `DRUM IN` auf `ON V1` stellen.
2. System Setup, Seite 1: MIDI-Kanal der Drums passend zum Kanal in der App einstellen (`00` = alle Kanäle).
3. In der App unter „Einstellungen → Drumcomputer" verbinden und jedes Instrument antippen. Abweichende Notennummern lassen sich dort anpassen.

## Spielablauf

- **Start, danach Fill:** startet den Drummer; im Spiel löst es einen Fill aus. Früh im Takt wird der Fill länger, spät kürzer.
- **Teil wechseln:** spielt einen Fill und wechselt auf der nächsten Eins zwischen Teil A und B.
- **Schluss:** Fill und Schlussschlag, wahlweise Takt ausspielen und Schlussschlag.
- **Zurücknehmen:** Ein zweiter Druck auf Fill, Teilwechsel oder Schluss nimmt das Vorgemerkte zurück.
- **Break / Pause:** Break lässt nur Bassdrum und Hi-Hat auf den Zählzeiten laufen, Pause schweigt bei weiterlaufendem Takt. Beides setzt auf der nächsten Eins mit einem Crash wieder ein.
- **Akzent:** sofortiger Crash mit Bassdrum.
- **Energie:** ruhig, normal, voll. Bestimmt Lautstärke, Becken und wie oft ein Crash kommt; Teil B spielt auf Wunsch eine Stufe energischer.
- **Komplexität:** fünf Stufen von simpel bis komplex, unabhängig von der Energie. Jede Stufe behält die Bassdrum-Figur der Stufe darunter und fügt nur hinzu:

  | Stufe | Becken | Bassdrum | Snare | Fills |
  |---|---|---|---|---|
  | 1 simpel | Viertel | Grundfigur | nur Backbeat | sparsam, nur Snare |
  | 2 | Achtel, gelegentlich offene Hi-Hat | Grundfigur | nur Backbeat | sparsam, nur Snare |
  | 3 | verzierte Achtel, in Disco Sechzehntel | + 1 Zusatzschlag | nur Backbeat | mit Toms |
  | 4 | wie 3, in Funk jetzt Sechzehntel | + 1, gelegentlich Abwandlung am Phrasenende | Ghost Notes | mit Toms und Bassdrum |
  | 5 komplex | wie 3, die Hi-Hat weicht der Snare auf Zwischenschlägen | + 2 | viele Ghost Notes, in jedem zweiten Takt ein zusätzlicher Akzent an fester Stelle | mit Toms und Bassdrum |

  Die Reihenfolge folgt Schlagzeug-Lehrplänen und dem, was Bassisten brauchen: zuerst wächst das Becken, dann kommen Ghost Notes, die Bassdrum zuletzt und am wenigsten. Backbeat und Grundfigur bleiben auf jeder Stufe stehen.

  Zusatzschläge sind leiser als die Grundfigur, damit der Bass sich an der Grundfigur orientieren kann.

  Bei echten Grooves hat die Komplexität eine eigene Einstellung, die beim Wechsel des Grooves erhalten bleibt. Dort fügt sie nichts hinzu, sondern lässt weg; was stehen bleibt, behält Timing und Anschlag der Aufnahme:

  | Stufe | Was noch spielt |
  |---|---|
  | 5 alles | die Aufnahme, wie sie gespielt wurde (Vorgabe) |
  | 4 | ohne Ghost Notes und andere leise Zwischenschläge von Snare und Toms |
  | 3 | zusätzlich ohne Sechzehntel im Becken |
  | 2 | zusätzlich ohne die Bassdrum-Schläge auf Sechzehnteln und ohne leise Bassdrum-Schläge auf den Achteln dazwischen |
  | 1 Gerüst | Viertel im Becken, Backbeat und Akzente, kräftige Bassdrum auf den Zählzeiten |

  Dafür bekommt jeder Schlag beim Laden eine Wichtigkeit aus seiner Lage im Takt, seinem Anschlag und seinem Instrument; jede Stufe hat eine Schwelle. Kräftige Snare-Schläge, kräftige Bassdrum auf den Zählzeiten und Crashs bleiben immer. Spielt das Becken einer Aufnahme nur zwischen den Zählzeiten, bleibt es auch auf den unteren Stufen stehen. Fills werden nicht ausgedünnt. Die Regeln stehen in `engine.js` bei `weigh`.

  Phrasen und Fills bei echten Grooves: Jeder Takt einer Aufnahme bekommt eine Neuheit, also wie stark er vom üblichen Takt abweicht (viele Snare- und Tom-Schläge, fehlendes Becken). Takte mit hoher Neuheit sind die Fills des Schlagzeugers; sie fallen aus der Schleife heraus, und die Schleife wird auf eine gerade Länge gekürzt (1, 2, 4 oder ein Vielfaches von 4 Takten). Am Ende einer Vier-Takt-Phrase kommt mit einer Wahrscheinlichkeit ein Fill, die nach 8 und 16 Takten größer ist als nach 4. In der Hälfte der Fälle ist es das Ende eines Fill-Takts derselben Aufnahme, sonst ein Fill aus der Sammlung: an kleinen Grenzen ein kurzes und ruhiges, an großen ein längeres und kräftiges. Die Regeln stehen in `engine.js` bei `shape`, `fillInt` und `autoFill`.
- **Halftime / Doubletime:** für alle Stile im 4/4-Sechzehntelraster.

Stile: Rock, Funk, 16tel-Shuffle, Halftime-Shuffle, Disco, Soul, Train, Reggae, Bossa, Tom-Groove, Shuffle, Slow Blues, 6/8, 3/4. Der 16tel-Shuffle läuft auf einem Sextolenraster (Hi-Hat auf dem ersten und dritten Teilschlag jeder Achteltriole, Ghost Notes auf dem mittleren); die Shuffle-Tiefe ist einstellbar. Ein Halftime-Gefühl gibt der Schalter Halftime in allen Stilen mit Sechzehntelraster. In Songvorlagen kann Teil B einen anderen Stil spielen als Teil A (zum Beispiel Reggae-Strophe und Rock-Refrain).

## Pedal

Die App reagiert auf Tastendrücke. Als Fußpedal eignet sich deshalb ein Bluetooth- oder USB-Pedal, das sich wie eine Tastatur meldet. Unter „Einstellungen → Pedal" lernt die App bis zu vier Pedaltasten an; jede Taste kann eine Funktion fürs Tippen und eine fürs Halten bekommen. Fertige Belegungen gibt es für 1, 2, 3 und 4 Tasten.

| Belegung | Taste 1 | Taste 2 | Taste 3 | Taste 4 |
|---|---|---|---|---|
| 1 Taste | Start/Fill, zweimal schnell: Schluss · Halten: Übergang | | | |
| 2 Tasten | Start/Fill · Halten: Schluss | Teil wechseln · Halten: Break | | |
| 3 Tasten | Start/Fill · Halten: Akzent | Teil wechseln · Halten: Break | Schluss · Halten: Stopp | |
| 4 Tasten | Start/Fill · Halten: Akzent | Teil wechseln · Halten: Break | Schluss · Halten: Stopp | Energie · Halten: Halftime |

Die Belegung für eine Taste folgt dem BeatBuddy-Pedal: Tippen startet und spielt danach einen Fill; ein zweiter Tipp innerhalb von gut einer halben Sekunde macht daraus den Schluss, ein Tipp während des vorgemerkten Schlusses nimmt ihn zurück. Halten spielt einen Übergang, der Takt für Takt weiterläuft, solange die Taste gehalten wird; nach dem Loslassen wechselt der Teil auf der nächsten Eins. Beide Funktionen lassen sich auch einzeln auf andere Tasten legen.

Liegt Break auf Halten, beginnt er mit dem nächsten Takt und läuft, solange man hält; nach dem Loslassen kommt der Groove auf der nächsten Eins zurück. Wer vor dem nächsten Takt loslässt, nimmt den Break zurück. Auf Tippen oder Doppeltippen schaltet Break an und aus.

Hat eine Taste eine Halte-Funktion, löst das Tippen erst beim Loslassen aus.

Unter Android wiederholt das System eine gehaltene Taste alle 50 ms, teils ohne sie als Wiederholung zu kennzeichnen. Die App wertet Drücken ohne Loslassen dazwischen deshalb als ein Halten.

Nicht jedes Bluetooth-Pedal meldet, dass man draufbleibt. Dafür gibt es zwei Wege:

- **Serie kurzer Tritte:** Manche Pedale schicken beim Draufbleiben viele kurze Tritte. Bleibt man im Bereich „Pedal" zwei Sekunden auf der Taste, erkennt die App das und wertet die Serie künftig als Halten. Nur bei dieser Taste wartet das Tippen dann ab, ob eine Wiederholung folgt. „Lernen" setzt das zurück.
- **Doppeltippen statt Halten:** Umschaltbar im Bereich „Pedal". Einfaches Tippen wirkt dann bei Tasten mit zweiter Funktion 350 ms später. Der Übergang läuft bis zum nächsten Tritt. Ist „Start, Fill, zweimal schnell: Schluss" belegt, wirkt das Tippen weiter sofort, und dreimal schnell löst die zweite Funktion aus.

Der Bereich zeigt außerdem den Rohverlauf der Tastenereignisse. Die 4-Tasten-Belegung ist die Vorgabe. Im Bereich „Einstellungen → Pedal" werden Tritte nur angezeigt, nicht ausgeführt.

Auf „Spielen" zeigt die Bühne, wann zuletzt ein Pedaltritt ankam, sobald einmal ein Pedal erkannt wurde. Ob das Pedal verbunden ist, kann die App nicht wissen: Für den Browser ist es eine Tastatur, und deren Verbindung gibt er Webseiten nicht preis. Zum Prüfen reicht ein Tritt; die Anzeige leuchtet dabei auf.

## Tastatur

Leertaste Start/Stopp · Enter Fill · Esc Schluss · B Break · P Pause · A Akzent · T Tap · H Halftime · D Doubletime · + und − Tempo · Ziffern 1–9 und 0 für die ersten zehn Stile

## Als App installieren

Über https lässt sich die Seite im Browser-Menü als App installieren („App installieren" oder „Zum Startbildschirm hinzufügen"). Sie startet dann im Vollbild und auch ohne Netz.

## Lizenz

Copyright (C) 2026 colonade

Dieses Programm ist freie Software unter der GNU General Public License, Version 3 oder (nach Ihrer Wahl) jeder späteren Version (`GPL-3.0-or-later`). Es wird ohne jede Gewährleistung bereitgestellt. Der vollständige Lizenztext steht in [LICENSE](LICENSE).

Lautstärke-Verhältnisse, Timing-Versätze und Teile der Komplexitätsstufen sind an einer Auszählung des Groove MIDI Dataset (Google LLC, CC BY 4.0; Gillick et al., ICML 2019) geeicht; siehe [docs/groove-midi-auswertung.md](docs/groove-midi-auswertung.md). Die Aufnahmen für die Ansicht „Echte Grooves" liegen umgewandelt im Ordner `gmd/` und stehen unter CC BY 4.0; siehe [gmd/LIZENZ.md](gmd/LIZENZ.md).

Die Schriftdatei `jd-cond.woff2` ist ein Auszug aus Roboto (schmale Schnitte) und steht unter der SIL Open Font License 1.1, siehe [OFL-Roboto.txt](OFL-Roboto.txt).

## Aufbau

- `index.html`: Oberfläche, Spielablauf, Taktgeber, MIDI und eingebautes Schlagzeug.
- `engine.js`: die Groove-Engine. Sie enthält die Stil-Tabellen und das Fill-Vokabular und erzeugt Takte und Fills, auch aus den aufgezeichneten Grooves. Sie kennt weder Bildschirm noch Uhr noch MIDI und läuft deshalb auch ohne Browser. Ihr Zufall hat einen Startwert: Derselbe Startwert ergibt dieselben Takte. Mit `?seed=Zahl` hinter der Adresse lässt sich der Startwert zum Nachstellen festlegen; ohne Angabe ist er bei jedem Laden ein anderer. Timing-Streuung und Auto-Jam würfeln weiterhin frei.

## Prüfen

- `node tools/pruefe-tabellen.js` prüft die Stil-, Fill- und Songtabellen (Schritte im Raster, Fill-Längen, gültige Vorlagen).
- `node tools/pruefe-stem.js` prüft den Weg von erkannten Schlägen zum Groove: Tempo und Eins an den aufgezeichneten Grooves, wanderndes Tempo, Lagen im Takt.
- `node tools/pruefe-pedal.js` prüft `pedal.js`: Serien kurzer Tritte, Doppeltippen und dass normales Tippen nicht als Serie gilt.
- `node tools/pruefe-engine.js` prüft die Groove-Engine: gleicher Startwert ergibt gleiche Takte, Grundfigur der Bassdrum und Backbeat bleiben auf jeder Stufe stehen, höchstens zwei Hände je Schlag, Fills nur ab ihrem Einstieg, und jeder Schlag der aufgezeichneten Grooves kommt auf Stufe 5 an; jede Stufe darunter nimmt nur weg und lässt ein Gerüst stehen. Außerdem vergleicht das Skript die erzeugten Takte mit festgehaltenen Werten in `tools/engine-referenz.json` und meldet, sobald sich etwas ändert. Ist die Änderung gewollt, legt `node tools/pruefe-engine.js --schreiben` die Werte neu an.

## Labor

`labor.html` ist eine abgetrennte Versuchsseite: Sie lädt die Bibliothek `@magenta/music` (Apache 2.0) und ein GrooVAE-Modell von Google Magenta aus dem Netz und erzeugt aus zwei geklopften Takten einen Groove oder vermenschlicht ein gerastertes Muster. Die App selbst hängt nicht davon ab.

## Modelle von Google Magenta in der App

Sechs kleine Modelle rechnen im Browser, ohne Server. Der Drummer wartet nie auf sie: Ist ein Ergebnis noch nicht fertig oder passt der Stil nicht (Shuffle, 6/8, 3/4, triolische Aufnahmen), spielt er wie ohne Modell.

| Funktion | Wo | Modell |
|---|---|---|
| Rhythmus klopfen, vier Vorschläge: einer wie vom Modell, je einer mit offener Hi-Hat, Ride und Toms | Klopfen | `tap2drum_2bar`, `tap2drum_4bar` |
| Aus Aufnahme: Groove aus einer Schlagzeugspur (Audio) | Klopfen | „Onsets and Frames“ für Schlagzeug (`e-gmd_checkpoint`) |
| Mitspielen: der laufende Groove bleibt, seine Bassdrum folgt dem geklopften oder über Mikrofon gehörten Rhythmus (geht auch ohne Modell); über Mikrofon wird das eigene Schlagzeug eingemessen und ausgeblendet, für ein Audio-Interface lässt sich die Verzögerung messen | Klopfen, Pedal | `tap2drum_2bar` |
| Zwei bis vier Grooves mischen, luftiger oder dichter | Klopfen | `groovae_4bar` |
| Ähnlicher Groove (Taste ≈) | Bühne, Pedal | `groovae_4bar` |
| Groove wandert, gleitender Teilwechsel | Einstellungen → Spielgefühl | `groovae_4bar` |
| Timing „wie ein Schlagzeuger“ für die eigenen Stile | Einstellungen → Spielgefühl | `groovae_2bar_humanize` |
| Fills erfinden | Einstellungen → Spielgefühl | `drum_kit_rnn`, danach `groovae_2bar_humanize` |

- `ansicht.js` enthält Sammlung, Schnellwahl und Einstellungen. Die Vorschau in der Sammlung steht in `gmd/index.json`; nach einer neuen Umwandlung `node tools/gmd_vorschau.js` ausführen.
- `ki-worker.js` rechnet im Hintergrund, `ki-logik.js` rechnet um (ohne Browser prüfbar: `node tools/pruefe-ki.js`), `ki-app.js` verbindet beides mit der App.
- **Aus Aufnahme:** `stem-app.js` (Bedienung) und `stem-logik.js` (Rechnen, ohne Browser prüfbar: `node tools/pruefe-stem.js`). Die App liest eine Schlagzeugspur oder mehrere Einzelspuren, erkennt Bassdrum, Snare, Hi-Hat, Toms, Ride und Crash mit Anschlagstärke, sucht Tempo und Eins und schlägt den typischsten Ausschnitt vor. Im Raster lassen sich Schläge setzen und wegnehmen. Grenzen: nur 4/4, höchstens acht Minuten, offene Hi-Hats werden als geschlossene erkannt, Toms oft falsch. Die Tondatei verlässt das Gerät nicht. Beim ersten Mal werden 26 MB von Googles Speicher geladen, 5 MB davon bleiben im Browser.
- Die Bibliotheken liegen in `lib/` (Apache 2.0, siehe `lib/LIZENZ.md`). Die Gewichte liegen **nicht** im Repository, weil Google für sie keine Lizenz nennt: Die App lädt sie beim ersten Gebrauch von Googles Speicher und behält sie im Browser. „Einstellungen → Modelle“ lädt alle auf einmal.
- Was wir über diese und andere Modelle wissen (Vergleich, Lizenzen, Versuche, nächste Schritte): [docs/ki-modelle.md](docs/ki-modelle.md).
- Das Mikrofonsignal wird nur im Gerät auf Anschläge untersucht, nicht aufgezeichnet und nicht gesendet.
