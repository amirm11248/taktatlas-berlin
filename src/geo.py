from common import *
import numpy as np, shapely as sh, pyproj, duckdb

toXY = pyproj.Transformer.from_crs(4326, 25833, always_xy=True).transform
toLL = pyproj.Transformer.from_crs(25833, 4326, always_xy=True).transform


def features(prefix):
    for p in sorted((raw / "paths").glob(prefix + "*.gz")):
        yield from json.load(gzip.open(p))["features"]


def load_layer(name):
    return json.load(open(raw / (name + ".geojson")))["features"]


def geom(f):
    return sh.geometry.shape(f["geometry"])


def ll(p):
    return [round(float(c), 5) for c in toLL(*p)]


def polygon(g, tol):
    shape = sh.transform(g.simplify(tol), toLL, interleaved=False)
    return json.loads(sh.to_geojson(sh.set_precision(shape, 0.00001)))


areas = list(features("a_lor"))
polys = sh.make_valid([geom(f) for f in areas])
tree = sh.STRtree(polys)
city = sh.union_all(polys)
districts = collections.defaultdict(list)
meta = {}
for f, g in zip(areas, polys):
    p = f["properties"]
    name = p["bez"].split(" - ")[-1]
    districts[name].append(g)
    meta[p["plr_id"]] = [
        p["plr_name"],
        name,
        p["bzr_name"],
        ll(g.representative_point().coords[0]),
    ]
geo = {
    "areas": {i: polygon(g, 23) for i, g in zip(meta, polys)},
    "districts": {k: polygon(sh.union_all(v), 25) for k, v in districts.items()},
}
pop = [
    f for f in load_layer("ua_einwohnerdichte_2025") if f["properties"]["ew2025"] > 0
]
origins = []
for f in pop:
    p = f["properties"]
    pt = geom(f).representative_point()
    j = tree.nearest(pt)
    origins.append(
        [
            areas[j]["properties"]["plr_id"],
            p["ew2025"],
            p["alter_10_u18"],
            p["alter_18_u65"],
            pt.coords[0],
            p["schluessel"],
        ]
    )
assert len(origins) == 15092 and sum(o[1] for o in origins) == 3913505
schools = [
    (f["properties"]["bsn"], f["properties"]["schulname"], f["geometry"]["coordinates"])
    for f in load_layer("schulen")
    if f["properties"]["schulart"] == "Oberstufenzentrum"
    and f["properties"]["traeger"] == "oeffentlich"
]
assert len(set(s[0] for s in schools)) == len(schools) == 34
connection = duckdb.connect(config={"threads": 2, "memory_limit": "256MB"})
data = connection.execute(
    f"select longitude,latitude,count(distinct opendata_id) as n from read_csv('{raw}/ihk.csv',nullstr='NULL',sample_size=-1) where latitude is not null and longitude is not null group by 1,2 order by 1,2"
).fetchnumpy()
x, y = toXY(data["longitude"], data["latitude"])
cells = collections.defaultdict(list)
size = conf["cell"]
for i in np.flatnonzero(sh.contains_xy(city, x, y)):
    cells[int(x[i] // size), int(y[i] // size)].append(
        (float(x[i]), float(y[i]), int(data["n"][i]))
    )
work = []
for (u, v), pts in cells.items():
    a, b, _ = min(
        pts,
        key=lambda p: (p[0] - (u + 0.5) * size) ** 2 + (p[1] - (v + 0.5) * size) ** 2,
    )
    work.append((sum(c for a0, b0, c in pts), (a, b)))
print(
    len(meta),
    "areas",
    len(work),
    "business cells",
    sum(w[0] for w in work),
    "registrations in Berlin",
)
stops = {r["stop_id"]: r for r in rows("stops")}
used = sorted({s for *_, cs in load("schedule") for s, *_ in cs})
paths = list(rows("pathways"))
linked = {r[k] for r in paths for k in ("from_stop_id", "to_stop_id")}
station_ids = used + sorted(linked - set(used))
index = {s: i for i, s in enumerate(station_ids)}
points = [o[4] for o in origins] + [s[2] for s in schools] + [w[1] for w in work]
npoints = len(points)
nodes = {}
lines = []
endpoints = []
roads = []
for f in features("a_ver"):
    nodes[f["properties"]["nummer"]] = len(nodes)
assert len(nodes) == 152704
ids = set()
for f in features("b_str"):
    p = f["properties"]
    ids.add(p["fid"])
    if p["oe_nutzung"] != "yes" or p["gilt_bis"]:
        continue
    line = geom(f)
    if line.length == 0:
        continue
    endpoints.append((nodes[p["von_vp"]], nodes[p["bis_vp"]], p["vricht"] == "B"))
    lines.append(line)
    if line.length > 140:
        roads.append(line.simplify(12))
assert len(ids) == 209194
print(len(lines), "edges", len(roads), "map lines")
coords = sh.get_coordinates(sh.transform(roads, toLL, interleaved=False))
geo["roads"] = [
    np.rint((c - [13, 52]) * 1e4).astype(int).flatten().tolist()
    for c in np.split(coords, np.cumsum(sh.get_num_coordinates(roads))[:-1])
]
export("map.json", geo)
base = npoints + len(station_ids)
links = []
for i, s in enumerate(station_ids):
    r = stops[s]
    if r["location_type"] == "2" or (r["location_type"] == "0" and s not in linked):
        xy = toXY(float(r["stop_lon"]), float(r["stop_lat"]))
        if 367000 < xy[0] < 419000 and 5800000 < xy[1] < 5846000:
            points.append(xy)
            links.append(npoints + i)
lines = np.array(lines)
query = sh.points(points)
closest = sh.STRtree(lines).nearest(query)
along = sh.line_locate_point(lines[closest], query)
snap = sh.distance(lines[closest], query)
lengths = sh.length(lines)
splits = collections.defaultdict(list)
for i, (node, j, d, offset) in enumerate(
    zip(list(range(npoints)) + links, closest, along, snap)
):
    if offset <= (160 if i < npoints else 90):
        splits[j].append((d, node, offset))
print(
    "origin snap distances",
    np.percentile(snap[: len(origins)], [50, 90, 95, 99, 100]),
    "OSZ max",
    max(snap[len(origins) : len(origins) + 34]),
    "business excluded",
    sum(snap[len(origins) + 34 : npoints] > 160),
)
with (cache / "graph").open("w") as stream:

    def edge(a, b, dist, both):
        print(a, b, round(dist, 3), int(both), file=stream)

    extra = base + len(nodes)
    for j, (u, v, both) in enumerate(endpoints):
        last = base + u
        start = 0
        for d, node, offset in sorted(splits.get(j, ())):
            edge(last, extra, d - start, both)
            edge(extra, node, offset, True)
            last = extra
            start = d
            extra += 1
        edge(last, base + v, lengths[j] - start, both)
    for r in paths:
        edge(
            npoints + index[r["from_stop_id"]],
            npoints + index[r["to_stop_id"]],
            float(r["traversal_time"] or 0) * 1.2,
            r["is_bidirectional"] == "1",
        )
save("geo", (meta, origins, schools, work, used, snap[:npoints]))
(cache / "counts").write_text(
    f"{len(origins)} {len(schools) + len(work)} {len(used)} {extra}"
)
