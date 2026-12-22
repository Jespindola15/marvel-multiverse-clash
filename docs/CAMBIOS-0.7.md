# 0.7: Dynamic Combat & Environmental Physics (primera tanda)

Esta tanda cubre las fases A, B (los cuatro personajes de referencia) y parte de la E (balance).
Lo que falta está en `PENDIENTES-0.7.md`. Respaldo previo: `respaldo-v0.6.1.tgz`.

## Referencia analizada (video adjunto)

Es un arena-brawler de tierra y agua en tercera persona. Los principios que tomamos, sin copiar
su sistema:

1. **Los poderes crean geometría real en el mundo.** Columnas, muros y cúpulas que bloquean
   el paso y los ataques, que sirven de plataforma y de cobertura y que el rival puede romper.
2. **La destrucción deja rastro.** Los escombros y las marcas quedan en el piso durante la
   pelea y el escenario cuenta lo que pasó.
3. **Los proyectiles tienen masa.** Se arrancan del entorno, se sostienen, se arrojan y chocan
   con lo que encuentran.
4. **Moverse y atacar a la vez,** con cámara cercana al hombro.

## Fase A · Auditoría del motor de poderes

| Sistema | Estado en 0.6.1 | Cambio en 0.7 |
|---|---|---|
| Cuerdas, armas lanzadas, drones, portales, áreas y haces | Correctos: nacen en sockets, colisionan, están en el rollback | Se reutilizan sin cambios de arquitectura |
| Terreno creado por poderes | **No existía**: los poderes solo afectaban a los objetos sueltos | Nueva entidad `estructura` |
| Destrucción | Solo objetos dinámicos; marcas y escombros desaparecían a los segundos | Escombros y grietas persistentes durante la ronda |
| Anclajes de telaraña, tentáculo y cable | Punto virtual en el aire | Puntos reales del escenario y de las estructuras |
| Trayectorias del Power Lab | **Error**: al activarlas el lab tiraba excepciones en cada frame, porque el interruptor y los datos compartían la misma propiedad | Corregido; además se registran también en pausa y para objetos lanzados |
| IA | Deadpool cambiaba de arma en bucle; todos los personajes empezaban combos a 2,4 m sin importar su alcance real | Condiciones de arma, alcance por personaje y esquiva hacia adelante |

### Estructuras de poder (`src/juego/poderes/entidades.js`)

- **Obstáculo físico real.** Es un cilindro con radio, altura y vida que se suma cada frame al
  mundo de la simulación (`Simulacion.actualizarMundo`). Por eso toda la física existente lo
  respeta sin código especial:
  - los luchadores chocan con ella y pueden pararse encima;
  - los objetos rebotan contra ella;
  - las telarañas se anclan en ella;
  - los haces se cortan;
  - los proyectiles se detienen.
- **Crece desde el suelo** en 7 a 9 frames y lanza a los rivales que estén encima o pegados.
  Con el dueño no pasa: puede usarla de plataforma.
- **Se daña** con cada fuente de daño:
  - golpes cuerpo a cuerpo (Hulk también rompe las suyas);
  - proyectiles (las explosiones hacen ×1,6);
  - ondas con poder de rotura;
  - haces;
  - objetos arrojados (según masa y velocidad).
- **Al romperse** deja cascotes que quedan en el suelo y una grieta.
- **Rollback y límites.** Se guarda en el rollback. Hay un máximo de 14; con la siguiente se
  derrumba la más vieja.
- **Render** (`src/juego/poderes/render/terreno.js`):
  - **Losas:** prisma de hormigón partido, con membrana asfáltica arriba.
  - **Muro:** placas, perfiles y tubos apilados, de colores distintos.
  - **Daño visible:** se oscurecen y tiemblan al recibir golpes.
  - **Persistencia:** hasta 260 cascotes instanciados y 40 grietas o cráteres en el suelo, que
    se limpian al cambiar de ronda o al reiniciar el Lab.
- **Sonido propio:** brotar, golpe, derrumbe, metal y arrancar.

### Anclajes

- **Escenario:** 4 mástiles de iluminación nuevos junto al parapeto (fuera del anillo de
  combate) y el cartel de la torre.
- **Topes:** también sirven los topes de obstáculos de 2,4 m o más y las estructuras de poder.
- **Elección:** `mejorAncla` elige el punto mejor alineado hacia adelante y arriba. Si no hay
  ninguno, el balanceo usa los edificios vecinos como antes.

## Fase B · Personajes de referencia

### Hulk

- **G · Arrancar y arrojar** (nuevo):
  - Toma el objeto pesado más cercano delante (barrera, bidón, tubo…). Si no hay, arranca una
    losa del techo y deja un cráter.
  - La sostiene sobre la cabeza con armadura y la arroja hacia la mira.
  - La losa es un objeto físico de 210 kg: golpea, rompe barreras y estructuras, y se puede
    esquivar o bloquear.
  - Hay un máximo de 4 losas vivas.
- **Q · Salto sísmico:** al caer, el techo se parte en 5 losas alrededor, con grieta grande.
  Sirven de cobertura y de plataforma y lanzan a quien esté encima.
- **IA:** usa el G a media distancia.

### Magneto

- **E con metal bajo control → Muro de chatarra** (nuevo):
  - Funde los objetos que controla en 3 a 5 columnas perpendiculares a la mira.
  - El muro bloquea paso, proyectiles y haces, y lanza al rival que esté delante al brotar.
  - Sin objetos, E sigue siendo el campo magnético.
  - La IA lo usa cuando tiene metal.
