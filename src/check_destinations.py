"""Re-route origins near all pickup stops for the five leading citywide departures."""

from common import load, cache, out, json, csv
import subprocess
import numpy as np


def verify():
    ranking = json.loads((out / "ranking.json").read_text())
    meta, origins, schools, work, used, snap = load("geo")
    S = len(origins) + len(schools) + len(work)
    schedule = load("schedule")
    idx = {s: i for i, s in enumerate(used)}
    near = {}
    with (cache / "links").open() as f:
        for record in f:
            i, b, m = record.split()
            i = int(i)
            if i >= len(origins):
                break
            if int(b) >= S and snap[i] <= 160 and float(m) <= 864:
                near.setdefault(int(b) - S, set()).add(i)
    tue = np.loadtxt(cache / "tue", dtype=int).reshape(-1, 24, 7)
    base = {block[0, 0]: block for block in tue}
    results = []
    for r in ranking["routes"][:5]:
        k = next(
            k for _, k, h, _, _, _ in load("scores") if schedule[k][0] == r["trip"]
        )
        ids = sorted(
            set().union(
                *(near.get(idx[s], set()) for s, _, _, p, _ in schedule[k][-1] if p)
            )
        )
        raw = subprocess.check_output(
            ["./route", "1", str(k), str(r["time"] - r["before"]), "300", "1.2", "1"],
            input=" ".join(map(str, ids)).encode(),
            cwd=cache,
        )
        before = np.stack([base[i] for i in ids])
        after = np.fromstring(raw, sep=" ", dtype=int).reshape(len(ids), 24, 7)
        assert np.array_equal(before[:, :, 0], after[:, :, 0])
        assert np.all((before[:, :, 1] >= 0) <= (after[:, :, 1] >= 0))
        changed = ((before[:, :, 1] < 0) & (after[:, :, 1] >= 0)).any(axis=1)
        w = np.array([origins[i][1] for i in ids]) * changed
        assert int(w.sum()) == r["people"]
        assert np.all(after[:, :, 3:6] >= before[:, :, 3:6])
        schools_gain = int(w @ ((after[:, :18, 4] > before[:, :18, 4]).any(axis=1)))
        work_gain = round(
            float(w @ (after[:, :, 5] - before[:, :, 5]).mean(axis=1) / w.sum()), 2
        )
        row = [
            r["line"],
            r["trip"],
            r["time"],
            len(ids),
            r["people"],
            schools_gain,
            work_gain,
        ]
        print(row, flush=True)
        results.append(row)
    with (out / "destinations.csv").open("w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(
            [
                "line",
                "template_trip_id",
                "departure_seconds",
                "origins_checked",
                "boarding_population",
                "new_osz_by_8_population_among_beneficiaries",
                "mean_additional_ihk45_among_beneficiaries",
            ]
        )
        writer.writerows(results)
    ranking["destinations"] = [
        dict(line=l, time=t, boarding=n, schools=s, work=w)
        for l, _, t, _, n, s, w in results
    ]
    (out / "ranking.json").write_text(
        json.dumps(ranking, ensure_ascii=False, separators=(",", ":"))
    )


if __name__ == "__main__":
    verify()
