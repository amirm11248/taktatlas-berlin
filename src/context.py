from common import *
import numpy as np, shapely as sh, pyproj

toLL = pyproj.Transformer.from_crs(25833, 4326, always_xy=True).transform
water = [
    sh.geometry.shape(f["geometry"])
    for f in json.load(open(raw / "ua_einwohnerdichte_2025.geojson"))["features"]
    if f["properties"]["etypklar"] == "Body of water"
]
water = sh.transform(
    sh.union_all(sh.make_valid(water)).simplify(20), toLL, interleaved=False
)
lines = collections.defaultdict(list)
for r in rows("shapes"):
    x, y = float(r["shape_pt_lon"]), float(r["shape_pt_lat"])
    if 12.77 < x < 14.06 and 52.13 < y < 52.88:
        lines[r["shape_id"]].append((x, y))
seen = set()
roads = []
for points in sorted(lines.values(), key=len, reverse=True):
    if len(points) < 2:
        continue
    line = sh.LineString(points).simplify(0.00045)
    prev = None
    stroke = []
    for lon, lat in line.coords:
        pt = (round((lon - 13) * 10000), round((lat - 52) * 10000))
        if prev is not None:
            segment = tuple(sorted((pt, prev)))
            if segment not in seen:
                if not stroke:
                    stroke.extend(prev)
                stroke.extend(pt)
                seen.add(segment)
            elif stroke:
                roads.append(stroke)
                stroke = []
        prev = pt
    if stroke:
        roads.append(stroke)
export(
    "context.json",
    dict(
        water=json.loads(sh.to_geojson(sh.set_precision(water, 0.00001))), roads=roads
    ),
)
