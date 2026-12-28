"""Run: python -m unittest discover scripts"""
import json
import re
import unittest

import update_data as d
import update_places as p

PT = '{"type": "Point", "coordinates": [-79.4261303, 43.6650415]}'


class Places(unittest.TestCase):
    def test_worship_drops_contacts(self):
        r = {"FTH_ORGANIZATION": "ST PAULS CHURCH", "PLACE_NAME": None, "ADDRESS_FULL": "851 Ossington Ave", "FTH_FAITH": "Christian", "FTH_FIRST_NAME": "Ann", "FTH_EMAIL": "a@example.com", "geometry": PT}
        self.assertEqual(p.rows_from([r, r], p.worship), [["St Pauls Church", "851 Ossington Ave", -79.42613, 43.66504, "Christian"]])

    def test_centres(self):
        row = {"ASSET_NAME": "KEELE COMMUNITY CENTRE", "TYPE": "Community Centre", "ADDRESS": "181 Glenlake Ave", "geometry": '{"type": "MultiPoint", "coordinates": [[-79.46, 43.65]]}'}
        self.assertEqual(p.rows_from([row], p.centre)[0][0], "Keele Community Centre")
        self.assertEqual(p.rows_from([{**row, "TYPE": "Park"}, {**row, "ASSET_NAME": "CALICO PUBLIC SCHOOL"}, {**row, "ASSET_NAME": "MIMICO ARENA"}], p.centre), [])

    def test_bad_positions_are_dropped(self):
        for g in (None, '{"coordinates": []}', '{"coordinates": [0, 0]}', '{"coordinates": [null, null]}'):
            self.assertIsNone(p.position(g))

    def test_names(self):
        self.assertEqual(p.tidy("PAM McCONNELL  AQUATIC CENTRE"), "Pam McConnell Aquatic Centre")
        self.assertEqual(p.tidy("CF Sherway Gardens"), "CF Sherway Gardens")
        self.assertEqual(p.tidy("None"), "")

    def test_files(self):
        kinds = p.from_csv()
        self.assertEqual(len(kinds["waste"]), 7)
        data = json.loads(p.OUT.read_text(encoding="utf-8"))["kinds"]
        self.assertGreater(sum(map(len, data.values())), 3500)
        self.assertNotRegex(json.dumps(data), re.compile(r"[\w.]+@[\w.]+\.\w+"))
        self.assertEqual(set(data) >= set(p.FEEDS), True)

    def test_units_reach_the_station(self):
        units = d.read_units()
        self.assertGreaterEqual(len(units), 84)
        f = {"attributes": {"STATION": 332, "ADDRESS": "260 Adelaide St W", "PUBLIC_ED_OFFICE": "", "FIRE_PREV_OFFICE": "", "FIRE_OTHER": ""}, "geometry": {"x": -79.39, "y": 43.65}}
        s = d.parse_stations([f], {}, units)[0]
        self.assertIn("P332", s["u"])
        self.assertEqual(s["d"], 33)


if __name__ == "__main__":
    unittest.main()
