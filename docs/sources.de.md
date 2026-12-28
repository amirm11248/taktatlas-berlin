**Deutsch** | [English](sources.md)

# Daten und Nachnutzung

Die Daten wurden am 26. Dezember 2026 in Berlin abgerufen. Zahlen, vereinfachte Umrisse, abgeleitete Fußwege und modellierte Fahrten sind eigene Bearbeitungen. Die Herausgeber bestätigen die Ergebnisse nicht.

| Herausgeber und Datensatz | Lizenz | Verwendung |
| --- | --- | --- |
| [VBB Verkehrsverbund Berlin-Brandenburg GmbH](https://daten.berlin.de/datensaetze/vbb-fahrplandaten-via-gtfs) | [CC BY 4.0 International](https://unternehmen.vbb.de/digitale-services/datensaetze/) | Kalender, Haltezeiten, Fahrten, Linienverläufe, Wege und Umstiege. Ein Pluszeichen kennzeichnet eine modellierte Zusatzfahrt. |
| [Amt für Statistik Berlin-Brandenburg / Einwohnerdichte 2025 (Umweltatlas)](https://daten.berlin.de/datensaetze/einwohnerdichte-2025-umweltatlas-wfs-b2654f6b) | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/) | Bevölkerungsgewichte der Blöcke und Gewässerflächen |
| [Amt für Statistik Berlin-Brandenburg / Lebensweltlich orientierte Räume (LOR) (01.01.2021)](https://daten.berlin.de/datensaetze/lebensweltlich-orientierte-raume-lor-01-01-2021-wfs-34c86848) | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/) | Planungsräume und daraus abgeleitete Bezirksgrenzen |
| [Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt / Fußgängernetz](https://daten.berlin.de/datensaetze/fussgangernetz-wfs-f1995e5e) | [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) | Öffentliche Fußwege, Wegrichtung und Geometrie |
| [Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen / Schulen](https://daten.berlin.de/datensaetze/schulen-wfs-ebc64e18) | [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) | Hauptstandorte öffentlicher Oberstufenzentren 2026/27 |
| [IHK Berlin / Gewerbedaten](https://daten.berlin.de/datensaetze/gewerbedaten-ihkberlin) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nach Standort zusammengefasste Gewerbeanmeldungen |

Eigene Texte und Gestaltung stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) mit Namensnennung Taktatlas Berlin. Für den Quellcode gilt MIT. Abhängigkeiten behalten ihre jeweiligen Lizenzen, siehe third-party.txt und die npm-Lockdatei. Die Anwendung zeichnet die Karte lokal ohne externe Hintergrundkarte. Für Inter gilt die SIL Open Font License.

Abrufadressen und Prüfsummen stehen in audit.txt. Für die zusätzlichen WFS-Abrufe nutzt src/fetch.py die Geoportal-Dienste lor_2021 und fussgaengernetz in EPSG:25833. Die Anwendung exportiert WGS84-Koordinaten mit dem Längengrad zuerst. Das Manifest enthält für jede veröffentlichte Datendatei die SHA-256-Prüfsumme.
