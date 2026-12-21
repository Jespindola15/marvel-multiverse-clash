# Venom — integración del primer personaje definitivo

## Archivo original
- `assets-fuente/venom__marvel_rivals.glb` — **copia intacta** (sha256 `25e56af8e92be8f5aaa0d766fc575f509062922e259fd6bee2f8b9e6078a0245`, 108 MB). Ninguna herramienta escribe sobre ella.
- Generador: Sketchfab 16.62. 3 mallas (89.528 triángulos), 1 esqueleto de 263 huesos (convención Unreal: `root`, `pelvis`, `spine_01..05`, `hand_l/r`, `weapon_l/r`, `ik_*`), 3 materiales PBR (Head, Body, Equip), 10 texturas PNG 2048², 190 animaciones a 24 fps.
- Orientación: Y-up y mirando a +Z, igual que la simulación (verificado midiendo cabeza/pies/pelvis en el visor): `rotacionY = 0`, `escala = 1`. Alto de la caja: 2,83 m.

## Pipeline (`herramientas/`)
1. `optimizar-personaje.mjs original.glb venom-completo.glb --in-place=<regex>`
   - Elimina 19 conjuntos de UV que ningún material usa (TEXCOORD_1..7).
   - **Root motion**: fija la traslación/rotación del hueso `root` a su reposo en los 190 clips → la posición la decide siempre la simulación (sin desplazamiento doble).
   - Clips con desplazamiento horizontal de pelvis (Dash, Swing, Ground_Flight_To_Run, Fight_Start) se convierten a *in place*: se resta la deriva lineal XZ y se conserva la vertical.
   - Reduce keyframes redundantes, deduplica, texturas → WebP (misma resolución 2048), geometría/animación con `EXT_meshopt_compression`.
   - Resultado: **41 MB** con las 190 animaciones (visor).
2. `filtrar-clips.mjs venom-completo.glb venom.glb venom`
   - Conserva solo los 61 clips que usa el juego (lista derivada de `src/datos/personajes/venom.js`), quita pistas que están en reposo en *todos* esos clips y aplica cuantización alta → **24 MB** (partida).
   - Falla si un clip declarado no existe en el archivo.

Requisitos: `npm i -D @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp`.

## Clasificación de las 190 animaciones (`clasificarClips.js`)
Locomoción 21 · Salto 21 · Pared y gateo 21 · Movilidad 24 · Habilidades 10 · Ataques básicos 3 · Reacciones 61 · Muerte 15 · Estados externos 9 · Emotes 4 · Intro 1.
Catálogo completo con duraciones y deriva de pelvis original: `datos-dev/venom-clips.json`.

## Sincronización de impactos
El visor (`visor.html`) y `analisisImpactos.js` muestrean cada clip a 60 Hz y miden la velocidad en espacio mundo de manos, armas (`weapon_*`), antebrazos y pies. El pico marca el golpe. Valores usados:

| Acción | Clip | Ventana (s) | Velocidad | Impacto medido | Frames activos |
|---|---|---|---|---|---|
| Clic izq 1 | 103511_Attack01 | 0,08–0,62 | 1,15 | hand_r 0,28 s | 10–12 |
| Clic izq 2 | 103511_Attack02 | 0–0,60 | 1,0 | hand_l 0,18 s (71 m/s) | 11–13 |
| Clic izq 3 | 103511_Attack03 | 0–0,85 | 1,0 | hand_l 0,12 / 0,27 / 0,40 s | 7–8, 16–17, 24–26 |
| Clic der | 103521_Tentacles_01 | 0–0,70 | 0,8 | weapon_r 0,18 s | 13–16 (lanzador) |
| Q | 103541_Shackle | 0,10–0,90 | 1,0 | hand_l 0,40 s | proyectil en frame 18 |
| E | 103581_Symbiote | 0–0,95 | 1,0 | 0,18–0,33 s | 15–22 (área r = 3 m) |
| R | 103551_Ground_Flight_Loop_C | bucle | — | — | 5–20 (avance 3D por la mira) |
| F | Devouring Start → Loop → Appear | 3 segmentos | — | emerge | 56–64 (área r = 3,6 m) |
| Aire pesado | 103531_Descent_End | 0–0,55 | 0,9 | weapon_r 0,07 s | 5–10 |

La duración del ataque en la simulación = la ventana del clip reescalada, y el `AnimationMixer` reproduce esa ventana exactamente en ese tiempo. El hitstop congela el mixer, así que la sincronía se mantiene durante los combos. Un test (`tests/venom.test.js`) verifica que el primer frame activo coincide con el impacto medido.

## Controlador de animaciones (reutilizable)
`ControladorAnimacion.js` + perfil en `modelo.animaciones`:
- Locomoción en 8 direcciones mezclando los clips direccionales originales (F/B/LF/RF/LB/RB), caminar ↔ correr por velocidad.
- Salto, caída y aterrizaje direccionales; esquiva L/R con su clip de salida; reacciones, lanzado, derribo, levantarse, aturdido, K.O. y victoria.
- Ataques como ventanas o secuencias de segmentos con crossfade corto.
- Para otro personaje solo hay que escribir su perfil y su moveset con `ventanaAnim()`/`golpeEn()`.

## Estilo cómic (opcional)
Pausa → «Estilo cómic». Sombreado toon de 3 bandas conservando las texturas originales, luz de borde y contorno por casco invertido compatible con skinning. Por defecto se conservan los materiales originales.

## Licencia — leer antes de distribuir
El archivo proviene de Marvel Rivals (NetEase Games / Marvel) vía Sketchfab. Es válido para pruebas internas, pero **no** para publicar ni distribuir el juego: para eso hace falta un modelo con licencia que lo permita o un acuerdo con los titulares. El pipeline es el mismo para cualquier GLB con licencia válida.

## v0.4 — Reacciones a golpes (bug de "desaparición")
Los clips `KnockOut_*` eran poses de cuerpo colapsado en el suelo y hacían que Venom pareciera desaparecer con cada golpe ligero. Las reacciones actuales y las mediciones están en `docs/CAMBIOS-0.4.md`. Los golpes normales ya no usan `KnockOut` ni `Dead`.
