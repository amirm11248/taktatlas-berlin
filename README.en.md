[Deutsch](README.md) | **English**

# Taktatlas Berlin

**Where would one extra bus help most?** The answer depends on whether Berlin wants to reach as many people as possible or improve access where gaps in service are frequent. Taktatlas helps planners identify trips worth examining for operational feasibility.

**[Open Taktatlas](https://amirm11248.github.io/taktatlas-berlin/)** · [Rank by reach](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&objective=reach) · [Map](https://amirm11248.github.io/taktatlas-berlin/?view=map)

![Overview showing the Berlin skyline, bus 256 and the study period from 06:30 to 08:30](docs/screenshots/en/start.webp)

## What one extra trip changes

For Tuesday **5 January** and Thursday **7 January 2027**, the model compares **31,757 possible extra departures per day** in 2,548 timetable gaps across 140 BVG bus lines. Each scenario adds exactly one trip. Results are available for Berlin as a whole and for all twelve districts of residence.

The **07:31 departure on line 256 towards Zentralfriedhof** creates a new window for boarding within 15 minutes in residential blocks home to **9,215 people**. For 7,199 of them, the extra time adds up to at least one minute. Even a gain of a few seconds counts towards reach.

| Planning objective | Top choice for Berlin on both days |
| --- | --- |
| Reach as many residents as possible | 256 at 07:31 |
| Maximise total additional time available to board | 395 at 08:11 |
| Improve boarding access in blocks with frequent gaps | 395 at 07:29 |
| Gain the most boarding time per scheduled minute of running time | 353 at 06:48 |

The later 395 creates more boarding time overall than the 256. Of these two trips, only the earlier one helps anyone reach a vocational school by 08:00 in the cases tested. [Compare objectives and school journeys](docs/method-v2.md)

![Berlin ranking by reach with line 256 in first place and results for nearby departure times](docs/screenshots/en/rangliste.webp)

## Explore the results

1. Choose a date, home district and objective in the [line ranking](https://amirm11248.github.io/taktatlas-berlin/?view=ranking). The district refers to where the people who benefit live.
2. Select a line and adjust the departure minute with the slider or arrow keys.
3. Switch between **Timetable** and **With extra trip**. The map shows which planning areas gain boarding access.

![Existing timetable for line 256 with stops and route map](docs/screenshots/en/fahrplan.webp)

![The same route with the extra 07:31 trip and affected planning areas](docs/screenshots/en/zusatzfahrt.webp)

[All four objectives](docs/screenshots/en/ziele.webp) · [Pankow example](docs/screenshots/en/pankow.webp) · [Mobile view](docs/screenshots/en/mobil.webp) · [User guide](docs/guide.en.md) · [Five-minute demo in German](docs/submission/5-minute_demo_script_DE.md)

## How the model works

For each residential block, the model finds the times between 06:30 and 08:30 when someone could leave home and board public transport within 15 minutes. Walking time is capped at twelve minutes. The base case assumes a walking speed of 1.2 metres per second.

For gaps of 16 to 40 minutes between comparable trips, the model copies the earlier trip and shifts it in one-minute steps, keeping at least four minutes clear of both existing trips. Only newly covered start times count. To measure total additional boarding time, the model weights each second gained by the block’s population. Blocks where boarding was previously possible for less than 80% of start times are classified as having frequent gaps.

[Calculation rules and sensitivity analysis](docs/method-v2.md) · [Fields and units](docs/data-dictionary.md) · [Competition methodology in German](docs/submission/Methodenbeschreibung_DE.md)

## Open data

| Inputs retrieved on 26 December 2026 | Use |
| --- | --- |
| VBB timetable (GTFS) and Berlin pedestrian network | Departures, boarding permissions and walks to stops |
| Population density 2025 and Berlin planning areas (LOR) | Residential block weights and geographical assignment |
| School locations and business registrations | Destination analysis and context in the atlas |

[Six sources, licences and attribution](docs/sources.md) · [Competition source inventory](web/public/v2/sources.json) · [Data feedback in German](docs/submission/Datenfeedback_DE.md)

## Verification and reproducibility

The [audited tag](https://github.com/amirm11248/taktatlas-berlin/tree/competition-audited-faa0979cc8e0f652) corresponds to [manifest faa0979cc8e0f652](web/public/v2/manifest.json). The [original study](https://amirm11248.github.io/taktatlas-berlin/?view=ranking&legacy=1) compared 6,435 Tuesday departures. Line 256 at 06:50 led with 4,821 residents. The original Tuesday and Sunday atlas remains available. The competition study expands the candidate set and evaluates start times continuously.

After [installation](#run-locally), run these commands from the project root.

| Command | What it checks |
| --- | --- |
| `make verify-public` | Checksums, routing, time intervals, candidates and rankings |
| `make replay` | Independent recalculation of boarding gains for both studies using the included derived data |
| `make web qa` | Production build, browser interactions and automated accessibility checks |
| `python3 tools/check_release.py` | Consistency of the source archive, public data and build |

**Rebuilding the competition analysis from scratch** also requires Python 3.14 and the original raw inputs under `data/raw/snapshot-01/`. Files must match the [input manifest](config/snapshot.json). `make rebuild` installs Python dependencies in a virtual environment, verifies the inputs and compares the new outputs with the reference values. The repository excludes raw inputs. A fresh download may contain different timetables.

[Validation](docs/validation.md) · [Rebuild log](evidence/final-rebuild-audit.log) · [Release checklist](docs/release-checklist.md) · [Version and checksums in German](release/RELEASE-faa0979cc8e0f652.md)

## Limitations

The figures describe potential access under the published timetable. They cannot predict ridership or establish whether vehicles and staff are available. The model uses one point per residential block and covers 99.60% of the population in the dataset. Individual routes, physical barriers, delays and crowding may change the outcome. The destination analysis uses simplified transfer rules.

## Run locally

Install Node.js 22.23 or later, npm, Python 3, GNU Make and a C++17 compiler. Browser tests use Google Chrome. Run the following from the project root.

```sh
npm ci --prefix web
make web
npm run preview --prefix web -- --host 127.0.0.1
```

Open the address printed by Vite. The static site in `web/dist/` requires an HTTP server. Maps and fonts load locally. With Playwright WebKit installed, run the additional iPhone test using `cd web && node qa-webkit.mjs`.

## Repository structure

| Directory | Contents |
| --- | --- |
| [web](web/) | Interface, [competition data](web/public/v2/) and [original study](web/public/data/) |
| [src](src/) and [config](config/) | Model, inputs and parameters |
| [tests](tests/), [tools](tools/) and [evidence](evidence/) | Checks, packaging and logs |
| [docs](docs/) and [competition materials](docs/submission/) | Methods, sources and summaries |

## Licences and AI disclosure

The [source code](LICENSE) is licensed under MIT. Original text, graphics and visualisations are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with attribution to **Taktatlas Berlin**. [Data](docs/sources.md), [libraries and fonts](web/public/third-party.txt) retain their respective providers’ terms.

OpenAI Codex assisted with development and testing of the model and web app, documentation and competition materials. The screenshots were captured from the verified application.
