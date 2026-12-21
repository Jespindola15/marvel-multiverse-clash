# Habilidades de Venom, Hulk y Magneto (0.5)

Controles por defecto (remapeables en Pausa → Controles): **clic izquierdo** básico · **clic derecho** secundario (mantener = carga) · **Q** ofensiva · **E** táctica · **F** exclusiva · **R** definitivo (100 de energía) · **G** agarre · **Shift** esquiva/dash · **Espacio** salto (en el aire: recurso aéreo propio) · **Ctrl** descender · **C** bloquear (a tiempo: contraataque).

Los tiempos están en frames a 60 Hz. Los instantes de impacto se midieron con `herramientas/medir-impactos.mjs` (pico de velocidad de manos/pies) y se revisaron en hojas de contactos (`shots/clips/*`).

## VENOM — Simbionte (asaltante)

Vida 2000 · recurso **biomasa** (se regenera sola y al golpear; la consumen la coraza y la regeneración limitada) · resistencia elevada (menos hitstun).

| Botón | Habilidad | Clip | Efecto |
|---|---|---|---|
| Clic izq. | Zarpazo → Garra extendida → Ráfaga simbionte | 103511_Attack01/02/03 | Cadena de 3; el último golpe **lanza** (Espacio = persecución aérea) |
| Clic der. | Tentáculo atrapador | 103521_Tentacles_01 | Tentáculo direccional (6,8 m, sigue la mira en 3D) que **atrae** al rival; cooldown 70 |
| Q | Salto depredador | Descent_Start/Loop → Descent_End | Salto balístico al punto apuntado + impacto descendente con onda simbionte; 12 biomasa; cd 420 |
| E | Red de tentáculos | 103541_Shackle | Abanico de 3 tentáculos: **atrapa** 80 f (sin moverse/esquivar/saltar) y ralentiza 160 f; 18 biomasa; cd 540 |
| F | Coraza simbionte | 103581_Symbiote | 420 f de coraza: mitad de daño y armadura contra golpes ligeros; **drena biomasa**; 30 biomasa; cd 720 |
| R | Expansión simbionte | Devouring Start/Loop/Appear | Se hunde (invulnerable), avanza, emerge con 8 tentáculos radiales y **onda final** |
| G | Presa de tentáculos | Tentacles_02 | Agarre a media distancia (3,8 m, también aéreo): levanta y **azota** contra el suelo; cd 360 |
| Aire clic izq./der. | Tentáculo aéreo, Garra aérea / Caída frenética | | Combo aéreo y **ataque descendente** que derriba |

Mecánicas exclusivas: **balanceo** con tentáculo (Espacio con los saltos agotados, cuerda real con restricción de longitud, 2 por salto) · **paredes**: empujar contra la caseta, el tanque o la chimenea para adherirse; trepar empujando, saltar para impulsarse, coronar arriba · **regeneración limitada**: recupera solo el 35 % del daño recibido (barra gris) tras 2,5 s sin recibir golpes, gastando biomasa.

Ruta de combo: `Clic der. (atrae) → Izq. Izq. Izq. (lanza) → Espacio → Izq. Izq. → Der. (descendente)`.

## HULK — Furia Gamma (vanguardia)

Vida 2250 · recurso **furia** (sube al golpear y al recibir daño, decae fuera de combate) · daño ×(1 + 0,4·furia) · furia ≥ 50: la cadena de puñetazos no se interrumpe con golpes ligeros · aturdimientos a la mitad · menos hitstun · mucho peso e inercia · saltos altos y aterrizajes pesados (temblor) · rompe objetos (×2,5).

| Botón | Habilidad | Clip | Efecto |
|---|---|---|---|
| Clic izq. | Puño gamma → Revés → Gancho → Mazazo gamma | 101211_Punch_01–04 | Golpes lentos y pesados (hitstop 8–13, temblor); el 4.º tiene armadura y lanza |
| Clic der. | Aplauso sónico | 101221_GammaLightning | Onda en cono de 7,5 m (alcanza a voladores bajos), empuja y rompe objetos; cd 100 |
| Q | Salto sísmico | 101291_Jump_Attack_Start/Float → Recovery | Salto balístico de hasta 18 m al punto apuntado, armadura en el aire, golpe + **onda sísmica** (solo al que está en el suelo) y grietas; cd 480 |
| E | Embestida imparable | 101197_Run | Carga de 40 f con armadura contra golpes ligeros; arrastra objetos; cd 420 |
| F | Agarre gamma | 101281_Pickup_Large → 101282_Throw_Large | **Agarre sincronizado**: toma al rival, lo levanta sobre la cabeza (la víctima sigue el punto de sujeción, ajustado a su altura) y lo arroja hacia la mira; cd 480 |
| R | Furia gamma: Hulk aplasta | 101231_GammaShield_T → 101241_GammaCage_Release | 12 s de furia gamma (+25 % daño, +15 % velocidad, armadura, furia llena) + impacto sísmico de 10,5 m |
| Aire izq./der. | Puño aéreo / Caída sísmica | | Remate descendente con onda al aterrizar |

