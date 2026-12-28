[Deutsch](validation.de.md) | **English**

# Local verification

The frozen inputs and route model were checked on 27 December 2026 on Darwin arm64 with 8 GiB RAM. See the [baseline log](../evidence/base.log) for exact starting versions, checksums and test timings.

| Check | Result and evidence |
|---|---|
| Legacy reconstruction | Rebuilt from frozen files at the starting commit with no tracked data change. Independent replay checked all 6,435 departures. [Raw baseline](../evidence/raw.log) |
| v2 reconstruction | A clean staging directory rebuilt all delivered v2 output hashes from the locked inputs. The full command reported 3,423.05 wall seconds and 911,523,840 bytes maximum resident set size. Desktop activity can affect wall time. [Rebuild](../evidence/rebuild.log) |
| Interval and routing fixtures | Seven router tests and 250 randomized interval checks across exact and sampled grids passed. Two interval test methods cover oracle and boundary cases. [Release output](../evidence/final.log) |
| Independent boarding replay | C++ bitset replay matched all 825,682 metropolitan candidate-scenario metric arrays and the origin baselines. Python contracts verify all 104 per-line ranking lists against every opportunity and its area contributions. [Replay](../evidence/replay.log) |
| Walking graph | SciPy matched 2,838 distances from 144 stratified origins on the same directed graph. A second origin construction analysed 14,918 common blocks. It changed one leading departure time. [Sensitivity](../evidence/representative.log) |
| Scheduled platforms | 36 of 36 independent raw feed extractions match departure, trip, first alighting and arrival. All 12 districts represented, zero 15-minute flips. [Timetable](../web/public/v2/timetable.csv) |
| Schools from public platforms | Separate Python trip scans match every reachable school arrival at the 36 fixed cases, including 6 walk-only, 11 one-ride, 11 two-ride and 8 three-ride fastest itineraries. Median absolute discrepancy 0 s, 36/36 within 8 minutes. A one-second test-harness rounding error was fixed using the same raw metre inputs for both engines. [School comparison](../web/public/v2/school-check.csv) |
| First-party destination reroutes | Four objective leaders tested citywide on the five-minute grid. The Access leader also tested every minute. All before/after destination sums are additive. [Reroute evidence](../evidence/destinations.log) |
| Browser | Production Chromium suite at 320, 375, 768, 1024, 1280 and 1440 widths with axe, keyboard, dark and light, motion variants and stale-data tests. Independent benchmark exercises the Pages path, sharing, navigation, touch emulation and 200% zoom. [Browser benchmark](../evidence/performance.log) |

These checks use the same frozen public VBB timetable. They independently verify arithmetic, routing and that source's timetables. They do not measure planner agreement on independent feeds, personal mobility, physical barriers or operational feasibility. No field visits, screen-reader audit or actual iOS device test were performed. The field observation step was declined. At the time of this local audit, remote CI and live checks were still pending.

The input manifest records the date of retrieval. The original process did not log exact UTC retrieval timestamps. The raw archive includes input records whose redistribution is unnecessary. Public reproducibility covers all boarding metrics through anonymised links and weights. The exact raw files are required for rebuilding geometry and destinations.

## Predeployment re-audit

The raw stop-time audit checks all 5,536,778 stop-time rows, the complete set of relevant legal stop/departure pairs for both days and the legality of all published destination trace legs. It reconciles 133,935 unique legal platform and departure-time pairs per date at the walking-linked platforms. The destination router now ignores pickups that lack an onward legal drop-off. The corrected Tuesday baseline matches the original byte for byte. See [route evidence](../evidence/route-audit.log), [destination rerun](../evidence/destination-audit.log) and [raw domain audit](../evidence/raw-boarding-audit.log).

The desk audit found 29 straight block connectors with at least 5 metres of overlap with mapped water, including 20 that pass the existing distance limit (828 residents). The largest retained overlap in the sample was 74.0 metres at Eiswerder. Disabling access from all 20 modelled blocks while holding the priority cohort fixed left all four citywide Tuesday leaders and their gains unchanged. Polygon overlap can mean a bridge, an elevated route or a modelling error. It establishes no physical finding. [Connector audit](../evidence/connector-audit.log)

The predeployment rebuild reproduced every data file hash under `faa0979cc8e0f652`. It took 1,433.03 wall seconds with a reported maximum resident set size of 800,079,872 bytes. The destination rerun reproduced the earlier two destination files byte for byte, and the 36-case school check export matched byte for byte. [Clean re-audit rebuild](../evidence/final-rebuild-audit.log)
