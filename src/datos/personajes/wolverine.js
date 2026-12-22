import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// WOLVERINE (0.6) — garras de adamantium, furia y regeneración.
// Las garras son huesos del propio modelo (claws_*): el render las extrae al entrar en
// combate y las retrae en reposo. Los cortes usan colisión barrida entre la posición de
// la punta de la garra en el frame anterior y el actual (más la hoja mano→punta), y las
// estelas se dibujan con esos mismos huesos. A diferencia de Deadpool (katanas largas,
// pistolas), Wolverine golpea muy de cerca, con ráfagas cortas, embestidas y furia.

const B = "wolverine";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const C1 = C("corte1", 0, 0.45, 1.2);
const C2 = C("corte2", 0.05, 0.5, 1.2);
const CX = C("corteCruzado", 0, 0.6, 1.0);
const EMB = C("embestida", 0, 0.8, 1.0);
const SALTO = C("saltoOfensivo", 0, 0.8, 1.0);
const CAIDA = { ...C("caida", 0, 0.5, 1), frames: 30, bucle: true };
const REGEN = C("regeneracion", 0, 1.6, 1.0);
const BERS = C("berserker", 0, 1.5, 1.0);
const ULTI = C("berserker", 0, 1.5, 0.6);

const garra = (props) => ({ clase: "adamantium", radio: 0.3, hitstop: 4, ...props });

