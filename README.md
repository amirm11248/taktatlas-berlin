# Taktatlas Berlin

[Interaktive Website · Interactive site](https://amirm11248.github.io/taktatlas-berlin/) · [Rangliste](https://amirm11248.github.io/taktatlas-berlin/?view=ranking) · [Daten und Methode](https://amirm11248.github.io/taktatlas-berlin/?view=method)

Wo hilft ein zusätzlicher Bus am meisten? Die Berliner Rangliste und zwölf Bezirksranglisten vergleichen mögliche Abfahrten anhand der Wohnbevölkerung, die damit erstmals für mindestens eine getestete Startzeit innerhalb von 15 Minuten einsteigen könnte. Die Karte zeigt den bisherigen Fahrplan. Alle Schätzungen beruhen auf offenen Daten.

Where would one more bus help most? Taktatlas Berlin compares 6,435 simulated Tuesday departures in 480 timetable gaps. The bilingual overview follows one simulated morning trip as you scroll. The separate ranking compares 92 existing bus lines by the number of residents who could newly board within 15 minutes for at least one tested morning start. One extra departure on line 256 at 06:50 leads with 4,821 potential beneficiaries.

Open `?view=ranking` to choose a line, rank by district or search for a neighbourhood. A link such as `?view=ranking&line=169` opens that proposal. Move the departure time to see how the estimate changes, follow a sample walk to a stop and explore the affected neighbourhoods on the map. The map shows the original timetable, including school and business access. The ranking estimates access, not actual ridership. It cannot establish operating feasibility. The source retains the original single-line analysis for reproducibility.

## Lizenz und Nachnutzung

Der [Quellcode](LICENSE) steht unter der MIT-Lizenz. Eigene Texte, Grafiken und Visualisierungen stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) mit Namensnennung Taktatlas Berlin. Für die verwendeten [Datensätze](docs/sources.md), [Bibliotheken und Schriften](web/public/third-party.txt) gelten die jeweiligen Bedingungen der Anbieter.

## [Vorher und nachher · Interactive simulation](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&simulate=1)

Compare a scheduled morning with one added departure. Change the departure minute, inspect an area and check the sensitivity of the result to walking speed and start times. The five leading citywide proposals also have a separate school and business comparison.

Run `python3 src/replay.py` on Python 3.11+ to reproduce all 6,435 boarding estimates under five scenarios using the included coordinate-free network. See [validation and file formats](docs/feasibility.md#interactive-simulation-and-robustness-checks).

## Frequent gaps

[Compare residents with frequent gaps](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&focus=limited). In the Tuesday model, 137,392 people live in blocks where at least 5 of 24 morning starts miss the 15-minute boarding window. Repeating the ranking for this group leaves line 256 first, moves line 169 from third to second and moves line 161 from second to eighth. The 80% cutoff is an analytical choice. See the [selection method](docs/selection.md) for calculation details.

## Local comparisons

Choose a district to rerank every candidate by where residents live. For example, [line 101 in Steglitz-Zehlendorf](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&district=Steglitz-Zehlendorf&line=101&time=07%3A15) leads locally with 3,449 potential beneficiaries. The [full departure table](web/public/data/departures.csv) contains one row per proposal. On the method page a separate study compares access to school, transit and businesses in Mahlsdorf Nord.

## View the app

The site runs entirely from static files. On the original Mac, double-click **Taktatlas.command** to open the built app. No account or map API is needed. The map, fonts and timetable results are local. The site follows your device’s appearance until you use the sun or moon beside the language selector. Only your language and appearance choices are saved in the browser.

From a source download, use Node 22.23 or later, npm, make and Python 3.

```sh
cd web
npm ci
cd ..
make web
cd web
npm run preview -- --host 127.0.0.1
```

Open the URL Vite prints. The source package includes aggregated results. This build requires no raw data. Serve the complete contents of `web/dist` over HTTP(S). Direct file opening of index.html cannot load the data. A static host must serve .mjs as JavaScript. Keep the downloadable source archive with the site.

## Check the result

- `python3 tests/check_data.py --public` verifies the ranking, manifest, city totals, all area/day records, scenario gains and the paired examples.
- `make qa` after the web build starts a temporary local server, exercises the production UI with installed Chrome via Playwright and checks accessibility with axe. Screenshots go to `web/reports/`.
- `make verify` in the analysis workspace checks the router fixtures and the raw feed as well. `make release` runs those tests, builds the app and runs browser QA.

## Recompute

Use Python 3.14, curl, a C++17 compiler and the locked Python packages. After installing npm dependencies run `make rebuild` in a separate clean workspace. The stages are `make pilot` (includes `make probe`), `make baseline`, `make scenarios` and `make release`. The inputs change on the publishers' servers. To reproduce this specific analysis, place the frozen files and paths directory under `data/raw/snapshot-01/` first. The original workspace retains them. The downloadable source excludes raw files, caches, personal contact data, individual business addresses and block-level traces. Never import untrusted pickle caches.

The build is pinned to the study dates, input schema, population, 34 school sites and selected pilot. A later feed can have different identifiers, service dates and shapes. A changed snapshot requires a new audit, researcher review of the public copy and updated regression tests. The study configuration is a record of the fixed experiment. Changing it alone does not reconfigure the compiled router.

Read [method and validation](docs/feasibility.md), [credits](docs/sources.md), [selection policy](docs/selection.md), [snapshot log](docs/audit.txt) and [code licence](LICENSE). The app contains the German and English explanation for visitors.
