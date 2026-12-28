from objectives import *
from pathlib import Path
import io

net = read("network")
cfg = net["config"]
geo = read("geometry")
study = json.load(open(root.parent / "data/study.json"))
summary = dict(schema=2, legacy=study["id"], config=cfg, scenarios=cases(cfg), days={})


def table(name, headers):
    file = gzip.GzipFile(
        filename="",
        mode="wb",
        fileobj=open(root / (name + ".csv.gz"), "wb"),
        mtime=0,
        compresslevel=5,
    )
    stream = io.TextIOWrapper(file, encoding="utf8", newline="")
    streams.append(stream)
    writer = csv.writer(stream)
    writer.writerow(headers.split())
    return writer.writerow


streams = []
candidate = table(
    "candidates",
    "id date line route direction pattern template next previous proposed following duration stops shape minimumSpacing parallelWithin2400 variable alignmentWarning reach residentSeconds equitySeconds priorityReach reach60 equity70 equity90 residentMinutes access efficiency",
)
scenario = table(
    "scenarios",
    "id scenario reach weightedUnits equityUnits priorityReach reach60Exact equity70 equity90 rankReach rankAccess rankEquity rankEfficiency",
)
areas = table(
    "areas",
    "date area district population valid successfulSeconds priorityPopulation prioritySuccessfulSeconds missing",
)
ranking = table(
    "rankings",
    "date scope objective rank id line reach residentSeconds equitySeconds priorityReach reach60 duration",
)
for date, day in net["days"].items():
    rows = candidates(day)
    base = read(date + "-0")
    other = next(d for d in net["days"] if d != date)
    cross = {
        (g["pattern"], t): i for i, (g, t) in enumerate(candidates(net["days"][other]))
    }
    assert len(cross) == len(candidates(net["days"][other]))
    crossms = read(other + "-0")["totals"]
    other_rows = candidates(net["days"][other])
    meta = net["areas"]
    scopes = ["Berlin", *sorted(set(m[1] for m in meta.values()))]
    totals = defaultdict(lambda: [0] * 4)
    for (a, p, _), s in zip(net["origins"], base["baseline"]):
        for key in [a, meta[a][1], "Berlin"]:
            for j, v in enumerate([p, p * s, p * (s < 5760), p * s * (s < 5760)]):
                totals[key][j] += v
    for a, m in meta.items():
        pop = study["areas"][a]["pop"]
        valid = totals[a][0]
        assert valid == study["areas"][a]["n"]
        areas(
            [
                date,
                a,
                m[1],
                pop,
                *totals[a],
                "empty" if not pop else "coverage" if valid < 0.9 * pop else "",
            ]
        )
    info = dict(
        audit=day["audit"],
        examples=day["examples"],
        base=totals,
        ranks={},
        leaders=[],
        positive=sum(m[0] > 0 for m in base["totals"]),
    )
    summary["days"][date] = info
    ids = [identifier(date, g, t) for g, t in rows]
    assert len(set(ids)) == len(rows)

    def scopeMetrics(d):
        return [
            [sum(v[k] for a, v in areas.items() if meta[a][1] == d) for k in range(5)]
            for areas in base["areas"]
        ]

    for d in scopes:
        ms = base["totals"] if d == "Berlin" else scopeMetrics(d)
        info["ranks"][d] = []
        for k, key in enumerate(objectives):
            result = []
            for r, i in enumerate(winners(rows, ms, k), 1):
                g, t = rows[i]
                v = ms[i][:5]
                ranking([date, d, key, r, ids[i], g["line"], *v, g["duration"]])
                result.append([g["line"], i, t, g["head"], g["duration"], v])
            info["ranks"][d].append(result)
    print(date, totals["Berlin"], [r[0] for r in info["ranks"]["Berlin"]], flush=True)
    sensitivity = [[] for i in rows]
    special = [[] for i in rows]

    def ranks(ms, k, extra=0):
        a = [0] * len(rows)
        for rank, i in enumerate(order(rows, ms, k, extra), 1):
            a[i] = rank
        return a

    for j, args in enumerate(cases(cfg)):
        ms = read(date + "-" + str(j))["totals"]
        rr = [ranks(ms, k) for k in range(4)]
        info["leaders"].append([r.index(1) for r in rr])
        for i, m in enumerate(ms):
            rank = [r[i] for r in rr]
            sensitivity[i].append([*m[:3], *rank])
            scenario([ids[i], j, *m, *rank])
    for minutes in cfg["overheadMinutes"]:
        for i, r in enumerate(ranks(base["totals"], 3, minutes)):
            special[i].append(r)
    for col in [5, 6]:
        for i, r in enumerate(ranks([[m[0], m[1], m[col]] for m in base["totals"]], 2)):
            special[i].append(r)
    packages = defaultdict(list)
    i = 0
    for g in day["gaps"]:
        chunk = {k: v for k, v in g.items() if k not in ("calls", "times", "stops")}
        chunk.update(
            path=geo["shapes"][g["shape"]],
            stops=[
                [*geo["stops"][s], d - g["x"], p, q, s] for s, a, d, p, q in g["stops"]
            ],
            items=[],
        )
        for t, same, parallel in g["times"]:
            m = base["totals"][i]
            district = base["areas"][i]
            assert [sum(v[k] for v in district.values()) for k in range(5)] == m[:5]
            candidate(
                [
                    ids[i],
                    date,
                    g["line"],
                    g["route"],
                    g["direction"],
                    g["pattern"],
                    g["template"],
                    g["next"],
                    g["x"],
                    t,
                    g["y"],
                    g["duration"],
                    len(g["stops"]),
                    g["shape"],
                    same,
                    parallel,
                    g["variable"],
                    g["alignmentWarning"],
                    *m,
                    m[1] / 60,
                    m[1] / 7200,
                    m[1] / 120 / g["duration"],
                ]
            )
            match = cross.get((g["pattern"], t))
            chunk["items"].append(
                dict(
                    i=i,
                    id=ids[i],
                    time=t,
                    same=same,
                    parallel=parallel,
                    m=m,
                    areas=district,
                    scenarios=sensitivity[i],
                    special=special[i],
                    other=None
                    if match is None
                    else {
                        "metrics": crossms[match],
                        "duration": other_rows[match][0]["duration"],
                        "sameTiming": all(
                            (a - g["x"], d - g["x"])
                            == (
                                other_a - other_rows[match][0]["x"],
                                other_d - other_rows[match][0]["x"],
                            )
                            for (_, a, d, _, _), (_, other_a, other_d, _, _) in zip(
                                g["stops"], other_rows[match][0]["stops"], strict=True
                            )
                        ),
                    },
                )
            )
            i += 1
        packages[g["line"]].append(chunk)
    for line, gaps in packages.items():
        assert line.isalnum()
        write(
            date + "-" + line + "-line", dict(schema=2, date=date, line=line, gaps=gaps)
        )
    info["search"] = {
        line: sorted({a for g in gaps for v in g["items"] for a in v["areas"]})
        for line, gaps in packages.items()
    }
    write(date + "-index", info)
    summary["days"][date] = {
        k: v for k, v in info.items() if k not in ("ranks", "base", "search")
    }
    summary["days"][date]["best"] = [r[0] for r in info["ranks"]["Berlin"]]
    summary["days"][date]["city"] = totals["Berlin"]
for f in streams:
    f.close()
(root / "summary.json").write_text(json.dumps(summary, ensure_ascii=False))
