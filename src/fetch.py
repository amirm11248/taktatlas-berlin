from pathlib import Path
import subprocess, gzip, json, concurrent.futures
import xml.etree.ElementTree as ET

root = Path("data/raw/snapshot-01")
(root / "paths").mkdir(exist_ok=True)


def fetch(params):
    service, layer, start = params
    path = root / "paths" / f"{layer}-{start}.gz"
    if path.exists():
        return
    url = f"https://gdi.berlin.de/services/wfs/{service}?service=WFS&version=2.0.0&request=GetFeature&typeNames={service}:{layer}&count=5000&startIndex={start}"
    if service == "fussgaengernetz":
        url += "&sortBy=fid"
    data = subprocess.check_output(
        [
            "curl",
            "-fsSL",
            "--retry",
            "4",
            "--max-time",
            "120",
            url + "&outputFormat=application/json&srsName=EPSG:25833",
        ]
    )
    features = json.loads(data)["features"]
    print(layer, start, len(features), flush=True)
    path.write_bytes(gzip.compress(data, compresslevel=3, mtime=0))


jobs = [("lor_2021", "a_lor_plr_2021", 0)]
for layer in ["a_verbindungspunkte", "b_strassenelemente"]:
    n = int(ET.parse(root / (layer + ".hits")).getroot().attrib["numberMatched"])
    jobs.extend(("fussgaengernetz", layer, i) for i in range(0, n, 5000))
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch, jobs))
