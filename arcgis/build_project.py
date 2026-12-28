"""Build the maps in ArcGIS Pro 3.x, on Esri's own basemaps.

Open Pro, start a new blank project, open View > Python Window, and run these two lines with your own path:

    FOLDER = r"C:\\toronto-open-map\\arcgis"
    exec(open(FOLDER + r"\\build_project.py", encoding="utf-8").read())

It makes three maps and a print layout for each:
    Storybook         2D, on a hand-drawn style basemap
    Depth Perception  3D scene, land raised and buildings standing up
    Modern            2D, on OpenStreetMap
Put toronto_buildings.gpkg in the same folder first if you want the 3D buildings.
"""
import os

import arcpy

GPKG = os.path.join(FOLDER, "toronto_fire_map.gpkg")
BUILDINGS = os.path.join(FOLDER, "toronto_buildings.gpkg")
STEELES_LEVEL = -17.2  # map rotation in degrees that makes Steeles Avenue level

project = arcpy.mp.ArcGISProject("CURRENT")
gdb = project.defaultGeodatabase
arcpy.env.overwriteOutput = True
arcpy.env.addOutputsToMap = False

# The first basemap in each list that your Pro has is used. Change the order to taste.
STYLES = {
    "Storybook": dict(type="MAP", base=["Colored Pencil", "Modern Antique", "Charted Territory", "Topographic"], font="Segoe Print", ward=[125, 39, 102, 100]),
    "Depth Perception": dict(type="LOCAL_SCENE", base=["Light Gray Canvas", "Human Geography", "Topographic"], font="Segoe UI Semibold", ward=[91, 95, 107, 100]),
    "Modern": dict(type="MAP", base=["OpenStreetMap", "Streets", "Navigation"], font="Verdana", ward=[122, 63, 134, 100]),
}
# bottom to top
LAYERS = ["neighbourhoods", "contours_10m", "wards", "infrastructure_lines", "run_areas", "high_rises", "libraries", "water_plants", "paramedic_stations", "police_stations", "fire_stations"]
HIDDEN = {"neighbourhoods", "contours_10m", "run_areas", "high_rises", "libraries", "water_plants", "paramedic_stations", "police_stations"}
FILL = {"neighbourhoods": ([0, 0, 0, 0], [140, 120, 90, 100], 0.6), "wards": ([0, 0, 0, 0], None, 2.2), "run_areas": ([224, 72, 41, 12], [224, 72, 41, 100], 1.4)}
LINE = {"contours_10m": ([150, 110, 70, 60], 0.4)}
POINT = {"libraries": ([160, 98, 28, 100], 6), "water_plants": ([31, 126, 184, 100], 9), "paramedic_stations": ([18, 128, 92, 100], 7), "police_stations": ([47, 95, 208, 100], 8), "fire_stations": ([212, 40, 32, 100], 6)}
BY_VALUE = {
    "infrastructure_lines": ("kind", {"Rail": [70, 50, 35, 100], "Hydro": [165, 63, 208, 100], "Pipeline": [0, 121, 107, 100]}, 1.8),
    "buildings": ("type", {"House or low-rise home": [251, 248, 242, 100], "Mid-rise residential": [247, 220, 156, 100], "High-rise residential": [242, 176, 140, 100], "High-rise, other use": [213, 222, 236, 100], "Other building": [236, 231, 221, 100]}, None),
}


def attempt(what, action):
    """Looks are a convenience, so report a problem and carry on."""
    try:
        return action()
    except Exception as error:
        print(f"  Skipped {what}: {error}")


def bring(path, name):
    target = os.path.join(gdb, name)
    arcpy.conversion.ExportFeatures(os.path.join(path, "main." + name), target)
    return target


def basemap(m, wanted, kind):
    names = attempt("the basemap list", lambda: [getattr(b, "name", b) for b in project.listBasemaps()]) or []
    picks = [n for w in wanted for n in names if w.lower() in str(n).lower()] or wanted
    for name in picks:
        try:
            m.addBasemap(name)
            print(f"  Basemap: {name}")
            return
        except Exception:
            continue
    print("  No basemap was added. Choose one from Map > Basemap.")


