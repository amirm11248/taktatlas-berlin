"""Python 3.10+ standard library. Run in an empty data directory. Reuses local files."""

import csv, io, json, zipfile, hashlib, subprocess, datetime, collections
from pathlib import Path
import xml.etree.ElementTree as ET


def get(name, url):
    p = Path(name)
    if not p.exists():
        tmp = p.with_suffix(p.suffix + ".part")
        subprocess.run(
            ["curl", "-fLsS", "--retry", "2", "--max-time", "600", url, "-o", str(tmp)],
            check=True,
        )
        tmp.replace(p)
    with p.open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1048576), b""):
            h.update(block)
    print(name, p.stat().st_size, h.hexdigest(), url)
    return p


def transit():
    z = zipfile.ZipFile(get("feed.zip", "https://www.vbb.de/vbbgtfs"))

    def rows(name):
        return csv.DictReader(
            io.TextIOWrapper(z.open(name + ".txt"), encoding="utf-8-sig")
        )

    for name in ["stops", "routes", "frequencies", "transfers"]:
        print(name, sum(1 for _ in rows(name)))
    cal = list(rows("calendar"))
    exceptions = list(rows("calendar_dates"))
    trips = collections.Counter(r["service_id"] for r in rows("trips"))
    for day in ["20270105", "20270107", "20270110"]:
        weekday = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
        ][
            datetime.date.fromisoformat(
                day[:4] + "-" + day[4:6] + "-" + day[6:]
            ).weekday()
        ]
        active = {
            r["service_id"]
            for r in cal
            if r["start_date"] <= day <= r["end_date"] and r[weekday] == "1"
        }
        for r in exceptions:
            if r["date"] == day:
                (active.add if r["exception_type"] == "1" else active.discard)(
                    r["service_id"]
                )
        n = sum(trips[s] for s in active)
        print(day, "VBB active trip rows", n)
        if not n:
            raise ValueError(day + " outside usable calendar")


def businesses():
    f = get(
        "ihk.csv",
        "https://media.githubusercontent.com/media/IHKBerlin/IHKBerlin_Gewerbedaten/master/data/IHKBerlin_Gewerbedaten.csv",
    )
    ids = set()
    points = set()
    counts = collections.Counter()
    with f.open(encoding="utf-8-sig", newline="") as stream:
        for r in csv.DictReader(stream):
            counts["rows"] += 1
            if r["opendata_id"]:
                ids.add(r["opendata_id"])
            try:
                x, y = float(r["longitude"]), float(r["latitude"])
            except (TypeError, ValueError):
                continue
            if 13.08 < x < 13.78 and 52.32 < y < 52.70:
                counts["rough_bbox"] += 1
                points.add((x, y))
    print(counts, "IDs", len(ids), "distinct bbox points", len(points))
    if not ids:
        raise ValueError("check Git LFS or new IHK filename")


def layer(service, layer):
    url = f"https://gdi.berlin.de/services/wfs/{service}?service=WFS&version=2.0.0&request=GetFeature&typeNames={service}:{layer}"
    hits = int(
        ET.parse(get(layer + ".hits", url + "&resultType=hits"))
        .getroot()
        .attrib["numberMatched"]
    )
    sample = service == "fussgaengernetz"
    data = json.loads(
        get(
            layer + (".sample" if sample else ".geojson"),
            url
            + f"&count={3 if sample else 30000}&outputFormat=application/json&srsName=EPSG:25833",
        ).read_bytes()
    )
    records = [x["properties"] for x in data["features"]]
    print(layer, "reported", hits, "read", len(records), "fields", list(records[0]))
    if layer == "schulen":
        print(
            "unique codes",
            len({r["bsn"] for r in records}),
            "providers",
            collections.Counter(r["traeger"] for r in records),
            "years",
            collections.Counter(r["schuljahr"] for r in records),
        )
        print(
            "public OSZ",
            sum(
                r["traeger"] == "oeffentlich" and r["schulart"] == "Oberstufenzentrum"
                for r in records
            ),
        )
    if layer.startswith("ua_"):
        vals = [r["ew2025"] for r in records]
        print(
            "unique keys",
            len({r["schluessel"] for r in records}),
            "nulls",
            vals.count(None),
            "negative",
            sum(v < 0 for v in vals if v != None),
            "positive",
            sum(v > 0 for v in vals if v != None),
            "positive sum",
            sum(v for v in vals if v and v > 0),
        )
        print(
            "null geometry",
            sum(x["geometry"] == None for x in data["features"]),
            "missing age in populated units",
            sum(
                r["ew2025"] > 0
                and (r["alter_10_u18"] == None or r["alter_18_u65"] == None)
                for r in records
            ),
        )
    if not sample and hits != len(records):
        raise ValueError("page the WFS before using")


if __name__ == "__main__":
    errors = []
    for fn, args in [
        (transit, ()),
        (businesses, ()),
        (layer, ("schulen", "schulen")),
        (layer, ("ua_einwohnerdichte_2025",) * 2),
        (layer, ("fussgaengernetz", "a_verbindungspunkte")),
        (layer, ("fussgaengernetz", "b_strassenelemente")),
    ]:
        try:
            fn(*args)
        except Exception as e:
            errors.append((fn.__name__, args, str(e)))
    if errors:
        raise SystemExit(str(errors))
