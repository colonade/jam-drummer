# Kein fremdes Modell schlägt Magenta klar

**Nein: Ein nachweislich besseres Modell, das du einfach einbauen könntest, habe ich nicht gefunden.** Es gibt aber drei Kandidaten, die jeweils eine Lücke deiner App angehen. Das Modell **Tap2Drum** der Universität Pompeu Fabra in Barcelona (UPF) macht dasselbe wie dein "Klopfen", ist viel kleiner und hat eine klare Lizenz (CC BY 4.0), klingt nach den vorliegenden Zahlen aber wohl kaum anders. **LTA**, aus derselben Gruppe, passt inhaltlich am besten: Es begleitet Bass oder Gitarre fortlaufend. Ihm fehlt jedoch eine Lizenz, also darfst du es nicht ins Repo legen. **Beat This! Live** aus Linz erzeugt kein Schlagzeug, sondern hört Takt und Tempo heraus, was deiner App heute ganz fehlt. Kein Kandidat löst dein Shuffle-Problem: Das einzige moderne Modell mit echten Triolen und Fills ist nur nicht-kommerziell nutzbar. Mein Rat: Magenta behalten, Tap2Drum auf der Labor-Seite im Blindvergleich testen und parallel den LTA-Autor nach einer Lizenz fragen. Für Shuffles sind deine echten Aufnahmen die bessere Quelle.

**So liest du die Aussagen:** Mit Link heißt: Es steht in der Quelle oder wurde direkt in den veröffentlichten Dateien nachgezählt. "Schluss" heißt: von mir abgeleitet. **Kein Modell wurde für diesen Bericht ausgeführt, angehört oder auf einem Tablet gemessen.** Lizenz-Einschätzungen sind keine Rechtsberatung.

## Fünf ernsthafte Kandidaten, jeder mit einem Haken

| Modell | Was es besser kann als Magenta | Größe | Grenzen | Lizenz | Im Browser? |
|---|---|---|---|---|---|
| **Tap2Drum** (UPF, 2022) | Nutzt auch die Lautstärke beim Klopfen; klare Lizenz | 2–36 MB | 4/4, 16tel, 9 Trommeln, 2 Takte | CC BY 4.0 | Umwandlung nötig, vermutlich einfach |
| **LTA** (UPF, Dez. 2026) | Begleitet Bass/Gitarre fortlaufend, 32 Takte Gedächtnis | 7,3 MB | 4/4, 16tel, 9 Trommeln | **keine, also keine Erlaubnis** | Umwandlung nötig, aufwendiger |
| **R-VAE-JS** (2020, gepflegt bis 2025) | Echte Triolen | 8,5 MB | Nur Trap und Footwork; kein Klopfen, kein Zuhören; kein Crash/Ride | MIT | **läuft schon im Browser** |
| **NTU-Diffusion** (Dez. 2026) | Triolen, 22 Spielweisen, Regler für Fills und Intensität | 76,6 MB | 4/4; Studentenprojekt | Modell **CC BY-NC** | Nein, nur PyTorch |
| **Beat This! Live** (Nov. 2026) | Erkennt Schläge und Taktanfang live | ca. 8 MB | Erzeugt kein Schlagzeug | MIT | Umwandlung nötig, aufwendig |

