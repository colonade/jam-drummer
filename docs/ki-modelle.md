# KI-Modelle für den Jam-Drummer: was wir wissen

Stand: 1. Januar 2027. Sammelstelle für alles, was bei Recherche, Einbau und Versuchen herauskam, damit es später nicht noch einmal gesucht werden muss.
Kennzeichnung: **gemessen** = hier oder auf Martins Tablet ausprobiert; **Quelle** = steht in den verlinkten Seiten oder Repos; **Schluss** = abgeleitet, nicht geprüft.
Lizenz-Aussagen sind keine Rechtsberatung.

## Kurzfassung

- In der App laufen sechs kleine Modelle von Google Magenta. Ein nachweislich besseres Modell zum einfachen Austausch wurde nicht gefunden.
- **Tap2Drum** (UPF Barcelona) ist der beste Kandidat als Ersatz fürs Klopfen: gleiche Aufgabe, 2 bis 4,5 MB, CC BY 4.0. Noch nicht angehört.
- **LTA** (gleiche Gruppe) wurde privat getestet: findet schnell einen passenden Groove, auch im Shuffle, folgt danach aber kaum. Keine Lizenz, darf nicht ins Repo.
- Wer dem Spieler besser folgen will, braucht eher besseres Zuhören (Takt, Tempo, Akzente) als einen anderen Generator.

## 1. Was eingebaut ist (Google Magenta)

Bibliothek `@magenta/music` 1.23.1 (Apache 2.0, letzte Version November 2021), TensorFlow.js 2.8.6, beide in `lib/`. Gewichte unter
`https://storage.googleapis.com/magentadata/js/checkpoints/`. Aufbau im Code: siehe README, Abschnitt „Modelle von Google Magenta in der App“.

| Modell | Größe | In der App für |
|---|---|---|
| `groovae/tap2drum_2bar`, `groovae/tap2drum_4bar` | je 15,6 MB | Klopfen, Mitspielen |
| `music_vae/groovae_2bar_humanize` | 15,8 MB | Timing „wie ein Schlagzeuger“, Anschlag der Modell-Fills |
| `music_vae/groovae_4bar` | 15,8 MB | Varianten, Wandern, gleitender Teilwechsel, Mischen |
| `music_rnn/drum_kit_rnn` | 11,9 MB | Fills |

