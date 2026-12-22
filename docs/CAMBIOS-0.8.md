# 0.8 · Combat Overhaul (primera tanda: Spider-Man vs Venom, base para Hulk vs Magneto)

La 0.8 no agrega personajes ni modos. Revisa la calidad del combate a partir de las grabaciones de la 0.7.

## Auditoría (grabaciones 0.7)

Problemas encontrados en `combate-hulk-vs-magneto.mp4` y `combate-spiderman-vs-venom.mp4`:

| Área | Problema |
|---|---|
| Cámara | Tanques y paredes tapaban a los luchadores. La cinemática del definitivo de Spider-Man perdía a ambos. El encuadre era pobre con fijación. |
| Cuerpos | Los personajes se interpenetraban (Spider-Man dentro de Venom). |
| Ruido visual | El glifo del sentido arácnido se veía casi siempre. El hexágono rojo de fijación quedaba en el suelo. El definitivo de Spider-Man usaba discos 2D. |
| Magneto | Objetos y haces con brillo violeta («bloques violetas»). El núcleo era una esfera lisa. |
| Hulk | La furia tapaba el modelo (corregido en 0.7). Los escombros eran cubos perfectos. |
| Venom | Los tentáculos casi no se veían (radio de 0,12 m). |
| IA | Golpeaba contra paredes, se trababa en obstáculos y Spider-Man intercambiaba golpes cuerpo a cuerpo con Venom (0 de 6 victorias). |
| Escenario | Edificios repetidos y luz plana (pendiente, ver PENDIENTES-0.8). |

## Cambios

### Cámara (`CamaraCombate.jsx`)

- Detección analítica de obstáculos entre la cámara y el jugador (`distanciaLibre`). Recorre los colisionadores de la simulación (tanques, torre, depósito, losas y muros de poder) además del rayo contra las mallas. Se usa la distancia menor.
- Con fijación:
  - el pivote se corre hacia el rival y sube con su altura;
  - la distancia crece con la separación y la diferencia de altura, suavizada;
  - si el rival queda tapado, la cámara se eleva para recuperarlo.
- Cinemática del definitivo:
  - encuadra al atacante y a su objetivo;
  - gira menos (0,9 rad en lugar de 1,6);
  - no atraviesa paredes.
- Marcador de fijación discreto: se quitó el hexágono rojo del suelo; queda un rombo pequeño que se desvanece tras fijar.

### Cuerpos y colisiones

- Separación por **radio de cuerpo** (`radioCuerpo`) en lugar de `hurtbox × 0,92`. Venom usa 0,82 y Hulk 0,88, así que ya no se superponen.
- Torre oeste, terraza este y pasarela norte llegan ahora hasta el borde del anillo. Antes dejaban detrás una franja más angosta que un cuerpo donde los luchadores quedaban atrapados dentro de la geometría; la prueba de penetración la detectó.

### Golpe

- **Pausa de impacto (hitstop) configurable**: Opciones → «Pausa de impacto», de 0 % a 150 %. Escala todas las congelaciones (golpe, bloqueo, parry, agarre) en la simulación.

### Venom

- Tentáculos gruesos y articulados:
  - base de unos 0,17 m que se afina hacia la punta;
  - anillos musculares que viajan;
  - punta en garfio;
  - curvatura propia;
  - zarcillo secundario enroscado;
  - 10 lados y 32 segmentos;
  - proyectan sombra.
- Los tentáculos de agarre y arrastre usan el mismo modelo.
- **Biomasa:** durante las habilidades y la coraza brotan cuatro zarcillos de la espalda que cambian la silueta, crecen, ondulan y se retraen.

### Spider-Man

- **Red 3D:** la bola de telaraña y la «Tormenta arácnida» son ahora una cúpula de 10 radios curvos y 3 anillos irregulares hechos de filamentos. Se orienta según la trayectoria, gira y se abre en vuelo. Reemplaza el disco plano con textura.
- Sentido arácnido breve: 10 frames con fundido, como mucho uno cada 1,5 s.
- IA «golpea y sale»: ante el inicio de un ataque o contra un peso pesado, sale en diagonal con esquiva o salto y vuelve a entrar con telarañas. Spider-Man vs Venom pasó de 0/8 a 3/8.
- Balance: cuerpo ×1,75, distancia ×1,3, vida ×1,2.

### Magneto y Hulk

- Sin bloques violetas: el metal controlado conserva su material PBR y sólo tiene un reflejo frío mínimo.
- **Campo magnético visible:**
  - dos líneas de campo enroscadas desde la mano de Magneto hasta cada objeto;
  - un anillo que gira alrededor del objeto.
- **Núcleo forjado:** chatarra compactada (placas, perfiles doble T y tubos alrededor de un centro) en lugar de una esfera lisa.
- **Escombros:** trozos irregulares facetados en lugar de cubos.
- Violeta retirado también de:
  - la burbuja de campo de Magneto, ahora acero pálido y más tenue;
  - el anillo de zona del definitivo;
  - el estallido de impacto magnético;
  - el color de brillo de Magneto (haces y estelas);
  - el muro de chatarra, que ya no brilla y muestra óxido, acero y pintura.
- Resplandor de la furia de Hulk reducido a 0,05 ± 0,03 para que no aplane el modelo.

### IA (todas)

- Navegación local: si el avance choca con un obstáculo, la CPU prueba giros de 40°, 80° y 120° hacia su lado de strafe. Los que trepan (Spider-Man, Venom) sólo suben si el rival está arriba.
- No lanza golpes cuerpo a cuerpo (L/H/G) cuando hay una pared entre ella y el rival.

## Pruebas

- `npm test`: 92/92. La prueba de no atravesar geometría volvió a pasar con la nueva separación de cuerpos.
- Grabaciones reales en `docs/capturas-0.8/`:
  - pelea Spider-Man vs Venom y Hulk vs Magneto con la cámara del juego;
  - demos de habilidades.
