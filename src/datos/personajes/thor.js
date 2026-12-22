import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// THOR (0.6) — Mjolnir como objeto independiente y control del rayo.
// Mjolnir es una entidad: equipado sigue al hueso del martillo del modelo; lanzado
// vuela por la arena con colisión, impacta, y vuelve hacia la posición ACTUAL de Thor
// hasta recuperarse en la mano (el render mueve el propio martillo del modelo).
// Sin martillo, el combo cambia a puñetazos y Q lo llama de vuelta (golpea al volver).

const B = "thor";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const M1 = C("combo1", 0, 0.5, 1.0);
const M2 = C("combo2", 0, 0.63, 1.0);
const M3 = C("combo3", 0.3, 1.25, 1.0);
const PU1 = C("contraataque", 0, 0.5, 1.15);
// 0.10: antes usaba un clip de reacción a golpe; ahora un volado de boxeo (mocap CMU).
const PU2 = C("p_volado", 0.15, 0.85, 1.15);
const LANZAR = C("lanzarMartillo", 0, 1.0, 1.1);
const LLAMAR = C("recibirMartillo", 0, 0.6, 0.8);
const RAYOS = C("invocarRayos", 0.5, 1.6, 1.1);
const VUELO = { ...C("vueloAsistido", 0, 1.2, 1), frames: 34, bucle: true };
const DESC = C("descendente", 0, 1.03, 1);
const ULTI = { ...C("canalizacion", 0.3, 2.3, 1.0) };

