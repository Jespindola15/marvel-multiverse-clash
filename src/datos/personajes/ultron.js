import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// ULTRON (0.6) — rayos energéticos, vuelo, drones y autorreparación.
// Los drones son entidades independientes con posición, movimiento, colisión, vida,
// objetivo, ataques y duración: orbitan al rival y le disparan, y se pueden destruir con
// golpes o proyectiles. "Ataque coordinado" ordena una ráfaga simultánea a todos.

const B = "ultron";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const G1 = C("golpe1", 0, 0.6, 1.1);
const G2 = C("golpe2", 0, 0.6, 1.1);
const DISP = C("disparo", 0, 0.7, 1.2);
const DOBLE = C("disparoDoble", 0, 0.7, 0.55);
const DRON = C("drones", 0, 0.37, 0.5);
const PULSO = C("pulso", 0, 0.9, 1.0);
const REP = C("autorreparacion", 0, 1.6, 1.0);
const ULTI = C("disparoDoble", 0, 0.7, 0.3);

const energia = (props) => ({ clase: "laser", hitstop: 4, ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Puño de vibranium", anim: G1, duracion: G1.frames, movil: 0.35,
    avance: [{ desde: 2, hasta: 9, vel: 3.5 }],
    golpes: [golpeEn(G1, 0.2, 4, { socket: "manoI", extension: 0.2, radio: 0.55, dano: 38, hitstun: 18, blockstun: 11, empuje: { h: 1.5, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Martillo de puño", anim: G2, duracion: G2.frames, movil: 0.3,
    avance: [{ desde: 2, hasta: 9, vel: 3.5 }],
    golpes: [golpeEn(G2, 0.2, 4, { socket: "manoD", extension: 0.2, radio: 0.55, dano: 42, hitstun: 20, blockstun: 12, empuje: { h: 2, v: 0 }, hitstop: 6 })],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Ráfaga encefálica", anim: DISP, duracion: DISP.frames, movil: 0.3, rastreo: 6,
    proyectiles: [{ frame: fr(DISP, 0.2), socket: "manoD", tipo: "laserUltron", velocidad: 46, vida: 40, radio: 0.32,
      golpe: golpe(0, 0, energia({ dano: 38, hitstun: 30, blockstun: 12, empuje: { h: 6, v: 3 }, lanza: true, hitstop: 6 })) }],
    cancelaEn: ["H", "S", "A", "U", "esquiva"],
  }),
  // RMB: rayo doble desde ambas manos, continuo, sigue la mira.
  H1: ataque("H1", {
    nombre: "Rayo de aniquilación", cooldown: 240, costoRecurso: 25, anim: DOBLE, duracion: DOBLE.frames, rastreo: 8, sigueMira: true, movil: 0.2,
    acciones: ["manoD", "manoI"].map((socket) => ({ frame: 18, tipo: "haz", clase: "laserUltron", socket, largo: 20, radio: 0.28, frames: DOBLE.frames - 22, cadencia: 7, crecer: 5,
      golpe: golpe(0, 0, energia({ dano: 8, hitstun: 12, blockstun: 6, chip: 0.2, empuje: { h: 1, v: 0 }, hitstop: 2 })) })),
  }),
  // Q: despliega dos drones (máx. 4).
  S1: ataque("S1", {
    nombre: "Drones de Ultron", cooldown: 420, costoRecurso: 30, anim: DRON, duracion: DRON.frames + 10, rastreo: 0,
    acciones: [{ frame: 14, tipo: "drones", clase: "ultron", cantidad: 2, max: 3, socket: "pecho", hp: 90, vida: 600, cadencia: 75, rango: 6,
      golpe: golpe(0, 0, energia({ dano: 11, hitstun: 14, blockstun: 6, empuje: { h: 1, v: 0 } })) }],
    cancelaEn: ["L", "H", "A", "M", "U"],
  }),
  // E: pulso disruptivo — anula el vuelo de los rivales cercanos y los aparta.
  A1: ataque("A1", {
    nombre: "Pulso disruptivo", cooldown: 360, costoRecurso: 20, anim: PULSO, duracion: PULSO.frames, rastreo: 0,
    acciones: [{ frame: fr(PULSO, 0.3), tipo: "onda", clase: "disruptiva", radioMax: 6.5, frames: 12, alto: 4, rompe: 40, temblor: 0.3,
      golpe: golpe(0, 0, energia({ clase: "disruptiva", dano: 40, hitstun: 30, blockstun: 12, empuje: { h: 8, v: 3 }, hitstop: 6, efectoVictima: { sinVuelo: 150, lento: 90 } })) }],
  }),
  // F: autorreparación (vulnerable mientras dura).
  M1: ataque("M1", {
    nombre: "Autorreparación", cooldown: 900, costoRecurso: 50, anim: REP, duracion: REP.frames, rastreo: 0,
    acciones: [{ frame: 30, tipo: "curar", cantidad: 90, clase: "reparacion" }, { frame: 70, tipo: "curar", cantidad: 90, clase: "reparacion" }],
  }),
  // R: ataque coordinado — dos drones nuevos, ráfaga de todos y rayo máximo.
  DEF: ataque("DEF", {
    nombre: "Ataque coordinado", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, ULTI.frames], rastreo: 30, sigueMira: true, congelar: 20,
    acciones: [
      { frame: 10, tipo: "drones", clase: "ultron", cantidad: 2, max: 3, socket: "pecho", hp: 90, vida: 600, cadencia: 50, rango: 6, golpe: golpe(0, 0, energia({ dano: 16, hitstun: 14, blockstun: 6, empuje: { h: 1, v: 0 } })) },
      { frame: 24, tipo: "ordenDrones", cadencia: 16, frames: 70 },
      { frame: 30, tipo: "haz", clase: "laserUltronMax", socket: "pecho", largo: 26, radio: 0.75, frames: ULTI.frames - 36, cadencia: 9, crecer: 8,
        golpe: golpe(0, 0, energia({ dano: 11, hitstun: 16, blockstun: 8, chip: 0.25, empuje: { h: 2.5, v: 0.5 }, hitstop: 2 })) },
    ],
  }),
  AL1: ataque("AL1", {
    nombre: "Disparo aéreo", anim: DISP, aereo: true, duracion: DISP.frames, gravedadAerea: 0.1,
    proyectiles: [{ frame: fr(DISP, 0.2), socket: "manoD", tipo: "laserUltron", velocidad: 46, vida: 40, radio: 0.3,
      golpe: golpe(0, 0, energia({ dano: 22, hitstun: 20, blockstun: 10, empuje: { h: 2, v: -1 } })) }],
    cancelaEn: ["H", "S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("XL1", "contra", { nombre: "Puño de adamantio", ranura: "p_potente", vel: 1.2, socket: "manoD", dano: 56 }),
  mov("XH1", "barrido", { nombre: "Doble martillo", ranura: "golpeDoble", vel: 1.1, t: 0.38, socket: "manoD", dano: 60, radio: 1.0 }),
  mov("LH2", "medio", { nombre: "Directo de vibranium", ranura: "p_directo", vel: 1.2, socket: "manoD", dano: 50, siguiente: { L: "L3" } }),
));
ataques.BL1 = { ...ataques.L1, id: "BL1", nombre: "Ráfaga en retirada", anim: C("rafagaDoble", 0, 0.9, 1.2), duracion: segundosAFrames(0.9, 1.2), movil: 1.0, siguiente: { L: "L2" } };
ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };

// 0.10: golpe de área cercano representado por su onda (no una esfera invisible).
ataques.BH1 = ataque("BH1", {
  nombre: "Pulso de repulsión", anim: C("pulsoDescendente", 0, 0.9, 1.0), duracion: segundosAFrames(0.9), rastreo: 8,
  acciones: [{ frame: 25, tipo: "onda", clase: "disruptiva", radioMax: 3.4, radioInicial: 0.6, frames: 10, alto: 2.2, rompe: 20, golpe: golpe(0, 0, { dano: 52, hitstun: 30, blockstun: 14, empuje: { h: 9, v: 3 }, hitstop: 7, clase: "disruptiva" }) }],
  cancelaEn: ["S", "U", "esquiva"],
});

export default {
  id: "ultron",
  nombre: "ULTRON",
  jugable: true,
  arquetipo: "Rayos · drones · vuelo",
  rol: "Estratega",
  vida: 1700,
  recurso: "nucleo",
  resistenciaGolpes: 0.9,
  modelo: {
    url: "./modelos/roster/ultron.glb",
    altura: 2.05,
    animaciones: perfilBiblioteca(B),
  },
  sockets: {},
  camara: { altura: 2.0, escalaDistancia: 1.1, distCinematica: 4.4 },
  estilo: { anticipacion: 1.5, retencion: 2, inclinacionCarrera: 0.1, alabeo: 0.35, inclinacionVuelo: 0.55, aterrizaje: 0.12, brazosVuelo: { D: [0, -1, -0.3], I: [0, -1, 0.3], peso: 0.5 } },
  apariencia: { cuerpo: "#9aa3ad", detalle: "#3a3f46", brillo: "#ff4b4b", altura: 2.05, hombros: 1.15, masa: 1.2 },
  hurtbox: { radio: 0.5, alto: 2.05 },
  movilidad: {
    caminar: 4.0, correr: 8.2, aceleracion: 26, friccion: 26, controlAereo: 14,
    salto: 10.5, saltos: 1, gravedad: 26, peso: 1.3, velCaidaMax: 24,
    esquiva: { vel: 14, frames: 15, invulnerable: [2, 10] },
    dashAereo: { vel: 18, frames: 12, maxPorSalto: 2 },
    vuelo: { modo: "levitacion", estilo: "reactor", combustible: 480, recargaSuelo: 4, velSubida: 6, velBajada: 7, velHorizontal: 8.6, multAceleracion: 1.45, aceleracion: 17, alturaMax: 16, controlAereoExtra: 0 },
  },
  asistencia: { boton: "S", aereo: true, nombre: "Drones de Ultron" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", A: "A1", U: "DEF" },
    contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Dos golpes de vibranium y ráfaga encefálica desde la mano.",
    H: "Rayo de aniquilación doble, continuo, desde ambas manos.",
    S: "Despliega dos drones autónomos (máx. 4) que atacan al rival.",
    A: "Pulso disruptivo: aparta y anula el vuelo de los rivales.",
    M: "Autorreparación: recupera 180 de vida (vulnerable).",
    U: "Ataque coordinado: drones nuevos, ráfaga de todos y rayo máximo.",
  },
  seleccion: { rol: "Estratega · drones y rayos", estadisticas: { vida: 4, poder: 4, velocidad: 3, alcance: 5, dificultad: 3 }, color: "#ff4b4b" },
  ia: {
    estilo: "zoner", rangoPreferido: [5, 11], agresividad: 0.6,
    reaccion: 16, probBloqueo: 0.35, probEsquiva: 0.25, probSalto: 0.2, vuela: true,
    combos: [["L", "L", "L"], ["L", "L", "H"]],
    habilidades: [
      { boton: "S", rango: [0, 20], prob: 0.4, siSinDrones: true },
      { boton: "H", rango: [4, 18], prob: 0.35 },
      { boton: "A", rango: [0, 6], prob: 0.4, siAmenaza: true },
      { boton: "M", rango: [0, 30], prob: 0.5, siVidaBaja: true },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
