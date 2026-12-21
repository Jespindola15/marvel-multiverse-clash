# Power Lab (0.6)

Para abrirlo: `?lab`, por ejemplo `http://localhost:5173/?combate&lab&jugador=thor&rival=hulk`.
También se abre desde la pausa. Usa la misma simulación y el mismo render que el combate.

## Qué permite

- **Personajes.** Elegir cualquiera de los 13 como jugador y cualquiera como rival.
- **Rival.** Quieto, móvil (camina en círculos) o controlado por la CPU.
- **Habilidades.** Ejecutar cualquier habilidad desde el panel, con energía, recurso y
  enfriamiento repuestos. Las aéreas arrancan en el aire.
- **Tiempo.**
  - Velocidad de 0,05× a 1×.
  - Pausa y avance de a un frame (+1 frame).
  - Los VFX de three.quarks y los rayos avanzan solo con los pasos de simulación, así que cada
    frame se ve en el mismo estado que en el combate.
- **Ayudas visuales.**
  - **Hitboxes y hurtboxes.**
  - **Sockets:** el punto que usa la simulación frente al hueso real del modelo; el panel
    muestra el desvío en metros.
  - **Trayectorias** de proyectiles, armas lanzadas y cuerdas.
- **Datos en el panel.**
  - Frame actual, startup, ventanas activas y barra de frames.
  - Clip y tiempo de animación (animación frente a impacto).
  - Entidades vivas, proyectiles, vida del rival y recurso.
- **Ajuste de parámetros.** Al ejecutar una habilidad, su definición editable (daño, hitstun,
  empuje, alcance, radio, velocidades, frames de acciones) aparece como JSON. Se puede cambiar y
  aplicar en caliente para volver a probar.
- **Cámaras.**
  - Lateral (encuadra a los dos).
  - Del jugador.
  - **Libre:** `__mmc.lab.camara = "libre"` con `camPos` y `camMira`. Se usa para revisar el
    escenario.

## Herramientas de captura (desarrollo)

Scripts de Playwright en `herramientas/navegador/`. Sirven el `dist` en el puerto 4174 y
usan Chrome con SwiftShader. No forman parte del juego.

- `lab.py`: ejecuta habilidades y captura los frames clave alrededor del impacto.
- `vista.py`: vistas del escenario con cámara libre.
- `medir.py`: draw calls, triángulos y memoria.
- `partida.py`: partida en tiempo real de CPU contra CPU.
