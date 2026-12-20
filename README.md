# Marvel Multiverse Clash — Build 0.3 (Fase 1 + control Arena Fighter + Venom)

Arena fighter 3D en tiempo real (React + Three.js + Vite). El control sigue el modelo
de Flowbound: movimiento libre en 360°, cámara en tercera persona con el ratón y apuntado manual.

## Ejecutar
```bash
npm install
npm run dev          # juego: http://localhost:5173  ·  visor de animaciones: /visor.html
npm test             # 31 tests de simulación (frame data, IA, rollback, Venom)
npm run build
```
Hacé clic en la arena para capturar el ratón (pointer lock). Esc lo libera y pausa el juego.

## Controles (remapeables en Pausa → Controles y sensibilidad)
| Acción | Por defecto |
|---|---|
| Mover (relativo a la cámara) | W A S D |
| Cámara / mira | Ratón · rueda = zoom · Ctrl = cambiar hombro |
| Ataque ligero (cadena) | Clic izquierdo |
| Ataque pesado / lanzador | Clic derecho |
| Habilidad 1 · proyectil direccional | Q |
| Habilidad 2 · área | E |
| Habilidad 3 · movilidad (sigue la mira en 3D) | R |
| Definitivo (100 de energía) | F |
| Dash / esquiva · mantener = correr | Shift · botón lateral ◀ |
| Agarre | Botón lateral ▶ · G |
| Salto · doble salto · mantener = propulsión | Espacio |
| Bloquear (a tiempo = contraataque) | C |
| Lock-on opcional | Clic central · T |
| Relevo de equipo | X |
| Hitboxes / ayuda / pausa | 0 / H / P o Esc |

Joystick (mapeo estándar): stick izquierdo mover, derecho cámara, A salto, X/Y ligero/pesado, B habilidad 1, RT esquiva, RB bloqueo, LT definitivo, LB agarre, R3 lock-on.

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
