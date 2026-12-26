"""Reconcile the published study against CSVs, source calendars and platform rows."""

import csv, json, hashlib, subprocess, sys
from pathlib import Path

sys.path.insert(0, "src")
out = Path("web/public/data")


def sec(t):
    h, m, s = map(int, t.split(":"))
    return h * 3600 + m * 60 + s


def read(name):
    return json.loads((out / name).read_bytes())


manifest = read("manifest.json")
for name, value in manifest["files"].items():
    assert hashlib.sha256((out / name).read_bytes()).hexdigest() == value, name
s = read("study.json")
ranking = read("ranking.json")
assert ranking["id"] == s["id"]
lines = ranking["routes"]
assert len(lines) == len({r["line"] for r in lines}) > 1
assert all(a["people"] >= b["people"] for a,b in zip(lines,lines[1:]))
with (out/"ranking.csv").open() as f:
    exported = list(csv.DictReader(f))
assert len(exported)==len(lines)
for pos, (route, row) in enumerate(zip(lines,exported),1):
    assert row["line"] == route["line"] and int(row["rank"])==pos
    assert int(row["potential_residents"])==route["people"]==max(v["people"] for v in route["variants"])
    assert sec(row["departure"]+":00")==route["time"]
    for v in route["variants"]:
        assert route["before"]+240 <= v["time"] <= route["after"]-240
        assert sum(n for z,n in v["zones"])==v["people"]
        assert all(0<n<=s["areas"][z]["n"] for z,n in v["zones"])
        if v["people"]:
            e = v["sample"]
            assert 0<=e["board"]-e["leave"]<=900 and e["board"]>=v["time"]
        if v["time"]==route["time"]:
            assert v["zones"]==route["zones"]
print("Verified ranked alternatives and departure estimates for",len(lines),"lines.")
local = ranking["districts"]
assert len(local) == 12
with (out / "departures.csv").open() as f:
    departures = list(csv.DictReader(f))
assert len(departures) == ranking["tested"] == 6435
assert len({r["template_trip_id"] for r in departures}) == ranking["gaps"] == 480
assert s["areas"]["Berlin"]["days"][0]["poor"] == 137392
assert all(0<=int(r["limited_"+d])<=int(r[d]) for d in ["Berlin",*local] for r in departures)
for prefix, group in [("",ranking),("limited_",ranking["limited"])]:
    assert group["districts"].keys()==local.keys()
    for r in departures:
        assert sum(int(r[prefix+d]) for d in local) == int(r[prefix+"Berlin"])
    for district, routes in {"Berlin":group["routes"], **group["districts"]}.items():
        maxima = {}
        for r in departures:
            maxima[r["line"]] = max(maxima.get(r["line"],0), int(r[prefix+district]))
        expected = sorted(((line,n) for line,n in maxima.items() if n), key=lambda x:(-x[1],x[0]))
        assert [(r["line"],r["people"]) for r in routes] == expected
        for route in routes:
            assert len(route["variants"]) == (route["after"]-route["before"])//60-7
            for i,v in enumerate(route["variants"]):
                assert route["before"] + 240 + 60*i == v["time"]
                assert sum(n for z,n in v["zones"]) == v["people"]
                assert all(district=="Berlin" or s["areas"][z]["district"]==district for z,n in v["zones"])
                if prefix:
                    assert all(n<=s["areas"][z]["days"][0]["poor"] for z,n in v["zones"])
                assert bool(v["sample"]) == bool(v["people"])
            assert any(v["time"]==route["time"] and v["people"]==route["people"] and v["zones"]==route["zones"] for v in route["variants"])
print("Verified all district rankings and 6,435 city totals.")
p = s["pilot"]
areas = s["areas"]
assert (
    s["id"]
    == manifest["id"]
    == read("map.json")["id"]
    == read("context.json")["id"]
    == read("journeys.json")["id"]
)
assert len(read("areas.geojson")["features"]) == 542
assert len(areas) == 555
districts = [a for key, a in areas.items() if not a["district"] and key != "Berlin"]
assert len(districts) == 12 and min(a["n"] / a["pop"] for a in districts) > 0.9
for attr in ["pop", "n"]:
    assert (
        sum(a[attr] for a in districts)
        == areas["Berlin"][attr]
        == sum(a[attr] for a in areas.values() if a["district"])
    )
