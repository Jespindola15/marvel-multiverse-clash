# Bibliotecas de animación de los 13 personajes (0.5)

Generado por `herramientas/retarget/informe.mjs` a partir de `datos-dev/bibliotecas/*.json`.

## Fuentes y licencias

| Clave | Fuente | Licencia | Descarga |
|---|---|---|---|
| U1 | AnimationLibrary_Godot_Standard.glb | CC0 1.0 · Quaternius UAL1 | https://opengameart.org/content/universal-animation-library |
| U2 | UAL2_Standard.glb | CC0 1.0 · Quaternius UAL2 | https://opengameart.org/content/universal-animation-library-2 |
| CMU | cmu_<id>.glb (BVH convertido con Blender) | CMU mocap · uso libre (también comercial) | http://mocap.cs.cmu.edu/ · https://github.com/Shriinivas/cmubvh |
| VEN | venom-completo.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| HUL | hulk__marvel_rivals.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| MAG | magneto-completo.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| THO | thor__marvel_rivals.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| TOR | human_torch__marvel_rivals.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| BPA | black_panther_-_marvel_rivals_-_animated.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |
| WOL | wolverine_-_marvel_rivals_-_animated.glb | Marvel Rivals · solo uso interno | modelo provisto por el usuario |

- **Retarget**: animación de otra fuente adaptada al esqueleto y proporciones del personaje (corrección pose T/A por hueso, escala por altura de pelvis, apoyo de pies, in-place, IK de pies en contactos).
- **Derivada**: dirección (lateral/diagonal/atrás) generada desde el ciclo hacia adelante del propio personaje (orientación del tren inferior + contrarrotación del torso).
- **Original**: creada para este proyecto con poses clave + IK (herramientas/retarget/originales-def.mjs).
- **Nativa**: clip que ya traía el modelo.

## Resumen

| Personaje | Clips originales del modelo | Ranuras | Nativas | Retarget | Derivadas | Originales | Universales faltantes | Revisión visual |
|---|---|---|---|---|---|---|---|---|
| Venom | 190 | 49 | 40 | 2 | 4 | 3 | ninguna | hoja de contactos |
| Hulk | 173 | 49 | 38 | 3 | 4 | 4 | ninguna | hoja de contactos |
| Magneto | 88 | 49 | 47 | 0 | 0 | 2 | ninguna | hoja de contactos |
| Thor | 10 | 63 | 4 | 31 | 14 | 14 | ninguna | revisada |
| Human Torch | 17 | 60 | 5 | 29 | 14 | 12 | ninguna | revisada |
| Black Panther | 7 | 51 | 5 | 18 | 14 | 14 | ninguna | revisada |
| Wolverine | 4 | 49 | 3 | 16 | 14 | 16 | ninguna | revisada |
| Iron Man | 0 | 60 | 0 | 30 | 14 | 16 | ninguna | revisada |
| Spider-Man | 0 | 52 | 0 | 27 | 14 | 11 | ninguna | revisada (hoja + 5 clips CMU a tamaño grande) |
| Doctor Strange | 0 | 62 | 0 | 32 | 14 | 16 | ninguna | revisada (con material de doble cara) |
| Deadpool | 0 | 54 | 0 | 27 | 14 | 13 | ninguna | revisada (pistolas y rodada a tamaño grande) |
| Daredevil | 0 | 56 | 0 | 31 | 14 | 11 | ninguna | revisada |
| Ultron | 0 | 61 | 0 | 33 | 14 | 14 | ninguna | revisada |

## Venom

Archivo de partida: `public/modelos/venom-completo.glb` · altura de referencia 2.901 (unidades del archivo).

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | venom:Idle_C | Marvel Rivals · solo uso interno |
| idleCombate | Idle_C | nativo | venom:Idle_C | Marvel Rivals · solo uso interno |
| caminar_F | Walk_Fwd_C | nativo | venom:Walk_Fwd_C | Marvel Rivals · solo uso interno |
| caminar_B | Walk_Bwd_C | nativo | venom:Walk_Bwd_C | Marvel Rivals · solo uso interno |
| caminar_FL | Walk_LF_C | nativo | venom:Walk_LF_C | Marvel Rivals · solo uso interno |
| caminar_FR | Walk_RF_C | nativo | venom:Walk_RF_C | Marvel Rivals · solo uso interno |
| caminar_BL | Walk_LB_C | nativo | venom:Walk_LB_C | Marvel Rivals · solo uso interno |
| caminar_BR | Walk_RB_C | nativo | venom:Walk_RB_C | Marvel Rivals · solo uso interno |
| correr_F | Run_Fwd_C | nativo | venom:Run_Fwd_C | Marvel Rivals · solo uso interno |
| correr_B | Run_Bwd_C | nativo | venom:Run_Bwd_C | Marvel Rivals · solo uso interno |
| correr_FL | Run_LF_C | nativo | venom:Run_LF_C | Marvel Rivals · solo uso interno |
| correr_FR | Run_RF_C | nativo | venom:Run_RF_C | Marvel Rivals · solo uso interno |
| correr_BL | Run_LB_C | nativo | venom:Run_LB_C | Marvel Rivals · solo uso interno |
| correr_BR | Run_RB_C | nativo | venom:Run_RB_C | Marvel Rivals · solo uso interno |
| giro_L | Turn_L90_C | nativo | venom:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | Turn_R90_C | nativo | venom:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | Jump_Start_C | nativo | venom:Jump_Start_C | Marvel Rivals · solo uso interno |
| saltoAire | Jump_Falling_C | nativo | venom:Jump_Falling_C | Marvel Rivals · solo uso interno |
| caida | Jump_Falling_C | nativo | venom:Jump_Falling_C | Marvel Rivals · solo uso interno |
| aterrizaje | Jump_Land_C | nativo | venom:Jump_Land_C | Marvel Rivals · solo uso interno |
| dash | 103551_Ground_Flight_Loop_C | nativo | venom:103551_Ground_Flight_Loop_C | Marvel Rivals · solo uso interno |
| esquiva_L | 103551_Dash_L | nativo | venom:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | 103551_Dash_R | nativo | venom:103551_Dash_R | Marvel Rivals · solo uso interno |
| esquiva_F | MMC_esquiva_F | retarget | U1:Roll | CC0 1.0 · Quaternius UAL1 |
| bloqueo | Repulse_Loop | nativo | venom:Repulse_Loop | Marvel Rivals · solo uso interno |
| contraataque | 103511_Attack01 | nativo | venom:103511_Attack01 | Marvel Rivals · solo uso interno |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| golpeFuerte | Repulse_End | nativo | venom:Repulse_End | Marvel Rivals · solo uso interno |
| lanzado | Knockout | nativo | venom:Knockout | Marvel Rivals · solo uso interno |
| derribo | SmashLieDown | nativo | venom:SmashLieDown | Marvel Rivals · solo uso interno |
| recuperacion | SmashRecover | nativo | venom:SmashRecover | Marvel Rivals · solo uso interno |
| ko | Dead_B | nativo | venom:Dead_B | Marvel Rivals · solo uso interno |
| victoria | Emote_10350012010 | nativo | venom:Emote_10350012010 | Marvel Rivals · solo uso interno |
| entrada | Fight_Start | nativo | venom:Fight_Start | Marvel Rivals · solo uso interno |
| asistencia | 103551_Swing_Start | nativo | venom:103551_Swing_Start | Marvel Rivals · solo uso interno |
| golpesSimbionte ★ | 103511_Attack01 | nativo | venom:103511_Attack01 | Marvel Rivals · solo uso interno |
| tentaculos ★ | 103521_Tentacles_01 | nativo | venom:103521_Tentacles_01 | Marvel Rivals · solo uso interno |
| balanceo ★ | 103551_Swing_Start | nativo | venom:103551_Swing_Start | Marvel Rivals · solo uso interno |
| trepar ★ | Onwall_Idle | nativo | venom:Onwall_Idle | Marvel Rivals · solo uso interno |
| agarre ★ | 103541_Shackle | nativo | venom:103541_Shackle | Marvel Rivals · solo uso interno |
| descendente ★ | 103531_Descent_End | nativo | venom:103531_Descent_End | Marvel Rivals · solo uso interno |
| expansion ★ | 103581_Symbiote | nativo | venom:103581_Symbiote | Marvel Rivals · solo uso interno |
| caminar_L | MMC_caminar_L | derivado | Walk_Fwd_C → L | Marvel Rivals · solo uso interno |
| caminar_R | MMC_caminar_R | derivado | Walk_Fwd_C → R | Marvel Rivals · solo uso interno |
| correr_L | MMC_correr_L | derivado | Run_Fwd_C → L | Marvel Rivals · solo uso interno |
| correr_R | MMC_correr_R | derivado | Run_Fwd_C → R | Marvel Rivals · solo uso interno |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |

