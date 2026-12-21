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
  esquiva_L: { r: "VEN:103551_Dash_L" }, esquiva_R: { r: "VEN:103551_Dash_R" }, esquiva_F: { r: `${U1}:Roll`, enSitio: true }, esquiva_B: { o: "saltoAtras" },
  bloqueo: { o: "bloqueoBrazos" }, contraataque: { r: `${U1}:Punch_Cross`, vel: 1.25 },
  golpeLigero: { r: `${U1}:Hit_Chest` }, golpeFuerte: { r: `${U2}:Hit_Knockback`, enSitio: true },
  lanzado: { r: "HUL:Smashing", desde: 0.55, hasta: 1.35, apoyo: "libre" },
  derribo: { r: "CMU:90_16", desde: 1.6, hasta: 4.0 },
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
      esquiva_F: { r: `${U1}:Roll`, enSitio: true }, esquiva_B: { o: "saltoAtras" },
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
    archivo: "assets-fuente/hulk__marvel_rivals.glb", nativo: true,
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
      parkour1: { r: "CMU:90_08", desde: 0.4, hasta: 2.4 }, parkour2: { r: "CMU:127_23", desde: 0.3, hasta: 2.6 },
      descargaCinetica: { o: "descargaCinetica" }, embestidaAcrobatica: { r: "CMU:90_14", desde: 0.8, hasta: 6.4 },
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
      patadaAcrobatica: { r: "CMU:90_05", desde: 0.6, hasta: 3.6 }, patadaFrontal: { r: "CMU:144_05", desde: 2.2, hasta: 3.6 },
      tironTelarana: { o: "tironTelarana" }, voltereta: { r: "CMU:90_08", desde: 0.4, hasta: 2.4 },
      comboAereo: { r: "CMU:90_06", desde: 0.8, hasta: 4.2, apoyo: "libre" }, esquivaAracnida: { r: "CMU:90_19", desde: 2.4, hasta: 6.2 },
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
      acrobacia: { r: "CMU:90_02", desde: 0.4, hasta: 6.0 }, gestoHumor: { o: "gestoHumor" },
    },
  },
  daredevil: {
    archivo: "assets-fuente/daredevil_-_marvel_rivals.glb",
    ranuras: {
      ...HUMANO,
      idleCombate: { o: "guardiaBoxeo" },
      jab: { r: `${U1}:Punch_Jab`, vel: 1.2 }, cross: { r: `${U1}:Punch_Cross`, vel: 1.2 }, gancho: { r: `${U2}:Melee_Hook` },
      boxeoMocap: { r: "CMU:144_20", desde: 2.0, hasta: 4.4 }, patada: { r: "CMU:144_05", desde: 2.2, hasta: 3.6 }, patadaSalto: { r: "CMU:90_05", desde: 0.6, hasta: 3.6 },
      artesMarciales: { r: "CMU:86_01", desde: 6.0, hasta: 9.0 },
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
