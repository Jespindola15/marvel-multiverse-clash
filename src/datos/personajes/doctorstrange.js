import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// DOCTOR STRANGE (0.6) — magia dimensional.
// Proyectiles místicos desde las manos (con círculos mágicos animados alrededor de
// ellas en el render), ataduras de energía que inmovilizan (cuerdas tipo "atadura",
// visibles en el cuerpo del rival), portales con entrada y salida que transportan
// luchadores y proyectiles, escudo frontal, proyección astral intangible y la
// Dimensión Oscura (área que atrapa y daña). Capa con movimiento secundario (render).

const B = "doctor_strange";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const HZ = C("hechizo", 0, 0.5, 0.9);
const HP = C("hechizoPesado", 0.1, 0.9, 1.1);
const GEST = C("gestos", 0, 0.9, 1.2);
const PORT = C("portal", 0.6, 1.4, 1.0);
const ESC = C("escudo", 0, 0.8, 1.0);
const ASTRAL = C("proyeccionAstral", 0, 1.2, 1.0);
const DIM = C("ataqueDimensional", 0, 1.7, 0.9);

const mist = (props) => ({ clase: "mistico", hitstop: 4, ...props });
const rayo = (frame, socket, props = {}) => ({
  frame, socket, tipo: "mistico", velocidad: 34, vida: 50, radio: 0.32, guiado: 0.04,
  golpe: golpe(0, 0, mist({ dano: 32, hitstun: 18, blockstun: 10, empuje: { h: 1.8, v: 0 }, ...props })),
});

