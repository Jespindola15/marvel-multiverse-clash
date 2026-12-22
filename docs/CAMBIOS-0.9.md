# 0.9 · Animation & Combat Movement Overhaul

Objetivo: que los personajes no se acerquen, se queden quietos e intercambien golpes. Esta versión cambia el motor de animación, la biblioteca, los kits y la IA de los 13 personajes. La cámara y las mejoras visuales de la 0.8 se conservan.

## 1. Auditoría (antes de tocar nada)

### Métrica nueva: `tests/_movilidad.mjs`

Mide combates CPU contra CPU:

- tiempo quieto;
- tiempo atacando sin desplazarse;
- tiempo en reacción y congelado por hitstop;
- repetición del mismo ataque;
- frames quieto después de atacar;
- tiempo pegados (menos de 3 m);
- «intercambio estático»: ambos a menos de 3 m, ocupados (atacando, recibiendo o bloqueando) y casi sin moverse.

### Línea de base 0.8 (Spider-Man contra Venom, 3 combates)

| | Spider-Man | Venom |
|---|---|---|
| Atacando | 41 % | 54 % |
| En reacción | 39 % | 25 % |
| Hitstop | 10,3 % | 12,7 % |
| Atacando sin moverse | 59 % | 67 % |

En la pelea en conjunto, los dos estuvieron pegados el 80,5 % del tiempo y en intercambio estático el 27 %. Esto confirma lo que se veía: un golpe tras otro en el sitio.

### Problemas encontrados en el motor de animación (`ControladorAnimacion`)

- **Golpe leve en bucle.** La reacción al golpe leve se reproducía en bucle, así que la pose se reiniciaba durante todo el hitstun.
- **Una sola reacción.** Todas las reacciones eran frontales: la víctima siempre se giraba hacia el golpe, también si la golpeaban por la espalda.
- **Levantada a 6×.** Se usaba una única levantada de 0,27 s; los clips de mocap tenían que ir 6 veces más rápido.
- **Sin frenada ni giro.** No había frenada al pasar de correr a quieto ni giros en el sitio.
- **Plantado al atacar.** El cuerpo entero quedaba bloqueado durante los ataques. No había capas separadas de torso y piernas, ni mirada hacia el objetivo.
- **Combos sin desplazamiento.** El avance de los ataques se frenaba en seco al tocar al rival. Con empujes de 1,3 a 2 m/s, la cadena entera no desplazaba a nadie.
- **Recuperación sin salida.** Durante la recuperación no se podía salir caminando: el personaje quedaba plantado.
- **Pausa de impacto excesiva.** Los golpes ligeros congelaban igual que los fuertes.

## 2. Biblioteca ampliada

### Mocap CMU

Se descargaron 90 tomas nuevas de la CMU Graphics Lab Motion Capture Database (uso libre, también comercial), mediante sparse checkout de `Shriinivas/cmubvh`, sin iniciar sesión:

- karate (sujeto 135);
- boxeo (13, 14, 15, 17, 79 y 80);
- acrobacias (85, 87, 88, 89, 90 y 49);
- saltos (16, 75, 91, 141 y 143);
- giros, frenadas y arranques (16, 69, 78 y 143);
- caídas y levantadas (90, 85, 111 y 113);
- lanzamientos (111 y 113);
- criaturas: oso y simio (79 y 80);
- tai chi (12) y espada (02).

Se convirtieron con Blender (`herramientas/blender/bvh_a_glb.py`).

### Herramientas nuevas

- **`analizar-mocap.mjs`**: detecta picos de velocidad de manos y pies (golpes y patadas) y eventos de pelvis (saltos y caídas) en cada toma.
- **`tira-mocap.mjs` + `tira.py`**: tiras de poses para revisar cada ventana antes de usarla. Con ellas se descartaron y corrigieron ventanas:
  - el «barrido» resultó ser una patada con giro saltado;
  - dos levantadas terminaban agachadas.
- **`catalogo-09.mjs`**: unas 85 ventanas con nombre: `p_` puños, `k_` patadas, `a_` acrobacias, `s_` saltos, `l_` locomoción de combate, `r_` reacciones, `t_` lanzar, `c_` criaturas, `g_` gestos, `e_` espada.
- **`originales-09.mjs`**: unas 40 animaciones originales por poses clave:
  - reacciones por la espalda, por izquierda y derecha, y media;
  - aturdimiento y rebote contra pared;
  - aterrizaje arácnido, patada a dos pies, impulso doble, patada desde pared, barrido arácnido;
  - zarpazos bestiales, azote doble, embestida agachada, salto bestial, rugido y mordida;
  - aplastamiento a dos manos, embestida de hombro, pisotón, rugido y uppercut gamma;
  - gestos de empuje, elevación, órbita, barrera y aplastamiento;
  - martillo giratorio, golpes ascendente y descendente, garra ascendente y giratoria;
  - látigo místico, mandala, explosión corporal, ráfaga alterna, patada propulsada, bastón giratorio y provocación.
- Los clips propios de Venom, Hulk y Magneto se reutilizan por retargeting en otros personajes (solo uso interno, igual que los modelos).

