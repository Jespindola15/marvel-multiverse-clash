import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// DAREDEVIL (0.6) — artes marciales, bastones y percepción sensorial.
// Los bastones son objetos: en la mano siguen al hueso del arma; lanzado, el bastón es
// una entidad que vuela, rebota en superficies (hasta 2 veces, buscando al rival tras
// cada rebote) y vuelve a la mano. El cable es una cuerda que se ancla a superficies o
// al rival para desplazarse. El sentido radar (limitado: dura 5 s y consume recurso)
// muestra pulsos y siluetas de amenazas y amplía la ventana de contraataque.

const B = "daredevil";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const JAB = C("jab", 0, 0.45, 1.1);
const CROSS = C("cross", 0, 0.5, 1.1);
const B1 = C("baston1", 0, 0.37, 0.85);
const B2 = C("baston2", 0, 0.47, 0.85);
const PATADA = C("patada", 0.4, 1.05, 1.1);
const LANZ = C("lanzarBaston", 0, 1.0, 1.1);
const CABLE = C("cable", 0, 0.7, 1.0);
const CABLE_V = { ...C("caida", 0, 0.5, 1), frames: 24, bucle: true };
const RADAR = C("contraParry", 0, 0.6, 1);
const PARRY = C("parry", 0, 1.0, 1.0);
const CPARRY = C("bastonCombo", 0.45, 1.0, 1.1);
const ULTI = C("bastonCombo", 0, 2.73, 1.0);
const PSALTO = C("patadaSalto", 0.45, 1.2, 1.15);

