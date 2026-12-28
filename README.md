# Toronto open map

| Folder | What it is |
|---|---|
| `site/` | The map in three styles (Storybook, Depth Perception, Modern), with poster export. Works on any web server. |
| `scripts/` | Refreshes councillors, stations, run areas and the city population, and watches for new releases. |
| `arcgis/` | The same data for ArcGIS Pro, and a script that builds three maps on Esri basemaps. |
| `docs/` | Step-by-step guides. |
| `.github/` | The scheduled updates, and instructions Copilot reads by itself. |

## Guides

[Automatic updates and the web page](docs/1_GitHub_Pages.md), [ArcGIS Pro](docs/2_ArcGIS_Pro.md), [adding layers](docs/3_Adding_layers.md), [areas, lists and incident plans](docs/4_Incident_planning.md).

To try it on your own computer, run `python -m http.server 8080 --directory site` and open http://localhost:8080.

This is an independent project. It is not made or endorsed by the City of Toronto.

## Not for dispatch

This map is for orientation. Run areas are simplified. Pipelines and hydro lines are approximate, and some hydro data dates from 1977 to 2008. Never use them for locates or emergency decisions.

## Licences

Hospitals: Ontario Ministry of Health. TTC stations: TTC schedule data. Apparatus by station: the [Toronto Fire Services](https://fire.fandom.com/wiki/Toronto_Fire_Services) page of the Firefighting Wiki, under CC BY-SA. IMS symbols follow Ontario's [IMS Guidance 2.0](https://www.ontario.ca/document/incident-management-system-ims-guidance-version-2/appendix-b-ims-facilities).

City population: Statistics Canada, table 17-10-0155-01, under the Statistics Canada Open Licence.

Contains information licensed under the Open Government Licence - Toronto, the Open Government Licence - Ontario and the Open Government Licence - Canada. The shoreline of the Toronto Islands is © OpenStreetMap contributors, under the Open Database License. Keep the credit line on the map.
