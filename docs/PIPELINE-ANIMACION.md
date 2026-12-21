# Pipeline de animación (0.5)

Herramientas en `herramientas/retarget/` y `herramientas/blender/`. Los modelos originales
de `assets-fuente/` nunca se modifican: todo se escribe en archivos nuevos.

## 1. Fuentes

| Fuente | Formato | Cómo se obtiene | Licencia |
|---|---|---|---|
| Quaternius Universal Animation Library 1 | GLB (Godot) | descarga directa: https://opengameart.org/content/universal-animation-library | CC0 1.0 |
| Quaternius Universal Animation Library 2 | GLB | descarga directa: https://opengameart.org/content/universal-animation-library-2 | CC0 1.0 |
| CMU Graphics Lab Motion Capture (conversión BVH de B. Hahne) | BVH → GLB | `git` (repositorio Shriinivas/cmubvh), 32 tomas seleccionadas | uso libre, también comercial |
| Clips de los modelos de Marvel Rivals provistos | GLB | `assets-fuente/` | solo uso interno |

Mixamo, ActorCore, Rokoko, Fab y Sketchfab exigen iniciar sesión; no se usaron.

## 2. Conversión con Blender (BVH → GLB)

`herramientas/blender/bvh_a_glb.py` usa Blender como módulo de Python (`pip install bpy`):

```
python -m venv blender-venv && blender-venv/bin/pip install bpy
blender-venv/bin/python herramientas/blender/bvh_a_glb.py -- <salida_dir> archivo1.bvh archivo2.bvh …
```

Importa cada BVH (escala a metros, eje +Y arriba) y exporta un GLB con la jerarquía y la acción.

## 3. Retargeting (`retarget.mjs`, `esqueleto.mjs`)

1. **Análisis de esqueletos**: identifica huesos por nombre (convención Unreal/Marvel Rivals con sufijos numéricos, Rigify `DEF-*` de UAL1, MotionBuilder/CMU) y los lleva a nombres canónicos (pelvis, columna, cuello, cabeza, clavícula, brazo, antebrazo, mano, muslo, pantorrilla, pie, punta, dedos).
2. **Pose de referencia**: modelos con clips → reposo de los nodos; modelos sin clips → pose de *bind* (`IBM⁻¹`), porque el reposo de los nodos viene corrupto en varios GLB (Spider-Man medía 30 m). Se reparan huesos sin peso con matriz de bind por defecto (neck_01/neck_02 de Spider-Man) y se **normaliza el reposo** del modelo a la pose de bind.
3. **Mapeo**: por nombre canónico; cadenas de columna/cuello de distinta longitud se reparten proporcionalmente.
4. **Corrección T ↔ A y orientación**: `F` alinea la base (derecha/arriba/adelante) de la fuente con la del destino; `A_b` es la rotación mínima entre la dirección del hueso destino y la del hueso fuente en sus poses de referencia. `Q_dest(t) = F·Q_src(t)·Q_src_ref⁻¹·F⁻¹·A_b·Q_dest_ref`.
5. **Escala**: la traslación de la pelvis se escala por la relación de alturas de pelvis.
6. **Apoyo / pies**: cada frame se ajusta la pelvis para que la separación pie-suelo sea la de la fuente (escalada). Con `pies: true`, en los contactos detectados en la fuente se fija el pie con IK analítica de dos huesos (anti-deslizamiento).
7. **Root motion**: `enSitio` elimina la deriva horizontal lineal de la pelvis y registra la velocidad natural del ciclo (la simulación mueve al personaje).
8. **Mocap largo**: `auto: s` busca la ventana de `s` segundos con más energía angular de extremidades (extrae el golpe o la acrobacia de una toma larga).

## 4. Animaciones originales (`originales.mjs`, `originales-def.mjs`)

Poses clave interpoladas (Catmull-Rom en trayectorias de manos, suavizado en ángulos) sobre la pose base del propio personaje, resueltas con IK de dos huesos (brazos y piernas), rotación de raíz/torso/cabeza y pies plantados. Las direcciones laterales/diagonales/atrás se derivan del ciclo hacia adelante girando el tren inferior y contrarrotando el torso.

## 5. Construcción y exportación

```
node herramientas/retarget/construir-biblioteca.mjs <id> [salida.glb]   # una biblioteca
bash herramientas/retarget/construir-todas.sh                           # los 10 no jugables → public/modelos/roster/
bash herramientas/retarget/construir-jugables.sh                        # Venom/Hulk/Magneto → *-completo.glb y GLB de partida
node herramientas/retarget/informe.mjs                                  # docs/ANIMACIONES-ROSTER.md
```

Las nuevas animaciones se llaman `MMC_<ranura>` y llevan en `extras.mmc` su origen, tipo y frames. Se escribe un manifiesto por personaje (`datos-dev/bibliotecas/<id>.json` y `public/animaciones/<id>.json`). La optimización (`optimizar-personaje.mjs --rapido`) comprime con meshopt; `filtrar-clips.mjs` genera el GLB de partida solo con los clips que usa el juego.

## 6. Verificación visual

- `contactos.html?modelo=…&clips=a|b|c&n=6` + `tools/contactos.py`: hojas de contactos (N fotogramas por clip, pelvis mín./máx., deriva).
- **Animation Studio** (`studio.html`): 13 personajes, todas las animaciones agrupadas (universales/exclusivas/originales del modelo), reproducir/pausar/repetir, velocidad, cuadro a cuadro, esqueleto, comparar (mismo u otro personaje), probar transiciones con fundido, detectar deformaciones (estiramiento de huesos > 15 %, pelvis bajo el suelo), faltantes y marcas de fotograma de impacto (exportables a JSON).

## Correcciones tras la revisión visual (hojas de contactos de los 10 personajes)

- **Clips CMU**: la conversión BVH→GLB añade una pose T al inicio de cada toma. Ahora se usa ese frame como pose de referencia de la fuente (`referenciaFuente: "frame0"`) y la búsqueda automática de ventana ignora el primer 0,6 s. Antes, las acrobacias de Black Panther, Spider-Man y Daredevil flotaban hasta 2 m sobre el suelo o se salían de cuadro.
- **Huesos secundarios** (martillo, faldones, accesorios) de modelos con clips propios: su reposo se toma del primer frame del Idle nativo. Así, en los clips nuevos el martillo de Thor queda en la mano.
- **Plantilla universal**:
  - `golpeFuerte` es un tambaleo original sin caída.
  - `derribo` usa Hit_Knockback (UAL2, CC0).
  - `esquiva_F` usa un impulso corto original; el Roll atravesaba el suelo en modelos voluminosos.
- **Herramienta de revisión**: las hojas usan material de doble cara. Con una sola cara, la capa de Strange vista de canto parecía una varilla.
