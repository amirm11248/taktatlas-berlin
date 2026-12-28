[Deutsch](method-v2.de.md) | **English**

# Taktatlas Berlin · Four objectives

The competition candidate uses the 26 December 2026 frozen inputs and Europe/Berlin local time. It compares scheduled morning service on Tuesday 5 and Thursday 7 January 2027, both after the Berlin Christmas school break. The atlas retains the legacy five-minute Tuesday and Sunday study. [Berlin school calendar](https://www.berlin.de/tourismus/infos/1887651-1721039-feiertage-schulferien.html)

Each population block is represented by one point and weighted by its 2025 population. A directed walking graph connects valid points to the full prepared transit network. The model covers 14,939 blocks and 3,897,829 of 3,913,505 residents in the dataset (99.60%). It excludes 153 origins that miss the connector limit of 160 m. The neighbourhood map withholds rates below 90% coverage. In the aggregate exports those areas are flagged and continue to contribute where origins are valid.

## Comparing interventions

The study window is [06:30, 08:30). For a legal pickup at departure second d with walking time w rounded upward, the eligible continuous start interval is [d−T, d−w] clipped to the window. The base case uses T=900 seconds, a walking limit of 720 seconds and a speed of 1.2 m/s. Any direction and transit mode count if boarding is allowed and the trip has an onward permitted alighting. For each block we merge all base intervals, then find how many extra seconds Δ are covered by the new trip outside that union. Grid replays include both endpoints. A lone endpoint has zero continuous duration.

- **Reach** sums the population of blocks with Δ>0. A secondary count requires Δ≥60 seconds.
- **Access** sums population × Δ / 7,200. One resident equivalent is one resident gaining eligibility for the full two-hour window.
- **Equity** uses the same formula within blocks whose pre-intervention success was below 80%. It measures a scheduling and access gap. The group is held fixed within each date across the sensitivity runs.
- **Efficiency** divides Access by scheduled first departure to terminal arrival in minutes. This proxy measures schedule time only. Vehicle and staffing data, turnaround, capacity and running costs need separate review.

## Candidate rules and findings

Scheduled BVG bus trips use extended GTFS mode 700 and verified agency 796, including named MetroBus and express patterns. The reference stratum compares consecutive trips with the same route, direction, ordered stops and permissions. Gaps span 16–40 minutes. Every whole minute at least four minutes from either end is eligible if a usable shifted pickup can overlap the base study window. The proposal copies the earlier trip, including relative times and permissions. It never removes existing service. Other categories, operators, dissimilar patterns and the Sunday atlas are outside this candidate search. No predicted benefit enters the eligibility filter.

Each weekday has 31,757 candidates in 2,548 retained gaps across 140 lines, including 10,458 zero-gain minutes. M76's 840-second example fails the minimum. The retained line 161 example spans 05:40–06:19 at the first stop and has relevant later pickups. Compare the full set before choosing a best candidate for each line, date, home district and objective. Ties use Access, Reach, distance to gap centre, earlier time and ID. Screen downstream spacing on the same pattern and nearby arrivals from overlapping patterns of the same line. Flag variable timings and shape proximity for follow-up.

| Objective | Base leader on both dates | Main result |
|---|---|---|
| Reach | 256 at 07:31 | 9,215 residents with positive gain, 7,199 with at least one minute |
| Access | 395 at 08:11 | 1,881,747 resident-seconds, about 261.35 resident equivalents |
| Equity | 395 at 07:29 | 1,439,925 resident-seconds within the priority group, about 199.99 equivalents |
| Efficiency | 353 at 06:48 | about 13.44 resident equivalents per scheduled minute over 9 minutes |

All fixed pattern/time interventions match across these particular weekdays and have identical boarding outcomes in the supplied snapshot. These dates share the eligible pickup times at the stops linked to residential blocks in this analysis. The whole feed has 69,095 and 69,193 active trip records respectively. Change the threshold or speed and the leaders change. With 10 or 15 minutes added illustration overhead, efficiency favours 399 at 08:27 over 353. Lichtenberg's Access leader is 256 at 07:00. On the common 14,918-block sensitivity sample, switching to interior centroids where available changes the Access leader from 395 at 08:11 to 395 at 07:29.

The legacy result was 256 at 06:50 and 4,821 residents after an outcome-dependent gap filter and five-minute start grid. It remains reproducible. Different candidate domains and success definitions prevent interpreting the new estimate as a change in real-world service.

## Destinations and operating scope

Reroute the full network for the four distinct Tuesday winners and every modelled origin on the same five-minute grid. The Access winner has an additional one-minute check. Count public Oberstufenzentren by unique school code, using 34 sites. Deadline success tests departures starting before 08:00 and uses arrival by 08:00. The other measures are the mean number of schools within 30 minutes and the mean of aggregated IHK registrations within 45 minutes. Business registrations are counted by the source unit and aggregated into 500 m cells. Citywide weighted denominators include people who already had boarding access or benefit through a later transfer.

Line 256 at 07:31 gives 4,637 residents a newly successful school deadline start. The earlier 395 at 07:29 gives 4,524 such residents and adds 6,456 weighted starts, versus 4,788 from 256. The 08:11 Access leader adds zero deadline starts. Separate conditional legacy estimates use their original populations. Example traces show one block origin and its identical school and start in both scenarios.

The router permits direct walks up to 45 minutes, up to three rides, a 12-minute stop-to-destination walk and an 8-minute transfer walk before transfer floors. It applies the largest applicable exported minimum by stop pair, including rules originally specific to routes or trips. It does not assume timed services wait. Pooling can make specific transfers too restrictive or too permissive. This affects destination routing only. The results are scenario estimates. Assess stop access, operating duties, capacity and school access locally before any service decision. All 13 cases on each day recompute baseline success. The earlier 06:15 window holds the base candidate set fixed. The independent 15-minute walking-plus-wait threshold has a different purpose from Berlin's ten-minute frequency objective. [Berlin Nahverkehrsplan](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrsplanung/oeffentlicher-personennahverkehr/nahverkehrsplan/)
