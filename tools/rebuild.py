"""Recompute in a fresh staging directory. Never fetch mutable feeds or replace the published tree."""

import hashlib, json, subprocess, tempfile, shutil, sys, os
from pathlib import Path

base = Path.cwd()
raw = base / "data/raw/snapshot-01"
for key, h in json.load(open("config/snapshot.json")).items():
    p = raw / key
    if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest() != h:
        raise SystemExit(f"Frozen input missing or changed: {p}")
stage = Path(tempfile.mkdtemp(prefix="stage-", dir=base / "data"))
print("Stage", stage, flush=True)
for path in ("src", "tests", "config", "docs"):
    shutil.copytree(path, stage / path, ignore=shutil.ignore_patterns("__pycache__"))
for file in ("Makefile", "requirements.txt"):
    shutil.copyfile(file, stage / file)
(stage / "data/cache").mkdir(parents=True)
(stage / "data/raw").symlink_to(base / "data/raw")
(stage / "web/src").mkdir(parents=True)
(stage / "web/public/v2").mkdir(parents=True)
(stage / ".venv").symlink_to(base / ".venv")
shutil.copytree(base / "web/public/data", stage / "web/public/data")
subprocess.run(["make", "frozen-analysis"], cwd=stage, check=True)
old = json.load(open(base / "web/public/v2/manifest.json"))
new = json.load(open(stage / "web/public/v2/manifest.json"))
diff = [
    f
    for f in old["files"].keys() | new["files"].keys()
    if old["files"].get(f) != new["files"].get(f)
]
if diff:
    raise SystemExit("Review changed files in staging: " + str(sorted(diff)))
print("All v2 output hashes reproduced", new["id"])
