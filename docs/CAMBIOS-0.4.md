# Marvel Multiverse Clash 0.4 — Core fixes & visual overhaul

Respaldo de la 0.3: etiqueta git `v0.3` y `respaldo-v0.3.tgz`.

## 1. Cámara (corregida)
- **Causa:** con la convención del motor (yaw = 0 mira a +Z, derecha de pantalla = −X), mover el ratón a la derecha *sumaba* yaw y giraba la vista hacia la izquierda. El eje Y era correcto.
- **Solución:** una sola fuente de verdad (`juego/camara/controlCamara.js`) usada por la cámara, el movimiento WASD y la mira. Opciones independientes para invertir X e Y (desactivadas por defecto), filtro de picos espurios de `movementX` al capturar el puntero y el mismo signo para el stick derecho.
- **Verificado:** tests `camara.test.js` y prueba en navegador. Ratón a la derecha gira a la derecha y ratón abajo mira hacia abajo. D va a la derecha de la pantalla y W adelante de la cámara.

## 2. Venom desaparecía al recibir golpes (corregido)
- **Causa:** el perfil usaba `KnockOut_F/B/L/R` para el estado *golpeado*. El análisis de los 190 clips (escala de huesos, pelvis, límites del esqueleto) y la revisión visual en el visor muestran que esos clips son poses de un frame de **cuerpo colapsado en el suelo**: 0,6–1,3 m de alto y hasta 0,44 m por debajo del piso. Ningún hueso tiene escala anómala ni NaN. La serie `A1..A5` tampoco sirve: son poses de apuntado con la pelvis desplazada hasta 2 m.
- **Reacciones nuevas** (todas verificadas):

  | Estado | Clip / técnica | Altura mínima de la cabeza medida |
  |---|---|---|
  | Golpe ligero | pose actual + capa procedural (columna, cuello, cabeza; direccional) | 1,93 m |
  | Golpe pesado | `Repulse_End` | 1,12 m (agachado) |
  | Lanzado | `Knockout` | 1,94 m |
  | Derribo | `SmashLieDown` | 0,17 m (en el suelo, esperado) |
  | Levantarse | `SmashRecover` | — |
  | K.O. | `Dead_B` convertido a *in place* en tiempo de carga | 0,19 m |
  | Aturdido / Bloqueo | `Giddiness` / `Repulse_Loop` | — |
- **Protección:** `ControladorAnimacion.validar()` vuelve a idle si un clip deja la pelvis bajo el suelo, lejos del personaje o con NaN.
- **Bug adicional encontrado en la prueba:** un K.O. por golpe ligero a ras de suelo dejaba al luchador en estado "lanzado" para siempre. Ya está corregido y tiene su test.

## 3. Escenario reconstruido con recursos reales (CC0)
Ver `docs/ESCENARIO.md`. Lo principal:
- HDRI de atardecer real, del que se calculan automáticamente la dirección del sol y el color de la niebla.
- Materiales PBR (color, normal, AO, rugosidad, metal) con UV en metros y modelos de azotea de Poly Haven.
- Fachadas de ambientCG con ventanas emisivas y un skyline instanciado con UV en espacio mundo.
- Colisionadores invisibles separados de las mallas, y colisionadores de caja nuevos en la física.

## 4. HUD rediseñado
Compacto y en las esquinas, sin paneles opacos:
- Arriba a cada lado: retrato, vida, guardia y equipo (con la tecla de relevo de cada integrante).
- Arriba al centro: reloj y ronda.
- Abajo a la derecha: habilidades con tecla, coste y cooldown radial, más las asistencias.
- Abajo al centro: definitivo y recurso propio.
- Centro: mira pequeña.

Los avisos duran 0,75 s y los controles están ocultos por defecto (H). La escala y la opacidad se ajustan en la pausa.

## 5. Controles Flowbound (v0.4)
| Acción | Tecla |
|---|---|
| Movimiento libre relativo a la cámara | WASD |
| Cámara y mira | Ratón (pointer lock) |
| Básico / secundario | Clic izquierdo / derecho |
| Ofensiva / táctica / exclusiva / definitivo | Q / E / F / R |
| Esquiva, dash (mantener: correr) | Shift |
| Salto, ascenso | Espacio |
| Descenso en vuelo, caída rápida | Ctrl |
| Bloqueo | C |
| Lock-on opcional | Clic de rueda (o T) |
| Asistencias | Botones laterales del ratón |
| Relevo directo | 1, 2, 3, 4 |
| Cambiar hombro de cámara | V |

Todo es remapeable y se guarda en el navegador. Las configuraciones viejas migran al mapeo nuevo y conservan sensibilidad y opciones. J/K/L/U/I/O ya no se usan.

Sistemas nuevos en la simulación:
- Cooldowns por habilidad.
- Asistencias que entran como luchadores reales: golpean, pueden ser golpeadas y tienen enfriamiento.
- Relevo con buffer.
- Temporizador de 99 s (gana quien conserve más vida).
- Descenso en vuelo y caída rápida.

## 6. Rendimiento
- **Calidad baja / media / alta:** cambia la resolución interna, la sombra (1024/2048), la densidad del skyline (70/150/240 edificios), los focos y la transmisión del vidrio.
- **Benchmark integrado:** Pausa → *Medir rendimiento (10 s)*. Informa FPS promedio, 1 % bajo, ms por cuadro, draw calls, triángulos, texturas en GPU, memoria JS y la GPU detectada.
- **Lo medido acá:** este entorno no tiene GPU (llvmpipe/SwiftShader), así que sus FPS no representan una RTX 3050. Los datos que sí son válidos:

  | Métrica | Valor |
  |---|---|
  | Simulación | ~0,25 ms por tick |
  | Escena en partida | 90–107 draw calls, 48–150 k triángulos, 89 texturas |
  | Carga | Personajes + escenario en 8–14 s desde el servidor local |

- **Hallazgo de las pruebas:** el rasterizador por software decodifica KTX2/ETC2 texel a texel, así que con texturas comprimidas tardaba 10,5 s por cuadro, contra 330 ms sin comprimirlas. En GPU real las KTX2 se decodifican en hardware y reducen la VRAM, por eso se mantienen. Las pruebas automáticas usan `?ktx2=rgba`.

## 7. Pruebas
- **Tests de simulación:** 42 en total (antes 31). Agregan cámara, cajas, K.O., cooldowns, asistencias, temporizador, descenso y relevo con buffer.
- **Pruebas en navegador:**
  - Ejes y controles verificados.
  - Q/E/F/R → S1/A1/M1/DEF.
  - Botón lateral → asistencia y 2 → relevo.
  - Pelea automática de 60 s con **0 errores de consola**.
  - Venom recibiendo golpes ligeros, pesados, lanzador, derribo, ráfaga, proyectil y K.O. sin una sola muestra invisible.