## Hulk

Archivo de partida: `public/modelos/hulk-completo.glb` · altura de referencia 2.376 (unidades del archivo).

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | hulk:Idle_C | Marvel Rivals · solo uso interno |
| idleCombate | 101197_Idle | nativo | hulk:101197_Idle | Marvel Rivals · solo uso interno |
| caminar_F | Walk_Fwd_C | nativo | hulk:Walk_Fwd_C | Marvel Rivals · solo uso interno |
| caminar_B | Walk_Bwd_C | nativo | hulk:Walk_Bwd_C | Marvel Rivals · solo uso interno |
| caminar_FL | Walk_LF_C | nativo | hulk:Walk_LF_C | Marvel Rivals · solo uso interno |
| caminar_FR | Walk_RF_C | nativo | hulk:Walk_RF_C | Marvel Rivals · solo uso interno |
| caminar_BL | Walk_LB_C | nativo | hulk:Walk_LB_C | Marvel Rivals · solo uso interno |
| caminar_BR | Walk_RB_C | nativo | hulk:Walk_RB_C | Marvel Rivals · solo uso interno |
| correr_F | Run_Fwd_C | nativo | hulk:Run_Fwd_C | Marvel Rivals · solo uso interno |
| correr_B | Run_Bwd_C | nativo | hulk:Run_Bwd_C | Marvel Rivals · solo uso interno |
| correr_FL | Run_LF_C | nativo | hulk:Run_LF_C | Marvel Rivals · solo uso interno |
| correr_FR | Run_RF_C | nativo | hulk:Run_RF_C | Marvel Rivals · solo uso interno |
| correr_BL | Run_LB_C | nativo | hulk:Run_LB_C | Marvel Rivals · solo uso interno |
| correr_BR | Run_RB_C | nativo | hulk:Run_RB_C | Marvel Rivals · solo uso interno |
| giro_L | Turn_L90_C | nativo | hulk:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | Turn_R90_C | nativo | hulk:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | Jump_Start_C | nativo | hulk:Jump_Start_C | Marvel Rivals · solo uso interno |
| saltoAire | Jump_Falling_C | nativo | hulk:Jump_Falling_C | Marvel Rivals · solo uso interno |
| caida | Jump_Falling_C | nativo | hulk:Jump_Falling_C | Marvel Rivals · solo uso interno |
| aterrizaje | Jump_Land_C | nativo | hulk:Jump_Land_C | Marvel Rivals · solo uso interno |
| dash | 101197_Run | nativo | hulk:101197_Run | Marvel Rivals · solo uso interno |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| bloqueo | Repulse_Loop | nativo | hulk:Repulse_Loop | Marvel Rivals · solo uso interno |
| contraataque | 101211_Punch_03 | nativo | hulk:101211_Punch_03 | Marvel Rivals · solo uso interno |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| golpeFuerte | Repulse_End | nativo | hulk:Repulse_End | Marvel Rivals · solo uso interno |
| lanzado | Knockout | nativo | hulk:Knockout | Marvel Rivals · solo uso interno |
| derribo | SmashLieDown | nativo | hulk:SmashLieDown | Marvel Rivals · solo uso interno |
| recuperacion | SmashRecover | nativo | hulk:SmashRecover | Marvel Rivals · solo uso interno |
| ko | Dead_B | nativo | hulk:Dead_B | Marvel Rivals · solo uso interno |
| victoria | Emote_10115012021 | nativo | hulk:Emote_10115012021 | Marvel Rivals · solo uso interno |
| entrada | 101291_Jump_Attack_Recovery | nativo | hulk:101291_Jump_Attack_Recovery | Marvel Rivals · solo uso interno |
| asistencia | 101291_Jump_Attack_Start | nativo | hulk:101291_Jump_Attack_Start | Marvel Rivals · solo uso interno |
| punetazos ★ | 101211_Punch_01 | nativo | hulk:101211_Punch_01 | Marvel Rivals · solo uso interno |
| agarre ★ | 101281_Pickup_Large | nativo | hulk:101281_Pickup_Large | Marvel Rivals · solo uso interno |
| lanzamiento ★ | 101282_Throw_Large | nativo | hulk:101282_Throw_Large | Marvel Rivals · solo uso interno |
| aplausoSonico ★ | 101221_GammaLightning | nativo | hulk:101221_GammaLightning | Marvel Rivals · solo uso interno |
| saltoGigante ★ | 101291_Jump_Attack_Start | nativo | hulk:101291_Jump_Attack_Start | Marvel Rivals · solo uso interno |
| golpeSuelo ★ | 101241_GammaCage_Release | nativo | hulk:101241_GammaCage_Release | Marvel Rivals · solo uso interno |
| furiaGamma ★ | 101231_GammaShield_T | nativo | hulk:101231_GammaShield_T | Marvel Rivals · solo uso interno |
| caminar_L | MMC_caminar_L | derivado | Walk_Fwd_C → L | Marvel Rivals · solo uso interno |
| caminar_R | MMC_caminar_R | derivado | Walk_Fwd_C → R | Marvel Rivals · solo uso interno |
| correr_L | MMC_correr_L | derivado | Run_Fwd_C → L | Marvel Rivals · solo uso interno |
| correr_R | MMC_correr_R | derivado | Run_Fwd_C → R | Marvel Rivals · solo uso interno |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base Idle_C) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |

## Magneto

Archivo de partida: `public/modelos/magneto-completo.glb` · altura de referencia 2.279 (unidades del archivo).

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | magneto:Idle_C | Marvel Rivals · solo uso interno |
| idleCombate | 103751_Small_Absorb_Loop | nativo | magneto:103751_Small_Absorb_Loop | Marvel Rivals · solo uso interno |
| caminar_F | Fly_F_C | nativo | magneto:Fly_F_C | Marvel Rivals · solo uso interno |
| caminar_B | Fly_B_C | nativo | magneto:Fly_B_C | Marvel Rivals · solo uso interno |
| caminar_L | Fly_L_C | nativo | magneto:Fly_L_C | Marvel Rivals · solo uso interno |
| caminar_R | Fly_R_C | nativo | magneto:Fly_R_C | Marvel Rivals · solo uso interno |
| caminar_FL | Fly_FL_C | nativo | magneto:Fly_FL_C | Marvel Rivals · solo uso interno |
| caminar_FR | Fly_FR_C | nativo | magneto:Fly_FR_C | Marvel Rivals · solo uso interno |
| caminar_BL | Fly_BL_C | nativo | magneto:Fly_BL_C | Marvel Rivals · solo uso interno |
| caminar_BR | Fly_BR_C | nativo | magneto:Fly_BR_C | Marvel Rivals · solo uso interno |
| correr_F | Fly_F_C | nativo | magneto:Fly_F_C | Marvel Rivals · solo uso interno |
| correr_B | Fly_B_C | nativo | magneto:Fly_B_C | Marvel Rivals · solo uso interno |
| correr_L | Fly_L_C | nativo | magneto:Fly_L_C | Marvel Rivals · solo uso interno |
| correr_R | Fly_R_C | nativo | magneto:Fly_R_C | Marvel Rivals · solo uso interno |
| correr_FL | Fly_FL_C | nativo | magneto:Fly_FL_C | Marvel Rivals · solo uso interno |
| correr_FR | Fly_FR_C | nativo | magneto:Fly_FR_C | Marvel Rivals · solo uso interno |
| correr_BL | Fly_BL_C | nativo | magneto:Fly_BL_C | Marvel Rivals · solo uso interno |
| correr_BR | Fly_BR_C | nativo | magneto:Fly_BR_C | Marvel Rivals · solo uso interno |
| giro_L | Turn_L_Float_C | nativo | magneto:Turn_L_Float_C | Marvel Rivals · solo uso interno |
| giro_R | Turn_R_Float_C | nativo | magneto:Turn_R_Float_C | Marvel Rivals · solo uso interno |
| saltoInicio | Jump_Start_C | nativo | magneto:Jump_Start_C | Marvel Rivals · solo uso interno |
| saltoAire | Jump_Falling_C | nativo | magneto:Jump_Falling_C | Marvel Rivals · solo uso interno |
| caida | Jump_Falling_C | nativo | magneto:Jump_Falling_C | Marvel Rivals · solo uso interno |
| aterrizaje | Jump_Land_C | nativo | magneto:Jump_Land_C | Marvel Rivals · solo uso interno |
| dash | Fly_F_C | nativo | magneto:Fly_F_C | Marvel Rivals · solo uso interno |
| esquiva_L | Fly_L_C | nativo | magneto:Fly_L_C | Marvel Rivals · solo uso interno |
| esquiva_R | Fly_R_C | nativo | magneto:Fly_R_C | Marvel Rivals · solo uso interno |
| esquiva_F | Fly_FU_C | nativo | magneto:Fly_FU_C | Marvel Rivals · solo uso interno |
| esquiva_B | Fly_BU_C | nativo | magneto:Fly_BU_C | Marvel Rivals · solo uso interno |
| bloqueo | 103741_Shield | nativo | magneto:103741_Shield | Marvel Rivals · solo uso interno |
| contraataque | 103771_MeleeAttack | nativo | magneto:103771_MeleeAttack | Marvel Rivals · solo uso interno |
| golpeLigero | Repulse_End | nativo | magneto:Repulse_End | Marvel Rivals · solo uso interno |
| golpeFuerte | Repulse_End | nativo | magneto:Repulse_End | Marvel Rivals · solo uso interno |
| lanzado | Knockout | nativo | magneto:Knockout | Marvel Rivals · solo uso interno |
| derribo | SmashLieDown | nativo | magneto:SmashLieDown | Marvel Rivals · solo uso interno |
| recuperacion | SmashRecover | nativo | magneto:SmashRecover | Marvel Rivals · solo uso interno |
| ko | Dead_B | nativo | magneto:Dead_B | Marvel Rivals · solo uso interno |
| victoria | Emote_10370012010 | nativo | magneto:Emote_10370012010 | Marvel Rivals · solo uso interno |
| entrada | 103791_Activate | nativo | magneto:103791_Activate | Marvel Rivals · solo uso interno |
| asistencia | Fly_U_C | nativo | magneto:Fly_U_C | Marvel Rivals · solo uso interno |
| levitacion ★ | Idle_C | nativo | magneto:Idle_C | Marvel Rivals · solo uso interno |
| vueloMultidireccional ★ | Fly_F_C | nativo | magneto:Fly_F_C | Marvel Rivals · solo uso interno |
| manipulacion ★ | 103731_Manipulation_Loop | nativo | magneto:103731_Manipulation_Loop | Marvel Rivals · solo uso interno |
| atraccion ★ | 103751_Small_Absorb_Loop | nativo | magneto:103751_Small_Absorb_Loop | Marvel Rivals · solo uso interno |
| repulsion ★ | 103711_Control_One | nativo | magneto:103711_Control_One | Marvel Rivals · solo uso interno |
| escudo ★ | 103741_Shield | nativo | magneto:103741_Shield | Marvel Rivals · solo uso interno |
| lanzarEstructura ★ | 103761_Meteorite_Release | nativo | magneto:103761_Meteorite_Release | Marvel Rivals · solo uso interno |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |

## Thor

Archivo de partida: `assets-fuente/thor__marvel_rivals.glb` · altura de referencia 2.805 (unidades del archivo).

