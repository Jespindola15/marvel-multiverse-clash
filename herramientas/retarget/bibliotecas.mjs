// Bibliotecas de animación de los 13 personajes (0.5).
//
// Cada entrada declara, por "ranura" (idle, caminar_F, golpeLigero, repulsor…), de
// dónde sale la animación:
//   { r: "FUENTE:clip", desde, hasta, vel, enSitio, pies, apoyo }   → retargeting
//   { o: "nombreOriginal" }                                         → animación original (keyframes + IK)
//   { d: "ranuraBase", modo: "L"|"R"|"B"|"FL"|"FR"|"BL"|"BR" }       → dirección derivada (orientación del tren inferior)
//   { nativo: "clip" }                                              → clip propio del modelo (se conserva)
//
// FUENTES y licencias (ver docs/ANIMACIONES-ROSTER.md):
//   U1/U2  Quaternius Universal Animation Library 1 y 2 · CC0 1.0
//   CMU    CMU Graphics Lab Motion Capture Database (conversión BVH de B. Hahne) · uso libre,
//          incluido comercial ("free for use in research and commercial projects")
//   VEN/HUL/MAG/THO/TOR/BPA/WOL  clips de los modelos de Marvel Rivals provistos por el
//          usuario · misma restricción que los modelos: SOLO USO INTERNO
//   original  creada para este proyecto (poses clave + IK) · propia

const U1 = "U1", U2 = "U2";
export const FUENTES = {
  U1: { archivo: "/home/claude/descargas/ual/ual1/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb", licencia: "CC0 1.0 · Quaternius UAL1", url: "https://opengameart.org/content/universal-animation-library" },
  U2: { archivo: "/home/claude/descargas/ual/ual2/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb", licencia: "CC0 1.0 · Quaternius UAL2", url: "https://opengameart.org/content/universal-animation-library-2" },
  CMU: { archivo: (id) => `/home/claude/descargas/cmu-glb/cmu_${id}.glb`, clip: (id) => `CMU_${id}`, licencia: "CMU mocap · uso libre (también comercial)", url: "http://mocap.cs.cmu.edu/ · https://github.com/Shriinivas/cmubvh" },
  VEN: { archivo: "public/modelos/venom-completo.glb", licencia: "Marvel Rivals · solo uso interno" },
  HUL: { archivo: "assets-fuente/hulk__marvel_rivals.glb", licencia: "Marvel Rivals · solo uso interno" },
  MAG: { archivo: "public/modelos/magneto-completo.glb", licencia: "Marvel Rivals · solo uso interno" },
  THO: { archivo: "assets-fuente/thor__marvel_rivals.glb", licencia: "Marvel Rivals · solo uso interno" },
  TOR: { archivo: "assets-fuente/human_torch__marvel_rivals.glb", licencia: "Marvel Rivals · solo uso interno" },
  BPA: { archivo: "assets-fuente/black_panther_-_marvel_rivals_-_animated.glb", licencia: "Marvel Rivals · solo uso interno" },
  WOL: { archivo: "assets-fuente/wolverine_-_marvel_rivals_-_animated.glb", licencia: "Marvel Rivals · solo uso interno" },
};

// Ranuras universales obligatorias (documento "FULL ROSTER ANIMATION PIPELINE", §4).
export const UNIVERSALES = [
  "idle", "idleCombate",
  "caminar_F", "caminar_B", "caminar_L", "caminar_R", "caminar_FL", "caminar_FR", "caminar_BL", "caminar_BR",
  "correr_F", "correr_B", "correr_L", "correr_R", "correr_FL", "correr_FR", "correr_BL", "correr_BR",
  "giro_L", "giro_R", "saltoInicio", "saltoAire", "caida", "aterrizaje", "dash",
  "esquiva_L", "esquiva_R", "esquiva_F", "esquiva_B", "bloqueo", "contraataque",
  "golpeLigero", "golpeFuerte", "lanzado", "derribo", "recuperacion", "ko",
  "victoria", "derrota", "entrada", "asistencia", "relevo",
];

const DIRS = ["B", "L", "R", "FL", "FR", "BL", "BR"];
const derivados = (base) => Object.fromEntries(DIRS.map((d) => [`${base}_${d}`, { d: `${base}_F`, modo: d }]));

