 Particle system powered by three.quarks. https://quarks.art/
# Habilidades 0.6 — los 13 personajes

Generado desde los datos del juego (`src/datos/personajes/*.js`). Para cada personaje: botón, descripción, qué entidades/acciones físicas crea la habilidad inicial y su paleta VFX de impacto.

## VENOM

Rol: Asaltante · Vida 2000 · Recurso: biomasa

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Zarpazo | Garras y extremidades simbiontes (cadena de 3; el último golpe lanza). | 1 golpe(s) |
| Clic der. | Tentáculo atrapador | Tentáculo direccional: atrae al rival hacia Venom. | 1 golpe(s) |
| Q | Salto depredador | Salto depredador hacia la mira con impacto descendente. | saltoApuntado; 1 golpe(s) |
| E | Red de tentáculos | Abanico de tentáculos que atrapa y ralentiza. | 3 golpe(s) |
| F | Coraza simbionte | Coraza simbionte: mitad de daño y armadura (consume biomasa). | coraza |
| R (definitivo) | Expansión simbionte | Expansión simbionte: emerge bajo el rival con tentáculos y onda final. | onda:simbionte; 9 golpe(s) |

Impacto VFX propio: simbionte + golpe · golpe fuerte: golpeGrande + simbionte

## HULK

Rol: Vanguardia · Vida 2250 · Recurso: furia

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Puño gamma | Cadena de 4 puñetazos (el último con armadura y lanzamiento). | 1 golpe(s) |
| Clic der. | Aplauso sónico | Aplauso sónico: onda frontal que empuja y rompe objetos. | onda:sonica |
| Q | Salto sísmico | Salto sísmico hacia el punto apuntado; onda al caer. | saltoApuntado |
| E | Embestida imparable | Embestida con armadura contra golpes ligeros. | 1 golpe(s) |
| F | Agarre gamma | Agarre: levanta al rival y lo arroja hacia la mira. | 1 golpe(s) |
| R (definitivo) | Furia gamma: Hulk aplasta | Furia gamma (12 s más fuerte y resistente) + impacto sísmico. | furiaGamma; onda:sismicaGamma; 1 golpe(s) |

Impacto VFX propio: golpeGrande + polvo · golpe fuerte: golpeGrande + polvo + humoNegro

## MAGNETO

Rol: Controlador · Vida 1800 · Recurso: magnetismo · Vuelo: levitacion

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Fragmentos de metal | Fragmentos de metal guiados con la mira (cadena de 3). | proyectil metal; proyectil metal; proyectil metal |
| Clic der. | Núcleo forjado | Forma un núcleo de metal (mantener para cargar) y lo arroja; si sostiene objetos, arroja uno. | formarPieza; sostenerPieza; lanzarPieza |
| Q | Atracción magnética | Atrae hasta 3 objetos metálicos del escenario; quedan orbitando. | magnetoAtraer |
| E | Campo magnético | Campo magnético: absorbe proyectiles, reduce el daño y repele. | efecto:campo; onda:magnetica |
| F | Inversión de polaridad | Pulso de polaridad: atrae o repele al rival y al metal (alterna). | polaridad |
| R (definitivo) | Juicio de hierro | Juicio de hierro: estructura metálica flotante que cae sobre la zona marcada. | estructura; derribarEstructura |

Impacto VFX propio: remolino + chispasFinas · golpe fuerte: estallido + chispas

## SPIDER-MAN

