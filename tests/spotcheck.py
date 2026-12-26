"""One real Tuesday journey per district, rechecked against raw timetable calls."""

import sys

sys.path.insert(0, "src")
from common import *
import subprocess

meta, origins, schools, work, used, snap = load("geo")
schedule = load("schedule")
sample = collections.defaultdict(list)
for i, o in enumerate(origins):
    if snap[i] <= 80:
        sample[meta[o[0]][1]].append(i)
ids = [
    j
    for district in sample.values()
    for j in sorted(district, key=lambda j: -origins[j][1])[:10]
]
data = subprocess.check_output(
    ["./route", "1", "-1", "0", "1800", "1.2", "2"],
    cwd=cache,
    input=" ".join(map(str, ids)).encode(),
)
by = collections.defaultdict(list)
for row in data.splitlines():
    o, t, d, arrival, last, *legs = map(int, row.split())
    if arrival <= 28800:
        by[meta[origins[o][0]][1]].append((o, t, d, arrival, last, legs))
wanted = {}
for i, (district, options) in enumerate(by.items()):
    wanted[district] = min(
        options,
        key=lambda r: (abs((i % 4) * 4 - len(r[5])), abs(r[1] - 25200), r[3] - r[1]),
    )
assert len(wanted) == 12
active_ids = active("20270105")
trip_ids = {schedule[k][0] for *_, legs in wanted.values() for k in legs[::4]}
assert trip_ids <= {
    r["trip_id"] for r in rows("trips") if r["service_id"] in active_ids
}
calls = collections.defaultdict(list)
for r in rows("stop_times"):
    if r["trip_id"] in trip_ids:
        calls[r["trip_id"]].append(r)
stops = {r["stop_id"]: r["stop_name"] for r in rows("stops")}


def tm(t):
    return str(datetime.timedelta(seconds=t))


for district, (o, t, d, arrival, last, legs) in wanted.items():
    print(district, meta[origins[o][0]][0], tm(t), "to", schools[d][0], tm(arrival))
    cursor = t
    for j in range(0, len(legs), 4):
        k, first, end, walk = legs[j : j + 4]
        key, mask, name, *_ = schedule[k]
        records = sorted(calls[key], key=lambda r: int(r["stop_sequence"]))
        a, b = records[first], records[end]
        assert a["pickup_type"] == "0" and b["drop_off_type"] == "0"
        assert (
            a["stop_id"] == schedule[k][-1][first][0]
            and b["stop_id"] == schedule[k][-1][end][0]
        )
        dep = sec(a["departure_time"])
        assert dep >= cursor + walk
        cursor = sec(b["arrival_time"])
        print(
            " ",
            key,
            name,
            tm(walk),
            stops[a["stop_id"]],
            tm(dep),
            stops[b["stop_id"]],
            tm(cursor),
        )
    assert cursor + last == arrival
    print("  walk", tm(last))
