# VFX 0.6: biblioteca de efectos, rayos, fuego y postproceso

## Effekseer frente a three.quarks (evaluación por separado)

| Criterio | Effekseer (EffekseerForWeb) | three.quarks |
|---|---|---|
| Licencia | MIT | MIT |
| Instalación | No está en npm. Hay que copiar `effekseer.min.js` y `effekseer.wasm` a mano (unos 2 MB). | npm, ESM, unos 200 KB minificado |
| Integración con three.js | Runtime WASM que dibuja con su propio estado de WebGL sobre el mismo contexto. Hay que llamar a `renderer.resetState()` antes y después, pasarle las matrices de cámara a mano y ordenar a mano la profundidad con el resto de la escena. | Objetos nativos de three.js (`BatchedRenderer` es una malla de la escena). Respeta profundidad, niebla, orden y postproceso sin trabajo extra. |
| Contenido | Efectos `.efkefc`/`.efk` creados en Effekseer Tool (escritorio). No hay una biblioteca CC0 lista que encaje con este estilo. | Se configura por código o JSON. Usa directamente las texturas y flipbooks CC0 descargados. |
| Rendimiento | Bueno, pero cada efecto es una llamada al runtime | Agrupa por material: todos los sistemas que comparten textura se dibujan en una llamada |
| Sincronía con la simulación | Hay que reproducir el efecto en el momento del evento; el tiempo lo maneja el runtime | `update(dt)` manual: en el Power Lab avanza solo con los pasos de simulación (cuadro a cuadro) |

**Elección: three.quarks.** Effekseer no se añadió para no tener dos motores de partículas
redundantes.

## Biblioteca (`src/juego/vfx/biblioteca.js`)

- Un único `BatchedRenderer`. Cada preset reutiliza un grupo de hasta 6 sistemas: disparar un
  efecto consiste en mover el emisor, aplicarle el tinte y reiniciarlo, sin crear objetos en
  combate.
- `precargar()` crea un sistema de cada preset que usan los personajes de la partida. Así los
  shaders no se compilan la primera vez que alguien golpea.
- 28 presets:
  - partículas: chispas estiradas por velocidad, humo, polvo de suelo, magia con frenado,
    llamaradas;
  - sprites: cortes, fogonazos, estrellas;
  - flipbooks: explosión, humo de explosión, fuego, golpe, golpe grande, anillo eléctrico,
    vórtice, onda púrpura, anillo de fuego, estallido y carga.
- **Emisores continuos** (`continuo()`): uno por cada zona activa.
  - El anillo de fuego de Torch emite llamas en flipbook sobre un donut del radio real de la
    zona.
  - Las zonas de combustión emiten sobre un círculo.
  - Cuando la zona desaparece, el emisor deja de emitir y sus llamas terminan su vida
    normalmente.
- **Calidad.**
  - Baja: 50 % de partículas, sin fuego volumétrico ni postproceso.
  - Media: 80 % de partículas.
  - Alta: 100 % de partículas.

### Texturas (`herramientas/importar-vfx.py`)

- Fuente: Brackeys VFX Bundle (CC0), que reúne texturas de Kenney, RPicster, Thomas Iché y
  CodeManu. El paquete original está en `assets-fuente/vfx/`.
- 22 sprites a 256 px en WebP con alfa, y 12 hojas animadas.
- Las hojas se reempaquetan:
  - se descartan las celdas vacías (algunas hojas de 6×5 solo tienen 11 cuadros);
  - todos los cuadros se recortan con la misma caja, la que contiene el contenido;
  - los cuadros se rearman en una rejilla de 4×4 u 8×8 a 128 px por cuadro.
- Los cuadros reales de cada hoja se registran en `src/juego/vfx/hojas.js`. Total en
  `public/vfx`: 2,6 MB.

## Impacto propio de cada personaje

Los 13 personajes tienen combinaciones distintas; un test verifica que ninguna se repite.

| Personaje | Golpe | Golpe fuerte |
|---|---|---|
| Venom | biomasa negra salpicada con gravedad + golpe | golpe grande + biomasa |
| Spider-Man | golpe + nube de telaraña | golpe grande + chispas rojas |
| Hulk | golpe grande verde + polvo en el suelo | + humo |
| Thor | anillo eléctrico + arcos | + polvo |
| Iron Man | destello cian + chispas | estallido + chispas doradas |
| Doctor Strange | partículas místicas + sello | estallido naranja + magia |
| Wolverine | corte de adamantium + chispas de metal | doble corte |
| Deadpool | doble tajo de katana + chispas rojas; balas con chispas propias | tajos + golpe |
| Daredevil | golpe rojo + estrellas | golpe grande + estrellas |
| Black Panther | corte violeta + chispas cinéticas | onda púrpura |
| Magneto | remolino magnético + chispas | estallido magenta |
| Human Torch | llamarada + fuego en flipbook | anillo de fuego + fuego + llamaradas |
| Ultron | destello rojo + chispas | estallido rojo |

