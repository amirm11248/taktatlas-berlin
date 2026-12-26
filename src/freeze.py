"""Freeze only the derived, public transport inputs needed by the boarding model."""

from common import out, cache, rows, export, json, gzip
from select_pilot import idx, origins, failed, times, scores, S, schedule
from replay import simulation
from collections import defaultdict
from shapely.geometry import LineString


def build_replay(build):
    # No addresses, origin IDs, coordinates of homes or business records.
    indices = {k: j for j, k in enumerate(sorted(failed))}
    links = [[] for i in indices]
    with (cache / "links").open() as f:
        for record in f:
            i, b, m = record.split()
            i = int(i)
            if i >= len(origins):
                break
            if i in indices and int(b) >= S and float(m) <= 1008:
                links[indices[i]].append((int(b) - S, float(m)))
    inputs = dict(
        id=build,
        weights=[origins[i][:2] for i in indices],
        links=links,
        departures=[
            [t for t in times[i] if 23400 <= t < 31500] for i in range(len(idx))
        ],
        gaps=[
            (
                schedule[k][0],
                x,
                y,
                [(idx[s], dep) for s, _, dep, p, _ in schedule[k][-1] if p],
            )
            for _, k, h, _, x, y in scores
        ],
    )
    (out / "network.json.gz").write_bytes(
        gzip.compress(json.dumps(inputs, separators=(",", ":")).encode(), mtime=0)
    )
    data = simulation(inputs, write=True)
    wanted = data["results"]
    shapes = {
        r["trip_id"]: r["shape_id"] for r in rows("trips") if r["trip_id"] in wanted
    }
    paths = defaultdict(list)
    ids = set(shapes.values())
    for r in rows("shapes"):
        if r["shape_id"] in ids:
            paths[r["shape_id"]].append(
                (
                    int(r["shape_pt_sequence"]),
                    float(r["shape_pt_lon"]),
                    float(r["shape_pt_lat"]),
                )
            )
    stops = {
        r["stop_id"]: [
            round(float(r["stop_lon"]), 5),
            round(float(r["stop_lat"]), 5),
            r["stop_name"].replace(" (Berlin)", ""),
        ]
        for r in rows("stops")
        if r["stop_lon"] and r["stop_lat"]
    }
    data["lines"] = {}
    for _, k, _, _, x, y in scores:
        trip, *_, calls = schedule[k]
        if trip not in wanted:
            continue
        points = sorted(paths[shapes[trip]])
        path = (
            [
                [round(a, 5), round(b, 5)]
                for a, b in LineString([(a, b) for _, a, b in points])
                .simplify(0.00005)
                .coords
            ]
            if len(points) > 1
            else []
        )
        data["lines"][trip] = dict(
            path=path,
            stops=[[*stops[s], dep - x] for s, _, dep, _, _ in calls],
            duration=calls[-1][1] - x,
        )
    export("simulation.json", data)
