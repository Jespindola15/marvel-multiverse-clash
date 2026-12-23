# Rendimiento y movilidad 0.11 frente a 0.10

## Render (mismo punto de cámara, renderer.info con todas las pasadas)

| Build | Calidad | Draw calls | Triángulos | Texturas |
|---|---|---|---|---|
| 0.10 | alta | 764 | 3,05 M | 155 |
| 0.10 | media | 525 | 1,86 M | 147 |
| 0.10 | baja | 520 | 1,17 M | 129 |
| 0.11 | alta | 852 | 4,22 M | 263 |
| 0.11 | media | 807 | 3,89 M | 257 |

Medido con `herramientas` de laboratorio (`info_escena.py`) en Chromium por software.
**No hay GPU en el entorno de desarrollo: los FPS en la RTX 3050 no se midieron.** La primera
versión de la ciudad llegaba a 17 M de triángulos (faroles de 30 k triángulos × 144 instancias);
se reemplazaron por faroles y autos de bajo polígono y se limitaron tanques de agua (< 300 m)
y equipos de aire (< 200 m) del skyline.

Medidas aplicadas: instancing para skyline, tráfico, faroles, autos, fragmentos y marcas;
fusión estática de la arena por material; frustum culling; meshopt y KTX2 en todos los modelos
y texturas nuevas (texturas secundarias 512 px, resto 1024 px); límites de fragmentos
220/420/700 (baja/media/alta), 24 escombros con física de simulación, 6 incendios, 48 marcas;
sombras 1024/2048/4096 según calidad; N8AO a media resolución y desactivado en baja; niebla
más densa en baja para recortar la distancia.

Si en tu notebook la calidad alta no sostiene 60 FPS, probá *media* en Opciones (misma arena,
AO más liviano, sombras 2048) y avisame el número que muestra el contador.

## Movilidad (`tests/_movilidad.mjs`, CPU contra CPU, misma semilla)

| Personaje | m/s 0.10 | m/s 0.11 | aire % 0.10 | aire % 0.11 | quieto % 0.10 | quieto % 0.11 |
|---|---|---|---|---|---|---|
| spiderman | 2.5 | 2.66 | 34.7 | 40.6 | 3.5 | 3.6 |
| venom | 2.88 | 3.21 | 40.7 | 42.4 | 3.5 | 4.1 |
| hulk | 3.44 | 3.12 | 28.2 | 28.4 | 1.9 | 2.6 |
| magneto | 3.25 | 2.85 | 49.4 | 42.3 | 1.6 | 1.4 |
| thor | 2.2 | 2.47 | 17 | 20.5 | 2.9 | 3.3 |
| daredevil | 2.78 | 3.11 | 52.8 | 52.4 | 2.7 | 1.9 |
| wolverine | 3.5 | 3.59 | 33.2 | 35.5 | 4.4 | 3.7 |
| black_panther | 3.37 | 3.63 | 23.6 | 24 | 2.4 | 4 |
| deadpool | 3.29 | 3.15 | 41.4 | 45.4 | 1.7 | 1.8 |
| ironman | 1.98 | 1.89 | 35.4 | 34.7 | 1.4 | 1 |
| doctor_strange | 2.02 | 2.03 | 16.3 | 27.7 | 2.8 | 2.2 |
| human_torch | 2.04 | 2.01 | 21.6 | 24.6 | 4.9 | 4.2 |
| ultron | 2.83 | 2.85 | 50.1 | 41.1 | 3.7 | 4.2 |

Ritmo de la pelea (grados de giro de cámara por minuto, % de tiempo cerca y % de intercambio
estático, que es lo que se quiere bajo):

| Duelo | cerca % 0.10 | cerca % 0.11 | estático % 0.10 | estático % 0.11 |
|---|---|---|---|---|
| Spider-Man – Venom | 79,8 | 75,5 | 9,2 | 7,2 |
| Hulk – Magneto | 22,4 | 30,3 | 4,8 | 7,1 |
| Thor – Daredevil | 73,8 | 71,7 | 6,4 | 6,2 |
| Wolverine – Black Panther | 83,0 | 78,4 | 10,4 | 7,8 |
| Deadpool – Iron Man | 36,4 | 28,7 | 3,9 | 2,8 |
| Doctor Strange – Human Torch | 9,3 | 10,4 | 1,9 | 1,9 |

## Cuerpo a cuerpo contra voladores y tiradores (`tests/_arena.mjs`, 12 peleas por par)

| Par (cuerpo a cuerpo – distancia) | 0.10 | 0.11 |
|---|---|---|
| Spider-Man – Iron Man | 9 | 7 |
| Wolverine – Ultron | 12 | 12 |
| Hulk – Magneto | 7 | 8 |
| Daredevil – Human Torch | 1 | 0 |
| Venom – Doctor Strange | 2 | 0 |
| Black Panther – Thor | 2 | 2 |
| **Total (de 72)** | **33** | **29** |

La arena más grande favorecía al principio a los voladores (26/72). Con la navegación por
alturas, el salto entre edificios y la regla de que los voladores no se retiran sobre el vacío
quedó en 29/72, dentro del ruido de 6 semillas. Daredevil y Venom contra los tiradores siguen
flojos igual que en la 0.10: es un tema de balance de kits, no del escenario.
