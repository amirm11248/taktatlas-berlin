"""Small independent networks for missed transfers, boarding, direct walking and overtaking."""

import subprocess, tempfile, unittest
from pathlib import Path

binary = Path("data/cache/route").resolve()


def route(trips, links, rules="", shift=-1, trace=False):
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp)
        for f, v in [
            ("counts", "1 35 4 40"),
            ("weights", "1 123"),
            ("links", links),
            ("rules", rules),
            ("trips", trips),
        ]:
            (path / f).write_text(v)
        data = subprocess.check_output(
            [
                binary,
                "1",
                "1" if shift >= 0 else "-1",
                str(shift),
                "7200",
                "1.2",
                "2" if trace else "1",
            ],
            input=b"0",
            cwd=path,
        )
        return list(map(int, data.split()))


def trip(a, b, start, end, mask=1, pickup=1):
    return f"{mask} 2\n{a} {start} {start} {pickup} 0\n{b} {end} {end} 0 1\n"


access = "0 36 360\n37 1 0\n37 35 0\n"
first = trip(0, 1, 24300, 25000)
second = trip(2, 3, 25060, 25200)
via = "0 36 360\n37 38 60\n39 1 0\n"


class Tests(unittest.TestCase):
    def test_exact_board_and_walk(self):
        self.assertEqual(route(first, access), [0, 900, 300, 1, 1, 123, 0])
        self.assertEqual(route(trip(0, 1, 24301, 25000), access)[1], -1)
        self.assertEqual(route(first, access.replace("360", "865"))[1], -1)

    def test_permissions_and_missing(self):
        for trips in [
            trip(0, 1, 24300, 25000, mask=2),
            trip(0, 1, 24300, 25000, pickup=0),
            trip(1, 0, 24300, 25000),
        ]:
            self.assertEqual(route(trips, access)[1], -1)
        self.assertEqual(route(first, "")[1], -1)

    def test_minimum_and_added_second_leg(self):
        self.assertEqual(route(first + second, via)[3], 1)
        self.assertEqual(route(first + second, via, "1 2 99999")[4], 0)
        self.assertEqual(route(first + second, via, "1 2 120")[4], 0)
        self.assertEqual(route(first + second, via, "1 2 120", shift=60)[4], 1)

    def test_overtaking_and_walking(self):
        both = trip(0, 1, 24000, 25700) + first
        self.assertEqual(route(both, access, trace=True)[3], 25000)
        self.assertEqual(
            route(both, access + "0 1 120\n", trace=True), [0, 23400, 0, 23500, 100]
        )

    def test_rides_and_transfer_floor(self):
        # The second leg is catchable only with a 30-second explicit minimum.
        short = trip(2, 3, 25030, 25130)
        links = via.replace("37 38 60", "37 38 0")
        self.assertEqual(route(first + short, links)[3], 0)
        self.assertEqual(route(first + short, links, "1 2 30")[3], 1)
        # A fourth ride would be required to reach the final stop.
        legs = "".join(
            trip(i, i + 1, 23500 + 200 * i, 23600 + 200 * i) for i in range(3)
        )
        chain = "0 36 0\n37 37 0\n38 38 0\n39 39 0\n"
        self.assertEqual(route(legs, chain + "39 1 0\n")[3], 1)
        self.assertEqual(
            route(legs + trip(3, 0, 24100, 24200), chain + "36 1 0\n")[3], 0
        )

    def test_dropoff_prohibited(self):
        result = route(first.replace("0 1\n", "0 0\n"), access)
        self.assertEqual(result[1], -1)
        self.assertEqual(result[3], 0)

    def test_duplicate_platform(self):
        self.assertEqual(route(first, access + access), route(first, access))


if __name__ == "__main__":
    unittest.main()
