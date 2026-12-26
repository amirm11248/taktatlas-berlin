from pathlib import Path
import csv, io, json, zipfile, gzip, datetime, math, collections, pickle

raw = Path("data/raw/snapshot-01")
cache = Path("data/cache")
out = Path("web/public/data")
conf = json.load(open("config/study.json"))
feed = zipfile.ZipFile(raw / "feed.zip")


def rows(name):
    return csv.DictReader(
        io.TextIOWrapper(feed.open(name + ".txt"), encoding="utf-8-sig")
    )


def sec(rawtime):
    h, m, s = map(int, rawtime.split(":"))
    return h * 3600 + m * 60 + s


def active(day):
    weekday = datetime.datetime.strptime(day, "%Y%m%d").strftime("%A").lower()
    services = {
        r["service_id"]
        for r in rows("calendar")
        if r["start_date"] <= day <= r["end_date"] and r[weekday] == "1"
    }
    for r in rows("calendar_dates"):
        if r["date"] == day:
            (services.add if r["exception_type"] == "1" else services.discard)(
                r["service_id"]
            )
    return services


def save(name, obj):
    with open(cache / name, "wb") as f:
        pickle.dump(obj, f)


def load(name):
    with open(cache / name, "rb") as f:
        return pickle.load(f)


def export(name, obj):
    (out / name).write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    )


def offsets_for(first, second):
    offsets = [round((second - first) * j / 240) * 60 for j in range(4)]
    assert min(b - a for a, b in zip(offsets, offsets[1:] + [second - first])) >= 240
    return offsets
