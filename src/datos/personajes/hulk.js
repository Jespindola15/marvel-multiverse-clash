import { ataque, duracionSecuencia, golpe, golpeEn, ventanaAnim as V } from "./utilidades.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// HULK — Furia Gamma. Modelo hulk__marvel_rivals.glb (173 clips). Los instantes de
// impacto se midieron con herramientas/medir-impactos.mjs (pico de velocidad de la
// mano/pie) y se revisaron en hojas de contactos (shots/clips/hulk_*.png).
//
// Identidad: peso e inercia, golpes lentos y devastadores, armadura, furia que aumenta
// el daño, agarre físico sincronizado y saltos sísmicos. Nada de combos largos rápidos.

const P1 = V("101211_Punch_01", 0.06, 0.62, 1.0);
const P2 = V("101211_Punch_02", 0.05, 0.6, 1.0);
const P3 = V("101211_Punch_03", 0.05, 0.62, 1.0);
const P4 = V("101211_Punch_04", 0.04, 0.78, 0.95);
const APLAUSO = V("101221_GammaLightning", 0.05, 1.0, 1.0);
const SALTO_INI = V("101291_Jump_Attack_Start", 0.05, 0.5, 1.0);
const SALTO_AIRE = { ...V("101291_Jump_Attack_Float", 0, 1.38, 1.0), frames: 90, bucle: true };
const SALTO_IMP = V("101291_Jump_Attack_Recovery", 0.02, 0.62, 1.0);
const EMBESTIDA = { ...V("101197_Run", 0, 0.96, 1.4), frames: 40, bucle: true };
const TOMAR = V("101281_Pickup_Large", 0.3, 0.95, 1.1);
const LEVANTAR = V("101281_Pickup_Large", 0.95, 1.71, 1.0);
const ARROJAR = V("101282_Throw_Large", 0.3, 1.25, 1.0);
const RUGIDO = V("101231_GammaShield_T", 0, 1.3, 1.0);
const IMPACTO_DEF = V("101241_GammaCage_Release", 0, 1.2, 1.0);
const AIRE1 = V("101211_Punch_03", 0.08, 0.55, 1.1);
const AIRE_CAIDA = V("101241_GammaCage_Release", 0.1, 0.62, 1.0);

const finLevantar = LEVANTAR.frames;
const soltar = finLevantar + Math.round((0.75 - 0.3) * 60);   // instante de suelta del Throw_Large
const finRugido = RUGIDO.frames;
const golpeDef = finRugido + Math.round(0.42 * 60);

