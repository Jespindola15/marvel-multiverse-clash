# 0.11 · Descarga de recursos CC0 para la manzana de Midtown (sin cuentas ni inicios de sesión).
#   Poly Haven (api.polyhaven.com, CC0): modelos glTF 1k, texturas 1k (color, normal GL, ARM) y HDRI.
#   ambientCG (ambientcg.com, CC0): fachadas y materiales en paquetes 1K-JPG.
# Los originales quedan en assets-fuente/escenario-011 (fuera de lo que se sirve al navegador),
# con un manifiesto de licencias. Ejecutar desde la raíz del proyecto:
#   python3 herramientas/descargar-escenario-011.py
import json, os, subprocess, sys, urllib.request, zipfile, io

BASE = "assets-fuente/escenario-011"
UA = {"User-Agent": "MarvelMultiverseClash-dev/0.11 (prototipo; descarga de assets CC0)"}

def abrir(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)
def get(url, dest):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if os.path.exists(dest) and os.path.getsize(dest) > 0: return
    with open(dest, "wb") as f: f.write(abrir(url).read())
def files(id): return json.load(abrir(f"https://api.polyhaven.com/files/{id}"))
def info(id): return json.load(abrir(f"https://api.polyhaven.com/info/{id}"))

MODELOS = [
    "modular_industrial_pipes_01", "modular_pipes", "modular_electric_cables", "modular_metal_gutter", "modular_airduct_circular_01",
    "street_lamp_01", "street_lamp_02", "planter_box_01", "planter_box_02", "potted_plant_04", "shrub_03", "fern_02",
    "portable_generator", "concrete_road_barrier_02", "covered_car", "security_camera_01", "Barrel_01", "barrel_03", "propane_tank",
    "cardboard_box_01", "plastic_crate_03", "modular_street_seating", "steel_frame_shelves_01", "worn_metal_rack", "industrial_pipe_lamp",
    "mounted_fluorescent_lights", "old_tyre", "water_manhole_cover", "rollershutter_window_01", "industrial_caged_sconce", "small_lpg_tank",
    "outdoor_table_chair_set_01", "painted_wooden_bench", "ladder_sectioned_01", "old_military_crate", "portable_welding_cart",
]
TEXTURAS = [
    "metal_grate_rusty", "rusty_metal_grid", "metal_plate", "metal_plate_02", "painted_metal_shutter", "box_profile_metal_sheet",
    "rusty_corrugated_iron", "asphalt_02", "road_damaged", "pavement_03", "brick_wall_10", "factory_brick", "large_red_bricks",
    "painted_worn_brick", "white_bricks", "concrete_wall_004", "precast_concrete_wall", "concrete_tile_facade", "rectangular_facade_tiles",
    "concrete_floor_damaged_01", "cracked_concrete", "rebar_reinforced_concrete", "concrete_debris", "wood_planks_grey", "weathered_planks",
    "plywood", "wood_floor_deck", "anti_slip_concrete",
]
HDRI = "kloppenheim_06_puresky"
AMBIENTCG = ["Facade001", "Facade005", "Facade006", "Facade014", "Facade017", "Facade021A", "Facade023A", "Facade024B", "MetalWalkway010", "DiamondPlate008A"]

manifiesto = {"poly_haven": [], "ambientcg": []}
solo = set(sys.argv[1:])
for id in MODELOS:
    if solo and id not in solo: continue
    try:
        g = files(id)["gltf"]["1k"]["gltf"]
        d = f"{BASE}/modelos/{id}"
        get(g["url"], f"{d}/{id}.gltf")
        for path, inc in g.get("include", {}).items(): get(inc["url"], f"{d}/{path}")
        i = info(id)
        manifiesto["poly_haven"].append({"id": id, "tipo": "modelo", "autores": list(i.get("authors", {}).keys()), "licencia": "CC0 1.0", "url": f"https://polyhaven.com/a/{id}"})
        print("modelo", id)
    except Exception as e: print("ERROR modelo", id, e)
for id in TEXTURAS:
    if solo and id not in solo: continue
    try:
        f = files(id)
        for mapa in ["Diffuse", "nor_gl", "arm"]:
            if mapa in f and "1k" in f[mapa]:
                u = f[mapa]["1k"]["jpg"]["url"]; get(u, f"{BASE}/texturas/{id}/{os.path.basename(u)}")
        i = info(id)
        manifiesto["poly_haven"].append({"id": id, "tipo": "textura", "autores": list(i.get("authors", {}).keys()), "licencia": "CC0 1.0", "url": f"https://polyhaven.com/a/{id}"})
        print("textura", id)
    except Exception as e: print("ERROR textura", id, e)
if not solo or HDRI in solo:
    h = files(HDRI)["hdri"]["2k"]["hdr"]["url"]; get(h, f"{BASE}/hdri/{HDRI}_2k.hdr")
    i = info(HDRI)
    manifiesto["poly_haven"].append({"id": HDRI, "tipo": "hdri", "autores": list(i.get("authors", {}).keys()), "licencia": "CC0 1.0", "url": f"https://polyhaven.com/a/{HDRI}"})
    print("hdri", HDRI)
# ambientCG: su CDN rechaza el agente de urllib; se usa curl (sin cabeceras falsas).
for id in AMBIENTCG:
    if solo and id not in solo: continue
    d = f"{BASE}/ambientcg/{id}"
    if not (os.path.isdir(d) and os.listdir(d)):
        os.makedirs(d, exist_ok=True)
        datos = subprocess.run(["curl", "-sL", f"https://ambientcg.com/get?file={id}_1K-JPG.zip"], capture_output=True, check=True).stdout
        zipfile.ZipFile(io.BytesIO(datos)).extractall(d)
    manifiesto["ambientcg"].append({"id": id, "licencia": "CC0 1.0", "url": f"https://ambientcg.com/view?id={id}"})
    print("ambientcg", id, sorted(os.listdir(d))[:4])
if not solo:
    json.dump(manifiesto, open(f"{BASE}/LICENCIAS.json", "w"), indent=1, ensure_ascii=False)