const elec = (props) => ({ clase: "electrico", hitstop: 6, ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Golpe de Mjolnir", anim: M1, duracion: M1.frames, movil: 0.3,
    avance: [{ desde: 3, hasta: 12, vel: 3 }],
    alternativa: { si: "sinMartillo", ataque: "L1_P" },
    golpes: [golpeEn(M1, 0.26, 5, elec({ socket: "martillo", radio: 0.65, dano: 44, hitstun: 20, blockstun: 12, empuje: { h: 2, v: 0 } }))],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Revés atronador", anim: M2, duracion: M2.frames, movil: 0.25,
    avance: [{ desde: 3, hasta: 12, vel: 3.2 }],
    golpes: [golpeEn(M2, 0.28, 5, elec({ socket: "martillo", radio: 0.7, dano: 48, hitstun: 22, blockstun: 13, empuje: { h: 2.6, v: 0 } }))],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Martillazo descendente", anim: M3, duracion: M3.frames, movil: 0.1,
    avance: [{ desde: 4, hasta: 16, vel: 4 }],
    golpes: [golpeEn(M3, 0.7, 5, elec({ socket: "martillo", radio: 0.85, dano: 80, hitstun: 40, blockstun: 16, empuje: { h: 3, v: 10 }, lanza: true, hitstop: 10, desgasteGuardia: 30 }))],
    acciones: [{ frame: fr(M3, 0.72), tipo: "onda", clase: "electrica", radioMax: 3.6, frames: 10, alto: 1.4, adelante: 1.4, rompe: 60, temblor: 0.4,
      golpe: golpe(0, 0, elec({ dano: 30, hitstun: 24, empuje: { h: 4, v: 4 } })) }],
    cancelaEn: ["salto", "S", "A", "U"],
  }),
  // Sin martillo: puños cargados de electricidad.
  L1_P: ataque("L1_P", {
    nombre: "Puño del trueno", anim: PU1, duracion: PU1.frames, movil: 0.35,
    avance: [{ desde: 2, hasta: 8, vel: 3 }],
    golpes: [golpeEn(PU1, 0.15, 4, elec({ socket: "manoD", extension: 0.2, radio: 0.5, dano: 38, hitstun: 18, blockstun: 11, empuje: { h: 1.5, v: 0 } }))],
    siguiente: { L: "L2_P" }, cancelaEn: ["S", "A", "U", "esquiva"],
  }),
  L2_P: ataque("L2_P", {
    nombre: "Gancho del trueno", anim: PU2, duracion: PU2.frames + 8, movil: 0.3,
    golpes: [golpeEn(PU2, 0.48, 4, elec({ socket: "manoD", extension: 0.2, radio: 0.5, dano: 42, hitstun: 22, blockstun: 12, empuje: { h: 3, v: 2 } }))],
    cancelaEn: ["S", "A", "U", "esquiva"],
  }),
  // RMB: golpe de trueno — martillazo al suelo con onda eléctrica y rayo sobre el impacto.
  H1: ataque("H1", {
    nombre: "Golpe de trueno", cooldown: 160, anim: M3, duracion: M3.frames, rastreo: 12,
    alternativa: { si: "sinMartillo", ataque: "S1_LLAMAR" },
    golpes: [golpeEn(M3, 0.7, 5, elec({ socket: "martillo", radio: 0.9, dano: 70, hitstun: 34, empuje: { h: 6, v: 6 }, lanza: true, hitstop: 10 }))],
    acciones: [
      { frame: fr(M3, 0.72), tipo: "onda", clase: "electrica", radioMax: 5.2, frames: 12, alto: 1.5, adelante: 1.4, rompe: 90, temblor: 0.6, golpe: golpe(0, 0, elec({ dano: 40, hitstun: 26, empuje: { h: 7, v: 2 } })) },   // 0.10: la onda empuja, ya no relanza
      { frame: fr(M3, 0.6), tipo: "rayoCielo", radio: 1.8, retardo: 6, alcance: 3, alcanceMin: 1.6, golpe: golpe(0, 0, elec({ dano: 35, hitstun: 26, empuje: { h: 2, v: 2 }, imbloqueable: false })) },
    ],
  }),
  // Q: lanzar Mjolnir (si ya está fuera, lo llama de vuelta).
  S1: ataque("S1", {
    nombre: "Lanzamiento de Mjolnir", cooldown: 90, anim: LANZAR, duracion: LANZAR.frames, rastreo: 10,
    alternativa: { si: "sinMartillo", ataque: "S1_LLAMAR" },
    acciones: [{ frame: fr(LANZAR, 0.36), tipo: "lanzarArma", clase: "mjolnir", socket: "martillo", vel: 34, alcance: 19, radio: 0.55, velRetorno: 38,
      golpe: golpe(0, 0, elec({ dano: 70, hitstun: 34, blockstun: 14, empuje: { h: 7, v: 4 }, lanza: true, hitstop: 9 })),
      golpeRetorno: golpe(0, 0, elec({ dano: 45, hitstun: 26, blockstun: 12, empuje: { h: -6, v: 2 } })) }],   // 0.10: el regreso tira hacia Thor sin relanzar
    cancelaEn: ["L", "A", "U"],
  }),
  S1_LLAMAR: ataque("S1_LLAMAR", {
    nombre: "Llamar a Mjolnir", anim: LLAMAR, duracion: LLAMAR.frames, rastreo: 0,
    acciones: [{ frame: 3, tipo: "llamarArma", clase: "mjolnir" }],
    cancelaEn: ["L", "A", "U", "esquiva"],
  }),
  // E: rayo celestial sobre el punto apuntado (o el rival fijado).
  A1: ataque("A1", {
    nombre: "Rayo celestial", cooldown: 240, costoRecurso: 25, anim: RAYOS, duracion: RAYOS.frames, rastreo: 8,
    acciones: [
      { frame: fr(RAYOS, 1.2), tipo: "rayoCielo", sobreRival: true, radio: 2.2, retardo: 16, alcance: 16, golpe: golpe(0, 0, elec({ dano: 95, hitstun: 44, blockstun: 18, chip: 0.2, empuje: { h: 2, v: 9 }, lanza: true, derriba: true, hitstop: 12 })) },
      { frame: fr(RAYOS, 0.9), tipo: "estado", efecto: "electrico", frames: 240 },
    ],
  }),
  // F: vuelo de Mjolnir — Thor se propulsa con el martillo hacia la mira y golpea a su paso.
  M1: ataque("M1", {
    nombre: "Vuelo de Mjolnir", cooldown: 300, anim: VUELO, duracion: 34, avance3D: true, atraviesa: true, rastreo: 6, armadura: [1, 34],
    alternativa: { si: "sinMartillo", ataque: "S1_LLAMAR" },
    avance: [{ desde: 2, hasta: 30, vel: 22 }],
    golpes: [golpe(3, 30, elec({ adelante: 1.1, alto: 1.3, radio: 1.0, dano: 75, hitstun: 36, blockstun: 16, empuje: { h: 10, v: 6 }, lanza: true, hitstop: 9, desgasteGuardia: 30 }))],
  }),
  // R: tormenta divina — tormenta que sigue a Thor y descarga rayos sobre los rivales cercanos.
  DEF: ataque("DEF", {
    nombre: "Tormenta divina", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, ULTI.frames], rastreo: 0, congelar: 30,
    acciones: [
      { frame: 20, tipo: "estado", efecto: "electrico", frames: 420 },
      { frame: 24, tipo: "area", clase: "tormenta", centro: "propio", sigue: true, radio: 10, vida: 420, cadencia: 999,
        rayos: { cadencia: 38, radio: 2, retardo: 18, golpe: golpe(0, 0, elec({ dano: 65, hitstun: 36, blockstun: 16, chip: 0.2, empuje: { h: 2, v: 8 }, lanza: true, hitstop: 10 })) } },
      { frame: ULTI.frames - 20, tipo: "onda", clase: "electrica", radioMax: 8, frames: 16, alto: 2.5, rompe: 200, temblor: 0.9,
        golpe: golpe(0, 0, elec({ dano: 110, hitstun: 50, blockstun: 22, chip: 0.25, empuje: { h: 9, v: 9 }, lanza: true, derriba: true, hitstop: 12 })) },
    ],
  }),
  AL1: ataque("AL1", {
    nombre: "Martillazo aéreo", anim: M1, aereo: true, duracion: M1.frames,
    alternativa: { si: "sinMartillo", ataque: "L1_P" },
    golpes: [golpeEn(M1, 0.26, 5, elec({ socket: "martillo", radio: 0.7, dano: 46, hitstun: 26, blockstun: 10, empuje: { h: 1.5, v: 4 } }))],
    siguiente: { H: "AH1" }, cancelaEn: ["S", "esquiva"],
  }),
  AH1: ataque("AH1", {
    nombre: "Caída del trueno", anim: DESC, aereo: true, duracion: DESC.frames + 20, gravedadAerea: 2.4, alAterrizar: "AH1_IMPACTO",
    golpes: [golpe(6, 50, elec({ socket: "martillo", radio: 1.0, dano: 70, hitstun: 30, empuje: { h: 3, v: -14 }, derriba: true, hitstop: 10 }))],
  }),
  AH1_IMPACTO: ataque("AH1_IMPACTO", {
    nombre: "Impacto atronador", anim: C("aterrizaje", 0, 0.45, 1), duracion: 27,
    acciones: [
      { frame: 1, tipo: "onda", clase: "electrica", radioMax: 4.8, frames: 10, alto: 1.2, rompe: 120, temblor: 0.7, golpe: golpe(0, 0, elec({ dano: 45, hitstun: 28, empuje: { h: 6, v: 5 }, lanza: true })) },
      { frame: 2, tipo: "rayoCielo", radio: 1.6, retardo: 4, alcance: 1, alcanceMin: 0, golpe: golpe(0, 0, elec({ dano: 25, hitstun: 26, empuje: { h: 2, v: 5 }, lanza: true })) },
    ],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("LH2", "giratorio", { nombre: "Martillazo giratorio", ranura: "martilloGiro", vel: 1.1, t: 0.4, socket: "manoD", dano: 70, radio: 1.1, golpe: { clase: "electrica" } }),
  mov("LH3", "ascendente", { nombre: "Martillo ascendente", ranura: "golpeAscendente", vel: 1.0, t: 0.3, socket: "manoD", dano: 66, golpe: { clase: "electrica" } }),
  mov("CL1", "carrera", { nombre: "Embestida del trueno", ranura: "p_martillazo", vel: 1.05, socket: "manoI", dano: 70, golpe: { clase: "electrica" } }),
  mov("CH1", "barrido", { nombre: "Martillazo doble", ranura: "golpeDobleMartillo", vel: 1.0, t: 0.38, socket: "manoD", dano: 78, radio: 1.1, golpe: { clase: "electrica" } }),
  mov("XL1", "contra", { nombre: "Contragolpe asgardiano", ranura: "e_espada3", vel: 1.3, socket: "manoD", dano: 60 }),
  mov("BL1", "barrido", { nombre: "Barrido de Mjolnir", ranura: "e_espada4", vel: 1.3, socket: "manoD", dano: 54 }),
  mov("BH1", "ascendente", { nombre: "Uppercut asgardiano", ranura: "p_uppercut", vel: 1.1, socket: "manoD", dano: 60 }),
  mov("AR1", "remate", { nombre: "Martillazo descendente", ranura: "golpeDescendente", vel: 1.0, t: 0.36, socket: "manoD", dano: 72, golpe: { clase: "electrica" } }),
));

ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), H: "LH3" };

