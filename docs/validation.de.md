**Deutsch** | [English](validation.md)

# Lokale Überprüfung

Am 27. Dezember 2026 wurden die eingefrorenen Eingaben und das Routenmodell auf Darwin arm64 mit 8 GiB Arbeitsspeicher geprüft. Das [Ausgangsprotokoll](../evidence/base.log) enthält Versionen, Prüfsummen und Laufzeiten.

| Prüfung | Ergebnis und Nachweis |
|---|---|
| Erste Studie | Der Neuaufbau aus den eingefrorenen Dateien beim Ausgangscommit änderte keine versionierten Daten. Die unabhängige Nachrechnung umfasste alle 6.435 Abfahrten. [Ausgangsrechnung](../evidence/raw.log) |
| Neuaufbau von v2 | In einem leeren Arbeitsverzeichnis stimmten alle Prüfsummen der v2-Ausgaben mit den Referenzen überein. Laufzeit 3.423,05 Sekunden bei maximal 911.523.840 Byte residentem Speicher. Andere Anwendungen können die Laufzeit beeinflussen. [Neuaufbau](../evidence/rebuild.log) |
| Intervalle und Routen | Sieben Routentests und 250 zufällige Intervallvergleiche für exakte Rechnungen und Zeitraster bestanden. Zwei Testmethoden prüfen Referenzwerte und Grenzfälle. [Testausgabe](../evidence/final.log) |
| Unabhängige Nachrechnung des Einstiegs | Die C++-Nachrechnung mit Bitmengen bestätigte alle 825.682 stadtweiten Kennzahlensätze für Varianten und Szenarien sowie die Ausgangswerte der Startpunkte. Python-Prüfungen gleichen alle 104 Linienranglisten mit sämtlichen Varianten und Gebietsbeiträgen ab. [Nachrechnung](../evidence/replay.log) |
| Fußwegenetz | SciPy bestätigte 2.838 Distanzen von 144 geschichtet ausgewählten Ausgangspunkten im selben gerichteten Graphen. Eine alternative Punktwahl für 14.918 gemeinsame Blöcke änderte eine führende Abfahrtszeit. [Sensitivität](../evidence/representative.log) |
| Fahrplan an Haltepositionen | 36 von 36 unabhängigen Rohdatenabfragen stimmen bei Abfahrt, Fahrt, erstem Ausstieg und Ankunft überein. Alle zwölf Bezirke sind vertreten. Kein Ergebnis wechselte die Seite der 15-Minuten-Grenze. [Fahrplan](../web/public/v2/timetable.csv) |
| Schulen ab öffentlichen Halten | Eine separate Python-Suche bestätigte alle erreichbaren Schulankünfte der 36 Prüffälle. Die schnellsten Wege waren 6 reine Fußwege und 11, 11 bzw. 8 Wege mit einer, zwei bzw. drei Fahrten. Median der absoluten Abweichung 0 s, 36 von 36 innerhalb von acht Minuten. Gleiche Rohdistanzen in Metern für beide Verfahren behoben einen Rundungsfehler von einer Sekunde im Test. [Schulvergleich](../web/public/v2/school-check.csv) |
| Erneute Zielberechnung | Die vier Spitzenfahrten wurden stadtweit im Fünfminutenraster geprüft, die beste Fahrt für Erreichbarkeit auch minutengenau. Alle Zielsummen vor und nach der Änderung sind additiv. [Zielprüfung](../evidence/destinations.log) |
| Browser | Chromium prüfte den Produktionsbuild bei 320, 375, 768, 1024, 1280 und 1440 Pixeln Breite mit axe, Tastatur, heller und dunkler Darstellung, Bewegungsvarianten und veralteten Daten. Der separate Leistungstest umfasst den Pages-Pfad, Teilen, Navigation, Touch-Emulation und 200 % Zoom. [Leistungstest](../evidence/performance.log) |

Alle Prüfungen verwenden denselben eingefrorenen VBB-Fahrplan. Sie bestätigen Rechenwege, Routen und Fahrplandaten dieser Quelle unabhängig voneinander. Sie messen weder die Übereinstimmung mit Auskunftssystemen auf anderer Datenbasis noch individuelle Mobilität, physische Barrieren oder betriebliche Machbarkeit. Ortsbesuche wurden ausgeschlossen. Es gab keine Prüfung mit Screenreader oder echtem iOS-Gerät. Zum Zeitpunkt dieser lokalen Prüfung standen GitHub CI und die Überprüfung der veröffentlichten Website noch aus.

Das Eingabemanifest dokumentiert den Abruftag. Genaue UTC-Zeitstempel fehlen im ursprünglichen Protokoll. Die Rohdaten enthalten Einträge, deren Weitergabe für die Nachrechnung entbehrlich ist. Anonymisierte Verbindungen und Gewichte ermöglichen die öffentliche Nachrechnung aller Einstiegskennzahlen. Für Geometrien und Zielberechnungen sind die ursprünglichen Rohdateien erforderlich.

## Erneute Prüfung vor der Veröffentlichung

Die Prüfung umfasste alle 5.536.778 Haltezeitzeilen, alle relevanten zulässigen Kombinationen aus Halt und Abfahrtszeit beider Tage sowie sämtliche veröffentlichten Abschnitte der Beispielwege. Je Tag wurden 133.935 eindeutige zulässige Kombinationen an fußläufig angebundenen Haltepositionen abgeglichen. Die Zielsuche ignoriert Einstiege ohne späteren zulässigen Ausstieg. Der korrigierte Ausgangszustand am Dienstag stimmt bytegenau mit dem ursprünglichen überein. [Routen](../evidence/route-audit.log) · [Zielberechnung](../evidence/destination-audit.log) · [Rohdaten](../evidence/raw-boarding-audit.log)

Bei 29 geraden Blockanschlüssen lagen mindestens fünf Meter über kartierten Gewässerflächen. Davon erfüllten 20 die Entfernungsgrenze (828 Menschen). Die größte berücksichtigte Überlappung betrug 74,0 Meter bei Eiswerder. Als wir alle 20 Blöcke bei gleichbleibender Schwerpunktgruppe vom Zugang ausschlossen, blieben die vier stadtweiten Spitzenfahrten am Dienstag und ihre Gewinne unverändert. Eine Überschneidung kann auf eine Brücke, einen erhöhten Weg oder einen Modellfehler hindeuten. Sie erlaubt keine Feststellung über die Verhältnisse vor Ort. [Anschlussprüfung](../evidence/connector-audit.log)

Der letzte Neuaufbau vor der Veröffentlichung bestätigte alle Dateiprüfsummen für `faa0979cc8e0f652`. Er dauerte 1.433,03 Sekunden bei maximal 800.079.872 Byte residentem Speicher. Beide Zieldateien und der Export der 36 Schulprüfungen stimmten bytegenau mit den vorherigen Dateien überein. [Prüfprotokoll](../evidence/final-rebuild-audit.log)
