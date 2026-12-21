# MARVEL MULTIVERSE CLASH 0.5 — Power Awakening

Respaldo de la 0.4.1: etiqueta git `v0.4.1` y `respaldo-v0.4.1.tgz` (incluye los originales).

## Personajes jugables

- **Venom completo**: kit nuevo según el documento (tentáculo que atrae, salto depredador, red que atrapa, coraza de biomasa, expansión simbionte, presa de tentáculos a media distancia), recurso **biomasa**, regeneración limitada, balanceo con cuerda real, adherencia y escalada de paredes compatibles, combos terrestres y aéreos, resistencia elevada. Se conservan las reacciones al daño corregidas en 0.4 (no desaparece).
- **Hulk** (nuevo, `hulk__marvel_rivals.glb`, 173 clips analizados): cadena de 4 puñetazos con animaciones distintas, aplauso sónico (onda en cono), salto sísmico a la mira, embestida con armadura, **agarre sincronizado** (levantar sobre la cabeza y lanzar a la mira, ajustado a la altura de cada rival), furia gamma + impacto sísmico; barra de **furia** que aumenta la fuerza, resistencia al aturdimiento, peso e inercia, saltos enormes y aterrizajes con temblor, rompe objetos.
- **Magneto** (nuevo, `magneto__marvel_rivals.glb`, 88 clips): fragmentos guiados con la mira, núcleo forjado con carga (o arroja objetos), atracción de objetos metálicos reales, campo magnético que absorbe proyectiles, polaridad atracción/repulsión, definitivo con estructura flotante sobre zona marcada; recurso **magnetismo**, **levitación/vuelo continuo**, barreras, control del espacio.

Detalle completo: `docs/HABILIDADES-0.5.md`. Clips usados: `docs/ANIMACIONES-USADAS.md`.

## Motor

- **Recursos por personaje** (`src/juego/mecanicas/recursos.js`): biomasa, furia, magnetismo; costos por habilidad (`costoRecurso`), multiplicadores de daño, reducción por coraza/campo, armadura de habilidad y resistencia a la interrupción.
- **Sistema aéreo reutilizable**: modos `salto` (Hulk: saltos físicos, aterrizaje pesado), `balanceo` (Venom: cuerda con restricción de longitud), `levitacion` (Magneto: despegue, ascenso, descenso, hover, desplazamiento, aceleración, dashes que se recargan), `propulsion` (Iron Man, sin cambios). Interrupción del vuelo con golpes fuertes. Listo para Iron Man, Thor, Human Torch, Doctor Strange y Ultron (todos tienen ya clips de vuelo en su biblioteca).
- **Agarres sincronizados**: el atacante pasa a una secuencia con claves de sujeción por frame; la víctima sigue el punto de agarre (ajustado a su altura) y se suelta con un golpe de lanzamiento o azote.
- **Golpes de segmento** (tentáculos): cadena de esferas que crece desde el pecho en la dirección del ataque; el render dibuja exactamente esos puntos.
- **Ondas expansivas** (anillos que golpean una vez por víctima; opcionalmente en cono; las de suelo se esquivan saltando), **zonas retardadas**, **efectos de estado** (atrapado, lento, coraza, campo, furia gamma, sin vuelo).
- **Objetos dinámicos** con propiedades metallic/magnetic/mass/destructible/throwable y física propia (gravedad, rebote, fricción, rotación, colisión con escenario, entre objetos y con luchadores, daño por impacto según masa y velocidad, destrucción y reaparición, explosión del tanque de gas).
- **Proyectiles guiados con la mira**, absorción por campo, choque con objetos.
- **Anti-infinitos**: límite de golpes y de lanzadores por combo, penalización por repetir el mismo ataque. Cancelaciones y buffer como en 0.4, más cadenas de proyectiles sin conectar y ataques cargados (clic derecho mantenido).
- Pausa de súper limitada (definitivos sin golpe propio no congelan la escena entera).

## Interfaz

- **Pantalla de selección** construida desde el roster: modelos 3D animados (solo se cargan los elegidos), roles, estadísticas, habilidades con teclas, jugador y CPU independientes, espejos permitidos, vista previa de los 10 personajes con biblioteca de animación.
- **HUD**: barra del recurso propio (biomasa / furia gamma / magnetismo + polaridad), levitación, vida recuperable de Venom (gris), costo de recurso por habilidad, botón G, descripción de cada habilidad al pasar el ratón. Pausa → "Cambiar personajes".

## Efectos y sonido

- Venom: tentáculos orgánicos instanciados (coinciden con la hitbox), tentáculo de balanceo y de presa, onda simbionte oscura, brillo de coraza.
- Hulk: polvo, **grietas temporales** (texturas procedurales propias), ondas sísmicas y sónicas, resplandor gamma, temblor de cámara y hitstop por golpe pesado, reacción del entorno (objetos empujados y rotos).
- Magneto: cáscara de campo magnético (shader fresnel con líneas), líneas de fuerza hacia los objetos controlados, objetos que brillan bajo control, marca pulsante de la zona del definitivo, estelas metálicas.
- **Sonido original y procedural** (Web Audio): golpes, golpes pesados, sismo, aplauso, metal, tentáculo, magnetismo, rotura, madera, rugido. No se usa ningún audio de películas o juegos.

## IA

Estrategias por personaje con la lista de habilidades de cada uno (rango, probabilidad, condiciones: rival bloqueando, vida baja, sin objetos, amenaza), respetando enfriamientos, recursos y tiempos de reacción: Venom se acerca con tentáculos, agarres y balanceo; Hulk presiona, aprovecha la armadura y agarra a quien bloquea; Magneto mantiene distancia, levita sobre los cuerpo a cuerpo, arroja objetos y se defiende con el campo.

## Pipeline de animación de los 13

Ver `docs/PIPELINE-ANIMACION.md` y `docs/ANIMACIONES-ROSTER.md`. Retargeting entre esqueletos (UAL1/UAL2 CC0, mocap CMU convertido con Blender, clips del propio juego), direcciones derivadas y animaciones originales por poses clave + IK. Los 13 personajes tienen todas las ranuras universales y sus exclusivas. **Animation Studio** (`studio.html`).

## Herramientas nuevas

`contactos.html` + `tools/contactos.py` (hojas de contactos), `herramientas/medir-impactos.mjs`, `herramientas/retarget/*`, `herramientas/blender/bvh_a_glb.py`, `herramientas/listar-animaciones-usadas.mjs`, modo demostración `?combate&cpu2&jugador=…&rival=…`.

## Pruebas

62 pruebas automáticas (42 anteriores + 20 nuevas: furia, agarres entre tamaños, armadura, salto sísmico, golpes terrestres contra aéreos, tentáculo, red, coraza, regeneración, balanceo/pared, levitación, objetos metálicos, campo, polaridad, definitivo de Magneto, destrucción/reaparición, anti-infinitos, determinismo/rollback, **las 9 combinaciones** CPU vs CPU, reinicio). Verificación en navegador de las 9 combinaciones con modelos reales: 0 errores de consola, 0 clips faltantes, 0 poses inválidas.
