from common import load, cache
from objectives import shortlist, identifier, root
import numpy as np, subprocess, time, json, csv

rows, chosen, access_winner = shortlist()
schedule = load("schedule")
meta, origins, schools, *_ = load("geo")


def run(i, step, trace=None):
    k = -1
    shift = 0
    if i != None:
        g, t = rows[i]
        k = next(
            j for j, r in enumerate(schedule) if r[0] == g["template"] and r[1] & 1
        )
        assert schedule[k][-1] == [tuple(c) for c in g["stops"]]
        shift = t - g["x"]
    start = time.monotonic()
    data = subprocess.check_output(
        [
            "./route",
            "1",
            str(k),
            str(shift),
            str(step),
            "1.2",
            "2" if trace != None else "0",
        ],
        cwd=cache,
        input=str(trace).encode(),
    )
    if trace != None:
        res = {}
        for line in data.splitlines():
            _, ts, school, end, feet, *legs = map(int, line.split())
            route = []
            for j in range(0, len(legs), 4):
                v, a, b, w = legs[j : j + 4]
                extra = v == len(schedule)
                r = schedule[k if extra else v]
                cs = r[-1]
                delta = shift if extra else 0
                assert cs[a][3] and cs[b][4] and a < b
                route.append(
                    [
                        r[0],
                        r[2],
                        extra,
                        w,
                        cs[a][0],
                        cs[a][2] + delta,
                        cs[b][0],
                        cs[b][1] + delta,
                    ]
                )
            res[ts, school] = dict(end=end, feet=feet, rides=route)
        return res
    print(i, step, time.monotonic() - start, flush=True)
    return np.fromstring(data, sep=" ", dtype=np.int32).reshape(-1, 7200 // step, 7)


records = []
examples = []
for step in [300, 60]:
    base = run(None, step)
    if step == 300:
        assert np.array_equal(
            base, np.loadtxt(cache / "tue", dtype=int).reshape(base.shape)
        )
    ids = base[:, 0, 0]
    weights = np.array([origins[i][1] for i in ids])
    n = 5400 // step
    for i in chosen if step == 300 else [access_winner]:
        g, t = rows[i]
        after = run(i, step)
        assert np.array_equal(base[:, :, 0], after[:, :, 0]) and np.all(
            after[:, :, 3:6] >= base[:, :, 3:6]
        )
        gained = after[:, :n, 4] > base[:, :n, 4]
        record = dict(
            id=identifier("20270105", g, t),
            index=i,
            line=g["line"],
            time=t,
            step=step,
            pop=int(weights.sum()),
            deadlineReach=int(weights @ gained.any(1)),
        )
        for name, k, l in [
            ("deadline", 4, n),
            ("schools", 3, 7200 // step),
            ("registrations", 5, 7200 // step),
        ]:
            for label, data in [("Before", base), ("After", after)]:
                record[name + label] = int(weights @ data[:, :l, k].sum(1))
            record[name + "Denominator"] = int(weights.sum() * l)
        records.append(record)
        print(record, flush=True)
        if step == 300:
            for changed in [True, False]:
                pool = np.argwhere(
                    (after[:, :, 3] > base[:, :, 3]) if changed else (base[:, :, 3] > 0)
                )
                for j, u in pool[:10]:
                    o = int(ids[j])
                    ts = int(23400 + step * u)
                    old = run(None, step, o)
                    new = run(i, step, o)
                    school = next(
                        (
                            s
                            for s in range(34)
                            if (ts, s) in old
                            and (ts, s) in new
                            and (
                                old[ts, s]["end"] > ts + 1800 >= new[ts, s]["end"]
                                if changed
                                else old[ts, s] == new[ts, s]
                            )
                        ),
                        None,
                    )
                    if school != None:
                        examples.append(
                            dict(
                                index=i,
                                changed=changed,
                                start=ts,
                                area=origins[o][0],
                                school=schools[school][0],
                                before=old[ts, school],
                                after=new[ts, school],
                            )
                        )
                        break
# Publish only complete reroutes. A cancelled minute-resolution pass must not
# overwrite the preceding release with a partially evaluated shortlist.
with open(root / "destinations.csv.tmp", "w") as f:
    writer = csv.DictWriter(f, fieldnames=records[0])
    writer.writeheader()
    writer.writerows(records)
(root / "destinations.json.tmp").write_text(
    json.dumps(dict(schema=2, records=records, examples=examples))
)
for artifact in ("destinations.csv", "destinations.json"):
    (root / (artifact + ".tmp")).replace(root / artifact)
