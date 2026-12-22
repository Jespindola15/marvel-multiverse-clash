# Pendientes honestos de la 0.9

## Lo que no pude comprobar aquí

- **Prueba manual con mouse y teclado:** el entorno no tiene GPU ni una persona jugando. Lo verificado:
  - combates CPU contra CPU grabados con la cámara del juego;
  - hojas de contactos de las animaciones nuevas;
  - la prueba de combos del laboratorio;
  - las pruebas automáticas.
- **60 FPS en la RTX 3050:** no está medido.
  - Las bibliotecas crecieron (de 30 a 60 clips más por personaje).
  - Los personajes sin clips propios cargan el GLB de biblioteca completo. Thor pesa 29 MB y Human Torch 17 MB, contra 5 a 11 MB del resto.
  - Falta filtrar esos GLB a los clips que usa el juego, como ya se hace con Venom, Hulk y Magneto.
- **Versión de escritorio:** sigue igual que antes: la base relativa permite empaquetarla en Electron, pero no hay un empaquetado probado.

## Sistema de animación: qué hay y qué no

| Pedido | Estado |
|---|---|
| Fundidos, blend direccional de 8 direcciones | Sí (desde 0.4; ahora también para las piernas durante los ataques). |
| Capas torso/piernas | Sí, para ataques que permiten moverse. |
| Mirada / orientación al objetivo | Sí, capa procedural sobre columna, cuello y cabeza. |
| Reacciones aditivas | Capa procedural de reacción leve (desde 0.5). No hay clips aditivos autorizados. |
| Root motion controlado | La simulación manda la posición; los clips van en el sitio. El rastro del Studio 2.0 muestra la deriva residual. |
| IK de pies en tiempo real | **No.** Solo fijación de pies durante el retargeting (en los clips que la usan). No se adaptan los pies a desniveles en tiempo real. |
| Blend caminar ↔ correr por velocidad | **No:** se cambia de clip por estado, con fundido. |
| Agarres sincronizados atacante/víctima | Los existentes (Venom, Hulk, Spider-Man). No se agregaron agarres nuevos al resto. |

## Calidad de las animaciones

- **CMU es mocap genérico** de personas reales retargeteado a cada personaje. Revisé las ventanas en tiras de poses y las de Spider-Man, Venom y Hulk también en el modelo. En el resto puede quedar algún deslizamiento de pies o algún golpe poco legible.
- **«Esfera frontal»:** unos 30 golpes nuevos no tienen la extremidad bien adelante en su clip, así que usan una esfera frontal en vez de la extremidad. La lista sale en `AVISOS_IMPACTO` (roster.js).
- **Originales por poses clave:** son funcionales pero sencillas comparadas con el mocap. Las de los cuerpos grandes (Venom, Hulk) deberían revisarse jugando.
- **Reutilización:** algunos clips se comparten entre personajes, por ejemplo los zarpazos de Venom retargeteados a Wolverine y los gestos de Magneto a Doctor Strange.

## Movilidad

Métrica de `tests/_movilidad.mjs`, Spider-Man contra Venom, 5 combates:

| | 0.8 | 0.9 |
|---|---|---|
| Intercambio estático | 27 % | 21,5 % |
| Atacando sin moverse | 59 % / 67 % | 46 % / 54 % |
| Hitstop | 10–13 % | 8–9 % |
| Rodeo | ~1970 °/min | ~2400 °/min |

Todavía pasan cerca (menos de 3 m) cerca del 78 % del tiempo: dos personajes de cuerpo a cuerpo se persiguen. Falta afinar duraciones de presión y salida jugando.

Otros problemas medidos:

- Wolverine y Deadpool repiten el mismo ataque cerca del 30 % de las veces.
- Thor ataca el 77 % del tiempo y deja a Daredevil en reacción el 67 %.
- No volví a correr el torneo completo de balance con la IA nueva.

## Roster

- Spider-Man, Venom, Hulk y Magneto tienen el repertorio más trabajado.
- Los otros nueve recibieron entre 3 y 10 movimientos nuevos cada uno:
  - remates de cadena;
  - ataque en carrera;
  - contraataque;
  - golpes al retroceder;
  - en algunos, remate aéreo.
- Los luchadores de distancia (Iron Man, Doctor Strange, Human Torch, Ultron) solo ganaron herramientas para salir de la presión: retirada disparando, contraataque y golpe de área.
