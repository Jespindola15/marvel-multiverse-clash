import { ataque, duracionSecuencia, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";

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
  L2: ataque("L2", {
    nombre: "Patada frontal", anim: PATADA, duracion: PATADA.frames, movil: 0.3,
    avance: [{ desde: 3, hasta: 12, vel: 4 }],
    golpes: [golpeEn(PATADA, 0.73, 4, { socket: "pieD", extension: 0.2, radio: 0.55, dano: 52, hitstun: 20, blockstun: 12, empuje: { h: 2, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L3", H: "H1" }, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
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
    golpes: [golpeEn(AIRE2, 0.98, 4, { socket: "pieI", radio: 0.65, dano: 50, hitstun: 30, blockstun: 12, empuje: { h: 4, v: -6 }, derriba: true, hitstop: 7 })],
    cancelaEn: ["S", "esquiva", "salto", "H"],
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
  },
  habilidades: {
    L: "Jab, patada frontal y patada acrobática lanzadora; en el aire, combo de patadas.",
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
    reaccion: 13, probBloqueo: 0.3, probEsquiva: 0.45, probSalto: 0.35,
    combos: [["L", "L", "L", "salto", "L", "L"], ["H", "L", "L", "L"], ["A", "L", "L", "M"]],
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
