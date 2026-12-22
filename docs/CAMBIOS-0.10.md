# 0.10 · Dynamic Combat Engine

En lugar de sumar más animaciones, esta versión corrige el motor: desplazamiento de las animaciones, colisiones, movilidad, combos, IA, cámara, optimización, instalación y escritorio.

## 1. Root motion, mezcla por velocidad e IK de pies

### Root motion controlado

- `generar-sockets.mjs` extrae, de cada clip de ataque, la trayectoria horizontal de la pelvis (sin anclar). Se guarda en la tabla de sockets (`raiz`).
- En la simulación (`Luchador.procesarAtaque`), el desplazamiento de un frame al siguiente se convierte en velocidad del luchador. Eso significa que pasa por la física y por las colisiones con el escenario, igual que cualquier movimiento.
- El render sigue anclando la pelvis a la raíz, así que el desplazamiento no se aplica dos veces. El resultado visual es el clip original: los pies no patinan cuando el cuerpo avanza o se balancea.
- Cada tipo de ataque se adapta:
  - los tramos de `avance` siguen fijando una velocidad mínima hacia delante (embestidas, ataques en carrera);
  - los ataques móviles suman la dirección del stick, así el jugador conserva el control;
  - en el aire se conserva la inercia.
- `sockets.js` ofrece `deltaRaiz` y `recorridoRaiz` para usarlo y medirlo.

### Avance cerca del rival

Ya no se frena en seco. Puede empujar hasta 1,2 m/s por encima de lo que retrocede la víctima, y la separación de cuerpos resuelve el contacto.

### Mezcla por velocidad real

Caminar y correr (8 direcciones cada uno) y la guardia suenan a la vez, con pesos según la velocidad real. Están sincronizados por fase (los pies de ambos ciclos caen juntos) y la cadencia se ajusta a la rapidez. Arrancar, frenar y rodear ya no cambian de clip de golpe.

### IK de pies en tiempo real (`src/juego/animaciones/ikPies.js`)

IK analítica de dos huesos (muslo → pantorrilla) que conserva la orientación del pie:

- **Sin atravesar el suelo:** ningún pie queda por debajo del piso.
- **Anclaje:** con el pie apoyado (quieto, atacando, bloqueando, aterrizando, recibiendo golpes, levantándose) se fija su posición en el mundo. Así el pie no patina aunque el cuerpo se desplace unos centímetros.
- **Suelta:** al levantar el pie, o si la pierna no llega.

Se puede apagar con `config.ikPies = false`.

## 2. Colisiones de combate

- **`AVISOS_IMPACTO` quedó en 0** (antes eran unos 30).
  - Si la extremidad declarada no llega delante, el ajuste de impactos prueba las demás manos, pies, cabeza y armas, y usa la que realmente golpea.
  - Los golpes con frames fijos buscan también el instante (±20 frames) en que la extremidad llega delante.
  - Los giratorios miden el alcance horizontal alrededor; los barridos aceptan golpes a ras del suelo.
- **Animaciones reemplazadas:**
  - el «Gancho del trueno» de Thor usaba un clip de reacción a golpe; ahora es un volado de boxeo;
  - la patada ascendente de Spider-Man y la patada voladora de Daredevil pasan a patadas que sí llegan delante.
- **Golpes de área visibles:** «Sobrecarga corta» (Iron Man), «Pulso de repulsión» (Ultron) y «Elevación arcana» (Doctor Strange) son ahora ondas visibles. Antes eran esferas invisibles pegadas al pecho.
- **Detección continua:** cada golpe anclado a un hueso agrega esferas a lo largo de la trayectoria entre el frame anterior y el actual. Un pie rápido ya no atraviesa al rival entre dos muestras.

## 3. Combate dinámico

- **Recuperación activa:** en el suelo, esquiva más dirección hace rodar y levantarse lejos (intangible). Esquiva sin dirección levanta en el sitio antes. Usa la rodada de la biblioteca.
- **Remates direccionales:** en los remates (fuerte, lanzador, barrido, giratorio), el stick elige la salida del rival:
  - hacia un lado, lo despide en esa dirección;
  - hacia atrás, lo levanta para perseguirlo en el aire;
  - hacia delante, sale recto.