- **Gemessen** auf dem Tab S10+: tap2drum lädt in rund 4 s und rechnet in 256 ms (Labor-Seite, im Hauptprozess).
- Grenzen: 4/4, Sechzehntel-Raster mit Versatz bis ± ein halbes Sechzehntel, neun Trommelklassen, 2 oder 4 Takte.
- Die Kurzbeschreibung (z) hat 256 Zahlen. Überblenden, Verrauschen und Mischen gehen über `encode`/`decode`. Eine fertige Richtung „dichter“ gibt es nicht; die App leitet sie aus den echten Aufnahmen ab.
- **Lizenz der Gewichte: nicht angegeben.** Zwei Anfragen dazu im Magenta-Repo (#764, #765) sind unbeantwortet. Deshalb liegen sie nicht hier, sondern werden von Google geladen und nur auf dem Gerät gespeichert.
- Aus der Entwicklungsumgebung ist Googles Speicher gesperrt. Stand 42 wurde deshalb mit der echten Bibliothek, aber mit Ersatz-Gewichten aus Zufallszahlen geprüft: Der Ablauf stimmt, der Klang ist nur auf dem Tablet zu beurteilen.

Im Verzeichnis von Magenta, aber ungenutzt: `drums_2bar_lokl_small`, `drums_2bar_hikl_small` (18,5 MB), `drums_2bar_nade_9_q2` (27,6 MB), `drums_4bar_med_*` (68,2 MB), `tap2drum_1bar`, `tap2drum_3bar`; dazu `trio_4bar` (Melodie, Bass und Schlagzeug zusammen, nicht an einen Groove anpassbar).
Nur für Python: Hi-Hat ergänzen (`groovae_2bar_add_closed_hh`), feste Lautstärke beim Klopfen.

**Neueres von Google** ist für die App unbrauchbar: Magenta RealTime 2 und 3 brauchen einen Mac mit Apple-Chip und liefern Ton statt MIDI (Version 3 hört zu und spielt Schlagzeug dazu; Angaben aus Drittartikeln). Lyria RealTime wurde laut Drittartikeln am 15.12.2026 abgeschaltet. Lyria 3 liefert nur fertige Tondateien.

## 2. Modelle anderer Anbieter

| Modell | Kann | Größe | Grenzen | Lizenz | Urteil |
|---|---|---|---|---|---|
| [Tap2Drum](https://github.com/marinaniet0/TransformerGrooveTap2Drum) (UPF, 2022) | Klopfrhythmus → 2 Takte | 2,1 / 4,5 / 25,9 / 36 MB | 4/4, 16tel, 9 Klassen | **CC BY 4.0** | als Nächstes im Blindvergleich testen |
| [LTA](https://github.com/behzadhaki/LongTermAccompaniment) (UPF, Dez. 2026) | begleitet Bass/Gitarre fortlaufend | 7,3 MB, 1,07 Mio. Werte | 4/4, 16tel, 9 Klassen, 32 Takte Gedächtnis | **keine** | getestet, siehe unten |
| [GrooveTransformer](https://github.com/behzadhaki/GrooveTransformer) (UPF, 2023) | wie Tap2Drum, mit Dichte | 1,1 bis 11,3 MB | wie Tap2Drum | keine im Repo; Plugin-Seite nennt CC BY-NC | nicht verwenden |
| [Beat This! Live](https://github.com/CPJKU/beat_this_live) (Linz, Nov. 2026) | erkennt Schlag und Taktanfang live | rund 8 MB | erzeugt kein Schlagzeug; nie ohne Schlagzeug gemessen | MIT | für Tempo-Folgen merken |
| [R-VAE-JS](https://github.com/vigliensoni/R-VAE-JS) | echte Triolen, läuft im Browser | 8,5 MB | nur Trap und Footwork, kein Klopfen | MIT | nur als Trainings-Vorlage |
| [NTU-Diffusion](https://github.com/chijenpeng/controllable-drum-generation) (Dez. 2026) | Triolen, 22 Spielweisen, Fills, Intensität | 76,6 MB | 4/4, nur PyTorch | Gewichte CC BY-NC | Lizenz passt nicht |
| [MIDI-GPT](https://github.com/Metacreation-Lab/MIDI-GPT) | viele Taktarten, mehrspurig | rund 20 Mio. Werte | nur Forschung und Lehre | CC BY-NC | ausgeschieden |
| SkyTNT midi-model | mehrspurige Fortsetzung | 936 MB | zu groß | – | ausgeschieden |
| [MaskBeat](https://github.com/ETH-DISCO/maskbeat) | einzelne Instrumente festhalten, Rest neu | – | keine Gewichte veröffentlicht | keine | ausgeschieden |

Einziger Zahlenvergleich mit Google: Auf denselben Testdaten traf Googles tap2drum 87,42 % der Schläge, die UPF-Modelle 88,15 bis 91,2 % ([Trainingsbericht](https://github.com/behzadhaki/MonotonicGrooveTransformer/blob/main/Detailed%20Training%20Overview.pdf)). Das misst Nähe zum Original, nicht Klang.

### Versuch mit LTA (1.1.2027, privat, nichts davon im Repo)

Aufbau: Netz aus den veröffentlichten Gewichten nachgebaut, je ein Viertel im Voraus erzeugt, erster Takt nur Zuhören. Der Nachbau stimmt zu 80 % der Schläge mit den vom Autor mitgelieferten Ergebnissen überein (Zufallspaarung: 30 %), er rechnet also im Wesentlichen wie das Original.

**Gemessen:**
- Fünf künstliche Basslinien (Rock, Funk, Reggae, Blues-Shuffle, Bass mit Pause): ab Takt 2 jedes Mal ein brauchbarer Grundgroove.
- **Shuffle geht trotz Sechzehntel-Raster:** Die Hi-Hat kam mit -0,33 bis -0,38 Schritten Versatz, also fast genau triolisch. Der Versatz reicht für Shuffle aus. Ob das auch für die Magenta-Modelle gilt, ist zu prüfen; die App schließt triolische Stile dort bisher aus.
- **Es folgt kaum.** 48 Stücke aus dem Testbestand des Autors: Wechselt der Bass ab Takt 9 zu einem fremden Stück, bleiben 82 % der Schläge in Takt 11 bis 16 gleich. Schweigt er, sind es 80 %. Nach dem Anfang hält das Modell an seinem eigenen Muster fest.
- Gleichförmig: 57 % der Takte sind mit dem Vortakt identisch (echte Schlagzeuger in denselben Stücken: 25 %). Mit den Basslinien blieb das Rock-Muster 15 Takte lang völlig gleich.
- Würfeln statt Schwelle bringt Abwechslung, aber bei den eigenen Basslinien auch fast leere Takte.
- Rechenzeit ohne Zwischenspeicher: rund 8 ms je Sechzehntel auf einem Server mit zwei Kernen, höchstens 25 ms. Im Browser ungemessen.

**Folgerung:** Als Begleiter, der auf Änderungen eingeht, nicht besser als das vorhandene „Mitspielen“, das alle zwei Takte neu rechnet. Denkbar wäre der Einsatz als schneller Groove-Finder (ein Takt zuhören, dann spielen). Dafür bräuchte es eine Lizenz vom Autor Behzad Haki. Angefragt am 1.1.2027, Antwort steht aus.

## 3. Lizenzregeln für dieses Repo

- Ohne Lizenz = alle Rechte beim Urheber. Auch nicht-kommerzielle Nutzung erlaubt dann keine Weitergabe, und ein umgewandeltes Modell im Repo wäre eine Weitergabe.
- CC BY-NC verträgt sich nicht mit der GPL, die kommerzielle Nutzung erlaubt.
- MIT, Apache 2.0 und CC BY 4.0 gehen, mit Nennung der Urheber.
- Die Lizenz von Tap2Drum vor einer Veröffentlichung beim Autor bestätigen lassen, weil verwandte Repos anderes oder nichts angeben.

## 4. Zuhören: Anschläge, Tonhöhe, Tempo

- Anschläge erkennt `JDKi.makeOnset` ohne Modell. **Gemessen** an künstlichen Basstönen (`node tools/pruefe-ki.js`): 48 von 52 erkannt, keine falschen. Mit echtem Bass ungeprüft.
- Tonhöhe: PESTO (rund 130.000 Werte, unter 10 ms, LGPL) passt auf dem Papier am besten. SwiftF0 beginnt oberhalb der tiefen E-Saite. basic-pitch ist für fertige Aufnahmen.
- Tempo und Takt: Beat This! Live erreicht im Standardtest 86,1 % (Schlag) und 72,8 % (Taktanfang), BeatNet 75,4 % und 46,5 %. Gemessen an Aufnahmen mit Schlagzeug.
- Übersprechen: Hört das Mikrofon das Schlagzeug mit, folgt der Drummer sich selbst. Die Echo-Unterdrückung des Browsers hilft bei der SR18 nicht, weil deren Ton nicht durchs Tablet läuft. Sauber ist nur der Bass am Audio-Eingang.

## 5. Selbst trainieren

- Trainingscode: Magenta (Python, alt), Tap2Drum und R-VAE (PyTorch bzw. MIT). Weg in den Browser: ONNX Runtime Web (MIT, gepackt rund 3,8 MB, ein Kern reicht für so kleine Modelle vermutlich).
- Daten: Groove MIDI Dataset und E-GMD sind CC BY 4.0. Nur 50 von 1.150 Dateien tragen Shuffle, Swing oder Blues-Shuffle im Stilnamen, 99 % sind 4/4. GigaMIDI ist nicht-kommerziell; Lakh, Slakh und ADTOF sind ungeprüft.
- Ein Raster mit zwölf Schritten pro Viertel fasst Sechzehntel und Achteltriolen zugleich. Rechenzeit geschätzt Minuten bis wenige Stunden auf einer kostenlosen Grafikkarte; die Arbeit steckt in Daten, Hörtests und Einbau.

## 6. Nächste Schritte, wenn es weitergeht

1. Stand 42 auf dem Tablet anhören: Timing, Varianten (≈), Wandern, Gleiten, Mischen, Fills. Was nicht überzeugt, wieder ausbauen.
2. Prüfen, ob die Magenta-Modelle über den Versatz auch Shuffle können, und dann die Sperre für triolische Stile lockern.
3. Tap2Drum (2,1 und 4,5 MB) nach ONNX umwandeln und auf der Labor-Seite blind gegen Googles tap2drum hören.
4. Im Mitspiel-Modus nach gespielten Akzenten den ähnlichsten echten Groove wählen. Braucht kein Modell und behält das Shuffle-Gefühl. Ein ähnliches Verfahren beschreibt [US 9012754](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9012754), Status ungeprüft.
5. Tempo-Folgen mit Beat This! Live, nur mit Bass am Direkteingang.

## 7. Berichte

Ausführlich mit Quellen: [Magenta: was die Modelle noch können](recherche/magenta-modelle-moeglichkeiten.md) und [Modelle außerhalb von Google](recherche/modelle-ausserhalb-google.md).
Beide entstanden vor dem LTA-Versuch; bei Widersprüchen gilt dieses Dokument.

## Nachtrag: Welche Instrumente tap2drum spielt

Gemessen am 1. Januar 2027 mit dem echten Zwei-Takt-Modell, 24 Vorgaben aus Bassdrum und Snare echter Grooves, je 3 Ausgaben pro Freiheit. Anteil der Grooves, in denen das Instrument mindestens einmal vorkommt:

| | echte Aufnahmen | Freiheit 0,25 | 0,6 | 1,1 |
|---|---|---|---|---|
| offene Hi-Hat | 25 % | 0 % | 1 % | 24 % |
| Ride | 25 % | 6 % | 14 % | 26 % |
| Crash | 17 % | 0 % | 4 % | 13 % |
| hohes Tom | 13 % | 0 % | 3 % | 18 % |

Das Modell liefert Seltenes also fast nur bei hoher Freiheit und dann meist so leise, dass das alte Aufräumen es strich (hohes Tom bei 1,1: 18 % vor, 6 % nach dem Aufräumen). Seit Stand 48 hebt `tidy` solche Schläge an passenden Stellen an, und `colour` in `ki-logik.js` baut drei der vier Vorschläge mit festen Regeln um (offene Hi-Hat, Ride, Toms). Googles Speicher war dabei aus der Entwicklungsumgebung erreichbar.

## Nachtrag: Drum-Stem zu Groove (seit Stand 49)

Gesucht war ein Modell, das Schläge aus einer Tonspur erkennt und zur GPL passt. Gewählt: **Onsets and Frames für Schlagzeug** von Magenta ([Code, Apache 2.0](https://github.com/magenta/magenta/tree/main/magenta/models/onsets_frames_transcription), [Paper](https://arxiv.org/abs/2004.00188)), trainiert mit E-GMD (CC BY 4.0). Für die Gewichte selbst ist keine eigene Lizenz genannt; sie kommen deshalb wie die übrigen von Googles Speicher und liegen nicht im Repo.

- ADTOF und alles, was darauf aufbaut (drumextract, drum2midi), ist nicht-kommerziell lizenziert. ADT_STR hat 69 Mio. Werte und ist zu groß. Inverse Drum Machine (Apache 2.0, 2,5 MB) könnte offene und geschlossene Hi-Hat trennen, ist aber ungetestet.
- Genutzt werden nur die Zweige für Anschläge und Anschlagstärke (1,2 Mio. Werte). Sie stehen an festen Stellen in Googles Datei, siehe `PARTS` in `stem-logik.js`.
- **Gemessen** (F1 in Prozent, Toleranz 50 ms, mit den Schwellen der App):

| | Bassdrum | Snare | Hi-Hat | Toms | Becken |
|---|---|---|---|---|---|
| 23 echte Aufnahmen (MDB Drums), nicht im Training | 95 | 88 | 85 | 48 | 68 |
| 20 Aufnahmen aus dem Testteil von E-GMD | 99 | 88 | 97 | 96 | 93 |

- Die Schwellen sind an denselben Aufnahmen gewählt, die Werte also etwas günstig. MDB Drums ist nicht-kommerziell lizenziert und wurde nur lokal zum Messen benutzt.
- Offene Hi-Hats über das Ausklingen zu erkennen wurde versucht und verworfen: höchstens 31 % der so gemeldeten waren wirklich offen.
- Tempo und Eins aus den bekannten Schlägen der 433 Aufnahmen: Tempo 88 % richtig, 9 % halb oder doppelt, Eins 66 % richtig. Deshalb lassen sich beide von Hand ändern.
- Die Rechnung im Browser stimmt mit dem nativen Lauf bis auf 0,0001 überein. 28 s Ton dauerten in der Entwicklungsumgebung ohne Grafikchip rund 8 s. Auf dem Tablet ungemessen.

## Nachtrag: Mitspielen ersetzt den Groove nicht mehr (Stand 51)

Bis Stand 50 legte „Mitspielen" die Ausgabe von `tap2drum_2bar` unverändert über den laufenden Groove. Nachgestellt mit Disco bei Tempo 116 und einer künstlichen Basslinie am Mikrofon fiel der Groove von 23 auf 7 bis 16 Schläge je Takt, die Bassdrum von Anschlag 99 auf 40 bis 65, die Snare von 104 auf 36 bis 72. Auf der Bühne klang das wie ein verstummter Drummer. Seit Stand 51 bleibt der laufende Groove stehen; `follow` in `ki-logik.js` ergänzt höchstens drei Bassdrum-Schläge je Takt auf dem Gehörten, das Modell hilft nur bei der Auswahl und steuert leise Snare-Schläge bei.

## Nachtrag: Mitspielen blendet das eigene Schlagzeug aus (Stand 52)

Über ein Mikrofon hört die App auch das Schlagzeug, das sie selbst spielt, um die Laufzeit des Geräts und des Eingangs verspätet. Ohne Gegenmaßnahme landen diese Schläge auf falschen Sechzehnteln, und der Drummer folgt sich selbst. Deshalb spielt das Schlagzeug nach dem Einschalten rund zwei Takte allein. `echoFit` bestimmt daraus Verzögerung und Pegel je Instrument, `isEcho` verwirft danach jeden Anschlag, der zu einem eigenen Schlag passt und nicht deutlich lauter ist.

Geprüft im Browser mit dem Klang der App als Mikrofonsignal (60 bis 250 ms verzögert), mit und ohne künstliche Basslinie: ohne Bass blieb kein eigener Schlag übrig, mit Bass kamen die Töne zwischen den Schlägen an. Mit einem echten Mikrofon und einer SR18 im Raum ist es nicht geprüft.

**Grenzen:** Ein Basston genau auf einem gleich lauten oder lauteren Schlag geht verloren. Laute Becken können leise Töne verdecken. Eine Gitarre im Raum zählt mit. Ändert sich Lautstärke oder Mikrofonplatz, muss neu eingemessen werden (aus- und einschalten). Zuverlässig ist nur der Bass über ein Audio-Interface.

## Nachtrag: Verzögerung des Eingangs messen (Stand 53)

Über ein Audio-Interface ist das Schlagzeug nicht zu hören, `echoFit` findet dann nichts. „Verzögerung messen" lässt deshalb vier Takte lang Viertel mitspielen; `beatFit` bestimmt daraus den gemeinsamen Abstand zur Zählzeit (bis knapp einen Schlag) und stellt den Regler (0 bis 400 ms). Im Browser mit 90, 180 und 300 ms Verzögerung geprüft: danach lag jeder Ton einer synkopierten Basslinie auf dem richtigen Sechzehntel. Vorher glich `commonShift` nur bis zu einem halben Sechzehntel aus.

Der Punkt „Mitspielen" leuchtet jetzt im Moment der Erkennung auf statt 30 ms danach, und der Eingang wird mit der kleinsten möglichen Pufferung angefordert. Der Rest (Interface, Android, Erkennung, Bildschirm) bleibt sichtbar; für den Groove wird er herausgerechnet.
