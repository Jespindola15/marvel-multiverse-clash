# Pendientes honestos de la 0.7 (primera tanda)

## No hecho todavía

### Fase C: extender el nivel de los cuatro de referencia al resto

| Personaje | Ya tiene (0.6) | Falta |
|---|---|---|
| Thor | Mjolnir que se lanza y vuelve, rayos | Ondas de choque que dejen grietas al golpear el suelo |
| Iron Man | Repulsores, misiles, unibeam | Escudo que intercepte usando el sistema de estructuras |
| Doctor Strange | Portales, escudos, ataduras | Teletransporte propio |
| Human Torch | Zonas de fuego, combustión, distorsión | Llamas que recorran el cuerpo |
| Wolverine | Garras con barrido y regeneración | Que sus embestidas rompan estructuras con más fuerza |
| Deadpool | Katanas, pistolas, regeneración | Ataques acrobáticos nuevos |
| Black Panther | Carga cinética y descarga | Que la onda empuje estructuras y objetos con más alcance |
| Daredevil | Bastón con rebote, cable | Usar el cable para engancharse a los anclajes reales |
| Ultron | Drones, haces | Que los drones choquen con las estructuras |

### Fase D: ampliación de la azotea

Esta tanda no agrandó la superficie. Ya se había ampliado ×1,78 en la 0.6. Lo que sí se agregó:

- terreno que crean los poderes durante la pelea;
- anclajes reales (mástiles);
- destrucción persistente durante la ronda;
- barreras y losas físicas.

Pendiente:

- un segundo edificio conectado por pasarela, con límites de arena no circulares;
- grietas en paredes (hoy solo hay en el suelo);
- destruir partes de las estructuras fijas del escenario.

### Animación

No hay animaciones nuevas en esta tanda:

- las transiciones locomoción → ataque y los ataques en movimiento son los de la 0.6 (`movil`);
- las reacciones direccionales ya existían (`ladoGolpe`);
- el agarre sincronizado de Hulk y Venom es el de la 0.5.

Las acciones de Hulk «arrancar y arrojar» reutilizan sus clips de levantar y arrojar. Una animación hecha a medida para tomar la losa del piso queda pendiente.

## Equilibrio

- **Torneo contra la CPU:** Daredevil y Deadpool siguen ganando poco (5 y 3 de 24) y Hulk y Thor
  mucho (19). En los duelos medidos (`tests/_duelo.mjs`), Daredevil pasa gran parte del combate
  en intención de combo sin conectar: la causa principal es la IA (alcance y momento de
  entrada), no solo los números.
- **Ajuste recomendado:** que juegues tú contra cada uno antes de tocar más números.

## Rendimiento

- **Sin GPU en este entorno:** no se midieron FPS reales. Las estructuras usan un pool fijo de
  14 mallas, 260 cascotes instanciados y 40 grietas, y el mundo físico suma como máximo 14
  cilindros.
- **Para medir en la RTX 3050:** Pausa → MEDIR RENDIMIENTO, en calidad alta, durante una pelea
  con losas y muros levantados.

## Grabaciones

- **Cómo se grabaron:** los videos de `docs/capturas-0.7/` (Hulk contra Magneto y Spider-Man contra Venom, 20 s cada uno) son combates reales CPU contra CPU,
  con la simulación y la IA del juego. Se capturaron cuadro a cuadro en Chrome con render por
  software (SwiftShader), avanzando dos frames de simulación por imagen, y se armaron a 30 FPS.
- **La cámara es la del juego,** sobre el hombro y con fijación de objetivo, sin edición. A veces queda tapada por el tanque de agua cuando la pelea va hacia esa esquina.
- **Mínimo de verificación pendiente:** que grabes una partida con OBS en tu equipo.

## Datos de tu copia local

Recibí que tu versión 0.6.1 tiene 89 pruebas, pero la copia de esta sesión tenía 86. Si
cambiaste algo fuera de esta sesión, hay que fusionar antes de copiar estos archivos encima.
