#!/usr/bin/env python3
"""Refresh site/live.json from the City of Toronto's public map server.

Standard library only. Run it by hand, from GitHub Actions, or from Windows Task Scheduler:

    python scripts/update_data.py            # fetch, check, write site/live.json
    python scripts/update_data.py --check    # fetch and check, write nothing

If any feed fails or looks incomplete the old file is kept and the script exits with an error,
so a bad day at the source never empties the map.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "live.json"
DC_FILE = ROOT / "data" / "district_chiefs.csv"
UNIT_FILE = ROOT / "data" / "stations.csv"
BASE = "https://gis.toronto.ca/arcgis/rest/services"

FEEDS = {
    "councillors": ("cot_geospatial6/MapServer/0", "WARD_NUMBER,COUNCILLOR,PHONE_NUMBER,EMAIL_ADDRESS,URL_LINK", {"returnGeometry": "false"}),
    "fire": ("cot_geospatial25/MapServer/3", "STATION,ADDRESS,TYPE_DESC,PUBLIC_ED_OFFICE,FIRE_PREV_OFFICE,FIRE_OTHER", {}),
    "police": ("cot_geospatial25/MapServer/8", "FACILITY_NAME,ADDRESS", {}),
    "ems": ("cot_geospatial25/MapServer/1", "ADDRESS", {}),
    "runs": ("cot_geospatial25/MapServer/12", "RUN_AREA", {"maxAllowableOffset": "0.0002"}),
}
MINIMUM = {"fire": 80, "police": 15, "ems": 35, "runs": 80}


def fetch(layer: str, fields: str, extra: dict) -> list[dict]:
    query = {"where": "1=1", "outFields": fields, "outSR": "4326", "geometryPrecision": "5", "f": "json", **extra}
    url = f"{BASE}/{layer}/query?{urllib.parse.urlencode(query)}"
    request = urllib.request.Request(url, headers={"User-Agent": "toronto-open-map/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                body = json.load(response)
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
    if "error" in body:
        raise RuntimeError(f"{layer}: {body['error']}")
    if body.get("exceededTransferLimit"):
        raise RuntimeError(f"{layer}: the server cut the answer short")
    return body["features"]


def clean(value) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def point(feature: dict) -> dict:
    return {"lon": feature["geometry"]["x"], "lat": feature["geometry"]["y"]}


def parse_councillors(features: list[dict]) -> dict:
    out = {}
    for f in features:
        a = f["attributes"]
        out[str(int(a["WARD_NUMBER"]))] = {
            "name": clean(a["COUNCILLOR"]) or "Vacant",
            "phone": clean(a["PHONE_NUMBER"]),
            "email": clean(a["EMAIL_ADDRESS"]),
            "url": clean(a["URL_LINK"]),
        }
    if set(out) != {str(i) for i in range(1, 26)}:
        raise ValueError(f"expected wards 1 to 25, got {sorted(out, key=int)}")
    return dict(sorted(out.items(), key=lambda kv: int(kv[0])))


AREAS = {"N": "North", "S": "South", "E": "East", "W": "West"}


def parse_stations(features: list[dict], chiefs: dict[int, int], units: dict[int, dict] | None = None) -> list[dict]:
    out = []
    for f in features:
        a, roles = f["attributes"], {}
        number = int(a["STATION"] or 0)
        prevention, education, other = clean(a["FIRE_PREV_OFFICE"]), clean(a["PUBLIC_ED_OFFICE"]), clean(a["FIRE_OTHER"])
        if prevention:
            found = re.search(r"\(([^)]*)\)", prevention)
            roles["fp"] = " and ".join(AREAS.get(x.strip(), x.strip()) for x in found[1].split(",")) if found else "Office"
        if education:
            found = re.search(r"\(([^)]*)\)", education)
            roles["pe"] = AREAS.get(found[1].strip(), found[1].strip()) if found else "Office"
        if other:
            if "Division Commander" in other:
                roles["co"] = 1
            elif re.search(r"Training|Burn House", other):
                roles["tr"] = other
            else:
                roles["xt"] = other
        if number in chiefs:
            roles["dc"] = chiefs[number]
        extra = {"u": units[number]["units"], "d": units[number]["district"]} if units and number in units else {}
        out.append({"s": number, "a": clean(a["ADDRESS"]), **point(f), "r": roles, **extra})
    return sorted(out, key=lambda x: x["s"])


def parse_police(features: list[dict]) -> list[dict]:
    keep = re.compile(r"Division$|Substation$|^Headquarters$")
    out = []
    for f in features:
        name = clean(f["attributes"]["FACILITY_NAME"])
        if keep.search(name):
            out.append({"n": "Police Headquarters" if name == "Headquarters" else name, "a": clean(f["attributes"]["ADDRESS"]), **point(f)})
    return sorted(out, key=lambda x: x["n"])


def tidy_address(text: str) -> str:
    return " ".join(w if w in {"E", "W", "N", "S"} else w.capitalize() for w in clean(text).split(" "))


def parse_ems(features: list[dict]) -> list[dict]:
    return sorted(({"a": tidy_address(f["attributes"]["ADDRESS"]), **point(f)} for f in features), key=lambda x: x["a"])


def parse_runs(features: list[dict]) -> dict:
    return {str(int(f["attributes"]["RUN_AREA"])): f["geometry"]["rings"] for f in sorted(features, key=lambda f: int(f["attributes"]["RUN_AREA"]))}


def read_chiefs() -> dict[int, int]:
    with open(DC_FILE, newline="", encoding="utf-8-sig") as fh:
        return {int(r["station_no"]): int(r["district_no"]) for r in csv.DictReader(fh)}


def read_units() -> dict[int, dict]:
    """Apparatus and district for each station. The City does not publish these, so they come from data/stations.csv."""
    with open(UNIT_FILE, newline="", encoding="utf-8-sig") as fh:
        return {int(r["station_no"]): {"units": r["apparatus"].split(), "district": int(r["district_no"] or 0)} for r in csv.DictReader(fh)}


def build(get=fetch) -> dict:
    raw = {name: get(*FEEDS[name]) for name in FEEDS}
    data = {
        "updated": dt.date.today().isoformat(),
        "councillors": parse_councillors(raw["councillors"]),
        "fire": parse_stations(raw["fire"], read_chiefs(), read_units()),
        "police": parse_police(raw["police"]),
        "ems": parse_ems(raw["ems"]),
        "runs": parse_runs(raw["runs"]),
    }
    for name, least in MINIMUM.items():
        if len(data[name]) < least:
            raise ValueError(f"{name}: only {len(data[name])} records, expected at least {least}")
    missing = {str(x["s"]) for x in data["fire"] if x["s"]} - set(data["runs"])
    if missing:
        print("note: stations without a run area:", ", ".join(sorted(missing)))
    return data


def changes(old: dict, new: dict) -> list[str]:
    lines = []
    for ward, now in new["councillors"].items():
        was = old.get("councillors", {}).get(ward, {}).get("name")
        if was != now["name"]:
            lines.append(f"Ward {ward}: {was} -> {now['name']}")
    for key, label in (("fire", "fire stations"), ("police", "police stations"), ("ems", "paramedic stations"), ("runs", "run areas")):
        if old.get(key) != new[key]:
            lines.append(f"{label} changed")
    return lines


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="do not write the file")
    args = parser.parse_args()
    try:
        new = build()
    except Exception as error:
        print(f"Update failed, keeping the current file: {error}", file=sys.stderr)
        return 1
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    found = changes(old, new)
    print("\n".join(found) or "No changes at the source.")
    if os.environ.get("GITHUB_OUTPUT"):  # tells the workflow whether there is anything to commit
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as fh:
            fh.write(f"changed={'true' if found else 'false'}\n")
    if not args.check:
        temp = OUT.with_suffix(".tmp")
        temp.write_text(json.dumps(new, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        temp.replace(OUT)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
