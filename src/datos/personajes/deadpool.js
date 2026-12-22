import { ataque, golpe, golpeEn, segundosAFrames } from "./utilidades.js";
import { clipRanura, perfilBiblioteca } from "./perfilBiblioteca.js";
import { crearMovimientos, juntar } from "./movimientos09.js";

// DEADPOOL (0.6) — dos sistemas de armas: katanas y pistolas.
// Con katanas, cortes largos con colisión barrida sobre la hoja (alcance mayor que las
// garras de Wolverine, golpes más amplios y menos ráfaga). Con pistolas, disparos
// sincronizados con el brazo que dispara y munición limitada (12) con recarga.
// Botón derecho: cambio de arma (desenfunda una, enfunda la otra: el render las mueve
// de la espalda/cartucheras a las manos). Regeneración limitada.

const B = "deadpool";
const C = (ranura, desde, hasta, vel = 1) => clipRanura(B, ranura, desde, hasta, vel);
const fr = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const K1 = C("katana1", 0, 0.43, 0.95);
const K2 = C("katana2", 0, 0.53, 0.95);
const K3 = C("katana3", 0.3, 1.0, 1.0);
const DISP = C("disparo", 0, 0.4, 1.0);
const APUNTA = C("apuntar", 0, 0.8, 1.2);
const RECARGA = C("recarga", 0, 1.67, 1.3);
const CAMBIO = C("cambioArma", 0, 0.8, 1.15);
const ACRO = C("acrobacia", 0.3, 1.3, 1.1);
const RODADA = C("rodada", 0, 1.1, 1.2);
const GIRO = C("giratorio", 0, 0.7, 0.85);
const ULTI = C("katanaCombo", 0, 3.0, 1.0);

const corte = (props) => ({ clase: "katana", radio: 0.34, hitstop: 5, ...props });
const bala = (frame, socket, props = {}) => ({
  frame, socket, tipo: "bala", velocidad: 75, vida: 30, radio: 0.16,
  golpe: golpe(0, 0, { clase: "bala", dano: 24, hitstun: 12, blockstun: 6, empuje: { h: 0.8, v: 0 }, hitstop: 2, ...props }),
});

