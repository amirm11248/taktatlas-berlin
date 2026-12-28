"""Audit privately, export only metadata and aggregate diagnostics."""

from common import *
import numpy as np, shapely as sh, hashlib
from xml.etree import ElementTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from compare import root, read

meta, o, s, w, used, snap = load("geo")
audit = Path("docs/audit.txt").read_text()
sources = Path("docs/sources.md").read_text()
files = {}
# Only numerical inputs enter the snapshot lock. WFS hits are separate audit records.
paths = sorted(
    [*raw.glob("paths/*.gz"), *raw.glob("*.geojson"), raw / "feed.zip", raw / "ihk.csv"]
)
layers = collections.defaultdict(set)
for p in paths:
    key = str(p.relative_to(raw))
    data = p.read_bytes()
    entry = files[key] = dict(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    if p.suffix == ".gz":
        layer, start = p.stem.rsplit("-", 1)
        service = "lor_2021" if layer.startswith("a_lor") else "fussgaengernetz"
        entry["resource"] = (
            f"https://gdi.berlin.de/services/wfs/{service}?service=WFS&version=2.0.0&request=GetFeature&typeNames={service}:{layer}&count=5000&startIndex={start}"
            + ("&sortBy=fid" if service == "fussgaengernetz" else "")
            + "&outputFormat=application/json&srsName=EPSG:25833"
        )
    else:
        layer = p.stem
        entry["resource"] = next(
            line.split()[3]
            for line in audit.splitlines()
            if line.startswith(p.name + " ")
        )
        assert entry["sha256"] in audit
    if p.suffix in (".gz", ".geojson"):
        obj = json.loads(gzip.decompress(data) if p.suffix == ".gz" else data)
        fs = obj["features"]
        geoms = [sh.geometry.shape(f["geometry"]) for f in fs]
        entry.update(
            rows=len(fs),
            crs=obj.get("crs"),
            fields=list(fs[0]["properties"]),
            invalid=int(sum(~sh.is_valid(geoms))),
        )
        for f in fs:
            ident = f.get("id") or f["properties"].get("fid")
            assert ident and ident not in layers[layer]
            layers[layer].add(ident)
        if layer.startswith("ua_"):
            distances = [
                g.representative_point().distance(g.centroid)
                for g, f in zip(geoms, fs)
                if f["properties"]["ew2025"] > 0
            ]
            entry["representativeCentroidMetres"] = np.percentile(
                distances, [50, 95, 99, 100]
            ).tolist()
reported = {
    key.removesuffix(".hits"): int(
        ElementTree.parse(raw / key).getroot().attrib["numberMatched"]
    )
    for key in [
        "a_verbindungspunkte.hits",
        "b_strassenelemente.hits",
        "schulen.hits",
        "ua_einwohnerdichte_2025.hits",
    ]
}
for name, count in reported.items():
    assert len(layers[name]) == count, (name, count)
print({k: len(v) for k, v in layers.items()}, flush=True)
files["ihk.csv"].update(
    rows=371716, crs="WGS84", fields=["opendata_id", "latitude", "longitude"]
)
files["feed.zip"].update(
    crs="WGS84",
    tables={
        n: dict(
            bytes=feed.getinfo(n).file_size,
            fields=next(
                csv.reader(io.TextIOWrapper(feed.open(n), encoding="utf-8-sig"))
            ),
        )
        for n in feed.namelist()
        if n.endswith(".txt")
    },
)
manifest = dict(
    schema=2,
    files=files,
    sources=sources.splitlines()[6:12],
    retrievalLocal="2026-12-26 Europe/Berlin",
    retrievalUTC=None,
)
lock = Path("config/snapshot.json")
hashes = {k: v["sha256"] for k, v in files.items()}
if lock.exists():
    assert hashes == json.load(open(lock))
else:
    lock.write_text(json.dumps(hashes, indent=2))
(root / "sources.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
edges = np.loadtxt(cache / "graph", usecols=(0, 1, 3), dtype=int)
n = int((cache / "counts").read_text().split()[-1])
graph = csr_matrix((np.ones(len(edges)), (edges[:, 0], edges[:, 1])), shape=(n, n))
_, labels = connected_components(graph, directed=False)
stops = list(rows("stops"))
platforms = collections.Counter(
    (r["stop_lon"], r["stop_lat"]) for r in stops if r["location_type"] == "0"
)
trips = list(rows("trips"))
routes = {r["route_id"] for r in rows("routes")}
assert all(r["route_id"] in routes for r in trips)
trans = list(rows("transfers"))
net = read("network")
a = dict(
    pop=sum(r[1] for r in o),
    valid=sum(r[1] for i, r in enumerate(o) if snap[i] <= 160),
    snapMetres=np.percentile(snap[: len(o)], [50, 95, 99, 100]).tolist(),
    excludedBlocks=int(sum(snap[: len(o)] > 160)),
    schoolCodes=len(set(r[0] for r in s)),
    schoolMaxMetres=float(max(snap[len(o) : len(o) + len(s)])),
    retainedRegistrations=sum(
        r[0] for r, d in zip(w, snap[len(o) + len(s) :]) if d <= 160
    ),
    cells=len(w),
    excludedCells=int(sum(snap[len(o) + len(s) :] > 160)),
    weakComponents=len(set(labels)),
    oneWay=int(sum(edges[:, 2] == 0)),
    wfs={k: len(v) for k, v in layers.items()},
    wfsReported=reported,
    platformsAtSharedPoints=sum(v for v in platforms.values() if v > 1),
    noCoordinates=sum(not r["stop_lon"] or not r["stop_lat"] for r in stops),
    active={
        d: sum(r["service_id"] in ids for r in trips)
        for d in conf["dates"]
        for ids in [active(d)]
    },
    transferTypes=collections.Counter(r["transfer_type"] for r in trans),
    specificTransfers=sum(
        any(
            r[k] for k in ("from_route_id", "to_route_id", "from_trip_id", "to_trip_id")
        )
        for r in trans
    ),
    blockIds=sum(bool(r["block_id"]) for r in trips),
    shapeWarnings={
        d: sum(g["alignmentWarning"] for g in v["gaps"]) for d, v in net["days"].items()
    },
    frequencyRows=len(list(rows("frequencies"))),
)
print(a)
(root / "quality.json").write_text(json.dumps(dict(schema=2, **a), indent=2))
