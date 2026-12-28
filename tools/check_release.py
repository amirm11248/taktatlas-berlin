from pathlib import Path
import hashlib, zipfile, json

dist = Path("web/dist")
with zipfile.ZipFile(dist / "taktatlas-source.zip") as archive:
    assert archive.testzip() is None
    for name in archive.namelist():
        assert (
            not name.startswith(("data/", ".env", "/")) and ".." not in Path(name).parts
        )
        assert archive.read(name) == Path(name).read_bytes(), name
    for p in Path("web/public").rglob("*"):
        if not p.is_file():
            continue
        name = p.relative_to("web/public")
        assert (dist / name).read_bytes() == p.read_bytes(), p
        if p.suffix != ".zip":
            assert p.as_posix() in archive.namelist(), p
with (dist / "SHA256SUMS").open("w") as stream:
    for p in sorted(dist.rglob("*")):
        if p.is_file() and p.name != "SHA256SUMS":
            print(
                hashlib.sha256(p.read_bytes()).hexdigest(),
                p.relative_to(dist),
                sep="  ",
                file=stream,
            )
print(
    "Source, distribution and checksums agree for",
    json.load(open(dist / "v2/manifest.json"))["id"],
)
