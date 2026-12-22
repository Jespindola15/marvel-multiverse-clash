import { ataque, duracionSecuencia, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// SPIDER-MAN (0.6) — combate mediante telarañas y acrobacias.
// Modelo spider_man (Marvel Rivals, sin clips propios) + biblioteca de animaciones 0.5.
// Las telarañas son entidades físicas (src/juego/poderes/entidades.js): nacen en la
// muñeca (socket medido sobre el esqueleto), viajan, se adhieren a rivales, objetos y
// superficies, tiran, inmovilizan o lanzan, y se retraen. El sentido arácnido avisa de
// los ataques que empiezan cerca y convierte la esquiva en esquiva perfecta.

const B = "spider_man";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const JAB = C("contraataque", 0, 0.5, 1.25);
const PATADA = C("patadaFrontal", 0.45, 1.05, 1.3);
const ACRO = C("patadaAcrobatica", 0.55, 1.4, 1.25);
const DISPARO = C("lanzarTelarana", 0, 0.27, 0.9);
const TIRON = C("tironTelarana", 0, 0.7, 1.1);
const BALANCEO = { ...C("balanceo", 0.1, 1.5, 1), frames: 34, bucle: true };
const AIRE = C("comboAereo", 0.45, 1.1, 1.2);
const AIRE2 = C("comboAereo", 0.85, 1.4, 1.2);
const VOLTERETA = C("voltereta", 0.4, 1.3, 1.2);
const ULTI = C("comboAereo", 0, 1.93, 0.8);

const tela = (props) => ({ clase: "telarana", hitstop: 4, ...props });
const golpeTela = (props) => golpe(0, 0, tela({ dano: 20, hitstun: 30, blockstun: 10, empuje: { h: 0, v: 0 }, ...props }));

const ataques = {
  L1: ataque("L1", {
    nombre: "Jab arácnido", anim: JAB, duracion: JAB.frames, movil: 0.45,
    avance: [{ desde: 2, hasta: 8, vel: 3 }],
    golpes: [golpeEn(JAB, 0.15, 4, { socket: "manoD", extension: 0.25, radio: 0.5, dano: 42, hitstun: 18, blockstun: 11, empuje: { h: 1.3, v: 0 }, hitstop: 4 })],
    siguiente: { L: "L2", H: "H1" }, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L5: ataque("L5", {
    nombre: "Patada acrobática", anim: ACRO, duracion: ACRO.frames, movil: 0.2,
    avance: [{ desde: 4, hasta: 16, vel: 4.5 }],
    golpes: [golpeEn(ACRO, 0.98, 5, { socket: "pieI", extension: 0.2, radio: 0.6, dano: 72, hitstun: 40, blockstun: 15, empuje: { h: 1, v: 11.5 }, lanza: true, hitstop: 8, desgasteGuardia: 20 })],
    cancelaEn: ["salto", "S", "H", "U"],
  }),
  // RMB: tirón de telaraña — atrae al rival (o un objeto) hasta Spider-Man.
  H1: ataque("H1", {
    nombre: "Tirón de telaraña", cooldown: 80, costoRecurso: 12, anim: TIRON, duracion: TIRON.frames, rastreo: 6,
    acciones: [{ frame: fr(TIRON, 0.18), tipo: "cuerda", clase: "telarana", socket: "manoD", vel: 55, largoMax: 15, radio: 0.32, efecto: "atraer", fuerza: 17, frames: 28,
      golpe: golpeTela({ dano: 22, hitstun: 34 }) }],
    cancelaEn: ["L", "S", "A", "M", "U"],
  }),
  // Q: web zip — se lanza hacia la superficie/rival apuntado conservando impulso.
  S1: ataque("S1", {
    nombre: "Web zip", cooldown: 120, costoRecurso: 14, anim: [DISPARO, BALANCEO], duracion: DISPARO.frames + 34, aereo: true, gravedadAerea: 0.15, rastreo: 4,
    acciones: [{ frame: fr(DISPARO, 0.18), tipo: "cuerda", clase: "telarana", socket: "manoD", vel: 80, largoMax: 24, radio: 0.25, efecto: "zip", fuerza: 23, frames: 32, anclaSuperficie: true, objetos: false,
      golpe: golpeTela({ dano: 10, hitstun: 22 }) }],
    cancelaEn: ["L", "H", "A", "M", "U", "salto"],
  }),
  // E: telaraña inmovilizadora — bola de telaraña que deja al rival pegado (visible en su cuerpo).
  A1: ataque("A1", {
    nombre: "Telaraña inmovilizadora", cooldown: 300, costoRecurso: 25, anim: DISPARO, duracion: DISPARO.frames + 12, rastreo: 6,
    proyectiles: [{ frame: fr(DISPARO, 0.2), socket: "manoI", tipo: "telaranaBola", velocidad: 32, vida: 50, radio: 0.45, inmoviliza: 110,
      golpe: golpe(0, 0, tela({ dano: 28, hitstun: 24, blockstun: 10, empuje: { h: 0.5, v: 0 }, imbloqueable: false })) }],
    cancelaEn: ["L", "H", "S", "M", "U"],
  }),
  // F: lanzamiento con telaraña — engancha al rival y lo lanza por encima (la telaraña sigue unida).
  M1: ataque("M1", {
    nombre: "Lanzamiento de telaraña", cooldown: 360, costoRecurso: 20, anim: [DISPARO, TIRON], duracion: DISPARO.frames + TIRON.frames, rastreo: 8,
    acciones: [{ frame: fr(DISPARO, 0.2), tipo: "cuerda", clase: "telarana", socket: "manoD", vel: 60, largoMax: 12, radio: 0.35, efecto: "sujetar", frames: 32,
      golpe: golpe(0, 0, tela({ dano: 70, hitstun: 55, blockstun: 14, empuje: { h: -9, v: 14 }, lanza: true, derriba: true, hitstop: 9 })) }],
  }),
  // R: tormenta de telarañas — ráfaga desde ambas muñecas que inmoviliza y remate acrobático.
  DEF: ataque("DEF", {
    nombre: "Tormenta arácnida", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, 30], rastreo: 60, aereo: false,
    proyectiles: [10, 18, 26, 34, 42, 50].map((f, i) => ({ frame: f, socket: i % 2 ? "manoI" : "manoD", tipo: "telaranaBola", velocidad: 40, vida: 45, radio: 0.4, inmoviliza: 70, abanico: (i - 2.5) * 0.06,
      golpe: golpe(0, 0, tela({ dano: 24, hitstun: 30, blockstun: 10, empuje: { h: 0.4, v: 0 } })) })),
    acciones: [{ frame: 58, tipo: "cuerda", clase: "telarana", socket: "manoD", vel: 90, largoMax: 18, radio: 0.4, efecto: "zip", fuerza: 26, frames: 24, golpe: golpeTela({ dano: 15, hitstun: 40 }) }],
    golpes: [golpe(78, 90, { socket: "pieD", radio: 1.1, dano: 150, hitstun: 60, blockstun: 24, chip: 0.25, empuje: { h: 10, v: 9 }, lanza: true, derriba: true, hitstop: 14, desgasteGuardia: 50 })],
  }),
  AL1: ataque("AL1", {
    nombre: "Patada aérea", anim: AIRE, aereo: true, duracion: AIRE.frames,
    golpes: [golpeEn(AIRE, 0.65, 4, { socket: "pieD", radio: 0.6, dano: 40, hitstun: 26, blockstun: 10, empuje: { h: 0.8, v: 5 }, hitstop: 5 })],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "esquiva", "salto", "H"],
  }),
  AL2: ataque("AL2", {
    nombre: "Voltereta aérea", anim: AIRE2, aereo: true, duracion: AIRE2.frames,
    golpes: [golpeEn(AIRE2, 0.98, 4, { socket: "pieI", radio: 0.65, dano: 44, hitstun: 30, blockstun: 12, empuje: { h: 1.2, v: 4 }, hitstop: 5 })],
    siguiente: { L: "AL3", H: "AR1" }, cancelaEn: ["S", "esquiva", "salto", "H"],
  }),
  AH1: ataque("AH1", {
    nombre: "Tirón aéreo", cooldown: 80, costoRecurso: 12, anim: TIRON, aereo: true, duracion: TIRON.frames, gravedadAerea: 0.2,
    acciones: [{ frame: fr(TIRON, 0.18), tipo: "cuerda", clase: "telarana", socket: "manoD", vel: 55, largoMax: 14, radio: 0.32, efecto: "atraer", fuerza: 15, frames: 26, golpe: golpeTela({ dano: 18, hitstun: 34 }) }],
    cancelaEn: ["L", "S", "esquiva"],
  }),
  // Esquiva ofensiva (G): voltereta que atraviesa al rival.
  G1: ataque("G1", {
    nombre: "Voltereta ofensiva", cooldown: 180, anim: VOLTERETA, duracion: VOLTERETA.frames, invulnerable: [1, 18], atraviesa: true,
    avance: [{ desde: 2, hasta: 26, vel: 9 }],
    golpes: [golpeEn(VOLTERETA, 0.67, 6, { socket: "pieD", radio: 0.7, dano: 48, hitstun: 30, blockstun: 12, empuje: { h: 3, v: 6 }, lanza: true, hitstop: 6 })],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Cadena de suelo de 5 golpes con remates distintos en cada tramo (H), ataques en carrera,
// contraataques tras esquiva, golpes «hacia atrás» (barrido y antiaéreo), cadena aérea de 3,
// persecución tras lanzar y remate descendente. Animaciones: mocap CMU (karate, boxeo,
// acrobacias) retargeteado a Spider-Man y originales del proyecto.
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("L2", "ligero", { nombre: "Uno-dos", ranura: "p_unoDos", vel: 1.25, t: [0.4, 0.6], socket: ["manoI", "manoD"], dano: 46, siguiente: { L: "L3", H: "LH2" } }),
  mov("L3", "medio", { nombre: "Patada circular", ranura: "k_circularD", vel: 1.3, t: 0.53, socket: "pieD", dano: 50, siguiente: { L: "L4", H: "LH3" } }),
  mov("L4", "medio", { nombre: "Patada lateral", ranura: "k_lateralI", vel: 1.3, t: 0.43, socket: "pieI", dano: 54, siguiente: { L: "L5", H: "LH4" } }),
  mov("LH2", "fuerte", { nombre: "Patada de empuje", ranura: "k_frontalD", vel: 1.15, t: 0.5, socket: "pieD", dano: 66 }),
  mov("LH3", "barrido", { nombre: "Barrido arácnido", ranura: "barridoArana", vel: 1.1, t: 0.25, socket: "", dano: 52, golpe: { adelante: 1.0 } }),
  mov("LH4", "lanzador", { nombre: "Giro saltado", ranura: "k_giroSaltado", vel: 1.2, t: 0.45, socket: "pieD", dano: 60 }),
  mov("CL1", "carrera", { nombre: "Doble patada en carrera", ranura: "patadaDosPies", vel: 1.0, t: 0.26, socket: "pieD", dano: 58, siguiente: { L: "L3" } }),
  mov("CH1", "lanzador", { nombre: "Mortal con patada", ranura: "a_patadaGiroSalto", vel: 1.25, socket: "pieD", dano: 62, avance: [{ desde: 2, hasta: 14, vel: 7 }] }),
  mov("XL1", "contra", { nombre: "Contragolpe giratorio", ranura: "k_circularI", vel: 1.35, t: 0.53, socket: "pieI", dano: 56, siguiente: { L: "L4" } }),
  mov("XH1", "lanzador", { nombre: "Patada giratoria en salto", ranura: "a_saltoGiroPatada", vel: 1.3, socket: "pieD", dano: 60, invulnerable: [1, 10] }),
  mov("BL1", "barrido", { nombre: "Patada baja", ranura: "k_baja", vel: 1.25, t: 0.47, socket: "pieD", dano: 44 }),
  mov("BH1", "ascendente", { nombre: "Patada ascendente", ranura: "k_lateralD", vel: 1.25, t: 0.48, socket: "pieD", dano: 54 }),
  mov("AL3", "aereo", { nombre: "Patada aérea con salto", ranura: "a_patadaSalto3", vel: 1.3, socket: "pieD", dano: 50, empuje: { h: 6, v: -4 }, derriba: true }),
  mov("AR1", "remate", { nombre: "Remate en picada", ranura: "patadaDosPies", vel: 1.1, t: 0.26, socket: "pieD", dano: 62 }),
  mov("AP1", "aereo", { nombre: "Persecución con impulso", ranura: "impulsoDoble", vel: 1.2, t: 0.3, socket: "manoD", dano: 30, avance3D: true, avance: [{ desde: 4, hasta: 16, vel: 16 }], empuje: { h: 1, v: 6 }, siguiente: { L: "AL1" } }),
));
ataques.L1.siguiente = { L: "L2", H: "H1" };

export default {
  id: "spiderman",
  nombre: "SPIDER-MAN",
  jugable: true,
  arquetipo: "Telarañas · acrobacia · sentido arácnido",
  rol: "Duelista",
  vida: 1800,
  recurso: "telarana",
  sentidoAracnido: true,
  modelo: {
    url: "./modelos/roster/spider_man.glb",
    altura: 1.8,
    animaciones: perfilBiblioteca(B, {
      balanceo: [{ clip: "MMC_lanzarTelarana" }, { clip: "MMC_balanceo" }],
      pared: { clip: "MMC_trepar", bucle: true },
      paredMover: { clip: "MMC_treparMovimiento", bucle: true },
      esquiva: { L: "MMC_esquiva_L", R: "MMC_esquiva_R" },
      aterrizaje: { C: { clip: "MMC_aterrizajeArana", hasta: 0.6 } },
      recuperacionAerea: "MMC_a_mortalAtras2",
      idle: "MMC_idleCombate",
    }),
  },
  sockets: {},
  camara: { altura: 1.75, escalaDistancia: 1.0, distCinematica: 4 },
  estilo: { anticipacion: 1.25, retencion: 1, inclinacionCarrera: 0.2, alabeo: 0.45, aterrizaje: 0.1 },
  apariencia: { cuerpo: "#c21f2b", detalle: "#1f3d8a", brillo: "#ffffff", altura: 1.8, hombros: 1, masa: 0.9 },
  hurtbox: { radio: 0.45, alto: 1.8 },
  movilidad: {
    caminar: 4.8, correr: 10.2, aceleracion: 44, friccion: 34, controlAereo: 22,
    salto: 12, saltos: 2, gravedad: 26, peso: 0.9, velCaidaMax: 20,
    esquiva: { vel: 16, frames: 14, invulnerable: [1, 10] },
    dashAereo: { vel: 19, frames: 12, maxPorSalto: 1 },
    vuelo: null,
    balanceo: { alcance: 10, altura: 8, alturaMinima: 6, frames: 46, empuje: 6, impulso: 14, max: 3 },
    pared: true,
  },
  asistencia: { boton: "H", nombre: "Tirón de telaraña" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "S1", A: "A1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
    persecucion: { L: "AP1" }, descenso: { L: "AR1", H: "AR1" },
  },
  habilidades: {
    L: "Cadena de 5 (jab, uno-dos, circular, lateral, acrobática lanzadora); en carrera, doble patada; tras esquivar, contragolpe giratorio; hacia atrás, patada baja; en el aire, 3 patadas y remate en picada.",
    H: "Tirón de telaraña desde la muñeca: arrastra al rival o a un objeto hasta vos.",
    S: "Web zip: telaraña a la superficie o rival apuntado y lanzamiento conservando impulso.",
    A: "Bola de telaraña: el rival queda pegado e inmovilizado.",
    M: "Engancha al rival con una telaraña y lo lanza por encima.",
    U: "Tormenta arácnida: ráfaga de telarañas y remate acrobático.",
    G: "Voltereta ofensiva intangible que atraviesa al rival.",
  },
  seleccion: { rol: "Duelista · telarañas y acrobacias", estadisticas: { vida: 3, poder: 3, velocidad: 5, alcance: 4, dificultad: 4 }, color: "#ff4d5a" },
  ia: {
    estilo: "acrobata", rangoPreferido: [2.2, 5], agresividad: 0.9,
    tactica: { distancia: 4.2, presion: [45, 100], acecho: [25, 70], entradas: ["carrera", "salto", "dash", "habilidad", "caminar"], salidas: ["saltoAtras", "esquiva", "lateral"], vertical: 0.45 },
    reaccion: 13, probBloqueo: 0.3, probEsquiva: 0.45, probSalto: 0.35,
    combos: [["L", "L", "L", "L", "L", "salto", "L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "L", "L", "L", "H", "salto", "L", "L"], ["H", "L", "L", "L"], ["A", "L", "L", "M"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "H", rango: [2, 14], prob: 0.8, siRivalVuela: true }, { boton: "S", rango: [4, 20], prob: 0.5, siRivalVuela: true },
      { boton: "H", rango: [4, 13], prob: 0.45 },
      { boton: "S", rango: [8, 20], prob: 0.3 },
      { boton: "A", rango: [3, 12], prob: 0.35 },
      { boton: "M", rango: [2, 9], prob: 0.3 },
      { boton: "G", rango: [0.5, 3], prob: 0.2, siBloquea: true },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
