# 3. Add layers such as hospitals

The web map reads **zipped shapefiles, GeoJSON and CSV**. A CSV needs `longitude` and `latitude` columns.

Shapefiles can be in WGS 84, UTM zone 17, Toronto MTM zone 10, Web Mercator, Ontario Lambert or Statistics Canada Lambert. Zip the `.shp`, `.dbf`, `.shx` and `.prj` files together. Without the `.prj` the map cannot tell where the shapes belong.

## For everyone

Put the file in `site/layers/` and list it in `site/layers/layers.json`:

    {"layers": [{"file": "hospitals.geojson", "name": "Hospitals", "color": "#0f7d8c", "icon": "h", "label": "NAME"}]}

| Setting | Meaning |
|---|---|
| file | The file name, exactly as in the folder |
| name | What the layer list and the poster legend say |
| color | A colour code such as `#0f7d8c` |
| icon | dot, h, cross, school, star, flag, shield, flame or drop |
| label | The column whose text shows beside each point |

**Everything in this repository is public.** Add open data only.

## Just for you

Open **Added layers** and choose a file, or drop it on the map. It stays in your browser and is not uploaded. You can change its name, colour, symbol and labels.

## On a poster

Layers that are switched on appear on exported posters and in the legend.
