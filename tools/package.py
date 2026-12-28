"""Bundle only redistributable source and aggregated study data."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo, ZIP_STORED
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
        for f in sorted(path.iterdir()):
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
            "playwright-core",
        ] and not dep.startswith("@types/"):
            visit(dep)
temporary = public / "taktatlas-source.zip.tmp"
with ZipFile(temporary, "w", ZIP_DEFLATED) as z:
    for pattern in [
        "LICENSE",
        "Makefile",
        "Taktatlas.command",
        "README.md",
        "README.en.md",
        "docs/*.de.md",
        "docs/guide.en.md",
        "docs/screenshots/en/*.webp",
        "requirements.txt",
        "config/*.json",
        "docs/screenshots/*.webp",
        "docs/submission/*.md",
        "release/RELEASE-faa0979cc8e0f652.md",
        "docs/selection.md",
        "docs/sources.md",
        "docs/feasibility.md",
        "docs/audit.txt",
        "docs/spotcheck.txt",
        "src/*.py",
        "src/*.cpp",
        "tests/*.py",
        "tools/*.py",
        ".github/workflows/*.yml",
        "docs/validation.md",
        "docs/release-checklist.md",
        "docs/data-dictionary.md",
        "docs/method-v2.md",
        "docs/adversarial-audit.md",
        "docs/deployment.md",
        "evidence/destination-audit.log",
        "evidence/final-rebuild-audit.log",
        "evidence/connector-audit.log",
        "evidence/route-audit.log",
        "evidence/raw-boarding-audit.log",
        "evidence/final.log",
        "evidence/performance.log",
        "evidence/destinations.log",
        "evidence/representative.log",
        "evidence/rebuild.log",
        "evidence/replay.log",
        "evidence/raw.log",
        "evidence/base.log",
        "web/public/v2/*",
        "web/public/data/*",
        "web/public/.nojekyll",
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
        "web/benchmark.mjs",
        "web/qa-webkit.mjs",
        "web/index.html",
    ]:
        for p in sorted(Path(".").glob(pattern)):
            if p.is_file():
                item = ZipInfo(p.as_posix(), (2026, 12, 26, 0, 0, 0))
                item.external_attr = (
                    0o100755 if p.suffix == ".command" else 0o100644
                ) << 16
                z.writestr(
                    item,
                    p.read_bytes(),
                    compress_type=ZIP_STORED if p.suffix == ".gz" else ZIP_DEFLATED,
                )
with ZipFile(temporary) as z:
    assert z.testzip() is None
    assert all(z.read(p) == Path(p).read_bytes() for p in z.namelist())
    print(len(z.namelist()), "source archive entries verified")

temporary.replace(public / "taktatlas-source.zip")