// Plantilla humana (personajes sin clips propios). Las ranuras se pueden sobrescribir.
const HUMANO = {
  idle: { r: `${U1}:Idle_Loop`, pies: true },
  idleCombate: { o: "guardia" },
  caminar_F: { r: `${U1}:Walk_Loop`, enSitio: true }, ...derivados("caminar"),
  correr_F: { r: `${U1}:Jog_Fwd_Loop`, enSitio: true }, ...derivados("correr"),
  giro_L: { r: "HUL:Turn_L90_C", pies: true }, giro_R: { r: "HUL:Turn_R90_C", pies: true },
  saltoInicio: { r: `${U1}:Jump_Start` }, saltoAire: { r: `${U1}:Jump_Loop`, apoyo: "libre" }, caida: { r: `${U1}:Jump_Loop`, desde: 1.2, apoyo: "libre" },
  aterrizaje: { r: `${U1}:Jump_Land` },
  dash: { o: "dash" },
  esquiva_L: { r: "VEN:103551_Dash_L" }, esquiva_R: { r: "VEN:103551_Dash_R" }, esquiva_F: { o: "embestidaCorta" }, esquiva_B: { o: "saltoAtras" },
  bloqueo: { o: "bloqueoBrazos" }, contraataque: { r: `${U1}:Punch_Cross`, vel: 1.25 },
  golpeLigero: { r: `${U1}:Hit_Chest` }, golpeFuerte: { o: "golpeTambaleo" },
  lanzado: { o: "lanzadoAire" },
  derribo: { r: `${U2}:Hit_Knockback`, enSitio: true },
  recuperacion: { r: `${U2}:LayToIdle` },
  ko: { r: `${U1}:Death01` },
  victoria: { o: "victoriaPuno" }, derrota: { o: "derrotaRodilla" },
  entrada: { r: `${U2}:NinjaJump_Land` }, asistencia: { r: `${U2}:NinjaJump_Start` }, relevo: { o: "relevoSalida" },
};

// Plantilla de vuelo (personajes que vuelan o levitan): clips direccionales de Magneto.
const VUELO = {
  vuelo_F: { r: "MAG:Fly_F_C", apoyo: "libre" }, vuelo_B: { r: "MAG:Fly_B_C", apoyo: "libre" },
  vuelo_L: { r: "MAG:Fly_L_C", apoyo: "libre" }, vuelo_R: { r: "MAG:Fly_R_C", apoyo: "libre" },
  vuelo_FL: { r: "MAG:Fly_FL_C", apoyo: "libre" }, vuelo_FR: { r: "MAG:Fly_FR_C", apoyo: "libre" },
  vuelo_BL: { r: "MAG:Fly_BL_C", apoyo: "libre" }, vuelo_BR: { r: "MAG:Fly_BR_C", apoyo: "libre" },
  vuelo_U: { r: "MAG:Fly_U_C", apoyo: "libre" }, hover: { r: "MAG:Idle_C", apoyo: "libre" },
  despegue: { o: "despegue" }, aterrizajeVuelo: { r: `${U2}:NinjaJump_Land` },
};

