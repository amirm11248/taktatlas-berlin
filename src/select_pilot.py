from common import *
import bisect

meta, origins, schools, work, used, snap = load("geo")
S = len(origins) + len(schools) + len(work)
schedule = load("schedule")
idx = {s: i for i, s in enumerate(used)}
agency = {r["route_id"]: r["agency_id"] for r in rows("routes")}
times = collections.defaultdict(list)
patterns = collections.defaultdict(list)
routes = collections.defaultdict(list)
for k, (key, mask, name, kind, head, route, cs) in enumerate(schedule):
    if not mask & 1:
        continue
    for s, a, b, p, q in cs:
        if p:
            times[idx[s]].append(b)
    if kind == "700" and name.isdigit() and agency[route] == "796":
        patterns[name, tuple(c[0] for c in cs)].append((cs[0][2], k))
        routes[name, cs[0][0], cs[1][0]].append(cs[0][2])
for t in times.values():
    t.sort()
near = collections.defaultdict(list)
failed = collections.defaultdict(set)
for i, o in enumerate(origins):
    if snap[i] <= 160:
        failed[i] = set(range(23400, 30600, 300))
for line in open(cache / "links"):
    i, b, m = line.split()
    i = int(i)
    b = int(b) - S
    if i >= len(origins):
        break
    w = math.ceil(float(m) / 1.2)
    if b < 0 or w > 720 or i not in failed:
        continue
    near[b].append((i, w))
    a = times[b]
    for t in list(failed[i]):
        j = bisect.bisect_left(a, t + w)
        if j < len(a) and a[j] <= t + 900:
            failed[i].remove(t)
scores = []
for (name, pattern), entries in patterns.items():
    entries.sort()
    for (x, k), (y, h) in zip(entries, entries[1:]):
        if not (23400 <= x <= 27600 and 960 <= y - x <= 2400):
            continue
        if any(x < t < y for t in routes[name, *pattern[:2]]):
            continue
        affected = set()
        for (s, _, a, p, _), (_, _, b, _, _) in zip(schedule[k][-1], schedule[h][-1]):
            if not p:
                continue
            for i, w in near[idx[s]]:
                for t in failed[i]:
                    if a < t + w < b:
                        affected.add((i, t))
        if not affected:
            continue
        by = collections.Counter()
        for i, t in sorted(affected):
            by[origins[i][0]] += origins[i][1]
        scores.append((sum(by.values()), k, h, by.most_common(1)[0][0], x, y))
scores.sort(reverse=True)
save("scores", scores)
for score, k, h, area, x, y in scores[:8]:
    print(score, k, schedule[k][:6], meta[area], x, y)
