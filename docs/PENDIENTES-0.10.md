# Pendientes y límites conocidos de la 0.10

## Lo que no se pudo verificar aquí

- **Controles a mano** (teclado y ratón, joystick): no se jugó. El entorno no tiene teclado, ratón ni pantalla reales. Los controles están cubiertos por tests de simulación y por grabaciones con entradas scriptadas e IA contra IA.
- **FPS reales** en la RTX 3050 / i5-13420H: no hay GPU (ver `RENDIMIENTO-0.10.md`).
- **Ejecutable de Windows**: generado, nunca ejecutado en Windows.
- **Sonido sincronizado:** los eventos de impacto, sonido y VFX salen del mismo frame de la simulación, pero no se escucharon.

## Métricas que mejoraron poco

- **«Atacando sin moverse»** sigue alto en algunos personajes (3 combates):

  | Personaje | Atacando sin moverse |
  |---|---|
  | Thor | 49 % |
  | Iron Man | 44 % |
  | Wolverine | 41 % |
  | Ultron | 38 % |

  En los tiradores y lanzadores de hechizos es esperable: disparan plantados. En Wolverine, los zarpazos rápidos del mocap tienen poco desplazamiento de raíz.
- **Repetición:** Wolverine sigue en 8 %, porque su primer zarpazo conecta tarde (frame 21) y la cadena se corta a veces. Deadpool está en 5 %.
- **Wolverine / Black Panther:** el intercambio estático ronda el 10 %, en parte por los definitivos.
- **Thor contra Daredevil:** 18–14 en 32 combates. Está equilibrado, pero con mucha varianza entre semillas.
- **Ultron, Iron Man, Doctor Strange y Human Torch** no tienen ataque en carrera en el suelo: al correr, despegan (ver `COMBOS-0.10.md`).
- **«Cerca del rival»** sigue entre 65 y 80 % en los cuerpo a cuerpo (Spider-Man/Venom, Wolverine/Black Panther). Pero ya no es intercambio estático (6–9 %): están cerca y moviéndose.

## Cámara

- **Rival fuera de cuadro:** en las grabaciones (IA contra IA con la cámara del jugador) todavía hay tramos en que el rival queda fuera de cuadro o tapado por una caseta, sobre todo cuando se aleja más de unos 8 m o pasa por detrás de un obstáculo bajo.
- **Cambios para la pelea en altura:** se agregaron la inclinación de la mirada hacia el rival y el campo de visión más abierto. La grabación de Spider-Man contra Venom se hizo antes de esa corrección.

## Grabaciones

- **Builds usadas:** se hicieron mientras se iteraba. La de Spider-Man contra Venom es anterior a la corrección de cámara y a la entrada guiada; las de Hulk/Magneto y Wolverine/Black Panther, a los últimos ajustes de IA.
- **Thor contra Daredevil:** se volvió a grabar después de corregir las texturas.

## Root motion e IK

- **Root motion:** solo se aplica en el suelo. En el aire manda la física de vuelo y salto. Los clips con desplazamiento muy grande se mantienen limitados por la separación de cuerpos.
- **IK de pies:** asume suelo plano a la altura del luchador; no sigue escalones ni bordes inclinados. Se puede apagar con `config.ikPies = false` si aparece algún salto de pie.

## Recursos

- **Texturas faltantes:** a Daredevil le siguen faltando las texturas de los ojos y del fuego del brazo (no vienen en el GLB de origen). Al resto de los materiales ya se les asignó la textura.
- **Si regenerás los modelos en tu máquina** (`npm run importar -- --construir`), el optimizador ya hace la conversión. Si copiás los GLB viejos, corré `node herramientas/convertir-specgloss.mjs public/modelos/roster/*.glb`.

- **Modelos de personajes:**
  - Los GLB de los 13 son extraídos de Marvel Rivals y solo sirven para uso interno: no se pueden distribuir.
  - Por eso el zip de Windows se entrega **sin modelos**. Hay que copiarlos de tu carpeta local (`public/modelos`) a `resources/app/dist/modelos` (ver `LEEME-WINDOWS.txt`).
- **Sonido:** sigue siendo el original sintetizado en el juego, sin audio extraído.
