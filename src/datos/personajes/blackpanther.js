import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// BLACK PANTHER (0.6) — garras de vibranium y absorción cinética.
// Los cortes usan colisión barrida sobre la trayectoria real de cada mano (no un
// círculo alrededor del cuerpo). Al recibir o bloquear golpes acumula energía cinética
// (el traje se ilumina progresivamente con un shader emisivo) y la libera en una onda
// cuyo radio y daño dependen de la carga.

const B = "black_panther";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const G1 = C("garras1", 0, 0.5, 1.15);
const G2 = C("garras2", 0, 0.5, 1.15);
const GX = C("garrasCruzadas", 0, 0.6, 1.0);
const SALTO = C("saltoAtaque", 0, 0.9, 1.0);
const CAIDA = { ...C("caida", 0, 0.5, 1), frames: 30, bucle: true };
const ATERR = C("garrasCruzadas", 0.08, 0.6, 1.0);
const GUARD = C("bloqueo", 0, 0.8, 1.0);
const DESC = C("descargaCinetica", 0.1, 1.0, 1.0);
const ULTI = C("embestidaAcrobatica", 0.4, 2.17, 0.95);

const garra = (props) => ({ clase: "corte", radio: 0.32, hitstop: 4, ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Zarpazo derecho", anim: G1, duracion: G1.frames, movil: 0.4,
    avance: [{ desde: 2, hasta: 10, vel: 4 }],
    golpes: [golpeEn(G1, 0.14, 7, garra({ barrido: "manoD", dano: 38, hitstun: 17, blockstun: 10, empuje: { h: 1.2, v: 0 } }))],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Zarpazo izquierdo", anim: G2, duracion: G2.frames, movil: 0.4,
    avance: [{ desde: 2, hasta: 10, vel: 4 }],
    golpes: [golpeEn(G2, 0.14, 7, garra({ barrido: "manoI", dano: 40, hitstun: 18, blockstun: 10, empuje: { h: 1.4, v: 0 } }))],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Garras cruzadas", anim: GX, duracion: GX.frames, movil: 0.2,
    avance: [{ desde: 2, hasta: 12, vel: 5 }],
    golpes: [
      golpeEn(GX, 0.12, 7, garra({ barrido: "manoD", dano: 28, hitstun: 30, blockstun: 12, empuje: { h: 2, v: 7 }, lanza: true })),
      golpeEn(GX, 0.12, 7, garra({ barrido: "manoI", dano: 28, hitstun: 30, blockstun: 12, empuje: { h: 2, v: 7 }, lanza: true })),
    ],
    cancelaEn: ["salto", "S", "A", "M", "U"],
  }),
  // RMB: embestida felina — carrera relámpago que atraviesa al rival cortando.
  H1: ataque("H1", {
    nombre: "Embestida felina", cooldown: 150, anim: GX, duracion: 30, atraviesa: true, rastreo: 6, invulnerable: [2, 10],
    avance: [{ desde: 1, hasta: 14, vel: 19 }],
    golpes: [
      golpe(3, 14, garra({ barrido: "manoD", radio: 0.4, dano: 44, hitstun: 26, blockstun: 12, empuje: { h: 3, v: 0 } })),
      golpe(5, 16, garra({ barrido: "manoI", radio: 0.4, dano: 30, hitstun: 26, blockstun: 12, empuje: { h: 3, v: 2 } })),
    ],
    cancelaEn: ["L", "S", "M", "U"],
  }),
  // Q: salto de pantera hacia el punto apuntado; cae con garras cruzadas.
  S1: ataque("S1", {
    nombre: "Salto de pantera", cooldown: 300, anim: [SALTO, CAIDA], duracion: SALTO.frames + 30, gravedadAerea: 1, rastreo: 8, alAterrizar: "S1_IMPACTO",
    acciones: [{ frame: 10, tipo: "saltoApuntado", alcanceMax: 13, alcanceMin: 3, vuelo: 34 }],
    golpes: [golpe(16, 80, garra({ barrido: "manoD", radio: 0.45, dano: 40, hitstun: 26, empuje: { h: 2, v: -4 }, hitstop: 6 }))],
  }),
  S1_IMPACTO: ataque("S1_IMPACTO", {
    nombre: "Garras en picada", anim: ATERR, duracion: ATERR.frames,
    golpes: [
      golpeEn(ATERR, 0.18, 6, garra({ barrido: "manoD", radio: 0.45, dano: 40, hitstun: 34, empuje: { h: 4, v: 6 }, lanza: true, hitstop: 7 })),
      golpeEn(ATERR, 0.18, 6, garra({ barrido: "manoI", radio: 0.45, dano: 30, hitstun: 34, empuje: { h: 4, v: 6 }, lanza: true })),
    ],
  }),
  // E: absorción cinética — guardia que absorbe golpes y proyectiles y contraataca.
  A1: ataque("A1", {
    nombre: "Absorción cinética", cooldown: 360, anim: GUARD, duracion: 44, rastreo: 0,
    contra: { desde: 3, hasta: 36, ataque: "A1_CONTRA", recurso: 25, recursoPorDano: 0.25, proyectiles: true, clase: "cinetica" },
  }),
  A1_CONTRA: ataque("A1_CONTRA", {
    nombre: "Contraataque de vibranium", anim: GX, duracion: GX.frames, invulnerable: [1, 12], rastreo: 6,
    avance: [{ desde: 1, hasta: 8, vel: 9 }],
    golpes: [golpeEn(GX, 0.12, 7, garra({ barrido: "manoD", radio: 0.45, dano: 60, hitstun: 40, blockstun: 14, empuje: { h: 6, v: 8 }, lanza: true, hitstop: 9 }))],
  }),
  // F: descarga cinética — onda cuyo tamaño y daño escalan con la energía almacenada.
  M1: ataque("M1", {
    nombre: "Descarga cinética", cooldown: 240, costoRecurso: 0, anim: DESC, duracion: DESC.frames, rastreo: 0, invulnerable: [6, 22],
    acciones: [{ frame: fr(DESC, 0.37), tipo: "descarga", radioMin: 2.5, radioMax: 7.5, escala: 2.2,
      golpe: golpe(0, 0, { clase: "cinetica", dano: 45, hitstun: 34, blockstun: 16, chip: 0.2, empuje: { h: 6, v: 4 }, hitstop: 9, desgasteGuardia: 30 }) }],
  }),
  // R: Rey de Wakanda — ráfaga acrobática de cortes y liberación cinética máxima.
  DEF: ataque("DEF", {
    nombre: "Rey de Wakanda", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, ULTI.frames], rastreo: 30, atraviesa: true,
    avance: [{ desde: 4, hasta: 30, vel: 12 }, { desde: 40, hasta: 60, vel: -8 }],
    golpes: [
      golpe(6, 20, garra({ barrido: "manoD", radio: 0.5, dano: 45, hitstun: 50, empuje: { h: 1, v: 6 }, lanza: true })),
      golpe(22, 36, garra({ barrido: "manoI", radio: 0.5, dano: 45, hitstun: 50, empuje: { h: 1, v: 6 }, lanza: true })),
      golpe(44, 58, garra({ barrido: "pieD", radio: 0.6, dano: 50, hitstun: 50, empuje: { h: 2, v: 5 }, lanza: true })),
    ],
    acciones: [
      { frame: ULTI.frames - 30, tipo: "onda", clase: "cinetica", radioMax: 8, frames: 14, alto: 3, rompe: 200, temblor: 0.8,
        golpe: golpe(0, 0, { clase: "cinetica", dano: 140, hitstun: 55, blockstun: 24, chip: 0.25, empuje: { h: 10, v: 9 }, lanza: true, derriba: true, hitstop: 14 }) },
    ],
  }),
  AL1: ataque("AL1", {
    nombre: "Zarpazo aéreo", anim: G1, aereo: true, duracion: G1.frames,
    golpes: [golpeEn(G1, 0.14, 7, garra({ barrido: "manoD", radio: 0.4, dano: 30, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.5 } }))],
    siguiente: { L: "AL2" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Garras cruzadas aéreas", anim: GX, aereo: true, duracion: GX.frames,
    golpes: [golpeEn(GX, 0.12, 7, garra({ barrido: "manoI", radio: 0.45, dano: 40, hitstun: 30, blockstun: 12, empuje: { h: 3, v: -7 }, derriba: true, hitstop: 7 }))],
    cancelaEn: ["S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("LH2", "medio", { nombre: "Patada circular felina", ranura: "k_circularD", vel: 1.35, t: 0.53, socket: "pieD", dano: 52, siguiente: { L: "L3" } }),
  mov("LH3", "lanzador", { nombre: "Giro con patada", ranura: "a_saltoGiroPatada", vel: 1.35, socket: "pieD", dano: 60 }),
  mov("L4", "fuerte", { nombre: "Patada lateral de vibranium", ranura: "k_lateralD", vel: 1.3, t: 0.48, socket: "pieD", dano: 66 }),
  mov("CL1", "carrera", { nombre: "Salto de pantera", ranura: "saltoAcecho", vel: 1.1, socket: "manoD", dano: 56 }),
  mov("CH1", "lanzador", { nombre: "Rueda ofensiva", ranura: "a_rueda", vel: 1.6, socket: "pieD", dano: 54, avance: [{ desde: 2, hasta: 24, vel: 6 }] }),
  mov("XL1", "contra", { nombre: "Contrazarpazo", ranura: "garrasVen3", vel: 1.3, socket: "manoD", dano: 56 }),
  mov("XH1", "ascendente", { nombre: "Patada invertida", ranura: "a_flipManos", vel: 1.6, socket: "pieD", dano: 54 }),
  mov("BL1", "barrido", { nombre: "Garra de acecho", ranura: "c_mono", vel: 1.4, socket: "manoI", dano: 46 }),
  mov("BH1", "ascendente", { nombre: "Mortal ascendente", ranura: "a_mortalAtras", vel: 1.3, socket: "pieD", dano: 52 }),
));
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), L: "L4" };
ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), H: "LH3" };

