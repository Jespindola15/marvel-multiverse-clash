import { ataque, duracionSecuencia, golpe, golpeEn, segundosAFrames, ventanaAnim as V } from "./utilidades.js";

// MAGNETO — Dominio magnético. Modelo magneto__marvel_rivals.glb (88 clips; levita:
// no trae caminar/correr y se desplaza flotando con los Fly_*).
//
// Identidad: control del espacio a distancia, proyectiles metálicos guiados con la
// mira, objetos REALES del escenario (bidones, vigas, placas…) que atrae, sostiene,
// lanza y derriba con física propia, campo que absorbe proyectiles, polaridad
// atracción/repulsión y vuelo continuo.

const AT1 = V("103773_Attack01", 0.05, 0.62, 1.15);
const AT2 = V("103773_Attack02", 0.04, 0.6, 1.1);
const AT3 = V("103773_Attack03", 0.12, 0.95, 1.1);
const PROY = V("103721_Projectile", 0.1, 0.85, 1.0);
const MAN_INI = V("103731_Manipulation_Start", 0, 0.38, 1.0);
const MAN_BUCLE = { ...V("103731_Manipulation_Loop", 0, 0.6, 1.0), frames: 30, bucle: true };
const MAN_FIN = V("103731_Manipulation_End", 0, 0.6, 1.0);
const ESCUDO = V("103741_Shield", 0, 1.1, 1.0);
const POLAR = V("103711_Control_One", 0, 1.0, 1.1);
const MELEE = V("103771_MeleeAttack", 0.3, 1.05, 1.0);
const MET_INI = V("103761_Meteorite_Start", 0, 2.0, 1.0);
const MET_BUCLE = { ...V("103761_Meteorite_Loop", 0, 0.8, 1.0), frames: 48, bucle: true };
const MET_FIN = V("103761_Meteorite_Release", 0, 1.0, 1.0);

const fragmento = (props) => golpe(0, 0, { dano: 22, hitstun: 20, blockstun: 9, empuje: { h: 1.6, v: 0.5 }, hitstop: 4, chip: 0.15, clase: "metal", ...props });
const lanzaFrag = (frame, abanico, extra = {}) => ({ frame, abanico, velocidad: 30, vida: 42, radio: 0.32, alto: 1.75, adelante: 0.9, tipo: "metal", guiado: 0.07, golpe: fragmento(), ...extra });
const fCast = (anim, t) => segundosAFrames(t - anim.desde, anim.velocidad);

const formar = MAN_INI.frames;                       // núcleo formado
const finCarga = MAN_INI.frames + MAN_BUCLE.frames;  // ventana de carga (mantener clic derecho)
const lanzar = finCarga + fCast(PROY, 0.37);
const releaseDef = MET_INI.frames + MET_BUCLE.frames + segundosAFrames(0.12);

