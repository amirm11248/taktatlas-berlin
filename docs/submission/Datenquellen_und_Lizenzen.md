# Data and reuse

Downloaded 26 December 2026 in Berlin. The figures, simplified outlines, derived walking links and modelled journeys are transformations. The publishers do not endorse the results.

| Publisher and dataset | Terms | Use |
| --- | --- | --- |
| [VBB Verkehrsverbund Berlin-Brandenburg GmbH](https://daten.berlin.de/datensaetze/vbb-fahrplandaten-via-gtfs) | [CC BY 4.0 International](https://unternehmen.vbb.de/digitale-services/datensaetze/) | Calendar, stop times, trips, shapes, pathways, transfers. The plus sign denotes a modelled vehicle. |
| [Amt für Statistik Berlin-Brandenburg / Einwohnerdichte 2025 (Umweltatlas)](https://daten.berlin.de/datensaetze/einwohnerdichte-2025-umweltatlas-wfs-b2654f6b) | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/) | Block weights, water polygons |
| [Amt für Statistik Berlin-Brandenburg / Lebensweltlich orientierte Räume (LOR) (01.01.2021)](https://daten.berlin.de/datensaetze/lebensweltlich-orientierte-raume-lor-01-01-2021-wfs-34c86848) | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/) | Planning areas and derived district outlines |
| [Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt / Fußgängernetz](https://daten.berlin.de/datensaetze/fussgangernetz-wfs-f1995e5e) | [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) | Public walking edges, direction, geometry |
| [Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen / Schulen](https://daten.berlin.de/datensaetze/schulen-wfs-ebc64e18) | [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) | 2026/27 main sites of public Oberstufenzentren |
| [IHK Berlin / Gewerbedaten](https://daten.berlin.de/datensaetze/gewerbedaten-ihkberlin) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Business registration counts aggregated by location |

The original text and design are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with credit to Taktatlas Berlin. The code is under MIT. Dependencies keep their original terms. See the included third-party.txt and npm lockfile. Map geometry is drawn locally, with no external basemap. Inter is distributed under the SIL Open Font License.

Data collection URLs and checksums are in audit.txt. The additional WFS downloads use the Geoportal services lor_2021 and fussgaengernetz in EPSG:25833, see src/fetch.py. The app exports WGS84 longitude first. The study snapshot's distribution manifest records each published data file's SHA-256 digest.

Berlin Open Data nennt für VBB CC BY. Der Anbieter spezifiziert für seine Fahrplandaten CC BY 4.0 International. Die unveränderten Anbieterbedingungen gelten auch für abgeleitete Dateien. Dateigrößen, Abrufquellen und Prüfsummen stehen im Eingabemanifest. [VBB-Lizenzbeschreibung](https://unternehmen.vbb.de/digitale-services/datensaetze/) · [Eingabemanifest](../../web/public/v2/sources.json)
