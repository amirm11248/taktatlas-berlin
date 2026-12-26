"""Recompute boarding from the frozen, coordinate-free network using interval bitsets."""

import csv, gzip, json, math
from collections import defaultdict, Counter
from pathlib import Path

OUT = Path("web/public/data")
cases = [
    ("base", 1.2, 300, 0),
    ("slow", 1.0, 300, 0),
    ("fast", 1.4, 300, 0),
    ("minute", 1.2, 60, 0),
    ("offset", 1.2, 300, 150),
]


def capture(dep, walk, step, offset):
    # A departure can serve every sampled home start in [dep-900, dep-walk].
    start = 23400 + offset
    left = max(0, (dep - 900 - start + step - 1) // step)
    right = min(7200 // step, 1 + (dep - walk - start) // step)
    return (1 << right) - (1 << left) if right > left else 0


def run(inputs):
    streets = inputs["links"]
    people = inputs["weights"]
    stops = inputs["departures"]
    group = set()
    baselines = defaultdict(lambda: [0, 0, 0, 0])
    output = {}
    for name, speed, step, offset in cases:
        access = defaultdict(list)
        for i, edges in enumerate(streets):
            served = 0
            valid = []
            for stop, metres in edges:
                walk = math.ceil(metres / speed)
                if walk > 720:
                    continue
                valid.append((stop, walk))
                for dep in stops[stop]:
                    served |= capture(dep, walk, step, offset)
            if name == "base":
                if served.bit_count() < 20:
                    group.add(i)
                z, n = people[i]
                b = baselines[z]
                b[0] += n
                b[1] += n * served.bit_count()
                if i in group:
                    b[2] += n
                    b[3] += n * served.bit_count()
            if served.bit_count() < 7200 // step:
                for stop, walk in valid:
                    access[stop].append((i, walk, served))
        for trip, start, end, calls in inputs["gaps"]:
            for shift in range(240, end - start - 239, 60):
                gains = defaultdict(int)
                for stop, dep in calls:
                    for i, walk, served in access[stop]:
                        extra = capture(dep + shift, walk, step, offset) & ~served
                        if extra:
                            gains[i] |= extra
                row = output.setdefault((trip, start + shift), {})
                for i, mask in gains.items():
                    z, n = people[i]
                    v = row.setdefault(z, [0] * 12)
                    j = 2 * cases.index((name, speed, step, offset))
                    v[j] += n
                    if i in group:
                        v[j + 1] += n
                    if name == "base":
                        v[10] += n * mask.bit_count()
                        if i in group:
                            v[11] += n * mask.bit_count()
    return dict(baselines), output


def check(inputs):
    study = json.loads((OUT / "study.json").read_text())
    assert inputs["id"] == study["id"]
    areas = study["areas"]
    base, rows = run(inputs)
    for z, (n, ok, limited, _) in base.items():
        a = areas[z]
        assert a["n"] == n and a["days"][0]["poor"] == limited
        assert abs(100 * ok / (24 * n) - a["days"][0]["rate"]) < 0.006
    with (OUT / "departures.csv").open() as f:
        source = list(csv.DictReader(f))
    assert len(rows) == len(source) == 6435
    for r in source:
        h, m = map(int, r["departure"].split(":"))
        row = rows[r["template_trip_id"], 3600 * h + 60 * m]
        for j, prefix in enumerate(["", "limited_"]):
            districts = Counter()
            for z, v in row.items():
                districts[areas[z]["district"]] += v[j]
            assert sum(districts.values()) == int(r[prefix + "Berlin"])
            assert all(int(r[prefix + d]) == n for d, n in districts.items())
    print("Interval replay agrees with all 6435 departures in both populations.")
    return base, rows


def simulation(inputs, write=False):
    base, rows = check(inputs)
    sensitivity = [
        [
            "template_trip_id",
            "departure_seconds",
            *[key for case, *_ in cases for key in [case, "limited_" + case]],
        ]
    ]
    for (trip, dep), values in rows.items():
        sensitivity.append(
            [trip, dep, *[sum(v[j] for v in values.values()) for j in range(10)]]
        )
    if write:
        with (OUT / "sensitivity.csv").open("w", newline="") as stream:
            csv.writer(stream).writerows(sensitivity)
    else:
        with (OUT / "sensitivity.csv").open() as stream:
            assert list(csv.reader(stream)) == [
                list(map(str, row)) for row in sensitivity
            ]
    ranking = json.loads((OUT / "ranking.json").read_text())
    result = {}
    areas = json.loads((OUT / "study.json").read_text())["areas"]
    for j, group in enumerate([ranking, ranking["limited"]]):
        for d, routes in [("", group["routes"]), *group["districts"].items()]:
            for r in routes:
                trip = r["trip"]
                for v in r["variants"]:
                    raw = rows[trip, v["time"]]
                    local = {
                        z: l
                        for z, l in raw.items()
                        if not d or areas[z]["district"] == d
                    }
                    assert {z: l[j] for z, l in local.items() if l[j]} == dict(
                        v["zones"]
                    )
                    for z, l in local.items():
                        assert l[10 + j] + base[z][2 * j + 1] <= base[z][2 * j] * 24
                    result.setdefault(trip, {})[str(v["time"])] = raw
    return dict(id=inputs["id"], base=base, results=result)


if __name__ == "__main__":
    with gzip.open(OUT / "network.json.gz") as f:
        inputs = json.load(f)
    saved = json.loads((OUT / "simulation.json").read_text())
    assert simulation(inputs) == {k: saved[k] for k in ("id", "base", "results")}
    print("All five runs reproduced for every interactive departure.")