export const BIBLIOTECAS = {
  // ----------------------------------------------------------------- con clips propios
  venom: {
    archivo: "public/modelos/venom-completo.glb", nativo: true,
    ranuras: {
      idle: { nativo: "Idle_C" }, idleCombate: { nativo: "Idle_C" },
      caminar_F: { nativo: "Walk_Fwd_C" }, caminar_B: { nativo: "Walk_Bwd_C" }, caminar_FL: { nativo: "Walk_LF_C" }, caminar_FR: { nativo: "Walk_RF_C" }, caminar_BL: { nativo: "Walk_LB_C" }, caminar_BR: { nativo: "Walk_RB_C" },
      caminar_L: { d: "caminar_F", modo: "L" }, caminar_R: { d: "caminar_F", modo: "R" },
      correr_F: { nativo: "Run_Fwd_C" }, correr_B: { nativo: "Run_Bwd_C" }, correr_FL: { nativo: "Run_LF_C" }, correr_FR: { nativo: "Run_RF_C" }, correr_BL: { nativo: "Run_LB_C" }, correr_BR: { nativo: "Run_RB_C" },
      correr_L: { d: "correr_F", modo: "L" }, correr_R: { d: "correr_F", modo: "R" },
      giro_L: { nativo: "Turn_L90_C" }, giro_R: { nativo: "Turn_R90_C" },
      saltoInicio: { nativo: "Jump_Start_C" }, saltoAire: { nativo: "Jump_Falling_C" }, caida: { nativo: "Jump_Falling_C" }, aterrizaje: { nativo: "Jump_Land_C" },
      dash: { nativo: "103551_Ground_Flight_Loop_C" }, esquiva_L: { nativo: "103551_Dash_L" }, esquiva_R: { nativo: "103551_Dash_R" },
      esquiva_F: { o: "embestidaCorta" }, esquiva_B: { o: "saltoAtras" },
      bloqueo: { nativo: "Repulse_Loop" }, contraataque: { nativo: "103511_Attack01" },
      golpeLigero: { r: `${U1}:Hit_Chest` }, golpeFuerte: { nativo: "Repulse_End" }, lanzado: { nativo: "Knockout" },
      derribo: { nativo: "SmashLieDown" }, recuperacion: { nativo: "SmashRecover" }, ko: { nativo: "Dead_B" },
      victoria: { nativo: "Emote_10350012010" }, derrota: { o: "derrotaRodilla" }, entrada: { nativo: "Fight_Start" },
      asistencia: { nativo: "103551_Swing_Start" }, relevo: { o: "relevoSalida" },
      golpesSimbionte: { nativo: "103511_Attack01" }, tentaculos: { nativo: "103521_Tentacles_01" }, balanceo: { nativo: "103551_Swing_Start" },
      trepar: { nativo: "Onwall_Idle" }, agarre: { nativo: "103541_Shackle" }, descendente: { nativo: "103531_Descent_End" }, expansion: { nativo: "103581_Symbiote" },
    },
  },
  hulk: {
    archivo: "public/modelos/hulk-completo.glb", nativo: true,
    ranuras: {
      idle: { nativo: "Idle_C" }, idleCombate: { nativo: "101197_Idle" },
      caminar_F: { nativo: "Walk_Fwd_C" }, caminar_B: { nativo: "Walk_Bwd_C" }, caminar_FL: { nativo: "Walk_LF_C" }, caminar_FR: { nativo: "Walk_RF_C" }, caminar_BL: { nativo: "Walk_LB_C" }, caminar_BR: { nativo: "Walk_RB_C" },
      caminar_L: { d: "caminar_F", modo: "L" }, caminar_R: { d: "caminar_F", modo: "R" },
      correr_F: { nativo: "Run_Fwd_C" }, correr_B: { nativo: "Run_Bwd_C" }, correr_FL: { nativo: "Run_LF_C" }, correr_FR: { nativo: "Run_RF_C" }, correr_BL: { nativo: "Run_LB_C" }, correr_BR: { nativo: "Run_RB_C" },
      correr_L: { d: "correr_F", modo: "L" }, correr_R: { d: "correr_F", modo: "R" },
      giro_L: { nativo: "Turn_L90_C" }, giro_R: { nativo: "Turn_R90_C" },
      saltoInicio: { nativo: "Jump_Start_C" }, saltoAire: { nativo: "Jump_Falling_C" }, caida: { nativo: "Jump_Falling_C" }, aterrizaje: { nativo: "Jump_Land_C" },
      dash: { nativo: "101197_Run" },
      esquiva_L: { r: "VEN:103551_Dash_L" }, esquiva_R: { r: "VEN:103551_Dash_R" }, esquiva_F: { o: "embestidaCorta" }, esquiva_B: { o: "saltoAtras" },
      bloqueo: { nativo: "Repulse_Loop" }, contraataque: { nativo: "101211_Punch_03" },
      golpeLigero: { r: `${U1}:Hit_Chest` }, golpeFuerte: { nativo: "Repulse_End" }, lanzado: { nativo: "Knockout" },
      derribo: { nativo: "SmashLieDown" }, recuperacion: { nativo: "SmashRecover" }, ko: { nativo: "Dead_B" },
      victoria: { nativo: "Emote_10115012021" }, derrota: { o: "derrotaRodilla" }, entrada: { nativo: "101291_Jump_Attack_Recovery" },
      asistencia: { nativo: "101291_Jump_Attack_Start" }, relevo: { o: "relevoSalida" },
      punetazos: { nativo: "101211_Punch_01" }, agarre: { nativo: "101281_Pickup_Large" }, lanzamiento: { nativo: "101282_Throw_Large" },
      aplausoSonico: { nativo: "101221_GammaLightning" }, saltoGigante: { nativo: "101291_Jump_Attack_Start" }, golpeSuelo: { nativo: "101241_GammaCage_Release" },
      furiaGamma: { nativo: "101231_GammaShield_T" },
    },
  },
  magneto: {
    archivo: "public/modelos/magneto-completo.glb", nativo: true,
    ranuras: {
      idle: { nativo: "Idle_C" }, idleCombate: { nativo: "103751_Small_Absorb_Loop" },
      caminar_F: { nativo: "Fly_F_C" }, caminar_B: { nativo: "Fly_B_C" }, caminar_L: { nativo: "Fly_L_C" }, caminar_R: { nativo: "Fly_R_C" },
      caminar_FL: { nativo: "Fly_FL_C" }, caminar_FR: { nativo: "Fly_FR_C" }, caminar_BL: { nativo: "Fly_BL_C" }, caminar_BR: { nativo: "Fly_BR_C" },
      correr_F: { nativo: "Fly_F_C" }, correr_B: { nativo: "Fly_B_C" }, correr_L: { nativo: "Fly_L_C" }, correr_R: { nativo: "Fly_R_C" },
      correr_FL: { nativo: "Fly_FL_C" }, correr_FR: { nativo: "Fly_FR_C" }, correr_BL: { nativo: "Fly_BL_C" }, correr_BR: { nativo: "Fly_BR_C" },
      giro_L: { nativo: "Turn_L_Float_C" }, giro_R: { nativo: "Turn_R_Float_C" },
      saltoInicio: { nativo: "Jump_Start_C" }, saltoAire: { nativo: "Jump_Falling_C" }, caida: { nativo: "Jump_Falling_C" }, aterrizaje: { nativo: "Jump_Land_C" },
      dash: { nativo: "Fly_F_C" }, esquiva_L: { nativo: "Fly_L_C" }, esquiva_R: { nativo: "Fly_R_C" }, esquiva_F: { nativo: "Fly_FU_C" }, esquiva_B: { nativo: "Fly_BU_C" },
      bloqueo: { nativo: "103741_Shield" }, contraataque: { nativo: "103771_MeleeAttack" },
      golpeLigero: { nativo: "Repulse_End" }, golpeFuerte: { nativo: "Repulse_End" }, lanzado: { nativo: "Knockout" },
      derribo: { nativo: "SmashLieDown" }, recuperacion: { nativo: "SmashRecover" }, ko: { nativo: "Dead_B" },
      victoria: { nativo: "Emote_10370012010" }, derrota: { o: "derrotaRodilla" }, entrada: { nativo: "103791_Activate" },
      asistencia: { nativo: "Fly_U_C" }, relevo: { o: "relevoSalida" },
      levitacion: { nativo: "Idle_C" }, vueloMultidireccional: { nativo: "Fly_F_C" }, manipulacion: { nativo: "103731_Manipulation_Loop" },
      atraccion: { nativo: "103751_Small_Absorb_Loop" }, repulsion: { nativo: "103711_Control_One" }, escudo: { nativo: "103741_Shield" },
      lanzarEstructura: { nativo: "103761_Meteorite_Release" },
    },
  },
  thor: {
    archivo: "assets-fuente/thor__marvel_rivals.glb", nativo: true,
    ranuras: {
      ...HUMANO, ...VUELO,
      idle: { nativo: "Idle_C" }, caminar_F: { nativo: "Walk_Fwd_C", enSitio: true }, correr_F: { nativo: "Run_Fwd_C", enSitio: true },
      combo1: { r: `${U2}:Sword_Regular_A`, vel: 0.85 }, combo2: { r: `${U2}:Sword_Regular_B`, vel: 0.85 }, combo3: { r: `${U2}:Sword_Regular_C`, vel: 0.9 },
      lanzarMartillo: { r: `${U2}:OverhandThrow` }, recibirMartillo: { o: "recibirObjeto" },
      invocarRayos: { o: "invocarRayo" }, vueloAsistido: { o: "vueloMartillo" }, descendente: { r: "VEN:103531_Descent_End" },
      canalizacion: { nativo: "103961_ThunderRelease_Loop" },
    },
  },
  human_torch: {
    archivo: "assets-fuente/human_torch__marvel_rivals.glb", nativo: true,
    ranuras: {
      ...HUMANO, ...VUELO,
      idle: { nativo: "Idle_C" }, hover: { nativo: "Idle_C" },
      transformacion: { nativo: "HoverToFull" }, lanzarFuego: { r: "MAG:103773_Attack01" }, bolaFuego: { r: "MAG:103721_Projectile" },
      corrienteLlamas: { nativo: "101731_FlowFlame_Loop_F" }, propulsion: { o: "propulsion" }, supernova: { nativo: "101761_Supernova" },
    },
  },
  black_panther: {
    archivo: "assets-fuente/black_panther_-_marvel_rivals_-_animated.glb", nativo: true,
    ranuras: {
      ...HUMANO,
      idle: { nativo: "Idle_C" }, caminar_F: { nativo: "Walk_Fwd_C", enSitio: true }, correr_F: { nativo: "Run_Fwd_C", enSitio: true },
      garras1: { o: "garraD" }, garras2: { o: "garraI" }, garrasCruzadas: { o: "garrasX" },
      carreraFelina: { nativo: "Run_Fwd_N" }, saltoAtaque: { nativo: "102671_Leopard" },
      parkour1: { r: "CMU:90_08", auto: 1.4 }, parkour2: { r: "CMU:127_23", auto: 1.8 },
      descargaCinetica: { o: "descargaCinetica" }, embestidaAcrobatica: { r: "CMU:90_14", auto: 1.6 },
    },
  },
  wolverine: {
    archivo: "assets-fuente/wolverine_-_marvel_rivals_-_animated.glb", nativo: true,
    ranuras: {
      ...HUMANO,
      idle: { nativo: "Idle_C" }, caminar_F: { nativo: "Walk_Fwd_C", enSitio: true }, correr_F: { nativo: "Run_Fwd_C", enSitio: true },
      corte1: { o: "garraD" }, corte2: { o: "garraI" }, corteCruzado: { o: "garrasX" }, embestida: { r: `${U2}:Shield_Dash_RM`, enSitio: true },
      saltoOfensivo: { o: "abalanzarse" }, regeneracion: { o: "regeneracion" }, berserker: { o: "berserker" },
    },
  },
  // ----------------------------------------------------------------- sin clips propios
  iron_man: {
    archivo: "assets-fuente/marvel_rivals_endgame_iron_man.glb",
    ranuras: {
      ...HUMANO, ...VUELO,
      propulsion: { o: "propulsion" }, repulsor: { o: "repulsor" }, repulsorDoble: { o: "repulsorDoble" }, unibeam: { o: "unibeam" },
      misiles: { o: "misiles" }, golpePropulsado: { r: `${U1}:Punch_Cross`, vel: 0.9 },
    },
  },
  spider_man: {
    archivo: "assets-fuente/spider_man__marvel_rivals.glb",
    ranuras: {
      ...HUMANO,
      idleCombate: { o: "guardiaArana" },
      balanceo: { r: "VEN:103551_Swing_Start", apoyo: "libre" }, lanzarTelarana: { r: "VEN:103551_Fire_R" },
      trepar: { r: "VEN:Onwall_Idle", apoyo: "libre" }, treparMovimiento: { r: "VEN:103501_Wallrun_F", apoyo: "libre" },
      patadaAcrobatica: { r: "CMU:90_05", auto: 1.3 }, patadaFrontal: { r: "CMU:144_05", auto: 1.0 },
      tironTelarana: { o: "tironTelarana" }, voltereta: { r: "CMU:90_08", auto: 1.4 },
      comboAereo: { r: "CMU:90_06", auto: 1.4, apoyo: "libre" }, esquivaAracnida: { r: "CMU:90_19", auto: 1.8 },
    },
  },
  doctor_strange: {
    archivo: "assets-fuente/doctor_strange__marvel_rivals.glb",
    ranuras: {
      ...HUMANO, ...VUELO,
      idleCombate: { o: "guardiaHechicero" },
      gestos: { o: "gestosHechiceria" }, portal: { o: "abrirPortal" }, escudo: { o: "escudoMistico" },
      hechizo: { r: `${U1}:Spell_Simple_Shoot` }, hechizoPesado: { r: "MAG:103721_Projectile" },
      levitacion: { o: "levitacionMeditacion" }, proyeccionAstral: { o: "proyeccionAstral" }, ataqueDimensional: { r: "MAG:103773_Attack02" },
    },
  },
  deadpool: {
    archivo: "assets-fuente/deadpool_-_marvel_rivals.glb",
    ranuras: {
      ...HUMANO,
      katana1: { r: `${U2}:Sword_Regular_A` }, katana2: { r: `${U2}:Sword_Regular_B` }, katana3: { r: `${U2}:Sword_Regular_C` }, katanaCombo: { r: `${U2}:Sword_Regular_Combo` },
      disparo: { r: `${U1}:Pistol_Shoot` }, apuntar: { r: `${U1}:Pistol_Idle_Loop` }, recarga: { r: `${U1}:Pistol_Reload` },
      cambioArma: { o: "cambioArma" }, rodada: { r: `${U1}:Roll`, enSitio: true }, giratorio: { o: "ataqueGiratorio" },
      acrobacia: { r: "CMU:90_02", auto: 2.0 }, gestoHumor: { o: "gestoHumor" },
    },
  },
  daredevil: {
    archivo: "assets-fuente/daredevil_-_marvel_rivals.glb",
    ranuras: {
      ...HUMANO,
      idleCombate: { o: "guardiaBoxeo" },
      jab: { r: `${U1}:Punch_Jab`, vel: 1.2 }, cross: { r: `${U1}:Punch_Cross`, vel: 1.2 }, gancho: { r: `${U2}:Melee_Hook` },
      boxeoMocap: { r: "CMU:144_20", auto: 1.6 }, patada: { r: "CMU:144_05", auto: 1.0 }, patadaSalto: { r: "CMU:90_05", auto: 1.3 },
      artesMarciales: { r: "CMU:86_01", auto: 2.0 },
      baston1: { r: `${U2}:Sword_Regular_A`, vel: 1.15 }, baston2: { r: `${U2}:Sword_Regular_B`, vel: 1.15 }, bastonCombo: { r: `${U2}:Sword_Regular_Combo`, vel: 1.1 },
      lanzarBaston: { r: `${U2}:OverhandThrow` }, cable: { r: "VEN:103551_Swing_Start", apoyo: "libre" },
      parry: { r: `${U2}:Sword_Block` }, contraParry: { o: "riposte" },
    },
  },
  ultron: {
    archivo: "assets-fuente/ultron_-_marvel_rivals.glb",
    ranuras: {
      ...HUMANO, ...VUELO,
      disparo: { r: "MAG:103773_Attack01" }, disparoDoble: { o: "repulsorDoble" }, golpe1: { r: "HUL:101211_Punch_03", vel: 1.2 }, golpe2: { r: "HUL:101211_Punch_02", vel: 1.2 },
      drones: { r: "MAG:103731_Manipulation_Start" }, autorreparacion: { o: "regeneracion" }, pulso: { o: "pulsoEnergia" },
    },
  },
};

