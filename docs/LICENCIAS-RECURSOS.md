# Registro de licencias de recursos externos (0.6)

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

## Evaluados y no integrados

| Recurso | Motivo |
|---|---|
| **Effekseer / EffekseerForWeb** (MIT) | Ver `docs/VFX-0.6.md`. Necesita un runtime WASM aparte que dibuja con su propio estado de WebGL y efectos `.efk` creados en Effekseer Tool. No hay efectos CC0 listos para este estilo. three.quarks cubre lo mismo con objetos nativos de three.js y por lotes. Sumar los dos sería una dependencia redundante. |
| **pmndrs/meshline**, **drei Trail** | Redundantes: las telarañas, los tentáculos, los cables y las ataduras ya son tubos 3D deformables (`tubo.js`) sincronizados con las colisiones, y las estelas son cintas propias (`estela.js`). |
| **drei MeshPortalMaterial** | Redundante: los portales de Strange ya usan una cámara virtual con RenderTarget en la otra boca. MeshPortalMaterial además renderiza escenas hijas, que no sirven para ver el mismo escenario desde la salida. |
| **Kenney City Kit Commercial / Industrial / Roads** | kenney.nl devuelve 403 desde este entorno. Como alternativa directa se probó el repositorio público `KenneyNL/Starter-Kit-City-Builder` (MIT). Es low-poly de colores planos y choca con la estética PBR del escenario, así que no se integró. |
| **mint.gg city-building-rooftop** | No se encontró una descarga directa sin cuenta. |
| **readymademodels ny-rooftop-free-sampler** | La página de itch.io no ofrece descarga gratuita directa (precio mínimo o cuenta). No se integró. |
