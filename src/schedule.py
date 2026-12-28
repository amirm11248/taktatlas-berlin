from common import *

if next(rows("frequencies"), None) is not None:
    raise SystemExit("Frequency-based GTFS service is outside the frozen study model.")
routes = {r["route_id"]: r for r in rows("routes")}
stops = {r["stop_id"]: r for r in rows("stops")}
dates = conf["dates"]
days = [active(d) for d in dates] + [
    active(
        (datetime.datetime.strptime(d, "%Y%m%d") - datetime.timedelta(days=1)).strftime(
            "%Y%m%d"
        )
    )
    for d in dates
]
trips = {
    r["trip_id"]: r for r in rows("trips") if any(r["service_id"] in d for d in days)
}
calls = collections.defaultdict(list)
for r in rows("stop_times"):
    key = r["trip_id"]
    if key in trips:
        calls[key].append(
            (
                int(r["stop_sequence"]),
                r["stop_id"],
                sec(r["arrival_time"]),
                sec(r["departure_time"]),
                r["pickup_type"] in ("", "0"),
                r["drop_off_type"] in ("", "0"),
            )
        )
import sys

wide = "--wide" in sys.argv
result = []
for key, cs in calls.items():
    cs.sort()
    t = trips[key]
    r = routes[t["route_id"]]
    for shift in (0, 86400):
        if cs[-1][2] - shift < (19500 if wide else 23400) or cs[0][3] - shift > (
            35000 if wide else 34200
        ):
            continue
        mask = sum(
            1 << j for j in range(3) if t["service_id"] in days[j + 3 * bool(shift)]
        )
        if not mask:
            continue
        stops_on_trip = [
            (s, a - shift, b - shift, int(p and i < len(cs) - 1), int(q and i > 0))
            for i, (_, s, a, b, p, q) in enumerate(cs)
        ]
        assert all(cs[i - 1][3] <= cs[i][2] for i in range(1, len(cs)))
        if (
            mask & 1
            and r["route_short_name"] == "M4"
            and any(
                stops[s]["stop_name"].startswith("Antonplatz") and abs(b - 25620) < 180
                for s, a, b, _, _ in stops_on_trip
            )
        ):
            print(
                key,
                [
                    (stops[s]["stop_name"], s, b)
                    for s, a, b, _, _ in stops_on_trip
                    if any(
                        n in stops[s]["stop_name"]
                        for n in ("Antonplatz", "Greifswalder", "Hackescher")
                    )
                ],
            )
        result.append(
            (
                key,
                mask,
                r["route_short_name"],
                r["route_type"],
                t["trip_headsign"],
                t["route_id"],
                stops_on_trip,
            )
        )
print(len(result), "trips in analysis horizon")
save("wide" if wide else "schedule", result)
