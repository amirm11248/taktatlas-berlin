from compare import read, cases
import subprocess, tempfile

net = read("network")
origins = net["origins"]
config = net["config"]
for date, day in net["days"].items():
    with tempfile.TemporaryFile(mode="w+") as f:
        gaps = day["gaps"]
        deps = day["deps"]
        matrix = cases(config)
        size = 1 + max(
            max(map(int, deps)),
            max(s for a, p, links in origins for s, m in links),
            max(s for g in gaps for s, d in g["calls"]),
        )
        print(len(origins), size, len(gaps), len(matrix), file=f)
        for a, p, links in origins:
            print(p, len(links), *(x for l in links for x in l), file=f)
        for s in range(size):
            ds = deps.get(str(s), [])
            print(len(ds), *ds, file=f)
        for g in gaps:
            print(
                len(g["calls"]),
                len(g["times"]),
                *(x for s, d in g["calls"] for x in (s, d - g["x"])),
                *(t[0] for t in g["times"]),
                file=f,
            )
        for args in matrix:
            print(*args, file=f)
        f.seek(0)
        with subprocess.Popen(
            ["data/cache/seconds"], stdin=f, stdout=subprocess.PIPE
        ) as proc:
            for j, args in enumerate(matrix):
                data = read(date + "-" + str(j))
                for k, row in enumerate([data["baseline"], *data["totals"]]):
                    assert list(map(int, proc.stdout.readline().split())) == row, (
                        date,
                        args,
                        k,
                    )
                print(date, args, len(data["totals"]), "matched", flush=True)
            assert not proc.stdout.read() and proc.wait() == 0