- **Entrada guiada:** los contraataques, los ataques en carrera y el golpe que les sigue cierran la distancia hasta el rival que tienen delante. Así, el primer impacto llega en el frame que muestra la animación; antes, varios contraataques fallaban por quedar a 2–3 m.
- **Enlaces de combo:** los contraataques y los ataques en carrera que no tenían continuación propia enlazan con la cadena básica (segundo golpe de L y su remate H), así no cortan el combo.
- **Límite natural de malabares:** a medida que el combo se alarga, el rival lanzado cae más rápido. Los golpes en el aire lo sostienen cada vez menos, y los proyectiles casi nada. Ya no hay malabares interminables con disparos o rayos.
- **Demostración de combos:** `node tests/_combos.mjs` ejecuta 7 combos por personaje con la simulación real (base, con H, en carrera, tras esquiva, remate lateral, remate hacia arriba + persecución). Para cada combo informa los golpes, el daño, cuánto se desplazan ambos y la altura del rival. La tabla está en `docs/COMBOS-0.10.md`.
- **Se mantiene de la 0.9:** contextos de inicio (carrera, tras esquiva, atrás, persecución, remate en picada), salida de la recuperación moviéndose y cancelaciones por esquiva.

## 4. IA

- **Estrategia según el rival:**
  - contra pesados: más distancia y presiones cortas;
  - contra ágiles: más cerca y presión más larga;
  - contra voladores: entradas por el aire solo cuando el rival está en altura y a su alcance; si no, espera debajo para castigar la caída.
- **Con poca vida:** más prudente.
- **Aperturas variadas:** si el primer golpe falla, la siguiente apertura es otra (directo, en carrera, tras esquivar, retrocediendo, salto, H).
- **Memoria de ataques:** no repite el ataque que acaba de fallar; las habilidades recién usadas pierden prioridad.
- **En el aire:** un solo intento de ataque por salto.
- **Recuperación ante presión:** rueda para levantarse lejos y, tras rematar, vuelve a acechar en lugar de perseguir a ciegas.
- **Remates direccionales:** la CPU también los usa (a un lado, o hacia arriba antes de una persecución).
- **Contra rivales de largo alcance** (Thor): los personajes cuerpo a cuerpo se pegan y presionan, en lugar de dejarle media distancia para lanzar.
- **Thor contra Daredevil:**
  - **Causa:** Daredevil pasaba más de la mitad del combate lanzado. El «Golpe de trueno» lanzaba tres veces (martillo, onda y rayo), y el Mjolnir lanzaba a la ida y a la vuelta.
  - **Cambios en Thor:** la onda, el rayo y el regreso del martillo ahora empujan sin relanzar; enfriamientos ×1,7; daño a distancia ×0,5; vida ×0,9.
  - **Cambios en Daredevil:** vida ×1,6 y daño cuerpo a cuerpo ×2,0.
  - **Resultado:** pasó de 6–0 a 9–7 a favor de Thor en 16 combates (8 con cada uno en cada lado).

## 5. Cámara

- **Salida del definitivo:** la cámara vuelve en unos 0,3 s, sin salto de perspectiva. El personaje responde al jugador desde el primer frame tras la cinemática.
- **Pelea en altura con fijación:** el encuadre se abre (hasta +9° de campo de visión) para no perder a ninguno.
- **Inclinación de la mirada:** la mirada se inclina hacia la altura del rival fijado, también hacia abajo. En las grabaciones se perdía al rival cuando el jugador estaba en el aire o en una cornisa con el rival debajo.

## 6. Optimización, instalación y escritorio

- **Bibliotecas separadas:** `public/modelos/roster-completo/` para el Animation Studio (todas las animaciones) y `public/modelos/roster/` para el combate (solo los clips que usa el juego). Thor, Human Torch y Black Panther usan texturas de 1024.

  | Personaje | Antes | Ahora |
  |---|---|---|
  | Thor | 29 MB | 9,9 MB |
  | Human Torch | 17 MB | 5,3 MB |
  | Black Panther | 11 MB | 3,9 MB |
  | Total del roster en combate | 120 MB | 62 MB |

