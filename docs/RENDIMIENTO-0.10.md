# Informe de rendimiento 0.10

**Equipo objetivo:** i5-13420H · RTX 3050 Laptop (6 GB) · 16 GB · 1080p · 60 FPS.

**Medido aquí:** el entorno de desarrollo no tiene GPU ni Windows, así que solo se midió lo que no depende de la gráfica:

- tamaños;
- triángulos, huesos y texturas;
- tiempo de la simulación y la IA.

**No medido:** los FPS reales en el equipo objetivo. Para medirlos, abrí el juego con `?fps` (contador) o la versión de escritorio con `--prueba-humo=600`. Esta última guarda `prueba-humo.log` y una captura en la carpeta de datos de la app.

## Simulación (CPU, Node, un núcleo)

| Escenario | ms por frame (presupuesto: 16,7 ms) |
|---|---|
| 4v4 con IA en los 8 luchadores | 0,24 ms |

Root motion, IK y barrido continuo no cambian el orden de magnitud. La IK de pies corre en el render: 2 piernas por luchador visible, con trigonometría analítica, sin iteraciones.

## Modelos de combate (`public/modelos/roster/` y los tres de `public/modelos/`)

| Personaje | Archivo | Triángulos | Huesos | Texturas | Peso |
|---|---|---|---|---|---|
| Spider-Man | spider_man.glb | 81.908 | 415 | 3 | 3,4 MB |
| Doctor Strange | doctor_strange.glb | 95.158 | 476 | 9 | 3,7 MB |
| Black Panther | black_panther.glb | 50.872 | 243 | 12 | 3,9 MB (antes 11 MB) |
| Daredevil | daredevil.glb | 126.921 | 416 | 12 | 5,1 MB |
| Human Torch | human_torch.glb | 74.196 | 272 | 34 | 5,2 MB (antes 17 MB) |
| Deadpool | deadpool.glb | 134.300 | 601 | 14 | 5,5 MB |
| Ultron | ultron.glb | 130.334 | 402 | 12 | 6,3 MB |
| Wolverine | wolverine.glb | 114.006 | 366 | 18 | 6,4 MB |
| Iron Man | iron_man.glb | 146.982 | 376 | 21 | 8,0 MB |
| Thor | thor.glb | 149.814 | 542 | 30 | 9,8 MB (antes 29 MB) |
| Hulk | hulk.glb | 88.081 | 279 | 19 | 15,9 MB |
| Magneto | magneto.glb | 100.549 | 317 | 28 | 17,0 MB |
| Venom | venom.glb | 89.528 | 263 | 9 | 24,1 MB |

Las texturas son KTX2/WebP y las mallas usan Meshopt.

**Bibliotecas del Animation Studio:** van aparte (`roster-completo/` y `*-completo.glb`). El juego no las descarga, y el paquete de escritorio no las incluye.

**Pelea 4v4 en la peor combinación:** unos 950 mil triángulos de personajes y unos 3.400 huesos. Para una RTX 3050 a 1080p debería caber en 60 FPS, pero no está verificado en hardware real.

## Escritorio

| Prueba | Resultado |
|---|---|
| Linux, xvfb, render por software | Arranca, carga los modelos y llega a la selección. Captura en `docs/capturas-0.10/escritorio-humo.png`. |
| Windows | El paquete está generado (`npm run empaquetar:win`), pero **no se ejecutó en Windows**. |

La app pide la GPU de alto rendimiento (`force_high_performance_gpu`) y desactiva la lista negra de GPUs de Chromium.
