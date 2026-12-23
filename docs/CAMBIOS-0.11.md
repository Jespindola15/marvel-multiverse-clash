# Cambios 0.11 · World & Destruction Update

Respaldo: la 0.10 queda en el tag `v0.10`. Combate, 13 personajes, animaciones, root motion,
IK, colisiones continuas, combos, WASD, cámara libre y 4v4 no cambiaron de comportamiento
(113 tests pasan, incluidos los de la 0.10).

## Escenario
- `src/datos/escenarios/manzana.js`: arena multinivel con 3 edificios, 4 conexiones, 37 nodos de
  navegación, 13 anclajes, 12 puntos de retorno y unos 31 objetos dinámicos. Ver `ESCENARIO-0.11.md`.
- `ArenaManzana.jsx`, `visual011.js`, `geometria011.js` y `materiales011.js`: fachadas PBR
  ambientCG, modelos Poly Haven, barandas, peldaños, marcos de puerta, cornisas, interiores
  amueblados, luces interiores, vegetación y cableado.
- `Ciudad011.jsx`: ciudad instanciada (3 arquetipos con variación por instancia, ventanas por celda,
  coronas, agujas con balizas, techos verdes), calles con veredas, sendas peatonales, faroles,
  autos estacionados, tráfico de 110 autos (según calidad), helicópteros y vapor.

## Física y movimiento
- `fisica.js`: obstáculos con base y techo, rampas, escalón de 0,45 m, apoyo estrecho de pies en
  obstáculos bajos, consulta de suelo con barrido en caídas rápidas, límite rectangular,
  caída al vacío con retorno (`recuperarCaida`).
- `Luchador.js`: trepar bordes y salto de pared (4 personajes).

## Destrucción
- `destruccion.js` (simulación, determinista y con rollback) y `DestruccionEscena.jsx` (render).
- Daño desde golpes, proyectiles, ondas, objetos lanzados, aterrizajes pesados, fuego y rayos.
- Derrumbe de losas sin apoyo; despertar de objetos apoyados en lo que se destruye.

## Interacciones (`interacciones.js`)
- Conducción eléctrica de Thor, incendios de Human Torch, telequinesis de Strange, Magneto
  arrancando metal de la estructura. Las de Hulk (losas) y Venom (agarre de objetos) se amplían
  a la escena nueva.

## IA y cámara
- `navegacion.js`: A* sobre el grafo de zonas, aristas que dependen de estructuras destructibles
  y de saber trepar. La IA evita caídas, salta huecos cortos y los voladores no huyen sobre el vacío.
- `CamaraCombate.jsx`: ignora obstáculos finos, modo interior bajo techo; `ArenaManzana`
  vuelve semitransparentes los volúmenes que tapan al jugador.

## Arte
- `postproceso.js`: N8AO, contorno por profundidad, gradación de color. Orden:
  contorno → bloom → tono ACES → gradación → SMAA.
- `PersonajeGLB.jsx`: bandas de cel shading suaves y rim sutil; menos reflejo de entorno para que
  los personajes no brillen sobre el fondo.

## Herramientas
- `herramientas/descargar-escenario-011.py` y `herramientas/importar-escenario-011.mjs`
  (descarga de recursos CC0, manifiesto de licencias, conversión a GLB meshopt + KTX2).
- Tests: `tests/v11.test.js` (9), `tests/_navcheck.mjs` (recorre las 80 aristas con física real),
  `tests/_arena.mjs` (cuerpo a cuerpo contra voladores y tiradores).

## Grabaciones (build final, `docs/capturas-0.11/`)
- `recorrido_sin_combate.mp4`: recorrido de cámara por los tres edificios, interiores, puentes y callejón.
- `pelea_p1_torre.mp4` (Spider-Man vs Venom desde la torre), `pelea_p2_jardin.mp4` (Wolverine vs Iron Man
  desde el jardín de C), `pelea_p3_puentes.mp4` (Hulk vs Magneto entre puentes): CPU contra CPU con la cámara del juego.
- Demos: `demo_hulk_destruccion.mp4` (muro a golpes y claraboya al aterrizar), `demo_torch_puente.mp4`
  (incendio y caída del puente de tablones), `demo_magneto_metal.mp4` (arranca los equipos de aire),
  `demo_thor_conduccion.mp4` (descarga junto a las tuberías), `demo_ironman_vidrio.mp4` (frente del penthouse).
- `comparacion_010_011.jpg`: mismas cámaras en 0.10 y 0.11. `v011_a*.jpg`: ángulos de la arena.