def paint(layer, name, style):
    sym = layer.symbology
    if name in BY_VALUE:
        field, colours, size = BY_VALUE[name]
        sym.updateRenderer("UniqueValueRenderer")
        sym.renderer.fields = [field]
        for group in sym.renderer.groups:
            for item in group.items:
                item.symbol.color = {"RGB": colours.get(str(item.values[0][0]), [128, 128, 128, 100])}
                if size:
                    item.symbol.size = size
    else:
        s = sym.renderer.symbol
        if name in FILL:
            fill, line, width = FILL[name]
            s.color, s.outlineColor, s.outlineWidth = {"RGB": fill}, {"RGB": line or style["ward"]}, width
        else:
            colour, size = LINE.get(name) or POINT[name]
            s.color, s.size = {"RGB": colour}, size
    layer.symbology = sym


def label(layer, expression, font, size, colour):
    layer.listLabelClasses()[0].expression = expression
    layer.showLabels = True

    def look():
        cim = layer.getDefinition("V3")
        text = cim.labelClasses[0].textSymbol.symbol
        text.fontFamilyName, text.height, text.fontStyleName = font, size, "Bold"
        text.symbol.symbolLayers[0].color.values = colour
        layer.setDefinition(cim)

    attempt(f"label font for {layer.name}", look)


def layout(m, title, font):
    page = project.createLayout(36, 24, "INCH", f"{title} 36x24")
    box = lambda x0, y0, x1, y1: arcpy.Polygon(arcpy.Array([arcpy.Point(x0, y0), arcpy.Point(x0, y1), arcpy.Point(x1, y1), arcpy.Point(x1, y0)]))
    frame = page.createMapFrame(box(0.5, 0.5, 35.5, 23.5), m, "Map")

    def aim():
        frame.camera.setExtent(arcpy.Describe(paths["wards"]).extent.projectAs(m.spatialReference))
        frame.camera.heading = STEELES_LEVEL

    attempt("layout view", aim)
    style = lambda kind: next(iter(project.listStyleItems("ArcGIS 2D", kind)), None)
    attempt("legend", lambda: page.createMapSurroundElement(box(1, 1, 9, 8), "LEGEND", frame, style("LEGEND"), "Legend"))
    if m.mapType == "MAP":
        attempt("scale bar", lambda: page.createMapSurroundElement(arcpy.Point(25, 1.4), "SCALE_BAR", frame, style("SCALE_BAR"), "Scale"))
    attempt("north arrow", lambda: page.createMapSurroundElement(arcpy.Point(33.5, 2), "NORTH_ARROW", frame, style("NORTH_ARROW"), "North"))
    attempt("title", lambda: project.createTextElement(page, arcpy.Point(1.2, 21.8), "POINT", "Toronto", 110, font, name="Title"))
    attempt("credits", lambda: project.createTextElement(page, arcpy.Point(10, 0.8), "POINT", "Contains information licensed under the Open Government Licences of Toronto, Ontario and Canada. Not for dispatch or utility locates.", 9, font, name="Credits"))


print("Copying layers into the project.")
paths = {name: bring(GPKG, name) for name in LAYERS}
if os.path.exists(BUILDINGS):
    print("Copying 443,790 buildings. This takes several minutes.")
    paths["buildings"] = bring(BUILDINGS, "buildings")

for title, style in STYLES.items():
    print(title)
    m = project.createMap(title, style["type"])
    basemap(m, style["base"], style["type"])
    for name in LAYERS:
        layer = m.addDataFromPath(paths[name])
        layer.name = name.replace("_", " ").capitalize()
        layer.visible = name not in HIDDEN
        attempt(f"colours for {name}", lambda: paint(layer, name, style))
        if name == "fire_stations":
            attempt("station numbers", lambda: label(layer, 'IIf($feature.station_no > 0, $feature.station_no, "")', style["font"], 13, [163, 21, 21, 100]))
        if name == "wards":
            attempt("ward names", lambda: label(layer, "$feature.name", style["font"], 11, style["ward"]))
    if style["type"] == "LOCAL_SCENE":
        if "buildings" in paths:
            layer = m.addDataFromPath(paths["buildings"])
            layer.name = "Buildings"
            attempt("colours for buildings", lambda: paint(layer, "buildings", style))
            attempt("3D buildings (guide 3, step 3)", lambda: layer.extrusion("BASE_HEIGHT", "$feature.height_m"))
    attempt("print layout", lambda: layout(m, title, style["font"]))
    m.openView()
    view = project.activeView
    if view is not None and hasattr(view, "camera"):
        attempt("turning the map", lambda: setattr(view.camera, "heading", STEELES_LEVEL))
project.save()
print("Done. See docs/2_ArcGIS_Pro.md for the 3D settings.")
