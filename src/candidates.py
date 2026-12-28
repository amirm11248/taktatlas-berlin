"""Frozen VBB schedule to an outcome-blind, anonymous comparison network."""

import hashlib, bisect
from common import *
from shapely.geometry import LineString, Point
from collections import defaultdict, Counter

cfg = json.load(open("config/v2.json"))
assert (
    hashlib.sha256((raw / "feed.zip").read_bytes())
    .hexdigest()
    .startswith(cfg["snapshot"])
)
assert (
    cfg["gap"] == [960, 2400]
    and cfg["dates"] == conf["dates"][::2]
    and cfg["separation"] > 0
)
assert any(
    a["agency_id"] == cfg["agency"] and a["agency_name"] == "Berliner Verkehrsbetriebe"
    for a in rows("agency")
)
routes = {
    r["route_id"]
    for r in rows("routes")
    if r["agency_id"] == cfg["agency"] and r["route_type"] == cfg["bus"]
}
trips = {r["trip_id"]: r for r in rows("trips") if r["route_id"] in routes}
meta, origins, schools, work, used, snap = load("geo")
idx = {s: i for i, s in enumerate(used)}
base = len(origins) + len(schools) + len(work)
links = defaultdict(list)
for row in open(cache / "links"):
    i, j, m = row.split()
    i = int(i)
    j = int(j) - base
    if i >= len(origins):
        break
    if j >= 0 and float(m) <= 1008:
        links[i].append((j, round(float(m) * 1000)))
network = dict(
    config=cfg,
    areas=meta,
    origins=[
        [a, p, links[i]] for i, (a, p, *_) in enumerate(origins) if snap[i] <= 160
    ],
    days={},
)
stops = {
    r["stop_id"]: [r["stop_name"], float(r["stop_lon"]), float(r["stop_lat"])]
    for r in rows("stops")
    if r["stop_lon"] and r["stop_lat"]
}
wide = load("wide")
paths = set()


def legal(cs):
    last = max((i for i, c in enumerate(cs) if c[4]), default=-1)
    return [
        (idx[s], d)
        for i, (s, a, d, p, q) in enumerate(cs)
        if p and i < last and s in idx
    ]


for day in cfg["dates"]:
    mask = 1 << conf["dates"].index(day)
    patterns = defaultdict(list)
    departures = defaultdict(set)
    corridor = defaultdict(list)
    for key, bits, line, kind, head, route, cs in wide:
        if not mask & bits:
            continue
        for s, d in legal(cs):
            if 22500 <= d <= 31800:
                departures[s].add(d)
        if route not in routes:
            continue
        direction = trips[key]["direction_id"]
        pattern = hashlib.sha256(
            json.dumps([route, direction, [(s, p, q) for s, a, d, p, q in cs]]).encode()
        ).hexdigest()[:16]
        patterns[pattern].append((cs[0][2], key, line, head, route, direction, cs))
        for s, d in legal(cs):
            corridor[line, s].append((d, pattern))
    for ds in corridor.values():
        ds.sort()
    gaps = []
    audit = Counter(routes=len(routes), patterns=len(patterns))
    examples = {}
    for pattern, group in sorted(patterns.items()):
        group.sort()
        for (x, k, line, head, route, direction, cs), (y, h, *_, other) in zip(
            group, group[1:]
        ):
            audit["pairs"] += 1
            if not cfg["gap"][0] <= y - x <= cfg["gap"][1]:
                audit["short" if y - x < 960 else "long"] += 1
                examples.setdefault("excluded", [line, k, x, y])
                continue
            calls = legal(cs)
            duration = cs[-1][1] - x
            if not calls or duration <= 0:
                audit["invalid"] += 1
                continue
            times = []
            sep = cfg["separation"]
            for t in range((x + sep + 59) // 60 * 60, y - sep + 1, 60):
                if not any(
                    cfg["start"] <= d + t - x < cfg["start"] + cfg["seconds"] + 900
                    for s, d in calls
                ):
                    audit["outsideMinutes"] += 1
                    continue
                shift = t - x
                same = min(
                    min(shift, b[2] - a[2] - shift) for a, b in zip(cs, other) if a[3]
                )
                overlap = 99999
                for s, d in calls:
                    ds = corridor[line, s]
                    j = bisect.bisect_left(ds, (d + shift, ""))
                    for z in (j - 1, j):
                        while 0 <= z < len(ds) and abs(ds[z][0] - d - shift) < min(
                            2401, overlap
                        ):
                            if ds[z][1] != pattern:
                                overlap = abs(ds[z][0] - d - shift)
                                break
                            z += 1 if z >= j else -1
                times.append([t, same, None if overlap == 99999 else overlap])
            if not times:
                audit["outsidePairs"] += 1
                continue
            assert all(c[0] in idx for c in cs)
            shape = trips[k]["shape_id"]
            paths.add(shape)
            gaps.append(
                dict(
                    pattern=pattern,
                    line=line,
                    route=route,
                    direction=direction,
                    head=head,
                    template=k,
                    next=h,
                    x=x,
                    y=y,
                    duration=duration,
                    shape=shape,
                    calls=calls,
                    stops=cs,
                    variable=any(
                        a[1] - x != b[1] - y or a[2] - x != b[2] - y
                        for a, b in zip(cs, other)
                    ),
                    times=times,
                )
            )
            audit["minutes"] += len(times)
            examples.setdefault("retained", [line, k, x, y])
    audit.update(gaps=len(gaps), lines=len({g["line"] for g in gaps}))
    print(day, audit, examples, flush=True)
    network["days"][day] = dict(
        deps={s: sorted(ts) for s, ts in departures.items()},
        gaps=gaps,
        audit=audit,
        examples=examples,
    )
points = defaultdict(list)
for r in rows("shapes"):
    if r["shape_id"] in paths:
        points[r["shape_id"]].append(
            (
                int(r["shape_pt_sequence"]),
                float(r["shape_pt_lon"]),
                float(r["shape_pt_lat"]),
            )
        )
shapes = {
    k: LineString([(x, y) for _, x, y in sorted(points[k])]).simplify(0.00005)
    for k in sorted(paths)
}
names = {}
for v in network["days"].values():
    for g in v["gaps"]:
        for s, *_ in g["stops"]:
            names[s] = stops[s]
        g["alignmentWarning"] = any(
            shapes[g["shape"]].distance(Point(stops[s][1:])) > 0.0015
            for s, *_ in g["stops"]
        )
dest = Path("web/public/v2")
dest.mkdir(exist_ok=True)
for name, obj in [
    ("network", network),
    (
        "geometry",
        dict(stops=names, shapes={k: list(v.coords) for k, v in shapes.items()}),
    ),
]:
    (dest / (name + ".json.gz")).write_bytes(
        gzip.compress(
            json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode(),
            compresslevel=5,
            mtime=0,
        )
    )
