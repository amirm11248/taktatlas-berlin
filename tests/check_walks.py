"""Cross-check directed network walks with SciPy, stratified across all districts."""

import sys

sys.path.insert(0, "src")
from common import load, cache
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from collections import defaultdict
import numpy as np
from random import Random

meta, origins, schools, work, used, snap = load("geo")
start = len(origins) + len(schools) + len(work)
n = int((cache / "counts").read_text().split()[-1])
edges = {}
for row in (cache / "graph").read_text().splitlines():
    a, b, w, both = row.split()
    a, b, w = int(a), int(b), float(w)
    edges[a, b] = min(w, edges.get((a, b), 1e9))
    if int(both):
        edges[b, a] = min(w, edges.get((b, a), 1e9))
x, y = zip(*edges)
graph = csr_matrix((list(edges.values()), (x, y)), shape=(n, n))
pools = defaultdict(list)
for i, o in enumerate(origins):
    if snap[i] <= 160:
        pools[meta[o[0]][1]].append(i)
rng = Random(256)
sample = {i: {} for d in sorted(pools) for i in rng.sample(pools[d], 12)}
assert len(sample) == 144
for row in (cache / "links").read_text().splitlines():
    a, b, w = row.split()
    if int(a) in sample and int(b) >= start:
        sample[int(a)][int(b)] = float(w)
for i, expected in sample.items():
    distances = dijkstra(graph, indices=i, directed=True, limit=1010.00001)
    assert set(
        np.nonzero(np.isfinite(distances[start : start + len(used)]))[0] + start
    ) == set(expected)
    assert all(abs(distances[b] - w) < 0.001 for b, w in expected.items())
print(
    len(sample),
    "origins,",
    sum(map(len, sample.values())),
    "stop distances verified by SciPy",
)
