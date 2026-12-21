import { ataque, golpe } from "../utilidades.js";

// Spider-Man: ágil, combos largos, doble salto, dash aéreo rápido,
// tirón de telaraña como herramienta de apertura.
const ataques = {
  L1: ataque("L1", {
    nombre: "Jab rápido", movil: 0.5, pose: "golpeIzquierdo", duracion: 18,
    avance: [{ desde: 1, hasta: 6, vel: 3 }],
    golpes: [golpe(5, 7, { dano: 35, hitstun: 17, blockstun: 11, empuje: { h: 1.2, v: 0 }, hitstop: 4 })],
    siguiente: { L: "L2", H: "H1" }, cancelaEn: ["S", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Gancho", movil: 0.5, pose: "golpeDerecho", duracion: 20,
    avance: [{ desde: 1, hasta: 7, vel: 3.5 }],
    golpes: [golpe(6, 8, { dano: 40, hitstun: 19, blockstun: 12, empuje: { h: 1.5, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L3", H: "H1" }, cancelaEn: ["S", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Patada giratoria", movil: 0.3, pose: "patada", duracion: 30,
    avance: [{ desde: 3, hasta: 10, vel: 4.5 }],
    golpes: [golpe(8, 11, { adelante: 1.0, alto: 1.0, radio: 0.55, dano: 60, hitstun: 26, blockstun: 14, empuje: { h: 5.5, v: 3 }, hitstop: 7, desgasteGuardia: 18 })],
    siguiente: { H: "H1" }, cancelaEn: ["S", "U"],
  }),
  H1: ataque("H1", {
    nombre: "Uppercut lanzador", pose: "uppercut", duracion: 36,
    avance: [{ desde: 4, hasta: 12, vel: 3 }],
    golpes: [golpe(11, 14, { adelante: 0.85, alto: 1.45, radio: 0.55, dano: 70, hitstun: 44, blockstun: 16, empuje: { h: 0.6, v: 11.5 }, lanza: true, hitstop: 8, desgasteGuardia: 22 })],
    cancelaEn: ["salto", "S", "U"],
  }),
  AL1: ataque("AL1", {
    nombre: "Patada aérea", pose: "aereoPatada", aereo: true, duracion: 16,
    golpes: [golpe(4, 6, { alto: 1.1, dano: 30, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.8 }, hitstop: 4 })],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Doble patada aérea", pose: "aereoPatada", aereo: true, duracion: 18,
    golpes: [golpe(5, 7, { alto: 1.1, dano: 35, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.8 }, hitstop: 5 })],
    siguiente: { L: "AL3", H: "AH1" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL3: ataque("AL3", {
    nombre: "Giro aéreo", pose: "patada", aereo: true, duracion: 24,
    golpes: [golpe(6, 9, { alto: 1.0, radio: 0.55, dano: 45, hitstun: 26, blockstun: 12, empuje: { h: 1, v: 5.2 }, hitstop: 6 })],
    siguiente: { H: "AH1" }, cancelaEn: ["S", "salto"],
  }),
  AH1: ataque("AH1", {
    nombre: "Martillo descendente", pose: "aereoMartillo", aereo: true, duracion: 30,
    golpes: [golpe(8, 11, { alto: 1.0, radio: 0.6, dano: 75, hitstun: 30, blockstun: 16, empuje: { h: 2.5, v: -15 }, derriba: true, hitstop: 9, desgasteGuardia: 20 })],
    cancelaEn: ["U"],
  }),
  S1: ataque("S1", {
    nombre: "Tirón de telaraña", cooldown: 300, movil: 0.4, pose: "proyectil", duracion: 32, costo: 20, ganancia: 0,
    proyectil: {
      frame: 9, velocidad: 24, vida: 22, radio: 0.35, alto: 1.35, adelante: 0.6, tipo: "telaraña",
      golpe: golpe(0, 0, { dano: 30, hitstun: 32, blockstun: 12, empuje: { h: -10, v: 2.5 }, hitstop: 5 }),
    },
    cancelaEn: ["U"],
  }),
  AS1: ataque("AS1", {
    nombre: "Tirón de telaraña aéreo", cooldown: 300, movil: 0.4, pose: "proyectil", aereo: true, duracion: 30, costo: 20, ganancia: 0,
    proyectil: {
      frame: 8, velocidad: 24, vida: 22, radio: 0.35, alto: 1.2, adelante: 0.6, tipo: "telaraña",
      golpe: golpe(0, 0, { dano: 30, hitstun: 32, blockstun: 12, empuje: { h: -9, v: 4 }, hitstop: 5 }),
    },
    cancelaEn: ["U"],
  }),
  A1: ataque("A1", {
    nombre: "Onda de telaraña", cooldown: 540, pose: "area", duracion: 40, costo: 25, ganancia: 0, rastreo: 0,
    golpes: [golpe(14, 18, { adelante: 0, alto: 0.9, radio: 2.5, dano: 60, hitstun: 42, blockstun: 16, empuje: { h: 4, v: 7 }, lanza: true, hitstop: 8, desgasteGuardia: 25 })],
    cancelaEn: ["salto", "U"],
  }),
  M1: ataque("M1", {
    nombre: "Impulso de telaraña", cooldown: 360, pose: "embestida", duracion: 30, costo: 15, ganancia: 0, avance3D: true, gravedadAerea: 0,
    avance: [{ desde: 5, hasta: 16, vel: 21 }],
    golpes: [golpe(7, 16, { adelante: 0.7, alto: 1.1, radio: 0.65, dano: 50, hitstun: 26, blockstun: 12, empuje: { h: 5, v: 4 }, hitstop: 6 })],
    cancelaEn: ["L", "H", "S", "U", "salto"],
  }),
  AGARRE: ataque("AGARRE", {
    nombre: "Lanzamiento acrobático", pose: "agarre", duracion: 40,
    golpes: [golpe(6, 8, { adelante: 0.75, radio: 0.5, agarre: true, dano: 90, hitstun: 50, empuje: { h: 7, v: 6 }, derriba: true, hitstop: 10 })],
  }),
  DEF: ataque("DEF", {
    nombre: "Tormenta arácnida", pose: "definitivo", duracion: 92, costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, 24], rastreo: 22,
    avance: [{ desde: 18, hasta: 24, vel: 14 }, { desde: 28, hasta: 31, vel: 2 }, { desde: 38, hasta: 41, vel: 2 }, { desde: 48, hasta: 51, vel: 2 }, { desde: 58, hasta: 63, vel: 4 }],
    golpes: [
      golpe(22, 24, { adelante: 1.1, radio: 0.8, dano: 50, hitstun: 30, empuje: { h: 0.5, v: 0 }, hitstop: 6, chip: 0.2 }),
      golpe(32, 34, { adelante: 1.1, radio: 0.8, dano: 50, hitstun: 30, empuje: { h: 0.5, v: 0 }, hitstop: 6, chip: 0.2 }),
      golpe(42, 44, { adelante: 1.1, radio: 0.8, dano: 60, hitstun: 30, empuje: { h: 0.5, v: 0 }, hitstop: 6, chip: 0.2 }),
      golpe(52, 54, { adelante: 1.1, radio: 0.8, dano: 60, hitstun: 30, empuje: { h: 0.5, v: 0 }, hitstop: 6, chip: 0.2 }),
      golpe(64, 68, { adelante: 1.2, radio: 0.9, dano: 140, hitstun: 60, empuje: { h: 9, v: 9 }, derriba: true, hitstop: 14, chip: 0.25 }),
    ],
  }),
};

export default {
  id: "spiderman_proto",
  oculto: true,
  nombre: "SPIDER-MAN",
  jugable: true,
  arquetipo: "Ágil · combos aéreos",
  vida: 1000,
  // Greybox: maniquí procedural con proporciones propias. Ver docs/ASSETS.md
  // para conectar un GLB con licencia válida (modelo.url + mapa de clips).
  modelo: null,
  apariencia: { cuerpo: "#3c6e8f", detalle: "#dfe7ee", brillo: "#7fd3ff", altura: 1.74, hombros: 0.95, masa: 0.9 },
  hurtbox: { radio: 0.4, alto: 1.7 },
  movilidad: {
    caminar: 5.4, correr: 10.2, aceleracion: 55, friccion: 38, controlAereo: 22,
    salto: 10.2, saltos: 2, gravedad: 27, peso: 0.9, velCaidaMax: 22,
    esquiva: { vel: 15, frames: 15, invulnerable: [2, 11] },
    dashAereo: { vel: 15, frames: 13, maxPorSalto: 1 },
    vuelo: null,
  },
  // Asistencia (botones laterales): lo que hace este personaje al entrar desde la reserva.
  asistencia: { boton: "S", nombre: "Telaraña inmovilizadora" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "AGARRE", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "AS1", A: "A1", M: "M1", U: "DEF" },
  },
  ia: {
    estilo: "rushdown", rangoPreferido: [1.6, 3.2], agresividad: 0.75,
    reaccion: 14, probBloqueo: 0.5, probEsquiva: 0.35, probSalto: 0.25,
    combos: [["L", "L", "L", "H", "salto", "L", "L", "L", "H"], ["L", "L", "H", "salto", "L", "L", "H"], ["S"]],
  },
  ataques,
};
