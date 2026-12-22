import { ataque, golpeEn } from "./utilidades.js";
import { clipRanura } from "./perfilBiblioteca.js";
import { ventanaAnim } from "./utilidades.js";

// 0.9 · Fábrica compacta de movimientos de combate. Cada movimiento sale de una ranura
// de la biblioteca (mocap, original o clip del modelo) y de un TIPO que fija su función
// en el combate (frame data, empuje, lanzamiento, derribo, avance). Los instantes de
// impacto se declaran aproximados: ajustarImpactos (roster.js) los mueve al pico de
// extensión del hueso dentro de la ventana, así el golpe coincide con lo que se ve.
//
// Tipos:
//  ligero    golpe rápido de cadena (empuja poco, el atacante acompaña)
//  medio     golpe de cadena con más alcance y empuje
//  fuerte    remate que aleja al rival varios metros (cambia la posición de ambos)
//  lanzador  levanta al rival (persecución aérea con salto)
//  ascendente antiaéreo: golpe alto que levanta
//  barrido   golpe bajo que derriba
//  giratorio golpe circular que alcanza alrededor
//  carrera   ataque en carrera con gran avance
//  contra    contraataque tras esquiva (intangible al empezar)
//  aereo     golpe en el aire
//  remate    golpe aéreo descendente que estrella al rival contra el suelo
export const TIPOS = {
  ligero: { dano: 36, hitstun: 19, blockstun: 11, empuje: { h: 2.6, v: 0 }, hitstop: 4, radio: 0.5, avance: 3.6, movil: 0.3, desgaste: 10 },
  medio: { dano: 50, hitstun: 22, blockstun: 13, empuje: { h: 3.4, v: 0 }, hitstop: 6, radio: 0.56, avance: 4.6, movil: 0.25, desgaste: 14 },
  fuerte: { dano: 70, hitstun: 34, blockstun: 16, empuje: { h: 8.5, v: 2.5 }, hitstop: 8, radio: 0.62, avance: 5.2, movil: 0, desgaste: 24 },
  lanzador: { dano: 58, hitstun: 42, blockstun: 14, empuje: { h: 1, v: 12 }, lanza: true, hitstop: 8, radio: 0.62, avance: 4, movil: 0, desgaste: 18 },
  ascendente: { dano: 55, hitstun: 40, blockstun: 13, empuje: { h: 1.5, v: 11 }, lanza: true, hitstop: 7, radio: 0.7, avance: 2.5, movil: 0, desgaste: 14, alto: 1.9 },
  barrido: { dano: 48, hitstun: 40, blockstun: 12, empuje: { h: 2.2, v: 4.5 }, derriba: true, hitstop: 6, radio: 0.72, avance: 3, movil: 0, desgaste: 14, alto: 0.35 },
  giratorio: { dano: 54, hitstun: 26, blockstun: 13, empuje: { h: 5, v: 1.5 }, hitstop: 6, radio: 0.9, avance: 2, movil: 0, desgaste: 16 },
  carrera: { dano: 56, hitstun: 30, blockstun: 14, empuje: { h: 6.5, v: 3 }, hitstop: 7, radio: 0.68, avance: 9.5, movil: 0, desgaste: 18 },
  contra: { dano: 54, hitstun: 30, blockstun: 12, empuje: { h: 4.5, v: 5 }, hitstop: 6, radio: 0.62, avance: 5, movil: 0, desgaste: 14, invulnerable: 8 },
  aereo: { dano: 40, hitstun: 26, blockstun: 10, empuje: { h: 1, v: 5 }, hitstop: 5, radio: 0.6, avance: 0, movil: 0, desgaste: 10, aereo: true },
  remate: { dano: 64, hitstun: 36, blockstun: 14, empuje: { h: 2.5, v: -16 }, derriba: true, hitstop: 9, radio: 0.7, avance: 0, movil: 0, desgaste: 20, aereo: true },
};