const ataques = {
  L1: ataque("L1", {
    nombre: "Corte derecho", anim: C1, duracion: C1.frames, movil: 0.45,
    avance: [{ desde: 1, hasta: 8, vel: 4.5 }],
    golpes: [golpeEn(C1, 0.1, 7, garra({ barrido: "garraD", base: "manoD", radio: 0.38, dano: 30, hitstun: 16, blockstun: 9, empuje: { h: 1, v: 0 } }))],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Corte izquierdo", anim: C2, duracion: C2.frames, movil: 0.45,
    avance: [{ desde: 1, hasta: 8, vel: 4.5 }],
    golpes: [golpeEn(C2, 0.15, 7, garra({ barrido: "garraI", base: "manoI", dano: 32, hitstun: 17, blockstun: 9, empuje: { h: 1.2, v: 0 } }))],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Tijera de adamantium", anim: CX, duracion: CX.frames, movil: 0.2,
    avance: [{ desde: 2, hasta: 12, vel: 5 }],
    golpes: [
      golpeEn(CX, 0.13, 8, garra({ barrido: "garraD", base: "manoD", dano: 26, hitstun: 30, blockstun: 12, empuje: { h: 3, v: 6 }, lanza: true })),
      golpeEn(CX, 0.13, 8, garra({ barrido: "garraI", base: "manoI", dano: 26, hitstun: 30, blockstun: 12, empuje: { h: 3, v: 6 }, lanza: true })),
    ],
    siguiente: { L: "L4" }, cancelaEn: ["salto", "H", "S", "M", "U"],
  }),
  L4: ataque("L4", {
    nombre: "Ráfaga salvaje", anim: C1, duracion: C1.frames + 4, movil: 0.2,
    avance: [{ desde: 1, hasta: 10, vel: 6 }],
    golpes: [golpeEn(C1, 0.1, 8, garra({ barrido: "garraD", base: "manoD", radio: 0.42, dano: 40, hitstun: 34, blockstun: 14, empuje: { h: 7, v: 3 }, hitstop: 8, desgasteGuardia: 20 }))],
    cancelaEn: ["H", "S", "U"],
  }),
  // RMB: embestida de garras — se lanza y atraviesa cortando.
  H1: ataque("H1", {
    nombre: "Embestida de garras", cooldown: 160, anim: EMB, duracion: EMB.frames, atraviesa: true, rastreo: 8, armadura: [1, 18],
    avance: [{ desde: 2, hasta: 22, vel: 15 }],
    golpes: [
      golpe(3, 22, garra({ adelante: 0.9, alto: 1.1, radio: 0.7, dano: 55, hitstun: 26, blockstun: 12, empuje: { h: 3, v: 2 } })),
    ],
    cancelaEn: ["L", "S", "M", "U"],
  }),
  // Q: salto salvaje al punto apuntado; cae clavando las garras.
  S1: ataque("S1", {
    nombre: "Salto salvaje", cooldown: 300, anim: [SALTO, CAIDA], duracion: SALTO.frames + 30, gravedadAerea: 1, rastreo: 8, alAterrizar: "S1_IMPACTO",
    acciones: [{ frame: 8, tipo: "saltoApuntado", alcanceMax: 12, alcanceMin: 3, vuelo: 32 }],
  }),
  S1_IMPACTO: ataque("S1_IMPACTO", {
    nombre: "Garras clavadas", anim: CX, duracion: CX.frames,
    golpes: [golpeEn(CX, 0.13, 8, garra({ barrido: "garraD", base: "manoD", radio: 0.45, dano: 55, hitstun: 40, empuje: { h: 3, v: -4 }, derriba: true, hitstop: 9 }))],
    acciones: [{ frame: 6, tipo: "onda", clase: "polvo", radioMax: 2.6, frames: 8, alto: 1, rompe: 40, temblor: 0.4, golpe: golpe(0, 0, { dano: 20, hitstun: 22, empuje: { h: 4, v: 3 }, hitstop: 4 }) }],
  }),
  // E: factor de regeneración — cura la vida "gris" acumulada (no la vida perdida del todo).
  A1: ataque("A1", {
    nombre: "Factor de regeneración", cooldown: 720, anim: REGEN, duracion: REGEN.frames, rastreo: 0,
    acciones: [{ frame: 40, tipo: "curar", cantidad: 180, clase: "regeneracion" }],
    cancelaEn: ["L", "H", "S", "esquiva"],
  }),
  // F: furia berserker — más daño, armadura contra golpes ligeros y regeneración rápida.
  M1: ataque("M1", {
    nombre: "Furia berserker", cooldown: 900, costoRecurso: 50, anim: BERS, duracion: BERS.frames, rastreo: 0, invulnerable: [1, 20],
    acciones: [{ frame: 22, tipo: "estado", efecto: "berserker", frames: 480 }, { frame: 24, tipo: "onda", clase: "rugido", radioMax: 4, frames: 10, alto: 2, rompe: 0, temblor: 0.5, golpe: golpe(0, 0, { dano: 10, hitstun: 20, empuje: { h: 6, v: 1 }, hitstop: 3 }) }],
  }),
  // R: masacre de adamantium — ráfaga de cortes en furia.
  DEF: ataque("DEF", {
    nombre: "Masacre de adamantium", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, ULTI.frames], rastreo: ULTI.frames, atraviesa: true,
    avance: [{ desde: 4, hasta: 60, vel: 6 }],
    acciones: [{ frame: 4, tipo: "estado", efecto: "berserker", frames: 360 }],
    golpes: [6, 18, 30, 42, 54, 66].map((f, i) => golpe(f, f + 9, garra({ barrido: i % 2 ? "garraI" : "garraD", base: i % 2 ? "manoI" : "manoD", radio: 0.55, dano: 32, hitstun: 50, blockstun: 12, chip: 0.25, empuje: { h: 0.5, v: 2.5 }, lanza: i === 5, hitstop: 5 })))
      .concat([golpe(100, 112, garra({ barrido: "garraD", base: "manoD", radio: 0.7, dano: 120, hitstun: 60, blockstun: 24, chip: 0.25, empuje: { h: 11, v: 8 }, lanza: true, derriba: true, hitstop: 14 }))]),
  }),
  AL1: ataque("AL1", {
    nombre: "Corte aéreo", anim: C1, aereo: true, duracion: C1.frames,
    golpes: [golpeEn(C1, 0.1, 7, garra({ barrido: "garraD", base: "manoD", radio: 0.42, dano: 30, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.5 } }))],
    siguiente: { L: "AL2" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Tijera aérea", anim: CX, aereo: true, duracion: CX.frames,
    golpes: [golpeEn(CX, 0.13, 8, garra({ barrido: "garraI", base: "manoI", radio: 0.4, dano: 40, hitstun: 30, blockstun: 12, empuje: { h: 3, v: -7 }, derriba: true, hitstop: 7 }))],
    cancelaEn: ["S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("LH3", "ascendente", { nombre: "Garra ascendente", ranura: "garraAscendente", vel: 1.1, t: 0.24, socket: "manoD", dano: 58 }),
  mov("LH2", "giratorio", { nombre: "Remolino de garras", ranura: "garraGiro", vel: 1.1, t: 0.3, socket: "manoD", dano: 60, radio: 1.0 }),
  mov("L5", "fuerte", { nombre: "Furia de garras", ranura: "p_rafaga", hasta: 2.3, vel: 1.5, t: [0.2, 0.73, 1.23, 1.7], socket: ["manoD", "manoI"], dano: 78 }),
  mov("CL1", "carrera", { nombre: "Salto con garras", ranura: "abalanzarseHulk", vel: 1.3, socket: "manoD", dano: 60 }),
  mov("CH1", "barrido", { nombre: "Caída feroz", ranura: "caidaGarras", vel: 1.2, socket: "manoD", dano: 62, radio: 1.0 }),
  mov("XL1", "contra", { nombre: "Contragarra", ranura: "garrasVen1", vel: 1.3, socket: "manoD", dano: 54 }),
  mov("XH1", "lanzador", { nombre: "Doble garra", ranura: "garrasVen2", vel: 1.2, socket: "manoI", dano: 56 }),
  mov("BL1", "barrido", { nombre: "Zarpa de oso", ranura: "c_oso", vel: 1.4, socket: "manoD", dano: 48 }),
  mov("BH1", "fuerte", { nombre: "Gancho salvaje", ranura: "p_gancho", vel: 1.2, socket: "manoD", dano: 58 }),
));
ataques.L4.siguiente = { ...(ataques.L4.siguiente ?? {}), L: "L5" };
ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), H: "LH3" };