Rol: Duelista · Vida 1800 · Recurso: telarana

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Jab arácnido | Jab, patada frontal y patada acrobática lanzadora; en el aire, combo de patadas. | 1 golpe(s) en hueso/arma |
| Clic der. | Tirón de telaraña | Tirón de telaraña desde la muñeca: arrastra al rival o a un objeto hasta vos. | cuerda:telarana:atraer (manoD) |
| Q | Web zip | Web zip: telaraña a la superficie o rival apuntado y lanzamiento conservando impulso. | cuerda:telarana:zip (manoD) |
| E | Telaraña inmovilizadora | Bola de telaraña: el rival queda pegado e inmovilizado. | proyectil telaranaBola (manoI) |
| F | Lanzamiento de telaraña | Engancha al rival con una telaraña y lo lanza por encima. | cuerda:telarana:sujetar (manoD) |
| R (definitivo) | Tormenta arácnida | Tormenta arácnida: ráfaga de telarañas y remate acrobático. | cuerda:telarana:zip (manoD); proyectil telaranaBola (manoD); proyectil telaranaBola (manoI); proyectil telaranaBola (manoD); proyectil telaranaBola (manoI); proyectil telaranaBola (manoD); proyectil telaranaBola (manoI); 1 golpe(s) |

Impacto VFX propio: golpe + tela · golpe fuerte: golpeGrande + chispasFinas

## IRON MAN

Rol: Artillero aéreo · Vida 1750 · Recurso: reactor · Vuelo: propulsores

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Repulsor derecho | Repulsores alternando palmas (desde la palma que dispara); 3.º golpe: puño propulsado. | proyectil repulsor (manoD) |
| Clic der. | Unibeam | Unibeam: rayo continuo desde el reactor del pecho que sigue la mira. | haz:unibeam (pecho) |
| Q | Andanada de misiles | Andanada de 6 misiles con arco, guiado leve y explosión de área. | proyectil misil (canonD); proyectil misil (canonI); proyectil misil (canonD); proyectil misil (canonI); proyectil misil (canonD); proyectil misil (canonI) |
| E | Escudo nanotecnológico | Escudo nanotecnológico frontal (absorbe golpes y proyectiles). | escudo:nano |
| F | Armamento desplegable | Armamento desplegable: dos torretas autónomas que disparan al rival. | drones:torreta (pecho) |
| R (definitivo) | Sobrecarga del reactor | Sobrecarga del reactor: tres haces (pecho y palmas). | haz:unibeamMax (pecho); haz:repulsorMax (manoD); haz:repulsorMax (manoI) |

Impacto VFX propio: destello + chispas · golpe fuerte: estallido + chispas

## THOR

Rol: Vanguardia · Vida 2000 · Recurso: trueno · Vuelo: mjolnir

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Golpe de Mjolnir | Combo de Mjolnir (eléctrico); sin martillo, puños del trueno. | 1 golpe(s) en hueso/arma |
| Clic der. | Golpe de trueno | Martillazo al suelo: onda eléctrica + rayo sobre el impacto. | onda:electrica; rayoCielo; 1 golpe(s) en hueso/arma |
| Q | Lanzamiento de Mjolnir | Lanza Mjolnir (vuela, impacta y vuelve); si está fuera, lo llama. | lanzarArma:mjolnir (martillo) |
| E | Rayo celestial | Rayo celestial sobre el rival o la mira; carga a Thor de electricidad. | rayoCielo; estado:electrico |
| F | Vuelo de Mjolnir | Vuelo de Mjolnir: embestida aérea siguiendo la mira. | 1 golpe(s) |
| R (definitivo) | Tormenta divina | Tormenta divina: rayos sobre los rivales cercanos y descarga final. | estado:electrico; area:tormenta; onda:electrica |

Impacto VFX propio: anilloElectrico + arcos · golpe fuerte: anilloElectrico + arcos + polvo

## HUMAN TORCH

Rol: Artillero aéreo · Vida 1600 · Recurso: calor · Vuelo: fuego

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Bola de fuego | Bolas de fuego desde cada mano; el 3.º golpe explota en área. | proyectil bolaFuego (manoD) |
| Clic der. | Chorro de llamas | Chorro de llamas cónico y continuo (sigue la mira, se corta en paredes). | haz:llamas (manoD) |
| Q | Anillo de fuego | Anillo de fuego en el suelo: ralentiza y quema durante 5 s. | area:anilloFuego |
| E | Combustión total | Combustión total: más daño y estela de fuego al desplazarse. | estado:combustion |
| F | Estallido ígneo | Estallido ígneo alrededor del cuerpo. | onda:fuego |
| R (definitivo) | Supernova | Supernova: explosión masiva y suelo en llamas. | onda:supernova; area:fuego |

