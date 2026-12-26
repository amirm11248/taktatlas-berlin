from common import *

meta, origins, schools, work, used, snap = load("geo")
idx = {s: i for i, s in enumerate(used)}
stops = {r["stop_id"]: r for r in rows("stops")}
groups = collections.defaultdict(list)
for s in used:
    groups[stops[s]["parent_station"] or s].append(s)
minimum = {}
for r in rows("transfers"):
    if r["transfer_type"] == "1":
        continue
    for a in groups.get(r["from_stop_id"], [r["from_stop_id"]]):
        for b in groups.get(r["to_stop_id"], [r["to_stop_id"]]):
            if a in idx and b in idx:
                key = idx[a], idx[b]
                minimum[key] = max(
                    minimum.get(key, 0),
                    int(r["min_transfer_time"] or 0)
                    if r["transfer_type"] != "3"
                    else 99999,
                )
with open(cache / "rules", "w") as f:
    for (a, b), m in minimum.items():
        print(a, b, m, file=f)
with open(cache / "weights", "w") as f:
    for i, o in enumerate(origins):
        print(o[1] if snap[i] <= 160 else 0, file=f)
    for i, w in enumerate(work):
        print(w[0] if snap[len(origins) + 34 + i] <= 160 else 0, file=f)
with open(cache / "trips", "w") as f:
    for k, (_, mask, *_, cs) in enumerate(load("schedule")):
        print(mask, len(cs), file=f)
        for s, a, b, p, q in cs:
            print(idx[s], a, b, p, q, file=f)