const ataques = {
  L1: ataque("L1", {
    nombre: "Rayo de Vishanti", anim: HZ, duracion: HZ.frames, movil: 0.5, rastreo: 4,
    proyectiles: [rayo(10, "manoD")],
    siguiente: { L: "L2" }, cadenaLibre: 14, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Rayo de Vishanti (izq.)", anim: HZ, duracion: HZ.frames, movil: 0.5, rastreo: 4,
    proyectiles: [rayo(10, "manoI")],
    siguiente: { L: "L3" }, cadenaLibre: 14, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Sello de Hoggoth", anim: HP, duracion: HP.frames, movil: 0.2, rastreo: 6,
    proyectiles: [{ ...rayo(fr(HP, 0.37), "manoD", { dano: 52, hitstun: 30, empuje: { h: 6, v: 3 }, lanza: true, hitstop: 7 }), tipo: "misticoPesado", radio: 0.55, velocidad: 28 }],
    cancelaEn: ["H", "S", "A", "U", "esquiva"],
  }),
  // RMB: ataduras de Cyttorak — banda de energía que inmoviliza al rival.
  H1: ataque("H1", {
    nombre: "Ataduras de Cyttorak", cooldown: 270, costoRecurso: 20, anim: GEST, duracion: GEST.frames, rastreo: 8,
    acciones: [{ frame: 12, tipo: "cuerda", clase: "atadura", socket: "manoD", vel: 42, largoMax: 13, radio: 0.4, efecto: "atrapar", frames: 100, objetos: false,
      golpe: golpe(0, 0, mist({ clase: "atadura", dano: 26, hitstun: 20, blockstun: 10, empuje: { h: 0, v: 0 } })) }],
    cancelaEn: ["L", "S", "A", "M", "U"],
  }),
  // Q: portal — entrada frente a Strange y salida en el punto apuntado.
  S1: ataque("S1", {
    nombre: "Portal de Kamar-Taj", cooldown: 480, costoRecurso: 30, anim: PORT, duracion: PORT.frames, rastreo: 4,
    acciones: [{ frame: PORT.frames - 10, tipo: "portal", distancia: 14, distanciaMin: 5, vida: 480, radio: 1.3 }],
    cancelaEn: ["L", "H", "A", "M", "U"],
  }),
  // E: escudo de los Seraphim — disco frontal que absorbe golpes y proyectiles.
  A1: ataque("A1", {
    nombre: "Escudo de los Seraphim", cooldown: 420, anim: ESC, duracion: ESC.frames, rastreo: 0,
    acciones: [{ frame: 8, tipo: "escudo", clase: "mistico", frames: 210, hp: 280 }],
    cancelaEn: ["L", "H", "S", "M", "U", "esquiva"],
  }),
  // F: proyección astral — la forma astral atraviesa al rival (intangible) y lo daña.
  M1: ataque("M1", {
    nombre: "Proyección astral", cooldown: 360, costoRecurso: 20, anim: ASTRAL, duracion: ASTRAL.frames, atraviesa: true, avance3D: true, rastreo: 6,
    avance: [{ desde: 6, hasta: 40, vel: 12 }],
    acciones: [{ frame: 4, tipo: "estado", efecto: "intangible", frames: 44 }],
    golpes: [golpe(8, 40, mist({ adelante: 0.3, alto: 1.1, radio: 1.0, dano: 50, hitstun: 36, blockstun: 12, empuje: { h: 2, v: 5 }, lanza: true, imbloqueable: true, hitstop: 6 }))],
  }),
  // R: Dimensión Oscura — área que atrapa a los rivales y los golpea repetidamente.
  DEF: ataque("DEF", {
    nombre: "Dimensión Oscura", anim: DIM, duracion: DIM.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, DIM.frames], rastreo: 20,
    acciones: [{ frame: fr(DIM, 0.8), tipo: "area", clase: "dimensional", centro: "apuntado", alcance: 14, radio: 6.5, vida: 300, cadencia: 26, atrapa: 30, ralentiza: 30,
      golpe: golpe(0, 0, mist({ clase: "dimensional", dano: 38, hitstun: 26, blockstun: 10, chip: 0.3, empuje: { h: 0.5, v: 1 }, hitstop: 5 })) }],
  }),
  AL1: ataque("AL1", {
    nombre: "Rayo aéreo", anim: HZ, aereo: true, duracion: HZ.frames, gravedadAerea: 0.1,
    proyectiles: [rayo(10, "manoD", { empuje: { h: 1.8, v: -1 } })],
    siguiente: { L: "AL2" }, cadenaLibre: 14, cancelaEn: ["H", "S", "esquiva"],
  }),
  AL2: ataque("AL2", {
    nombre: "Rayo aéreo (izq.)", anim: HZ, aereo: true, duracion: HZ.frames, gravedadAerea: 0.1,
    proyectiles: [rayo(10, "manoI")],
    cancelaEn: ["H", "S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("XL1", "contra", { nombre: "Latigazo místico", ranura: "latigoMistico", vel: 1.1, t: 0.36, socket: "manoD", dano: 50, radio: 0.9, golpe: { clase: "mistica", adelante: 1.6 } }),
  mov("XH1", "giratorio", { nombre: "Mandala defensivo", ranura: "mandala", vel: 1.0, t: 0.6, socket: "manoD", dano: 48, radio: 1.6, golpe: { clase: "mistica", alto: 1.2 } }),
));
ataques.BL1 = { ...ataques.L1, id: "BL1", nombre: "Retirada arcana", anim: C("g_taichi1", 0, 1.6, 1.4), duracion: segundosAFrames(1.6, 1.4), movil: 1.0, siguiente: { L: "L2" } };


// 0.10: golpe de área cercano representado por su onda (no una esfera invisible).
ataques.BH1 = ataque("BH1", {
  nombre: "Elevación arcana", anim: C("g_taichi2", 0, 1.0, 1.0), duracion: segundosAFrames(1.0), rastreo: 8,
  acciones: [{ frame: 30, tipo: "onda", clase: "mistica", radioMax: 3.0, radioInicial: 0.6, frames: 10, alto: 2.2, rompe: 20, golpe: golpe(0, 0, { dano: 48, hitstun: 30, blockstun: 14, empuje: { h: 9, v: 3 }, hitstop: 7, clase: "mistica" }) }],
  cancelaEn: ["S", "U", "esquiva"],
});

export default {
  id: "doctor_strange",
  nombre: "DOCTOR STRANGE",
  jugable: true,
  arquetipo: "Magia · portales · control",
  rol: "Controlador",
  vida: 1700,
  recurso: "magia",
  modelo: {
    url: "./modelos/roster/doctor_strange.glb",
    altura: 1.9,
    animaciones: perfilBiblioteca(B, { vueloQuieto: { clip: "MMC_levitacion", bucle: true } }),
  },
  sockets: {},
  // Capa con movimiento secundario: cadenas de huesos Cape0N_M (resortes en el render).
  capa: { huesos: "^(Cape0\\d)_(\\d+)_\\d+$", cadena: 1, indice: 2, rigidez: 0.12, amortiguacion: 0.82, gravedad: 0.35 },
  camara: { altura: 1.85, escalaDistancia: 1.05, distCinematica: 4.2 },
  estilo: { anticipacion: 1.4, retencion: 2, inclinacionCarrera: 0.06, alabeo: 0.25, inclinacionVuelo: 0.25, aterrizaje: 0.05, brazosVuelo: { D: [0.4, -0.3, -0.65], I: [0.4, -0.3, 0.65], peso: 0.45 } },
  apariencia: { cuerpo: "#2b3a8f", detalle: "#c21d2a", brillo: "#ffb347", altura: 1.9, hombros: 1.05, masa: 1 },
  hurtbox: { radio: 0.46, alto: 1.9 },
  movilidad: {
    caminar: 4.1, correr: 8.4, aceleracion: 28, friccion: 26, controlAereo: 14,
    salto: 10.5, saltos: 1, gravedad: 24, peso: 1, velCaidaMax: 18,
    esquiva: { vel: 14, frames: 14, invulnerable: [2, 11] },
    dashAereo: { vel: 16, frames: 13, maxPorSalto: 1 },
    // Levitación lenta y precisa (capa de levitación).
    vuelo: { modo: "levitacion", estilo: "mistico", combustible: 420, recargaSuelo: 3, velSubida: 4.5, velBajada: 5.5, velHorizontal: 6.8, multAceleracion: 1.35, aceleracion: 13, alturaMax: 11, controlAereoExtra: 0 },
  },
  asistencia: { boton: "H", nombre: "Ataduras de Cyttorak" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Rayos místicos alternando manos; 3.º: sello pesado que lanza.",
    H: "Ataduras de Cyttorak: banda de energía que inmoviliza al rival.",
    S: "Portal: entrada frente a Strange y salida en la mira (luchadores y proyectiles lo atraviesan).",
    A: "Escudo de los Seraphim: disco frontal que absorbe golpes y proyectiles.",
    M: "Proyección astral: atraviesa intangible al rival y lo daña.",
    U: "Dimensión Oscura: área que atrapa y golpea repetidamente.",
  },
  seleccion: { rol: "Controlador · magia y espacio", estadisticas: { vida: 3, poder: 4, velocidad: 3, alcance: 5, dificultad: 5 }, color: "#ffb347" },
  ia: {
    estilo: "zoner", rangoPreferido: [5, 11], agresividad: 0.55,
    reaccion: 16, probBloqueo: 0.35, probEsquiva: 0.3, probSalto: 0.2, vuela: true,
    combos: [["L", "L", "L"], ["H", "L", "L", "L"]],
    habilidades: [
      { boton: "H", rango: [3, 12], prob: 0.4 },
      { boton: "S", rango: [8, 18], prob: 0.15 },
      { boton: "A", rango: [0, 10], prob: 0.4, siAmenaza: true },
      { boton: "M", rango: [2, 8], prob: 0.3 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
