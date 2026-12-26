from common import *
import numpy as np, hashlib

meta, origins, schools, work, used, snap = load("geo")
digest = hashlib.sha256()
for p in sorted(
    [
        *raw.glob("*.zip"),
        *raw.glob("*.csv"),
        *raw.glob("*.geojson"),
        *raw.glob("paths/*.gz"),
        *Path("src").glob("*.py"),
        *Path("src").glob("*.cpp"),
        Path("config/study.json"),
        Path("requirements.txt"),
    ]
):
    digest.update(p.read_bytes())
build = digest.hexdigest()[:14]
for fn in ["map.json", "context.json"]:
    data = json.load(open(out / fn))
    data["id"] = build
    export(fn, data)
pop = np.array([o[1] for o in origins])
valid = snap[: len(origins)] <= 160
groups = collections.defaultdict(list)
for i, o in enumerate(origins):
    for key in ("Berlin", o[0], meta[o[0]][1]):
        groups[key].append(i)
for key in list(groups):
    if key not in meta:
        meta[key] = [key, "", "", []]
values = {}
with open(out / "atlas.csv", "w", encoding="utf-8-sig") as file:
    writer = csv.writer(file)
    writer.writerow(
        [
            "build",
            "date",
            "id",
            "name",
            "district",
            "population",
            "modelled",
            "board_percent",
            "mean_walk_min_success",
            "mean_wait_min_success",
            "mean_osz30",
            "mean_ihk45",
            "osz_by_8_percent",
            "population_below_80_percent",
        ]
        + [f"{m // 60:02}:{m % 60:02}" for m in range(390, 510, 5)]
    )
    for day, fn in enumerate(["tue", "sun"]):
        v = np.loadtxt(cache / fn, dtype=int).reshape(-1, 24, 7)
        assert np.all(v[:, :, 0] == np.flatnonzero(valid)[:, None])
        if not day:
            assert np.array_equal(
                v[np.searchsorted(v[:, 0, 0], load("pilot")[:, 0, 0])], load("pilot")
            )
        full = np.zeros((len(origins), 24, 7), dtype=int)
        full[valid] = v
        for key, (name, district, region, center) in meta.items():
            idx = np.array(groups[key], int)
            eligible = int(pop[idx].sum())
            idx = idx[valid[idx]]
            weight = pop[idx]
            n = int(weight.sum())
            item = values.setdefault(
                key,
                dict(
                    name=name,
                    district=district,
                    region=region,
                    center=center,
                    pop=eligible,
                    n=n,
                    days=[],
                ),
            )
            if not n:
                writer.writerow(
                    [build, conf["dates"][day], key, name, district, eligible, n]
                    + [""] * 31
                )
                item["days"].append(None)
                continue
            u = full[idx]
            hit = u[:, :, 1] >= 0
            samples = weight @ hit

            def avg(x):
                return round(float(np.average(x.mean(1), weights=weight)), 3)

            def minutes(x):
                return (
                    round(float((weight @ (hit * x)).sum() / samples.sum() / 60), 2)
                    if samples.sum()
                    else None
                )

            series = [np.round(samples / n * 100, 2).tolist()] + [
                np.round(weight @ u[:, :, j] / n, 3).tolist() for j in (3, 5)
            ]
            row = [
                round(avg(hit * 100), 2),
                minutes(u[:, :, 2]),
                minutes(u[:, :, 1] - u[:, :, 2]),
                avg(u[:, :, 3]),
                avg(u[:, :, 5]),
                avg(u[:, :18, 4] * 100),
                int(weight[hit.mean(1) < 0.8].sum()),
            ]
            item["days"].append(
                dict(
                    zip(
                        [
                            "rate",
                            "walk",
                            "wait",
                            "schools",
                            "work",
                            "deadline",
                            "poor",
                            "series",
                        ],
                        row + [series],
                    )
                )
            )
            writer.writerow(
                [
                    build,
                    conf["dates"][day],
                    key,
                    name,
                    district,
                    eligible,
                    n,
                    *row,
                    *series[0],
                ]
            )
        print(fn, values["Berlin"]["days"][day])
        for attr in ["rate", "schools", "work"]:
            print(
                attr,
                np.percentile(
                    [v["days"][day][attr] for v in values.values() if v["n"]],
                    [0, 10, 25, 50, 75, 90, 100],
                ),
            )
        print(
            "coverage",
            [
                (k, v["n"], v["pop"], round(v["n"] / v["pop"], 4))
                for k, v in values.items()
                if not v["district"]
            ],
        )
score, k, h, area, x, y = load("scores")[0]
trip = load("schedule")[k]
departures = [x + delta for delta in offsets_for(x, y)[1:]]
pilot = dict(
    departures=departures,
    area=area,
    template=trip[0],
    line=trip[2],
    minutes=(trip[-1][-1][1] - x) // 60,
    start=x,
    end=y,
    results=load("scenarios"),
    example=load("example"),
    stable=load("stable"),
)
export(
    "study.json",
    dict(
        id=build,
        areas=values,
        pilot=pilot,
        work=sum(
            w[0] for i, w in enumerate(work) if snap[len(origins) + 34 + i] <= 160
        ),
    ),
)
with open(out / "scenarios.csv", "w") as f:
    writer = csv.writer(f)
    writer.writerow(
        [
            "build",
            "area",
            "date",
            "step_seconds",
            "m_s",
            "line",
            "departure",
            "added_minutes",
            "boarding_equivalents",
            "education_equivalents",
            "mean_extra_ihk45",
            "mean_extra_osz30",
        ]
    )
    for (date, step, speed), results in zip(
        [
            ("20270105", 300, 1.2),
            ("20270105", 60, 1.2),
            ("20270105", 300, 1),
            ("20270105", 300, 1.4),
            ("20270107", 300, 1.2),
        ],
        pilot["results"],
    ):
        for j, g in enumerate(results):
            writer.writerow(
                [
                    build,
                    area,
                    date,
                    step,
                    speed,
                    trip[2],
                    datetime.datetime.fromtimestamp(
                        departures[j], datetime.timezone.utc
                    ).strftime("%H:%M"),
                    pilot["minutes"],
                    *g,
                ]
            )
export("journeys.json", dict(id=build, **pilot))

export(
    "areas.geojson",
    {
        "type": "FeatureCollection",
        "id": build,
        "features": [
            {
                "type": "Feature",
                "id": key,
                "properties": {
                    "name": values[key]["name"],
                    "district": values[key]["district"],
                },
                "geometry": geom,
            }
            for key, geom in json.load(open(out / "map.json"))["areas"].items()
        ],
    },
)
import rank  # regenerate proposals before hashing the public files
from freeze import build_replay
build_replay(build)
from check_destinations import verify as check_destinations
check_destinations()
export(
    "manifest.json",
    dict(
        id=build,
        config=conf,
        files={
            p.name: hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(out.glob("*"))
            if p.name != "manifest.json"
        },
    ),
)
