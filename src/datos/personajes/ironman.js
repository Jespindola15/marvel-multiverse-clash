import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// IRON MAN (0.6) — armadura tecnológica (modelo Endgame / Mark 85 de Marvel Rivals).
// Emisores en palmas, reactor del pecho y botas (sockets medidos sobre el esqueleto).
// Repulsores individuales que salen de la palma que dispara, unibeam continuo desde el
// reactor (haz con raycast: el rayo se corta en el primer obstáculo o rival), misiles
// con arco y explosión de área, escudo nanotecnológico frontal y armamento desplegable
// (las armas flotantes del propio modelo se convierten en torretas autónomas).

const B = "iron_man";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const REP = C("repulsor", 0, 0.6, 1.3);
const REP2 = C("repulsorDoble", 0, 0.7, 1.3);
const PUNO = C("golpePropulsado", 0, 0.75, 1.1);
const UNI = { ...C("unibeam", 0.15, 1.3, 0.55) };
const MIS = C("misiles", 0, 1.2, 1.1);
const ESC = C("bloqueo", 0, 0.6, 0.8);
const DESP = C("despegue", 0, 0.6, 0.7);
const ULTI = C("unibeam", 0, 1.4, 0.4);

const energia = (props) => ({ clase: "repulsor", hitstop: 4, ...props });
const repulsor = (frame, socket, props = {}) => ({
  frame, socket, tipo: "repulsor", velocidad: 52, vida: 40, radio: 0.3,
  golpe: golpe(0, 0, energia({ dano: 24, hitstun: 18, blockstun: 10, empuje: { h: 2.2, v: 0 }, ...props })),
});

