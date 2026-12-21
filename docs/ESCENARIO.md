# Escenario: Azotea de Nueva York (v0.4)

## Recursos (todos CC0 1.0, dominio público: se pueden usar y distribuir)
- **Poly Haven:**
  - Modelos: `exterior_aircon_unit`, `modular_airduct_rectangular_01`, `rollershutter_door`, `utility_box_02`, `flood_lights`, `modular_fire_escape`, `security_light` y `metal_trash_can`. También se descargaron `modular_chainlink_fence` y `modular_urban_apartments_facade`, que todavía no se usan.
  - Texturas: `concrete_floor_worn_001`, `tarred_gravel`, `red_brick_03`, `concrete_wall_008`, `rusty_metal_02` y `corrugated_iron_02`.
  - HDRI: `the_sky_is_on_fire`.
- **ambientCG:** fachadas `Facade018A`, `Facade020B`, `Facade012`, `Facade025B` y `Facade019A`, con mapa emisivo de ventanas.

Los originales están en `assets-fuente/escenario/` y no se sirven al navegador. El registro de licencias queda en `public/escenario/LICENCIAS.md`.

## Pipeline — `herramientas/importar-escenario.mjs`
- **Modelos:** a GLB con texturas KTX2 (Basis ETC1S, mipmaps, ≤1024 px) y `EXT_meshopt_compression`.
- **Materiales:** a `.ktx2` (color en sRGB, normales en UASTC, ARM = AO/rugosidad/metal empaquetados).
- **Resultado:** 126 MB de fuente → **33 MB** servidos.
- **Transcoder:** Basis local en `public/basis/`, así que funciona sin conexión y en Electron.

## Composición
- **Losa:** concreto claro en la zona de combate para que los personajes oscuros se lean, y grava alquitranada fuera.
- **Edificio:** parapeto de ladrillo con remate de concreto; el edificio usa fachada real.
- **Utilería** (cada pieza coincide con su colisionador):
  - Caseta de escalera de ladrillo con puerta metálica y luz de seguridad.
  - Tanque de agua de metal oxidado sobre patas.
  - Dos equipos de aire acondicionado sobre una base.
  - Tramo de conductos elevados, que sirve como obstáculo bajo y saltable.
  - Chimenea y claraboya de vidrio.
  - Caja eléctrica.
- **Ciudad:**
  - Vecinos cercanos, casi todos más bajos que la azotea, con dos torres que enmarcan lejos del sol.
  - Skyline instanciado de 70 a 240 edificios según la calidad, con el sector del sol más abierto para ver el atardecer.
  - Las UV se proyectan en metros desde la posición mundial, así que las ventanas mantienen su tamaño en edificios de cualquier altura.
- **Luz:**
  - Sol calculado desde el píxel más brillante del HDRI y elevado a ≥24° para que las sombras se lean.
  - Relleno frío hemisférico, entorno IBL del propio HDRI y niebla con el color del horizonte.

## Visual ≠ colisión
`datos/escenarios.js` define los colisionadores (cilindros y cajas). La simulación, los proyectiles y la cámara usan esos volúmenes. La cámara choca contra mallas invisibles generadas desde esos datos, no contra las mallas decorativas.