- **Los objetos que orbitan interceptan proyectiles enemigos.** Eso ya pasaba en la 0.6 y se
  verificó.

### Spider-Man

- **El balanceo se engancha a puntos reales** del escenario (torre, cartel, pasarela, mástiles,
  estructuras de poder). La captura `spi_bal_*` muestra la telaraña unida al cartel.
- **Telaraña inmovilizadora:** si el rival está a menos de 1,4 m de una pared, columna o
  estructura, queda **pegado a ella**:
  - un 60 % más de tiempo;
  - acercado a la superficie;
  - con salpicadura de telaraña y aviso.
- **Anti-aéreo:** sus telarañas cortan el vuelo del rival al engancharlo.

### Venom

- **Sin cambios de kit.** Sus tentáculos de segmento, la Presa (agarre, levantamiento y azote) y
  la Red ya estaban implementados en la 0.6.
- **Lo nuevo en esta tanda:**
  - su balanceo usa los anclajes reales;
  - sus golpes cuerpo a cuerpo castigan a los voladores, con +20 % y corte del vuelo;
  - la IA usa el tentáculo y el salto depredador contra rivales en el aire.

## Fase E · Balance (voladores y zoners frente a cuerpo a cuerpo)

### Reglas nuevas

- **Castigo aéreo** (`impactos.js`): un golpe cuerpo a cuerpo limpio a quien vuela hace +20 % de
  daño y corta el vuelo 100 frames.
- **Cuerdas** (telaraña, tentáculo, cable): al engancharse cortan el vuelo 110 frames.
- **Coste de atacar volando:** consume 1,5 de combustible extra por frame.

### Tabla por arquetipo (`src/datos/personajes/balance.js`)

- **Cuerpo a cuerpo:** más daño, vida y movilidad, y un paso adelante más largo en el primer
  básico de Spider-Man, Deadpool y Daredevil.
- **Voladores y zoners:** menos daño a distancia y en el definitivo, y un poco menos de vida y
  combustible.
- **Definitivos:** todos al 75 %, porque decidían los combates con 500 a 700 de daño por
  partida.

### IA

- Alcance real del básico por personaje, medido con `tests/_alcanceL.mjs`.
- Esquiva en diagonal hacia el rival en los personajes de cuerpo a cuerpo.
- Habilidades anti-aéreas con la condición `siRivalVuela`.
- Deadpool alterna armas según la distancia.

### Torneo CPU contra CPU (`tests/_torneo.mjs`)

13 personajes, todos contra todos, con ambos lados: 24 combates por personaje.

| Personaje | 0.6.1 | 0.7 |
|---|---|---|
| Thor | 22 | 19 |
| Human Torch | 19 | 16 |
| Iron Man | 18 | 16 |
| Magneto | 18 | 12 |
| Hulk | 17 | 19 |
| Ultron | 17 | 8 |
| Doctor Strange | 14 | 15 |
| Wolverine | 10 | 12 |
| Venom | 9 | 14 |
| Black Panther | 6 | 10 |
| Spider-Man | 4 | 7 |
| Deadpool | 2 | 3 |
| Daredevil | 0 | 5 |

La mediana de duración pasó de 43 s a 55 s.

La ventaja de los voladores y zoners bajó:

- Ultron pasó de 17 a 8.
- Iron Man y Torch bajaron a 16.
- Magneto bajó a 12.

Los de cuerpo a cuerpo subieron, todos menos Deadpool que se quedó casi igual. Sigue habiendo
desequilibrio:

- Hulk y Thor son los más fuertes.
- Deadpool, Daredevil y Spider-Man siguen débiles contra la IA.

El torneo mide la IA tanto como los kits; falta probarlo con jugadores.

## Otras mejoras

- **Furia gamma de Hulk:** el resplandor verde se redujo (de 0,45 a 0,12), porque tapaba el
  modelo. Las grabaciones son anteriores a este ajuste.
- **Vibración de cámara configurable** de 0 a 150 % (Pausa → Opciones). Se guarda.
- **Power Lab 0.7:**
  - muestra el terreno (estructuras con su vida), con un botón «Derrumbar»;
  - muestra los objetos en movimiento;
  - incluye los parámetros de estructuras en el JSON editable;
  - las trayectorias ya funcionan (ver la auditoría).

## Pruebas

- **`npm test`: 92 en verde.** Son los 86 anteriores más 6 nuevos en `tests/v07.test.js`:
  - las losas de Hulk son plataforma y bloquean el paso;
  - las estructuras detienen proyectiles, reciben daño y se rompen;
  - Hulk arranca, sostiene sobre la cabeza y arroja la losa, que golpea;
  - Magneto con objetos levanta el muro delante, hacia la mira;
  - el balanceo usa un ancla real;
  - en 4 combates CPU de 25 s (5.800 frames) nadie queda bajo el suelo y ninguna penetración en obstáculos o estructuras dura más de 3 frames. Esta prueba encontró un error real: los empujes entre cuerpos y de objetos dejaban hasta 8 frames a un luchador metido 0,1 m en una pared. Se corrigió: los obstáculos se vuelven a resolver al final del paso.
- **Ajuste por balance:** una prueba de la 0.5 bajó su umbral de daño del lanzamiento de Hulk de
  120 a 100.
- **Capturas** en `docs/capturas-0.7/` y **grabaciones** de combates CPU contra CPU (ver
  PENDIENTES para el detalle de cómo se grabaron).