Impacto VFX propio: llamarada + fuego · golpe fuerte: anilloFuego + fuego + llamarada

## BLACK PANTHER

Rol: Duelista · Vida 1850 · Recurso: cinetica

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Zarpazo derecho | Zarpazos con cada mano y garras cruzadas lanzadoras (colisión barrida). | 1 golpe(s) en hueso/arma |
| Clic der. | Embestida felina | Embestida felina: atraviesa al rival cortando. | 2 golpe(s) en hueso/arma |
| Q | Salto de pantera | Salto de pantera al punto apuntado; cae con garras cruzadas. | saltoApuntado; 1 golpe(s) |
| E | Absorción cinética | Absorción cinética: guardia que absorbe golpes/proyectiles y contraataca. | — |
| F | Descarga cinética | Descarga cinética: onda que crece con la energía almacenada. | descarga |
| R (definitivo) | Rey de Wakanda | Rey de Wakanda: ráfaga acrobática y liberación máxima. | onda:cinetica; 3 golpe(s) en hueso/arma |

Impacto VFX propio: corte + chispasFinas · golpe fuerte: ondaPurpura + chispas

## WOLVERINE

Rol: Asaltante · Vida 1850 · Recurso: berserker

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Corte derecho | Ráfaga de 4 cortes alternando garras (colisión barrida sobre las garras reales). | 1 golpe(s) en hueso/arma |
| Clic der. | Embestida de garras | Embestida de garras con armadura que atraviesa al rival. | 1 golpe(s) |
| Q | Salto salvaje | Salto salvaje al punto apuntado y garras clavadas al caer. | saltoApuntado |
| E | Factor de regeneración | Factor de regeneración: recupera la vida gris acumulada. | curar:regeneracion |
| F | Furia berserker | Furia berserker: +30 % daño, armadura ligera, regeneración ×2. | estado:berserker; onda:rugido |
| R (definitivo) | Masacre de adamantium | Masacre de adamantium: ráfaga de cortes y remate. | estado:berserker; 7 golpe(s) en hueso/arma |

Impacto VFX propio: corte + chispas · golpe fuerte: corteDoble + chispas

## DOCTOR STRANGE

Rol: Controlador · Vida 1700 · Recurso: magia · Vuelo: mistico

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Rayo de Vishanti | Rayos místicos alternando manos; 3.º: sello pesado que lanza. | proyectil mistico (manoD) |
| Clic der. | Ataduras de Cyttorak | Ataduras de Cyttorak: banda de energía que inmoviliza al rival. | cuerda:atadura:atrapar (manoD) |
| Q | Portal de Kamar-Taj | Portal: entrada frente a Strange y salida en la mira (luchadores y proyectiles lo atraviesan). | portal |
| E | Escudo de los Seraphim | Escudo de los Seraphim: disco frontal que absorbe golpes y proyectiles. | escudo:mistico |
| F | Proyección astral | Proyección astral: atraviesa intangible al rival y lo daña. | estado:intangible; 1 golpe(s) |
| R (definitivo) | Dimensión Oscura | Dimensión Oscura: área que atrapa y golpea repetidamente. | area:dimensional |

Impacto VFX propio: magia + simbolo · golpe fuerte: estallido + magia

## DEADPOOL

Rol: Mixto · Vida 1850 · Recurso: municion

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Tajo de katana | Katanas: 3 cortes amplios (colisión barrida). Pistolas: disparos alternos (12 balas). | 1 golpe(s) en hueso/arma |
| Clic der. | Cambio de arma | Cambio de arma: desenfunda katanas o pistolas. | cambiarArma |
| Q | Voltereta ofensiva | Voltereta ofensiva: corte y patada en el aire. | 2 golpe(s) en hueso/arma |
| E | Rodada y disparo | Rodada intangible y doble disparo al salir. | proyectil bala (pistolaD); proyectil bala (pistolaI) |
| F | Torbellino de katanas | Torbellino de katanas con armadura. | 2 golpe(s) en hueso/arma |
| R (definitivo) | Fiesta de katanas y balas | Fiesta de katanas y balas. | proyectil bala (pistolaD); proyectil bala (pistolaI); proyectil bala (pistolaD); proyectil bala (pistolaI); proyectil bala (pistolaD); proyectil bala (pistolaI); 6 golpe(s) en hueso/arma |

