"""Run: python -m unittest discover scripts"""
import tempfile
import unittest
from pathlib import Path

import check_sources as c
import update_population as p


def statcan(value=3_300_000, members=None):
    def call(method, body):
        if method == "getCubeMetadata":
            return {"dimension": [{"member": members or [{"memberId": 9, "classificationCode": "3520005", "memberNameEn": "Toronto (C), Ontario"}, {"memberId": 8, "classificationCode": "35", "memberNameEn": "Ontario"}]}]}
        assert body[0]["coordinate"] == "9.0.0.0.0.0.0.0.0.0"
        return {"vectorDataPoint": [{"refPer": "2025-07-01", "value": value, "scalarFactorCode": 0}]}
    return call


class Population(unittest.TestCase):
    def test_city(self):
        self.assertEqual(p.city_estimate(statcan()), {"year": 2025, "n": 3_300_000})
        with self.assertRaises(ValueError):
            p.city_estimate(statcan(12))
        with self.assertRaises(ValueError):
            p.city_estimate(statcan(members=[{"memberId": 8, "classificationCode": "35", "memberNameEn": "Ontario"}]))

    def test_ward_file(self):
        year, wards = p.read_wards()
        self.assertEqual(len(wards), 25)
        if year == 2021:
            self.assertEqual(sum(wards.values()), 2_794_356)  # the published city total

    def test_mixed_years_refused(self):
        text = p.WARDS.read_text(encoding="utf-8").replace(",2021\n", ",2026\n", 1)
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "w.csv"
            f.write_text(text + ("" if "2026" in text else "x"), encoding="utf-8")
            with self.assertRaises(ValueError):
                p.read_wards(f)


class Sources(unittest.TestCase):
    def test_first_run_is_quiet_then_reports_once(self):
        seen, lines = c.compare({}, {"3d-massing": "2026-12-01"}, "2026-12-28")
        self.assertEqual(lines, [])
        seen, lines = c.compare(seen, {"3d-massing": "2027-12-01"}, "2026-12-29")
        self.assertEqual(len(lines), 1)
        seen, lines = c.compare(seen, {"3d-massing": "2027-12-01"}, "2027-02-10")
        self.assertEqual(len(lines), 1)  # the census reminder
        self.assertEqual(c.compare(seen, {"3d-massing": "2027-12-01"}, "2027-03-01")[1], [])


if __name__ == "__main__":
    unittest.main()
