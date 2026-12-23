# Marvel Multiverse Clash — Build 0.11 (World & Destruction Update)

Arena fighter 3D en tiempo real (React + Three.js + Vite). El control sigue el modelo
de Flowbound: movimiento libre en 360°, cámara en tercera persona con el ratón y apuntado manual.

## Ejecutar
```bash
npm install
npm run dev          # juego: http://localhost:5173 · Power Lab: /?lab · Animation Studio: /studio.html · visor: /visor.html
npm test             # 113 tests
npm run build
npm run escritorio   # versión de escritorio (Electron) sobre el build
npm run empaquetar:win   # genera dist-escritorio/MarvelMultiverseClash-win32-x64
npm run importar     # revisa recursos locales; --cmu --convertir --construir para regenerar bibliotecas
```
Hacé clic en la arena para capturar el ratón (pointer lock). Esc lo libera y pausa el juego.

## Controles (v0.6 · remapeables en Pausa → Controles y cámara)
WASD mover relativo a la cámara · Ratón cámara y mira · Clic izq/der básico/secundario · **Q** ofensiva · **E** táctica · **F** exclusiva · **R** definitivo · Shift esquiva/dash (mantener: correr) · Espacio salto/ascenso · Ctrl descenso · C bloqueo · **G** presa (Venom) · H mantenido: cargar pesado · Clic de rueda lock-on · Laterales del ratón asistencias · 1–4 relevo · V hombro · P/Esc pausa · H controles · 0 laboratorio.

## Novedades 0.11

- Arena nueva **Manzana de Nueva York**: azotea principal, dos edificios accesibles (torre de +6 m con penthouse y edificio de ladrillo a −3,5 m), puentes de acero y de tablones, escalera de incendio, terrazas, sala de máquinas y bodega interiores, tanque de agua y pasarela de cartel. La azotea 0.10 sigue en `?arena=0.10`.
- Física multinivel: rampas, escaleras, losas con techo, trepar bordes, salto de pared (Wolverine, Black Panther, Daredevil, Deadpool) y caída al vacío con retorno.
- Destrucción por estados (intacto, dañado, fracturado, destruido) con material propio, fragmentos prefracturados con física, escombros con colisión, grietas, abolladuras, marcas persistentes y colisiones y navegación actualizadas al instante.
- Interacción con el escenario por personaje: Hulk rompe y arranca, Magneto arranca metal, Thor conduce rayos por el metal, Human Torch prende fuego la madera, Strange levanta escombros, entre otras.
- Ciudad: skyline instanciado sin repetición con ventanas encendidas por celda, calles con tráfico, helicópteros, vapor, cielo HDRI y niebla. Más de 60 recursos CC0 de Poly Haven y ambientCG.
- Arte: oclusión ambiental (N8AO), contorno sutil por profundidad, gradación de color, cel shading selectivo en personajes.
- IA con grafo de navegación por alturas y rutas alternativas; cámara con transparencia de obstáculos y modo interior.
- Detalle: `docs/CAMBIOS-0.11.md`, `docs/ESCENARIO-0.11.md`, `docs/RENDIMIENTO-0.11.md`, `docs/PENDIENTES-0.11.md`, `docs/LICENCIAS-RECURSOS.md`.

## Novedades 0.10

- Root motion real: el desplazamiento de cada clip de ataque mueve al luchador dentro de la física (con colisiones y control del jugador), sin doble aplicación ni pies patinando.
- Mezcla de caminar/correr/quieto según la velocidad real, con sincronía de fase, e IK de pies en tiempo real (apoyo y anclaje).
- Cero golpes cuerpo a cuerpo con esfera genérica: cada golpe sale de la mano, el pie o el arma que impacta, con detección continua a lo largo de la trayectoria.
- Remates direccionales, recuperación activa desde el suelo, IA que adapta la estrategia al rival (voladores, pesados, ágiles), con memoria de ataques y sin repeticiones.
- Bibliotecas de combate separadas de las del Animation Studio (roster de combate: 120 → 62 MB), carga diferida opcional (`?precarga=minima`), rutas portables y versión de escritorio para Windows.
- Detalle: `docs/CAMBIOS-0.10.md`, `docs/HABILIDADES-0.10.md`, `docs/PENDIENTES-0.10.md`, `docs/RENDIMIENTO-0.10.md`.

