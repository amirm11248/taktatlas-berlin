from pathlib import Path
import gzip, json, csv, sys
from collections import defaultdict
from intervals import calculate

root = Path("web/public/v2")


def read(name):
    return json.load(gzip.open(root / (name + ".json.gz")))


def write(name, obj):
    (root / (name + ".json.gz")).write_bytes(
        gzip.compress(
            json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(),
            mtime=0,
            compresslevel=5,
        )
    )


def cases(c):
    return [[v, t, c["start"], 0, 0] for v in c["speeds"] for t in c["thresholds"]] + [
        [12, 900, c["earlier"], 0, 0],
        [12, 900, c["start"], 60, 0],
        [12, 900, c["start"], 300, 0],
        [12, 900, c["start"], 300, 150],
    ]


def compute(net):
    c = net["config"]
    n = c["seconds"]
    origins = net["origins"]
    for date, day in net["days"].items():
        for j, args in enumerate(cases(c)):
            print(date, args, flush=True)
            results = calculate(net, day, *args)
            baseline = next(results)
            if not j:
                fixed = baseline
            totals = []
            areas = []
            for changes in results:
                m = [0] * 7
                groups = defaultdict(lambda: [0] * 5)
                for i, dt in changes.items():
                    assert 0 < dt <= n // (args[3] or 1) - baseline[i]
                    a, p, _ = origins[i]
                    q = p * dt
                    v = [
                        p,
                        q,
                        q if fixed[i] * 100 < n * 80 else 0,
                        p if fixed[i] * 100 < n * 80 else 0,
                        p if dt >= 60 else 0,
                    ]
                    for k, z in enumerate(v):
                        m[k] += z
                        if not j:
                            groups[a][k] += z
                    for k, cut in enumerate(c["priority"][1:]):
                        if fixed[i] * 100 < n * cut:
                            m[k + 5] += q
                totals.append(m)
                if not j:
                    areas.append(groups)
            assert len(totals) == day["audit"]["minutes"]
            write(
                date + "-" + str(j), dict(baseline=baseline, totals=totals, areas=areas)
            )
            print(
                sum(bool(m[0]) for m in totals),
                max(totals, key=lambda m: m[1]),
                flush=True,
            )


if __name__ == "__main__":
    compute(read("network"))
