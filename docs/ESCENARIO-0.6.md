# Escenario 0.6: azoteas conectadas

## Tamaño (evaluado en combate)

| | 0.5 | 0.6 | Factor |
|---|---|---|---|
| Lado de la azotea | 36 m | 48 m | ×1,33 |
| Superficie de la azotea | 1296 m² | 2304 m² | **×1,78** |
| Anillo de combate (radio) | 15 m | 20 m | ×1,78 en área |
| Obstáculos y estructuras | 8 | 18 | |
| Objetos dinámicos | 5 tipos | 11 grupos (barreras, tubos, vigas, bidones…) | |

El ×1,78 queda dentro del objetivo ×1,5–2.

En el torneo de CPU (24 combates por personaje) la mediana fue de 43 s. No se probó un tamaño
mayor; un tamaño mayor solo convendría si el torneo mostrara combates largos sin contacto.

## Estructuras (alturas pensadas para el movimiento de cada personaje)

| Estructura | Altura | Qué aporta |
|---|---|---|
| Terraza este | 2,6 m | Plataforma con escalones, barandilla y macetas del kit |
| Torre oeste | 5,4 m | Punto alto y ancla de telaraña o cable. Cartel propio (marca ficticia «NOVA COLA»), ventanas y cornisa de ladrillo del kit |
| Plataforma oeste | 2,7 m | Escalón intermedio hacia la torre |
| Pasarela norte | 3,2 m | Recorrido elevado con rejilla y cornisa metálica |
| Depósito sur | 4,2 m | Cilindro escalable con escalera de gato |
| Muro sur | 1,4 m | Cobertura baja |
| Tanque de agua, caseta, equipos de aire y conductos | | Ya existían en la 0.5 |

Destrucción:

- Las barreras New Jersey usan el modelo CC0 y muestran el daño oscureciéndose.
- Al romperse sueltan escombros, polvo y humo.
- Tubos, vigas, bidones y placas metálicas son metálicos para Magneto.

## Ciudad alrededor

- **Vecinos bajos:** edificios modulares del kit Quaternius sobre fachadas PBR, con techo de
  grava, tanques de agua neoyorquinos y equipos de aire. Todo está fusionado por material
  (unos 20 draw calls) y no proyecta sombras.
- **Vecinos altos:** torres lejos del sol que enmarcan el atardecer sin taparlo.
- **Skyline instanciado:** 70, 150 o 240 edificios según la calidad.
- **Calidad baja:** sin edificios del kit; quedan las cajas PBR.
