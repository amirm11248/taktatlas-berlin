"""Public-platform validation against separately parsed published stop_times and calendars."""

import sys, collections, random, datetime, csv, zipfile, io, json
from pathlib import Path

sys.path.insert(0, "src")
from common import load

feed = zipfile.ZipFile("data/raw/snapshot-01/feed.zip")


def records(name):
    return csv.DictReader(
        io.TextIOWrapper(feed.open(name + ".txt"), encoding="utf-8-sig")
    )


def seconds(t):
    h, m, s = map(int, t.split(":"))
    assert 0 <= m < 60 and 0 <= s < 60 and h >= 0
    return h * 3600 + m * 60 + s


def services(date):
    dow = [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
    ][datetime.date.fromisoformat(date).weekday()]
    active = {
        r["service_id"]
        for r in records("calendar")
        if r[dow] == "1" and r["start_date"] <= date <= r["end_date"]
    }
    for r in records("calendar_dates"):
        if r["date"] == date:
            if r["exception_type"] == "1":
                active.add(r["service_id"])
            else:
                active.discard(r["service_id"])
    return active


areas = load("geo")[0]
schedule = load("schedule")
stops = {r["stop_id"]: r for r in records("stops")}
dates = ["20270105", "20270107"]
rng = random.Random(256)
sample = []
study = json.load(open("web/public/data/study.json"))["areas"]
for d in sorted(set(a[1] for a in areas.values())):
    pool = sorted(
        [k for k, a in areas.items() if a[1] == d and study[k]["n"]],
        key=lambda k: study[k]["days"][0]["rate"] if study[k]["days"][0] else -1,
    )
    for j in range(3):
        a = rng.choice(pool[j * len(pool) // 3 : (j + 1) * len(pool) // 3])
        x, y = areas[a][3]
        day = len(sample) % 2
        options = collections.defaultdict(list)
        for key, mask, *_, cs in schedule:
            if mask & (1 if not day else 4):
                for i, (s, _, t, p, _) in enumerate(cs):
                    if p and t >= 25200:
                        end = next(
                            ((arr, z) for z, arr, _, _, q in cs[i + 1 :] if q), None
                        )
                        if end:
                            options[s].append((t, key, *end))
        s = min(
            options,
            key=lambda k: (
                ((float(stops[k]["stop_lon"]) - x) * 0.61) ** 2
                + (float(stops[k]["stop_lat"]) - y) ** 2
            ),
        )
        sample.append((d, a, dates[day], s, min(options[s])))
Path("data/sample.json").write_text(json.dumps(sample))
targets = {s for d, a, date, s, p in sample}
# Independent stream. Identify first legal downstream alighting event per pickup.
bytrip = {r["trip_id"]: r["service_id"] for r in records("trips")}
days = {d: services(d) for d in dates}
previous = {
    d: services(
        (datetime.date.fromisoformat(d) - datetime.timedelta(days=1)).strftime("%Y%m%d")
    )
    for d in dates
}
found = collections.defaultdict(list)
pending = {}
last = None
seq = -1
for r in records("stop_times"):
    k = r["trip_id"]
    s = r["stop_id"]
    assert k in bytrip and s in stops
    if k != last:
        pending.clear()
        last = k
        seq = -1
    assert int(r["stop_sequence"]) > seq
    seq = int(r["stop_sequence"])
    if pending and r["drop_off_type"] in ("", "0"):
        for origin, dep in pending.items():
            for date in dates:
                for which, shift in [(days, 0), (previous, 86400)]:
                    if dep - shift >= 25200 and bytrip[k] in which[date]:
                        found[date, origin].append(
                            (dep - shift, k, seconds(r["arrival_time"]) - shift, s)
                        )
        pending.clear()
    if s in targets and r["pickup_type"] in ("", "0"):
        pending[s] = seconds(r["departure_time"])
with open("web/public/v2/timetable.csv", "w") as f:
    out = csv.writer(f)
    out.writerow(
        "district area date platform name start dep trip arrival drop rawDep rawTrip rawArrival rawDrop delta flip match".split()
    )
    for d, a, date, s, pred in sample:
        raw = min(found[date, s])
        out.writerow(
            [
                d,
                a,
                date,
                s,
                stops[s]["stop_name"],
                25200,
                *pred,
                *raw,
                pred[2] - raw[2],
                (pred[0] <= 26100) != (raw[0] <= 26100),
                pred == raw,
            ]
        )
print(
    len(sample),
    "comparisons",
    sum(pred == min(found[date, s]) for d, a, date, s, pred in sample),
    "exact matches",
)
