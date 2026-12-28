"""Desk audit for straight connectors that intersect mapped water polygons."""

import sys
import json
from pathlib import Path

import numpy as np
import shapely as sh

sys.path.insert(0, "src")
from common import load, raw, gzip


def features(name):
    for path in sorted((raw / "paths").glob(name)):
        yield from json.load(gzip.open(path))["features"]


meta, origins, _, _, _, snap = load("geo")
edges = np.array(
    [
        g
        for f in features("b_str*.gz")
        if f["properties"]["oe_nutzung"] == "yes" and not f["properties"]["gilt_bis"]
        for g in [sh.geometry.shape(f["geometry"])]
        if g.length > 0
    ]
)
with (raw / "ua_einwohnerdichte_2025.geojson").open() as source:
    water = sh.union_all(
        sh.make_valid(
            [
                sh.geometry.shape(f["geometry"])
                for f in json.load(source)["features"]
                if f["properties"]["etypklar"] == "Body of water"
            ]
        )
    )
points = sh.points([o[4] for o in origins])
near = edges[sh.STRtree(edges).nearest(points)]
ends = sh.line_interpolate_point(near, sh.line_locate_point(near, points))
assert np.allclose(sh.distance(ends, points), snap[: len(origins)], atol=1e-6)
connectors = sh.linestrings(
    np.stack((sh.get_coordinates(points), sh.get_coordinates(ends)), axis=1)
)
result = []
for i in np.flatnonzero(sh.intersects(connectors, water)):
    overlap = connectors[i].intersection(water).length
    if overlap >= 5:
        area, weight, *_ = origins[i]
        result.append((i, area, weight, round(float(snap[i]), 1), round(overlap, 1)))
print("Connectors with at least 5 m inside a mapped water polygon:", len(result))
print(
    "Included by the base connector-distance criterion:",
    sum(snap[i] <= 160 for i, *_ in result),
)
for i, area, p, dist, overlap in sorted(result, key=lambda r: r[-1], reverse=True)[:5]:
    print(
        f"{meta[area][0]}, {meta[area][1]}: {dist} m connector, {overlap} m mapped water overlap, {'included' if snap[i] <= 160 else 'excluded'}"
    )
print(
    "Polygon overlap is a warning. Grade separation, bridges, and physical access were not observed."
)

# Suppress flagged connectors hypothetically. Water geometry alone cannot tell
# whether a path passes above water, so this is a sensitivity, not a correction.
from compare import read
from intervals import calculate
from objectives import candidates, objectives, order

flagged = {i for i, *_ in result if snap[i] <= 160}
network = read("network")
day_key = network["config"]["dates"][0]
day = network["days"][day_key]
baseline_result = read(day_key + "-0")
prepared = [
    (r[0], r[1], [] if i in flagged else r[2])
    for i, r in zip(
        np.flatnonzero(snap[: len(origins)] <= 160), network["origins"], strict=True
    )
]
print("Population in flagged modelled blocks:", sum(origins[i][1] for i in flagged))
generator = calculate(dict(network, origins=prepared), day, 12, 900, 23400)
next(generator)
values = []
for gain in generator:
    m = [0, 0, 0]
    for i, delta in gain.items():
        p = prepared[i][1]
        m[0] += p
        m[1] += p * delta
        if baseline_result["baseline"][i] < 5760:
            m[2] += p * delta
    values.append(m)
rows = candidates(day)
for k, name in enumerate(objectives):
    before = order(rows, baseline_result["totals"], k)[0]
    after = order(rows, values, k)[0]
    g, t = rows[after]
    print(
        name,
        "same winner:",
        before == after,
        g["line"],
        t,
        "before:",
        baseline_result["totals"][before][:3],
        "sensitivity:",
        values[after],
    )
