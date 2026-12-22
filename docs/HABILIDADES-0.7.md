# Habilidades 0.7 — los 13 personajes

Generado desde los datos del juego, con el balance 0.7 aplicado (`src/datos/personajes/balance.js`). Novedades 0.7: Hulk G (arrancar y arrojar), losas al caer del salto sísmico, muro de chatarra de Magneto (E con metal), anclajes reales para balanceo y telarañas que pegan a la pared.

## VENOM

Rol: Asaltante · Vida 2080 · Recurso: biomasa · Balance 0.7: cuerpo ×1.2, distancia ×1.1

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Zarpazo | 1 golpe(s) |
| Clic der. | Tentáculo atrapador | 1 golpe(s) |
| Q | Salto depredador | saltoApuntado; 1 golpe(s) |
| E | Red de tentáculos | 3 golpe(s) |
| F | Coraza simbionte | coraza |
| G | Presa de tentáculos | 1 golpe(s) |
| R (definitivo) | Expansión simbionte | onda:simbionte; 9 golpe(s) |

## HULK

Rol: Vanguardia · Vida 1935 · Recurso: furia · Balance 0.7: cuerpo ×0.82, distancia ×0.85

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Puño gamma | 1 golpe(s) |
| Clic der. | Aplauso sónico | onda:sonica |
| Q | Salto sísmico | saltoApuntado |
| E | Embestida imparable | 1 golpe(s) |
| F | Agarre gamma | 1 golpe(s) |
| G | Arrancar y arrojar | arrancarLosa; temblor; sostenerSobreCabeza; lanzarPieza |
| R (definitivo) | Furia gamma: Hulk aplasta | furiaGamma; onda:sismicaGamma; 1 golpe(s) |

## MAGNETO

Rol: Controlador · Vida 1710 · Recurso: magnetismo · Balance 0.7: cuerpo ×1, distancia ×0.86, definitivo ×0.85

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Fragmentos de metal | proyectil metal |
| Clic der. | Núcleo forjado · alternativa: Arrojar objeto (tieneObjetos) | formarPieza; sostenerPieza; lanzarPieza |
| Q | Atracción magnética | magnetoAtraer |
| E | Campo magnético · alternativa: Muro de chatarra (tieneObjetos) | efecto; onda:magnetica |
| F | Inversión de polaridad | polaridad |
| G | Repulsión cercana | 1 golpe(s) |
| R (definitivo) | Juicio de hierro | estructura; derribarEstructura |

## SPIDER-MAN

Rol: Duelista · Vida 1980 · Recurso: telarana · Balance 0.7: cuerpo ×1.55, distancia ×1.2

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Jab arácnido | 1 golpe(s) |
| Clic der. | Tirón de telaraña | cuerda:telarana |
| Q | Web zip | cuerda:telarana |
| E | Telaraña inmovilizadora | proyectil telaranaBola |
| F | Lanzamiento de telaraña | cuerda:telarana |
| G | Voltereta ofensiva | 1 golpe(s) |
| R (definitivo) | Tormenta arácnida | cuerda:telarana; proyectil telaranaBola; 1 golpe(s) |

## IRON MAN

Rol: Artillero aéreo · Vida 1610 · Recurso: reactor · Balance 0.7: cuerpo ×1, distancia ×0.8, definitivo ×0.75

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Repulsor derecho | proyectil repulsor |
| Clic der. | Unibeam | haz:unibeam |
| Q | Andanada de misiles | proyectil misil |
| E | Escudo nanotecnológico | escudo:nano |
| F | Armamento desplegable | drones:torreta |
| R (definitivo) | Sobrecarga del reactor | haz:unibeamMax; haz:repulsorMax |

## THOR

Rol: Vanguardia · Vida 1900 · Recurso: trueno · Balance 0.7: cuerpo ×0.92, distancia ×0.85, definitivo ×0.85

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Golpe de Mjolnir · alternativa: Puño del trueno (sinMartillo) | 1 golpe(s) |
| Clic der. | Golpe de trueno · alternativa: Llamar a Mjolnir (sinMartillo) | onda:electrica; rayoCielo; 1 golpe(s) |
| Q | Lanzamiento de Mjolnir · alternativa: Llamar a Mjolnir (sinMartillo) | lanzarArma:mjolnir |
| E | Rayo celestial | rayoCielo; estado |
| F | Vuelo de Mjolnir · alternativa: Llamar a Mjolnir (sinMartillo) | 1 golpe(s) |
| R (definitivo) | Tormenta divina | estado; area:tormenta; onda:electrica |