const ataques = {
  L1: ataque("L1", {
    nombre: "Fragmentos de metal", anim: AT1, duracion: AT1.frames, movil: 0.6, rastreo: 4,
    proyectiles: [lanzaFrag(fCast(AT1, 0.22), -0.1), lanzaFrag(fCast(AT1, 0.22), 0), lanzaFrag(fCast(AT1, 0.22), 0.1)],
    siguiente: { L: "L2", H: "H1" }, cadenaLibre: fCast(AT1, 0.3), cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L2: ataque("L2", {
    nombre: "Lluvia de esquirlas", anim: AT2, duracion: AT2.frames, movil: 0.6, rastreo: 4,
    proyectiles: [lanzaFrag(fCast(AT2, 0.2), -0.06, { lateral: 0.3 }), lanzaFrag(fCast(AT2, 0.2), 0.06, { lateral: -0.3 })],
    siguiente: { L: "L3", H: "H1" }, cadenaLibre: fCast(AT2, 0.28), cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  L3: ataque("L3", {
    nombre: "Lanza de acero", anim: AT3, duracion: AT3.frames, movil: 0.4, rastreo: 6,
    proyectiles: [lanzaFrag(fCast(AT3, 0.36), 0, { velocidad: 36, radio: 0.45, tipo: "metalPesado", guiado: 0.05, golpe: fragmento({ dano: 55, hitstun: 30, empuje: { h: 7, v: 3 }, hitstop: 8 }) })],
    siguiente: { L: "L4" }, cadenaLibre: fCast(AT3, 0.5), cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  // RMB: forma un núcleo de metal (mantener para cargarlo) y lo arroja. Si ya sostiene
  // objetos del escenario (Q), arroja el más pesado.
  H1: ataque("H1", {
    nombre: "Núcleo forjado", cooldown: 90, costoRecurso: 18, anim: [MAN_INI, MAN_BUCLE, PROY], duracion: lanzar + 18, movil: 0.35, rastreo: lanzar,
    alternativa: { si: "tieneObjetos", ataque: "H1_LANZAR" },
    carga: { desde: finCarga - 2, frames: 70 },
    acciones: [
      { frame: formar, tipo: "formarPieza" },
      { desde: formar + 1, hasta: lanzar - 1, tipo: "sostenerPieza" },
      { frame: lanzar, tipo: "lanzarPieza", vel: 27 },
    ],
    cancelaEn: ["S", "A", "M", "U"],
  }),
  H1_LANZAR: ataque("H1_LANZAR", {
    nombre: "Arrojar objeto", cooldown: 50, anim: PROY, duracion: PROY.frames, movil: 0.4, rastreo: 12,
    acciones: [{ frame: fCast(PROY, 0.37), tipo: "lanzarPieza", vel: 30 }],
    cancelaEn: ["L", "S", "A", "M", "U", "esquiva"],
  }),
  // E con objetos: muro de chatarra perpendicular a la mira. Bloquea paso, proyectiles y
  // haces; los rivales que estén delante salen despedidos al brotar.
  A1_MURO: ataque("A1_MURO", {
    nombre: "Muro de chatarra", cooldown: 420, costoRecurso: 18, anim: ESCUDO, duracion: ESCUDO.frames, rastreo: 6,
    acciones: [{ frame: 8, tipo: "muroChatarra", clase: "chatarra", patron: "linea", adelante: 2.6, separacion: 1.1, r: 0.62, h: 2.5, subir: 9, hp: 190, vida: 720,
      golpe: golpe(0, 0, { dano: 30, hitstun: 26, empuje: { h: 9, v: 4 }, hitstop: 6, clase: "magnetica" }) }],
    cancelaEn: ["L", "H", "S", "esquiva"],
  }),
  // Q: atracción magnética de hasta 3 objetos metálicos (quedan orbitando).
  S1: ataque("S1", {
    nombre: "Atracción magnética", cooldown: 360, costoRecurso: 22, anim: [MAN_INI, MAN_FIN], duracion: MAN_INI.frames + MAN_FIN.frames, movil: 0.5, rastreo: 0,
    acciones: [{ frame: 10, tipo: "magnetoAtraer", radio: 17, max: 3 }],
    cancelaEn: ["H", "L", "esquiva"],
  }),
  // E: campo magnético: absorbe proyectiles (recarga magnetismo), reduce el daño y repele.
  A1: ataque("A1", {
    nombre: "Campo magnético", cooldown: 600, costoRecurso: 28, anim: ESCUDO, duracion: ESCUDO.frames, rastreo: 0,
    // 0.7: con objetos bajo control, E los funde en un muro de chatarra (cobertura real).
    alternativa: { si: "tieneObjetos", ataque: "A1_MURO" },
    acciones: [
      { frame: 6, tipo: "efecto", efecto: "campo", frames: 300 },
      { frame: 8, tipo: "onda", clase: "magnetica", radioMax: 3.4, frames: 8, alto: 3, golpe: golpe(0, 0, { dano: 20, hitstun: 18, empuje: { h: 8, v: 2 }, hitstop: 5, clase: "magnetica" }) },
    ],
    cancelaEn: ["L", "H", "S", "M", "U", "esquiva"],
  }),
  // F: pulso de polaridad (atrae o repele al rival y al metal) y cambia de polo.
  M1: ataque("M1", {
    nombre: "Inversión de polaridad", cooldown: 300, costoRecurso: 14, anim: POLAR, duracion: POLAR.frames, rastreo: 0,
    acciones: [{ frame: 12, tipo: "polaridad", radio: 10,
      golpeAtraer: golpe(0, 0, { dano: 25, hitstun: 32, blockstun: 12, empuje: { h: 0, v: 1.5 }, hitstop: 6, clase: "magnetica" }),
      golpeRepeler: golpe(0, 0, { dano: 45, hitstun: 30, blockstun: 16, empuje: { h: 12, v: 5 }, lanza: true, hitstop: 9, desgasteGuardia: 30, clase: "magnetica" }) }],
    cancelaEn: ["L", "H", "S", "U", "esquiva"],
  }),
  G1: ataque("G1", {
    nombre: "Repulsión cercana", cooldown: 240, anim: MELEE, duracion: MELEE.frames, rastreo: 8,
    golpes: [golpeEn(MELEE, 0.57, 4, { adelante: 1.1, alto: 1.3, radio: 1.2, dano: 50, hitstun: 28, blockstun: 14, empuje: { h: 10, v: 3 }, hitstop: 8, desgasteGuardia: 25, clase: "magnetica" })],
    cancelaEn: ["H", "S", "A", "M", "U", "esquiva"],
  }),
  // R: eleva todo el metal (más vigas arrancadas), forma una estructura flotante sobre
  // la zona marcada y la deja caer.
  DEF: ataque("DEF", {
    nombre: "Juicio de hierro", anim: [MET_INI, MET_BUCLE, MET_FIN], duracion: duracionSecuencia([MET_INI, MET_BUCLE, MET_FIN]), costo: 100, ganancia: 0, definitivo: true,
    invulnerable: [1, 70], rastreo: 0,
    acciones: [
      { frame: 22, tipo: "estructura", alcance: 20, vigasExtra: 5, radio: 4.8, retardo: releaseDef - 22 + 16,
        golpe: golpe(0, 0, { dano: 300, hitstun: 60, blockstun: 30, chip: 0.3, empuje: { h: 8, v: 11 }, lanza: true, derriba: true, hitstop: 16, desgasteGuardia: 80, clase: "magnetica" }) },
      { frame: releaseDef, tipo: "derribarEstructura" },
    ],
  }),
};

// ---------------------------------------------------------------- 0.9 · repertorio ampliado
// Gestos magnéticos con ambas manos (originales del proyecto, tai chi CMU y clips del
// modelo): torbellino de esquirlas que orbita antes de salir, aplastamiento descendente,
// empuje de repulsión a corta distancia tras esquivar (sale de la presión), retirada
// disparando, elevación que levanta al rival y ráfaga en carrera de vuelo.
const R09 = (clip, desde, hasta, vel = 1) => V(clip, desde, hasta, vel);
Object.assign(ataques, {
  L4: ataque("L4", {
    nombre: "Torbellino de esquirlas", anim: V("MMC_gestoOrbita", 0, 1.4, 1.15), duracion: segundosAFrames(1.4, 1.15), movil: 0.5, rastreo: 8,
    proyectiles: [0, 1, 2, 3, 4].map((i) => lanzaFrag(30 + i * 6, (i - 2) * 0.09, { lateral: (i % 2 ? 0.4 : -0.4), guiado: 0.09 })),
    siguiente: { H: "LH4" }, cadenaLibre: 50, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  LH4: ataque("LH4", {
    nombre: "Aplastamiento magnético", anim: V("MMC_gestoAplastar", 0, 0.9, 1.0), duracion: segundosAFrames(0.9), movil: 0.2, rastreo: 20,
    proyectiles: [lanzaFrag(27, 0, { velocidad: 26, radio: 0.6, desdeArriba: true, altura: 5, guiado: 0, vida: 40, tipo: "metalPesado", golpe: fragmento({ dano: 70, hitstun: 40, empuje: { h: 2, v: -10 }, derriba: true, hitstop: 9 }) })],
    cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  CL1: ataque("CL1", {
    nombre: "Estela de acero", anim: R09("103711_Control_Two", 0, 1.3, 1.2), duracion: segundosAFrames(1.3, 1.2), movil: 0.9, rastreo: 6,
    proyectiles: [lanzaFrag(16, -0.05, { velocidad: 34 }), lanzaFrag(22, 0.05, { velocidad: 34 }), lanzaFrag(28, 0, { velocidad: 38, radio: 0.4, golpe: fragmento({ dano: 35, empuje: { h: 4, v: 1 } }) })],
    siguiente: { L: "L3" }, cadenaLibre: 34, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  XL1: ataque("XL1", {
    nombre: "Repulsión", anim: V("MMC_gestoEmpuje", 0, 0.8, 1.1), duracion: segundosAFrames(0.8, 1.1), invulnerable: [1, 8], rastreo: 6,
    acciones: [{ frame: 17, tipo: "onda", clase: "magnetica", radioMax: 4.5, radioInicial: 0.8, frames: 10, cono: 0.9, alto: 2.4, adelante: 0.6, altura: 1.2, grosor: 1.2, rompe: 20,
      golpe: golpe(0, 0, { dano: 45, hitstun: 30, blockstun: 14, empuje: { h: 11, v: 4 }, hitstop: 7, clase: "magnetica" }) }],
    cancelaEn: ["L", "S", "A", "M", "U", "esquiva"],
  }),
  BL1: ataque("BL1", {
    nombre: "Retirada magnética", anim: R09("103711_Control_Three", 0, 1.2, 1.25), duracion: segundosAFrames(1.2, 1.25), movil: 1.0, rastreo: 4,
    proyectiles: [lanzaFrag(14, -0.14), lanzaFrag(18, 0.14), lanzaFrag(24, 0)],
    cadenaLibre: 30, siguiente: { L: "L2" }, cancelaEn: ["S", "A", "M", "U", "esquiva"],
  }),
  BH1: ataque("BH1", {
    nombre: "Elevación", anim: V("MMC_gestoElevar", 0, 1.0, 1.0), duracion: segundosAFrames(1.0), rastreo: 24,
    proyectiles: [lanzaFrag(24, 0, { velocidad: 14, radio: 0.75, desdeAbajo: true, guiado: 0, vida: 24, tipo: "metalPesado", golpe: fragmento({ dano: 50, hitstun: 44, empuje: { h: 0.5, v: 13 }, lanza: true, hitstop: 8 }) })],
    cancelaEn: ["L", "S", "A", "M", "U", "esquiva"],
  }),
});

export default {
  id: "magneto",
  nombre: "MAGNETO",
  jugable: true,
  arquetipo: "Control · distancia · vuelo",
  rol: "Controlador",
  vida: 1800,
  recurso: "magnetismo",
  modelo: {
    url: "./modelos/magneto.glb",
    urlCompleto: "./modelos/magneto-completo.glb",
    escala: 0.86, rotacionY: 0,
    altura: 1.96,
    animaciones: {
      idle: "Idle_C",
      // Magneto se desplaza levitando: su "caminar" son los Fly_* direccionales.
      caminar: { F: "Fly_F_C", B: "Fly_B_C", LF: "Fly_FL_C", RF: "Fly_FR_C", LB: "Fly_BL_C", RB: "Fly_BR_C", L: "Fly_L_C", R: "Fly_R_C" },
      correr: { F: "Fly_F_C", B: "Fly_B_C", LF: "Fly_FL_C", RF: "Fly_FR_C", LB: "Fly_BL_C", RB: "Fly_BR_C", L: "Fly_L_C", R: "Fly_R_C" },
      vuelo: { F: "Fly_F_C", B: "Fly_B_C", LF: "Fly_FL_C", RF: "Fly_FR_C", LB: "Fly_BL_C", RB: "Fly_BR_C", L: "Fly_L_C", R: "Fly_R_C" },
      vueloQuieto: { clip: "Idle_C", bucle: true }, vueloSubir: { clip: "Fly_U_C", bucle: true },
      saltoInicio: "Jump_Start_C", caida: { clip: "Jump_Falling_C", bucle: true }, aterrizaje: { clip: "Jump_Land_C", hasta: 0.6 },
      esquiva: { L: { clip: "Fly_L_C", hasta: 0.5 }, R: { clip: "Fly_R_C", hasta: 0.5 } },
      esquivaFin: { L: { clip: "Fly_L_C", desde: 0.5 }, R: { clip: "Fly_R_C", desde: 0.5 } },
      dashAereo: { clip: "Fly_F_C", bucle: true },
      bloqueo: { clip: "Repulse_Loop", bucle: true },
      golpeLigero: "Idle_C",
      golpeFuerte: { clip: "Repulse_End" },
      lanzado: { clip: "KnockOut_Float", bucle: true },
      agarrado: { clip: "KnockOut_Float", bucle: true },
      derribado: { clip: "SmashLieDown" },
      levantarse: { clip: "SmashRecover", desde: 0.6, hasta: 1.7 },
      aturdido: { clip: "Giddiness", bucle: true },
      ko: { clip: "Dead_B", enSitio: true },
      victoria: { clip: "Emote_10370012010", bucle: true },
      recuperacionAerea: "Jump_Start_C",
    },
  },
  camara: { altura: 1.75, escalaDistancia: 1.05, distCinematica: 4.4 },
  capa: { huesos: "^([LRM]_Coat(?:_[AB])?)_fk_(\\d+)", cadena: 1, indice: 2, rigidez: 0.09, amortiguacion: 0.86, intensidad: 0.22 },
  estilo: { anticipacion: 1.4, retencion: 2, inclinacionVuelo: 0.3, alabeo: 0.25, inclinacionCarrera: 0.06, aterrizaje: 0.05,
    brazosVuelo: { D: [0.35, -0.6, -0.55], I: [0.35, -0.6, 0.55], peso: 0.35 } },
  apariencia: { cuerpo: "#7a1f2b", detalle: "#5b2a7a", brillo: "#dfe8ff", altura: 2.0, hombros: 1.05, masa: 1.0 },
  hurtbox: { radio: 0.45, alto: 2.0 },
  movilidad: {
    caminar: 4.4, correr: 7.6, aceleracion: 24, friccion: 20, controlAereo: 14,
    salto: 9.2, saltos: 1, gravedad: 22, peso: 1.0, velCaidaMax: 16,
    esquiva: { vel: 13, frames: 16, invulnerable: [2, 10] },
    dashAereo: { vel: 15, frames: 14, maxPorSalto: 2, invulnerable: [2, 8] },
    // Vuelo continuo: segundo salto en el aire para despegar; Espacio sube, Ctrl baja,
    // Shift acelera (mantener) o esquiva en el aire.
    vuelo: { modo: "levitacion", combustible: 720, recargaSuelo: 3, velSubida: 5, velBajada: 6.5, velHorizontal: 7.2, multAceleracion: 1.45, aceleracion: 16, alturaMax: 12, controlAereoExtra: 0 },
  },
  asistencia: { boton: "L", nombre: "Fragmentos de metal", aereo: true },
  inicio: {
    suelo: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    aire: { L: "L1", H: "H1", S: "S1", A: "A1", M: "M1", G: "G1", U: "DEF" },
    carrera: { L: "CL1" }, contra: { L: "XL1", H: "XL1" }, atras: { L: "BL1", H: "BH1" }, descenso: { L: "LH4" },
  },
  habilidades: {
    L: "Fragmentos guiados (cadena de 4 con torbellino y aplastamiento); volando rápido, estela de acero; tras esquivar, repulsión; retrocediendo, retirada disparando; atrás + H, elevación.",
    H: "Forma un núcleo de metal (mantener para cargar) y lo arroja; si sostiene objetos, arroja uno.",
    S: "Atrae hasta 3 objetos metálicos del escenario; quedan orbitando.",
    A: "Campo magnético (con objetos: muro de chatarra): absorbe proyectiles, reduce el daño y repele.",
    M: "Pulso de polaridad: atrae o repele al rival y al metal (alterna).",
    U: "Juicio de hierro: estructura metálica flotante que cae sobre la zona marcada.",
  },
  seleccion: { rol: "Controlador · distancia y vuelo", estadisticas: { vida: 3, poder: 4, velocidad: 3, alcance: 5, dificultad: 4 }, color: "#c792ff" },
  ia: {
    estilo: "magnetico", rangoPreferido: [6, 11], agresividad: 0.7,
    reaccion: 14, probBloqueo: 0.3, probEsquiva: 0.35, probSalto: 0.3,
    combos: [["L", "L", "L", "L", "H"], ["L", "L", "H"], ["L", "L", "L"]],
    habilidades: [
      { boton: "S", rango: [0, 30], prob: 0.4, siSinObjetos: true },
      { boton: "H", rango: [3, 18], prob: 0.5 },
      { boton: "A", rango: [0, 5], prob: 0.5, siAmenaza: true },
      // 0.7: con metal bajo control levanta un muro de chatarra entre él y el rival.
      { boton: "A", rango: [4, 14], prob: 0.25, siObjetos: true },
      { boton: "M", rango: [0, 9], prob: 0.35 },
      { boton: "G", rango: [0, 2.2], prob: 0.7 },
    ],
  },
  ataques,
};

export { clipsUsados } from "./utilidades.js";
