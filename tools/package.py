"""Bundle only redistributable source and aggregated study data."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

web = Path("web")
public = web / "public"
credit = public / "third-party.txt"
(public / "snapshot.txt").write_text(
    "Taktatlas Berlin · 26.12.2026 · WFS / EPSG:25833\n"
    "https://gdi.berlin.de/services/wfs/lor_2021?service=WFS&request=GetCapabilities\n"
    "https://gdi.berlin.de/services/wfs/fussgaengernetz?service=WFS&request=GetCapabilities\n"
    + Path("docs/audit.txt").read_text()
)
seen = set()
with credit.open("w") as stream:

    def visit(package):
        path = web / "node_modules" / package
        file = path / "package.json"
        if package in seen or not file.exists():
            return
        seen.add(package)
        info = json.loads(file.read_text())
        print(package, info.get("version"), info.get("license"), file=stream)
        for f in path.iterdir():
            if f.is_file() and f.name.lower().startswith(
                ("license", "licence", "notice")
            ):
                print(f.read_text(errors="replace"), file=stream)
        for dep in sorted(info.get("dependencies", {})):
            visit(dep)

    for dep in sorted(json.loads((web / "package.json").read_text())["dependencies"]):
        if dep not in [
            "typescript",
            "vite",
            "@vitejs/plugin-react",
            "@tailwindcss/vite",
            "@astryxdesign/cli",
            "playwright-core",
        ] and not dep.startswith("@types/"):
            visit(dep)
with ZipFile(public / "taktatlas-source.zip", "w", ZIP_DEFLATED) as z:
    for pattern in [
        "LICENSE",
        "Makefile",
        "Taktatlas.command",
        "README.md",
        "requirements.txt",
        "config/*.json",
        "docs/selection.md",
        "docs/sources.md",
        "docs/feasibility.md",
        "docs/audit.txt",
        "docs/spotcheck.txt",
        "src/*.py",
        "src/*.cpp",
        "tests/*.py",
        "tools/package.py",
        "web/public/data/*",
        "web/public/*.svg",
        "web/public/*.webp",
        "web/public/third-party.txt",
        "web/public/snapshot.txt",
        "web/src/*",
        "web/src/hooks/*.ts",
        "web/src/lib/*.ts",
        "web/*.json",
        "web/*.ts",
        "web/qa.mjs",
        "web/index.html",
    ]:
        for p in sorted(Path(".").glob(pattern)):
            if p.is_file():
                z.write(p)