export default {
  id: "wolverine",
  nombre: "WOLVERINE",
  jugable: true,
  arquetipo: "Garras · furia · regeneración",
  rol: "Asaltante",
  vida: 1850,
  recurso: "berserker",
  // Regeneración limitada: recupera parte del daño reciente tras ~2 s sin ser golpeado.
  regeneracion: { porcentaje: 0.45, max: 0.35, retraso: 120, porFrame: 0.9 },
  resistenciaGolpes: 0.85,
  modelo: {
    url: "./modelos/roster/wolverine.glb",
    altura: 1.7,
    animaciones: perfilBiblioteca(B),
  },
  // Punta de la garra central de cada mano (huesos del modelo).
  sockets: { huesos: { garraD: "^claws_r_B_03_\\d+$", garraI: "^claws_l_B_03_\\d+$" } },
  garras: { huesos: "^claws_[lr]_" },
  camara: { altura: 1.65, escalaDistancia: 0.95, distCinematica: 3.8 },
  estilo: { anticipacion: 1.4, retencion: 2, inclinacionCarrera: 0.28, alabeo: 0.3, aterrizaje: 0.14 },
  apariencia: { cuerpo: "#e3b62e", detalle: "#25334f", brillo: "#ffe27a", altura: 1.7, hombros: 1.15, masa: 1.15 },
  hurtbox: { radio: 0.48, alto: 1.7 },
  movilidad: {
    caminar: 4.6, correr: 10.4, aceleracion: 42, friccion: 34, controlAereo: 16,
    salto: 12, saltos: 1, gravedad: 28, peso: 1.15, velCaidaMax: 24,
    esquiva: { vel: 15, frames: 14, invulnerable: [2, 10] },
    dashAereo: { vel: 18, frames: 12, maxPorSalto: 1 },
    vuelo: null,
  },
  asistencia: { boton: "H", nombre: "Embestida de garras" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Ráfaga de 4 cortes alternando garras (colisión barrida sobre las garras reales).",
    H: "Embestida de garras con armadura que atraviesa al rival.",
    S: "Salto salvaje al punto apuntado y garras clavadas al caer.",
    A: "Factor de regeneración: recupera la vida gris acumulada.",
    M: "Furia berserker: +30 % daño, armadura ligera, regeneración ×2.",
    U: "Masacre de adamantium: ráfaga de cortes y remate.",
  },
  seleccion: { rol: "Asaltante · cuerpo a cuerpo y regeneración", estadisticas: { vida: 4, poder: 4, velocidad: 4, alcance: 1, dificultad: 2 }, color: "#ffd04a" },
  ia: {
    estilo: "rushdown", rangoPreferido: [1.2, 2.4], agresividad: 0.95,
    tactica: { distancia: 2.8, presion: [90, 170], acecho: [15, 45], entradas: ["carrera", "dash", "salto", "caminar"], salidas: ["esquiva", "lateral"], vertical: 0.2 },
    reaccion: 15, probBloqueo: 0.25, probEsquiva: 0.25, probSalto: 0.2,
    combos: [["L", "L", "L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["H", "L", "L", "L"], ["L", "L", "L", "salto", "L", "L"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "S", rango: [2, 12], prob: 0.75, siRivalVuela: true },
      { boton: "H", rango: [3, 9], prob: 0.45 },
      { boton: "S", rango: [5, 12], prob: 0.3 },
      { boton: "A", rango: [0, 30], prob: 0.5, siVidaBaja: true },
      { boton: "M", rango: [0, 6], prob: 0.4, siRecurso: 50 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
