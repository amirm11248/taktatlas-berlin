"""Reconcile the frozen boarding domain with published GTFS stop times."""

import json
import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, "src")
from common import load, rows
from compare import read, cases


def seconds(value):
    hour, minute, second = map(int, value.split(":"))
    if hour < 0 or not (0 <= minute < 60 and 0 <= second < 60):
        raise ValueError(f"Invalid GTFS time {value!r}")
    return hour * 3600 + minute * 60 + second


def services(day, calendar, exceptions):
    ymd = day.strftime("%Y%m%d")
    weekday = (
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
    )[day.weekday()]
    active = {
        r["service_id"]
        for r in calendar
        if r["start_date"] <= ymd <= r["end_date"] and r[weekday] == "1"
    }
    for r in exceptions:
        if r["date"] == ymd:
            if r["exception_type"] == "1":
                active.add(r["service_id"])
            elif r["exception_type"] == "2":
                active.discard(r["service_id"])
            else:
                raise ValueError("Invalid calendar exception")
    return active


def run():
    net = read("network")
    cfg = net["config"]
    relevant = {int(s) for _, _, links in net["origins"] for s, _ in links}
    _, _, _, _, used, _ = load("geo")
    indexed = {s: i for i, s in enumerate(used)}
    stops = {r["stop_id"]: r for r in rows("stops")}
    trips = {t["trip_id"]: t for t in rows("trips")}
    routes = {r["route_id"]: r for r in rows("routes")}
    assert not list(rows("frequencies"))
    assert all(t["route_id"] in routes for t in trips.values())
    calendars = list(rows("calendar"))
    exceptions = list(rows("calendar_dates"))
    date_lookup = {}
    for day in net["days"]:
        dt = date.fromisoformat(day)
        date_lookup[day] = [
            (shift, services(dt - timedelta(seconds=shift), calendars, exceptions))
            for shift in (0, 86400)
        ]
    low = min(start + offset for _, _, start, _, offset in cases(cfg))
    high = max(
        start + cfg["seconds"] + threshold for _, threshold, start, _, _ in cases(cfg)
    )
    dest = json.loads(Path("web/public/v2/destinations.json").read_text())
    pairs = [g for g in net["days"][cfg["dates"][0]]["gaps"] for t, *_ in g["times"]]
    trace_requests = defaultdict(list)
    for example in dest["examples"]:
        gap = pairs[example["index"]]
        record = next(r for r in dest["records"] if r["index"] == example["index"])
        for scenario in ("before", "after"):
            for trip, _, added, _, start, departure, end, arrival in example[scenario][
                "rides"
            ]:
                assert not added or scenario == "after" and trip == gap["template"]
                shift = record["time"] - gap["x"] if added else 0
                trace_requests[trip].append(
                    (start, departure - shift, end, arrival - shift)
                )
    checked_trace_legs = 0
    expected = {day: defaultdict(set) for day in net["days"]}
    excluded = {day: set() for day in net["days"]}
    counts = Counter()

    def compare(trip, calls):
        nonlocal checked_trace_legs
        service = trips[trip]["service_id"]
        for start, departure, end, arrival in trace_requests.get(trip, []):
            assert service in date_lookup[cfg["dates"][0]][0][1]
            assert any(
                any(
                    b == end and a == arrival and drop == "0"
                    for b, a, _, _, drop in calls[i + 1 :]
                )
                for i, (s, _, d, pickup, _) in enumerate(calls)
                if s == start and d == departure and pickup == "0"
            ), (trip, start, departure, end, arrival)
            checked_trace_legs += 1
        # The parser must count only public pickups with an onward public drop-off.
        last = max(
            (i for i, (_, _, _, _, drop) in enumerate(calls) if drop == "0"), default=-1
        )
        counts["trips"] += 1
        for day, schedules in date_lookup.items():
            for shift, active in schedules:
                if service not in active:
                    continue
                for i, (stop, _, departure, pickup, _) in enumerate(calls):
                    departure -= shift
                    if pickup != "0" or not low <= departure <= high:
                        continue
                    if i >= last:
                        continue
                    index = indexed.get(stop)
                    if index is None:
                        # Outside even the padded urban walking graph.
                        lon, lat = (
                            float(stops[stop]["stop_lon"]),
                            float(stops[stop]["stop_lat"]),
                        )
                        assert not (13.0 < lon < 13.9 and 52.3 < lat < 52.8), stop
                        excluded[day].add(stop)
                    elif index in relevant:
                        expected[day][index].add(departure)

    trip = None
    calls = []
    seq = -1
    for r in rows("stop_times"):
        counts["stopTimes"] += 1
        key = r["trip_id"]
        stop = r["stop_id"]
        assert key in trips and stop in stops
        if key != trip:
            if trip is not None:
                compare(trip, calls)
            trip, calls, seq = key, [], -1
        arrival, departure = seconds(r["arrival_time"]), seconds(r["departure_time"])
        sequence = int(r["stop_sequence"])
        assert (
            sequence > seq
            and arrival <= departure
            and (not calls or arrival >= calls[-1][2])
        )
        seq = sequence
        pickup, drop = r["pickup_type"] or "0", r["drop_off_type"] or "0"
        assert pickup in "0123" and drop in "0123"
        if departure >= 86400:
            counts["afterMidnightCalls"] += 1
        calls.append((stop, arrival, departure, pickup, drop))
    compare(trip, calls)
    for day, payload in net["days"].items():
        actual = {
            int(s): {d for d in ds if low <= d <= high}
            for s, ds in payload["deps"].items()
            if int(s) in relevant
        }
        assert {k: v for k, v in actual.items() if v} == expected[day], day
    assert checked_trace_legs == sum(map(len, trace_requests.values()))
    result = dict(
        schema=2,
        verifiedTraceLegs=checked_trace_legs,
        dates=cfg["dates"],
        frozenCalls=dict(counts),
        walkLinkedPlatforms=len(relevant),
        excludedRemotePlatforms={day: len(ids) for day, ids in excluded.items()},
        checkedPlatformDepartureTimes={
            day: sum(map(len, stops.values())) for day, stops in expected.items()
        },
    )
    print(json.dumps(result, indent=2))
    Path("web/public/v2/boarding-audit.json").write_text(
        json.dumps(result, indent=2) + "\n"
    )


if __name__ == "__main__":
    run()
