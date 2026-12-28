"""Half-open start cells. Continuous cells have unit width in seconds.
For sampled instants both boarding boundaries are inclusive."""

from collections import defaultdict


def union(seq):
    out = []
    for a, b in sorted(seq):
        if b <= a:
            continue
        if out and a <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out


def complement(seq, n):
    last = 0
    for a, b in union(seq):
        if a > last:
            yield last, a
        last = b
    if last < n:
        yield last, n


def window(d, w, T, start, n, grid):
    if grid:
        return max(0, (d - T - start + grid - 1) // grid), min(
            n, (d - w - start) // grid + 1
        )
    return max(0, d - T - start), min(n, d - w - start)


def calculate(net, day, speed, T, start, grid=0, offset=0):
    cfg = net["config"]
    n = cfg["seconds"] // (grid or 1)
    start += offset
    origins = net["origins"]
    deps = {int(k): v for k, v in day["deps"].items()}
    inv = defaultdict(list)
    baseline = []
    for i, (area, p, links) in enumerate(origins):
        near = [
            (s, (m + 100 * speed - 1) // (100 * speed))
            for s, m in links
            if m <= cfg["walkLimit"] * speed * 100
        ]
        holes = list(
            complement(
                (
                    window(d, w, T, start, n, grid)
                    for s, w in near
                    for d in deps.get(s, ())
                ),
                n,
            )
        )
        baseline.append(n - sum(b - a for a, b in holes))
        if holes:
            for s, w in near:
                if w <= T:
                    for a, b in holes:
                        inv[s].append((i, w, a, b))
    yield baseline
    for gap in day["gaps"]:
        times = gap["times"]
        x = gap["x"]
        possible = []
        for s, d in gap["calls"]:
            for i, w, a, b in inv[s]:
                if (
                    window(d + times[-1][0] - x, w, T, start, n, grid)[1] > a
                    and window(d + times[0][0] - x, w, T, start, n, grid)[0] < b
                ):
                    possible.append((i, w, a, b, d - x))
        for t, *_ in times:
            changed = defaultdict(list)
            for i, w, a, b, d in possible:
                lo, hi = window(d + t, w, T, start, n, grid)
                if lo < hi and lo < b and hi > a:
                    changed[i].append((max(lo, a), min(hi, b)))
            yield {i: sum(b - a for a, b in union(v)) for i, v in changed.items()}
