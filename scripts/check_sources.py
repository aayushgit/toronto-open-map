#!/usr/bin/env python3
"""Spot new releases of the data that cannot be refreshed automatically.

Compares release dates on Toronto Open Data with data/source_dates.json. Writes a note to
new_releases.md when something is newer. The weekly workflow turns that note into a GitHub issue.
"""
from __future__ import annotations

import datetime as dt
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEEN = ROOT / "data" / "source_dates.json"
NOTE = ROOT / "new_releases.md"
API = "https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id="

WATCH = {
    "ward-profiles-25-ward-model": "New ward population. Put the 25 numbers and the census year in `data/ward_population.csv`. The map updates itself after that.",
    "neighbourhood-profiles": "New neighbourhood population. It is part of `site/data.json`, which has to be rebuilt.",
    "3d-massing": "New buildings. Building density, heights and the painted pictures have to be rebuilt.",
    "city-wards": "Ward boundaries may have changed. They are part of `site/data.json`, which has to be rebuilt.",
}
# dates known in advance: added to the note once, on or after the day
DATED = {
    "census-2026-population": ("2027-02-10", "Statistics Canada's first 2026 Census population counts are due out today (https://www12.statcan.gc.ca/census-recensement/2026/ref/prodserv/overview-apercu-eng.cfm). Look for counts by Toronto ward from City Planning, then update `data/ward_population.csv`. Do not use the 2023 federal ridings: they no longer match the wards."),
}


def released(name: str) -> str:
    request = urllib.request.Request(API + name, headers={"User-Agent": "toronto-open-map/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return str(json.load(response)["result"]["last_refreshed"])[:10]
        except Exception:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
    raise AssertionError


def compare(seen: dict, now: dict, today: str) -> tuple[dict, list[str]]:
    lines, out = [], dict(seen)
    for name, date in now.items():
        if name in seen and date > seen[name]:
            lines.append(f"- **[{name}](https://open.toronto.ca/dataset/{name}/)**, released {date}. {WATCH[name]}")
        out[name] = max(date, seen.get(name, ""))
    for name, (due, text) in DATED.items():
        if today >= due and name not in seen:
            lines.append(f"- {text}")
            out[name] = today
    return out, lines


def main() -> int:
    seen = json.loads(SEEN.read_text(encoding="utf-8")) if SEEN.exists() else {}
    now, failed = {}, []
    for name in WATCH:
        try:
            now[name] = released(name)
            print(name, now[name])
        except Exception as error:
            failed.append(name)
            print(f"{name}: {error}", file=sys.stderr)
    out, lines = compare(seen, now, dt.date.today().isoformat())
    if out != seen:
        SEEN.write_text(json.dumps(out, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if lines:
        NOTE.write_text("These are newer than the map:\n\n" + "\n".join(lines) + "\n", encoding="utf-8")
        print("\n".join(lines))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
