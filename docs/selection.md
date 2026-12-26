## Citywide ranking

The current ranking uses the original candidate filter below, retaining every gap with a positive score. The earlier journey is copied along its entire stop pattern. We test every whole-minute offset that leaves at least four minutes before and after the new departure at the initial stop. Each proposal runs independently against the same Tuesday timetable.

For each of 24 home departure times in each included block, check whether any vehicle can be boarded within 15 minutes, including walking. Check the baseline against the full routing engine. If a previously unsuccessful start can now board the added trip, include the population of that block once, even if several starts or stops improve. Count the union of blocks for each proposal. Do not sum across proposals.

Keep the largest population gain on each line. Break ties by the population-weighted count of newly successful starts, proximity to the middle of the gap and earlier departure, in that order. Display equal line totals in line number order. Sample trips illustrate a successful start from a block in the most affected area. The district selector repeats the calculation for each of the 12 districts using the residential block’s planning area. A district winner can use a different gap or departure than the citywide winner. The search box filters the selected ranking without changing ranks. Lines with no positive gains are omitted.

In departures.csv, template_trip_id identifies the earlier VBB trip whose stopping pattern is copied. Times are local at its first stop. Each district column counts residents of that district. The 12 counts sum to Berlin within a row. A resident may benefit in several rows. Maxima across districts can refer to different trips and must not be added. In ranking.json the routes and districts fields hold the winning trips and all minute alternatives in each winning gap. Times there are seconds after local midnight.

The score measures potential reach in the model. It does not account for people's actual travel times, desired directions, capacity, vehicle schedules, delays or cost. A one-minute difference can change the result because the home starts are sampled every five minutes. Review times against live operational constraints before planning service.

## Original single-line pilot, retained for replication

Before scenario runs, rank Tuesday BVG numeric bus patterns with consecutive matching runs 16–40 minutes apart, first departure in 06:30–07:40. Require no parallel departure of that route in the same direction at the start inside the gap. Score each gap by missed resident-starts at walkable stops between the passing times. Count each origin/start once. Select the highest score and its most affected planning area. Include every valid origin of that area. Round quarter, half and three-quarter offsets to the nearest minute. Do not select by simulated gains.

## Frequent gaps

The optional frequent gaps comparison applies the atlas’s existing below-80% threshold at block level. At 24 sampled starts, at least five failures qualify. We fix this group using the original Tuesday timetable and repeat every proposal, counting only gains within this group. A gain at a single start is enough. A block can still have frequent gaps after the change. The cutoff is an analytical choice, not a public service standard. In departures.csv, columns prefixed with limited_ contain these counts. In ranking.json, limited holds the corresponding citywide and district rankings. A change in position can reflect both the best time for that line and which other lines still have a positive gain.
