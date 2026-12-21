import json, os, sys, urllib.request
BASE="assets-fuente/escenario"  # ejecutar desde la raíz del proyecto
UA={"User-Agent":"MarvelMultiverseClash-dev/0.4 (prototipo; descarga de assets CC0)"}
def abrir(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA))
def get(url, dest):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if os.path.exists(dest): return
    open(dest,"wb").write(abrir(url).read())
def files(id): return json.load(abrir(f"https://api.polyhaven.com/files/{id}"))
modelos = {"exterior_aircon_unit":"1k","modular_airduct_rectangular_01":"1k","rollershutter_door":"1k","utility_box_02":"1k","flood_lights":"1k","modular_chainlink_fence":"1k","modular_fire_escape":"1k","modular_urban_apartments_facade":"1k","metal_trash_can":"1k","security_light":"1k"}
for id,res in modelos.items():
    g=files(id)["gltf"][res]["gltf"]
    d=f"{BASE}/modelos/{id}"
    get(g["url"], f"{d}/{id}.gltf")
    for path,info in g.get("include",{}).items(): get(info["url"], f"{d}/{path}")
    print("modelo", id)
texturas = {"concrete_floor_worn_001":"2k","tarred_gravel":"2k","red_brick_03":"1k","concrete_wall_008":"1k","rusty_metal_02":"1k","corrugated_iron_02":"1k"}
for id,res in texturas.items():
    f=files(id)
    for mapa in ["Diffuse","nor_gl","Rough","AO","arm"]:
        if mapa in f and res in f[mapa]:
            u=f[mapa][res]["jpg"]["url"]; get(u, f"{BASE}/texturas/{id}/{os.path.basename(u)}")
    print("textura", id, sorted(os.listdir(f"{BASE}/texturas/{id}")))
h=files("the_sky_is_on_fire")["hdri"]["2k"]["hdr"]["url"]; get(h, f"{BASE}/hdri/the_sky_is_on_fire_2k.hdr"); print("hdri ok")
# Licencia
json.dump({"fuente":"Poly Haven (polyhaven.com)","licencia":"CC0 1.0 (dominio público)","modelos":list(modelos),"texturas":list(texturas),"hdri":["the_sky_is_on_fire"]}, open(f"{BASE}/LICENCIA-polyhaven.json","w"), indent=1)