export default {
  id: "thor",
  nombre: "THOR",
  jugable: true,
  arquetipo: "Mjolnir · rayo · vuelo",
  rol: "Vanguardia",
  vida: 2000,
  recurso: "trueno",
  resistenciaGolpes: 0.9,
  modelo: {
    url: "./modelos/roster/thor.glb",
    altura: 2.15,
    animaciones: perfilBiblioteca(B, { vueloQuieto: { clip: "MMC_hover", bucle: true } }),
  },
  // Martillo: hueso del propio modelo (el render lo desprende cuando Mjolnir vuela).
  sockets: { huesos: { martillo: "^Weapon_Hammer" } },
  arma: { clase: "mjolnir", hueso: "^Weapon_Root" },
  // Capa: 5 tiras (l, ml, m, mr, r) de 11 huesos Cope_NN_*: resortes con inercia en el render.
  capa: { huesos: "^Cope_(\\d+)_(l|ml|m|mr|r)_", cadena: 2, indice: 1, rigidez: 0.1, amortiguacion: 0.84, intensidad: 0.3 },
  // Estilo de movimiento: martillazos con mucha carga y retención; vuelo inclinado con
  // Mjolnir adelante (brazo derecho extendido) y el izquierdo pegado al cuerpo.
  estilo: { anticipacion: 1.9, retencion: 3, inclinacionVuelo: 0.95, alabeo: 0.5, inclinacionCarrera: 0.18, aterrizaje: 0.16,
    brazosVuelo: { D: [0.95, 0.3, -0.05], I: [-0.35, -0.9, 0.2], peso: 0.9 } },
  camara: { altura: 2.05, escalaDistancia: 1.15, distCinematica: 4.6 },
  apariencia: { cuerpo: "#2c3442", detalle: "#c22d2d", brillo: "#9fd3ff", altura: 2.15, hombros: 1.3, masa: 1.4 },
  hurtbox: { radio: 0.55, alto: 2.15 },
  movilidad: {
    caminar: 4.2, correr: 8.8, aceleracion: 26, friccion: 24, controlAereo: 12,
    salto: 12, saltos: 1, gravedad: 28, peso: 1.5, velCaidaMax: 26, aterrizajePesado: 15,
    esquiva: { vel: 13, frames: 16, invulnerable: [2, 11] },
    dashAereo: { vel: 18, frames: 13, maxPorSalto: 1 },
    // Vuelo impulsado por Mjolnir: pesado, con inercia. Sin martillo no puede volar.
    vuelo: { modo: "levitacion", estilo: "mjolnir", requiereArma: "mjolnir", combustible: 420, recargaSuelo: 3, velSubida: 6, velBajada: 9, velHorizontal: 9, multAceleracion: 1.5, aceleracion: 11, alturaMax: 14, controlAereoExtra: 0 },
  },
  asistencia: { boton: "A", nombre: "Rayo celestial" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "AH1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1" }, atras: { L: "BL1", H: "BH1" }, descenso: { L: "AR1", H: "AR1" },
  },
  habilidades: {
    L: "Combo de Mjolnir (eléctrico); sin martillo, puños del trueno.",
    H: "Martillazo al suelo: onda eléctrica + rayo sobre el impacto.",
    S: "Lanza Mjolnir (vuela, impacta y vuelve); si está fuera, lo llama.",
    A: "Rayo celestial sobre el rival o la mira; carga a Thor de electricidad.",
    M: "Vuelo de Mjolnir: embestida aérea siguiendo la mira.",
    U: "Tormenta divina: rayos sobre los rivales cercanos y descarga final.",
  },
  seleccion: { rol: "Vanguardia · martillo y rayo", estadisticas: { vida: 4, poder: 5, velocidad: 3, alcance: 4, dificultad: 3 }, color: "#9fd3ff" },
  ia: {
    amenazaDistancia: true,   // 0.10: martillo, rayos y ondas: los rivales cuerpo a cuerpo lo presionan de cerca
    estilo: "bruto", rangoPreferido: [1.8, 3.4], agresividad: 0.75,
    tactica: { distancia: 3.6, presion: [60, 120], acecho: [30, 70], entradas: ["carrera", "salto", "habilidad", "caminar"], salidas: ["lateral", "saltoAtras"], vertical: 0.3 },
    reaccion: 16, probBloqueo: 0.35, probEsquiva: 0.2, probSalto: 0.15,
    combos: [["L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "H"]],
    habilidades: [
      { boton: "S", rango: [5, 18], prob: 0.4 },
      { boton: "A", rango: [4, 16], prob: 0.35 },
      { boton: "M", rango: [6, 16], prob: 0.3 },
      { boton: "H", rango: [1, 4], prob: 0.4 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
