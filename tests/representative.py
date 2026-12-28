"""Re-snap the geometric centroid wherever it falls in its own populated polygon.
Isolated temporary graph, same weights and original area assignment for comparison."""

import sys, tempfile, subprocess, os, shutil, json
from pathlib import Path

sys.path.insert(0, "src")
from common import load
from compare import read, root
from intervals import calculate
from objectives import candidates
import shapely as sh
import numpy as np

meta, origins, schools, work, used, snap = load("geo")
net = read("network")
day = net["days"]["20270105"]
rows = candidates(day)
areas = json.load(open("data/raw/snapshot-01/ua_einwohnerdichte_2025.geojson"))[
    "features"
]
polys = [
    sh.geometry.shape(f["geometry"]) for f in areas if f["properties"]["ew2025"] > 0
]
distances = [
    g.centroid.distance(g.representative_point()) if g.contains(g.centroid) else 0
    for g in polys
]
with tempfile.TemporaryDirectory() as tmp:
    stage = Path(tmp)
    (stage / "data/cache").mkdir(parents=True)
    (stage / "web/public/data").mkdir(parents=True)
    for name in ("config", "data/raw", "data/cache/schedule"):
        (stage / name).symlink_to(Path(name).resolve())
    code = Path("src/geo.py").read_text()
    assert code.count("pt = geom(f).representative_point()") == 1
    (stage / "alternative.py").write_text(
        code.replace(
            "pt = geom(f).representative_point()",
            "g = geom(f); pt = g.centroid if g.contains(g.centroid) else g.representative_point()",
        )
    )
    subprocess.run(
        [sys.executable, "alternative.py"],
        cwd=tmp,
        check=True,
        env={**os.environ, "PYTHONPATH": str(Path("src").resolve())},
    )
    import pickle

    alt = pickle.load(open(stage / "data/cache/geo", "rb"))
    assert alt[4] == used
    S = len(origins) + len(schools) + len(work)
    inverse = {}
    new = []
    for i, o in enumerate(origins):
        if snap[i] <= 160 and alt[-1][i] <= 160:
            inverse[i] = len(new)
            new.append([o[0], o[1], []])
    with open(stage / "data/cache/graph") as graph:
        proc = subprocess.Popen(
            [Path("data/cache/walk").resolve()],
            cwd=stage / "data/cache",
            stdin=graph,
            stdout=subprocess.PIPE,
        )
        for line in proc.stdout:
            a, b, m = line.split()
            a = int(a)
            b = int(b) - S
            if a in inverse and b >= 0 and float(m) <= 1008:
                new[inverse[a]][2].append((b, round(float(m) * 1000)))
        assert proc.wait() == 0
    before = [
        r
        for r, i in zip(
            net["origins"], [i for i in range(len(origins)) if snap[i] <= 160]
        )
        if i in inverse
    ]
    assert len(new) == len(before)
    result = {
        "schema": 2,
        "commonBlocks": len(new),
        "commonPopulation": sum(p for a, p, _ in new),
        "movedOver100m": sum(d > 100 for d in distances),
        "longestMoves": [
            [
                origins[i][0],
                round(distances[i]),
                round(float(snap[i])),
                round(float(alt[-1][i])),
            ]
            for i in sorted(inverse, key=distances.__getitem__, reverse=True)[:5]
        ],
    }
    for label, group in [("original", before), ("alternative", new)]:
        gen = calculate(dict(net, origins=group), day, 12, 900, 23400)
        base = next(gen)
        values = []
        for gains in gen:
            values.append(
                [
                    sum(group[i][1] for i in gains),
                    sum(group[i][1] * dt for i, dt in gains.items()),
                ]
            )
        result[label] = []
        for j in [0, 1]:
            i = max(range(len(values)), key=lambda i: values[i][j])
            g, t = rows[i]
            result[label].append([g["line"], t, *values[i]])
    print(result)
    (root / "representative.json").write_text(json.dumps(result, indent=2))