Revisión visual: Corregido: el martillo quedaba en su posición de bind en clips nuevos; ahora los huesos secundarios toman su reposo del primer frame del Idle nativo y el martillo queda en la mano. Esquiva lateral (Dash de Venom) tiene un brazo extendido en los primeros frames; aceptable, a revisar en su etapa.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | thor:Idle_C | Marvel Rivals · solo uso interno |
| caminar_F | Walk_Fwd_C | nativo | thor:Walk_Fwd_C | Marvel Rivals · solo uso interno |
| correr_F | Run_Fwd_C | nativo | thor:Run_Fwd_C | Marvel Rivals · solo uso interno |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| vuelo_F ★ | MMC_vuelo_F | retarget | MAG:Fly_F_C | Marvel Rivals · solo uso interno |
| vuelo_B ★ | MMC_vuelo_B | retarget | MAG:Fly_B_C | Marvel Rivals · solo uso interno |
| vuelo_L ★ | MMC_vuelo_L | retarget | MAG:Fly_L_C | Marvel Rivals · solo uso interno |
| vuelo_R ★ | MMC_vuelo_R | retarget | MAG:Fly_R_C | Marvel Rivals · solo uso interno |
| vuelo_FL ★ | MMC_vuelo_FL | retarget | MAG:Fly_FL_C | Marvel Rivals · solo uso interno |
| vuelo_FR ★ | MMC_vuelo_FR | retarget | MAG:Fly_FR_C | Marvel Rivals · solo uso interno |
| vuelo_BL ★ | MMC_vuelo_BL | retarget | MAG:Fly_BL_C | Marvel Rivals · solo uso interno |
| vuelo_BR ★ | MMC_vuelo_BR | retarget | MAG:Fly_BR_C | Marvel Rivals · solo uso interno |
| vuelo_U ★ | MMC_vuelo_U | retarget | MAG:Fly_U_C | Marvel Rivals · solo uso interno |
| hover ★ | MMC_hover | retarget | MAG:Idle_C | Marvel Rivals · solo uso interno |
| aterrizajeVuelo ★ | MMC_aterrizajeVuelo | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| combo1 ★ | MMC_combo1 | retarget | U2:Sword_Regular_A | CC0 1.0 · Quaternius UAL2 |
| combo2 ★ | MMC_combo2 | retarget | U2:Sword_Regular_B | CC0 1.0 · Quaternius UAL2 |
| combo3 ★ | MMC_combo3 | retarget | U2:Sword_Regular_C | CC0 1.0 · Quaternius UAL2 |
| lanzarMartillo ★ | MMC_lanzarMartillo | retarget | U2:OverhandThrow | CC0 1.0 · Quaternius UAL2 |
| descendente ★ | MMC_descendente | retarget | VEN:103531_Descent_End | Marvel Rivals · solo uso interno |
| canalizacion ★ | 103961_ThunderRelease_Loop | nativo | thor:103961_ThunderRelease_Loop | Marvel Rivals · solo uso interno |
| caminar_B | MMC_caminar_B | derivado | Walk_Fwd_C → B | Marvel Rivals · solo uso interno |
| caminar_L | MMC_caminar_L | derivado | Walk_Fwd_C → L | Marvel Rivals · solo uso interno |
| caminar_R | MMC_caminar_R | derivado | Walk_Fwd_C → R | Marvel Rivals · solo uso interno |
| caminar_FL | MMC_caminar_FL | derivado | Walk_Fwd_C → FL | Marvel Rivals · solo uso interno |
| caminar_FR | MMC_caminar_FR | derivado | Walk_Fwd_C → FR | Marvel Rivals · solo uso interno |
| caminar_BL | MMC_caminar_BL | derivado | Walk_Fwd_C → BL | Marvel Rivals · solo uso interno |
| caminar_BR | MMC_caminar_BR | derivado | Walk_Fwd_C → BR | Marvel Rivals · solo uso interno |
| correr_B | MMC_correr_B | derivado | Run_Fwd_C → B | Marvel Rivals · solo uso interno |
| correr_L | MMC_correr_L | derivado | Run_Fwd_C → L | Marvel Rivals · solo uso interno |
| correr_R | MMC_correr_R | derivado | Run_Fwd_C → R | Marvel Rivals · solo uso interno |
| correr_FL | MMC_correr_FL | derivado | Run_Fwd_C → FL | Marvel Rivals · solo uso interno |
| correr_FR | MMC_correr_FR | derivado | Run_Fwd_C → FR | Marvel Rivals · solo uso interno |
| correr_BL | MMC_correr_BL | derivado | Run_Fwd_C → BL | Marvel Rivals · solo uso interno |
| correr_BR | MMC_correr_BR | derivado | Run_Fwd_C → BR | Marvel Rivals · solo uso interno |
| idleCombate | MMC_idleCombate | original | original:guardia (base Idle_C) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base Idle_C) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base Idle_C) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base Idle_C) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base Idle_C) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base Idle_C) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |
| despegue ★ | MMC_despegue | original | original:despegue (base Idle_C) | Original del proyecto |
| recibirMartillo ★ | MMC_recibirMartillo | original | original:recibirObjeto (base Idle_C) | Original del proyecto |
| invocarRayos ★ | MMC_invocarRayos | original | original:invocarRayo (base Idle_C) | Original del proyecto |
| vueloAsistido ★ | MMC_vueloAsistido | original | original:vueloMartillo (base MMC_hover) | Original del proyecto |

## Human Torch

Archivo de partida: `assets-fuente/human_torch__marvel_rivals.glb` · altura de referencia 1.776 (unidades del archivo).

Revisión visual: Correcta. El modelo mira hacia −X: en juego necesitará rotacionY +90°.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | human_torch:Idle_C | Marvel Rivals · solo uso interno |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| vuelo_F ★ | MMC_vuelo_F | retarget | MAG:Fly_F_C | Marvel Rivals · solo uso interno |
| vuelo_B ★ | MMC_vuelo_B | retarget | MAG:Fly_B_C | Marvel Rivals · solo uso interno |
| vuelo_L ★ | MMC_vuelo_L | retarget | MAG:Fly_L_C | Marvel Rivals · solo uso interno |
| vuelo_R ★ | MMC_vuelo_R | retarget | MAG:Fly_R_C | Marvel Rivals · solo uso interno |
| vuelo_FL ★ | MMC_vuelo_FL | retarget | MAG:Fly_FL_C | Marvel Rivals · solo uso interno |
| vuelo_FR ★ | MMC_vuelo_FR | retarget | MAG:Fly_FR_C | Marvel Rivals · solo uso interno |
| vuelo_BL ★ | MMC_vuelo_BL | retarget | MAG:Fly_BL_C | Marvel Rivals · solo uso interno |
| vuelo_BR ★ | MMC_vuelo_BR | retarget | MAG:Fly_BR_C | Marvel Rivals · solo uso interno |
| vuelo_U ★ | MMC_vuelo_U | retarget | MAG:Fly_U_C | Marvel Rivals · solo uso interno |
| hover ★ | Idle_C | nativo | human_torch:Idle_C | Marvel Rivals · solo uso interno |
| aterrizajeVuelo ★ | MMC_aterrizajeVuelo | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| transformacion ★ | HoverToFull | nativo | human_torch:HoverToFull | Marvel Rivals · solo uso interno |
| lanzarFuego ★ | MMC_lanzarFuego | retarget | MAG:103773_Attack01 | Marvel Rivals · solo uso interno |
| bolaFuego ★ | MMC_bolaFuego | retarget | MAG:103721_Projectile | Marvel Rivals · solo uso interno |
| corrienteLlamas ★ | 101731_FlowFlame_Loop_F | nativo | human_torch:101731_FlowFlame_Loop_F | Marvel Rivals · solo uso interno |
| supernova ★ | 101761_Supernova | nativo | human_torch:101761_Supernova | Marvel Rivals · solo uso interno |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardia (base Idle_C) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base Idle_C) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base Idle_C) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base Idle_C) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base Idle_C) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base Idle_C) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |
| despegue ★ | MMC_despegue | original | original:despegue (base Idle_C) | Original del proyecto |
| propulsion ★ | MMC_propulsion | original | original:propulsion (base Idle_C) | Original del proyecto |