// crearMovimientos(biblioteca) → mov(id, tipo, spec)
//   spec: { nombre, ranura | clip, desde = 0, hasta, vel = 1, t: instante(s) o [instantes],
//           socket = "manoD", dano, empuje, radio, siguiente, cancelaEn, avance: [{desde,hasta,vel}],
//           golpe: props extra para cada golpe, ...props extra del ataque }
export function crearMovimientos(bib) {
  return function mov(id, tipo, spec) {
    const T = TIPOS[tipo];
    if (!T) throw new Error(`tipo de movimiento desconocido: ${tipo}`);
    const vel = spec.vel ?? 1;
    const anim = spec.anim ?? (spec.clip ? ventanaAnim(spec.clip, spec.desde ?? 0, spec.hasta, vel) : clipRanura(bib, spec.ranura, spec.desde ?? 0, spec.hasta, vel));
    const instantes = Array.isArray(spec.t) ? spec.t : [spec.t ?? (anim.desde + (anim.hasta - anim.desde) * 0.45)];
    const n = instantes.length;
    const golpes = instantes.map((ti, i) => {
      const ultimo = i === n - 1;
      const props = {
        socket: Array.isArray(spec.socket) ? spec.socket[i % spec.socket.length] : (spec.socket ?? "manoD"),
        extension: spec.extension ?? 0.2,
        radio: spec.radio ?? T.radio,
        dano: Math.round((spec.dano ?? T.dano) * (n > 1 ? (ultimo ? 0.5 : 0.5 / (n - 1)) * (n > 2 ? 1.15 : 1) : 1)),
        hitstun: ultimo ? (spec.hitstun ?? T.hitstun) : 20,
        blockstun: ultimo ? T.blockstun : 10,
        empuje: ultimo ? (spec.empuje ?? T.empuje) : { h: 1.2, v: 0 },
        hitstop: ultimo ? (spec.hitstop ?? T.hitstop) : 3,
        lanza: ultimo && !!(spec.lanza ?? T.lanza),
        derriba: ultimo && !!(spec.derriba ?? T.derriba),
        desgasteGuardia: ultimo ? T.desgaste : 6,
        ...(T.alto && !spec.socket ? { alto: T.alto } : {}),
        ...(spec.golpe ?? {}),
      };
      if (n > 1 && !ultimo) props.sinEmpujeMin = true;
      return golpeEn(anim, ti, spec.activos ?? (tipo === "giratorio" ? 6 : 4), props);
    });
    const dur = anim.frames;
    const primero = Math.max(2, golpes[0].desde);
    const avance = spec.avance ?? (T.avance > 0 ? [{ desde: Math.max(1, Math.round(primero * 0.25)), hasta: Math.max(2, primero + (tipo === "carrera" ? 2 : 0)), vel: T.avance }] : []);
    const props = {
      nombre: spec.nombre ?? id, anim, duracion: spec.duracion ?? dur, movil: spec.movil ?? T.movil, avance, golpes,
      siguiente: spec.siguiente ?? {}, cancelaEn: spec.cancelaEn ?? defaultsCancel(tipo),
      tipoMovimiento: tipo,
      // Varios golpes en un mismo clip: sin curva de ritmo (la curva se centra en un solo
      // impacto y desplazaría los demás respecto de lo que se ve).
      ...(n > 1 ? { sinRitmo: true } : {}),
    };
    if (T.aereo) { props.aereo = true; props.gravedadAerea = spec.gravedadAerea ?? (tipo === "remate" ? 1.6 : 0.25); }
    if (T.invulnerable) props.invulnerable = [1, T.invulnerable];
    for (const [k, v] of Object.entries(spec)) if (!["nombre", "ranura", "clip", "desde", "hasta", "vel", "t", "socket", "dano", "empuje", "radio", "siguiente", "cancelaEn", "avance", "golpe", "hitstun", "hitstop", "lanza", "derriba", "activos", "extension", "anim", "movil", "duracion", "gravedadAerea"].includes(k)) props[k] = v;
    return ataque(id, props);
  };
}

function defaultsCancel(tipo) {
  switch (tipo) {
    case "ligero": case "medio": return ["S", "A", "M", "U", "G", "esquiva"];
    case "lanzador": case "ascendente": return ["salto", "S", "U"];
    case "aereo": return ["S", "esquiva", "salto"];
    default: return ["S", "U", "esquiva"];
  }
}

// Conjunto de ataques → objeto { id: ataque }.
export const juntar = (...lista) => Object.fromEntries(lista.flat().map((a) => [a.id, a]));