const marcial = (props) => ({ clase: "golpe", radio: 0.45, hitstop: 4, ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Jab", anim: JAB, duracion: JAB.frames, movil: 0.5,
    avance: [{ desde: 1, hasta: 6, vel: 3 }],
    golpes: [golpeEn(JAB, 0.12, 4, marcial({ socket: "manoI", extension: 0.2, dano: 34, hitstun: 16, blockstun: 9, empuje: { h: 1, v: 0 } }))],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Directo", anim: CROSS, duracion: CROSS.frames, movil: 0.45,
    avance: [{ desde: 1, hasta: 7, vel: 3.2 }],
    golpes: [golpeEn(CROSS, 0.15, 4, marcial({ socket: "manoD", extension: 0.2, dano: 38, hitstun: 17, blockstun: 10, empuje: { h: 1.3, v: 0 } }))],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Bastonazo", anim: B1, duracion: B1.frames + 4, movil: 0.35,
    alternativa: { si: "sinBaston", ataque: "L3_P" },
    avance: [{ desde: 1, hasta: 8, vel: 3.5 }],
    golpes: [golpeEn(B1, 0.2, 6, marcial({ clase: "baston", barrido: "bastonD", base: "manoD", radio: 0.32, dano: 44, hitstun: 18, blockstun: 11, empuje: { h: 1.6, v: 0 } }))],
    siguiente: { L: "L4" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3_P: ataque("L3_P", {
    nombre: "Codazo", anim: CROSS, duracion: CROSS.frames, movil: 0.4,
    golpes: [golpeEn(CROSS, 0.15, 4, marcial({ socket: "manoD", dano: 30, hitstun: 18, blockstun: 10, empuje: { h: 1.6, v: 0 } }))],
    siguiente: { L: "L4" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L4: ataque("L4", {
    nombre: "Patada giratoria", anim: PATADA, duracion: PATADA.frames, movil: 0.2,
    avance: [{ desde: 2, hasta: 12, vel: 4 }],
    golpes: [golpeEn(PATADA, 0.7, 5, marcial({ socket: "pieD", extension: 0.2, radio: 0.6, dano: 64, hitstun: 36, blockstun: 14, empuje: { h: 2, v: 10 }, lanza: true, hitstop: 7 }))],
    cancelaEn: ["salto", "H", "S", "U"],
  }),
  // RMB: bastón boomerang — rebota en superficies, busca al rival y vuelve a la mano.
  H1: ataque("H1", {
    nombre: "Bastón boomerang", cooldown: 150, anim: LANZ, duracion: LANZ.frames, rastreo: 8,
    alternativa: { si: "sinBaston", ataque: "H1_LLAMAR" },
    acciones: [{ frame: fr(LANZ, 0.36), tipo: "lanzarArma", clase: "baston", socket: "bastonD", vel: 30, alcance: 15, radio: 0.4, rebotes: 2, velRetorno: 30,
      golpe: golpe(0, 0, { clase: "baston", dano: 46, hitstun: 26, blockstun: 10, empuje: { h: 3, v: 2 }, hitstop: 5 }),
      golpeRetorno: golpe(0, 0, { clase: "baston", dano: 24, hitstun: 22, blockstun: 8, empuje: { h: -3, v: 2 }, hitstop: 4 }) }],
    cancelaEn: ["L", "S", "A", "U"],
  }),
  H1_LLAMAR: ataque("H1_LLAMAR", {
    nombre: "Recuperar bastón", anim: RADAR, duracion: 20, rastreo: 0,
    acciones: [{ frame: 2, tipo: "llamarArma", clase: "baston" }],
    cancelaEn: ["L", "S", "A", "U", "esquiva"],
  }),
  // Q: cable de agarre — se ancla a una superficie o al rival y lo usa para desplazarse.
  S1: ataque("S1", {
    nombre: "Cable de agarre", cooldown: 150, anim: [CABLE, CABLE_V], duracion: CABLE.frames + 24, aereo: true, gravedadAerea: 0.15, rastreo: 4,
    acciones: [{ frame: fr(CABLE, 0.27), tipo: "cuerda", clase: "cable", socket: "manoD", vel: 70, largoMax: 20, radio: 0.25, efecto: "zip", fuerza: 21, frames: 30, anclaSuperficie: true, objetos: false,
      golpe: golpe(0, 0, { clase: "cable", dano: 12, hitstun: 24, empuje: { h: 0, v: 0 }, hitstop: 3 }) }],
    cancelaEn: ["L", "H", "A", "M", "U", "salto"],
  }),
  // E: sentido radar (5 s): pulsos y siluetas de amenazas; ventana de contraataque ×2,5.
  A1: ataque("A1", {
    nombre: "Sentido radar", cooldown: 600, costoRecurso: 40, anim: RADAR, duracion: RADAR.frames, rastreo: 0,
    acciones: [{ frame: 6, tipo: "estado", efecto: "radar", frames: 300 }],
    cancelaEn: ["L", "H", "S", "M", "U", "esquiva"],
  }),
  // F: contraataque técnico — guardia; si lo golpean responde con una ráfaga de bastón.
  M1: ataque("M1", {
    nombre: "Contraataque técnico", cooldown: 300, anim: PARRY, duracion: 40, rastreo: 0,
    contra: { desde: 2, hasta: 26, ataque: "M1_CONTRA", recurso: 15, clase: "contra" },
  }),
  M1_CONTRA: ataque("M1_CONTRA", {
    nombre: "Respuesta del diablo", anim: CPARRY, duracion: CPARRY.frames, invulnerable: [1, 16], rastreo: 6,
    avance: [{ desde: 1, hasta: 6, vel: 6 }],
    golpes: [golpeEn(CPARRY, 0.67, 6, marcial({ clase: "baston", barrido: "bastonD", base: "manoD", radio: 0.45, dano: 70, hitstun: 42, blockstun: 14, empuje: { h: 7, v: 7 }, lanza: true, hitstop: 10 }))],
  }),
  // R: el diablo de Hell's Kitchen — ráfaga de bastones y patada final.
  DEF: ataque("DEF", {
    nombre: "El diablo de Hell's Kitchen", anim: [ULTI, PSALTO], duracion: ULTI.frames + PSALTO.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, 120], rastreo: 80,
    avance: [{ desde: 4, hasta: 40, vel: 4 }],
    golpes: [24, 40, 60, 83, 100, 120].map((f, i) => golpe(f, f + 8, marcial({ clase: "baston", barrido: i % 2 ? "bastonI" : "bastonD", base: i % 2 ? "manoI" : "manoD", radio: 0.55, dano: 30, hitstun: 50, chip: 0.25, empuje: { h: 0.6, v: 2.5 }, hitstop: 5 })))
      .concat([golpe(ULTI.frames + fr(PSALTO, 1.0), ULTI.frames + fr(PSALTO, 1.0) + 6, marcial({ socket: "pieI", radio: 0.8, dano: 120, hitstun: 60, blockstun: 24, chip: 0.25, empuje: { h: 10, v: 9 }, lanza: true, derriba: true, hitstop: 14 }))]),
  }),
  AL1: ataque("AL1", {
    nombre: "Bastonazo aéreo", anim: B2, aereo: true, duracion: B2.frames + 4,
    golpes: [golpeEn(B2, 0.23, 6, marcial({ clase: "baston", barrido: "bastonD", base: "manoD", radio: 0.36, dano: 32, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.5 } }))],
    siguiente: { L: "AL2" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Patada en picada", anim: PSALTO, aereo: true, duracion: PSALTO.frames,
    golpes: [golpeEn(PSALTO, 1.0, 5, marcial({ socket: "pieI", radio: 0.6, dano: 40, hitstun: 30, blockstun: 12, empuje: { h: 3, v: -7 }, derriba: true, hitstop: 7 }))],
    cancelaEn: ["S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("LH2", "medio", { nombre: "Uno-dos ciego", ranura: "p_unoDos", vel: 1.3, t: [0.4, 0.6], socket: ["manoI", "manoD"], dano: 48, siguiente: { L: "L3" } }),
  mov("LH3", "lanzador", { nombre: "Uppercut del Diablo", ranura: "p_uppercut", vel: 1.2, socket: "manoD", dano: 58 }),
  mov("L5", "fuerte", { nombre: "Patada giratoria en salto", ranura: "a_patadaGiroSalto", vel: 1.3, socket: "pieD", dano: 68 }),
  mov("CL1", "carrera", { nombre: "Patada voladora", ranura: "k_circularD", vel: 1.3, t: 0.53, socket: "pieD", dano: 54 }),
  mov("CH1", "barrido", { nombre: "Bastón giratorio", ranura: "bastonGiro", vel: 1.2, t: 0.4, socket: "manoD", dano: 56, radio: 1.1 }),
  mov("XL1", "contra", { nombre: "Contragancho", ranura: "p_gancho", vel: 1.3, socket: "manoD", dano: 54 }),
  mov("XH1", "lanzador", { nombre: "Patada circular", ranura: "k_circularD", vel: 1.35, t: 0.53, socket: "pieD", dano: 56 }),
  mov("BL1", "barrido", { nombre: "Patada lateral baja", ranura: "k_lateralD", vel: 1.3, t: 0.48, socket: "pieD", dano: 46 }),
  mov("BH1", "ascendente", { nombre: "Bastonazo ascendente", ranura: "e_espada1", vel: 1.3, socket: "manoD", dano: 52 }),
  mov("AR1", "remate", { nombre: "Bastonazo descendente", ranura: "golpeDescendente", vel: 1.1, t: 0.36, socket: "manoD", dano: 60 }),
));
ataques.L4.siguiente = { ...(ataques.L4.siguiente ?? {}), L: "L5" };
ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), H: "LH3" };

export default {
  id: "daredevil",
  nombre: "DAREDEVIL",
  jugable: true,
  arquetipo: "Artes marciales · bastones · radar",
  rol: "Duelista",
  vida: 1850,
  recurso: "concentracion",
  modelo: {
    url: "./modelos/roster/daredevil.glb",
    altura: 1.82,
    animaciones: perfilBiblioteca(B),
  },
  // Bastones: mallas propias ancladas a las manos (el modelo no los trae visibles).
  // `ocultarMallas`: tarjetas de efecto de fuego del modelo original (no son geometría).
  sockets: {
    virtuales: { bastonD: { desde: "^weapon_r_\\d+$", hacia: "^WeaponPoint_end", largo: 0.5 }, bastonI: { desde: "^weapon_l_\\d+$", hacia: "^WeaponPoint_L_end", largo: 0.5 } },
    ocultarMallas: "Fire",
  },
  camara: { altura: 1.75, escalaDistancia: 1.0, distCinematica: 4 },
  estilo: { anticipacion: 1.3, retencion: 1, inclinacionCarrera: 0.18, alabeo: 0.4, aterrizaje: 0.09 },
  apariencia: { cuerpo: "#8a1414", detalle: "#3a0a0a", brillo: "#ff6464", altura: 1.82, hombros: 1.05, masa: 1 },
  hurtbox: { radio: 0.45, alto: 1.82 },
  movilidad: {
    caminar: 4.6, correr: 9.8, aceleracion: 40, friccion: 32, controlAereo: 19,
    salto: 12, saltos: 2, gravedad: 27, peso: 0.95, velCaidaMax: 21,
    esquiva: { vel: 16, frames: 14, invulnerable: [1, 10] },
    dashAereo: { vel: 18, frames: 12, maxPorSalto: 1 },
    vuelo: null,
  },
  asistencia: { boton: "H", nombre: "Bastón boomerang" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" }, descenso: { L: "AR1", H: "AR1" },
  },
  habilidades: {
    L: "Jab, directo, bastonazo y patada giratoria lanzadora.",
    H: "Bastón boomerang: rebota en superficies, busca al rival y vuelve a la mano.",
    S: "Cable de agarre: se ancla a superficies o al rival para desplazarse.",
    A: "Sentido radar (5 s): siluetas de amenazas y ventana de contraataque ampliada.",
    M: "Contraataque técnico: guardia que responde con una ráfaga de bastón.",
    U: "El diablo de Hell's Kitchen: ráfaga de bastones y patada final.",
  },
  seleccion: { rol: "Duelista · contraataque y bastones", estadisticas: { vida: 3, poder: 3, velocidad: 4, alcance: 3, dificultad: 5 }, color: "#ff6464" },
  ia: {
    estilo: "tecnico", rangoPreferido: [1.2, 2.6], agresividad: 0.9,
    tactica: { distancia: 3.0, presion: [70, 130], acecho: [25, 60], entradas: ["dash", "carrera", "caminar", "salto"], salidas: ["esquiva", "lateral"], vertical: 0.25 },
    reaccion: 12, probBloqueo: 0.5, probEsquiva: 0.35, probSalto: 0.25,
    combos: [["L", "L", "L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["H", "L", "L", "L"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "S", rango: [3, 18], prob: 0.7, siRivalVuela: true }, { boton: "H", rango: [2, 14], prob: 0.6, siRivalVuela: true },
      { boton: "H", rango: [4, 14], prob: 0.4 },
      { boton: "S", rango: [8, 18], prob: 0.25 },
      { boton: "A", rango: [0, 20], prob: 0.2 },
      { boton: "M", rango: [0, 3.5], prob: 0.35, siAmenaza: true },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