## Novedades 0.9

- Biblioteca de animaciones ampliada en los 13: 90 tomas de mocap CMU segmentadas (karate, boxeo, acrobacias, saltos, caídas, levantadas, giros), unas 40 animaciones originales nuevas y clips propios de Venom/Hulk/Magneto reutilizados. Entre 70 y 110 animaciones por personaje sin contar direcciones derivadas.
- Reacciones por la espalda y los lados con tres intensidades, caídas y levantadas variadas, frenadas y giros en el sitio, piernas que caminan mientras el torso golpea o dispara, mirada hacia el objetivo.
- Ataques por contexto con el mismo botón: en carrera, tras esquivar, alejándose del rival, persecución aérea y remate descendente. Cadenas de 4-5 golpes con un remate distinto en cada tramo.
- Combos que desplazan a ambos luchadores, salida de la recuperación moviéndose y menos pausa de impacto.
- IA por fases (acecho → entrada → presión → salida) con estrategia propia de cada personaje y sin repetir combos.
- Animation Studio 2.0 (filtros por fuente y tipo, rastro de desplazamiento) y laboratorio de combate con prueba de combos.
- Detalle: `docs/CAMBIOS-0.9.md`, `docs/HABILIDADES-0.9.md`, `docs/PENDIENTES-0.9.md`.

## Novedades 0.8

- Cámara que esquiva paredes y tanques, encuadre con fijación según separación y altura, y cinemática del definitivo que encuadra a ambos.
- Cuerpos que no se superponen (radio de cuerpo por personaje) y pausa de impacto configurable.
- Venom con tentáculos gruesos y articulados y biomasa que cambia la silueta; Spider-Man con red 3D y una IA que golpea y sale.
- Magneto sin bloques violetas: líneas y anillos de campo, y núcleo de chatarra compactada; escombros irregulares.
- IA que rodea obstáculos y no golpea contra paredes.
- Detalle y pendientes: `docs/CAMBIOS-0.8.md` y `docs/PENDIENTES-0.8.md`.

## Novedades 0.7
- Terreno creado por poderes: losas que Hulk levanta al caer y arranca del techo para arrojarlas, muros de chatarra de Magneto. Son obstáculos físicos reales (se pisan, cubren, frenan proyectiles y haces) y se rompen en escombros que quedan durante la ronda.
- Anclajes reales para telarañas y tentáculos (mástiles, torre, cartel, estructuras); la telaraña pega al rival a la pared cercana.
- Balance contra voladores: castigo aéreo cuerpo a cuerpo, cuerdas que cortan el vuelo, coste de atacar volando y tabla por arquetipo.
- Vibración de cámara configurable; Power Lab 0.7 con terreno y trayectorias corregidas.

## Personajes
- **Los 13 son jugables:** Venom, Hulk, Magneto, Iron Man, Spider-Man, Thor, Human Torch, Black Panther, Wolverine, Doctor Strange, Deadpool, Daredevil y Ultron. Cada uno tiene un poder distintivo con entidades 3D reales (telarañas, tentáculos, Mjolnir, drones, portales, garras, katanas y pistolas, bastones, ondas cinéticas, fuego) y su propia paleta de impacto. Kits en `docs/HABILIDADES-0.6.md`.
- La pantalla de selección elige jugador y CPU por separado (se permiten espejos). `?combate&jugador=thor&rival=hulk` salta la selección; `&lab` abre el Power Lab.

