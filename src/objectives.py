from compare import read, write, root, cases
from collections import defaultdict
import csv, gzip, json

objectives = ["reach", "access", "equity", "efficiency"]


def candidates(day):
    return [(g, t) for g in day["gaps"] for t, *_ in g["times"]]


def identifier(date, g, t):
    return f"5bf0855623e2-{date}-{g['template']}-{t - g['x']}-{g['pattern']}"


def order(rows, ms, k, overhead=0):
    def key(i):
        g, t = rows[i]
        m = ms[i]
        score = m[k] if k < 3 else m[1] / (g["duration"] + 60 * overhead)
        return (
            -score,
            -m[1],
            -m[0],
            abs(2 * t - g["x"] - g["y"]),
            t,
            identifier("", g, t),
        )

    return sorted(range(len(rows)), key=key)


def winners(rows, ms, k):
    seen = set()
    for i in order(rows, ms, k):
        line = rows[i][0]["line"]
        if line not in seen:
            seen.add(line)
            yield i


def shortlist():
    net = read("network")
    date = net["config"]["dates"][0]
    rows = candidates(net["days"][date])
    ms = read(date + "-0")["totals"]
    result = []
    for k in range(4):
        i = next(winners(rows, ms, k))
        g, t = rows[i]
        print(
            objectives[k],
            i,
            g["line"],
            t,
            g["template"],
            g["x"],
            g["duration"],
            ms[i],
            flush=True,
        )
        result.append(i)
    access_winner = result[objectives.index("access")]
    return rows, list(dict.fromkeys(result)), access_winner


if __name__ == "__main__":
    shortlist()