export default {
  id: "black_panther",
  nombre: "BLACK PANTHER",
  jugable: true,
  arquetipo: "Garras · acrobacia · energía cinética",
  rol: "Duelista",
  vida: 1850,
  recurso: "cinetica",
  cineticaAlBloquear: 0.45,
  modelo: {
    url: "./modelos/roster/black_panther.glb",
    altura: 1.88,
    animaciones: perfilBiblioteca(B, { correr: { F: "Run_Fwd_N", B: "MMC_correr_B", L: "MMC_correr_L", R: "MMC_correr_R", LF: "MMC_correr_FL", RF: "MMC_correr_FR", LB: "MMC_correr_BL", RB: "MMC_correr_BR" } }),
  },
  sockets: {},
  camara: { altura: 1.75, escalaDistancia: 1.0, distCinematica: 4 },
  estilo: { anticipacion: 1.2, retencion: 1, inclinacionCarrera: 0.32, alabeo: 0.4, aterrizaje: 0.1 },
  apariencia: { cuerpo: "#16141c", detalle: "#8a5cff", brillo: "#c68bff", altura: 1.88, hombros: 1.05, masa: 1 },
  hurtbox: { radio: 0.46, alto: 1.88 },
  movilidad: {
    caminar: 4.9, correr: 11.2, aceleracion: 46, friccion: 36, controlAereo: 20,
    salto: 12.5, saltos: 2, gravedad: 27, peso: 1, velCaidaMax: 22,
    esquiva: { vel: 17, frames: 13, invulnerable: [1, 10] },
    dashAereo: { vel: 20, frames: 11, maxPorSalto: 1 },
    vuelo: null,
  },
  asistencia: { boton: "H", nombre: "Embestida felina" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Zarpazos con cada mano y garras cruzadas lanzadoras (colisión barrida).",
    H: "Embestida felina: atraviesa al rival cortando.",
    S: "Salto de pantera al punto apuntado; cae con garras cruzadas.",
    A: "Absorción cinética: guardia que absorbe golpes/proyectiles y contraataca.",
    M: "Descarga cinética: onda que crece con la energía almacenada.",
    U: "Rey de Wakanda: ráfaga acrobática y liberación máxima.",
  },
  seleccion: { rol: "Duelista · garras y contraataque", estadisticas: { vida: 3, poder: 4, velocidad: 5, alcance: 2, dificultad: 4 }, color: "#c68bff" },
  ia: {
    estilo: "rushdown", rangoPreferido: [1.4, 2.8], agresividad: 0.95,
    tactica: { distancia: 3.4, presion: [55, 110], acecho: [25, 60], entradas: ["carrera", "dash", "salto", "habilidad"], salidas: ["esquiva", "saltoAtras", "lateral"], vertical: 0.35 },
    reaccion: 13, probBloqueo: 0.45, probEsquiva: 0.35, probSalto: 0.25,
    combos: [["L", "L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "L", "L", "salto", "L", "L"], ["H", "L", "L", "L"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "S", rango: [2, 13], prob: 0.7, siRivalVuela: true },
      { boton: "H", rango: [3, 9], prob: 0.45 },
      { boton: "S", rango: [5, 13], prob: 0.3 },
      { boton: "A", rango: [0, 4], prob: 0.35, siAmenaza: true },
      { boton: "M", rango: [0, 5], prob: 0.4, siRecurso: 50 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