## Black Panther

Archivo de partida: `assets-fuente/black_panther_-_marvel_rivals_-_animated.glb` · altura de referencia 1.88 (unidades del archivo).

Revisión visual: parkour1, parkour2 y embestidaAcrobatica (CMU) corregidos: antes flotaban 2 m sobre el suelo; ahora se apoyan y se encuadran.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | black_panther:Idle_C | Marvel Rivals · solo uso interno |
| caminar_F | Walk_Fwd_C | nativo | black_panther:Walk_Fwd_C | Marvel Rivals · solo uso interno |
| correr_F | Run_Fwd_C | nativo | black_panther:Run_Fwd_C | Marvel Rivals · solo uso interno |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| carreraFelina ★ | Run_Fwd_N | nativo | black_panther:Run_Fwd_N | Marvel Rivals · solo uso interno |
| saltoAtaque ★ | 102671_Leopard | nativo | black_panther:102671_Leopard | Marvel Rivals · solo uso interno |
| parkour1 ★ | MMC_parkour1 | retarget | CMU:90_08 [1.02–2.82 s] | CMU mocap · uso libre (también comercial) |
| parkour2 ★ | MMC_parkour2 | retarget | CMU:127_23 [0.42–2.77 s] | CMU mocap · uso libre (también comercial) |
| embestidaAcrobatica ★ | MMC_embestidaAcrobatica | retarget | CMU:90_14 [3.35–5.50 s] | CMU mocap · uso libre (también comercial) |
| caminar_B | MMC_caminar_B | derivado | Walk_Fwd_C → B | Marvel Rivals · solo uso interno |
| caminar_L | MMC_caminar_L | derivado | Walk_Fwd_C → L | Marvel Rivals · solo uso interno |
| caminar_R | MMC_caminar_R | derivado | Walk_Fwd_C → R | Marvel Rivals · solo uso interno |
| caminar_FL | MMC_caminar_FL | derivado | Walk_Fwd_C → FL | Marvel Rivals · solo uso interno |
| caminar_FR | MMC_caminar_FR | derivado | Walk_Fwd_C → FR | Marvel Rivals · solo uso interno |
| caminar_BL | MMC_caminar_BL | derivado | Walk_Fwd_C → BL | Marvel Rivals · solo uso interno |
| caminar_BR | MMC_caminar_BR | derivado | Walk_Fwd_C → BR | Marvel Rivals · solo uso interno |
| correr_B | MMC_correr_B | derivado | Run_Fwd_C → B | Marvel Rivals · solo uso interno |
| correr_L | MMC_correr_L | derivado | Run_Fwd_C → L | Marvel Rivals · solo uso interno |
| correr_R | MMC_correr_R | derivado | Run_Fwd_C → R | Marvel Rivals · solo uso interno |
| correr_FL | MMC_correr_FL | derivado | Run_Fwd_C → FL | Marvel Rivals · solo uso interno |
| correr_FR | MMC_correr_FR | derivado | Run_Fwd_C → FR | Marvel Rivals · solo uso interno |
| correr_BL | MMC_correr_BL | derivado | Run_Fwd_C → BL | Marvel Rivals · solo uso interno |
| correr_BR | MMC_correr_BR | derivado | Run_Fwd_C → BR | Marvel Rivals · solo uso interno |
| idleCombate | MMC_idleCombate | original | original:guardia (base Idle_C) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base Idle_C) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base Idle_C) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base Idle_C) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base Idle_C) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base Idle_C) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |
| garras1 ★ | MMC_garras1 | original | original:garraD (base Idle_C) | Original del proyecto |
| garras2 ★ | MMC_garras2 | original | original:garraI (base Idle_C) | Original del proyecto |
| garrasCruzadas ★ | MMC_garrasCruzadas | original | original:garrasX (base Idle_C) | Original del proyecto |
| descargaCinetica ★ | MMC_descargaCinetica | original | original:descargaCinetica (base Idle_C) | Original del proyecto |

## Wolverine

Archivo de partida: `assets-fuente/wolverine_-_marvel_rivals_-_animated.glb` · altura de referencia 2.507 (unidades del archivo).

Revisión visual: Cortes, salto ofensivo, regeneración y berserker correctos.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | Idle_C | nativo | wolverine:Idle_C | Marvel Rivals · solo uso interno |
| caminar_F | Walk_Fwd_C | nativo | wolverine:Walk_Fwd_C | Marvel Rivals · solo uso interno |
| correr_F | Run_Fwd_C | nativo | wolverine:Run_Fwd_C | Marvel Rivals · solo uso interno |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| embestida ★ | MMC_embestida | retarget | U2:Shield_Dash_RM | CC0 1.0 · Quaternius UAL2 |
| caminar_B | MMC_caminar_B | derivado | Walk_Fwd_C → B | Marvel Rivals · solo uso interno |
| caminar_L | MMC_caminar_L | derivado | Walk_Fwd_C → L | Marvel Rivals · solo uso interno |
| caminar_R | MMC_caminar_R | derivado | Walk_Fwd_C → R | Marvel Rivals · solo uso interno |
| caminar_FL | MMC_caminar_FL | derivado | Walk_Fwd_C → FL | Marvel Rivals · solo uso interno |
| caminar_FR | MMC_caminar_FR | derivado | Walk_Fwd_C → FR | Marvel Rivals · solo uso interno |
| caminar_BL | MMC_caminar_BL | derivado | Walk_Fwd_C → BL | Marvel Rivals · solo uso interno |
| caminar_BR | MMC_caminar_BR | derivado | Walk_Fwd_C → BR | Marvel Rivals · solo uso interno |
| correr_B | MMC_correr_B | derivado | Run_Fwd_C → B | Marvel Rivals · solo uso interno |
| correr_L | MMC_correr_L | derivado | Run_Fwd_C → L | Marvel Rivals · solo uso interno |
| correr_R | MMC_correr_R | derivado | Run_Fwd_C → R | Marvel Rivals · solo uso interno |
| correr_FL | MMC_correr_FL | derivado | Run_Fwd_C → FL | Marvel Rivals · solo uso interno |
| correr_FR | MMC_correr_FR | derivado | Run_Fwd_C → FR | Marvel Rivals · solo uso interno |
| correr_BL | MMC_correr_BL | derivado | Run_Fwd_C → BL | Marvel Rivals · solo uso interno |
| correr_BR | MMC_correr_BR | derivado | Run_Fwd_C → BR | Marvel Rivals · solo uso interno |
| idleCombate | MMC_idleCombate | original | original:guardia (base Idle_C) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base Idle_C) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base Idle_C) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base Idle_C) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base Idle_C) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base Idle_C) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base Idle_C) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base Idle_C) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base Idle_C) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base Idle_C) | Original del proyecto |
| corte1 ★ | MMC_corte1 | original | original:garraD (base Idle_C) | Original del proyecto |
| corte2 ★ | MMC_corte2 | original | original:garraI (base Idle_C) | Original del proyecto |
| corteCruzado ★ | MMC_corteCruzado | original | original:garrasX (base Idle_C) | Original del proyecto |
| saltoOfensivo ★ | MMC_saltoOfensivo | original | original:abalanzarse (base Idle_C) | Original del proyecto |
| regeneracion ★ | MMC_regeneracion | original | original:regeneracion (base Idle_C) | Original del proyecto |
| berserker ★ | MMC_berserker | original | original:berserker (base Idle_C) | Original del proyecto |

