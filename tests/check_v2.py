"""Public contracts. Independent line maxima from per-area contributions."""

import sys, json, hashlib, gzip, csv
from pathlib import Path
from collections import defaultdict
from fractions import Fraction

sys.path.insert(0, "src")
from compare import root, read, cases


def sha(data):
    return hashlib.sha256(data).hexdigest()


manifest = json.load(open(root / "manifest.json"))
assert manifest["schema"] == 2
assert set(manifest["files"]) == {p.name for p in root.iterdir()} - {"manifest.json"}
for name, h in manifest["files"].items():
    assert sha((root / name).read_bytes()) == h, name
for name, h in manifest["decoded"].items():
    assert sha(gzip.decompress((root / name).read_bytes())) == h
for key, p in [
    ("config", "config/v2.json"),
    ("snapshot", "config/snapshot.json"),
    ("legacy", "web/public/data/manifest.json"),
]:
    assert sha(Path(p).read_bytes()) == manifest[key]
assert (
    manifest["id"]
    == sha(
        json.dumps(
            {k: v for k, v in manifest.items() if k not in ("id", "generator")},
            sort_keys=True,
        ).encode()
    )[:16]
)
assert (
    Path("web/src/generated.ts").read_text()
    == 'export const release = "'
    + manifest["id"]
    + '";\nexport const summary = '
    + (root / "summary.json").read_text()
    + ";\n"
)
net = read("network")
cfg = net["config"]
summary = json.load(open(root / "summary.json"))
assert cfg == json.load(open("config/v2.json")) == summary["config"]
assert cases(cfg) == summary["scenarios"]


def table(name):
    return csv.DictReader(gzip.open(root / (name + ".csv.gz"), "rt"))


candidates = table("candidates")
ranks = table("rankings")
seen = set()
for date, day in net["days"].items():
    result = read(date + "-0")
    index = read(date + "-index")
    scopes = index["ranks"]
    meta = net["areas"]
    assert len(scopes) == 13
    assert index["base"]["Berlin"][0] == sum(o[1] for o in net["origins"]) == 3897829
    best = defaultdict(dict)
    j = 0
    byline = defaultdict(list)
    for g in day["gaps"]:
        x, y = g["x"], g["y"]
        line = g["line"]
        duration = g["duration"]
        assert 960 <= y - x <= 2400 and duration > 0
        times = [
            s
            for s in range(x + 240, y - 239)
            if s % 60 == 0 and any(23400 <= d + s - x < 31500 for stop, d in g["calls"])
        ]
        assert times == [r[0] for r in g["times"]]
        for t in times:
            a = result["areas"][j]
            m = result["totals"][j]
            assert m[:5] == [sum(v[k] for v in a.values()) for k in range(5)]
            assert (
                0 <= m[3] <= m[0] <= 3897829
                and 0 <= m[5] <= m[2] <= m[6] <= m[1]
                and m[4] <= m[0]
            )
            row = next(candidates)
            ident = row["id"]
            assert (
                ident
                == f"{cfg['snapshot']}-{date}-{g['template']}-{t - x}-{g['pattern']}"
                and ident not in seen
            )
            seen.add(ident)
            byline[line].append(j)
            assert [
                int(row[k])
                for k in (
                    "reach",
                    "residentSeconds",
                    "equitySeconds",
                    "priorityReach",
                    "reach60",
                    "equity70",
                    "equity90",
                )
            ] == m
            sums = defaultdict(lambda: [0] * 5)
            for area, v in a.items():
                p, s, q, b = index["base"][area]
                assert (
                    v[1] + s <= p * 7200
                    and v[2] + b <= q * 7200
                    and v[0] <= p
                    and v[3] <= q
                )
                for k, z in enumerate(v):
                    sums[meta[area][1]][k] += z
            for d in scopes:
                v = m[:5] if d == "Berlin" else sums[d]
                for k, metric in enumerate([*v[:3], Fraction(v[1], duration)]):
                    key = (-metric, -v[1], -v[0], abs(x + y - 2 * t), t, ident)
                    if line not in best[d, k] or key < best[d, k][line][0]:
                        best[d, k][line] = (key, [line, j, t, g["head"], duration, v])
            j += 1
    assert j == index["audit"]["minutes"] == len(result["areas"])
    for d in scopes:
        for k, key in enumerate(("reach", "access", "equity", "efficiency")):
            expected = [v for _, v in sorted(best[d, k].values())]
            assert expected == scopes[d][k]
            for rank, r in enumerate(expected, 1):
                row = next(ranks)
                assert (
                    row["date"],
                    row["scope"],
                    row["objective"],
                    int(row["rank"]),
                    row["line"],
                ) == (date, d, key, rank, r[0])
            if d == "Berlin":
                assert expected[0] == summary["days"][date]["best"][k]
    other_date = next(d for d in net["days"] if d != date)
    other_totals = read(other_date + "-0")["totals"]
    other_candidates = (
        (g, times[0]) for g in net["days"][other_date]["gaps"] for times in g["times"]
    )
    other_by_key = {
        (g["pattern"], t): (other_totals[i], g)
        for i, (g, t) in enumerate(other_candidates)
    }
    current_by_key = {(g["pattern"], g["template"], g["x"]): g for g in day["gaps"]}
    for line, ids in byline.items():
        data = read(date + "-" + line + "-line")
        assert data["date"] == date and data["line"] == line
        items = [v for g in data["gaps"] for v in g["items"]]
        assert [v["i"] for v in items] == ids
        for v in items:
            assert (
                v["areas"] == result["areas"][v["i"]]
                and v["m"] == result["totals"][v["i"]]
                and len(v["scenarios"]) == 13
            )
        for gap in data["gaps"]:
            for item in gap["items"]:
                matched = other_by_key.get((gap["pattern"], item["time"]))
                if matched is None:
                    assert item["other"] is None
                else:
                    metrics, other_gap = matched
                    expected = [
                        (a - other_gap["x"], d - other_gap["x"])
                        for _, a, d, _, _ in other_gap["stops"]
                    ]
                    current = current_by_key[gap["pattern"], gap["template"], gap["x"]]
                    assert item["other"] == {
                        "metrics": metrics,
                        "duration": other_gap["duration"],
                        "sameTiming": expected
                        == [
                            (a - current["x"], d - current["x"])
                            for _, a, d, _, _ in current["stops"]
                        ],
                    }
    print(
        date, j, len(byline), "lines, all 52 rankings and area sums passed", flush=True
    )
assert next(candidates, None) == next(ranks, None) == None
dest = json.load(open(root / "destinations.json"))
assert len(dest["records"]) == 5 and {r["index"] for r in dest["records"]} == {
    r[1] for r in summary["days"]["20270105"]["best"]
}
for r in dest["records"]:
    assert r["id"] in seen and r["pop"] == 3897829
    for k in ("deadline", "schools", "registrations"):
        assert (
            r[k + "Before"] <= r[k + "After"]
            and r[k + "Denominator"]
            == r["pop"] * (5400 if k == "deadline" else 7200) // r["step"]
        )
for ex in dest["examples"]:
    for phase in ("before", "after"):
        t = ex["start"]
        for key, line, added, walk, s, d, z, a in ex[phase]["rides"]:
            assert t + walk <= d <= a and (not added or phase == "after")
            t = a
        assert t + ex[phase]["feet"] == ex[phase]["end"]
    assert ex["after"]["end"] <= ex["before"]["end"]
print(
    manifest["id"],
    len(seen),
    "distinct candidates, manifest, destinations and paired chronology passed",
)