## Arquitectura
```
src/juego/motor/        Simulación a 60 Hz fija (determinista, serializable), entrada, bucle, config
src/juego/combate/      Hitboxes/hurtboxes, resolución de impactos, bloqueo/parry, visor de hitboxes
src/juego/personajes/   Máquina de estados del luchador, interpolación, vista, rig greybox
src/juego/animaciones/  ControladorAnimacion (GLB), clasificación de clips, análisis de impactos, estilo cómic
src/juego/camara/       Cámara sobre el hombro + lock-on + cinemática + colisión
src/juego/fisicas/      Gravedad, plataformas, colisión con obstáculos y arena
src/juego/equipos/      Equipos 4v4: activos, reservas, relevo (manual y automático)
src/juego/inteligencia-artificial/  CPU con percepción retardada y estilos por personaje
src/juego/poderes/      Motor de poderes 0.6: sockets en huesos, entidades (cuerdas, armas, drones, portales, áreas, haces), render
src/juego/vfx/          Biblioteca VFX (three.quarks), postproceso, LightningStrike y THREE.Fire portados
src/datos/              Personajes (frame data), escenarios, controles
src/online/ · src/escritorio/  Preparación para red y Electron
herramientas/           Importación GLB, optimización, retargeting (herramientas/retarget) y Blender (BVH→GLB)
src/herramientas-dev/   Animation Studio y hojas de contactos
```
Jugador, CPU y (en el futuro) red controlan a los luchadores con el mismo comando serializable
(`motor/comandos.js`). La simulación tiene `guardar()/restaurar()/hash()` para rollback o servidor autoritativo.

## Licencias
Los GLB de `assets-fuente/` y los modelos de personajes son recursos de Marvel Rivals (NetEase / Marvel) y solo sirven para pruebas internas.
Animaciones de terceros usadas: Quaternius UAL1/UAL2 (CC0) y CMU Graphics Lab Motion Capture (uso libre, también comercial). El sonido es procedural y original.
Recursos externos 0.6 (ciudad, props, texturas de VFX y librerías): CC0, MIT o Zlib; registro completo en `docs/LICENCIAS-RECURSOS.md`.
Para distribuir el juego hace falta un modelo con licencia válida. El nombre y los personajes Marvel requieren autorización de sus titulares.

## Documentación
- **0.11:** `docs/CAMBIOS-0.11.md`, `docs/ESCENARIO-0.11.md`, `docs/RENDIMIENTO-0.11.md`, `docs/PENDIENTES-0.11.md`, grabaciones en `docs/capturas-0.11/`.
- **0.10:** `docs/CAMBIOS-0.10.md`, `docs/HABILIDADES-0.10.md`, `docs/PENDIENTES-0.10.md`, `docs/RENDIMIENTO-0.10.md`, grabaciones en `docs/capturas-0.10/`.
- **0.9:** `docs/CAMBIOS-0.9.md`, `docs/HABILIDADES-0.9.md`, `docs/PENDIENTES-0.9.md`, grabaciones en `docs/capturas-0.9/`.
- **0.8:** `docs/CAMBIOS-0.8.md`, `docs/PENDIENTES-0.8.md`, grabaciones en `docs/capturas-0.8/`.
- **0.7:** `docs/CAMBIOS-0.7.md`, `docs/HABILIDADES-0.7.md`, `docs/PENDIENTES-0.7.md`, capturas y grabaciones en `docs/capturas-0.7/`.
- **0.6:** `docs/CAMBIOS-0.6.md`, `docs/HABILIDADES-0.6.md`, `docs/VFX-0.6.md`, `docs/ESCENARIO-0.6.md`, `docs/POWER-LAB.md`, `docs/LICENCIAS-RECURSOS.md`, `docs/PENDIENTES-0.6.md`.
- `docs/CAMBIOS-0.5.md`, `docs/HABILIDADES-0.5.md`, `docs/PIPELINE-ANIMACION.md`, `docs/ANIMACIONES-ROSTER.md`, `docs/ANIMACIONES-USADAS.md`.
- `docs/CAMBIOS-0.4.md`: qué se corrigió en la 0.4 y cómo se verificó.
- `docs/ESCENARIO.md`: recursos CC0, pipeline KTX2/meshopt y composición de la azotea.
- `docs/VENOM.md`: integración del primer personaje con modelo definitivo.
- `datos-dev/manifiestos/`: manifiesto de recursos de los 13 modelos del roster (`RESUMEN.md`).