Quellen: [Tap2Drum](https://github.com/marinaniet0/TransformerGrooveTap2Drum), [LTA](https://github.com/behzadhaki/LongTermAccompaniment), [R-VAE-JS](https://github.com/vigliensoni/R-VAE-JS), [NTU](https://github.com/chijenpeng/controllable-drum-generation) mit [Modell-Lizenz](https://github.com/chijenpeng/controllable-drum-generation/blob/main/checkpoints/README.md), [Beat This! Live](https://github.com/CPJKU/beat_this_live). Die Spalte "Im Browser?" ist, außer bei R-VAE-JS, ein Schluss aus Dateiformat und Bauart.

**Tap2Drum: der sauberste Test, aber kein Klangsprung.** Es gibt einen direkten Zahlenvergleich mit deinem Klopf-Modell. Googles tap2drum traf auf denselben Testdaten **87,42 %** der Schläge, die Barcelona-Modelle **88,15 bis 91,2 %** ([Trainingsbericht](https://github.com/behzadhaki/MonotonicGrooveTransformer/blob/main/Detailed%20Training%20Overview.pdf)). Das misst nur, wie nah das Ergebnis am Original liegt, nicht, ob es gut klingt. Die Autoren berichten zudem von Mühe mit lebendigem Mikro-Timing. Größer war nicht besser: Das Modell mit 1,1 Millionen Parametern (lernbaren Zahlenwerten, 4,5 MB) erreichte den Höchstwert, das mit 0,5 Millionen (2,1 MB) kam auf 90,56 %.

Der echte Gewinn liegt woanders (Schluss): Du dürftest das Modell mit Namensnennung selbst im Repo ausliefern und wärst beim Klopfen nicht mehr auf Google-Dateien ohne genannte Lizenz angewiesen. Es ersetzt aber **nur das Klopfen**. Für Vermenschlichen, Varianten, gleitende Übergänge, Mischen und Fills bräuchtest du Magenta weiter.

**LTA: das richtige Konzept, rechtlich blockiert.** Das Modell sagt fortlaufend die nächsten Drums und auch den nächsten Groove des Mitspielers voraus; es kann daher auch allein weiterspielen ([LTA](https://github.com/behzadhaki/LongTermAccompaniment)). Trainiert wurde es auf 3.105 Songs, rund 75 % davon Rock und Pop ([LTA-Kapitel](https://github.com/behzadhaki/LongTermAccompaniment/blob/main/docs/LTA.pdf)). Es schaut nur auf den Rhythmus, nicht auf Tonhöhen; deine vorhandene Anschlag-Erkennung könnte es also füttern (Schluss). Bei längeren Abschnitten passt das Ergebnis laut Autoren schlechter zum Spieler. Einen Hörtest oder Vergleich mit GrooVAE habe ich in dem Kapitel nicht gefunden.

**R-VAE-JS und NTU** zeigen, dass Triolen technisch gehen. R-VAE-JS bringt aber nur zwei Stile mit, die zu eurem Jam kaum passen. NTU kennt ausdrücklich "Shuffle", "Swing" und "Triole" als Einstellung ([Datenblatt](https://github.com/chijenpeng/controllable-drum-generation/blob/main/docs/data_card.md)), trifft die gewünschten Einstellungen im Mittel jedoch nur zu 61,7 % ([NTU](https://github.com/chijenpeng/controllable-drum-generation)). Die Lizenz schließt es für dein Repo ohnehin aus.

## Die Lizenz sortiert mehr aus als das Tablet

Ein öffentliches Repo ohne Lizenz darf man lesen, aber nicht weiterverwenden. Das betrifft LTA und [MaskBeat](https://github.com/ETH-DISCO/maskbeat), ein Drum-Modell aus Zürich, das zudem keine Modell-Dateien mitliefert. "CC BY-NC" verbietet kommerzielle Nutzung. Die GPL erlaubt sie jedem, der deine App bekommt; beides passt nicht zusammen, auch wenn dein Projekt ein Hobby ist. MIT, Apache-2.0 und CC BY 4.0 gelten dagegen als verträglich, sofern du die Urheber nennst.

**Beim Barcelona-Modell widersprechen sich die Quellen.** Das Repo der Nachfolge-Version [GrooveTransformer](https://github.com/behzadhaki/GrooveTransformer) enthält keine Lizenz. Eine Seite der Universität nennt für die Modelle des zugehörigen Plugins CC BY-NC 4.0 ([MTG](https://mtg-toolbox.github.io/ready-to-use-apps/groovetransformer-vst)). Die vier Tap2Drum-Modelle liegen dagegen im Repo der Mitautorin [mit einer CC-BY-4.0-Datei](https://github.com/marinaniet0/TransformerGrooveTap2Drum/blob/main/LICENSE); das habe ich dort nachgesehen. Nimm deshalb nur diese Fassung, schreib den Code zum Ausführen neu und lass dir die Lizenz in derselben Mail bestätigen.

Technisch wäre der Betrieb auf GitHub Pages machbar. Die Rechen-Bibliothek ONNX Runtime Web steht unter MIT und wird gepflegt; die einfachste Variante ist **gepackt rund 3,8 MB** groß, entpackt 14,8 MB ([npm](https://www.npmjs.com/package/onnxruntime-web), nachgemessen). Sie käme zu Magenta hinzu. Rechnen auf mehreren Prozessorkernen verlangt Einstellungen, die GitHub Pages nicht anbietet ([GitHub-Diskussion](https://github.com/orgs/community/discussions/13309)). Für so kleine Modelle ist das vermutlich unnötig. Tap2Drum rechnet seine zwei Takte in einem Durchgang; LTA braucht einen Durchgang pro 16tel. Ob das schneller ist als deine gemessenen 256 ms, muss das Tablet zeigen (alles Schluss).

Ganz ausgeschieden sind die großen Modelle. [MIDI-GPT](https://huggingface.co/Metacreation/MIDI-GPT) kann zwar viele Taktarten, ist aber nur für Forschung und Lehre freigegeben. Die Browser-Dateien von [SkyTNT](https://huggingface.co/skytnt/midi-model/tree/main/onnx) wiegen über 900 MB. Audio-Modelle wie [LiveBand](https://arxiv.org/html/2606.03803v1) hören tatsächlich live zu, liefen im Test aber auf einer großen Grafikkarte und liefern Ton statt MIDI, steuern also keine SR18.

## Besser zuhören bringt mehr als ein neuer Generator

Dein Mitspiel-Modus läuft heute in einem festen Tempo. Genau hier ist außerhalb von Google am meisten passiert. Beat This! Live erkennt im Standardtest 86,1 % der Schläge und 72,8 % der Taktanfänge richtig; das ältere BeatNet schafft 75,4 und 46,5 % ([Paper](https://arxiv.org/pdf/2611.34277); genau genommen F1-Werte, ein Mischwert aus verpassten und falschen Schlägen).

**Diese Werte gelten nicht für euer Duo.** Getestet wurde überwiegend an fertigen Aufnahmen mit Schlagzeug, Zahlen für Bass und Gitarre allein fehlen. Die Autoren nennen ihre Fassung selbst noch nicht echtzeitfähig, und am Anfang eines Stücks arbeitet sie deutlich schlechter. Blues schneidet mit 59,5 % bei den Taktanfängen schwächer ab als Rock mit 76,8 %.

Dazu kommt ein Problem, das kein Modell löst: Das Mikrofon hört das Schlagzeug mit, und der Drummer folgt dann sich selbst (Schluss). Die Apple-App Timml hält laut Beschreibung über Lautsprecher das Tempo fest und folgt der Band nur, wenn Kopfhörer benutzt werden ([App Store](https://apps.apple.com/app/id6760490097)). Die Echo-Unterdrückung des Browsers hilft bei der SR18 nicht, weil deren Ton nie durchs Tablet läuft (Schluss). Sauber wird es erst mit dem Bass direkt am Audio-Eingang.

**Die billigste Verbesserung braucht gar kein Modell.** Die App könnte deine gespielten Akzente mit denen der echten Grooves vergleichen und den passendsten auswählen. Dieses Prinzip beschreibt ein [US-Patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9012754); Status und Inhaber sind ungeprüft und sollten vor einem Nachbau des genauen Verfahrens geklärt werden. Der Vorteil (Schluss): Echte Aufnahmen behalten ihr Shuffle-Feeling, statt in ein 16tel-Raster gepresst zu werden.

## Echte Triolen gäbe es nur mit eigenem Training

Ein fertiges, frei nutzbares Modell für Shuffle-Grooves habe ich nicht gefunden. Selbst trainieren wäre möglich: Ein Raster mit zwölf Schritten pro Viertel fasst 16tel und Achteltriolen zugleich (Schluss). Dein Groove MIDI Dataset steht unter CC BY 4.0 ([Google](https://magenta.tensorflow.org/datasets/groove)) und wäre rechtlich eine saubere Grundlage.

Der Engpass sind die Daten. Nur **50 von 1.150 Dateien** tragen Shuffle, Swing oder Blues-Shuffle im Stilnamen, 30 davon sind Purdie-Shuffles; 99 % sind 4/4 (eigene Auszählung des [Datensatzes](https://magenta.tensorflow.org/datasets/groove)). E-GMD fügt nur andere Klänge hinzu, keine neuen Grooves. Der größere Datensatz [GigaMIDI](https://huggingface.co/datasets/Metacreation/GigaMIDI) ist nicht-kommerziell; die Lizenzen weiterer Datensätze wie Lakh, Slakh und ADTOF sind ungeprüft. Die Rechenzeit wäre wohl das kleinste Problem: geschätzt Minuten bis wenige Stunden auf einer kostenlosen Grafikkarte, nicht belegt. Die Arbeit steckt in Datenaufbereitung, Hörtests und Einbau.

## Empfehlung: erst der kleine Test, dann die Anfrage

Aufwand und Risiko sind meine Schätzungen.

| Rang | Schritt | Gewinn | Aufwand | Risiko |
|---|---|---|---|---|
| 1 | **Tap2Drum auf die Labor-Seite**: Modelle mit 2,1 und 4,5 MB umwandeln, im Blindvergleich gegen Googles tap2drum mit denselben Klopf-Eingaben hören | Klare Lizenz, kleiner; Klang offen | klein bis mittel | gering: schlimmstenfalls kein Unterschied |
| 2 | **Behzad Haki anschreiben**: GPL-verträgliche Lizenz für LTA? CC BY für Tap2Drum bestätigt? | Öffnet das inhaltlich beste Modell | sehr klein | gering: vielleicht keine Antwort |
| 3 | **Akzent-Vergleich im Mitspiel-Modus**: passenden echten Groove wählen | Folgt dir, auch im Shuffle | mittel | mittel: hängt an der Anschlag-Erkennung; Patent prüfen |
| 4 | **LTA einbauen**, nur mit Lizenz | Fortlaufende Begleitung | groß | mittel bis hoch: Tempo und Klang ungetestet |
| 5 | **Tempo-Folgen mit Beat This! Live**, nur mit Bass am Direkteingang | Drummer folgt eurem Tempo | groß | hoch: ohne Schlagzeug nie gemessen |
| 6 | **Eigenes Triolen-Modell trainieren** | Shuffles aus dem Modell | groß | hoch: wenig Daten |

Rang 1 lohnt sich selbst bei einem Unentschieden: Ist der Weg über ONNX einmal gebaut, steht er auch für LTA oder ein eigenes Modell bereit. Hörst du keinen Unterschied, würde ich umsteigen, falls dir die unklare Google-Lizenz wichtig ist, und sonst alles lassen, wie es ist. R-VAE-JS, NTU, MIDI-GPT und die Audio-Modelle würde ich nicht weiterverfolgen.

### Offene Fragen

1. Hörst du im Blindvergleich überhaupt einen Unterschied zwischen Tap2Drum und Googles Modell?
2. Gibt Haki LTA frei? Und ist das trotz der Lakh-Trainingsdaten rechtlich sauber? Letzteres wurde nicht geprüft.
3. Lassen sich die Modelle fehlerfrei umwandeln, und wie schnell rechnen sie auf dem Tab S10+? Messwerte gibt es für keines.
4. Wie gut erkennt Beat This! Live den Takt bei Bass und Gitarre ohne Schlagzeug?
5. Laufen Audio-Eingang und USB-MIDI gleichzeitig über den einen USB-Anschluss des Tablets? Nicht recherchiert.
6. Gibt es weitere Modelle? Die GitHub-Suche erfasste nur Namen und Beschreibungen, ist also nicht vollständig.