assert areas["Berlin"]["pop"] == 3913505 and areas["Berlin"]["n"] == 3897829
assert s["work"] == 370846
with open(out / "atlas.csv", encoding="utf-8-sig") as file:
    table = list(csv.DictReader(file))
    assert len({(r["date"], r["id"]) for r in table}) == len(table) == 1110
    for r in table:
        assert r["build"] == s["id"]
        a = areas[r["id"]]
        d = a["days"][["20270105", "20270110"].index(r["date"])]
        if not a["n"]:
            assert not r["board_percent"] and d is None
            continue
        assert all(len(b) == 24 for b in d["series"])
        assert all(0 <= v <= 100 for v in d["series"][0])
        assert all(0 <= v <= 34 for v in d["series"][1])
        assert all(0 <= v <= s["work"] for v in d["series"][2])
        for series, key, col in zip(
            d["series"],
            ["rate", "schools", "work"],
            ["board_percent", "mean_osz30", "mean_ihk45"],
        ):
            assert d[key] == float(r[col]) and abs(d[key] - sum(series) / 24) < 0.011
        assert d["deadline"] == float(r["osz_by_8_percent"]) and d["poor"] == int(
            r["population_below_80_percent"]
        )
        assert [float(x) for x in list(r.values())[-24:]] == d["series"][0]
print("Checked all 1110 area/day records including missing values.")
assert p["departures"] == [sec(t) for t in ["07:24:00", "07:29:00", "07:34:00"]]
assert p["line"] == "395" and p["area"] == "10400938" and p["minutes"] == 36
with open(out / "scenarios.csv") as file:
    table = list(csv.DictReader(file))
    assert len(table) == 15
    for i, r in enumerate(table):
        assert (
            r["build"] == s["id"]
            and sec(r["departure"] + ":00") == p["departures"][i % 3]
        )
        assert list(map(float, list(r.values())[-4:])) == p["results"][i // 3][i % 3]
for result in p["results"]:
    assert [max(range(3), key=lambda j: result[j][k]) for k in range(3)] == [1, 2, 0]
assert [
    r["start"] - p["example"]["rows"][0]["start"] for r in p["example"]["rows"]
] == [0, 300, 600, 900]
assert all(r == p["stable"]["rows"][0] for r in p["stable"]["rows"])
print("All 15 simulations match the downloadable departures and gains.")
if "--public" in sys.argv:
    sys.exit()
from common import active, rows, sec

assert sec("7:07:00") == sec("07:07:00") and sec("25:01:00") == 90060
current = active("20270105")
assert current != active("20270110")
trips = {r["trip_id"]: r for r in rows("trips") if r["service_id"] in current}
assert len(trips) == 69095
required = {
    l["trip"] for e in ["example", "stable"] for r in p[e]["rows"] for l in r["legs"]
} | {"315124156", "314634651"}
assert required <= trips.keys()
raw = {k: [] for k in required}
for r in rows("stop_times"):
    if r["trip_id"] in raw:
        raw[r["trip_id"]].append(r)
for line in raw.values():
    line.sort(key=lambda r: int(r["stop_sequence"]))
assert sec(raw[p["template"]][0]["departure_time"]) == p["start"]
assert sec(raw["314634651"][0]["departure_time"]) == p["end"]
assert [r["stop_id"] for r in raw[p["template"]]] == [
    r["stop_id"] for r in raw["314634651"]
]
for suffix, time in [
    ("140011::8", "7:07:00"),
    ("110003::2", "7:11:00"),
    ("100002::1", "7:28:00"),
]:
    assert any(
        r["stop_id"].endswith(suffix) and sec(r["departure_time"]) == sec(time)
        for r in raw["315124156"]
    )
for example in ["example", "stable"]:
    for i, r in enumerate(p[example]["rows"]):
        cursor = r["start"]
        for leg in r["legs"]:
            seq = raw[leg["trip"]]
            delta = p["departures"][i - 1] - p["start"] if leg["add"] else 0
            assert cursor + leg["walk"] <= leg["departure"] < leg["arrival"]
            assert any(
                o["stop_id"] == leg["fromId"]
                and sec(o["departure_time"]) + delta == leg["departure"]
                and o["pickup_type"] == "0"
                for o in seq[:-1]
            )
            assert any(
                o["stop_id"] == leg["toId"]
                and sec(o["arrival_time"]) + delta == leg["arrival"]
                and o["drop_off_type"] == "0"
                for o in seq[1:]
            )
            cursor = leg["arrival"]
        assert cursor + r["last"] == r["end"] <= 28800
print("Raw VBB calendar, M4 and every leg of the eight exported journeys verified.")
