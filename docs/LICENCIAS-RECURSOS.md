# Registro de licencias de recursos externos (0.6 – 0.11)

Regla del proyecto: solo se integra lo que permite **uso y distribución** dentro de un juego.
Los originales se conservan en `assets-fuente/` (fuera de lo que se sirve al navegador). Al
juego solo llegan versiones optimizadas: GLB con KTX2 y meshopt, y texturas WebP.

## Integrados en 0.6

| Recurso | Autor / origen | Licencia | Distribución | Dónde se usa |
|---|---|---|---|---|
| **Downtown City MegaKit (versión gratuita)** | Quaternius — quaternius.itch.io/downtown-city-megakit (descarga gratuita en itch.io, sin cuenta) | CC0 1.0 (`License_Standard.txt` incluido en el paquete) | Libre, sin atribución obligatoria | `public/escenario/modelos/ciudad_downtown.glb`: 3 edificios modulares en los vecinos bajos, cornisas, ventanas de ladrillo y macetas |
| **CC0 City Environment Pack** | 3dmodelscc0 — 3dmodelscc0.itch.io/city-environment-pack (descarga gratuita en itch.io) | CC0 1.0 (declarado en la página del producto) | Libre | `public/escenario/modelos/props_cc0.glb`: tanque de agua, equipos de aire, barrera New Jersey (objeto destructible), contenedor y conos |
| **Brackeys VFX Bundle v1** | Brackeys (recopilación) — brackeys.itch.io/vfx-bundle | CC0 (`LICENSE & CREDITS.txt`) | Libre | `public/vfx/*.webp`: 22 sprites y 12 hojas animadas |
|   ↳ texturas de partículas | RPicster (github.com/RPicster/Godot-particle-and-vfx-textures) y Kenney (Particle Pack) | CC0 | Libre | chispas, llamas, humo, magia, cortes, fogonazos, estrellas |
|   ↳ flipbooks | Thomas Iché (Unity, "free VFX image sequences") | CC0 según el paquete | Libre | fuego, explosión, humo |
|   ↳ hojas predibujadas | CodeManu (codemanu.itch.io/vfx-free-pack) | CC0 según el paquete | Libre | impactos, anillo eléctrico, anillo de fuego, vórtice, carga, onda |
| **three.quarks** 0.16.0 | Alchemist0823 (npm) | MIT | Libre, conservar aviso | motor de partículas (`src/juego/vfx/biblioteca.js`) |
| **postprocessing** 6.37.8 | pmndrs (npm) | Zlib | Libre | bloom, tono ACES y SMAA (`src/juego/vfx/postproceso.js`) |
| **LightningStrike** | yomboprime — github.com/yomboprime/lightning_strike_demo | MIT © 2018 Juan Jose Luna Espinosa | Libre, conservar aviso (en la cabecera del archivo) | rayos del cielo de Thor (`src/juego/vfx/externos/LightningStrike.js`, portado a ES6) |
| **THREE.Fire** | mattatz — github.com/mattatz/THREE.Fire | MIT © 2015 mattatz | Libre, conservar aviso (en la cabecera del archivo) | fuego volumétrico de Human Torch (`src/juego/vfx/externos/Fire.js` y `public/vfx/fuego_volumetrico.png`) |

| **Electron** 33.4.11 | OpenJS Foundation (npm) | MIT (Chromium: BSD y otras, ver `LICENSES.chromium.html` dentro del paquete) | Libre, conservar avisos (el paquete de Windows incluye `LICENSE` y `LICENSES.chromium.html`) | versión de escritorio (`escritorio/main.cjs`) |
| **@electron/packager** | Electron (npm) | BSD-2-Clause | Solo herramienta de empaquetado, no se distribuye | `herramientas/empaquetar-escritorio.mjs` |

Herramientas usadas solo para convertir, que no se distribuyen con el juego: `fbx2gltf`
(BSD) y `node-unrar-js` (MIT).


## Integrados en 0.11 (World & Destruction Update)

Descargados por `herramientas/descargar-escenario-011.py` (API pública de Poly Haven y descarga directa de ambientCG, sin cuenta). El manifiesto con autores y URL queda en `assets-fuente/escenario-011/LICENCIAS.json` junto a los originales. Al navegador llegan `public/escenario/modelos/props_011.glb` (meshopt + KTX2), texturas KTX2/WebP en `public/escenario/texturas/` y `cielo_011_2k.hdr`.