Impacto VFX propio: corteDoble + chispasFinas · golpe fuerte: corteDoble + golpe

## DAREDEVIL

Rol: Duelista · Vida 1850 · Recurso: concentracion

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Jab | Jab, directo, bastonazo y patada giratoria lanzadora. | 1 golpe(s) en hueso/arma |
| Clic der. | Bastón boomerang | Bastón boomerang: rebota en superficies, busca al rival y vuelve a la mano. | lanzarArma:baston (bastonD) |
| Q | Cable de agarre | Cable de agarre: se ancla a superficies o al rival para desplazarse. | cuerda:cable:zip (manoD) |
| E | Sentido radar | Sentido radar (5 s): siluetas de amenazas y ventana de contraataque ampliada. | estado:radar |
| F | Contraataque técnico | Contraataque técnico: guardia que responde con una ráfaga de bastón. | — |
| R (definitivo) | El diablo de Hell's Kitchen | El diablo de Hell's Kitchen: ráfaga de bastones y patada final. | 7 golpe(s) en hueso/arma |

Impacto VFX propio: golpe + estrella · golpe fuerte: golpeGrande + estrella

## ULTRON

Rol: Estratega · Vida 1700 · Recurso: nucleo · Vuelo: reactor

| Botón | Habilidad | Descripción | Física (acciones / proyectiles / golpes) |
|---|---|---|---|
| Clic izq. | Puño de vibranium | Dos golpes de vibranium y ráfaga encefálica desde la mano. | 1 golpe(s) en hueso/arma |
| Clic der. | Rayo de aniquilación | Rayo de aniquilación doble, continuo, desde ambas manos. | haz:laserUltron (manoD); haz:laserUltron (manoI) |
| Q | Drones de Ultron | Despliega dos drones autónomos (máx. 4) que atacan al rival. | drones:ultron (pecho) |
| E | Pulso disruptivo | Pulso disruptivo: aparta y anula el vuelo de los rivales. | onda:disruptiva |
| F | Autorreparación | Autorreparación: recupera 180 de vida (vulnerable). | curar:reparacion; curar:reparacion |
| R (definitivo) | Ataque coordinado | Ataque coordinado: drones nuevos, ráfaga de todos y rayo máximo. | drones:ultron (pecho); ordenDrones; haz:laserUltronMax (pecho) |

Impacto VFX propio: destello + chispas · golpe fuerte: estallido + chispas

## Avisos de impacto (fallback frontal)

12 golpes anclados a un hueso cuya pose no llega al frente usan una esfera frontal (pendiente: ajustar esos clips):

- spiderman.DEF: pieD no queda delante (z máx 0.20 m) → esfera frontal
- spiderman.AL1: pieD no queda delante (z máx 0.20 m) → esfera frontal
- thor.L2_P: manoI no queda delante (z máx 0.19 m) → esfera frontal
- black_panther.S1: manoD no queda delante (z máx 0.23 m) → esfera frontal
- deadpool.M1: katanaI no queda delante (z máx 0.22 m) → esfera frontal
- deadpool.DEF: katanaI no queda delante (z máx 0.20 m) → esfera frontal
- deadpool.DEF: katanaD no queda delante (z máx -0.05 m) → esfera frontal
- deadpool.DEF: katanaD no queda delante (z máx 0.04 m) → esfera frontal
- daredevil.DEF: bastonD no queda delante (z máx -0.21 m) → esfera frontal
- daredevil.DEF: bastonD no queda delante (z máx 0.18 m) → esfera frontal
- daredevil.DEF: bastonI no queda delante (z máx -0.23 m) → esfera frontal
- daredevil.DEF: pieI no queda delante (z máx -0.13 m) → esfera frontal
