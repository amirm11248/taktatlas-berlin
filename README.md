# Taktatlas Berlin

**Wo hilft ein zusätzlicher Bus am meisten?** In Berlin hängt die Antwort davon ab, ob möglichst viele Menschen profitieren sollen oder ob vor allem dort mehr Einstiegszeit entstehen soll, wo heute häufig eine Verbindung fehlt. Taktatlas zeigt, welche Fahrten sich für eine genauere betriebliche Prüfung anbieten.

**[Taktatlas öffnen](https://amirm11248.github.io/taktatlas-berlin/)** · [Rangliste nach Reichweite](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&objective=reach) · [Karte](https://amirm11248.github.io/taktatlas-berlin/?view=map)

*English* · Where would one extra bus trip help most? Compare potential improvements in morning transit access across Berlin’s twelve districts. [English overview](docs/submission/Short_description_EN.md) · [Methods and results](docs/method-v2.md) · [Validation](docs/validation.md)

![Startseite mit der Berliner Stadtsilhouette, Bus 256 und dem Untersuchungszeitraum von 06:30 bis 08:30 Uhr](docs/screenshots/start.webp)

## Was eine zusätzliche Fahrt verändert

Am Dienstag, **5. Januar**, und Donnerstag, **7. Januar 2027**, vergleicht das Modell jeweils **31.757 mögliche Zusatzfahrten** in 2.548 Fahrplanlücken auf 140 BVG-Buslinien. Jede Variante ergänzt den Fahrplan um genau eine Fahrt. Die Auswertung gibt es für ganz Berlin und alle zwölf Wohnbezirke.

Die **256 um 07:31 Uhr Richtung Zentralfriedhof** eröffnet in Wohnblöcken mit **9.215 Menschen** ein neues Zeitfenster, in dem sie binnen 15 Minuten einsteigen könnten. Für 7.199 von ihnen summiert sich der Gewinn auf mindestens eine Minute. Schon wenige zusätzliche Sekunden zählen für die Reichweite.

| Planungsziel | Erste Wahl in Berlin an beiden Tagen |
| --- | --- |
| Möglichst viele Menschen erreichen | 256 um 07:31 Uhr |
| Insgesamt möglichst viel zusätzliche Einstiegszeit schaffen | 395 um 08:11 Uhr |
| Einstiegszeit in Blöcken mit häufigen Lücken verbessern | 395 um 07:29 Uhr |
| Pro planmäßiger Fahrminute am meisten Einstiegszeit gewinnen | 353 um 06:48 Uhr |

Die späte 395 bringt insgesamt mehr Einstiegszeit als die 256. Wer bis 08:00 Uhr an einer Berufsschule sein muss, profitiert in den getesteten Fällen aber nur von der früheren der beiden Fahrten. [Vergleich der Ziele und Schulwege](docs/method-v2.md)

![Berliner Rangliste nach Reichweite mit der Linie 256 an erster Stelle und den Ergebnissen für benachbarte Abfahrtsminuten](docs/screenshots/rangliste.webp)

## Selbst vergleichen

1. In der [Rangliste](https://amirm11248.github.io/taktatlas-berlin/?view=ranking) Datum, Wohnbezirk und Ziel wählen. Der Bezirk bezieht sich auf den Wohnort der Menschen, die profitieren.
2. Eine Linie auswählen und die Abfahrtsminute mit dem Regler oder den Pfeiltasten verschieben.
3. Zwischen **Fahrplan** und **Mit Zusatzfahrt** wechseln. Auf der Karte lässt sich verfolgen, in welchen Planungsräumen sich der Einstieg verbessert.

![Linie 256 im bestehenden Fahrplan mit Haltestellen und Karte](docs/screenshots/fahrplan.webp)

![Dieselbe Strecke mit der Zusatzfahrt um 07:31 Uhr und den betroffenen Planungsräumen](docs/screenshots/zusatzfahrt.webp)

[Alle vier Ziele](docs/screenshots/ziele.webp) · [Beispiel Pankow](docs/screenshots/pankow.webp) · [Mobile Ansicht](docs/screenshots/mobil.webp) · [Fünf-Minuten-Demo](docs/submission/5-minute_demo_script_DE.md)

## Wie die Rechnung funktioniert

Für jeden Wohnblock ermittelt das Modell, wann man zwischen 06:30 und 08:30 Uhr losgehen und innerhalb von 15 Minuten ein öffentliches Verkehrsmittel erreichen und einsteigen kann. Der Fußweg darf höchstens zwölf Minuten dauern. Im Basismodell gehen Menschen mit 1,2 Metern pro Sekunde.

Bei 16 bis 40 Minuten Abstand zwischen vergleichbaren Fahrten kopiert das Modell die frühere Fahrt und verschiebt sie minutenweise. Zu beiden Fahrten bleiben mindestens vier Minuten Abstand. Nur neu abgedeckte Startzeiten zählen. Für die gesamte Einstiegszeit gewichtet das Modell jede gewonnene Sekunde mit der Bevölkerung des Blocks. Als häufig gelten Lücken dort, wo der Einstieg zuvor bei weniger als 80 Prozent der Startzeiten gelang.

[Rechenregeln und Sensitivitätsanalysen](docs/method-v2.md) · [Datenfelder und Einheiten](docs/data-dictionary.md) · [Methodenbeschreibung auf Deutsch](docs/submission/Methodenbeschreibung_DE.md)

## Offene Daten

| Eingaben vom 26. Dezember 2026 | Verwendung |
| --- | --- |
| VBB-Fahrplan (GTFS) und Berliner Fußgängernetz | Abfahrten, erlaubte Einstiege und Wege zu Haltestellen |
| Einwohnerdichte 2025 und lebensweltlich orientierte Räume (LOR) | Bevölkerung der Wohnblöcke und räumliche Zuordnung |
| Schulstandorte und Gewerbedaten | Zielanalysen und Kontext im Atlas |

[Sechs Quellen mit Lizenzen und Urhebern](docs/sources.md) · [Quellenverzeichnis der Wettbewerbsfassung](web/public/v2/sources.json) · [Datenfeedback](docs/submission/Datenfeedback_DE.md)

## Prüfung und Reproduzierbarkeit

Der [geprüfte Tag](https://github.com/amirm11248/taktatlas-berlin/tree/competition-audited-faa0979cc8e0f652) gehört zum [Manifest faa0979cc8e0f652](web/public/v2/manifest.json). Die [erste Studie](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&legacy=1) verglich 6.435 Varianten am Dienstag. Dort führte die 256 um 06:50 Uhr mit 4.821 Menschen. Der frühere Atlas mit Dienstag und Sonntag bleibt erhalten. Die Wettbewerbsfassung erweitert die Auswahl und wertet Startzeiten kontinuierlich aus.

Nach der Installation im Projektverzeichnis ausführen.

| Befehl | Was geprüft wird |
| --- | --- |
| `make verify-public` | Prüfsummen, Routing, Zeitintervalle, Kandidaten und Ranglisten |
| `make replay` | Unabhängige Nachrechnung der Einstiegsgewinne beider Studien aus den mitgelieferten abgeleiteten Daten |
| `make web qa` | Produktionsbuild, Bedienung im Browser und automatisierte Barrierefreiheit |
| `python3 tools/check_release.py` | Übereinstimmung von Quellarchiv, öffentlichen Daten und Build |

**Vollständiger Neuaufbau der Wettbewerbsrechnung** erfordert zusätzlich Python 3.14 und die ursprünglichen Rohdaten unter `data/raw/snapshot-01/`. Die Dateien müssen zum [Eingabemanifest](config/snapshot.json) passen. `make rebuild` installiert die Python-Abhängigkeiten in einer virtuellen Umgebung, prüft die Eingaben und vergleicht die neu berechneten Ausgaben mit den Referenzwerten. Die Rohdaten sind im Repository nicht enthalten. Ein aktueller Download kann andere Fahrpläne enthalten.

[Validierung](docs/validation.md) · [Prüfprotokoll des Neuaufbaus](evidence/final-rebuild-audit.log) · [Freigabecheckliste](docs/release-checklist.md) · [Version und Prüfsummen](release/RELEASE-faa0979cc8e0f652.md)

## Grenzen der Aussage

Die Zahlen beschreiben potenziellen Zugang laut Fahrplan. Sie sagen weder voraus, wie viele Fahrgäste einsteigen, noch ob Fahrzeuge und Personal verfügbar sind. Die Rechnung verwendet einen Punkt je Wohnblock und erfasst 99,60 Prozent der Bevölkerung im Datensatz. Individuelle Wege, örtliche Barrieren, Verspätungen und Auslastung können das Ergebnis verändern. Für Umstiege bei der Zielanalyse gelten vereinfachte Annahmen.

## Lokal starten

Benötigt werden Node.js 22.23 oder neuer, npm, Python 3, GNU Make und ein C++17-Compiler. Die Browserprüfung nutzt Google Chrome. Im Stammverzeichnis des ausgecheckten Projekts ausführen.

```sh
npm ci --prefix web
make web
npm run preview --prefix web -- --host 127.0.0.1
```

Die von Vite ausgegebene Adresse öffnen. Die statische Website liegt in `web/dist/` und benötigt einen HTTP-Server. Karten und Schriften werden lokal geladen. Für den zusätzlichen iPhone-Test mit installiertem Playwright-WebKit dient `cd web && node qa-webkit.mjs`.

## Orientierung im Repository

| Verzeichnis | Inhalt |
| --- | --- |
| [web](web/) | Oberfläche, [Wettbewerbsdaten](web/public/v2/) und [erste Studie](web/public/data/) |
| [src](src/) und [config](config/) | Rechenmodell, Eingaben und Parameter |
| [tests](tests/), [tools](tools/) und [evidence](evidence/) | Prüfungen, Paketbau und Protokolle |
| [docs](docs/) und [Wettbewerbsunterlagen](docs/submission/) | Methoden, Datenquellen und Kurzfassungen |

## Lizenzen und KI-Einsatz

Der [Quellcode](LICENSE) steht unter der MIT-Lizenz. Eigene Texte, Grafiken und Visualisierungen stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) mit Namensnennung **Taktatlas Berlin**. Für [Daten](docs/sources.md), [Bibliotheken und Schriften](web/public/third-party.txt) gelten die jeweiligen Bedingungen der Anbieter.

OpenAI Codex unterstützte die Entwicklung und Prüfung des Modells und der Web-App sowie die Arbeit an Dokumentation und Wettbewerbsunterlagen. Die Bildschirmaufnahmen stammen aus der geprüften Anwendung.
