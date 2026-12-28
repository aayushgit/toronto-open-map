"""Tests with answers shaped like the City server's. Run: python -m unittest discover scripts"""
import unittest

import update_data as u

PT = {"x": -79.38956, "y": 43.64831}


def councillors(n=25):
    return [{"attributes": {"WARD_NUMBER": float(i), "COUNCILLOR": f" Name {i} ", "PHONE_NUMBER": "416-555-0100 ", "EMAIL_ADDRESS": "x@example.com", "URL_LINK": "https://example.com"}} for i in range(1, n + 1)]


def station(number, prevention=" ", education=" ", other=" "):
    return {"attributes": {"STATION": number, "ADDRESS": "260 Adelaide St W", "TYPE_DESC": "Fire Station", "PUBLIC_ED_OFFICE": education, "FIRE_PREV_OFFICE": prevention, "FIRE_OTHER": other}, "geometry": PT}


class Parsing(unittest.TestCase):
    def test_councillors(self):
        out = u.parse_councillors(councillors())
        self.assertEqual(out["7"]["name"], "Name 7")
        with self.assertRaises(ValueError):
            u.parse_councillors(councillors(24))

    def test_roles(self):
        s = u.parse_stations([station(332, "Fire Prevention Office (S)", other="Division Commander / Platoon Chiefs"), station(116, "Fire Prevention Office (E, N)"), station(144, None, None, "Fire Investigations"), station(112, other="EMS Section - North Training Centre"), station(121, education="Public Education Office (N)")], {332: 33})
        by = {x["s"]: x["r"] for x in s}
        self.assertEqual(by[332], {"fp": "South", "co": 1, "dc": 33})
        self.assertEqual(by[116], {"fp": "East and North"})
        self.assertEqual(by[144], {"xt": "Fire Investigations"})
        self.assertIn("tr", by[112])
        self.assertEqual(by[121], {"pe": "North"})

    def test_police_filter(self):
        rows = [{"attributes": {"FACILITY_NAME": n, "ADDRESS": "1 A St "}, "geometry": PT} for n in ("11 Division", "Headquarters", "Marine Headquarters", "Traffic Services", "55 Substation")]
        self.assertEqual([p["n"] for p in u.parse_police(rows)], ["11 Division", "55 Substation", "Police Headquarters"])

    def test_short_feed_is_refused(self):
        feeds = {"councillors": councillors(), "fire": [station(332)], "police": [], "ems": [], "runs": []}
        names = {v[0]: k for k, v in u.FEEDS.items()}
        with self.assertRaises(ValueError):
            u.build(lambda layer, fields, extra: feeds[names[layer]])


if __name__ == "__main__":
    unittest.main()
