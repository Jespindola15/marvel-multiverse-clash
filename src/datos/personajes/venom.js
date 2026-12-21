import { ataque, duracionSecuencia, golpe, golpeEn, segundosAFrames, ventanaAnim as V } from "./utilidades.js";

// VENOM — primer personaje con modelo definitivo (GLB con esqueleto y 190 clips).
// Toda la frame data se deriva de las ventanas de animación y de los instantes de
// impacto medidos con el analizador de velocidad de huesos (ver docs/VENOM.md).
//
// Formato de `anim`: un segmento { clip, desde, hasta, velocidad, frames } o una
// lista de segmentos que se encadenan (p. ej. definitivo: hundirse → bucle → emerger).

const A1 = V("103511_Attack01", 0.08, 0.62, 1.15);
const A2 = V("103511_Attack02", 0, 0.6, 1.0);
const A3 = V("103511_Attack03", 0, 0.85, 1.0);
const TEN1 = V("103521_Tentacles_01", 0, 0.7, 0.8);
const TEN2 = V("103521_Tentacles_02", 0, 0.62, 1.0);
const AIRE2 = V("103511_Attack02", 0, 0.5, 1.1);
const DESC = V("103531_Descent_End", 0, 0.55, 0.9);
const SHACK = V("103541_Shackle", 0.1, 0.9, 1.0);
const SIMB = V("103581_Symbiote", 0, 0.95, 1.0);
const VUELO = { ...V("103551_Ground_Flight_Loop_C", 0, 0.54, 1.0), frames: 30, bucle: true };
const DEF = [
  { ...V("103571_Devouring_Start", 0, 0.5, 1.0) },
  { ...V("103571_Devouring_Loop", 0, 0.54, 1.0), frames: 20, bucle: true },
  { ...V("103571_Devouring_Appear", 0, 1.1, 1.0) },
];
const inicioAparicion = DEF[0].frames + DEF[1].frames;

