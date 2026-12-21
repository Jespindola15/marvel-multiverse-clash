# 0.6: Signature Powers, Full Roster & World Expansion

## Resumen

- **Roster completo:** los 13 personajes son jugables. A Venom, Hulk y Magneto se suman Iron Man,
  Spider-Man, Thor, Human Torch, Black Panther, Wolverine, Doctor Strange, Deadpool, Daredevil
  y Ultron. Los kits completos están en `docs/HABILIDADES-0.6.md`.
- **Motor de poderes:** los poderes son entidades 3D reales. Nacen en sockets de los huesos,
  siguen trayectorias, colisionan, hacen daño sincronizado con el golpe e interactúan con el
  rival y el escenario. Todo se guarda en el rollback.
- **Escenario:** el área útil de la azotea creció ×1,78. Hay azoteas conectadas a distintas
  alturas, pasarela, torre, depósito, barreras destructibles y la ciudad del kit Quaternius
  alrededor.
- **VFX:** biblioteca three.quarks con texturas CC0, paleta de impacto propia para cada
  personaje, rayos LightningStrike, fuego volumétrico y postproceso (bloom, ACES, SMAA). Detalle
  en `docs/VFX-0.6.md`.
- **Power Lab** (`?lab`): cualquiera de los 13 contra cualquier rival, habilidades cuadro a
  cuadro, hitboxes, trayectorias, sockets y cámara libre.
- **Revisión artística:** cada segmento de ataque tiene su ritmo (anticipación, impacto y
  retención), y cada personaje un estilo de movimiento propio (inclinación, alabeo, brazos en
  vuelo, aterrizaje), además de capas con resortes.

## Motor de poderes

### Sockets

`src/datos/generado/sockets.js` muestrea los huesos de cada clip de ataque a 30 Hz. Las
posiciones están normalizadas por la altura del modelo, con la pelvis como ancla. La simulación y
el render usan la misma escala. Las puntas de arma (katanas, bastones) son sockets virtuales.

### Entidades (`src/juego/poderes/entidades.js`)

| Tipo | Uso |
|---|---|
| Cuerdas | Telarañas, tentáculos, cable de Daredevil y ataduras de Strange. Estados extender, unida y retraer; efectos atraer, atrapar, zip, sujetar y tirar. |
| Armas lanzadas | Mjolnir y el bastón de Daredevil. Estados vuelo, impacto y retorno, con rebotes; vuelven buscando la mano. |
| Drones | Los de Ultron y las torretas de Iron Man, con vida, objetivo, cadencia y duración. |
| Portales | Con entrada y salida. |
| Áreas | Fuego, anillo de fuego, estela, tormenta con rayos y dimensión. |
| Haces | Por raycast. |
| Escudos | Con vida propia. |

También hay ventanas de contraataque, descarga cinética y regeneración genérica.

### Estados de interacción

Hay ocho estados: agarrado, atrapado (sin caminar), suspendido, arrastrado, lanzado,
inmovilizado, repelido y derribado.

### Colisiones de golpe

- Esferas ancladas a hueso o arma.
- Barridos entre frames para garras y espadas.
- `ajustarImpactos` lleva cada golpe a la extensión máxima del clip. Si la pose no llega
  adelante, usa una esfera frontal; son 12 avisos, listados en HABILIDADES-0.6.

## Recursos externos integrados (en esta etapa)

Todos los recursos usados son CC0, MIT o Zlib. El registro completo está en
`docs/LICENCIAS-RECURSOS.md`.

- **Quaternius Downtown City MegaKit** (CC0) → `ciudad_downtown.glb` (4,5 MB, KTX2 y meshopt).
  - Tres edificios modulares coronan los vecinos más bajos, con techo de grava, tanque de agua
    y equipos de aire.
  - Las ventanas con interior falso se iluminan levemente.
  - Cornisas de ladrillo o metal en la torre, la terraza y la pasarela, más ventanas en la torre
    y macetas en la terraza.
  - Importador: `herramientas/importar-ciudad.mjs`.
- **CC0 City Environment Pack** (3dmodelscc0) → `props_cc0.glb` (2,2 MB).
  - Se convirtió de FBX a glTF y se le asignaron las texturas PBR: la normal se pasó de DirectX
    a OpenGL y la oclusión, la rugosidad y el metal se empaquetaron en un ORM.
  - La barrera New Jersey destructible usa ahora este modelo, con el mismo volumen físico.
  - Tanques de agua neoyorquinos y equipos de aire en los techos vecinos.
  - Contenedor y conos junto al parapeto.
  - Importador: `herramientas/importar-props-cc0.mjs`.
- **Brackeys VFX Bundle** (CC0) → `public/vfx` (2,6 MB). Importador:
  `herramientas/importar-vfx.py`.
- **three.quarks** (MIT), **postprocessing** (Zlib), **LightningStrike** (MIT) y **THREE.Fire**
  (MIT).

## Correcciones de esta etapa

- **Human Torch:** la cara, los ojos y el pelo no se dibujaban. El GLB referencia un canal UV
  inexistente (`texCoord 4`) y el shader fallaba. `PersonajeGLB` ahora reasigna esos mapas al
  canal 0.
- **Pantalla de carga:** podía quedar colgada en «227/226» cuando dos componentes compartían una
  descarga. Ahora los modelos del escenario se cargan una sola vez (`cargarModeloEscenario`), con
  caché.
- **Draw calls:** la fusión estática por material bajó la 0.6 de 612 a 225 draw calls (calidad
  media). La fusión pasa a Float32 los atributos cuantizados de meshopt antes de transformarlos
  e invierte el orden de los vértices en las piezas espejadas.

## Pruebas

- `npm test`: 86 tests en verde, entre ellos los 62 de la 0.5, los 20 del motor de poderes y
  4 nuevos de VFX y recursos:
  - paleta única por personaje;
  - texturas y cuadros presentes;
  - el rayo se propaga y se extingue;
  - GLB y licencias registradas.
- **Humo:** todas las habilidades de los 13 se ejecutan sin errores ni valores inválidos.
- **Navegador:**
  - Power Lab cuadro a cuadro con captura de impactos de los 13;
  - partida en tiempo real CPU contra CPU (Thor contra Torch) sin errores de consola;
  - vistas del escenario con cámara libre.

## Precarga completa (0.6.1)

- **Pantalla de precarga.** Antes de la selección, `src/componentes/Precarga.jsx` descarga todo
  el juego: los 13 personajes, el escenario, la ciudad y los VFX. Muestra una barra con MB y
  cantidad de archivos.
  - La lista sale de un manifiesto que se genera en el build (plugin `mmc-precarga` en
    `vite.config.js`), más los modelos de los 13 personajes del roster.
  - Los archivos quedan en la caché HTTP del navegador, así que la selección y el combate ya no
    esperan descargas.
- **Archivos faltantes.** Si falta alguno (por ejemplo, en un despliegue web sin
  `public/modelos/roster/`, que está en `.gitignore`), se lista con su ruta en lugar de mostrar
  cápsulas grises sin explicación.
- **Pantalla de carga del combate.** Ahora lee el gestor de carga una vez por cuadro. Con los
  archivos ya en caché terminaban decenas de cargas a la vez y el estado de drei causaba el error
  de React «Maximum update depth exceeded».
- **Calidad alta.** La distorsión por calor ahora va en su propio pase: en un mismo shader con
  SMAA, postprocessing la rechazaba y el combate no arrancaba.
- **Selección.** La etiqueta de versión dice 0.6.
