# Pendientes honestos de la 0.8 (primera tanda)

## Prueba manual

No pude hacer pruebas manuales humanas: el entorno de desarrollo no tiene GPU, ni mouse, ni una persona jugando. Lo que se hizo:

- peleas CPU contra CPU grabadas con la cámara real del juego;
- demos de habilidades por guion;
- pruebas automáticas.

Falta jugar con mouse y teclado en la RTX 3050 y medir los FPS reales en 1080p.

## Del pedido 0.8 que falta

- **Escenario:** no se rediseñó la azotea. Sigue pendiente todo esto:
  - el skyline con variedad (hoy repite la misma torre de ventanas);
  - vegetación y mobiliario urbano;
  - niveles de altura nuevos;
  - la iluminación y la gradación de color.
- **Arte:**
  - no se revisó el cel shading selectivo ni los contornos;
  - no hay estelas de movimiento nuevas.
- **Animación:**
  - no se crearon clips nuevos de anticipación, impacto o recuperación; se usan los de los GLB existentes con el retime de la 0.6;
  - no hay reacciones direccionales nuevas.
- **Hulk:**
  - no se agregó agarrar y lanzar enemigos, más allá del agarre existente;
  - las grietas siguen siendo decals; no hay destrucción local de geometría.
- **Magneto:**
  - faltan las barreras metálicas con más detalle; hoy es el muro de chatarra de la 0.7;
  - los haces siguen siendo haces.
- **Spider-Man:**
  - falta el atrapamiento visual que envuelva al rival en red 3D; hoy son anillos;
  - los esquives acrobáticos usan los clips existentes.
- **Balance:** Spider-Man sigue por debajo de Hulk (2/8) y Magneto (3/8). Falta repetir el torneo completo con la IA 0.8.
- **Los otros nueve personajes:** sin cambios, como pide la 0.8 hasta cerrar las dos parejas de referencia.
