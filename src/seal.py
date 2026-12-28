from pathlib import Path
import gzip, hashlib, json, subprocess
from compare import root


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


files = {
    p.name: digest(p)
    for p in sorted(root.iterdir())
    if p.is_file() and p.name != "manifest.json"
}
identity = dict(
    schema=2,
    decoded={
        p.name: hashlib.sha256(gzip.decompress(p.read_bytes())).hexdigest()
        for p in sorted(root.glob("*.json.gz"))
    },
    config=digest(Path("config/v2.json")),
    snapshot=digest(Path("config/snapshot.json")),
    legacy=digest(root.parent / "data/manifest.json"),
    files=files,
)
identity["id"] = hashlib.sha256(
    json.dumps(identity, sort_keys=True).encode()
).hexdigest()[:16]
identity["generator"] = subprocess.check_output(
    ["git", "log", "-1", "--format=%H", "--", "src", "config"], text=True
).strip()
(root / "manifest.json").write_text(json.dumps(identity, indent=2))
Path("web/src/generated.ts").write_text(
    "export const release = "
    + json.dumps(identity["id"])
    + ";\nexport const summary = "
    + (root / "summary.json").read_text()
    + ";\n"
)
print(identity["id"])
