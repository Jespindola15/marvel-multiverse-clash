import { ataque, golpe } from "../utilidades.js";

// Iron Man: más pesado en suelo, control del espacio con repulsores
// y desplazamiento aéreo por propulsión (mantener salto en el aire).
const ataques = {
  L1: ataque("L1", {
    nombre: "Puño blindado", movil: 0.45, pose: "golpeDerecho", duracion: 20,
    avance: [{ desde: 1, hasta: 7, vel: 2.5 }],
    golpes: [golpe(6, 8, { dano: 45, hitstun: 18, blockstun: 12, empuje: { h: 1.4, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L2", H: "H1" }, cancelaEn: ["S", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Codazo", movil: 0.45, pose: "golpeIzquierdo", duracion: 24,
    avance: [{ desde: 1, hasta: 8, vel: 3 }],
    golpes: [golpe(7, 9, { dano: 50, hitstun: 20, blockstun: 13, empuje: { h: 1.6, v: 0 }, hitstop: 5 })],
    siguiente: { L: "L3", H: "H1" }, cancelaEn: ["S", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Ráfaga de propulsión", pose: "embestida", duracion: 34,
    avance: [{ desde: 6, hasta: 13, vel: 9 }],
    golpes: [golpe(10, 13, { adelante: 1.0, radio: 0.6, dano: 75, hitstun: 26, blockstun: 16, empuje: { h: 9, v: 2 }, hitstop: 8, desgasteGuardia: 22 })],
    cancelaEn: ["S", "U"],
  }),
  H1: ataque("H1", {
    nombre: "Lanzador propulsado", pose: "uppercut", duracion: 40,
    avance: [{ desde: 5, hasta: 14, vel: 2.5 }],
    golpes: [golpe(13, 16, { adelante: 0.9, alto: 1.5, radio: 0.6, dano: 85, hitstun: 44, blockstun: 18, empuje: { h: 0.6, v: 12 }, lanza: true, hitstop: 9, desgasteGuardia: 25 })],
    cancelaEn: ["salto", "S", "U"],
  }),
  AL1: ataque("AL1", {
    nombre: "Golpe aéreo", pose: "golpeDerecho", aereo: true, duracion: 20,
    golpes: [golpe(6, 8, { alto: 1.15, dano: 40, hitstun: 24, blockstun: 11, empuje: { h: 0.8, v: 4.8 }, hitstop: 5 })],
    siguiente: { L: "AL2", H: "AH1" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Revés aéreo", pose: "golpeIzquierdo", aereo: true, duracion: 22,
    golpes: [golpe(7, 9, { alto: 1.15, dano: 45, hitstun: 24, blockstun: 11, empuje: { h: 1, v: 5 }, hitstop: 6 })],
    siguiente: { H: "AH1" }, cancelaEn: ["S", "salto"],
  }),
  AH1: ataque("AH1", {
    nombre: "Impacto de guanteletes", pose: "aereoMartillo", aereo: true, duracion: 32,
    golpes: [golpe(10, 13, { alto: 1.0, radio: 0.65, dano: 85, hitstun: 30, blockstun: 16, empuje: { h: 3, v: -15 }, derriba: true, hitstop: 10, desgasteGuardia: 22 })],
    cancelaEn: ["U"],
  }),
  S1: ataque("S1", {
    nombre: "Repulsor", cooldown: 150, movil: 0.5, pose: "proyectil", duracion: 32, costo: 10, ganancia: 0,
    proyectil: {
      frame: 12, velocidad: 30, vida: 30, radio: 0.4, alto: 1.4, adelante: 0.7, tipo: "repulsor",
      golpe: golpe(0, 0, { dano: 55, hitstun: 22, blockstun: 14, empuje: { h: 6, v: 1 }, hitstop: 6 }),
    },
    cancelaEn: ["U"],
  }),
  AS1: ataque("AS1", {
    nombre: "Repulsor aéreo", cooldown: 150, movil: 0.5, pose: "proyectil", aereo: true, duracion: 30, costo: 10, ganancia: 0,
    proyectil: {
      frame: 10, velocidad: 30, vida: 30, radio: 0.4, alto: 1.2, adelante: 0.7, tipo: "repulsor", apuntaAlObjetivo: true,
      golpe: golpe(0, 0, { dano: 50, hitstun: 22, blockstun: 14, empuje: { h: 5, v: 2 }, hitstop: 6 }),
    },
    cancelaEn: ["U"],
  }),
  A1: ataque("A1", {
    nombre: "Pulso repulsor", cooldown: 540, pose: "area", duracion: 44, costo: 25, ganancia: 0, rastreo: 0,
    golpes: [golpe(16, 20, { adelante: 0, alto: 1.0, radio: 2.7, dano: 70, hitstun: 30, blockstun: 18, empuje: { h: 9, v: 3 }, hitstop: 9, desgasteGuardia: 30 })],
    cancelaEn: ["S", "U"],
  }),
  M1: ataque("M1", {
    nombre: "Embestida propulsada", cooldown: 420, pose: "embestida", duracion: 34, costo: 15, ganancia: 0, avance3D: true, gravedadAerea: 0,
    avance: [{ desde: 6, hasta: 18, vel: 24 }],
    golpes: [golpe(9, 18, { adelante: 0.8, alto: 1.1, radio: 0.7, dano: 60, hitstun: 24, blockstun: 14, empuje: { h: 8, v: 3 }, hitstop: 7 })],
    cancelaEn: ["S", "U"],
  }),
  AGARRE: ataque("AGARRE", {
    nombre: "Despegue forzado", pose: "agarre", duracion: 44,
    golpes: [golpe(7, 9, { adelante: 0.8, radio: 0.5, agarre: true, dano: 100, hitstun: 50, empuje: { h: 8, v: 7 }, derriba: true, hitstop: 10 })],
  }),
  DEF: ataque("DEF", {
    nombre: "Haz de pecho", pose: "definitivo", duracion: 84, costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, 34], rastreo: 30,
    proyectil: {
      frame: 34, velocidad: 42, vida: 34, radio: 0.95, alto: 1.35, adelante: 0.8, tipo: "haz",
      golpe: golpe(0, 0, { dano: 320, hitstun: 60, blockstun: 30, chip: 0.25, empuje: { h: 14, v: 6 }, derriba: true, hitstop: 16, desgasteGuardia: 60 }),
    },
  }),
};

export default {
  id: "ironman_proto",
  oculto: true,
  nombre: "IRON MAN",
  jugable: true,
  arquetipo: "Zoner · propulsión",
  vida: 1000,
  modelo: null,
  apariencia: { cuerpo: "#5d636e", detalle: "#9aa3ae", brillo: "#ffb04a", altura: 1.86, hombros: 1.12, masa: 1.15 },
  hurtbox: { radio: 0.46, alto: 1.84 },
  movilidad: {
    caminar: 4.6, correr: 8.6, aceleracion: 38, friccion: 30, controlAereo: 16,
    salto: 9.2, saltos: 1, gravedad: 25, peso: 1.15, velCaidaMax: 20,
    esquiva: { vel: 13, frames: 16, invulnerable: [2, 10] },
    dashAereo: { vel: 18, frames: 14, maxPorSalto: 2 },
    // Propulsión: mantener SALTO en el aire consume combustible y eleva.
    vuelo: { empuje: 42, velSubidaMax: 6.5, combustible: 150, recargaSuelo: 2.5, controlAereoExtra: 12 },
  },
  // Asistencia (botones laterales): lo que hace este personaje al entrar desde la reserva.
  asistencia: { boton: "S", aereo: true, nombre: "Ráfaga aérea de repulsores" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "AGARRE", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "AS1", A: "A1", M: "M1", U: "DEF" },
  },
  ia: {
    estilo: "zoner", rangoPreferido: [5, 8.5], agresividad: 0.5,
    reaccion: 16, probBloqueo: 0.6, probEsquiva: 0.3, probSalto: 0.2,
    combos: [["L", "L", "L", "S"], ["L", "L", "H", "salto", "L", "L", "H"], ["S"]],
  },
  ataques,
};