| Recurso | Tipo | Autor | Licencia | Origen |
|---|---|---|---|---|
| modular_industrial_pipes_01 | modelo | Jorge Camacho | CC0 1.0 | https://polyhaven.com/a/modular_industrial_pipes_01 |
| modular_pipes | modelo | Kuutti Siitonen | CC0 1.0 | https://polyhaven.com/a/modular_pipes |
| modular_electric_cables | modelo | Kuutti Siitonen | CC0 1.0 | https://polyhaven.com/a/modular_electric_cables |
| modular_metal_gutter | modelo | Maxim Domnin | CC0 1.0 | https://polyhaven.com/a/modular_metal_gutter |
| modular_airduct_circular_01 | modelo | Riley Queen | CC0 1.0 | https://polyhaven.com/a/modular_airduct_circular_01 |
| street_lamp_01 | modelo | Josh Dean | CC0 1.0 | https://polyhaven.com/a/street_lamp_01 |
| street_lamp_02 | modelo | Josh Dean | CC0 1.0 | https://polyhaven.com/a/street_lamp_02 |
| planter_box_01 | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/planter_box_01 |
| planter_box_02 | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/planter_box_02 |
| potted_plant_04 | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/potted_plant_04 |
| shrub_03 | modelo | Rico Cilliers | CC0 1.0 | https://polyhaven.com/a/shrub_03 |
| fern_02 | modelo | Rob Tuytel, Rico Cilliers | CC0 1.0 | https://polyhaven.com/a/fern_02 |
| portable_generator | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/portable_generator |
| concrete_road_barrier_02 | modelo | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/concrete_road_barrier_02 |
| covered_car | modelo | MP | CC0 1.0 | https://polyhaven.com/a/covered_car |
| security_camera_01 | modelo | Alexander Otterbeck, Yann Kervran | CC0 1.0 | https://polyhaven.com/a/security_camera_01 |
| Barrel_01 | modelo | Jorge Camacho | CC0 1.0 | https://polyhaven.com/a/Barrel_01 |
| barrel_03 | modelo | Serhii Khromov | CC0 1.0 | https://polyhaven.com/a/barrel_03 |
| propane_tank | modelo | Slinc | CC0 1.0 | https://polyhaven.com/a/propane_tank |
| cardboard_box_01 | modelo | Rahul Chaudhary | CC0 1.0 | https://polyhaven.com/a/cardboard_box_01 |
| plastic_crate_03 | modelo | Pacific Penguin | CC0 1.0 | https://polyhaven.com/a/plastic_crate_03 |
| modular_street_seating | modelo | Stuart Attenborrow | CC0 1.0 | https://polyhaven.com/a/modular_street_seating |
| steel_frame_shelves_01 | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/steel_frame_shelves_01 |
| worn_metal_rack | modelo | Luca B | CC0 1.0 | https://polyhaven.com/a/worn_metal_rack |
| industrial_pipe_lamp | modelo | Mateusz Sadek | CC0 1.0 | https://polyhaven.com/a/industrial_pipe_lamp |
| mounted_fluorescent_lights | modelo | Ulan Cabanilla | CC0 1.0 | https://polyhaven.com/a/mounted_fluorescent_lights |
| old_tyre | modelo | MP | CC0 1.0 | https://polyhaven.com/a/old_tyre |
| water_manhole_cover | modelo | Raunox | CC0 1.0 | https://polyhaven.com/a/water_manhole_cover |
| rollershutter_window_01 | modelo | MP | CC0 1.0 | https://polyhaven.com/a/rollershutter_window_01 |
| industrial_caged_sconce | modelo | Ulan Cabanilla | CC0 1.0 | https://polyhaven.com/a/industrial_caged_sconce |
| small_lpg_tank | modelo | Ulan Cabanilla | CC0 1.0 | https://polyhaven.com/a/small_lpg_tank |
| outdoor_table_chair_set_01 | modelo | James Ray Cock | CC0 1.0 | https://polyhaven.com/a/outdoor_table_chair_set_01 |
| painted_wooden_bench | modelo | Kirill Sannikov | CC0 1.0 | https://polyhaven.com/a/painted_wooden_bench |
| ladder_sectioned_01 | modelo | MP | CC0 1.0 | https://polyhaven.com/a/ladder_sectioned_01 |
| old_military_crate | modelo | Jack Mavar | CC0 1.0 | https://polyhaven.com/a/old_military_crate |
| portable_welding_cart | modelo | Georgii Gorbunov | CC0 1.0 | https://polyhaven.com/a/portable_welding_cart |
| metal_grate_rusty | textura | Rob Tuytel, Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/metal_grate_rusty |
| rusty_metal_grid | textura | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/rusty_metal_grid |
| metal_plate | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/metal_plate |
| metal_plate_02 | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/metal_plate_02 |
| painted_metal_shutter | textura | Dario Barresi, Rico Cilliers, Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/painted_metal_shutter |
| box_profile_metal_sheet | textura | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/box_profile_metal_sheet |
| rusty_corrugated_iron | textura | Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/rusty_corrugated_iron |
| asphalt_02 | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/asphalt_02 |
| road_damaged | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/road_damaged |
| pavement_03 | textura | Dario Barresi, Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/pavement_03 |
| brick_wall_10 | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/brick_wall_10 |
| factory_brick | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/factory_brick |
| large_red_bricks | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/large_red_bricks |
| painted_worn_brick | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/painted_worn_brick |
| white_bricks | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/white_bricks |
| concrete_wall_004 | textura | Dario Barresi, Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/concrete_wall_004 |
| precast_concrete_wall | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/precast_concrete_wall |
| concrete_tile_facade | textura | Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/concrete_tile_facade |
| rectangular_facade_tiles | textura | Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/rectangular_facade_tiles |
| concrete_floor_damaged_01 | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/concrete_floor_damaged_01 |
| cracked_concrete | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/cracked_concrete |
| rebar_reinforced_concrete | textura | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/rebar_reinforced_concrete |
| concrete_debris | textura | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/concrete_debris |
| wood_planks_grey | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/wood_planks_grey |
| weathered_planks | textura | Dario Barresi, Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/weathered_planks |
| plywood | textura | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/plywood |
| wood_floor_deck | textura | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/wood_floor_deck |
| anti_slip_concrete | textura | Charlotte Baglioni | CC0 1.0 | https://polyhaven.com/a/anti_slip_concrete |
| kloppenheim_06_puresky | hdri | Greg Zaal, Jarod Guest | CC0 1.0 | https://polyhaven.com/a/kloppenheim_06_puresky |
| Facade001 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade001 |
| Facade005 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade005 |
| Facade006 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade006 |
| Facade014 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade014 |
| Facade017 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade017 |
| Facade021A | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade021A |
| Facade023A | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade023A |
| Facade024B | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Facade024B |
| MetalWalkway010 | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=MetalWalkway010 |
| DiamondPlate008A | textura PBR | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=DiamondPlate008A |
| Downtown City MegaKit — 31 piezas más (cornisas, marquesinas, toldos, macetas, puertas) | modelos | Quaternius | CC0 1.0 | quaternius.itch.io/downtown-city-megakit |
| **n8ao** 1.10.1 | librería (npm) | N8python | ISC | oclusión ambiental (`src/juego/vfx/postproceso.js`) |

