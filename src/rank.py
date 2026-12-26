"""Simulate one additional trip at a time against the unchanged Tuesday network."""

from select_pilot import scores, schedule, near, idx, failed, origins
from common import cache, rows, out, json, collections, csv

# Cross-check all starts against the full routing engine before scoring.
with (cache / "tue").open() as baseline:
    for row, record in enumerate(baseline):
        i, board = map(int, record.split()[:2])
        assert (board < 0) == (23400 + row % 24 * 300 in failed[i]), (i, row)
    assert row + 1 == len(failed) * 24
stops = {r["stop_id"]: r["stop_name"].replace(" (Berlin)", "") for r in rows("stops")}
study = json.loads((out / "study.json").read_text())
areas = study["areas"]
# The atlas flags blocks with success in fewer than 80% of 24 starts.
limited = {i for i, starts in failed.items() if len(starts) >= 5}
assert sum(origins[i][1] for i in limited) == areas["Berlin"]["days"][0]["poor"]
best = collections.defaultdict(dict)
observations = []


def hm(t):
    return f"{t // 3600:02}:{t // 60 % 60:02}"


district_names = sorted({a["district"] for a in areas.values() if a["district"]})
tested = 0
for _, k, h, _, x, y in scores:
    _, _, line, _, head, _, calls = schedule[k]
    variants = collections.defaultdict(list)
    for shift in range(240, y - x - 239, 60):
        tested += 1
        improved = {}
        for stop, _, dep, pickup, _ in calls:
            if not pickup:
                continue
            for i, walk in near[idx[stop]]:
                for start in sorted(failed[i]):
                    if start + walk <= dep + shift <= start + 900:
                        improved.setdefault((i, start), (stop, dep + shift))
        row = [line, schedule[k][0], hm(x), hm(y), hm(x + shift)]
        for scope, changes in (
            ("all", improved),
            ("limited", [entry for entry in improved if entry[0] in limited]),
        ):
            blocks = {i for i, _ in changes}
            by = collections.Counter()
            for i in sorted(blocks):
                zone, residents = origins[i][:2]
                by[zone] += int(residents)
            districts = {areas[z]["district"] for z in by}
            totals = collections.Counter()
            for i, _ in changes:
                zone, residents = origins[i][:2]
                totals[areas[zone]["district"]] += int(residents)
            row.extend(
                [
                    sum(by.values()),
                    *[
                        sum(n for z, n in by.items() if areas[z]["district"] == d)
                        for d in district_names
                    ],
                ]
            )
            for district in ["", *sorted(districts)]:
                zones = [
                    (z, n)
                    for z, n in by.most_common()
                    if not district or areas[z]["district"] == district
                ]
                people = sum(n for _, n in zones)
                if not people:
                    continue
                main = zones[0][0]
                i, start = min((i, t) for i, t in changes if origins[i][0] == main)
                stop, board = improved[i, start]
                sample = dict(leave=start, stop=stops[stop], board=board)
                variants[scope, district].append(
                    dict(time=x + shift, people=people, zones=zones, sample=sample)
                )
                opportunities = totals[district] if district else sum(totals.values())
                key = (people, opportunities, -abs(y - x - 2 * shift), -x - shift)
                if (
                    line not in best[scope, district]
                    or key > best[scope, district][line][0]
                ):
                    best[scope, district][line] = (
                        key,
                        dict(
                            trip=schedule[k][0],
                            line=line,
                            start=stops[calls[0][0]],
                            end=stops[calls[-1][0]],
                            before=x,
                            after=y,
                            time=x + shift,
                            people=people,
                            variants=variants[scope, district],
                            zones=zones,
                        ),
                    )
        observations.append(row)
    # Include zero-gain minutes in each slider, even before the first local gain.
    for series in variants.values():
        indexed = {v["time"]: v for v in series}
        series[:] = [
            indexed.get(t, dict(time=t, people=0, zones=[], sample=None))
            for t in range(x + 240, y - 239, 60)
        ]


def ordered(entries):
    return sorted(
        [obj for key, obj in entries.values()], key=lambda r: (-r["people"], r["line"])
    )


def results(scope):
    return dict(
        routes=ordered(best[scope, ""]),
        districts={d: ordered(best[scope, d]) for d in district_names},
    )


overall = results("all")
priority = results("limited")
ranking = overall["routes"]
with (out / "departures.csv").open("w", newline="") as f:
    w = csv.writer(f)
    w.writerow(
        [
            "line",
            "template_trip_id",
            "before",
            "after",
            "departure",
            "Berlin",
            *district_names,
            *["limited_" + d for d in ["Berlin", *district_names]],
        ]
    )
    w.writerows(observations)
for r in ranking:
    assert all(z in areas and n <= areas[z]["n"] for z, n in r["zones"])
    assert r["people"] == max(v["people"] for v in r["variants"])
    print(r["line"], r["start"], r["end"], r["people"], areas[r["zones"][0][0]]["name"])
print(len(ranking), len(scores), tested)
(out / "ranking.json").write_text(
    json.dumps(
        dict(
            id=study["id"], gaps=len(scores), tested=tested, **overall, limited=priority
        ),
        ensure_ascii=False,
        separators=(",", ":"),
    )
)
with (out / "ranking.csv").open("w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["rank", "line", "from", "to", "departure", "potential_residents"])
    for j, r in enumerate(ranking, 1):
        w.writerow(
            [
                j,
                r["line"],
                r["start"],
                r["end"],
                "%02d:%02d" % (r["time"] // 3600, r["time"] // 60 % 60),
                r["people"],
            ]
        )
