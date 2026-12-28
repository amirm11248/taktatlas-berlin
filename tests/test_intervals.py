import sys, random, unittest

sys.path.insert(0, "src")
from intervals import calculate, window, union


class Arithmetic(unittest.TestCase):
    def test_boundaries(self):
        self.assertEqual(window(900, 720, 900, 0, 7200, 0), (0, 180))
        self.assertEqual(window(900, 900, 900, 0, 24, 300), (0, 1))
        self.assertEqual(
            union([(0, 2), (0, 2), (1, 4), (6, 8), (9, 9)]), [(0, 4), (6, 8)]
        )

    def test_oracle(self):
        rng = random.Random(9)
        for _ in range(250):
            links = [[s, rng.randrange(0, 20) * 1000] for s in range(5)]
            net = dict(
                config=dict(seconds=120, walkLimit=12), origins=[["A", 1, links]]
            )
            deps = {
                s: [rng.randrange(-20, 150) for _ in range(rng.randrange(5))]
                for s, m in links
            }
            calls = [
                (rng.randrange(5), rng.randrange(-20, 150))
                for _ in range(rng.randrange(8))
            ]
            for grid, offset in [(0, 0), (5, 0), (5, 2)]:
                baseline, result, duplicate = calculate(
                    net,
                    dict(deps=deps, gaps=[dict(times=[[0], [0]], x=0, calls=calls)]),
                    10,
                    15,
                    0,
                    grid,
                    offset,
                )

                def works(t, cs):
                    return any(
                        links[s][1] <= 12000 and t + links[s][1] / 1000 <= d <= t + 15
                        for s, d in cs
                    )

                original = [(s, d) for s, ds in deps.items() for d in ds]
                starts = [
                    t + (0 if grid else 0.5) for t in range(offset, 120, grid or 1)
                ]
                self.assertEqual(baseline, [sum(works(t, original) for t in starts)])
                self.assertEqual(
                    result.get(0, 0),
                    sum(works(t, calls) and not works(t, original) for t in starts),
                )
                self.assertEqual(result, duplicate)


if __name__ == "__main__":
    unittest.main()
