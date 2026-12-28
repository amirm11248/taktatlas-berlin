"""Public-platform to public-school validation via independent round-based trip scans."""

import csv, sys, subprocess, tempfile, math, datetime, collections, statistics
from pathlib import Path

sys.path.insert(0, "src")
from common import load, rows, cache
from compare import root

sample = list(csv.DictReader(open(root / "timetable.csv")))
_, origins, schools, work, used, _ = load("geo")
O = len(origins)
S = O + len(schools) + len(work)
idx = {s: i for i, s in enumerate(used)}
datekeys = ["20270105", "20270107"]


def services(day):
    date = datetime.date.fromisoformat(day)
    weekday = [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
    ][date.weekday()]
    normal = {
        r["service_id"]
        for r in rows("calendar")
        if r[weekday] == "1" and r["start_date"] <= day <= r["end_date"]
    }
    for r in rows("calendar_dates"):
        if r["date"] == day:
            (normal.add if r["exception_type"] == "1" else normal.discard)(
                r["service_id"]
            )
    return normal


def sec(t):
    h, m, s = map(int, t.split(":"))
    return h * 3600 + m * 60 + s


active = {
    (day, shift): services(
        (datetime.date.fromisoformat(day) - datetime.timedelta(seconds=shift)).strftime(
            "%Y%m%d"
        )
    )
    for day in datekeys
    for shift in [0, 86400]
}
agency = {r["trip_id"]: r["service_id"] for r in rows("trips")}
calls = collections.defaultdict(list)
for r in rows("stop_times"):
    if r["stop_id"] not in idx:
        continue
    a = sec(r["arrival_time"])
    d = sec(r["departure_time"])
    if any(a <= 28800 + shift and d >= 25200 + shift for shift in (0, 86400)):
        calls[r["trip_id"]].append(
            (
                idx[r["stop_id"]],
                a,
                d,
                r["pickup_type"] in ("", "0"),
                r["drop_off_type"] in ("", "0"),
            )
        )
timetable = {day: [] for day in datekeys}
for k, cs in calls.items():
    for (day, shift), activeids in active.items():
        if agency[k] in activeids and cs[0][1] // 86400 == shift // 86400:
            timetable[day].append(
                [(s, a - shift, d - shift, p, q) for s, a, d, p, q in cs]
            )
minimum = {}
groups = collections.defaultdict(list)
for r in rows("stops"):
    if r["stop_id"] in idx:
        groups[r["parent_station"] or r["stop_id"]].append(r["stop_id"])
for r in rows("transfers"):
    if r["transfer_type"] == "1":
        continue
    for a in groups.get(r["from_stop_id"], [r["from_stop_id"]]):
        for b in groups.get(r["to_stop_id"], [r["to_stop_id"]]):
            if a in idx and b in idx:
                key = idx[a], idx[b]
                minimum[key] = max(
                    minimum.get(key, 0), int(r["min_transfer_time"] or 0)
                )
distances = {}
walk = collections.defaultdict(dict)
finish = collections.defaultdict(dict)
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp)
    for name in ["counts", "rules", "weights", "trips"]:
        (path / name).symlink_to((cache / name).resolve())
    with open(path / "links", "w") as stream:
        for line in open(cache / "links"):
            a, b, m = line.split()
            a = int(a)
            b = int(b)
            w = math.ceil(float(m) / 1.2)
            if a < S:
                continue
            stream.write(line)
            a -= S
            if b >= S and w <= 480:
                walk[a][b - S] = max(w, minimum.get((a, b - S), 60))
            if O <= b < O + 34 and w <= 720:
                finish[a][b - O] = w
                distances[a, b - O] = m
        for i, r in enumerate(sample):
            s = idx[r["platform"]]
            print(i, S + s, 0, file=stream)
            for school, w in finish[s].items():
                print(i, O + school, distances[s, school], file=stream)
    results = collections.defaultdict(dict)
    for day in datekeys:
        ids = [str(i) for i, r in enumerate(sample) if r["date"] == day]
        raw = subprocess.check_output(
            [
                (cache / "route").resolve(),
                "1" if day == datekeys[0] else "4",
                "-1",
                "0",
                "1800",
                "1.2",
                "2",
            ],
            cwd=tmp,
            input=" ".join(ids).encode(),
        )
        for line in raw.splitlines():
            i, t, school, end, feet, *legs = map(int, line.split())
            if t == 25200:
                results[i][school] = (end, feet, legs)
schedule = load("schedule")
deviations = []
mismatches = []
rides = collections.Counter()
with open(root / "school-check.csv", "w") as file:
    out = csv.writer(file)
    out.writerow(
        "district date start from platform code arrival independent delta reachable allTimesEqual rides itinerary finalWalk".split()
    )
    for i, r in enumerate(sample):
        s = idx[r["platform"]]
        ready = {s: 25200}
        dest = {k: 25200 + w for k, w in finish[s].items()}
        for iteration in range(3):
            exit = {}
            for trip in timetable[r["date"]]:
                aboard = False
                for stop, a, d, p, q in trip:
                    if aboard and q and a < exit.get(stop, 28801):
                        exit[stop] = a
                    if p and ready.get(stop, 99999) <= d:
                        aboard = True
            ready = {}
            for stop, t in exit.items():
                for k, w in finish[stop].items():
                    if t + w < dest.get(k, 28801):
                        dest[k] = t + w
                for k, w in walk[stop].items():
                    if t + w < ready.get(k, 28801):
                        ready[k] = t + w
        actual = {k: v[0] for k, v in results[i].items()}
        if actual != dest:
            mismatches.append(i)
            print(i, actual.items() ^ dest.items(), finish[s], results[i])
        route = []
        school = ""
        end = ref = delta = feet = None
        if actual and dest:
            key = min(actual, key=actual.get)
            school = schools[key][0]
            end, feet, legs = results[i][key]
            ref = min(dest.values())
            delta = end - ref
            deviations.append(abs(delta))
            cursor = 25200
            for j in range(0, len(legs), 4):
                v, a, b, w = legs[j : j + 4]
                trip = schedule[v]
                dep = trip[-1][a]
                arr = trip[-1][b]
                assert (
                    dep[3]
                    and arr[4]
                    and a < b
                    and cursor + w <= dep[2]
                    and trip[1] & (1 if r["date"] == datekeys[0] else 4)
                )
                assert (idx[dep[0]], dep[1], dep[2], True, dep[4] == 1)[:4] in [
                    c[:4] for c in calls[trip[0]]
                ]
                assert any(
                    c[0] == idx[arr[0]] and c[1] == arr[1] and c[4]
                    for c in calls[trip[0]]
                )
                route.append([w, trip[0], dep[0], dep[2], arr[0], arr[1]])
                cursor = arr[1]
            assert cursor + feet == end
            rides[len(route)] += 1
        out.writerow(
            [
                r["district"],
                r["date"],
                25200,
                r["name"],
                r["platform"],
                school,
                end,
                ref,
                delta,
                len(dest),
                actual == dest,
                len(route),
                route,
                feet,
            ]
        )
print(
    len(deviations),
    "comparable, median",
    statistics.median(deviations),
    "seconds, within 480",
    sum(d <= 480 for d in deviations),
    "rides",
    rides,
    "all-arrival mismatches",
    mismatches,
)
assert not mismatches