const ataques = {
  L1: ataque("L1", {
    nombre: "Zarpazo", anim: A1, duracion: A1.frames, movil: 0.45,
    avance: [{ desde: 6, hasta: 14, vel: 3 }],
    golpes: [golpeEn(A1, 0.28, 3, { adelante: 1.2, alto: 1.5, radio: 0.6, dano: 45, hitstun: 20, blockstun: 12, empuje: { h: 1.6, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L2", H: "H1" }, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Garra extendida", anim: A2, duracion: A2.frames, movil: 0.35,
    avance: [{ desde: 3, hasta: 11, vel: 6 }],
    golpes: [golpeEn(A2, 0.18, 3, { adelante: 1.6, alto: 1.4, radio: 0.6, dano: 55, hitstun: 22, blockstun: 13, empuje: { h: 2, v: 0 }, hitstop: 6 })],
    siguiente: { L: "L3", H: "H1" }, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Ráfaga simbionte", anim: A3, duracion: A3.frames, movil: 0.2,
    avance: [{ desde: 4, hasta: 24, vel: 2.5 }],
    golpes: [
      golpeEn(A3, 0.12, 2, { adelante: 1.3, alto: 1.5, radio: 0.65, dano: 25, hitstun: 22, blockstun: 10, empuje: { h: 0.8, v: 0 }, hitstop: 3 }),
      golpeEn(A3, 0.27, 2, { adelante: 1.3, alto: 1.5, radio: 0.65, dano: 25, hitstun: 22, blockstun: 10, empuje: { h: 0.8, v: 0 }, hitstop: 3 }),
      golpeEn(A3, 0.40, 3, { adelante: 1.4, alto: 1.4, radio: 0.7, dano: 45, hitstun: 28, blockstun: 14, empuje: { h: 6, v: 3 }, hitstop: 8, desgasteGuardia: 20 }),
    ],
    siguiente: { H: "H1" }, cancelaEn: ["S", "A", "U"],
  }),
  H1: ataque("H1", {
    nombre: "Látigo de tentáculos", anim: TEN1, duracion: TEN1.frames, movil: 0.15,
    avance: [{ desde: 4, hasta: 12, vel: 3 }],
    golpes: [golpeEn(TEN1, 0.18, 4, { adelante: 1.5, alto: 1.4, radio: 0.85, dano: 80, hitstun: 46, blockstun: 18, empuje: { h: 0.8, v: 12 }, lanza: true, hitstop: 9, desgasteGuardia: 25 })],
    cancelaEn: ["salto", "S", "A", "U"],
  }),
  AL1: ataque("AL1", {
    nombre: "Tentáculo aéreo", anim: TEN2, aereo: true, duracion: TEN2.frames,
    golpes: [golpeEn(TEN2, 0.2, 3, { adelante: 1.3, alto: 1.2, radio: 0.7, dano: 40, hitstun: 26, blockstun: 11, empuje: { h: 0.8, v: 5 }, hitstop: 5 })],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "M", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Garra aérea", anim: AIRE2, aereo: true, duracion: AIRE2.frames,
    golpes: [golpeEn(AIRE2, 0.18, 3, { adelante: 1.5, alto: 1.2, radio: 0.7, dano: 45, hitstun: 26, blockstun: 11, empuje: { h: 1, v: 5.2 }, hitstop: 6 })],
    siguiente: { H: "AH1" }, cancelaEn: ["S", "M", "salto"],
  }),
  AH1: ataque("AH1", {
    nombre: "Caída frenética", anim: DESC, aereo: true, duracion: DESC.frames, gravedadAerea: 1.6,
    golpes: [golpeEn(DESC, 0.07, 6, { adelante: 0.9, alto: 0.9, radio: 1.1, dano: 85, hitstun: 30, blockstun: 16, empuje: { h: 3, v: -15 }, derriba: true, hitstop: 10, desgasteGuardia: 22 })],
    cancelaEn: ["U"],
  }),
  S1: ataque("S1", {
    nombre: "Grillete corrosivo", cooldown: 360, anim: SHACK, duracion: SHACK.frames, costo: 20, ganancia: 0, movil: 0.3,
    proyectil: {
      frame: segundosAFrames(0.4 - SHACK.desde), velocidad: 26, vida: 22, radio: 0.45, alto: 1.5, adelante: 0.9, tipo: "simbionte",
      golpe: golpe(0, 0, { dano: 35, hitstun: 34, blockstun: 12, empuje: { h: -11, v: 2.5 }, hitstop: 6 }),
    },
    cancelaEn: ["U"],
  }),
  A1: ataque("A1", {
    nombre: "Rugido simbiótico", cooldown: 600, anim: SIMB, duracion: SIMB.frames, costo: 25, ganancia: 0, rastreo: 0,
    golpes: [golpeEn(SIMB, 0.25, 8, { adelante: 0, alto: 1.1, radio: 3.0, dano: 65, hitstun: 30, blockstun: 18, empuje: { h: 8, v: 4 }, hitstop: 9, desgasteGuardia: 30 })],
    cancelaEn: ["S", "U"],
  }),
  M1: ataque("M1", {
    nombre: "Columpio simbionte", cooldown: 420, anim: VUELO, duracion: VUELO.frames, costo: 15, ganancia: 0, avance3D: true, gravedadAerea: 0,
    avance: [{ desde: 3, hasta: 20, vel: 22 }],
    golpes: [golpe(5, 20, { adelante: 0.9, alto: 1.3, radio: 0.8, dano: 55, hitstun: 26, blockstun: 12, empuje: { h: 6, v: 4 }, hitstop: 6 })],
    cancelaEn: ["L", "H", "S", "A", "U", "salto"],
  }),
  AGARRE: ataque("AGARRE", {
    nombre: "Presa de tentáculos", anim: TEN2, duracion: TEN2.frames + 6,
    golpes: [golpeEn(TEN2, 0.2, 3, { adelante: 1.0, radio: 0.6, agarre: true, dano: 100, hitstun: 50, empuje: { h: 8, v: 6 }, derriba: true, hitstop: 10 })],
  }),
  DEF: ataque("DEF", {
    nombre: "Festín del abismo", anim: DEF, duracion: duracionSecuencia(DEF), costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, inicioAparicion + 4], rastreo: inicioAparicion,
    avance: [{ desde: DEF[0].frames, hasta: inicioAparicion, vel: 7 }],
    golpes: [golpe(inicioAparicion + 6, inicioAparicion + 14, { adelante: 0.5, alto: 1.0, radio: 3.6, dano: 300, hitstun: 60, blockstun: 30, chip: 0.25, empuje: { h: 6, v: 13 }, lanza: true, derriba: true, hitstop: 16, desgasteGuardia: 60 })],
  }),
};

export default {
  id: "venom",
  nombre: "VENOM",
  jugable: true,
  arquetipo: "Bruto · tentáculos · presión",
  vida: 1150,
  modelo: {
    url: "./modelos/venom.glb",
    urlCompleto: "./modelos/venom-completo.glb",
    escala: 1, rotacionY: 0,
    // Perfil de animación para ControladorAnimacion (clips originales del modelo).
    animaciones: {
      idle: "Idle_C",
      caminar: { F: "Walk_Fwd_C", B: "Walk_Bwd_C", LF: "Walk_LF_C", RF: "Walk_RF_C", LB: "Walk_LB_C", RB: "Walk_RB_C" },
      correr: { F: "Run_Fwd_C", B: "Run_Bwd_C", LF: "Run_LF_C", RF: "Run_RF_C", LB: "Run_LB_C", RB: "Run_RB_C" },
      saltoInicio: { C: "Jump_Start_C", F: "Jump_Start_F_C", B: "Jump_Start_B_C", LF: "Jump_Start_LF_C", RF: "Jump_Start_RF_C", LB: "Jump_Start_LB_C", RB: "Jump_Start_RB_C" },
      caida: { C: "Jump_Falling_C", F: "Jump_Falling_F_C", B: "Jump_Falling_B_C", LF: "Jump_Falling_LF_C", RF: "Jump_Falling_RF_C", LB: "Jump_Falling_LB_C", RB: "Jump_Falling_RB_C" },
      aterrizaje: { C: { clip: "Jump_Land_C", hasta: 0.4 }, F: "Jump_Land_F_C", B: "Jump_Land_B_C", LF: "Jump_Land_LF_C", RF: "Jump_Land_RF_C", LB: "Jump_Land_LB_C", RB: "Jump_Land_RB_C" },
      esquiva: { L: "103551_Dash_L", R: "103551_Dash_R" },
      esquivaFin: { L: "103551_Dash_L_End", R: "103551_Dash_R_End" },
      dashAereo: { clip: "103551_Ground_Flight_Loop_C", bucle: true },
      bloqueo: { clip: "Repulse_Loop", bucle: true },
      // Reacciones verificadas en el visor. KnockOut_* NO se usan: son poses de un frame
      // con el cuerpo colapsado en el suelo (0,6–1,3 m de alto) y lo hacían "desaparecer".
      golpeLigero: "Idle_C",                                  // + capa procedural de reacción
      golpeFuerte: { clip: "Repulse_End" },                   // retroceso agachado y recuperación
      lanzado: { clip: "Knockout", bucle: true },
      derribado: { clip: "SmashLieDown" },
      levantarse: { clip: "SmashRecover", desde: 0.6, hasta: 1.6 },
      aturdido: { clip: "Giddiness", bucle: true },
      ko: { clip: "Dead_B", enSitio: true },
      victoria: { clip: "Emote_10350012010", bucle: true },
      recuperacionAerea: "Jump_Start_C",
    },
  },
  // La cámara se aleja y sube un poco: Venom es más grande que el resto.
  camara: { altura: 2.0, escalaDistancia: 1.25, distCinematica: 4.6 },
  apariencia: { cuerpo: "#15171d", detalle: "#e8ecf2", brillo: "#ffffff", altura: 2.2, hombros: 1.3, masa: 1.4 },
  hurtbox: { radio: 0.55, alto: 2.25 },
  movilidad: {
    caminar: 4.4, correr: 9.4, aceleracion: 36, friccion: 30, controlAereo: 17,
    salto: 10.6, saltos: 2, gravedad: 27, peso: 1.3, velCaidaMax: 22,
    esquiva: { vel: 14, frames: 15, invulnerable: [2, 10] },
    dashAereo: { vel: 17, frames: 14, maxPorSalto: 1 },
    vuelo: null,
  },
  // Asistencia (botones laterales): lo que hace este personaje al entrar desde la reserva.
  asistencia: { boton: "S", nombre: "Grillete de tentáculos" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "AGARRE", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "S1", A: "A1", M: "M1", U: "DEF" },
  },
  ia: {
    estilo: "rushdown", rangoPreferido: [1.8, 3.4], agresividad: 0.8,
    reaccion: 15, probBloqueo: 0.45, probEsquiva: 0.3, probSalto: 0.2,
    combos: [["L", "L", "L", "H", "salto", "L", "L", "H"], ["L", "L", "H"], ["S"]],
  },
  ataques,
};

// Lista de clips que usa el juego (para generar el GLB reducido de partida).
export function clipsUsados(def) {
  const out = new Set();
  const visitar = (x) => {
    if (!x) return;
    if (typeof x === "string") out.add(x);
    else if (Array.isArray(x)) x.forEach(visitar);
    else if (x.clip) out.add(x.clip);
    else Object.values(x).forEach(visitar);
  };
  visitar(def.modelo.animaciones);
  Object.values(def.ataques).forEach((a) => visitar(a.anim));
  return [...out];
}
