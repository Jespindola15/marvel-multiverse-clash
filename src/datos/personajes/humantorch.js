import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// HUMAN TORCH (0.6) — fuego. Bolas de fuego desde las manos, chorro de llamas continuo
// (haz cónico que se corta en obstáculos), anillo de fuego y estela ardiente que quedan en
// el suelo con colisión, duración y daño (entidades "area"), y Supernova.
// El modelo mira hacia −X: la tabla de sockets lo detecta y el render lo rota igual.

const B = "human_torch";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const BOLA = C("bolaFuego", 0.1, 0.75, 1.2);
const LANZ = C("lanzarFuego", 0, 0.6, 1.1);
const CHORRO = { ...C("corrienteLlamas", 0, 2.33, 1), frames: 80, bucle: true };
const NOVA = C("supernova", 0.6, 2.6, 0.9);
const PUNO = C("contraataque", 0, 0.5, 1.2);
const DESP = C("despegue", 0, 0.6, 1);

const fuego = (props) => ({ clase: "fuego", hitstop: 4, ...props });
const bola = (frame, socket, props = {}, area = null) => ({
  frame, socket, tipo: "bolaFuego", velocidad: 38, vida: 45, radio: 0.38,
  golpe: golpe(0, 0, fuego({ dano: 24, hitstun: 18, blockstun: 10, chip: 0.15, empuje: { h: 2, v: 0 }, ...props })), area,
});