## Iron Man

Archivo de partida: `assets-fuente/marvel_rivals_endgame_iron_man.glb` · altura de referencia 1.93 (unidades del archivo).

Revisión visual: Locomoción, vuelo direccional, repulsores, unibeam y misiles se reproducen sin deformaciones.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| vuelo_F ★ | MMC_vuelo_F | retarget | MAG:Fly_F_C | Marvel Rivals · solo uso interno |
| vuelo_B ★ | MMC_vuelo_B | retarget | MAG:Fly_B_C | Marvel Rivals · solo uso interno |
| vuelo_L ★ | MMC_vuelo_L | retarget | MAG:Fly_L_C | Marvel Rivals · solo uso interno |
| vuelo_R ★ | MMC_vuelo_R | retarget | MAG:Fly_R_C | Marvel Rivals · solo uso interno |
| vuelo_FL ★ | MMC_vuelo_FL | retarget | MAG:Fly_FL_C | Marvel Rivals · solo uso interno |
| vuelo_FR ★ | MMC_vuelo_FR | retarget | MAG:Fly_FR_C | Marvel Rivals · solo uso interno |
| vuelo_BL ★ | MMC_vuelo_BL | retarget | MAG:Fly_BL_C | Marvel Rivals · solo uso interno |
| vuelo_BR ★ | MMC_vuelo_BR | retarget | MAG:Fly_BR_C | Marvel Rivals · solo uso interno |
| vuelo_U ★ | MMC_vuelo_U | retarget | MAG:Fly_U_C | Marvel Rivals · solo uso interno |
| hover ★ | MMC_hover | retarget | MAG:Idle_C | Marvel Rivals · solo uso interno |
| aterrizajeVuelo ★ | MMC_aterrizajeVuelo | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| golpePropulsado ★ | MMC_golpePropulsado | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardia (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| despegue ★ | MMC_despegue | original | original:despegue (base MMC_idle) | Original del proyecto |
| propulsion ★ | MMC_propulsion | original | original:propulsion (base MMC_hover) | Original del proyecto |
| repulsor ★ | MMC_repulsor | original | original:repulsor (base MMC_idle) | Original del proyecto |
| repulsorDoble ★ | MMC_repulsorDoble | original | original:repulsorDoble (base MMC_idle) | Original del proyecto |
| unibeam ★ | MMC_unibeam | original | original:unibeam (base MMC_idle) | Original del proyecto |
| misiles ★ | MMC_misiles | original | original:misiles (base MMC_idle) | Original del proyecto |

## Spider-Man

Archivo de partida: `assets-fuente/spider_man__marvel_rivals.glb` · altura de referencia 178.245 (unidades del archivo).

Revisión visual: Todas las ranuras se reproducen. Clips CMU (patadas, voltereta, combo aéreo, esquiva arácnida) corregidos: pose de referencia = frame 0 de la toma (pose T) y ventana automática que ignora ese primer tramo; ya no flotan ni se salen de cuadro.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| balanceo ★ | MMC_balanceo | retarget | VEN:103551_Swing_Start | Marvel Rivals · solo uso interno |
| lanzarTelarana ★ | MMC_lanzarTelarana | retarget | VEN:103551_Fire_R | Marvel Rivals · solo uso interno |
| trepar ★ | MMC_trepar | retarget | VEN:Onwall_Idle | Marvel Rivals · solo uso interno |
| treparMovimiento ★ | MMC_treparMovimiento | retarget | VEN:103501_Wallrun_F | Marvel Rivals · solo uso interno |
| patadaAcrobatica ★ | MMC_patadaAcrobatica | retarget | CMU:90_05 [1.35–3.23 s] | CMU mocap · uso libre (también comercial) |
| patadaFrontal ★ | MMC_patadaFrontal | retarget | CMU:144_05 [4.02–5.57 s] | CMU mocap · uso libre (también comercial) |
| voltereta ★ | MMC_voltereta | retarget | CMU:90_08 [1.02–2.82 s] | CMU mocap · uso libre (también comercial) |
| comboAereo ★ | MMC_comboAereo | retarget | CMU:90_06 [2.62–4.57 s] | CMU mocap · uso libre (también comercial) |
| esquivaAracnida ★ | MMC_esquivaAracnida | retarget | CMU:90_19 [4.35–6.70 s] | CMU mocap · uso libre (también comercial) |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardiaArana (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| tironTelarana ★ | MMC_tironTelarana | original | original:tironTelarana (base MMC_idle) | Original del proyecto |

## Doctor Strange

Archivo de partida: `assets-fuente/doctor_strange__marvel_rivals.glb` · altura de referencia 203.334 (unidades del archivo).

Revisión visual: La 'varilla' que aparecía en las hojas era la capa vista de canto con material de una sola cara en la herramienta de revisión (el modelo usa doble cara); corregido en la herramienta. La capa no tiene física: en golpes y derribos se abre de forma rígida. Pendiente: simulación secundaria de capa (resorte) en la etapa de Strange.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| vuelo_F ★ | MMC_vuelo_F | retarget | MAG:Fly_F_C | Marvel Rivals · solo uso interno |
| vuelo_B ★ | MMC_vuelo_B | retarget | MAG:Fly_B_C | Marvel Rivals · solo uso interno |
| vuelo_L ★ | MMC_vuelo_L | retarget | MAG:Fly_L_C | Marvel Rivals · solo uso interno |
| vuelo_R ★ | MMC_vuelo_R | retarget | MAG:Fly_R_C | Marvel Rivals · solo uso interno |
| vuelo_FL ★ | MMC_vuelo_FL | retarget | MAG:Fly_FL_C | Marvel Rivals · solo uso interno |
| vuelo_FR ★ | MMC_vuelo_FR | retarget | MAG:Fly_FR_C | Marvel Rivals · solo uso interno |
| vuelo_BL ★ | MMC_vuelo_BL | retarget | MAG:Fly_BL_C | Marvel Rivals · solo uso interno |
| vuelo_BR ★ | MMC_vuelo_BR | retarget | MAG:Fly_BR_C | Marvel Rivals · solo uso interno |
| vuelo_U ★ | MMC_vuelo_U | retarget | MAG:Fly_U_C | Marvel Rivals · solo uso interno |
| hover ★ | MMC_hover | retarget | MAG:Idle_C | Marvel Rivals · solo uso interno |
| aterrizajeVuelo ★ | MMC_aterrizajeVuelo | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| hechizo ★ | MMC_hechizo | retarget | U1:Spell_Simple_Shoot | CC0 1.0 · Quaternius UAL1 |
| hechizoPesado ★ | MMC_hechizoPesado | retarget | MAG:103721_Projectile | Marvel Rivals · solo uso interno |
| ataqueDimensional ★ | MMC_ataqueDimensional | retarget | MAG:103773_Attack02 | Marvel Rivals · solo uso interno |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardiaHechicero (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| despegue ★ | MMC_despegue | original | original:despegue (base MMC_idle) | Original del proyecto |
| gestos ★ | MMC_gestos | original | original:gestosHechiceria (base MMC_idle) | Original del proyecto |
| portal ★ | MMC_portal | original | original:abrirPortal (base MMC_idle) | Original del proyecto |
| escudo ★ | MMC_escudo | original | original:escudoMistico (base MMC_idle) | Original del proyecto |
| levitacion ★ | MMC_levitacion | original | original:levitacionMeditacion (base MMC_idle) | Original del proyecto |
| proyeccionAstral ★ | MMC_proyeccionAstral | original | original:proyeccionAstral (base MMC_idle) | Original del proyecto |

## Deadpool

Archivo de partida: `assets-fuente/deadpool_-_marvel_rivals.glb` · altura de referencia 1.839 (unidades del archivo).

Revisión visual: Katanas, pistolas (apuntado a dos manos, disparo con retroceso leve, recarga), rodada y acrobacia CMU correctas. El retroceso del disparo es sutil; se refuerza con VFX en su etapa.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| katana1 ★ | MMC_katana1 | retarget | U2:Sword_Regular_A | CC0 1.0 · Quaternius UAL2 |
| katana2 ★ | MMC_katana2 | retarget | U2:Sword_Regular_B | CC0 1.0 · Quaternius UAL2 |
| katana3 ★ | MMC_katana3 | retarget | U2:Sword_Regular_C | CC0 1.0 · Quaternius UAL2 |
| katanaCombo ★ | MMC_katanaCombo | retarget | U2:Sword_Regular_Combo | CC0 1.0 · Quaternius UAL2 |
| disparo ★ | MMC_disparo | retarget | U1:Pistol_Shoot | CC0 1.0 · Quaternius UAL1 |
| apuntar ★ | MMC_apuntar | retarget | U1:Pistol_Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| recarga ★ | MMC_recarga | retarget | U1:Pistol_Reload | CC0 1.0 · Quaternius UAL1 |
| rodada ★ | MMC_rodada | retarget | U1:Roll | CC0 1.0 · Quaternius UAL1 |
| acrobacia ★ | MMC_acrobacia | retarget | CMU:90_02 [2.48–5.03 s] | CMU mocap · uso libre (también comercial) |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardia (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| cambioArma ★ | MMC_cambioArma | original | original:cambioArma (base MMC_idle) | Original del proyecto |
| giratorio ★ | MMC_giratorio | original | original:ataqueGiratorio (base MMC_idle) | Original del proyecto |
| gestoHumor ★ | MMC_gestoHumor | original | original:gestoHumor (base MMC_idle) | Original del proyecto |

## Daredevil

Archivo de partida: `assets-fuente/daredevil_-_marvel_rivals.glb` · altura de referencia 1.814 (unidades del archivo).

Revisión visual: Boxeo, patadas y artes marciales (CMU) apoyados en el suelo tras la corrección; bastón, cable, parry y contraparry correctos.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| jab ★ | MMC_jab | retarget | U1:Punch_Jab | CC0 1.0 · Quaternius UAL1 |
| cross ★ | MMC_cross | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| gancho ★ | MMC_gancho | retarget | U2:Melee_Hook | CC0 1.0 · Quaternius UAL2 |
| boxeoMocap ★ | MMC_boxeoMocap | retarget | CMU:144_20 [14.08–16.23 s] | CMU mocap · uso libre (también comercial) |
| patada ★ | MMC_patada | retarget | CMU:144_05 [4.02–5.57 s] | CMU mocap · uso libre (también comercial) |
| patadaSalto ★ | MMC_patadaSalto | retarget | CMU:90_05 [1.35–3.23 s] | CMU mocap · uso libre (también comercial) |
| artesMarciales ★ | MMC_artesMarciales | retarget | CMU:86_01 [34.42–36.97 s] | CMU mocap · uso libre (también comercial) |
| baston1 ★ | MMC_baston1 | retarget | U2:Sword_Regular_A | CC0 1.0 · Quaternius UAL2 |
| baston2 ★ | MMC_baston2 | retarget | U2:Sword_Regular_B | CC0 1.0 · Quaternius UAL2 |
| bastonCombo ★ | MMC_bastonCombo | retarget | U2:Sword_Regular_Combo | CC0 1.0 · Quaternius UAL2 |
| lanzarBaston ★ | MMC_lanzarBaston | retarget | U2:OverhandThrow | CC0 1.0 · Quaternius UAL2 |
| cable ★ | MMC_cable | retarget | VEN:103551_Swing_Start | Marvel Rivals · solo uso interno |
| parry ★ | MMC_parry | retarget | U2:Sword_Block | CC0 1.0 · Quaternius UAL2 |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardiaBoxeo (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| contraParry ★ | MMC_contraParry | original | original:riposte (base MMC_idle) | Original del proyecto |

## Ultron

Archivo de partida: `assets-fuente/ultron_-_marvel_rivals.glb` · altura de referencia 2.099 (unidades del archivo).

Revisión visual: Todas las ranuras correctas.

| Ranura | Clip | Tipo | Origen | Licencia |
|---|---|---|---|---|
| idle | MMC_idle | retarget | U1:Idle_Loop | CC0 1.0 · Quaternius UAL1 |
| caminar_F | MMC_caminar_F | retarget | U1:Walk_Loop | CC0 1.0 · Quaternius UAL1 |
| correr_F | MMC_correr_F | retarget | U1:Jog_Fwd_Loop | CC0 1.0 · Quaternius UAL1 |
| giro_L | MMC_giro_L | retarget | HUL:Turn_L90_C | Marvel Rivals · solo uso interno |
| giro_R | MMC_giro_R | retarget | HUL:Turn_R90_C | Marvel Rivals · solo uso interno |
| saltoInicio | MMC_saltoInicio | retarget | U1:Jump_Start | CC0 1.0 · Quaternius UAL1 |
| saltoAire | MMC_saltoAire | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| caida | MMC_caida | retarget | U1:Jump_Loop | CC0 1.0 · Quaternius UAL1 |
| aterrizaje | MMC_aterrizaje | retarget | U1:Jump_Land | CC0 1.0 · Quaternius UAL1 |
| esquiva_L | MMC_esquiva_L | retarget | VEN:103551_Dash_L | Marvel Rivals · solo uso interno |
| esquiva_R | MMC_esquiva_R | retarget | VEN:103551_Dash_R | Marvel Rivals · solo uso interno |
| contraataque | MMC_contraataque | retarget | U1:Punch_Cross | CC0 1.0 · Quaternius UAL1 |
| golpeLigero | MMC_golpeLigero | retarget | U1:Hit_Chest | CC0 1.0 · Quaternius UAL1 |
| derribo | MMC_derribo | retarget | U2:Hit_Knockback | CC0 1.0 · Quaternius UAL2 |
| recuperacion | MMC_recuperacion | retarget | U2:LayToIdle | CC0 1.0 · Quaternius UAL2 |
| ko | MMC_ko | retarget | U1:Death01 | CC0 1.0 · Quaternius UAL1 |
| entrada | MMC_entrada | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| asistencia | MMC_asistencia | retarget | U2:NinjaJump_Start | CC0 1.0 · Quaternius UAL2 |
| vuelo_F ★ | MMC_vuelo_F | retarget | MAG:Fly_F_C | Marvel Rivals · solo uso interno |
| vuelo_B ★ | MMC_vuelo_B | retarget | MAG:Fly_B_C | Marvel Rivals · solo uso interno |
| vuelo_L ★ | MMC_vuelo_L | retarget | MAG:Fly_L_C | Marvel Rivals · solo uso interno |
| vuelo_R ★ | MMC_vuelo_R | retarget | MAG:Fly_R_C | Marvel Rivals · solo uso interno |
| vuelo_FL ★ | MMC_vuelo_FL | retarget | MAG:Fly_FL_C | Marvel Rivals · solo uso interno |
| vuelo_FR ★ | MMC_vuelo_FR | retarget | MAG:Fly_FR_C | Marvel Rivals · solo uso interno |
| vuelo_BL ★ | MMC_vuelo_BL | retarget | MAG:Fly_BL_C | Marvel Rivals · solo uso interno |
| vuelo_BR ★ | MMC_vuelo_BR | retarget | MAG:Fly_BR_C | Marvel Rivals · solo uso interno |
| vuelo_U ★ | MMC_vuelo_U | retarget | MAG:Fly_U_C | Marvel Rivals · solo uso interno |
| hover ★ | MMC_hover | retarget | MAG:Idle_C | Marvel Rivals · solo uso interno |
| aterrizajeVuelo ★ | MMC_aterrizajeVuelo | retarget | U2:NinjaJump_Land | CC0 1.0 · Quaternius UAL2 |
| disparo ★ | MMC_disparo | retarget | MAG:103773_Attack01 | Marvel Rivals · solo uso interno |
| golpe1 ★ | MMC_golpe1 | retarget | HUL:101211_Punch_03 | Marvel Rivals · solo uso interno |
| golpe2 ★ | MMC_golpe2 | retarget | HUL:101211_Punch_02 | Marvel Rivals · solo uso interno |
| drones ★ | MMC_drones | retarget | MAG:103731_Manipulation_Start | Marvel Rivals · solo uso interno |
| caminar_B | MMC_caminar_B | derivado | MMC_caminar_F → B | CC0 1.0 · Quaternius UAL1 |
| caminar_L | MMC_caminar_L | derivado | MMC_caminar_F → L | CC0 1.0 · Quaternius UAL1 |
| caminar_R | MMC_caminar_R | derivado | MMC_caminar_F → R | CC0 1.0 · Quaternius UAL1 |
| caminar_FL | MMC_caminar_FL | derivado | MMC_caminar_F → FL | CC0 1.0 · Quaternius UAL1 |
| caminar_FR | MMC_caminar_FR | derivado | MMC_caminar_F → FR | CC0 1.0 · Quaternius UAL1 |
| caminar_BL | MMC_caminar_BL | derivado | MMC_caminar_F → BL | CC0 1.0 · Quaternius UAL1 |
| caminar_BR | MMC_caminar_BR | derivado | MMC_caminar_F → BR | CC0 1.0 · Quaternius UAL1 |
| correr_B | MMC_correr_B | derivado | MMC_correr_F → B | CC0 1.0 · Quaternius UAL1 |
| correr_L | MMC_correr_L | derivado | MMC_correr_F → L | CC0 1.0 · Quaternius UAL1 |
| correr_R | MMC_correr_R | derivado | MMC_correr_F → R | CC0 1.0 · Quaternius UAL1 |
| correr_FL | MMC_correr_FL | derivado | MMC_correr_F → FL | CC0 1.0 · Quaternius UAL1 |
| correr_FR | MMC_correr_FR | derivado | MMC_correr_F → FR | CC0 1.0 · Quaternius UAL1 |
| correr_BL | MMC_correr_BL | derivado | MMC_correr_F → BL | CC0 1.0 · Quaternius UAL1 |
| correr_BR | MMC_correr_BR | derivado | MMC_correr_F → BR | CC0 1.0 · Quaternius UAL1 |
| idleCombate | MMC_idleCombate | original | original:guardia (base MMC_idle) | Original del proyecto |
| dash | MMC_dash | original | original:dash (base MMC_idle) | Original del proyecto |
| esquiva_F | MMC_esquiva_F | original | original:embestidaCorta (base MMC_idle) | Original del proyecto |
| esquiva_B | MMC_esquiva_B | original | original:saltoAtras (base MMC_idle) | Original del proyecto |
| bloqueo | MMC_bloqueo | original | original:bloqueoBrazos (base MMC_idle) | Original del proyecto |
| golpeFuerte | MMC_golpeFuerte | original | original:golpeTambaleo (base MMC_idle) | Original del proyecto |
| lanzado | MMC_lanzado | original | original:lanzadoAire (base MMC_idle) | Original del proyecto |
| victoria | MMC_victoria | original | original:victoriaPuno (base MMC_idle) | Original del proyecto |
| derrota | MMC_derrota | original | original:derrotaRodilla (base MMC_idle) | Original del proyecto |
| relevo | MMC_relevo | original | original:relevoSalida (base MMC_idle) | Original del proyecto |
| despegue ★ | MMC_despegue | original | original:despegue (base MMC_idle) | Original del proyecto |
| disparoDoble ★ | MMC_disparoDoble | original | original:repulsorDoble (base MMC_idle) | Original del proyecto |
| autorreparacion ★ | MMC_autorreparacion | original | original:regeneracion (base MMC_idle) | Original del proyecto |
| pulso ★ | MMC_pulso | original | original:pulsoEnergia (base MMC_idle) | Original del proyecto |

★ = animación exclusiva del personaje.