const pesado = (props) => ({ hitstop: 9, desgasteGuardia: 22, clase: "gamma", ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Puño gamma", anim: P1, duracion: P1.frames, movil: 0.25,
    avance: [{ desde: 6, hasta: 14, vel: 2.5 }],
    golpes: [golpeEn(P1, 0.25, 4, pesado({ adelante: 1.6, alto: 1.7, radio: 0.85, dano: 70, hitstun: 24, blockstun: 14, empuje: { h: 2.5, v: 0 }, hitstop: 8 }))],
    siguiente: { L: "L2", H: "LH1" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Revés demoledor", anim: P2, duracion: P2.frames, movil: 0.2,
    avance: [{ desde: 4, hasta: 12, vel: 3 }],
    golpes: [golpeEn(P2, 0.23, 4, pesado({ adelante: 1.7, alto: 1.6, radio: 0.9, dano: 75, hitstun: 26, blockstun: 15, empuje: { h: 3, v: 0 }, hitstop: 9 }))],
    siguiente: { L: "L3", H: "LH2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Gancho de furia", anim: P3, duracion: P3.frames, movil: 0.2,
    avance: [{ desde: 4, hasta: 12, vel: 3.5 }],
    golpes: [golpeEn(P3, 0.25, 4, pesado({ adelante: 1.7, alto: 1.7, radio: 0.9, dano: 80, hitstun: 28, blockstun: 16, empuje: { h: 3.5, v: 0 }, hitstop: 9 }))],
    siguiente: { L: "L4", H: "LH3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L4: ataque("L4", {
    nombre: "Mazazo gamma", anim: P4, duracion: P4.frames, movil: 0.1, armadura: [4, 20],
    avance: [{ desde: 6, hasta: 16, vel: 4 }],
    golpes: [golpeEn(P4, 0.25, 5, pesado({ adelante: 1.8, alto: 1.5, radio: 1.1, dano: 120, hitstun: 40, blockstun: 20, empuje: { h: 11, v: 5 }, lanza: true, hitstop: 13, desgasteGuardia: 40 }))],
    cancelaEn: ["S", "A", "M", "U", "salto"],
  }),
  H1: ataque("H1", {
    nombre: "Aplauso sónico", cooldown: 100, anim: APLAUSO, duracion: APLAUSO.frames, rastreo: 20,
    acciones: [{ frame: Math.round((0.5 - 0.05) * 60), tipo: "onda", clase: "sonica", radioMax: 7.5, radioInicial: 1.2, frames: 16, cono: 0.62, alto: 3.2, adelante: 1.0, altura: 1.3, grosor: 1.4, rompe: 60, temblor: 0.45,
      golpe: golpe(0, 0, { dano: 60, hitstun: 30, blockstun: 16, empuje: { h: 9, v: 3 }, hitstop: 8, desgasteGuardia: 30, clase: "sonica" }) }],
    cancelaEn: ["S", "A", "M", "U"],
  }),
  // Q: salto sísmico hacia el punto apuntado → impacto con onda que derriba y rompe objetos.
  S1: ataque("S1", {
    nombre: "Salto sísmico", cooldown: 480, anim: [SALTO_INI, SALTO_AIRE], duracion: SALTO_INI.frames + 70,
    gravedadAerea: 1, armadura: [1, 200], rastreo: 10, alAterrizar: "S1_IMPACTO",
    acciones: [{ frame: 16, tipo: "saltoApuntado", alcanceMax: 18, alcanceMin: 4, vuelo: 46 }],
  }),
  S1_IMPACTO: ataque("S1_IMPACTO", {
    nombre: "Impacto sísmico", anim: SALTO_IMP, duracion: SALTO_IMP.frames, invulnerable: [1, 6],
    golpes: [golpe(1, 5, pesado({ adelante: 0.4, alto: 0.6, radio: 2.4, dano: 70, hitstun: 34, empuje: { h: 6, v: 7 }, lanza: true, hitstop: 12 }))],
    acciones: [
      { frame: 1, tipo: "onda", clase: "sismica", radioMax: 7, frames: 14, alto: 1.2, rompe: 160, temblor: 0.9, golpe: golpe(0, 0, { dano: 55, hitstun: 32, blockstun: 14, empuje: { h: 7, v: 6 }, lanza: true, hitstop: 8, clase: "sismica" }) },
      // 0.7: el techo se parte y se levantan losas alrededor: cobertura, plataformas y
      // lanzamiento a quien esté encima al brotar. Se rompen con golpes, proyectiles y ondas.
      { frame: 3, tipo: "alzarEstructuras", clase: "losaAlzada", patron: "anillo", n: 5, radio: 3.0, r: 0.62, h: 1.7, subir: 7, hp: 140, vida: 780,
        golpe: golpe(0, 0, { dano: 25, hitstun: 30, empuje: { h: 3, v: 10 }, lanza: true, hitstop: 6, clase: "sismica" }) },
    ],
  }),
  // E: embestida con armadura contra golpes ligeros.
  A1: ataque("A1", {
    nombre: "Embestida imparable", cooldown: 420, anim: EMBESTIDA, duracion: 40, armadura: [1, 40], rastreo: 6,
    avance: [{ desde: 4, hasta: 34, vel: 15 }], atraviesa: false,
    golpes: [golpe(5, 34, pesado({ adelante: 1.2, alto: 1.4, radio: 1.15, dano: 95, hitstun: 34, blockstun: 18, empuje: { h: 12, v: 4 }, hitstop: 11, desgasteGuardia: 45 }))],
    cancelaEn: ["L", "M", "U"],
  }),
  // F: agarre físico (levanta al rival sobre la cabeza y lo lanza hacia la mira).
  M1: ataque("M1", {
    nombre: "Agarre gamma", cooldown: 480, anim: TOMAR, duracion: TOMAR.frames, rastreo: 14, agarre: { ataque: "M1_LANZAR" },
    avance: [{ desde: 4, hasta: 16, vel: 5 }],
    golpes: [golpeEn(TOMAR, 0.78, 6, { adelante: 1.3, alto: 1.2, radio: 0.95, agarre: true, dano: 0, hitstop: 6 })],
  }),
  M1_LANZAR: ataque("M1_LANZAR", {
    nombre: "Lanzamiento de rival", anim: [LEVANTAR, ARROJAR], duracion: LEVANTAR.frames + ARROJAR.frames, rastreo: 0,
    invulnerable: [1, soltar],
    sujecion: [
      { f: 1, adelante: 1.2, alto: 1.3, agarreAltura: 0.45 },
      { f: Math.round(finLevantar * 0.6), adelante: 0.5, alto: 2.6, agarreAltura: 0.5 },
      { f: finLevantar, adelante: 0.15, alto: 3.2, agarreAltura: 0.5, giro: 1.57 },
      { f: soltar - 12, adelante: -0.35, alto: 3.3, agarreAltura: 0.5, giro: 1.57 },
      { f: soltar, adelante: 1.4, alto: 2.4, agarreAltura: 0.5, giro: 1.57 },
    ],
    acciones: [{ frame: soltar, tipo: "soltarAgarre", direccion: "mira", golpe: golpe(0, 0, pesado({ dano: 150, hitstun: 50, empuje: { h: 15, v: 7 }, lanza: true, derriba: true, hitstop: 14 })) }],
  }),
  // G (0.7): arranca una losa del techo (o toma el objeto pesado más cercano), la sostiene
  // sobre la cabeza y la arroja hacia la mira. Es un objeto físico real: golpea, rompe
  // barreras y estructuras, y puede esquivarse o bloquearse.
  G1: ataque("G1", {
    nombre: "Arrancar y arrojar", cooldown: 300, anim: [TOMAR, LEVANTAR, ARROJAR], duracion: TOMAR.frames + LEVANTAR.frames + ARROJAR.frames, rastreo: TOMAR.frames + LEVANTAR.frames + 20,
    armadura: [TOMAR.frames, TOMAR.frames + LEVANTAR.frames], movil: 0.15,
    acciones: [
      { frame: Math.round(TOMAR.frames * 0.62), tipo: "arrancarLosa", alcance: 2.8 },
      { frame: Math.round(TOMAR.frames * 0.62) + 1, tipo: "temblor", fuerza: 0.35 },
      { desde: Math.round(TOMAR.frames * 0.62) + 1, hasta: TOMAR.frames + LEVANTAR.frames + Math.round((0.75 - 0.3) * 60) - 1, tipo: "sostenerSobreCabeza" },
      { frame: TOMAR.frames + LEVANTAR.frames + Math.round((0.75 - 0.3) * 60), tipo: "lanzarPieza", vel: 25 },
    ],
    cancelaEn: ["esquiva"],
  }),
  // R: transformación en furia gamma (más daño, armadura y velocidad) + impacto sísmico.
  DEF: ataque("DEF", {
    nombre: "Furia gamma: Hulk aplasta", anim: [RUGIDO, IMPACTO_DEF], duracion: duracionSecuencia([RUGIDO, IMPACTO_DEF]), costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, golpeDef + 4], rastreo: golpeDef,
    acciones: [
      { frame: 34, tipo: "furiaGamma", frames: 720 },
      { frame: golpeDef, tipo: "onda", clase: "sismicaGamma", radioMax: 10.5, frames: 22, alto: 2.4, rompe: 400, temblor: 1.2,
        golpe: golpe(0, 0, { dano: 210, hitstun: 60, blockstun: 30, chip: 0.25, empuje: { h: 9, v: 12 }, lanza: true, derriba: true, hitstop: 16, desgasteGuardia: 80, clase: "gamma" }) },
    ],
    golpes: [golpe(golpeDef, golpeDef + 4, pesado({ adelante: 1.2, alto: 0.8, radio: 2.6, dano: 90, hitstun: 50, empuje: { h: 6, v: 10 }, lanza: true, hitstop: 14 }))],
  }),
  AL1: ataque("AL1", {
    nombre: "Puño aéreo", anim: AIRE1, aereo: true, duracion: AIRE1.frames,
    golpes: [golpeEn(AIRE1, 0.25, 4, pesado({ adelante: 1.6, alto: 1.4, radio: 0.95, dano: 75, hitstun: 28, blockstun: 14, empuje: { h: 3, v: 4 }, hitstop: 9 }))],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "M"],
  }),
  AH1: ataque("AH1", {
    nombre: "Caída sísmica", anim: AIRE_CAIDA, aereo: true, duracion: AIRE_CAIDA.frames + 30, gravedadAerea: 2.2, alAterrizar: "AH1_IMPACTO",
    golpes: [golpe(8, 40, pesado({ adelante: 0.8, alto: 0.6, radio: 1.3, dano: 90, hitstun: 30, empuje: { h: 3, v: -14 }, derriba: true, hitstop: 11 }))],
  }),
  AH1_IMPACTO: ataque("AH1_IMPACTO", {
    nombre: "Temblor", anim: SALTO_IMP, duracion: SALTO_IMP.frames,
    acciones: [{ frame: 1, tipo: "onda", clase: "sismica", radioMax: 4.5, frames: 10, alto: 1.0, rompe: 80, temblor: 0.6, golpe: golpe(0, 0, { dano: 40, hitstun: 26, empuje: { h: 6, v: 5 }, lanza: true, hitstop: 7 }) }],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Peso y destrucción: cada remate cambia la posición de los dos (el rival sale despedido
// varios metros), golpes con giro de cadera, uppercut gamma, aplastamiento a dos manos,
// lluvia de puños (boxeo CMU), embestida de hombro en carrera, pisotón y garra de oso.
const mov = crearMovimientos("hulk");
const gamma = { clase: "gamma", desgasteGuardia: 24 };
Object.assign(ataques, juntar(
  mov("LH1", "fuerte", { nombre: "Directo gamma", ranura: "p_potente", vel: 1.0, socket: "manoD", dano: 92, radio: 0.9, empuje: { h: 12, v: 3 }, hitstop: 11, golpe: gamma }),
  mov("LH2", "barrido", { nombre: "Aplastamiento a dos manos", ranura: "aplastamientoDoble", vel: 1.0, t: 0.48, socket: "manoD", dano: 96, radio: 1.25, hitstop: 12, golpe: gamma,
    acciones: [{ frame: 30, tipo: "onda", clase: "sismica", radioMax: 3.2, frames: 9, alto: 0.8, rompe: 50, temblor: 0.5, golpe: golpe(0, 0, { dano: 25, hitstun: 22, empuje: { h: 5, v: 4 }, hitstop: 5 }) }] }),
  mov("LH3", "fuerte", { nombre: "Lluvia de puños", ranura: "p_rafaga", hasta: 2.9, vel: 1.35, t: [0.2, 0.73, 1.23, 1.7, 2.27], socket: ["manoD", "manoI"], dano: 120, radio: 0.85, empuje: { h: 9, v: 3 }, golpe: gamma }),
  mov("CL1", "carrera", { nombre: "Embestida de hombro", ranura: "embestidaHombro", vel: 1.0, t: 0.3, socket: "pecho", dano: 78, radio: 1.0, armadura: [1, 30], empuje: { h: 11, v: 4 }, avance: [{ desde: 4, hasta: 34, vel: 11 }], golpe: { ...gamma, alto: 1.6, adelante: 1.1 } }),
  mov("CH1", "fuerte", { nombre: "Martillazo en carrera", ranura: "p_martillazo", vel: 1.0, socket: "manoI", dano: 88, radio: 1.0, avance: [{ desde: 2, hasta: 16, vel: 8 }], golpe: gamma }),
  mov("XL1", "contra", { nombre: "Revés giratorio", anim: V("101211_Punch_Turn_R", 0, 0.8, 1.0), t: 0.35, socket: "manoD", dano: 70, radio: 0.95, golpe: gamma }),
  mov("XH1", "barrido", { nombre: "Pisotón", ranura: "pisoton", vel: 1.0, t: 0.42, socket: "pieD", dano: 60, radio: 1.2, golpe: gamma,
    acciones: [{ frame: 25, tipo: "onda", clase: "sismica", radioMax: 3.8, frames: 9, alto: 0.6, rompe: 40, temblor: 0.5, golpe: golpe(0, 0, { dano: 30, hitstun: 30, empuje: { h: 4, v: 5 }, derriba: true, hitstop: 5 }) }] }),
  mov("BL1", "giratorio", { nombre: "Barrido de brazo", anim: V("101211_Punch_Turn_L", 0, 0.8, 1.0), t: 0.35, socket: "manoI", dano: 66, radio: 1.2, golpe: gamma }),
  mov("BH1", "ascendente", { nombre: "Uppercut gamma", ranura: "uppercutGamma", vel: 1.0, t: 0.36, socket: "manoD", dano: 80, radio: 0.95, golpe: gamma }),
  mov("AL2", "aereo", { nombre: "Doble martillo aéreo", ranura: "aplastamientoDoble", desde: 0.25, hasta: 0.75, vel: 1.1, t: 0.48, socket: "manoD", dano: 70, radio: 1.1, empuje: { h: 3, v: -12 }, derriba: true, golpe: gamma }),
));

export default {
  id: "hulk",
  nombre: "HULK",
  jugable: true,
  arquetipo: "Pesado · furia · agarres",
  rol: "Vanguardia",
  vida: 2250,
  recurso: "furia",
  resistenciaAturdimiento: 0.5,   // aturdimientos y guard break duran la mitad
  resistenciaGolpes: 0.75,        // los golpes lo desestabilizan menos (menos hitstun)
  rompeObjetos: 2.5, fuerzaObjetos: 1.8,
  modelo: {
    url: "./modelos/hulk.glb",
    urlCompleto: "./modelos/hulk-completo.glb",
    escala: 1.18, rotacionY: 0,
    altura: 2.804,
    animaciones: {
      idle: "Idle_C",
      caminar: { F: "Walk_Fwd_C", B: "Walk_Bwd_C", LF: "Walk_LF_C", RF: "Walk_RF_C", LB: "Walk_LB_C", RB: "Walk_RB_C" },
      correr: { F: "Run_Fwd_C", B: "Run_Bwd_C", LF: "Run_LF_C", RF: "Run_RF_C", LB: "Run_LB_C", RB: "Run_RB_C" },
      saltoInicio: { C: "Jump_Start_C", F: "Jump_Start_F_C", B: "Jump_Start_B_C", LF: "Jump_Start_LF_C", RF: "Jump_Start_RF_C", LB: "Jump_Start_LB_C", RB: "Jump_Start_RB_C" },
      caida: { C: "Jump_Falling_C", F: "Jump_Falling_F_C", B: "Jump_Falling_B_C", LF: "Jump_Falling_LF_C", RF: "Jump_Falling_RF_C", LB: "Jump_Falling_LB_C", RB: "Jump_Falling_RB_C" },
      aterrizaje: { C: { clip: "Jump_Land_C", hasta: 0.5 }, F: "Jump_Land_F_C", B: "Jump_Land_B_C", LF: "Jump_Land_LF_C", RF: "Jump_Land_RF_C", LB: "Jump_Land_LB_C", RB: "Jump_Land_RB_C" },
      // Hulk no trae esquiva propia: se usa el dash lateral de Venom retargeteado (pipeline 0.5).
      esquiva: { L: "MMC_esquiva_L", R: "MMC_esquiva_R" },
      esquivaFin: { L: { clip: "Jump_Land_LF_C" }, R: { clip: "Jump_Land_RF_C" } },
      dashAereo: { clip: "Jump_Falling_F_C", bucle: true },
      bloqueo: { clip: "Repulse_Loop", bucle: true },
      golpeLigero: "Idle_C",
      golpeFuerte: { clip: "Repulse_End" },
      lanzado: { clip: "Knockout", bucle: true },
      agarrado: { clip: "Knockout", bucle: true },
      derribado: { clip: "SmashLieDown" },
      levantarse: { clip: "SmashRecover", desde: 0.35, hasta: 1.04 },
      aturdido: { clip: "Giddiness", bucle: true },
      ko: { clip: "Dead_B", enSitio: true },
      victoria: { clip: "Emote_10115012021", bucle: true },
      recuperacionAerea: "Jump_Start_C",
    },
  },
  camara: { altura: 2.25, escalaDistancia: 1.32, distCinematica: 5.2 },
  estilo: { anticipacion: 2.0, retencion: 3, inclinacionCarrera: 0.15, alabeo: 0.2, aterrizaje: 0.25 },
  apariencia: { cuerpo: "#3f8a3a", detalle: "#5b3d8a", brillo: "#8dff7a", altura: 2.6, hombros: 1.5, masa: 1.7 },
  radioCuerpo: 0.88,   // 0.8: ancho visible del modelo (separación entre cuerpos)
  hurtbox: { radio: 0.72, alto: 2.6 },
  movilidad: {
    caminar: 4.0, correr: 8.6, aceleracion: 17, friccion: 15, controlAereo: 7, giro: 0.7,
    salto: 14.5, saltoHorizontal: 7, saltos: 1, gravedad: 31, peso: 2.3, velCaidaMax: 32,
    aterrizajePesado: 13,
    esquiva: { vel: 12, frames: 18, invulnerable: [3, 11] },
    dashAereo: { vel: 15, frames: 12, maxPorSalto: 1 },
    vuelo: null,
  },
  asistencia: { boton: "A", nombre: "Embestida imparable" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "S1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" }, descenso: { L: "AH1", H: "AH1" },
  },
  habilidades: {
    G: "Arranca una losa del techo (o toma el objeto pesado más cercano) y la arroja hacia la mira.",
    L: "Cadena de 4 puñetazos; H en cada paso remata (directo, aplastamiento, lluvia de puños) y la dirección elige hacia dónde sale el rival.",
    H: "Aplauso sónico: onda frontal que empuja y rompe objetos.",
    S: "Salto sísmico hacia el punto apuntado; onda al caer.",
    A: "Embestida con armadura contra golpes ligeros.",
    M: "Agarre: levanta al rival y lo arroja hacia la mira.",
    U: "Furia gamma (12 s más fuerte y resistente) + impacto sísmico.",
  },
  seleccion: { rol: "Vanguardia · cuerpo a cuerpo pesado", estadisticas: { vida: 5, poder: 5, velocidad: 2, alcance: 2, dificultad: 2 }, color: "#59ff7a" },
  ia: {
    estilo: "bruto", rangoPreferido: [1.6, 3.0], agresividad: 0.9,
    tactica: { distancia: 3.8, presion: [60, 120], acecho: [30, 70], entradas: ["carrera", "salto", "habilidad", "caminar"], salidas: ["lateral", "esquiva"], vertical: 0.2 },
    reaccion: 18, probBloqueo: 0.25, probEsquiva: 0.15, probSalto: 0.1,
    combos: [["L", "L", "L", "L"], ["L", "H"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "L", "A"], ["L", "L", "L", "M"]],
    habilidades: [
      // 0.7: arranca losas y las arroja a media distancia (también contra voladores).
      { boton: "G", rango: [4, 13], prob: 0.35 },
      { boton: "S", rango: [6, 17], prob: 0.35 },
      { boton: "A", rango: [4, 11], prob: 0.4 },
      { boton: "M", rango: [0, 2.4], prob: 0.6, siBloquea: true },
      { boton: "H", rango: [1.5, 6.5], prob: 0.35 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