Ruta de combo: `Izq. ×3 → E (embestida)` · `Izq. ×4 (lanza) → Q` · agarre contra rivales que bloquean.

## MAGNETO — Dominio magnético (controlador)

Vida 1800 · recurso **magnetismo** (se regenera rápido; más lento en vuelo; el campo lo recarga al absorber proyectiles) · **levitación**: segundo salto en el aire para volar, Espacio sube, Ctrl baja, Shift (mantener) acelera, dashes aéreos que se recargan · los golpes fuertes interrumpen el vuelo.

| Botón | Habilidad | Clip | Efecto |
|---|---|---|---|
| Clic izq. | Fragmentos → Esquirlas → Lanza de acero | 103773_Attack01/02/03 | Proyectiles metálicos **guiados con la mira** (también con lock-on); la cadena sigue aunque fallen |
| Clic der. | Núcleo forjado | Manipulation_Start/Loop → Projectile | Forma un núcleo de metal (objeto físico real); **mantener = carga** (más masa, velocidad y daño); lo arroja a la mira. Si sostiene objetos, arroja el más pesado; 18 magnetismo; cd 90 |
| Q | Atracción magnética | Manipulation_Start/End | Toma hasta 3 objetos **metálicos** del escenario (bidones, vigas, placas, tanque); orbitan y golpean al pasar; sin metal cerca arranca placas del techo; 22; cd 360 |
| E | Campo magnético | 103741_Shield | 300 f: absorbe proyectiles (+magnetismo), daño ×0,6 cuerpo a cuerpo y armadura ligera; repele al activarse; 28; cd 600 |
| F | Inversión de polaridad | 103711_Control_One | Pulso de 10 m: **atrae** (al rival y al metal) o **repele** (lanza y convierte el metal en proyectiles); alterna en cada uso; entidades metálicas ×1,6; 14; cd 300 |
| G | Repulsión cercana | 103771_MeleeAttack | Golpe que aleja a los cuerpo a cuerpo; cd 240 |
| R | Juicio de hierro | Meteorite_Start/Loop/Release | Marca la zona apuntada, eleva todo el metal + 5 vigas arrancadas formando una estructura flotante y la deja caer (zona de 4,8 m, 300 de daño) |

Ruta de combo: `Q (objetos) → F (atraer) → Izq. Izq. → Der. (arroja un objeto)` · `F (repeler) → despegue → Izq. desde el aire`.

## Objetos del escenario

| Tipo | metallic | magnetic | mass | destructible | throwable |
|---|---|---|---|---|---|
| Bidón metálico | sí | sí | 28 kg | sí (140) | sí |
| Viga de acero | sí | sí | 140 kg | no | sí |
| Placa de chapa | sí | sí | 35 kg | sí (110) | sí |
| Tanque de gas | sí | sí | 60 kg | sí (90, **explota**) | sí |
| Caja de madera | no | no | 30 kg | sí (70) | sí |
| Núcleo forjado | sí | sí | 90 kg | no (se disuelve) | sí |

Física propia a 60 Hz: gravedad, rebote con restitución, fricción, rotación, choque contra el escenario, entre objetos y con los luchadores (bloquean el paso; si vienen rápidos del otro equipo, golpean con daño proporcional a masa y velocidad). Los destruidos reaparecen a los 10 s.

## Reglas generales nuevas

- **Anti-infinitos**: el combo se rompe a los 18 golpes o al 4.º lanzador (la víctima cae y se levanta invulnerable); repetir el mismo ataque más de 2 veces en un combo reduce su hitstun a la mitad; escalado de daño y decaimiento de hitstun como en 0.4.
- **Cancelaciones**: tras conectar (`siguiente` y `cancelaEn` por ataque), a esquiva durante la recuperación, y cadenas de proyectiles sin conectar (Magneto).
- **Buffer de entrada** de 8 frames; los ataques cargados leen el botón mantenido.
