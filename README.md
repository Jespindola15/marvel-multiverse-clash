# Marvel Multiverse Clash — Build 0.4 (correcciones + escenario real + HUD)

Arena fighter 3D en tiempo real (React + Three.js + Vite). El control sigue el modelo
de Flowbound: movimiento libre en 360°, cámara en tercera persona con el ratón y apuntado manual.

## Ejecutar
```bash
npm install
npm run dev          # juego: http://localhost:5173  ·  visor de animaciones: /visor.html
npm test             # 42 tests de simulación (frame data, IA, rollback, Venom, cámara, equipos)
npm run build
```
Hacé clic en la arena para capturar el ratón (pointer lock). Esc lo libera y pausa el juego.

## Controles (v0.4 · remapeables en Pausa → Controles y cámara)
WASD mover relativo a la cámara · Ratón cámara y mira · Clic izq/der básico/secundario · **Q** ofensiva · **E** táctica · **F** exclusiva · **R** definitivo · Shift esquiva/dash (mantener: correr) · Espacio salto/ascenso · Ctrl descenso · C bloqueo · Clic de rueda lock-on · Laterales del ratón asistencias · 1–4 relevo · V hombro · P/Esc pausa · H controles · 0 laboratorio.

## Personajes
- **Venom** — modelo definitivo GLB con 263 huesos y animaciones originales. Ver `docs/VENOM.md`.
- **Spider-Man** e **Iron Man** — frame data completa sobre un maniquí procedural temporal (greybox).
- Hulk, Thor, Captain America, Wolverine, Doctor Strange y Thanos ocupan plazas de equipo (Fase 3).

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
src/datos/              Personajes (frame data), escenarios, controles
src/online/ · src/escritorio/  Preparación para red y Electron
herramientas/           Pipeline de importación de personajes GLB
```
Jugador, CPU y (en el futuro) red controlan a los luchadores con el mismo comando serializable
(`motor/comandos.js`). La simulación tiene `guardar()/restaurar()/hash()` para rollback o servidor autoritativo.

## Licencias
`assets-fuente/venom__marvel_rivals.glb` es un recurso de Marvel Rivals (NetEase / Marvel) y solo sirve para pruebas internas.
Para distribuir el juego hace falta un modelo con licencia válida. El nombre y los personajes Marvel requieren autorización de sus titulares.

## Documentación
- `docs/CAMBIOS-0.4.md`: qué se corrigió en la 0.4 y cómo se verificó.
- `docs/ESCENARIO.md`: recursos CC0, pipeline KTX2/meshopt y composición de la azotea.
- `docs/VENOM.md`: integración del primer personaje con modelo definitivo.
- `datos-dev/manifiestos/`: manifiesto de recursos de los 13 modelos del roster (`RESUMEN.md`).