const ataques = {
  L1: ataque("L1", {
    nombre: "Bola de fuego", anim: BOLA, duracion: BOLA.frames, movil: 0.5, rastreo: 4,
    proyectiles: [bola(fr(BOLA, 0.37), "manoD")],
    siguiente: { L: "L2" }, cadenaLibre: 14, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Lanzallamas corto", anim: LANZ, duracion: LANZ.frames, movil: 0.5, rastreo: 4,
    proyectiles: [bola(fr(LANZ, 0.2), "manoI")],
    siguiente: { L: "L3" }, cadenaLibre: 14, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Fuego doble", anim: BOLA, duracion: BOLA.frames + 6, movil: 0.3, rastreo: 6,
    proyectiles: [
      bola(fr(BOLA, 0.35), "manoD", { dano: 30 }, { radio: 1.8, frames: 7, clase: "fuego", rompe: 40, golpe: golpe(0, 0, fuego({ dano: 16, hitstun: 22, empuje: { h: 4, v: 4 }, lanza: true })) }),
      bola(fr(BOLA, 0.39), "manoI", { dano: 30 }),
    ],
    cancelaEn: ["H", "S", "A", "U", "esquiva"],
  }),
  // RMB: chorro de llamas — cono continuo desde la mano derecha que sigue la mira.
  H1: ataque("H1", {
    nombre: "Chorro de llamas", cooldown: 200, costoRecurso: 25, anim: CHORRO, duracion: 80, rastreo: 6, sigueMira: true, movil: 0.3,
    acciones: [{ frame: 6, tipo: "haz", clase: "llamas", socket: "manoD", largo: 8.5, radio: 0.3, radioFin: 1.4, frames: 72, cadencia: 5, crecer: 10,
      golpe: golpe(0, 0, fuego({ dano: 8, hitstun: 12, blockstun: 6, chip: 0.25, empuje: { h: 1, v: 0 }, hitstop: 2 })) }],
  }),
  // Q: anillo de fuego sobre el punto apuntado (encierra, ralentiza y quema).
  S1: ataque("S1", {
    nombre: "Anillo de fuego", cooldown: 360, costoRecurso: 25, anim: LANZ, duracion: LANZ.frames, rastreo: 8,
    acciones: [{ frame: fr(LANZ, 0.2), tipo: "area", clase: "anilloFuego", centro: "apuntado", alcance: 13, radio: 3.2, vida: 300, cadencia: 22, ralentiza: 20,
      golpe: golpe(0, 0, fuego({ dano: 16, hitstun: 14, blockstun: 6, chip: 0.3, empuje: { h: 0.5, v: 0 }, hitstop: 2 })) }],
  }),
  // E: combustión — el cuerpo arde más fuerte y deja una estela de fuego al moverse.
  A1: ataque("A1", {
    nombre: "Combustión total", cooldown: 600, anim: DESP, duracion: DESP.frames, rastreo: 0,
    acciones: [{ frame: 6, tipo: "estado", efecto: "combustion", frames: 480 }],
    cancelaEn: ["L", "H", "S", "M", "U", "esquiva"],
  }),
  // F: estallido ígneo alrededor del cuerpo (aleja a los rivales cercanos).
  M1: ataque("M1", {
    nombre: "Estallido ígneo", cooldown: 300, costoRecurso: 20, anim: PUNO, duracion: PUNO.frames + 6, rastreo: 0, invulnerable: [3, 10],
    acciones: [{ frame: 8, tipo: "onda", clase: "fuego", radioMax: 4.6, frames: 12, alto: 2.4, rompe: 80, temblor: 0.3,
      golpe: golpe(0, 0, fuego({ dano: 55, hitstun: 32, blockstun: 14, empuje: { h: 9, v: 5 }, lanza: true, hitstop: 7 })) }],
  }),
  // R: Supernova.
  DEF: ataque("DEF", {
    nombre: "Supernova", anim: NOVA, duracion: NOVA.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, NOVA.frames], rastreo: 0,
    acciones: [
      { frame: fr(NOVA, 1.45), tipo: "onda", clase: "supernova", radioMax: 12, radioInicial: 0.5, frames: 24, alto: 6, rompe: 400, temblor: 1.2,
        golpe: golpe(0, 0, fuego({ dano: 200, hitstun: 60, blockstun: 30, chip: 0.3, empuje: { h: 12, v: 10 }, lanza: true, derriba: true, hitstop: 16 })) },
      { frame: fr(NOVA, 1.5), tipo: "area", clase: "fuego", centro: "propio", radio: 6, vida: 240, cadencia: 20,
        golpe: golpe(0, 0, fuego({ dano: 14, hitstun: 12, chip: 0.3, empuje: { h: 0.5, v: 0 }, hitstop: 2 })) },
    ],
  }),
  AL1: ataque("AL1", {
    nombre: "Bola de fuego aérea", anim: BOLA, aereo: true, duracion: BOLA.frames, gravedadAerea: 0.1,
    proyectiles: [bola(fr(BOLA, 0.37), "manoD", { empuje: { h: 2, v: -1 } })],
    siguiente: { L: "AL2" }, cadenaLibre: 14, cancelaEn: ["H", "S", "esquiva"],
  }),
  AL2: ataque("AL2", {
    nombre: "Fuego cruzado aéreo", anim: LANZ, aereo: true, duracion: LANZ.frames, gravedadAerea: 0.1,
    proyectiles: [bola(fr(LANZ, 0.2), "manoI"), bola(fr(LANZ, 0.26), "manoD")],
    cancelaEn: ["H", "S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("XL1", "contra", { nombre: "Patada ígnea", ranura: "k_circularD", vel: 1.35, t: 0.53, socket: "pieD", dano: 52, golpe: { clase: "fuego" } }),
  mov("XH1", "fuerte", { nombre: "Estallido corporal", ranura: "explosion", vel: 1.0, t: 0.42, socket: "pecho", dano: 60, radio: 1.6, golpe: { clase: "fuego", alto: 1.2 } }),
  mov("BH1", "ascendente", { nombre: "Columna de fuego", ranura: "p_cross", vel: 1.2, socket: "manoD", dano: 50, golpe: { clase: "fuego" } }),
));
ataques.BL1 = { ...ataques.L1, id: "BL1", nombre: "Llamas en retirada", anim: C("llamasAlternas", 0, 0.9, 1.2), duracion: segundosAFrames(0.9, 1.2), movil: 1.0, siguiente: { L: "L2" } };


export default {
  id: "human_torch",
  nombre: "HUMAN TORCH",
  jugable: true,
  arquetipo: "Fuego · vuelo · zonas",
  rol: "Artillero aéreo",
  vida: 1600,
  recurso: "calor",
  modelo: {
    url: "./modelos/roster/human_torch.glb",
    altura: 1.82,
    // El GLB mira hacia −X (pose de bind irregular): se corrige 90° aquí y en los sockets.
    rotacionY: Math.PI / 2,
    animaciones: perfilBiblioteca(B),
  },
  sockets: {},
  // Estela de fuego en combustión (entidades "area" pequeñas, máx. 6 a la vez).
  estelaFuego: { cada: 10, max: 6, radio: 1.2, vida: 150, golpe: golpe(0, 0, { clase: "fuego", dano: 10, hitstun: 10, blockstun: 4, chip: 0.3, empuje: { h: 0.3, v: 0 }, hitstop: 1 }) },
  camara: { altura: 1.8, escalaDistancia: 1.0, distCinematica: 4 },
  estilo: { anticipacion: 1.3, retencion: 1, inclinacionCarrera: 0.12, alabeo: 0.6, inclinacionVuelo: 1.15, aterrizaje: 0.08, brazosVuelo: { D: [-0.55, -0.7, -0.35], I: [-0.55, -0.7, 0.35], peso: 0.75 } },
  apariencia: { cuerpo: "#ff7a1a", detalle: "#ffd34a", brillo: "#ffd36b", altura: 1.82, hombros: 1, masa: 0.9 },
  hurtbox: { radio: 0.45, alto: 1.82 },
  movilidad: {
    caminar: 4.4, correr: 9.2, aceleracion: 34, friccion: 28, controlAereo: 20,
    salto: 11, saltos: 1, gravedad: 24, peso: 0.9, velCaidaMax: 20,
    esquiva: { vel: 16, frames: 13, invulnerable: [1, 9] },
    dashAereo: { vel: 23, frames: 11, maxPorSalto: 2 },
    // Vuelo ágil y veloz, con estelas de fuego.
    vuelo: { modo: "levitacion", estilo: "fuego", combustible: 480, recargaSuelo: 4, velSubida: 7.5, velBajada: 8, velHorizontal: 11.5, multAceleracion: 1.55, aceleracion: 26, alturaMax: 15, controlAereoExtra: 0 },
  },
  asistencia: { boton: "S", aereo: true, nombre: "Anillo de fuego" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Bolas de fuego desde cada mano; el 3.º golpe explota en área.",
    H: "Chorro de llamas cónico y continuo (sigue la mira, se corta en paredes).",
    S: "Anillo de fuego en el suelo: ralentiza y quema durante 5 s.",
    A: "Combustión total: más daño y estela de fuego al desplazarse.",
    M: "Estallido ígneo alrededor del cuerpo.",
    U: "Supernova: explosión masiva y suelo en llamas.",
  },
  seleccion: { rol: "Artillero aéreo · fuego y control de zona", estadisticas: { vida: 2, poder: 4, velocidad: 5, alcance: 4, dificultad: 3 }, color: "#ff9a3d" },
  ia: {
    estilo: "zoner", rangoPreferido: [5, 10], agresividad: 0.6,
    reaccion: 15, probBloqueo: 0.25, probEsquiva: 0.4, probSalto: 0.3, vuela: true,
    combos: [["L", "L", "L"], ["L", "L", "H"]],
    habilidades: [
      { boton: "H", rango: [2, 8], prob: 0.4 },
      { boton: "S", rango: [4, 13], prob: 0.35 },
      { boton: "A", rango: [0, 20], prob: 0.15 },
      { boton: "M", rango: [0, 3.5], prob: 0.5, siAmenaza: true },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