## HUMAN TORCH

Rol: Artillero aéreo · Vida 1472 · Recurso: calor · Balance 0.7: cuerpo ×1, distancia ×0.8, definitivo ×0.75

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Bola de fuego | proyectil bolaFuego |
| Clic der. | Chorro de llamas | haz:llamas |
| Q | Anillo de fuego | area:anilloFuego |
| E | Combustión total | estado |
| F | Estallido ígneo | onda:fuego |
| R (definitivo) | Supernova | onda:supernova; area:fuego |

## BLACK PANTHER

Rol: Duelista · Vida 1943 · Recurso: cinetica · Balance 0.7: cuerpo ×1.35, distancia ×1.1

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Zarpazo derecho | 1 golpe(s) |
| Clic der. | Embestida felina | 2 golpe(s) |
| Q | Salto de pantera | saltoApuntado; 1 golpe(s) |
| E | Absorción cinética | — |
| F | Descarga cinética | descarga |
| R (definitivo) | Rey de Wakanda | onda:cinetica; 3 golpe(s) |

## WOLVERINE

Rol: Asaltante · Vida 1943 · Recurso: berserker · Balance 0.7: cuerpo ×1.35, distancia ×1

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Corte derecho | 1 golpe(s) |
| Clic der. | Embestida de garras | 1 golpe(s) |
| Q | Salto salvaje | saltoApuntado |
| E | Factor de regeneración | curar:regeneracion |
| F | Furia berserker | estado; onda:rugido |
| R (definitivo) | Masacre de adamantium | estado; 7 golpe(s) |

## DOCTOR STRANGE

Rol: Controlador · Vida 1700 · Recurso: magia · Balance 0.7: cuerpo ×1, distancia ×0.92, definitivo ×0.9

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Rayo de Vishanti | proyectil mistico |
| Clic der. | Ataduras de Cyttorak | cuerda:atadura |
| Q | Portal de Kamar-Taj | portal |
| E | Escudo de los Seraphim | escudo:mistico |
| F | Proyección astral | estado; 1 golpe(s) |
| R (definitivo) | Dimensión Oscura | area:dimensional |

## DEADPOOL

Rol: Mixto · Vida 2220 · Recurso: municion · Balance 0.7: cuerpo ×1.85, distancia ×1.3

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Tajo de katana · alternativa: Disparo doble (pistolas) | 1 golpe(s) |
| Clic der. | Cambio de arma | cambiarArma |
| Q | Voltereta ofensiva | 2 golpe(s) |
| E | Rodada y disparo | proyectil bala |
| F | Torbellino de katanas | 2 golpe(s) |
| R (definitivo) | Fiesta de katanas y balas | proyectil bala; 6 golpe(s) |

## DAREDEVIL

Rol: Duelista · Vida 2220 · Recurso: concentracion · Balance 0.7: cuerpo ×1.85, distancia ×1.35

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Jab | 1 golpe(s) |
| Clic der. | Bastón boomerang · alternativa: Recuperar bastón (sinBaston) | lanzarArma:baston |
| Q | Cable de agarre | cuerda:cable |
| E | Sentido radar | estado |
| F | Contraataque técnico | — |
| R (definitivo) | El diablo de Hell's Kitchen | 7 golpe(s) |

## ULTRON

Rol: Estratega · Vida 1564 · Recurso: nucleo · Balance 0.7: cuerpo ×1, distancia ×0.82, definitivo ×0.8

| Botón | Habilidad | Física (acciones / proyectiles / golpes) |
|---|---|---|
| Clic izq. | Puño de vibranium | 1 golpe(s) |
| Clic der. | Rayo de aniquilación | haz:laserUltron |
| Q | Drones de Ultron | drones:ultron |
| E | Pulso disruptivo | onda:disruptiva |
| F | Autorreparación | curar:reparacion |
| R (definitivo) | Ataque coordinado | drones:ultron; ordenDrones; haz:laserUltronMax |

