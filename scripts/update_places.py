#!/usr/bin/env python3
"""Refresh site/places.json: gathering places, health and care, and city facilities. Standard library only.

    python scripts/update_places.py            # fetch, check, write
    python scripts/update_places.py --offline  # only re-read data/places.csv

Some kinds come from Toronto Open Data. The rest are listed in data/places.csv, which you can edit.
Each kind is replaced only when its new copy looks complete. Otherwise the old one stays.
Only names, addresses and positions are kept. Contact names, phones and emails in the sources are dropped.
"""
from __future__ import annotations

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
OUT = ROOT / "site" / "places.json"
CSV = ROOT / "data" / "places.csv"
API = "https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/datastore_search"

# schools with a city program, and arenas and stadiums, are listed under their own kinds
NOT_CENTRE = re.compile(r"\b(SCHOOL|COLLEGIATE|INSTITUTE|ACADEMY|SECONDARY|ARENA|STADIUM)\b", re.I)


def tidy(text) -> str:
    text = re.sub(r"\s+", " ", str(text or "")).strip()
    if text == "None":
        return ""
    if sum(c.isupper() for c in text) > 3 * sum(c.islower() for c in text):
        text = re.sub(r"[A-Za-z]+('[A-Za-z]+)?", lambda m: m[0].capitalize() if not re.match(r'Mc[A-Z]', m[0]) else m[0][:3] + m[0][3:].lower(), text)
        text = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m[1].upper(), text)
    return text


def worship(r):
    return tidy(r["FTH_ORGANIZATION"] or r["PLACE_NAME"]), tidy(r["ADDRESS_FULL"]), tidy(r["FTH_FAITH"])


def childcare(r):
    return tidy(r["LOC_NAME"]), tidy(r["ADDRESS"]), f"{int(r['TOTSPACE'] or 0)} licensed spaces"


def retirement(r):
    return tidy(r["NAME"]), tidy(r["ADDRESS_FULL"]), f"{int(r['CAPACITY'])} residents at most" if r["CAPACITY"] else ""


def school(r):
    return tidy(r["NAME"]), tidy(r["ADDRESS_FULL"]), tidy(r["SCHOOL_TYPE_DESC"])


def centre(r):
    if r["TYPE"] == "Park" or NOT_CENTRE.search(r["ASSET_NAME"] or ""):
        return None
    return tidy(r["ASSET_NAME"]), tidy(r["ADDRESS"]), tidy(r["TYPE"])


# kind: (resource on Toronto Open Data, how to read a record, fewest records that look right)
FEEDS = {
    "wor": ("eafc9b0f-ba16-4be1-a196-304e35751b45", worship, 1100),
    "day": ("69403dde-a0b3-491d-9451-2338806a3bf0", childcare, 850),
    "ret": ("09559f8c-c4bb-45f8-b7c6-822a7ec2138d", retirement, 35),
    "sch": ("02ef7447-54d9-4aa7-b76d-8ef8138ac546", school, 950),
    "cc": ("e8cd0f4d-4910-42a0-81f9-cf8c2218753a", centre, 90),
}


def fetch(resource: str) -> list[dict]:
    rows: list[dict] = []
    while True:
        url = f"{API}?{urllib.parse.urlencode({'resource_id': resource, 'limit': 1000, 'offset': len(rows)})}"
        request = urllib.request.Request(url, headers={"User-Agent": "toronto-open-map/1.0"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request, timeout=90) as response:
                    result = json.load(response)["result"]
                break
            except Exception:
                if attempt == 2:
                    raise
                time.sleep(5 * (attempt + 1))
        rows += result["records"]
        if not result["records"] or len(rows) >= result["total"]:
            return rows


def position(geometry) -> tuple[float, float] | None:
    g = json.loads(geometry) if isinstance(geometry, str) else geometry
    c = (g or {}).get("coordinates") or []
    if c and isinstance(c[0], list):
        c = c[0]
    if len(c) < 2 or c[0] is None or not (-79.7 < c[0] < -79.05 and 43.5 < c[1] < 43.9):
        return None
    return round(c[0], 5), round(c[1], 5)


def rows_from(records: list[dict], read) -> list[list]:
    out = {}
    for r in records:
        got, at = read(r), position(r.get("geometry"))
        if got and got[0] and at:
            out[(got[0], *at)] = [got[0], got[1], *at, got[2]]
    return sorted(out.values())


def from_csv(path: Path = CSV) -> dict[str, list]:
    kinds: dict[str, list] = {}
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            at = position({"coordinates": [float(r["longitude"]), float(r["latitude"])]})
            if not at:
                raise ValueError(f"places.csv: {r['name']} is not in Toronto")
            kinds.setdefault(r["kind"].strip(), []).append([r["name"].strip(), r["address"].strip(), *at, ""])
    return {k: sorted(v) for k, v in kinds.items()}


def main() -> int:
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"kinds": {}, "asOf": {}}
    kinds, as_of, bad = dict(old["kinds"]), dict(old["asOf"]), []
    kinds.update(from_csv())
    today = dt.date.today().isoformat()
    for kind, (resource, read, least) in {} if "--offline" in sys.argv else FEEDS.items():
        try:
            new = rows_from(fetch(resource), read)
            if len(new) < least:
                raise ValueError(f"only {len(new)} records, expected at least {least}")
        except Exception as error:
            bad.append(kind)
            print(f"{kind}: keeping the old list: {type(error).__name__}: {error}", file=sys.stderr)
            continue
        if new != kinds.get(kind):
            print(f"{kind}: {len(kinds.get(kind, []))} -> {len(new)} places")
            kinds[kind], as_of[kind] = new, today
    out = {"kinds": dict(sorted(kinds.items())), "asOf": dict(sorted(as_of.items()))}
    changed = out != old
    if changed:
        OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Changed." if changed else "No change.")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as fh:
            fh.write(f"changed={'true' if changed else 'false'}\n")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