### Ranuras por personaje

No incluye direcciones derivadas ni duplicados.

| Personaje | Ranuras | Fuentes principales |
|---|---|---|
| Spider-Man | 105 | 63 de mocap CMU y Quaternius, 22 originales |
| Venom | ~107 | clips propios del modelo y CMU (oso, simio), 16 originales |
| Hulk | ~106 | clips propios del modelo, CMU (ráfaga, martillazo, oso), 14 originales |
| Magneto | ~110 | clips propios del modelo, tai chi CMU, gestos originales |
| Thor | ~89 | |
| Iron Man | ~82 | |
| Wolverine | ~70 | |
| Black Panther | ~75 | |
| Doctor Strange | ~83 | |
| Human Torch | ~79 | |
| Deadpool | ~73 | |
| Daredevil | ~80 | |
| Ultron | ~79 | |

La comprobación automática exige al menos 60 por personaje.

## 3. Sistema de animación

- **Reacciones direccionales:** por la espalda, por la izquierda y por la derecha, con tres intensidades (leve, media y fuerte). Duran exactamente el hitstun y se reinician con cada golpe. Un golpe por la espalda ya no gira a la víctima.
- **Caídas y levantadas:** caída de espaldas o boca abajo según el golpe. Tres levantadas distintas (de espaldas, de lado y boca abajo) que se alternan; la levantada pasa a durar 0,5 s.
- **Frenada y giros:** frenada al pasar de correr a quieto. Giro en el sitio cuando el personaje rota sin desplazarse.
- **Capas de torso y piernas:** los ataques que permiten moverse (jabs, disparos, gestos) reproducen el golpe en el tren superior y la locomoción direccional en las piernas.
- **Capa de mirada:** columna, cuello y cabeza giran hacia donde apunta el luchador, dentro de límites. Puede desplazarse en una dirección y mirar o apuntar a otra.
- **Eventos de impacto por frame:** el ajuste automático de impactos ahora busca el pico de cada golpe cerca de su instante declarado. Antes, en los ataques de varios golpes, todos caían en el mismo frame.

## 4. Movilidad y combate

- **Contextos de inicio:** el mismo botón da ataques distintos según lo que hace el personaje:
  - en carrera;
  - durante los 14 frames siguientes a una esquiva (contraataque);
  - alejándose del rival («atrás»: barridos y antiaéreos);
  - en el aire con el rival recién lanzado (persecución);
  - en el aire bajando (remate descendente).
- **Combos que se desplazan:**
  - empuje mínimo de 2,6 m/s por golpe en suelo;
  - el avance del atacante acompaña a la víctima en vez de frenarse;
  - los remates fuertes la despiden varios metros.
- **Salida de la recuperación:** pasada la mitad de la recuperación, mover el stick o saltar cancela el ataque.
- **Pausa de impacto:** los golpes ligeros congelan ×0,6 y los medios ×0,85. El ajuste de Opciones (0,8) sigue funcionando encima.
- **Kits:** cadenas de 4 o 5 golpes con un remate distinto en cada tramo (H), más:
  - ataques en carrera;
  - contraataques;
  - barridos y antiaéreos;
  - cadenas aéreas de 3;
  - persecución;
  - remates en picada.

  Detalle por personaje en `HABILIDADES-0.9.md`.

## 5. IA táctica

La IA de cuerpo a cuerpo es nueva y funciona por fases:

1. **Acecho:** rodea al rival a su distancia preferida, cambia de lado y amaga.
2. **Entrada:** carrera con ataque en carrera, dash con contraataque, salto, habilidad de acercamiento o caminando. No repite la última entrada.
3. **Presión:** combos elegidos con memoria para no repetir la misma secuencia, reacomodándose entre uno y otro.
4. **Salida:** esquiva en diagonal, salto atrás o carrera lateral, y vuelta al acecho.

La duración de cada fase y las opciones de entrada y salida son propias de cada personaje (`ia.tactica`). Los luchadores a distancia disparan mientras retroceden y contraatacan tras esquivar.

## 6. Animation Studio 2.0

### Studio (`studio.html`)

- los 13 personajes;
- todas las animaciones, clasificadas por fuente (mocap CMU, Quaternius, clip propio, clip de otro modelo, original, derivada) y por tipo de movimiento (locomoción, saltos, esquivas, puños, patadas, acrobacias, reacciones, armas, poderes, gestos);
- reproducción lenta y cuadro a cuadro;
- esqueleto;
- transiciones con fundido configurable entre dos clips;
- comparación entre personajes;
- rastro de desplazamiento de pelvis y pies (root motion residual y deslizamiento);
- detección de deformaciones;
- marcas de impacto.

### Laboratorio de combate (`?lab`)

- ataques agrupados por cadena, remates, carrera, contraataque, atrás, aéreos y habilidades;
- prueba de combos escritos («L L L H», «carrera:L», «contra:L», «atras:H», «salto L L»), ejecutados por la simulación real;
- hitboxes y trayectorias;
- cámara lenta y frame a frame;
- rival quieto, móvil o CPU.