- **Texturas de Daredevil, Deadpool y Ultron:** se veían sin textura (color crema) porque sus GLB usaban materiales `KHR_materials_pbrSpecularGlossiness`, que three.js ya no lee. Se detectó en las grabaciones de esta versión. Ahora el optimizador los convierte a metal/rugosidad, y `herramientas/convertir-specgloss.mjs` corrige en el sitio los GLB ya generados (de combate y del Studio).
- **Carga diferida opcional:** `?precarga=minima` descarga solo el escenario y los VFX antes del menú; cada personaje se carga al elegirlo. Por defecto se mantiene la precarga completa pedida en la 0.6.
- **Sin rutas fijas:** `herramientas/rutas.mjs` y `herramientas/rutas.json` (variables `MMC_FUENTES`, `MMC_TRABAJO` y `MMC_BLENDER`). Ninguna herramienta depende ya de carpetas del entorno de desarrollo.
- **Importador local multiplataforma:** `npm run importar` (`herramientas/importar-local.mjs`):
  - revisa los recursos y sus licencias;
  - `--cmu` descarga las tomas CMU con git, sin cuenta (probado);
  - `--convertir` las pasa de BVH a GLB con Blender;
  - `--construir` arma las bibliotecas, los GLB de combate y del Studio, los perfiles y los sockets. Está escrito en Node, así que no necesita bash.
- **Escritorio (Electron):**
  - `escritorio/main.cjs` sirve el build con el protocolo `app://` (GLB, KTX2 y HDR cargan igual que en la web), usa la gráfica dedicada, pantalla completa con F11 y tiene `--prueba-humo`;
  - `npm run escritorio` abre la versión de escritorio;
  - `npm run empaquetar:win` genera `dist-escritorio/MarvelMultiverseClash-win32-x64/MarvelMultiverseClash.exe`.

## 7. Métricas (`tests/_movilidad.mjs`, mismas semillas)

La métrica suma dos datos nuevos: tiempo corriendo (para detectar si «corren sin sentido») y desplazamiento neto entre ataques.

**Spider-Man contra Venom, 5 combates:**

| | 0.8 | 0.9 | 0.10 |
|---|---|---|---|
| Intercambio estático | 27 % | 21,5 % | 9,0 % |
| Atacando sin moverse | 59 % / 67 % | 46 % / 54 % | 23 % / 21 % |
| Hitstop | 10–13 % | 8–9 % | 7,4 % / 9,5 % |
| Corriendo | — | — | 1,3 % / 0,3 % |

**Los 13 personajes (7 enfrentamientos, 3 combates cada uno, código final):**

| Enfrentamiento | Intercambio estático | Cerca (< 3 m) | Giro alrededor (°/min) |
|---|---|---|---|
| Spider-Man / Venom | 9,2 % | 80 % | 4508 |
| Hulk / Magneto | 4,8 % | 22 % | 1375 |
| Thor / Daredevil | 6,4 % | 74 % | 2840 |
| Wolverine / Black Panther | 10,4 % (9,6 % en 5 combates) | 83 % | 3848 |
| Deadpool / Iron Man | 3,9 % | 36 % | 1623 |
| Doctor Strange / Human Torch | 1,9 % | 9 % | 921 |
| Ultron / Spider-Man | 3,0 % | 47 % | 3390 |

En Wolverine / Black Panther, casi un tercio del intercambio estático son los definitivos (cinemáticas), que la métrica cuenta igual.

| Personaje | Atacando sin moverse | Corriendo | Neto entre ataques (m) | Hitstop | Repetición |
|---|---|---|---|---|---|
| Spider-Man | 23 % | 2 % | 1,54 | 7,3 % | 2,8 % |
| Venom | 20,5 % | 0,2 % | 1,53 | 9,2 % | 3 % |
| Hulk | 21,7 % | 1,6 % | 3,3 | 8,6 % | 0 % |
| Magneto | 14,8 % | 0 % | 2,32 | 3,9 % | 0 % |
| Thor | 49,2 % | 1,5 % | 1,55 | 5,4 % | 3,3 % |
| Daredevil | 28 % | 0,2 % | 2,23 | 12,8 % | 3,1 % |
| Wolverine | 41,2 % | 0,4 % | 3,1 | 6,9 % | 8 % (0.9: 27 %) |
| Black Panther | 32 % | 1,7 % | 2,06 | 5 % | 2,6 % |
| Deadpool | 17,3 % | 0,7 % | 2,39 | 9,2 % | 5,3 % (0.9: 30 %) |
| Iron Man | 44,3 % | 0 % | 1,37 | 3,1 % | 1,4 % |
| Doctor Strange | 35,8 % | 0 % | 1,29 | 3,3 % | 0,6 % |
| Human Torch | 35,8 % | 0 % | 1,67 | 5,4 % | 3,6 % |
| Ultron | 38,4 % | 0 % | 1,86 | 3,7 % | 3,3 % |

Los puntos se ganan sin carreras artificiales: nadie pasa del 2 % del tiempo corriendo.

**Thor contra Daredevil:** 18–14 a favor de Thor en 32 combates (16 con cada uno en cada lado). Antes, 6–0.
