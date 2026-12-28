"""Generate v2 map, sensitivity leaders and validation summary after checks."""

from objectives import read, root, order, candidates, objectives, identifier, cases
import json, csv, statistics

net = read("network")
cfg = net["config"]
summary = json.load(open(root / "summary.json"))
geo = json.load(open(root.parent / "data/areas.geojson"))
study = json.load(open(root.parent / "data/study.json"))
geo.update(schema=2, id=cfg["snapshot"])
leaders = {}
for d, day in net["days"].items():
    rows = candidates(day)
    idx = read(d + "-index")
    best = []
    for f in geo["features"]:
        a = f["id"]
        p, s, q, b = idx["base"][a]
        pop = study["areas"][a]["pop"]
        f["properties"][d] = dict(
            total=pop,
            valid=p,
            successfulSeconds=s,
            priority=q,
            prioritySeconds=b,
            status="empty"
            if not pop
            else "lowCoverage"
            if p < 0.9 * pop
            else "published",
        )

    def selected(i):
        g, t = rows[i]
        return dict(line=g["line"], time=t, id=identifier(d, g, t))

    for j, case in enumerate(cases(cfg)):
        best.append([selected(i) for i in summary["days"][d]["leaders"][j]])
    base = read(d + "-0")["totals"]
    overhead = [selected(order(rows, base, 3, v)[0]) for v in cfg["overheadMinutes"]]
    equity = [
        selected(order(rows, [[r[0], r[1], r[col]] for r in base], 2)[0])
        for col in [5, 2, 6]
    ]
    leaders[d] = dict(matrix=best, overhead=overhead, equity=equity)
(root / "areas.geojson").write_text(
    json.dumps(geo, ensure_ascii=False, separators=(",", ":"))
)
(root / "leaders.json").write_text(json.dumps(dict(schema=2, days=leaders)))
school = list(csv.DictReader(open(root / "school-check.csv")))
raw = list(csv.DictReader(open(root / "timetable.csv")))
errors = [abs(int(r["delta"])) for r in school if r["delta"]]
assert len(errors) >= 30 and len(set(r["district"] for r in school if r["delta"])) == 12
assert all(r["allTimesEqual"] == "True" for r in school)
assert all(r["match"] == "True" and r["flip"] == "False" for r in raw)
validation = dict(
    schema=2,
    serviceDates=cfg["dates"],
    platformCases=len(raw),
    thresholdFlips=sum(r["flip"] == "True" for r in raw),
    schoolCases=len(school),
    comparable=len(errors),
    medianSeconds=statistics.median(errors),
    within480=sum(d <= 480 for d in errors),
    sameSource=True,
    fieldVerified=False,
    independentExternalFeed=False,
)
(root / "validation.json").write_text(json.dumps(validation, indent=2))
