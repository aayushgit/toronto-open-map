# 1. GitHub: automatic updates and the web page

**Everything here is public.** Add open data only. Never add staff names, rosters, passwords or internal file paths.

## What updates by itself

| Data | Source | How often GitHub checks |
|---|---|---|
| Councillor names, phones and emails | City of Toronto map server | Every morning |
| Fire stations, their offices and run areas | City of Toronto map server | Every morning |
| Police and paramedic stations | City of Toronto map server | Every morning |
| Places of worship, child care, retirement homes, schools, community centres | Toronto Open Data | Every morning |
| Population of the whole city | Statistics Canada, yearly estimate | Every morning (it changes once a year) |
| Release dates of the data below | Toronto Open Data | Every Monday. A new release opens an issue in this repository |

The workflows are **Update and publish** and **Check for new releases**, under the Actions tab. Either can be started by hand with **Run workflow**.

## What needs a person

| Data | When it changes | What to do |
|---|---|---|
| Population by ward | With each census. First 2026 Census counts are due February 10, 2027 | Type the 25 numbers and the year into `data/ward_population.csv` on GitHub and save. The ward cards, density and poster tables follow |
| Population by neighbourhood, building density, buildings, boundaries, painted pictures | When the City publishes a new release | These were built once, in December 2026, and have to be rebuilt |
| Apparatus, districts and district chief stations | When units move | Edit `data/stations.csv` and `data/district_chiefs.csv`. The starting lists are from fan-run websites, so check them first |
| TTC yards, transfer stations, city yards, hubs, venues, arenas, malls | Rarely | Edit `data/places.csv`. Each row needs a kind, name, address, longitude and latitude |
| Hospitals and long-term care homes | Rarely | They are in `site/places.json`, copied in November 2026. Some names may be out of date |

There is no yearly population count by ward to fetch. The 2026 Census uses new federal ridings that no longer match Toronto's 25 wards, so riding totals must not be used for wards.

## Turn on the web page

GitHub Pages is free for a public repository.

1. Go to **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions > Update and publish > Run workflow**.
3. Open the address shown on the finished run.

Until then the data still updates every morning, and only the publishing step is skipped.

## If a run shows red

The map keeps its last good data. Open the run to see which source failed. If the City's server is refusing GitHub's computers, run the update on your own computer and push the result:

    python scripts/update_data.py
    python scripts/update_population.py
    git commit -am "Update city data" && git push

GitHub pauses scheduled runs in public repositories after 60 days with no activity. Press **Enable** on the Actions page to restart them.
