from pilot import *


def fmt(r, shift):
    o, t, dest, arrival, last, *legs = r
    result = []
    cursor = t
    for i in range(0, len(legs), 4):
        trip, start, end, walk = legs[i : i + 4]
        added = trip == len(schedule)
        key, mask, name, kind, head, route, calls = schedule[k if added else trip]
        s, _, dep, p, _ = calls[start]
        e, arr, _, _, q = calls[end]
        if added:
            dep += shift
            arr += shift
        assert p and q and cursor + walk <= dep <= arr and mask & 1
        cursor = arr
        result.append(
            dict(
                trip=key,
                line=name,
                add=added,
                origin=stop(s),
                fromId=s,
                to=stop(e),
                toId=e,
                departure=dep,
                arrival=arr,
                walk=walk,
            )
        )
    assert cursor + last == arrival
    return dict(start=t, end=arrival, last=last, legs=result)


traces = []
for shift in offsets:
    data = run(shift, trace=True)
    by = {}
    for r in data:
        if r[3] <= 28800:
            by[r[0], r[2]] = fmt(r, shift)
    traces.append(by)
shared = set.intersection(*(set(d) for d in traces))


def rank(a):
    rows = [d[a] for d in traces]
    return (
        sum(1 for r in rows if any(l["add"] for l in r["legs"])),
        sum(1 for r in rows if len(r["legs"]) == 2),
        rows[-1]["start"] - rows[0]["start"],
        -len(rows[-1]["legs"]),
        origins[a[0]][1],
    )


for a in sorted(sorted(shared), key=rank, reverse=True)[:3]:
    print(a, schools[a[1]], rank(a), [d[a] for d in traces])
choices = sorted(sorted(shared), key=rank, reverse=True)
a = choices[0]


def example(a):
    return {
        "school": schools[a[1]][1],
        "code": schools[a[1]][0],
        "rows": [d[a] for d in traces],
    }


save("example", example(a))
save(
    "stable",
    example(next(a for a in choices if all(d[a] == traces[0][a] for d in traces))),
)
