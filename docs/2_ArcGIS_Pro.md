# 2. Build it in ArcGIS Pro, on Esri's basemaps

`arcgis/toronto_fire_map.gpkg` has the same data as the web map, in 11 layers, in the City's grid (EPSG:2952).

## 1. Build the project

1. For 3D buildings you also need `toronto_buildings.gpkg` in the `arcgis` folder. It is too large for this repository.
2. Start a blank project in ArcGIS Pro 3.x, signed in so Esri basemaps are available. Open **View > Python Window**.
3. Run these lines with your own path:

       FOLDER = r"C:\toronto-open-map\arcgis"
       exec(open(FOLDER + r"\build_project.py", encoding="utf-8").read())

| It makes | On this basemap |
|---|---|
| Storybook, 2D | Colored Pencil, or the closest your Pro has |
| Depth Perception, 3D scene | Light Gray Canvas |
| Modern, 2D | OpenStreetMap |

Each one has ward names, station numbers, its own font, and a 36 × 24 in layout with a title, legend and north arrow. The 2D layouts also have a scale bar. To use another basemap, choose **Map > Basemap**, or change the names near the top of the script.

I had no copy of Pro to test the script in. It prints anything it had to skip. Paste those lines into Copilot, or do that step by hand.

## 2. Make Steeles level

The script turns the maps. By hand, set the rotation to **-17.2** (or **343** if it wants a positive number).

## 3. Finish the 3D scene

1. **Raise the land:** in Contents, click **Ground** under Elevation Surfaces. On its tab set **Vertical Exaggeration** to about 3. The web map uses 6.
2. **Stand the buildings up:** Esri lists a bug where a script cannot do this in some 3.3 versions. If they are flat, drag **Buildings** under **3D Layers**, then on the **Feature Layer** tab choose **Type > Base Height** with the field `height_m`.
3. Tilt the view by holding the scroll wheel or the **V** key.

## 4. Move layers between Pro and the web app

- **Pro to web:** right-click a layer, choose **Data > Export Features** and save a shapefile. Zip its parts and follow [guide 3](3_Adding_layers.md).
- **Web to Pro:** Pro opens the same shapefile and CSV files.

## 5. Share or print

Print from the layout with **Share > Export Layout**. With ArcGIS Enterprise you can also publish to your Portal and limit it to a group. Check Esri's terms before publishing prints of its basemaps, and keep their credit line.