Distribución: todo CC0 (sin atribución obligatoria; se acredita igual) salvo n8ao (ISC: conservar aviso, incluido en `node_modules/n8ao/LICENSE` y en el bundle).

No usados en 0.11: **Sketchfab** (la descarga exige iniciar sesión), **kenney.nl** (403 desde este entorno; no se reintentó), **OpenGameArt** (no hubo nada que superara lo de Poly Haven para este estilo).

## Evaluados y no integrados

| Recurso | Motivo |
|---|---|
| **Effekseer / EffekseerForWeb** (MIT) | Ver `docs/VFX-0.6.md`. Necesita un runtime WASM aparte que dibuja con su propio estado de WebGL y efectos `.efk` creados en Effekseer Tool. No hay efectos CC0 listos para este estilo. three.quarks cubre lo mismo con objetos nativos de three.js y por lotes. Sumar los dos sería una dependencia redundante. |
| **pmndrs/meshline**, **drei Trail** | Redundantes: las telarañas, los tentáculos, los cables y las ataduras ya son tubos 3D deformables (`tubo.js`) sincronizados con las colisiones, y las estelas son cintas propias (`estela.js`). |
| **drei MeshPortalMaterial** | Redundante: los portales de Strange ya usan una cámara virtual con RenderTarget en la otra boca. MeshPortalMaterial además renderiza escenas hijas, que no sirven para ver el mismo escenario desde la salida. |
| **Kenney City Kit Commercial / Industrial / Roads** | kenney.nl devuelve 403 desde este entorno. Como alternativa directa se probó el repositorio público `KenneyNL/Starter-Kit-City-Builder` (MIT). Es low-poly de colores planos y choca con la estética PBR del escenario, así que no se integró. |
| **mint.gg city-building-rooftop** | No se encontró una descarga directa sin cuenta. |
| **readymademodels ny-rooftop-free-sampler** | La página de itch.io no ofrece descarga gratuita directa (precio mínimo o cuenta). No se integró. |