const ataques = {
  L1: ataque("L1", {
    nombre: "Repulsor derecho", anim: REP, duracion: REP.frames, movil: 0.55, rastreo: 4,
    proyectiles: [repulsor(fr(REP, 0.2), "manoD")],
    siguiente: { L: "L2" }, cadenaLibre: 12, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Repulsor izquierdo", anim: REP2, duracion: REP2.frames, movil: 0.55, rastreo: 4,
    proyectiles: [repulsor(fr(REP2, 0.2), "manoI")],
    siguiente: { L: "L3" }, cadenaLibre: 12, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Puño propulsado", anim: PUNO, duracion: PUNO.frames, movil: 0, rastreo: 8,
    avance: [{ desde: 3, hasta: 14, vel: 13 }],
    golpes: [golpeEn(PUNO, 0.22, 5, { socket: "manoD", extension: 0.2, radio: 0.6, dano: 62, hitstun: 32, blockstun: 14, empuje: { h: 9, v: 3 }, hitstop: 8, clase: "propulsor" })],
    cancelaEn: ["H", "S", "A", "U", "esquiva"],
  }),
  // RMB: unibeam — rayo continuo desde el reactor del pecho; sigue la mira.
  H1: ataque("H1", {
    nombre: "Unibeam", cooldown: 240, costoRecurso: 30, anim: UNI, duracion: UNI.frames, rastreo: 10, sigueMira: true, movil: 0.15,
    acciones: [{ frame: 14, tipo: "haz", clase: "unibeam", socket: "pecho", largo: 24, radio: 0.42, frames: UNI.frames - 18, cadencia: 8, crecer: 5,
      golpe: golpe(0, 0, energia({ clase: "unibeam", dano: 10, hitstun: 12, blockstun: 6, chip: 0.2, empuje: { h: 1.2, v: 0 }, hitstop: 2 })) }],
  }),
  // Q: andanada de misiles desde las armas flotantes: arco, guiado leve y explosión de área.
  S1: ataque("S1", {
    nombre: "Andanada de misiles", cooldown: 360, costoRecurso: 30, anim: MIS, duracion: MIS.frames, rastreo: 10, movil: 0.3,
    proyectiles: [0, 1, 2, 3, 4, 5].map((i) => ({
      frame: 16 + i * 5, socket: i % 2 ? "canonI" : "canonD", tipo: "misil", velocidad: 24, vida: 90, radio: 0.3, guiado: 0.07, arco: 5, gravedad: 3, abanico: (i - 2.5) * 0.09,
      golpe: golpe(0, 0, { dano: 20, hitstun: 22, blockstun: 10, empuje: { h: 3, v: 2 }, hitstop: 4, clase: "explosion" }),
      area: { radio: 2.2, frames: 8, clase: "explosion", rompe: 60, golpe: golpe(0, 0, { dano: 18, hitstun: 20, empuje: { h: 4, v: 3 }, hitstop: 3, clase: "explosion" }) },
    })),
  }),
  // E: escudo nanotecnológico frontal (absorbe golpes y proyectiles hasta romperse).
  A1: ataque("A1", {
    nombre: "Escudo nanotecnológico", cooldown: 540, anim: ESC, duracion: ESC.frames, rastreo: 0,
    acciones: [{ frame: 6, tipo: "escudo", clase: "nano", frames: 240, hp: 320 }],
    cancelaEn: ["L", "H", "S", "M", "U", "esquiva"],
  }),
  // F: armamento desplegable — dos torretas nanotecnológicas autónomas.
  M1: ataque("M1", {
    nombre: "Armamento desplegable", cooldown: 720, costoRecurso: 35, anim: DESP, duracion: DESP.frames, rastreo: 0,
    acciones: [{ frame: 12, tipo: "drones", clase: "torreta", cantidad: 2, max: 2, socket: "pecho", hp: 90, vida: 480, cadencia: 42, rango: 4.5,
      golpe: golpe(0, 0, energia({ dano: 10, hitstun: 12, blockstun: 6, empuje: { h: 1, v: 0 } })) }],
    cancelaEn: ["L", "H", "S", "A", "U"],
  }),
  // R: sobrecarga del reactor — unibeam máximo con ambas palmas (tres haces).
  DEF: ataque("DEF", {
    nombre: "Sobrecarga del reactor", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, 20], rastreo: 30, sigueMira: true, congelar: 20,
    acciones: ["pecho", "manoD", "manoI"].map((socket) => ({ frame: 22, tipo: "haz", clase: socket === "pecho" ? "unibeamMax" : "repulsorMax", socket, largo: 28, radio: socket === "pecho" ? 0.9 : 0.45, frames: 100, cadencia: 10, crecer: 8,
      golpe: golpe(0, 0, energia({ clase: "unibeam", dano: socket === "pecho" ? 14 : 6, hitstun: 16, blockstun: 8, chip: 0.25, empuje: { h: 2.5, v: 0.5 }, hitstop: 2 })) })),
  }),
  AL1: ataque("AL1", {
    nombre: "Repulsor aéreo", anim: REP, aereo: true, duracion: REP.frames, gravedadAerea: 0.1,
    proyectiles: [repulsor(fr(REP, 0.2), "manoD", { empuje: { h: 2, v: -1 } })],
    siguiente: { L: "AL2" }, cadenaLibre: 12, cancelaEn: ["H", "S", "esquiva"],
  }),
  AL2: ataque("AL2", {
    nombre: "Repulsor doble aéreo", anim: REP2, aereo: true, duracion: REP2.frames, gravedadAerea: 0.1,
    proyectiles: [repulsor(fr(REP2, 0.18), "manoI"), repulsor(fr(REP2, 0.24), "manoD")],
    cancelaEn: ["H", "S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("XL1", "contra", { nombre: "Patada propulsada", ranura: "patadaPropulsada", vel: 1.1, t: 0.3, socket: "pieD", dano: 56, golpe: { clase: "propulsor" } }),
  mov("XH1", "ascendente", { nombre: "Uppercut propulsado", ranura: "golpeAscendente", vel: 1.1, t: 0.3, socket: "manoD", dano: 58, golpe: { clase: "propulsor" } }),
  mov("LH2", "medio", { nombre: "Directo blindado", ranura: "p_cross", vel: 1.2, socket: "manoD", dano: 50, siguiente: { L: "L3" } }),
));
ataques.BL1 = { ...ataques.L1, id: "BL1", nombre: "Ráfaga en retirada", anim: C("rafagaRepulsores", 0, 0.9, 1.2), duracion: segundosAFrames(0.9, 1.2), movil: 1.0,
  proyectiles: [repulsor(12, "manoD"), repulsor(22, "manoI"), repulsor(32, "manoD")], siguiente: { L: "L2" } };
ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };

// 0.10: golpe de área cercano representado por su onda (no una esfera invisible).
ataques.BH1 = ataque("BH1", {
  nombre: "Sobrecarga corta", anim: C("sobrecarga", 0, 0.9, 1.0), duracion: segundosAFrames(0.9), rastreo: 8,
  acciones: [{ frame: 25, tipo: "onda", clase: "repulsor", radioMax: 3.2, radioInicial: 0.6, frames: 10, alto: 2.2, rompe: 20, golpe: golpe(0, 0, { dano: 55, hitstun: 30, blockstun: 14, empuje: { h: 9, v: 3 }, hitstop: 7, clase: "repulsor" }) }],
  cancelaEn: ["S", "U", "esquiva"],
});

export default {
  id: "ironman",
  nombre: "IRON MAN",
  jugable: true,
  arquetipo: "Armadura · vuelo · energía",
  rol: "Artillero aéreo",
  vida: 1750,
  recurso: "reactor",
  modelo: {
    url: "./modelos/roster/iron_man.glb",
    altura: 1.95,
    animaciones: perfilBiblioteca(B),
  },
  // Huesos propios: armas flotantes (desplegables) y emisores.
  sockets: { huesos: { canonD: "^FloatingGun_r_4", canonI: "^FloatingGun_l_4" } },
  camara: { altura: 1.9, escalaDistancia: 1.05, distCinematica: 4.2 },
  estilo: { anticipacion: 1.3, retencion: 2, inclinacionCarrera: 0.08, alabeo: 0.55, inclinacionVuelo: 1.05, aterrizaje: 0.1, brazosVuelo: { D: [-0.35, -0.9, -0.25], I: [-0.35, -0.9, 0.25], peso: 0.9 } },
  apariencia: { cuerpo: "#a3191c", detalle: "#e0b23a", brillo: "#9feaff", altura: 1.95, hombros: 1.1, masa: 1.1 },
  hurtbox: { radio: 0.48, alto: 1.95 },
  movilidad: {
    caminar: 4.2, correr: 8.6, aceleracion: 30, friccion: 26, controlAereo: 16,
    salto: 10.5, saltos: 1, gravedad: 25, peso: 1.1, velCaidaMax: 22,
    esquiva: { vel: 15, frames: 14, invulnerable: [2, 10] },
    dashAereo: { vel: 22, frames: 12, maxPorSalto: 2 },
    // Vuelo con propulsores: rápido, con mucha inercia y aceleración con Shift.
    vuelo: { modo: "levitacion", estilo: "propulsores", combustible: 480, recargaSuelo: 4, velSubida: 7, velBajada: 8, velHorizontal: 10.5, multAceleracion: 1.6, aceleracion: 20, alturaMax: 15, controlAereoExtra: 0 },
  },
  asistencia: { boton: "S", aereo: true, nombre: "Andanada de misiles" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Repulsores alternando palmas (desde la palma que dispara); 3.º golpe: puño propulsado.",
    H: "Unibeam: rayo continuo desde el reactor del pecho que sigue la mira.",
    S: "Andanada de 6 misiles con arco, guiado leve y explosión de área.",
    A: "Escudo nanotecnológico frontal (absorbe golpes y proyectiles).",
    M: "Armamento desplegable: dos torretas autónomas que disparan al rival.",
    U: "Sobrecarga del reactor: tres haces (pecho y palmas).",
  },
  seleccion: { rol: "Artillero aéreo · tecnología", estadisticas: { vida: 3, poder: 4, velocidad: 4, alcance: 5, dificultad: 3 }, color: "#ffcf4a" },
  ia: {
    estilo: "zoner", rangoPreferido: [6, 12], agresividad: 0.55,
    reaccion: 16, probBloqueo: 0.3, probEsquiva: 0.35, probSalto: 0.3, vuela: true,
    combos: [["L", "L", "L"], ["L", "L", "H"]],
    habilidades: [
      { boton: "H", rango: [5, 20], prob: 0.35 },
      { boton: "S", rango: [7, 20], prob: 0.35 },
      { boton: "A", rango: [0, 8], prob: 0.4, siAmenaza: true },
      { boton: "M", rango: [3, 16], prob: 0.3 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