Además, cada evento de poder tiene su efecto:

- **Misiles y drones:** explosión en flipbook, humo y escombros.
- **Bola de fuego:** fuego y llamaradas.
- **Repulsor:** destello.
- **Proyectiles místicos:** magia.
- **Bola de telaraña:** nube.
- **Disparos:** fogonazo en la boca del arma (Deadpool) y destello en el emisor (Iron Man/Ultron).
- **Portal de Strange:** vórtice al cruzarlo.
- **Contraataques:** onda (Black Panther) o estrellas (Daredevil).
- **Ondas:** sísmica con polvo y humo, eléctrica, magnética, disruptiva y supernova.
- **Objetos destruidos:** polvo y humo.
- **Esquiva perfecta:** estrella.

El comic-burst y las chispas genéricas de la 0.5 se apagan cuando el atacante tiene paleta
propia. Solo queda el estallido de cómic de la dirección de arte.

## Rayos de Thor: LightningStrike

- Fuente: yomboprime/lightning_strike_demo, MIT. Se portó a un módulo ES6 y a la API actual
  de three.js (`setAttribute`, `setUsage`, `MathUtils`). Está en
  `src/juego/vfx/externos/LightningStrike.js`.
- Cada rayo del cielo (Rayo celestial y Tormenta divina) es una geometría con tronco y ramas
  recursivas, que se propaga en unos 40 ms y se desvanece en el resto de los 0,34 s.
- Se reutilizan 2 geometrías y un halo azul aditivo.
- El rayo cae exactamente en el `zonaImpacto` de la simulación, junto con el anillo eléctrico,
  los arcos, el polvo, la marca en el suelo y un destello de luz.

## Fuego volumétrico de Human Torch: THREE.Fire

- Fuente: mattatz/THREE.Fire, MIT, que hace raymarching de ruido 3D dentro de una caja. Se
  portó a clase ES6 en `src/juego/vfx/externos/Fire.js`.
- Se usa como columna de fuego en el centro de las zonas de combustión. Hay 4 en el pool:
  - 20 iteraciones en calidad alta;
  - 12 en media;
  - ninguna en baja.
- Para el anillo de fuego se descartó: en una caja de 6 m tapaba la escena. El anillo usa
  emisores en flipbook y la pared con shader propio, al 50 % de opacidad.

## Postproceso: pmndrs/postprocessing (`src/juego/vfx/postproceso.js`)

- Un solo `EffectPass` combina todo en un shader de pantalla:
  - bloom con mipmap blur y umbral alto (0,92), para que solo brillen los emisivos (rayos,
    repulsores, fuego, magia), no el escenario;
  - tono ACES Filmic, que se pasó del renderer al composer con la misma exposición;
  - SMAA en calidad alta;
  - **distorsión por calor:** hay hasta 2 fuentes por frame, Human Torch (más intensa en
    combustión) y las zonas o anillos de fuego. Se proyectan a pantalla y desplazan las UV con
    ruido animado, más fuerte por encima de la fuente. Sin fuentes, no tiene efecto.
- Buffers en HalfFloat.
- En calidad baja se renderiza directo, como en la 0.5.

## Rendimiento (comparación con la 0.5, misma vista de combate Hulk contra Venom)

Medido con `renderer.info` en Chrome con SwiftShader (sin GPU en este entorno):

| Calidad | Versión | Draw calls | Triángulos | Texturas | Geometrías |
|---|---|---|---|---|---|
| baja | 0.5 | 198 | 533 k | 111 | 95 |
| baja | 0.6 | 221 | 561 k | 138 | 142 |
| media | 0.5 | 203 | 535 k | 111 | 95 |
| media | 0.6 | 225 | 907 k | 162 | 144 |
| alta | 0.5 | 268 | 773 k | 112 | 92 |
| alta | 0.6 | 311* | 1,49 M* | 171 | 143 |

\* Medido antes de corregir la fusión de piezas cuantizadas. En alta la medición posterior no
terminó dentro del tiempo límite del renderizado por software.

- **Fusión estática.** Sin `fusionarEstatico()` la 0.6 llegaba a 612 draw calls en calidad media; con la fusión baja a 225. Ahora las
  estructuras, la decoración y los edificios del kit se fusionan por material.
- **Triángulos.** El aumento viene de los edificios modulares del kit Quaternius, unos 45 k
  cada uno. En calidad baja no se cargan y vuelven las cajas PBR.
- **Sombras.** Los edificios vecinos no proyectan sombra: están por debajo de la azotea.

SwiftShader no sirve para medir FPS reales. En la RTX 3050 hay que usar **Pausa → MEDIR
RENDIMIENTO**. Como referencia, 230–310 draw calls y menos de 1,5 M de triángulos entran con
holgura en el presupuesto de una GPU de esa gama a 1080p/60.
