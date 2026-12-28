# Toronto open map: instructions for Copilot

A map of Toronto in three styles, built only from open data. A static page on GitHub Pages, refreshed by scheduled workflows.

## Layout
- `site/index.html`, `site/style.css`, `site/js/`: the page, plain JavaScript modules on a canvas. No framework, build step or CDN. Keep it that way.
  - `js/styles.js`: the three styles (`story`, `depth`, `modern`): colours, fonts, tilt, line styles, layer names, highway signs. Start here for looks.
  - `js/projection.js`: `flat(lon, lat)` gives flat x, y in 6 m units. `P(style, x, y)` gives the position on that style's sheet, including raised ground.
  - `js/render.js`: `render(ctx, view)` draws everything, for the screen and for posters. `labels` holds where names and numbers ended up.
  - `js/export.js`: poster layout, lists beside the legend, legend, scale bar, north arrow, PDF and PNG.
  - `js/area.js`: areas (wards, run areas, drawn shapes, circles) and what is inside them. `js/tables.js`: the three lists (councillors, trucks at each station, meeting places), for the window, CSV and posters. Keep it to these three.
  - `js/import.js`: shapefile, GeoJSON and CSV reading, and coordinate systems.
  - `js/app.js`: loading, moving, clicking, search, cards, layers.
- `site/live.json`: councillors, stations, run areas. Written only by `scripts/update_data.py`. Overrides `data.json`.
- `site/data.json`, `site/roads.json`, `site/t/`, `site/height.png`, `site/*.webp`: generated snapshot. Do not edit. `map-*` is Storybook, `depth-*` is Depth Perception; Modern is drawn from `roads.json`.
- `site/places.json`: places by kind (`KIND` in `styles.js`). Written by `scripts/update_places.py` from Toronto Open Data and `data/places.csv`.
- `data/stations.csv`: apparatus and district for each station. Unofficial.
- `site/population.json`: census counts by ward (from `data/ward_population.csv`) and the yearly city estimate. Written only by `scripts/update_population.py`. Overrides `data.json`.
- `scripts/check_sources.py`: weekly look for new releases of data that needs a person. Opens a GitHub issue.
- `site/config.json`: page settings. `dutyApi` stays null here.
- `site/layers/layers.json`: extra layers.
- `data/district_chiefs.csv`: default district chief stations. Unofficial.
- `arcgis/`: GeoPackage in EPSG:2952 and the ArcGIS Pro script.

## Rules
1. This repository is public. Staff names, rosters, passwords, internal addresses and personal email addresses never go in files, tests, examples or commits.
2. Station number (`station_no`, integer) is the key that joins everything.
3. To place longitude/latitude call `flat(lon, lat)`, then `P(S.m, x, y)`. All styles are turned 17.212 degrees so Steeles Avenue is level, and north to south is drawn at true length (`F` is 1; keep it there). `lift` in Depth matches its pictures, so do not change it without redrawing them.
4. Escape every value put into HTML with `esc()`.
5. The updater keeps the old file when a feed fails or looks short. Do not weaken those checks.
6. The page must work with no internet access.
7. Accessibility: every control has a label, targets are at least 24 px (44 px on touch screens), text contrast is at least 4.5 to 1, and both a keyboard and a phone can reach everything. Colours, type sizes and spacing come from the variables at the top of `style.css`.

## Checks
- `python -m unittest discover scripts`
- `python -m http.server 8080 --directory site`, then open http://localhost:8080 and click Station 332. Switch between all three styles and export a poster in each.
