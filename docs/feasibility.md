# Study and checks

## Coverage and snapshot

The VBB ZIP contains the 23 December timetable export. Its 42,292 stops and 52,410 transfer rows differ from the planning snapshot by +9 and −117. The calendar resolves to 69,095 active trips on Tuesday 5 January, 69,193 on Thursday 7 January and 38,232 on Sunday 10 January 2027, across the entire feed. Trip 315124156 replaces the older M4 check. The raw sequence still shows Antonplatz 07:07, S Greifswalder Str. 07:11 and S Hackescher Markt 07:28.

The WFS returned 26,613 population polygons, including 15,092 populated features. A point on surface represents each block. Assigning the whole weight to one planning area conserves 3,913,505 residents. The model covers 14,939 block origins and 3,897,829 residents. Every district exceeds 98% population coverage. The map withholds rates below 90% local coverage. Of 542 planning areas, 529 have publishable results. Shading shows area averages. The school map uses the 08:00 deadline measure. The 30-minute school count is available in the details. The list supplies the numeric alternative.

The school layer contains 929 codes, of which 34 are public OSZ. The IHK file has 371,716 distinct registrations. The spatial join retains 371,700. A 500 m square uses the reported location nearest its centre. Duplicate registrations at the same address count separately. Of 2,805 cells, 62 exceed the snap limit. The calculation uses 370,846 registrations. A business registration gives no evidence about employee numbers, jobs, commutes or vacancies.

## Engine

Python, DuckDB, Shapely and PyProj prepare the input. A bounded C++ Dijkstra search builds the walking links. The 152,704 nodes and 209,194 edges came from 5,000-row WFS pages ordered by fid, with unique identifiers checked. Of these edges, 208,269 are public. Split the nearest permitted edge at each projected access point and include the straight connector length. Use directed R edges and bidirectional B edges. Use VBB station paths expressed as equivalent distance at 1.2 m/s, including entrances. Reject connectors above 160 m for blocks and destinations or 90 m for station access. Speeds are applied to the full length.

The schedule parser handles unpadded hours, midnight rollover, the preceding day, calendar additions and removals, ordinary pickup and drop-off permissions and terminal stops. A nonempty frequency table stops import. Search the complete VBB trip sequences without clipping journeys at the city border. Each of three ride rounds considers every boardable departure through the arrival horizon, including overtaking vehicles. Transfer walks use the same graph. Take the longest minimum for each platform pair across transfer rules and 60 seconds when there is no explicit minimum. The approximation can reject valid connections. Timed connections receive no special holding guarantee. Account for direct walks within the tested budget. Destinations outside Berlin are excluded.

The compiled engine was selected for fixed-start comparisons. The 50-origin smoke benchmark considered all 34 school sites and the complete work set for six starts per origin. It took 1.68 seconds elapsed, with 47,448,064 bytes maximum resident memory for the route process on the local Mac. The benchmark was a performance check, not a population sample. A complete run evaluates 358,536 starts per date. No R5, OSM, paid routing service or live API is involved.

## Metrics

At 24 starts from 06:30 to 08:25, morning boarding means a legal vehicle departs no later than 900 seconds after leaving the origin. Any direction counts. An access or final walk may take at most 720 seconds and a transfer walk 480 seconds. Average the binary results by origin population and start time. Walking and waiting averages condition on success. A zero is a modelled failure. An invalid connector is excluded and shown in the coverage denominator.

School and work count distinct school codes within 30 minutes and registrations within 45 minutes. The deadline measure uses the 18 starts strictly before 08:00 and any OSZ arrival by 08:00. It is not a class timetable. Sunday access ignores opening hours. All area summaries use the entire modelled population. The address of a person's actual destination is unknown.

## Pilot and validation

The predeclared selection rule in selection.md yielded 480 scored gaps. The highest score was 8,116 missed population-weighted starts along the pattern. It is a selection score, not a claim about unique riders. The top planning area, Mahlsdorf Nord, contributed 134 valid blocks with 10,306 residents. The matching 395 trips 314634650 and 314634651 leave S Mahlsdorf at 07:19 and 07:39. One virtual copy of the first trip shifts every stop time by +300, +600 or +900 seconds. Each adds 36 minutes of scheduled service. Fleet logistics, layovers and downstream crowding are outside scope.

A repeated baseline and an additional bus three hours later both yielded exactly zero change. No additive run lost boarding, school or work opportunities. The winners for work, boarding and education respectively were 07:24, 07:29 and 07:34 in all five tests. Those tests are five-minute sampling, one-minute sampling, speeds of 1.0 and 1.4 m/s, and Thursday service. The published example deliberately illustrates a changed path available in all variants. An unchanged second path is shown separately. Example selection favours actual use of the new bus, two-leg paths and later feasible departures. The unchanged and changed examples use different destinations and origins.

The method page expresses baseline gains as before-and-after values for Mahlsdorf Nord. For boarding and school arrival by 08:00, add 100 times the respective mean gain divided by 10,306 covered residents to the Tuesday baseline percentage. The 07:34 school result is 69.973% + 100 × 642 / 10,306 ≈ 76.2%. The 07:29 boarding result is about 89% versus 86%. These boarding rates use whole percentages to avoid spurious precision from the rounded export. For business access, add the per-person gain directly to the baseline mean before rounding.

The Rahel-Hirsch-Schule example departs home at 07:20 in the baseline and 07:35 in the last variant. At Lemkestr./Kieler Str. the modelled 395 leaves at 07:42, arrives Hönower Str./Riesaer Str. at 07:47 and allows three minutes before the 195 departs at 07:50. That exceeds the two-minute minimum. The final walk takes 96 seconds, arriving at 07:58:36. One missed connection could change this result.

The exported journeys and every public CSV row have automated checks. The synthetic networks exercise overtaking, exact thresholds, walking alone, missing links, duplicate platforms, pickup restrictions, missed and forbidden transfers and an extra second ride. The examples have not been independently field-walked. A separate [district audit](spotcheck.txt) reconstructs 12 additional Tuesday paths, three each with zero, one, two or three rides. Automated checks against raw trip IDs, stop sequences, permissions, calendars and times were followed by a review of the transfer intervals. At Hermannplatz the example allows exactly one minute, and the connection at Kleistpark has three seconds above the modelled minimum. These illustrate why the results describe timetable possibilities only. A full entrance, accessibility and barrier inspection, alternate business grids, population-register reconciliation and an external route-planner comparison remain open. Direct access links can cross an obstacle. A result is a schedule estimate, not guaranteed journey advice.

## AI use

OpenAI Codex assisted with analysis design, implementation, bilingual text, tests and documentation. An AI-generated design study informed the layout. The decorative bus illustration is AI-generated. All displayed geography, values and trip examples come from the processing pipeline. No generated map image or invented transit values are shipped.

## Repeatability

A second run using the frozen routing inputs reproduced both 358,536-row files byte for byte. The measured wall times for the repeat were 44.24 seconds on Tuesday and 24.88 seconds on Sunday. The route processes peaked at 59,703,296 and 56,246,272 bytes RSS respectively. These measurements exclude import and link preprocessing.