// ================================================================== 0.9 · ampliación masiva
// Catálogo CMU segmentado (catalogo-09.mjs), animaciones originales nuevas
// (originales-09.mjs) y clips de los modelos de Venom/Hulk/Magneto (solo uso interno)
// que se reutilizan por retargeting. Las direcciones derivadas no cuentan como clips nuevos.
import { CATALOGO, COMUN, tomar } from "./catalogo-09.mjs";
const o = (nombre) => ({ o: nombre });
const REACCIONES_09 = {
  golpeEspalda: o("golpeEspalda"), golpeIzquierda: o("golpeIzquierda"), golpeDerecha: o("golpeDerecha"),
  golpeMedio: o("golpeMedio"), rebotePared: o("rebotePared"),
};
const HUMANO_09 = { ...tomar(COMUN), ...REACCIONES_09, aturdido: o("aturdidoHumano") };
const VEN = (c, extra = {}) => ({ r: `VEN:${c}`, ...extra });
const HUL = (c, extra = {}) => ({ r: `HUL:${c}`, ...extra });
const MAG = (c, extra = {}) => ({ r: `MAG:${c}`, ...extra });
const nat = (c) => ({ nativo: c });

const AMPLIACION_09 = {
  spider_man: {
    ...HUMANO_09,
    ...tomar("p_jab", "p_unoDos", "p_tresGolpes", "k_circularD", "k_circularI", "k_frontalD", "k_lateralD", "k_lateralI", "k_alta", "k_dobles", "k_giroSaltado", "k_baja",
      "a_saltoGiroPatada", "a_patadaGiroSalto", "a_mortalAtras", "a_mortalAtras2", "a_ruedaMortal", "a_flipManos", "a_mortalTwist", "a_kickflip", "a_patadasMano",
      "a_breakGiro", "a_flipAtrasManos", "a_rueda", "a_patadaSalto3", "a_rodadaPiernas", "s_180", "s_360", "s_alto", "s_giro", "s_twist", "t_lanzar", "r_caidaGiro", "r_rodarSuelo"),
    aterrizajeArana: o("aterrizajeArana"), patadaDosPies: o("patadaDosPies"), impulsoDoble: o("impulsoDoble"), patadaPared: o("patadaPared"), barridoArana: o("barridoArana"),
    lanzarTelaranaI: VEN("103551_Fire_L"), balanceo2: VEN("103551_Swing_Start_02", { apoyo: "libre" }), saltoDePared: VEN("Onwall_To_Jump", { apoyo: "libre" }),
    agachadoArana: VEN("103501_LowCrawl_Idle_L"), saltoDesdeAgachado: VEN("LowCrawl_To_Jump", { apoyo: "libre" }),
  },
  venom: {
    ...tomar(COMUN), ...REACCIONES_09,
    ...tomar("c_oso", "c_mono", "c_mono2", "p_martillazo", "p_volado", "r_caidaGiro"),
    zarpazoBestialD: o("zarpazoBestialD"), zarpazoBestialI: o("zarpazoBestialI"), azoteDoble: o("azoteDoble"), embestidaAgachada: o("embestidaAgachada"),
    saltoBestial: o("saltoBestial"), rugido: o("rugidoVenom"), mordida: o("mordida"),
    aturdido: nat("Giddiness"), agachado: nat("103501_LowCrawl_Idle_L"), agachadoMover: nat("103501_LowCrawl_Move"), agachadoSalto: nat("LowCrawl_To_Jump"),
    aAgachado: nat("Move_To_LowCrawl_F"), saltoPared: nat("Onwall_To_Jump"), frenado: nat("Stop_Fwd_C"), frenadoB: nat("Stop_Bwd_C"),
    tentaculos2: nat("103521_Tentacles_02"), ataque2: nat("103511_Attack02"), ataque3: nat("103511_Attack03"), disparoTentI: nat("103551_Fire_L"), disparoTentD: nat("103551_Fire_R"),
    devorarInicio: nat("103571_Devouring_Start"), devorarFin: nat("103571_Devouring_Appear"), vueloSuelo: nat("103551_Ground_Flight_Start_C"), vueloSueloFin: nat("103551_Ground_Flight_End_C"),
    descensoInicio: nat("103531_Descent_Start"), descensoBucle: nat("103531_Descent_Loop"), golpeAire: nat("KnockOut_Float"), tumbarse: nat("LieDownStart"),
    koF: nat("Dead_F"), koL: nat("Dead_L"), koR: nat("Dead_R"), emote2: nat("Emote_10355012020"), emote3: nat("Emote_10353002040"), aplastado: nat("Smashing"),
  },
  hulk: {
    ...tomar(COMUN), ...REACCIONES_09,
    ...tomar("p_martillazo", "p_volado", "p_rafaga", "p_potente", "c_oso", "t_lanzar", "r_caidaGiro"),
    aplastamientoDoble: o("aplastamientoDoble"), embestidaHombro: o("embestidaHombro"), pisoton: o("pisoton"), rugido: o("rugidoHulk"), uppercutGamma: o("uppercutGamma"),
    aturdido: nat("Giddiness"), punetazo2: nat("101211_Punch_02"), punetazo3: nat("101211_Punch_03"), punetazo4: nat("101211_Punch_04"),
    giroPunoI: nat("101211_Punch_Turn_L"), giroPunoD: nat("101211_Punch_Turn_R"), saltoAtaqueI: nat("101291_Jump_Attack_L_Start"), saltoAtaqueD: nat("101291_Jump_Attack_R_Start"),
    saltoAtaqueCae: nat("101291_Jump_Attack_Land"), saltoAtaqueFlota: nat("101291_Jump_Attack_Float"), lanzarEscudo: nat("101282_Throw_Shield"), levantarEscudo: nat("101281_Pickup_Shield"),
    sostener: nat("101281_Idle_Large"), soltar: nat("101281_Dowm_Large"), trepaAtaque: nat("101271_Climb_R_Attack_F"), trepaAtaqueI: nat("101271_Climb_L_Attack_F"),
    perfusion: nat("101196_GammaPerfuse"), frenado: nat("Stop_Fwd_C"), frenadoB: nat("Stop_Bwd_C"), lanzarBucle: nat("101199_Throw_Loop"), lanzarFin: nat("101199_Throw_End"),
    koF: nat("Dead_F"), koL: nat("Dead_L"), koR: nat("Dead_R"), emote2: nat("Emote_10110012011"), personalidad: nat("Like_Personality"), golpeAire: nat("KnockOut_Float"),
  },
  magneto: {
    ...tomar(COMUN), ...REACCIONES_09,
    ...tomar("g_taichi1", "g_taichi2", "g_taichi3", "g_taichi4", "r_caidaGiro"),
    gestoEmpuje: o("gestoEmpujeDoble"), gestoElevar: o("gestoElevar"), gestoOrbita: o("gestoOrbita"), gestoBarrera: o("gestoBarrera"), gestoAplastar: o("gestoAplastar"),
    aturdido: nat("Giddiness"), control2: nat("103711_Control_Two"), control3: nat("103711_Control_Three"), control4: nat("103711_Control_Four"),
    campoC: nat("103702_Field_C"), campoF: nat("103702_Field_F"), campoB: nat("103702_Field_B"), campoL: nat("103702_Field_L"), campoR: nat("103702_Field_R"),
    manipInicio: nat("103731_Manipulation_Start"), manipFin: nat("103731_Manipulation_End"), meteoritoInicio: nat("103761_Meteorite_Start"), meteoritoBucle: nat("103761_Meteorite_Loop"),
    ataque2: nat("103773_Attack02"), ataque3: nat("103773_Attack03"), proyectil: nat("103721_Projectile"), recarga: nat("103719_Reload"), absorberFin: nat("103751_Small_Absorb_End"),
    frenado: nat("Stop_F_C"), giroSueloI: nat("Turn_L_C"), giroSueloD: nat("Turn_R_C"), vueloSubirF: nat("Fly_FU_C"), vueloSubirB: nat("Fly_BU_C"), golpeAire: nat("KnockOut_Float"),
    koF: nat("Dead_F"), koL: nat("Dead_L"), koR: nat("Dead_R"), emote2: nat("Emote_10375012030"), emote3: nat("Emote_10371012040"),
  },
  thor: {
    ...HUMANO_09,
    ...tomar("e_espada1", "e_espada2", "e_espada3", "e_espada4", "p_martillazo", "p_volado", "p_uppercut", "k_frontalD", "s_alto", "t_lanzar2"),
    martilloGiro: o("martilloGiro"), golpeAscendente: o("golpeAscendente"), golpeDescendente: o("golpeDescendente"), golpeDobleMartillo: o("golpeDobleMartillo"),
    punetazoThor: HUL("101211_Punch_02"), saltoMartillo: HUL("101291_Jump_Attack_Start", { apoyo: "libre" }), caidaMartillo: HUL("101291_Jump_Attack_Land"),
  },
  iron_man: {
    ...HUMANO_09,
    ...tomar("p_jab", "p_cross", "p_uppercut", "k_frontalD", "k_lateralD"),
    rafagaRepulsores: o("rafagaAlterna"), patadaPropulsada: o("patadaPropulsada"), golpeAscendente: o("golpeAscendente"), sobrecarga: o("explosionCuerpo"),
    disparoPesado: MAG("103773_Attack03"), dosManos: MAG("103711_Control_Two"), proyectilMano: MAG("103721_Projectile"), golpeMetal: HUL("101211_Punch_02"),
  },
  wolverine: {
    ...HUMANO_09,
    ...tomar("p_rafaga", "p_gancho", "p_volado", "k_frontal2", "c_oso", "s_adelante", "a_mortalAtras2"),
    garraAscendente: o("garraAscendente"), garraGiro: o("garraGiro"),
    garrasVen1: VEN("103511_Attack01"), garrasVen2: VEN("103511_Attack02"), abalanzarseHulk: HUL("101291_Jump_Attack_Start", { apoyo: "libre" }), caidaGarras: HUL("101291_Jump_Attack_Land"),
  },
  black_panther: {
    ...HUMANO_09,
    ...tomar("k_circularD", "k_circularI", "k_lateralD", "k_giroSaltado", "a_rueda", "a_flipManos", "a_mortalAtras", "a_saltoGiroPatada", "p_oizuki", "c_mono", "s_giro"),
    garrasVen3: VEN("103511_Attack03"), acecho: VEN("103501_LowCrawl_Idle_R"), acechoMover: VEN("103501_LowCrawl_Move"), saltoAcecho: VEN("LowCrawl_To_Jump", { apoyo: "libre" }),
  },
  doctor_strange: {
    ...HUMANO_09,
    ...tomar("g_taichi1", "g_taichi2", "g_taichi3", "g_taichi4", "g_giroDanza"),
    latigoMistico: o("latigoMistico"), mandala: o("mandala"),
    control1: MAG("103711_Control_One"), control3: MAG("103711_Control_Three"), control4: MAG("103711_Control_Four"), campoF: MAG("103702_Field_F"), ataqueMistico3: MAG("103773_Attack03"),
  },
  human_torch: {
    ...HUMANO_09,
    ...tomar("p_jab", "p_cross", "k_circularD", "a_mortalAtras2", "s_360"),
    explosion: o("explosionCuerpo"), llamasAlternas: o("rafagaAlterna"),
    fuego2: MAG("103773_Attack02"), fuego3: MAG("103773_Attack03"), recargaFuego: MAG("103719_Reload"),
  },
  deadpool: {
    ...HUMANO_09,
    ...tomar("e_espada1", "e_espada2", "e_espada3", "e_espada4", "a_rueda", "a_mortalAtras", "k_frontalD", "p_jab", "s_180"),
    provocacion: o("provocacion"),
  },
  daredevil: {
    ...HUMANO_09,
    ...tomar("p_jab", "p_unoDos", "p_gancho", "p_cross", "p_uppercut", "k_circularD", "k_lateralD", "k_alta", "a_patadaGiroSalto", "a_mortalAtras2", "a_flipManos", "e_espada1", "e_espada4"),
    bastonGiro: o("bastonGiro"), golpeDescendente: o("golpeDescendente"),
  },
  ultron: {
    ...HUMANO_09,
    ...tomar("p_directo", "p_potente", "p_cross"),
    golpeDoble: o("golpeDobleMartillo"), pulsoDescendente: o("explosionCuerpo"), rafagaDoble: o("rafagaAlterna"),
    ataqueMag2: MAG("103773_Attack02"), controlDos: MAG("103711_Control_Two"), golpeHulk4: HUL("101211_Punch_04"),
  },
};
for (const [id, extra] of Object.entries(AMPLIACION_09)) Object.assign(BIBLIOTECAS[id].ranuras, extra);
