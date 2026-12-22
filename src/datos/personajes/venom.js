import { ataque, duracionSecuencia, golpe, golpeEn, segundosAFrames, ventanaAnim as V } from "./utilidades.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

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

const SALTO_INI = V("103531_Descent_Start", 0, 0.42, 1.0);
const SALTO_BUCLE = { ...V("103531_Descent_Loop", 0, 0.54, 1.0), frames: 32, bucle: true };
const SALTO_FIN = V("103531_Descent_End", 0, 0.62, 1.0);
const CORAZA = V("103581_Symbiote", 0, 0.75, 1.1);
const PRESA = V("103521_Tentacles_02", 0, 0.5, 1.0);
const AZOTE = V("103521_Tentacles_02", 0.5, 1.38, 1.0);
const tent = (props) => ({ clase: "tentaculo", ...props });
const segm = (largo, extra = {}) => ({ largo, crecer: 5, retraer: 8, ...extra });
const emerge = inicioAparicion + 6;

const ataques = {
  // ---------------- clic izquierdo: golpes con garras y extremidades simbiontes
  L1: ataque("L1", {
    nombre: "Zarpazo", anim: A1, duracion: A1.frames, movil: 0.45,
    avance: [{ desde: 6, hasta: 14, vel: 3 }],
    golpes: [golpeEn(A1, 0.28, 3, { adelante: 1.2, alto: 1.5, radio: 0.6, dano: 45, hitstun: 20, blockstun: 12, empuje: { h: 1.6, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L2", H: "H1" }, cancelaEn: ["S", "A", "M", "U", "G", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Garra extendida", anim: A2, duracion: A2.frames, movil: 0.35,
    avance: [{ desde: 3, hasta: 11, vel: 6 }],
    golpes: [golpeEn(A2, 0.18, 3, { adelante: 1.6, alto: 1.4, radio: 0.6, dano: 55, hitstun: 22, blockstun: 13, empuje: { h: 2, v: 0 }, hitstop: 6 })],
    siguiente: { L: "L3", H: "LH2" }, cancelaEn: ["S", "A", "M", "U", "G", "esquiva"],
  }),
  // Lanzador: el tercer golpe levanta al rival (salto = persecución aérea).
  L5: ataque("L5", {
    nombre: "Ráfaga simbionte", anim: A3, duracion: A3.frames, movil: 0.2,
    avance: [{ desde: 4, hasta: 24, vel: 2.5 }],
    golpes: [
      golpeEn(A3, 0.12, 2, { adelante: 1.3, alto: 1.5, radio: 0.65, dano: 25, hitstun: 22, blockstun: 10, empuje: { h: 0.8, v: 0 }, hitstop: 3 }),
      golpeEn(A3, 0.27, 2, { adelante: 1.3, alto: 1.5, radio: 0.65, dano: 25, hitstun: 22, blockstun: 10, empuje: { h: 0.8, v: 0 }, hitstop: 3 }),
      golpeEn(A3, 0.40, 3, tent({ adelante: 1.4, alto: 1.4, radio: 0.75, dano: 50, hitstun: 44, blockstun: 14, empuje: { h: 0.8, v: 12 }, lanza: true, hitstop: 9, desgasteGuardia: 22 })),
    ],
    cancelaEn: ["salto", "S", "A", "U", "G"],
  }),
  // ---------------- clic derecho: tentáculo direccional que atrae
  H1: ataque("H1", {
    nombre: "Tentáculo atrapador", cooldown: 70, anim: TEN1, duracion: TEN1.frames, movil: 0.2, rastreo: 4,
    golpes: [golpeEn(TEN1, 0.18, 5, tent({ segmento: segm(6.8), radio: 0.38, dano: 40, hitstun: 34, blockstun: 12, atrae: true, empuje: { h: 0, v: 1 }, hitstop: 6 }))],
    cancelaEn: ["L", "S", "A", "G", "esquiva"],
  }),
  AL1: ataque("AL1", {
    nombre: "Tentáculo aéreo", anim: TEN2, aereo: true, duracion: TEN2.frames,
    golpes: [golpeEn(TEN2, 0.2, 3, tent({ adelante: 1.3, alto: 1.2, radio: 0.7, dano: 40, hitstun: 26, blockstun: 11, empuje: { h: 0.8, v: 5 }, hitstop: 5 }))],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "M", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Garra aérea", anim: AIRE2, aereo: true, duracion: AIRE2.frames,
    golpes: [golpeEn(AIRE2, 0.18, 3, { adelante: 1.5, alto: 1.2, radio: 0.7, dano: 45, hitstun: 26, blockstun: 11, empuje: { h: 1, v: 5.2 }, hitstop: 6 })],
    siguiente: { L: "AL3", H: "AH1" }, cancelaEn: ["S", "M", "salto"],
  }),
  // Ataque descendente (remate aéreo).
  AH1: ataque("AH1", {
    nombre: "Caída frenética", anim: DESC, aereo: true, duracion: DESC.frames, gravedadAerea: 1.6,
    golpes: [golpeEn(DESC, 0.07, 6, { adelante: 0.9, alto: 0.9, radio: 1.1, dano: 85, hitstun: 30, blockstun: 16, empuje: { h: 3, v: -15 }, derriba: true, hitstop: 10, desgasteGuardia: 22 })],
    cancelaEn: ["U"],
  }),
  // ---------------- Q: salto ofensivo con ataque descendente
  S1: ataque("S1", {
    nombre: "Salto depredador", cooldown: 420, costoRecurso: 12, anim: [SALTO_INI, SALTO_BUCLE], duracion: SALTO_INI.frames + 40,
    gravedadAerea: 1, rastreo: 8, alAterrizar: "S1_IMPACTO",
    acciones: [{ frame: 8, tipo: "saltoApuntado", alcanceMax: 14, alcanceMin: 3, vuelo: 36 }],
    golpes: [golpe(14, 70, { adelante: 0.6, alto: 0.6, radio: 1.0, dano: 60, hitstun: 30, empuje: { h: 2, v: -12 }, derriba: true, hitstop: 9 })],
  }),
  S1_IMPACTO: ataque("S1_IMPACTO", {
    nombre: "Impacto simbionte", anim: SALTO_FIN, duracion: SALTO_FIN.frames,
    golpes: [golpe(1, 5, tent({ adelante: 0.6, alto: 0.6, radio: 2.0, dano: 70, hitstun: 32, empuje: { h: 5, v: 7 }, lanza: true, hitstop: 10 }))],
    acciones: [{ frame: 1, tipo: "onda", clase: "simbionte", radioMax: 4.2, frames: 10, alto: 1.0, rompe: 40, temblor: 0.5, golpe: golpe(0, 0, { dano: 30, hitstun: 24, empuje: { h: 6, v: 4 }, hitstop: 6 }) }],
    cancelaEn: ["L", "H", "G"],
  }),
  // ---------------- E: abanico de tentáculos que atrapa (limita el movimiento)
  A1: ataque("A1", {
    nombre: "Red de tentáculos", cooldown: 540, costoRecurso: 18, anim: SHACK, duracion: SHACK.frames, rastreo: 8,
    golpes: [-0.38, 0, 0.38].map((ang) => golpeEn(SHACK, 0.42, 5, tent({ segmento: segm(5.6, { angulo: ang, horizontal: true, origenAlto: 1.3 }), radio: 0.4, dano: 30, hitstun: 26, blockstun: 10, empuje: { h: 0, v: 0 }, hitstop: 6, efectoVictima: { atrapado: 80, lento: 160 } }))),
    cancelaEn: ["L", "H", "G", "U"],
  }),
  // ---------------- F: coraza simbionte (gasta biomasa mientras dura)
  M1: ataque("M1", {
    nombre: "Coraza simbionte", cooldown: 720, costoRecurso: 30, anim: CORAZA, duracion: CORAZA.frames, rastreo: 0,
    acciones: [{ frame: 10, tipo: "coraza", frames: 420 }],
    cancelaEn: ["L", "H", "S", "A", "G", "U", "esquiva"],
  }),
  // ---------------- G: presa de tentáculos a media distancia (agarre sincronizado)
  G1: ataque("G1", {
    nombre: "Presa de tentáculos", cooldown: 360, anim: PRESA, duracion: PRESA.frames, rastreo: 8, agarre: { ataque: "G1_AZOTE" },
    golpes: [golpeEn(PRESA, 0.2, 5, tent({ segmento: segm(3.8), radio: 0.45, agarre: true, agarreAereo: true, dano: 0, hitstop: 5 }))],
  }),
  G1_AZOTE: ataque("G1_AZOTE", {
    nombre: "Azote simbionte", anim: AZOTE, duracion: AZOTE.frames, rastreo: 0, invulnerable: [1, 40],
    sujecion: [
      { f: 1, adelante: 3.0, alto: 1.8, agarreAltura: 0.5 },
      { f: 16, adelante: 1.6, alto: 3.4, agarreAltura: 0.45 },
      { f: 34, adelante: 1.4, alto: 3.6, agarreAltura: 0.4 },
      { f: 44, adelante: 1.5, alto: 0.6, agarreAltura: 0.2 },
    ],
    acciones: [{ frame: 44, tipo: "soltarAgarre", direccion: "abajo", golpe: golpe(0, 0, tent({ dano: 110, hitstun: 50, empuje: { h: 3, v: -8 }, derriba: true, hitstop: 13 })) }],
  }),
  // ---------------- R: expansión simbionte (se hunde, emerge bajo el rival, tentáculos radiales y onda final)
  DEF: ataque("DEF", {
    nombre: "Expansión simbionte", anim: DEF, duracion: duracionSecuencia(DEF), costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, inicioAparicion + 4], rastreo: inicioAparicion,
    avance: [{ desde: DEF[0].frames, hasta: inicioAparicion, vel: 7 }],
    golpes: [
      golpe(emerge, emerge + 8, tent({ adelante: 0.5, alto: 1.0, radio: 2.2, dano: 140, hitstun: 60, blockstun: 30, chip: 0.25, empuje: { h: 4, v: 13 }, lanza: true, hitstop: 14, desgasteGuardia: 50 })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => golpe(emerge + 4, emerge + 14, tent({ segmento: segm(4.8, { angulo: (i / 8) * Math.PI * 2, horizontal: true, elevacion: 0.25, origenAlto: 1.2, crecer: 6 }), radio: 0.45, dano: 35, hitstun: 50, empuje: { h: 6, v: 9 }, lanza: true, hitstop: 8 }))),
    ],
    acciones: [{ frame: emerge + 16, tipo: "onda", clase: "simbionte", radioMax: 7.5, frames: 18, alto: 2.5, rompe: 120, temblor: 0.8,
      golpe: golpe(0, 0, { dano: 90, hitstun: 50, blockstun: 24, chip: 0.25, empuje: { h: 10, v: 8 }, lanza: true, derriba: true, hitstop: 12, clase: "simbionte" }) }],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Bestia simbionte: zarpazos agachados de gran arco, mordida, azote con ambos brazos,
// embestida a ras del suelo, salto bestial, golpes de oso y de simio (mocap CMU), y los
// tentáculos del modelo. Cada tramo de la cadena tiene un remate distinto con H.
const mov = crearMovimientos("venom");
const mv = (clip, desde, hasta, vel = 1) => V(clip, desde, hasta, vel);
Object.assign(ataques, juntar(
  mov("L3", "medio", { nombre: "Zarpazo bestial", ranura: "zarpazoBestialD", vel: 1.15, t: 0.26, socket: "manoD", dano: 52, siguiente: { L: "L4", H: "LH3" } }),
  mov("L4", "medio", { nombre: "Contrazarpazo", ranura: "zarpazoBestialI", vel: 1.2, t: 0.26, socket: "manoI", dano: 54, siguiente: { L: "L5", H: "LH4" } }),
  mov("LH2", "fuerte", { nombre: "Mordida", ranura: "mordida", vel: 1.0, t: 0.27, socket: "cabeza", dano: 68, golpe: { adelante: 1.2, alto: 1.7 } }),
  mov("LH3", "barrido", { nombre: "Azote doble", ranura: "azoteDoble", vel: 1.05, t: 0.38, socket: "manoD", dano: 66, radio: 0.95 }),
  mov("LH4", "fuerte", { nombre: "Martillazo simbionte", ranura: "p_martillazo", vel: 1.1, socket: "manoI", dano: 74 }),
  mov("CL1", "carrera", { nombre: "Embestida a ras del suelo", ranura: "embestidaAgachada", vel: 1.0, t: 0.4, socket: "manoD", dano: 60, siguiente: { L: "L3" } }),
  mov("CH1", "barrido", { nombre: "Salto bestial", ranura: "saltoBestial", vel: 1.0, t: 0.62, socket: "manoD", dano: 70, radio: 1.0, avance: [{ desde: 8, hasta: 36, vel: 8.5 }] }),
  mov("XL1", "contra", { nombre: "Zarpazo de oso", ranura: "c_oso", vel: 1.4, socket: "manoD", dano: 58 }),
  mov("XH1", "ascendente", { nombre: "Latigazo de tentáculos", anim: mv("103511_Attack03", 0.35, 0.85, 1.0), t: 0.45, socket: "manoD", dano: 56, golpe: { clase: "tentaculo" } }),
  mov("BL1", "barrido", { nombre: "Garra de simio", ranura: "c_mono", vel: 1.4, socket: "manoI", dano: 46 }),
  mov("BH1", "fuerte", { nombre: "Volado simbionte", ranura: "p_volado", vel: 1.1, socket: "manoD", dano: 62 }),
  mov("AL3", "aereo", { nombre: "Zarpazo aéreo", ranura: "zarpazoBestialI", vel: 1.25, t: 0.26, socket: "manoI", dano: 48, empuje: { h: 5, v: -3 }, derriba: true }),
  mov("AP1", "aereo", { nombre: "Tentáculo de persecución", anim: mv("103551_Fire_R", 0, 0.3, 0.8), t: 0.15, socket: "manoD", dano: 28, avance3D: true, avance: [{ desde: 3, hasta: 14, vel: 15 }], golpe: { clase: "tentaculo" }, siguiente: { L: "AL1" } }),
));

export default {
  id: "venom",
  nombre: "VENOM",
  jugable: true,
  arquetipo: "Simbionte · tentáculos · presión",
  rol: "Asaltante",
  vida: 2000,
  recurso: "biomasa",
  resistenciaGolpes: 0.9,
  modelo: {
    url: "./modelos/venom.glb",
    urlCompleto: "./modelos/venom-completo.glb",
    escala: 1, rotacionY: 0,
    altura: 2.901,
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
      agarrado: { clip: "Knockout", bucle: true },
      balanceo: [{ clip: "103551_Fire_R" }, { clip: "103551_Swing_Start" }],
      pared: { clip: "Onwall_Idle", bucle: true },
      paredMover: { clip: "103501_Wallrun_F", bucle: true },
    },
  },
  // La cámara se aleja y sube un poco: Venom es más grande que el resto.
  camara: { altura: 2.0, escalaDistancia: 1.25, distCinematica: 4.6 },
  estilo: { anticipacion: 1.6, retencion: 2, inclinacionCarrera: 0.22, alabeo: 0.35, aterrizaje: 0.12 },
  apariencia: { cuerpo: "#15171d", detalle: "#e8ecf2", brillo: "#ffffff", altura: 2.2, hombros: 1.3, masa: 1.4 },
  radioCuerpo: 0.82,   // 0.8: ancho visible del modelo (separación entre cuerpos)
  hurtbox: { radio: 0.55, alto: 2.25 },
  movilidad: {
    caminar: 4.4, correr: 9.4, aceleracion: 36, friccion: 30, controlAereo: 17,
    salto: 10.6, saltos: 2, gravedad: 27, peso: 1.3, velCaidaMax: 22,
    esquiva: { vel: 14, frames: 15, invulnerable: [2, 10] },
    dashAereo: { vel: 17, frames: 14, maxPorSalto: 1 },
    vuelo: null,
    // Balanceo con tentáculo: con los saltos agotados, Espacio dispara un tentáculo a un
    // punto alto delante y Venom se columpia (máx. 2 por salto).
    balanceo: { alcance: 8, altura: 6.5, alturaMinima: 6, frames: 50, empuje: 5, impulso: 12, max: 2 },
    // Desplazamiento por paredes compatibles (obstáculos "escalables" del escenario).
    pared: true,
  },
  // Asistencia (botones laterales): lo que hace este personaje al entrar desde la reserva.
  asistencia: { boton: "A", nombre: "Red de tentáculos" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    aire: { L: "AL1", H: "AH1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
    persecucion: { L: "AP1" }, descenso: { L: "AH1", H: "AH1" },
  },
  habilidades: {
    L: "Cadena de 5 (zarpazo, garra, zarpazos bestiales, ráfaga lanzadora) con remates propios; en carrera, embestida a ras del suelo; tras esquivar, zarpazo de oso; hacia atrás, garra de simio; en el aire, 3 golpes, persecución con tentáculo y caída frenética.",
    H: "Tentáculo direccional: atrae al rival hacia Venom.",
    S: "Salto depredador hacia la mira con impacto descendente.",
    A: "Abanico de tentáculos que atrapa y ralentiza.",
    M: "Coraza simbionte: mitad de daño y armadura (consume biomasa).",
    U: "Expansión simbionte: emerge bajo el rival con tentáculos y onda final.",
    G: "Presa de tentáculos a media distancia: levanta y azota.",
  },
  seleccion: { rol: "Asaltante · presión y movilidad", estadisticas: { vida: 4, poder: 4, velocidad: 4, alcance: 3, dificultad: 3 }, color: "#d8e2ff" },
  ia: {
    estilo: "rushdown", rangoPreferido: [1.8, 3.4], agresividad: 0.8,
    tactica: { distancia: 3.4, presion: [80, 160], acecho: [20, 55], entradas: ["carrera", "salto", "habilidad", "dash"], salidas: ["esquiva", "lateral"], vertical: 0.3 },
    reaccion: 15, probBloqueo: 0.45, probEsquiva: 0.3, probSalto: 0.2,
    combos: [["L", "L", "L", "L", "L", "salto", "L", "L", "L", "H"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "L", "L", "L", "H"], ["H", "L", "L", "L"], ["L", "L", "G"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "H", rango: [2, 7], prob: 0.8, siRivalVuela: true }, { boton: "S", rango: [4, 13], prob: 0.6, siRivalVuela: true },
      { boton: "H", rango: [3, 6.5], prob: 0.45 },
      { boton: "S", rango: [5, 13], prob: 0.3 },
      { boton: "A", rango: [1.5, 5], prob: 0.35 },
      { boton: "G", rango: [1.5, 3.6], prob: 0.4, siBloquea: true },
      { boton: "M", rango: [0, 6], prob: 0.25, siVidaBaja: true },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