const ataques = {
  // --- Katanas
  L1: ataque("L1", {
    nombre: "Tajo de katana", anim: K1, duracion: K1.frames, movil: 0.4,
    alternativa: { si: "pistolas", ataque: "P1" },
    avance: [{ desde: 2, hasta: 10, vel: 3.5 }],
    golpes: [golpeEn(K1, 0.2, 7, corte({ barrido: "katanaD", base: "manoD", dano: 42, hitstun: 18, blockstun: 10, empuje: { h: 1.6, v: 0 } }))],
    siguiente: { L: "L2" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Revés doble", anim: K2, duracion: K2.frames, movil: 0.4,
    avance: [{ desde: 2, hasta: 10, vel: 3.5 }],
    golpes: [
      golpeEn(K2, 0.22, 7, corte({ barrido: "katanaD", base: "manoD", dano: 24, hitstun: 20, blockstun: 10, empuje: { h: 1.6, v: 0 } })),
      golpeEn(K2, 0.25, 7, corte({ barrido: "katanaI", base: "manoI", dano: 18, hitstun: 20, blockstun: 10, empuje: { h: 1.6, v: 0 } })),
    ],
    siguiente: { L: "L3" }, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Corte ascendente", anim: K3, duracion: K3.frames, movil: 0.1,
    avance: [{ desde: 4, hasta: 16, vel: 4 }],
    golpes: [golpeEn(K3, 0.62, 7, corte({ barrido: "katanaD", base: "manoD", radio: 0.4, dano: 60, hitstun: 40, blockstun: 14, empuje: { h: 1.5, v: 11 }, lanza: true, hitstop: 8 }))],
    cancelaEn: ["salto", "H", "S", "M", "U"],
  }),
  // --- Pistolas (munición: recurso; sin balas → recarga automática)
  P1: ataque("P1", {
    nombre: "Disparo doble", anim: DISP, duracion: DISP.frames, movil: 0.6, rastreo: 2, costoRecurso: 1,
    alternativa: { si: "sinMunicion", ataque: "RECARGA" },
    proyectiles: [bala(3, "pistolaD"), bala(8, "pistolaI")],
    siguiente: { L: "P2" }, cadenaLibre: 10, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  P2: ataque("P2", {
    nombre: "Ráfaga", anim: APUNTA, duracion: APUNTA.frames, movil: 0.5, rastreo: 2, costoRecurso: 1,
    alternativa: { si: "sinMunicion", ataque: "RECARGA" },
    proyectiles: [bala(4, "pistolaD"), bala(10, "pistolaI"), bala(16, "pistolaD", { empuje: { h: 3, v: 0 } })],
    siguiente: { L: "P1" }, cadenaLibre: 18, cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  RECARGA: ataque("RECARGA", {
    nombre: "Recarga", anim: RECARGA, duracion: RECARGA.frames, movil: 0.5, rastreo: 0,
    acciones: [{ frame: RECARGA.frames - 14, tipo: "recargar", cantidad: 12 }],
    cancelaEn: ["H", "S", "A", "esquiva"],
  }),
  // RMB: cambio de arma (desenfunda/enfunda).
  H1: ataque("H1", {
    nombre: "Cambio de arma", anim: CAMBIO, duracion: CAMBIO.frames, rastreo: 0, movil: 0.5,
    acciones: [{ frame: fr(CAMBIO, 0.43), tipo: "cambiarArma" }],
    cancelaEn: ["L", "S", "A", "M", "U", "esquiva"],
  }),
  // Q: voltereta ofensiva — salto mortal con dos cortes (o dos disparos con pistolas).
  S1: ataque("S1", {
    nombre: "Voltereta ofensiva", cooldown: 240, anim: ACRO, duracion: ACRO.frames, rastreo: 8, invulnerable: [2, 16],
    avance: [{ desde: 2, hasta: 30, vel: 7 }],
    golpes: [
      golpeEn(ACRO, 0.67, 6, corte({ barrido: "katanaD", base: "manoD", radio: 0.45, dano: 45, hitstun: 30, empuje: { h: 2, v: 6 }, lanza: true })),
      golpeEn(ACRO, 0.87, 6, corte({ barrido: "pieD", radio: 0.55, dano: 30, hitstun: 30, empuje: { h: 5, v: -4 }, derriba: true })),
    ],
  }),
  // E: rodada evasiva + disparo al salir.
  A1: ataque("A1", {
    nombre: "Rodada y disparo", cooldown: 240, anim: RODADA, duracion: RODADA.frames, invulnerable: [1, 30], rastreo: 0,
    avance: [{ desde: 1, hasta: 30, vel: 9 }],
    proyectiles: [bala(48, "pistolaD", { dano: 30, hitstun: 22 }), bala(54, "pistolaI", { dano: 30, hitstun: 22 })],
  }),
  // F: torbellino de katanas.
  M1: ataque("M1", {
    nombre: "Torbellino de katanas", cooldown: 300, anim: GIRO, duracion: GIRO.frames, rastreo: 0, armadura: [3, 30],
    avance: [{ desde: 2, hasta: 30, vel: 3 }],
    golpes: [
      golpe(6, 20, corte({ barrido: "katanaD", base: "manoD", radio: 0.5, dano: 34, hitstun: 30, blockstun: 12, empuje: { h: 4, v: 4 }, lanza: true })),
      golpe(12, 28, corte({ barrido: "katanaI", base: "manoI", radio: 0.5, dano: 34, hitstun: 30, blockstun: 12, empuje: { h: 5, v: 5 }, lanza: true })),
    ],
  }),
  // R: fiesta de katanas y balas.
  DEF: ataque("DEF", {
    nombre: "Fiesta de katanas y balas", anim: ULTI, duracion: ULTI.frames, costo: 100, ganancia: 0, definitivo: true, invulnerable: [1, ULTI.frames], rastreo: 60,
    avance: [{ desde: 6, hasta: 40, vel: 5 }],
    golpes: [12, 30, 48, 66, 84].map((f, i) => golpe(f, f + 10, corte({ barrido: i % 2 ? "katanaI" : "katanaD", base: i % 2 ? "manoI" : "manoD", radio: 0.6, dano: 34, hitstun: 50, chip: 0.25, empuje: { h: 0.6, v: 2.5 }, hitstop: 5 })))
      .concat([golpe(150, 162, corte({ barrido: "katanaD", base: "manoD", radio: 0.75, dano: 110, hitstun: 60, blockstun: 24, chip: 0.25, empuje: { h: 10, v: 9 }, lanza: true, derriba: true, hitstop: 14 }))]),
    proyectiles: [100, 106, 112, 118, 124, 130].map((f, i) => bala(f, i % 2 ? "pistolaI" : "pistolaD", { dano: 18, hitstun: 40, chip: 0.25 })),
  }),
  AL1: ataque("AL1", {
    nombre: "Tajo aéreo", anim: K1, aereo: true, duracion: K1.frames,
    golpes: [golpeEn(K1, 0.2, 7, corte({ barrido: "katanaD", base: "manoD", radio: 0.4, dano: 32, hitstun: 24, blockstun: 10, empuje: { h: 0.8, v: 4.5 } }))],
    siguiente: { L: "AL2" }, cancelaEn: ["S", "esquiva", "salto"],
  }),
  AL2: ataque("AL2", {
    nombre: "Doble tajo aéreo", anim: K2, aereo: true, duracion: K2.frames,
    golpes: [golpeEn(K2, 0.24, 7, corte({ barrido: "katanaI", base: "manoI", radio: 0.45, dano: 40, hitstun: 30, blockstun: 12, empuje: { h: 3, v: -7 }, derriba: true, hitstop: 7 }))],
    cancelaEn: ["S", "esquiva"],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Remates propios en la cadena (H), ataques en carrera, contraataques tras esquivar,
// golpes al retroceder (barridos/antiaéreos) y remates aéreos; animaciones de la
// biblioteca 0.9 (mocap CMU retargeteado y originales del proyecto).
const mov = crearMovimientos(B);
Object.assign(ataques, juntar(
  mov("LH2", "giratorio", { nombre: "Katana giratoria", ranura: "e_espada1", vel: 1.3, socket: "manoD", dano: 58, radio: 1.0 }),
  mov("LH3", "lanzador", { nombre: "Tajo ascendente", ranura: "e_espada2", vel: 1.3, socket: "manoD", dano: 58 }),
  mov("CL1", "carrera", { nombre: "Patada en carrera", ranura: "k_frontalD", vel: 1.2, t: 0.5, socket: "pieD", dano: 54 }),
  mov("CH1", "lanzador", { nombre: "Mortal con tajo", ranura: "a_mortalAtras", vel: 1.3, socket: "manoD", dano: 56, avance: [{ desde: 2, hasta: 14, vel: 6 }] }),
  mov("XL1", "contra", { nombre: "Contratajo", ranura: "e_espada3", vel: 1.35, socket: "manoD", dano: 56 }),
  mov("XH1", "fuerte", { nombre: "Rueda y tajo", ranura: "a_rueda", vel: 1.7, socket: "pieD", dano: 54 }),
  mov("BL1", "barrido", { nombre: "Tajo bajo", ranura: "e_espada4", vel: 1.4, socket: "manoD", dano: 46 }),
  mov("BH1", "medio", { nombre: "Provocación con jab", ranura: "p_jab", vel: 1.2, socket: "manoD", dano: 40 }),
));

ataques.L2.siguiente = { ...(ataques.L2.siguiente ?? {}), H: "LH2" };
ataques.L3.siguiente = { ...(ataques.L3.siguiente ?? {}), H: "LH3" };

export default {
  id: "deadpool",
  nombre: "DEADPOOL",
  jugable: true,
  arquetipo: "Katanas · pistolas · caos",
  rol: "Mixto",
  vida: 1850,
  recurso: "municion",
  armaInicial: "katanas",
  regeneracion: { porcentaje: 0.4, max: 0.3, retraso: 150, porFrame: 0.6 },
  modelo: {
    url: "./modelos/roster/deadpool.glb",
    altura: 1.86,
    animaciones: perfilBiblioteca(B),
  },
  // Las armas del juego son mallas propias (katanas y pistolas) ancladas a las manos;
  // los sockets de hoja y cañón se derivan de las manos en el render y aquí se
  // aproximan con el extremo de la mano extendido.
  sockets: {
    huesos: { pistolaD: "^WeaponPoint_\\d+$", pistolaI: "^WeaponPoint_L_\\d+$" },
    // Punta de cada katana (0,93 m desde el hueso de arma, en la dirección de la hoja del rig).
    virtuales: { katanaD: { desde: "^weapon_r_\\d+$", hacia: "^WeaponPoint_end", largo: 0.93 }, katanaI: { desde: "^weapon_l_\\d+$", hacia: "^WeaponPoint_L_end", largo: 0.93 } },
    ocultarMallas: "Weapon_0",
  },
  camara: { altura: 1.8, escalaDistancia: 1.0, distCinematica: 4 },
  estilo: { anticipacion: 1.35, retencion: 2, inclinacionCarrera: 0.15, alabeo: 0.35, aterrizaje: 0.1 },
  apariencia: { cuerpo: "#a3121c", detalle: "#1a1a1a", brillo: "#ffffff", altura: 1.86, hombros: 1.05, masa: 1 },
  hurtbox: { radio: 0.46, alto: 1.86 },
  movilidad: {
    caminar: 4.5, correr: 9.4, aceleracion: 36, friccion: 30, controlAereo: 17,
    salto: 11.5, saltos: 2, gravedad: 27, peso: 1, velCaidaMax: 22,
    esquiva: { vel: 15, frames: 15, invulnerable: [2, 11] },
    dashAereo: { vel: 17, frames: 12, maxPorSalto: 1 },
    vuelo: null,
  },
  asistencia: { boton: "M", nombre: "Torbellino de katanas" },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", U: "DEF" },
    aire: { L: "AL1", H: "H1", S: "S1", U: "DEF" },
    carrera: { L: "CL1", H: "CH1" }, contra: { L: "XL1", H: "XH1" }, atras: { L: "BL1", H: "BH1" },
  },
  habilidades: {
    L: "Katanas: 3 cortes amplios (colisión barrida). Pistolas: disparos alternos (12 balas).",
    H: "Cambio de arma: desenfunda katanas o pistolas.",
    S: "Voltereta ofensiva: corte y patada en el aire.",
    A: "Rodada intangible y doble disparo al salir.",
    M: "Torbellino de katanas con armadura.",
    U: "Fiesta de katanas y balas.",
  },
  seleccion: { rol: "Mixto · katanas y pistolas", estadisticas: { vida: 4, poder: 3, velocidad: 4, alcance: 3, dificultad: 3 }, color: "#ff5b5b" },
  ia: {
    estilo: "mixto", rangoPreferido: [1.2, 2.8], agresividad: 0.9,
    tactica: { distancia: 3.2, presion: [60, 120], acecho: [25, 70], entradas: ["carrera", "dash", "caminar", "habilidad"], salidas: ["esquiva", "lateral", "saltoAtras"], vertical: 0.25 },
    reaccion: 15, probBloqueo: 0.3, probEsquiva: 0.3, probSalto: 0.25,
    combos: [["L", "L", "L"], ["L", "L", "H"], ["L", "L", "L", "H"], ["L", "L", "M"], ["L", "L", "S"]],
    habilidades: [
      // 0.7 · anti-aéreo: herramientas de acercamiento contra rivales que vuelan.
      { boton: "H", rango: [3, 14], prob: 0.6, siArma: "katanas", siRivalVuela: true }, { boton: "L", rango: [2, 14], prob: 0.7, siArma: "pistolas", siRivalVuela: true },
      // Cambia a pistolas solo lejos con katanas, y vuelve a katanas de cerca.
      { boton: "H", rango: [6, 14], prob: 0.12, siArma: "katanas" },
      { boton: "H", rango: [0, 3.5], prob: 0.5, siArma: "pistolas" },
      { boton: "L", rango: [4, 14], prob: 0.4, siArma: "pistolas" },
      { boton: "S", rango: [2, 7], prob: 0.3 },
      { boton: "A", rango: [0, 4], prob: 0.3, siAmenaza: true },
      { boton: "M", rango: [0, 3], prob: 0.4 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
