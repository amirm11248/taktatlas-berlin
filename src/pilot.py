from common import *
import subprocess, numpy as np

meta, origins, schools, work, used, snap = load("geo")
schedule = load("schedule")
stops = {r["stop_id"]: r for r in rows("stops")}


def stop(s):
    return stops[s]["stop_name"].replace(" (Berlin)", "").removeprefix("Berlin, ")


score, k, h, area, x, y = load("scores")[0]
cs = schedule[k][-1]
ids = [i for i, o in enumerate(origins) if o[0] == area and snap[i] <= 160]
weights = np.array([origins[i][1] for i in ids])
print(area, meta[area], len(ids), weights.sum(), [(stop(s), d) for s, a, d, p, q in cs])


def run(shift, day=1, step=300, speed=1.2, trace=False):
    data = subprocess.check_output(
        [
            "./route",
            str(day),
            str(k if shift else -1),
            str(shift),
            str(step),
            str(speed),
            "2" if trace else "1",
        ],
        cwd=cache,
        input=" ".join(map(str, ids)).encode(),
    )
    if trace:
        return [list(map(int, l.split())) for l in data.splitlines()]
    result = np.fromstring(data, sep=" ").reshape(len(ids), -1, 7)
    assert np.all(result[:, :, 0] == np.array(ids)[:, None])
    return result


offsets = offsets_for(x, y)
