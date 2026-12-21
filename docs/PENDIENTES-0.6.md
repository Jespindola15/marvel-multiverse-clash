# Pendientes honestos de la 0.6

## Equilibrio

Último torneo de CPU: 24 combates por personaje, todos contra todos.

| Personaje | Victorias |
|---|---|
| Thor | 22 |
| Human Torch | 19 |
| Magneto | 18 |
| Iron Man | 18 |
| Hulk | 17 |
| Ultron | 17 |
| Doctor Strange | 14 |
| Wolverine | 10 |
| Venom | 9 |
| Black Panther | 6 |
| Spider-Man | 4 |
| Deadpool | 2 |
| Daredevil | 0 |

- Ya se aplicaron recortes a los personajes que vuelan o atacan a distancia y mejoras a los de
  cuerpo a cuerpo.
- Sigue habiendo ventaja de los voladores y de los que atacan a distancia. Gran parte es de la
  IA: los de cuerpo a cuerpo no alcanzan bien a un rival en el aire.
- Hace falta otra iteración de IA (perseguir con salto o zip, usar cobertura) y de números.
- La CPU no reemplaza las pruebas con jugadores.

## Animación y revisión artística

- Revisado cuadro a cuadro en el Power Lab:
  - vuelo, martillazos, rayo y Mjolnir de Thor;
  - impactos de los 13;
  - unibeam y misiles de Iron Man.
- **Golpes con esfera frontal:** 12 golpes anclados a hueso cuya pose no llega adelante (lista en
  `HABILIDADES-0.6.md`). Hay que retocar esos clips (sobre todo DEF de Daredevil y Deadpool).
- **Iron Man:** el guantelete del L3 se ve anguloso.
- **Sin confirmar visualmente en todos los ataques:**
  - garras de Wolverine al retraerse;
  - orientación de katanas y bastones en la mano (Deadpool y Daredevil);
  - capa de Strange en giros rápidos;
  - Torch mirando hacia adelante en combate real (en el Lab se ve bien).
- Las bibliotecas de animación son de CMU, Quaternius y UAL, retargeteadas. Para el nivel de
  expresividad pedido, algunos movimientos de firma necesitan animación hecha a medida.

## Rendimiento

- No se midieron FPS en hardware real; este entorno no tiene GPU. Las mediciones objetivas
  (draw calls, triángulos, memoria) están en `VFX-0.6.md`.
- Para verificar los 60 FPS en la RTX 3050: **Pausa → MEDIR RENDIMIENTO** en calidad media y
  alta.

## Escenario

- Falta tráfico en la calle: los vecinos quedan por debajo de la azotea y la calle no se ve
  desde la zona de combate, así que se priorizaron techos y cornisas.
- Sin antenas animadas.
- Los edificios del kit Quaternius solo tienen ventanas en la fachada frontal (así es la versión
  gratuita); las caras traseras se ven lisas desde lejos.

## Recursos externos que no se pudieron integrar

Detalle en `LICENCIAS-RECURSOS.md`.

- **Kenney City Kit Commercial / Industrial / Roads:** kenney.nl devuelve 403 desde este
  entorno. Se pueden descargar a mano en:
  - https://kenney.nl/assets/city-kit-commercial
  - https://kenney.nl/assets/city-kit-industrial
  - https://kenney.nl/assets/city-kit-roads

  Son low-poly de colores planos, así que conviene usarlos solo en el skyline lejano.
- **mint.gg city-building-rooftop:** no hay descarga directa sin cuenta.
- **readymademodels ny-rooftop-free-sampler:** sin descarga gratuita directa en itch.io.
- **Effekseer:** evaluado y descartado a favor de three.quarks, para no duplicar el motor de
  partículas.

## Licencias del juego

Los modelos de personajes son extracciones de Marvel Rivals (NetEase y Marvel) y solo sirven
para pruebas internas. Para distribuir el juego hacen falta modelos con licencia y la
autorización de Marvel.
