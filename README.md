# Taktatlas Berlin

The competition build contains four objective rankings and preserves the earlier study in its atlas and legacy views. [Public site](https://amirm11248.github.io/taktatlas-berlin/)

**DE** Taktatlas Berlin vergleicht 31.757 zusätzliche Busabfahrten pro Werktag am 5. und 7. Januar 2027. Vier Ziele bewerten Reichweite, zusätzliche Einstiegszeit, häufige Versorgungslücken und Wirkung pro planmäßiger Fahrminute. Linie 256 um 07:31 erreicht die meisten Menschen. Linie 395 um 08:11 öffnet insgesamt mehr Zeit zum Einsteigen. Die Ziele und Annahmen bleiben im Vergleich sichtbar.

**EN** Taktatlas Berlin compares 31,757 extra bus departures per weekday for 5 and 7 January 2027. Four objectives measure reach, additional time windows to board, benefits in areas with frequent service gaps and gain per scheduled running minute. Line 256 at 07:31 reaches the most residents. Line 395 at 08:11 opens the most time to board. The atlas preserves the earlier Tuesday and Sunday layers.

[Method and findings](docs/method-v2.md) · [Data contract](docs/data-dictionary.md) · [Test evidence](docs/validation.md) · [Release gates](docs/release-checklist.md)

## Lizenz und Nachnutzung

Der [Quellcode](LICENSE) steht unter der MIT-Lizenz. Eigene Texte, Grafiken und Visualisierungen stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) mit Namensnennung Taktatlas Berlin. Für die verwendeten [Datensätze](docs/sources.md), [Bibliotheken und Schriften](web/public/third-party.txt) gelten die jeweiligen Bedingungen der Anbieter.

## Use the local build

Choose a home district, date and objective in the line ranking. Explore a gap with the keyboard-accessible minute slider and compare the actual timetable with the addition. The v2 proposal brief links to the legacy ranking for comparison. Earlier links with a line, time or simulation continue to use their original study.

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

## Verify and rebuild

- `make verify-public` checks legacy data, the interval and router fixtures, manifest integrity and candidate conservation.
- `make replay` independently reproduces legacy and v2 boarding metrics with Python and C++17.
- `make web qa` builds and exercises the static application from a checkout. `cd web && node benchmark.mjs` tests the GitHub Pages base path and records Chromium timings. `node qa-webkit.mjs` runs the iPhone viewport smoke test when Playwright WebKit is installed.
- `make rebuild` validates the exact frozen inputs under `data/raw/snapshot-01/` using `config/snapshot.json`. It builds v2 in an isolated staging directory and checks every output hash. The snapshot is retained in the original workspace. Do not fetch a later snapshot for this verification.
- `make release` runs raw and public checks, replay, build and browser QA, then compares the static tree to the source package and records checksums. Run `npm ci --prefix web` first. The raw mode uses Python 3.14 and `requirements.txt`.

See the [sources](docs/sources.md) and [input manifest](web/public/v2/sources.json) for provenance and author credits. The source package includes public derived data and excludes raw inputs, contact records, local caches and site-location observations.
