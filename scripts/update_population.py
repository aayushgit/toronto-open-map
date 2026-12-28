#!/usr/bin/env python3
"""Write site/population.json. Standard library only.

- Whole city: Statistics Canada's yearly estimate (table 17-10-0155-01), fetched every run.
- Wards: census counts from data/ward_population.csv. They only change with a new census.

If Statistics Canada cannot be reached, the last city estimate is kept, the ward counts are still
written, and the script exits with an error so the problem shows.
"""
from __future__ import annotations

import csv
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "population.json"
WARDS = ROOT / "data" / "ward_population.csv"
API = "https://www150.statcan.gc.ca/t1/wds/rest"
TABLE = 17100155  # Population estimates, July 1, by census subdivision
TORONTO = "3520005"  # the City of Toronto's census subdivision code


def post(method: str, body: list[dict]) -> dict:
    request = urllib.request.Request(f"{API}/{method}", json.dumps(body).encode(), {"Content-Type": "application/json", "User-Agent": "toronto-open-map/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                answer = json.load(response)[0]
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
    if answer.get("status") != "SUCCESS":
        raise RuntimeError(f"{method}: {str(answer)[:300]}")
    return answer["object"]


def city_estimate(call=post) -> dict:
    dimensions = call("getCubeMetadata", [{"productId": TABLE}])["dimension"]
    if len(dimensions) != 1:
        raise ValueError(f"table {TABLE} has {len(dimensions)} dimensions, expected only geography")
    found = [m for m in dimensions[0]["member"] if str(m.get("classificationCode")) == TORONTO]
    if len(found) != 1 or not found[0]["memberNameEn"].startswith("Toronto"):
        raise ValueError(f"could not find Toronto in table {TABLE}: {found}")
    coordinate = ".".join([str(found[0]["memberId"])] + ["0"] * 9)
    point = call("getDataFromCubePidCoordAndLatestNPeriods", [{"productId": TABLE, "coordinate": coordinate, "latestN": 1}])["vectorDataPoint"][0]
    people = round(float(point["value"]) * 10 ** int(point.get("scalarFactorCode") or 0))
    if not 2_500_000 < people < 5_000_000:
        raise ValueError(f"the estimate for Toronto looks wrong: {people}")
    return {"year": int(point["refPer"][:4]), "n": people}


def read_wards(path: Path = WARDS) -> tuple[int, dict[str, int]]:
    with open(path, newline="", encoding="utf-8-sig") as fh:
        rows = list(csv.DictReader(fh))
    wards = {str(int(r["ward"])): int(r["population"].replace(",", "")) for r in rows}
    years = {int(r["census_year"]) for r in rows}
    if len(rows) != 25 or set(wards) != {str(i) for i in range(1, 26)}:
        raise ValueError("ward_population.csv must have wards 1 to 25, once each")
    if len(years) != 1:
        raise ValueError("ward_population.csv mixes census years. Update all 25 wards together")
    if any(not 50_000 < n < 300_000 for n in wards.values()):
        raise ValueError("a ward population in ward_population.csv looks wrong")
    return years.pop(), wards


def main() -> int:
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    year, wards = read_wards()
    problem = None
    try:
        city = city_estimate()
    except Exception as error:
        problem, city = error, old.get("city")
    new = {"census": year, "wards": wards, "city": city}
    changed = new != old
    if changed:
        OUT.write_text(json.dumps(new, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wards: {year} Census, {sum(wards.values()):,} people. City: {city}. {'Changed.' if changed else 'No change.'}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as fh:
            fh.write(f"changed={'true' if changed else 'false'}\n")
    if problem:
        print(f"City estimate not refreshed, keeping the last one: {problem}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
