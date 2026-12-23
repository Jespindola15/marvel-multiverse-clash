// Objetos dinámicos del escenario (0.5): bidones, vigas, placas, tanques y cajas.
// Cada objeto declara propiedades físicas y de juego:
//   metallic (metalico)      lo afectan las fuerzas magnéticas
//   magnetic (magnetico)     Magneto puede tomar el control
//   mass (masa, kg)          inercia: acelera menos y golpea más fuerte
//   destructible             se rompe al perder su resistencia (hp)
//   throwable (lanzable)     se puede arrojar como proyectil
// La física es propia, determinista y a paso fijo (60 Hz): gravedad, rebote con
// restitución, fricción, rotación con velocidad angular, colisión contra los
// volúmenes del escenario, contra otros objetos y contra los luchadores. Un objeto
// rápido lanzado por un equipo golpea a los luchadores del otro equipo.

import { DT } from "../motor/constantes.js";
import { copiar } from "../motor/vec.js";
import { alturaEn, alturaSuelo, baseDe, distanciaBorde, normalFuera } from "../fisicas/fisica.js";
import { danarEscena } from "./destruccion.js";
import { hurtbox, esferaContraCapsula } from "../combate/colisiones.js";
import { golpe } from "../../datos/personajes/utilidades.js";

const GRAVEDAD = 22;
const VEL_PELIGRO = 7.5;            // m/s a partir de la cual un objeto lanzado hace daño
const FRAMES_REAPARICION = 600;     // un objeto destruido reaparece a los 10 s

// Catálogo de tipos: forma de colisión (esfera de radio r), tamaño visual y propiedades.
export const TIPOS_OBJETO = {
  bidon: { nombre: "Bidón metálico", radio: 0.42, alto: 0.92, masa: 28, metalico: true, magnetico: true, destructible: true, lanzable: true, hp: 140, danoBase: 50 },
  viga: { nombre: "Viga de acero", radio: 0.38, largo: 3.0, alto: 0.32, masa: 140, metalico: true, magnetico: true, destructible: false, lanzable: true, hp: 999, danoBase: 85 },
  placa: { nombre: "Placa de chapa", radio: 0.5, largo: 1.6, alto: 0.08, masa: 35, metalico: true, magnetico: true, destructible: true, lanzable: true, hp: 110, danoBase: 45 },
  tanqueGas: { nombre: "Tanque de gas", radio: 0.45, alto: 1.25, masa: 60, metalico: true, magnetico: true, destructible: true, lanzable: true, hp: 90, danoBase: 60, explota: true },
  caja: { nombre: "Caja de madera", radio: 0.5, alto: 0.9, masa: 30, metalico: false, magnetico: false, destructible: true, lanzable: true, hp: 70, danoBase: 40, inflamable: true },
  // 0.6: barrera de hormigón (cobertura destructible, pesada, no magnética) y tubo de acero.
  barrera: { nombre: "Barrera de hormigón", radio: 0.62, largo: 2.0, alto: 0.85, masa: 240, metalico: false, magnetico: false, destructible: true, lanzable: true, hp: 230, danoBase: 90 },
  tubo: { nombre: "Tubo de acero", radio: 0.3, largo: 2.4, alto: 0.3, masa: 45, metalico: true, magnetico: true, destructible: false, lanzable: true, hp: 999, danoBase: 55 },
  // 0.7: losa de hormigón arrancada del techo por Hulk (pesada, rompe barreras y estructuras).
  losa: { nombre: "Losa de hormigón", radio: 0.75, largo: 1.7, alto: 0.35, masa: 210, metalico: false, magnetico: false, destructible: true, lanzable: true, hp: 150, danoBase: 100, temporal: 1500 },
  // 0.11: generador (maquinaria pesada magnética) y escombros de la destrucción del escenario.
  generador: { nombre: "Generador portátil", radio: 0.62, alto: 0.9, masa: 120, metalico: true, magnetico: true, destructible: true, lanzable: true, hp: 260, danoBase: 80, explota: true },
  cascote: { nombre: "Cascote de mampostería", radio: 0.5, alto: 0.6, masa: 85, metalico: false, magnetico: false, destructible: true, lanzable: true, hp: 70, danoBase: 60, escombro: true },
  chatarra: { nombre: "Chatarra estructural", radio: 0.45, largo: 1.4, alto: 0.3, masa: 55, metalico: true, magnetico: true, destructible: false, lanzable: true, hp: 999, danoBase: 55, escombro: true },
  tablon: { nombre: "Tablones", radio: 0.4, largo: 1.8, alto: 0.2, masa: 22, metalico: false, magnetico: false, destructible: true, lanzable: true, hp: 45, danoBase: 30, inflamable: true, escombro: true },
  nucleo: { nombre: "Núcleo de metal forjado", radio: 0.55, alto: 1.1, masa: 90, metalico: true, magnetico: true, destructible: false, lanzable: true, hp: 999, danoBase: 70, temporal: 420 },
};

export function crearObjeto(def, id, extra = {}) {
  const t = TIPOS_OBJETO[def.tipo];
  return {
    id, tipo: def.tipo,
    pos: { x: def.x, y: def.y ?? 0, z: def.z }, posPrevia: { x: def.x, y: def.y ?? 0, z: def.z },
    vel: { x: 0, y: 0, z: 0 },
    rot: { x: 0, y: def.rotY ?? 0, z: 0 }, rotPrevia: { x: 0, y: def.rotY ?? 0, z: 0 },
    velAng: { x: 0, y: 0, z: 0 },
    radio: t.radio, masa: t.masa, metalico: t.metalico, magnetico: t.magnetico,
    destructible: t.destructible, lanzable: t.lanzable, hp: t.hp, hpMax: t.hp,
    estado: "reposo",           // reposo | libre | controlado | lanzado | destruido
    controlador: null, ranura: 0, objetivo: null,
    equipo: null, duenio: null, golpeados: [],
    temporal: t.temporal ?? 0, reaparece: 0, origen: { ...def },
    ...extra,
  };
}

export function crearObjetos(defs = []) {
  return defs.map((d, i) => crearObjeto(d, `${d.tipo}-${i + 1}`));
}

const tipo = (o) => TIPOS_OBJETO[o.tipo];
const vivo = (o) => o.estado !== "destruido";

// ------------------------------------------------------------------ control
export function tomarControl(o, l, ranura, objetivo = null) {
  o.estado = "controlado"; o.controlador = l.id; o.ranura = ranura; o.objetivo = objetivo;
  o.equipo = l.equipo; o.duenio = l.id; o.golpeados = [];
}

export function soltar(o) {
  if (o.estado === "controlado") o.estado = "libre";
  o.controlador = null; o.objetivo = null;
}

export function lanzarObjeto(o, l, dir, vel) {
  o.estado = "lanzado"; o.controlador = null; o.objetivo = null;
  o.equipo = l.equipo; o.duenio = l.id; o.golpeados = [];
  o.vel = { x: dir.x * vel, y: dir.y * vel, z: dir.z * vel };
  const signo = o.id.charCodeAt(o.id.length - 1) % 2 ? 1 : -1; // determinista (sin Math.random)
  o.velAng = { x: 8 * signo, y: 3, z: 5 * -signo };
}

// Impulso instantáneo (golpes, ondas, repulsión). Los objetos pesados se mueven menos.
export function impulsar(o, ix, iy, iz, equipo = null, duenio = null) {
  if (!vivo(o)) return;
  const k = 40 / Math.max(10, o.masa);
  o.vel.x += ix * k; o.vel.y += iy * k; o.vel.z += iz * k;
  if (o.estado === "reposo") o.estado = "libre";
  o.velAng.x += (iz * k) * 0.8; o.velAng.z -= (ix * k) * 0.8;
  if (equipo !== null && Math.hypot(o.vel.x, o.vel.y, o.vel.z) > VEL_PELIGRO) { o.estado = "lanzado"; o.equipo = equipo; o.duenio = duenio; o.golpeados = []; }
}

export function danarObjeto(sim, o, cantidad, punto = null) {
  if (!o.destructible || !vivo(o)) return false;
  o.hp -= cantidad;
  if (o.hp > 0) return false;
  o.estado = "destruido"; o.reaparece = tipo(o).temporal || tipo(o).escombro ? 0 : FRAMES_REAPARICION;
  o.controlador = null;
  sim.emitir({ tipo: "objetoDestruido", objeto: o.id, clase: o.tipo, punto: copiar(punto ?? o.pos), madera: !o.metalico });
  if (tipo(o).explota) sim.crearOnda?.({ centro: copiar(o.pos), radioMax: 3.2, frames: 14, equipo: -1, duenio: null, golpe: golpe(0, 0, { dano: 60, hitstun: 30, empuje: { h: 7, v: 6 }, lanza: true, hitstop: 8 }), clase: "explosion" });
  return true;
}

// ------------------------------------------------------------------ paso físico
export function actualizarObjetos(sim) {
  const { escenario } = sim;
  for (const o of sim.objetos) {
    o.posPrevia = copiar(o.pos); o.rotPrevia = copiar(o.rot);
    if (o.estado === "destruido") {
      if (o.reaparece > 0 && --o.reaparece === 0) Object.assign(o, crearObjeto(o.origen, o.id));
      continue;
    }
    if (o.temporal > 0 && --o.temporal === 0) { o.estado = "destruido"; o.reaparece = 0; sim.emitir({ tipo: "objetoDisuelto", objeto: o.id, punto: copiar(o.pos) }); continue; }

    if (o.estado === "controlado") {
      const l = sim.luchador(o.controlador);
      if (!l || l.hp <= 0) { soltar(o); continue; }
      const obj = o.objetivo ?? ranuraOrbita(l, o, sim.frame);
      // Muelle crítico-amortiguado hacia el objetivo; los pesados responden más lento.
      const k = 90 / Math.pow(o.masa / 30, 0.45), c = 2 * Math.sqrt(k) * 0.9;
      for (const ax of ["x", "y", "z"]) o.vel[ax] += (k * (obj[ax] - o.pos[ax]) - c * o.vel[ax]) * DT;
      o.velAng.x += (0.6 - o.velAng.x) * 0.05; o.velAng.y += (1.2 - o.velAng.y) * 0.05; o.velAng.z *= 0.95;
    } else if (o.estado !== "reposo") {
      o.vel.y -= GRAVEDAD * DT;
    }
    if (o.estado === "reposo") continue;

    o.pos.x += o.vel.x * DT; o.pos.y += o.vel.y * DT; o.pos.z += o.vel.z * DT;
    o.rot.x += o.velAng.x * DT; o.rot.y += o.velAng.y * DT; o.rot.z += o.velAng.z * DT;

    // Volúmenes del escenario: empujar fuera y rebotar.
    for (const ob of escenario.obstaculos) {
      if (o.pos.y >= alturaEn(ob, o.pos.x, o.pos.z) - 0.05 || o.pos.y + o.radio < baseDe(ob)) continue;
      const d = distanciaBorde(ob, o.pos.x, o.pos.z);
      if (d < o.radio) {
        const n = normalFuera(ob, o.pos.x, o.pos.z);
        o.pos.x += n.x * (o.radio - d); o.pos.z += n.z * (o.radio - d);
        const vn = o.vel.x * n.x + o.vel.z * n.z;
        if (vn < 0) {
          o.vel.x -= 1.4 * vn * n.x; o.vel.z -= 1.4 * vn * n.z; impactoContraEscenario(sim, o, -vn);
          // 0.7: un objeto lanzado contra una estructura de poder la daña según su masa.
          if (ob.estructura != null && -vn > 7) { const e = sim.entidades.find((x) => x.id === ob.estructura); if (e) sim.danarEstructura?.(e, -vn * o.masa * 0.045, o.pos); }
          // 0.11: también rompe muros, vidrios y tablones del escenario.
          if (ob.destructible && -vn > 6) danarEscena(sim, ob, -vn * o.masa * 0.05, o.pos, "objeto", o.duenio);
        }
      }
    }
    // 0.11: caída al vacío entre edificios (los escombros se pierden; el resto reaparece).
    if (escenario.alturaCaida != null && o.pos.y < escenario.alturaCaida) {
      o.estado = "destruido"; o.reaparece = tipo(o).temporal || tipo(o).escombro ? 0 : FRAMES_REAPARICION; o.controlador = null;
      sim.emitir({ tipo: "objetoCae", objeto: o.id, punto: copiar(o.pos) });
      continue;
    }
    const L = escenario.limite;
    if (L) {
      for (const [ax, a, b] of [["x", L.x0, L.x1], ["z", L.z0, L.z1]]) {
        if (o.pos[ax] < a + o.radio) { o.pos[ax] = a + o.radio; if (o.vel[ax] < 0) { impactoContraEscenario(sim, o, -o.vel[ax]); o.vel[ax] *= -0.4; } }
        if (o.pos[ax] > b - o.radio) { o.pos[ax] = b - o.radio; if (o.vel[ax] > 0) { impactoContraEscenario(sim, o, o.vel[ax]); o.vel[ax] *= -0.4; } }
      }
    }
    const rMax = escenario.radioArena + 1.5 - o.radio;
    const dc = Math.hypot(o.pos.x, o.pos.z);
    if (!L && dc > rMax) {
      const nx = o.pos.x / dc, nz = o.pos.z / dc;
      o.pos.x = nx * rMax; o.pos.z = nz * rMax;
      const vn = o.vel.x * nx + o.vel.z * nz;
      if (vn > 0) { o.vel.x -= 1.4 * vn * nx; o.vel.z -= 1.4 * vn * nz; impactoContraEscenario(sim, o, vn); }
    }
    // Suelo (incluye el techo de los obstáculos).
    const suelo = alturaSuelo(escenario, o.pos, o.radio) + o.radio * 0.55;
    if (o.pos.y <= suelo) {
      o.pos.y = suelo;
      if (o.vel.y < -3) { impactoContraEscenario(sim, o, -o.vel.y); o.vel.y = -o.vel.y * 0.28; }
      else o.vel.y = 0;
      o.vel.x *= 0.86; o.vel.z *= 0.86;
      o.velAng.x *= 0.8; o.velAng.y *= 0.8; o.velAng.z *= 0.8;
      if (o.estado !== "controlado" && Math.hypot(o.vel.x, o.vel.y, o.vel.z) < 0.25) {
        o.vel = { x: 0, y: 0, z: 0 }; o.velAng = { x: 0, y: 0, z: 0 };
        o.estado = "reposo"; o.equipo = null; o.duenio = null;
        // Se asienta de costado o de pie según su forma (sin quedar en ángulos imposibles).
        o.rot.x = Math.round(o.rot.x / (Math.PI / 2)) * (Math.PI / 2); o.rot.z = Math.round(o.rot.z / (Math.PI / 2)) * (Math.PI / 2);
      }
    }
    if (o.estado === "lanzado" && Math.hypot(o.vel.x, o.vel.y, o.vel.z) < VEL_PELIGRO * 0.6) o.estado = "libre";
  }
  colisionEntreObjetos(sim);
  colisionConLuchadores(sim);
}

// Posición de órbita alrededor de Magneto para los objetos bajo control.
export function ranuraOrbita(l, o, frame) {
  const n = 3, a = frame * 0.025 + (o.ranura / n) * Math.PI * 2 + l.yaw;
  const r = 1.9 + o.radio;
  return { x: l.pos.x + Math.cos(a) * r, y: l.pos.y + 2.5 + Math.sin(frame * 0.05 + o.ranura) * 0.25, z: l.pos.z + Math.sin(a) * r };
}

function impactoContraEscenario(sim, o, velNormal) {
  if (velNormal < 6) return;
  sim.emitir({ tipo: "objetoChoca", objeto: o.id, clase: o.tipo, punto: copiar(o.pos), fuerza: velNormal, metalico: o.metalico });
  if (o.destructible && velNormal > 12) danarObjeto(sim, o, velNormal * 2.5);
}

function colisionEntreObjetos(sim) {
  const lista = sim.objetos.filter(vivo);
  for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j];
    const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, dz = b.pos.z - a.pos.z;
    const d = Math.hypot(dx, dy, dz), min = a.radio + b.radio;
    if (d >= min || d < 1e-5) continue;
    const nx = dx / d, ny = dy / d, nz = dz / d, solape = min - d;
    const ma = a.estado === "reposo" ? a.masa * 4 : a.masa, mb = b.estado === "reposo" ? b.masa * 4 : b.masa;
    const fa = mb / (ma + mb), fb = ma / (ma + mb);
    a.pos.x -= nx * solape * fa; a.pos.y -= ny * solape * fa; a.pos.z -= nz * solape * fa;
    b.pos.x += nx * solape * fb; b.pos.y += ny * solape * fb; b.pos.z += nz * solape * fb;
    const rv = (b.vel.x - a.vel.x) * nx + (b.vel.y - a.vel.y) * ny + (b.vel.z - a.vel.z) * nz;
    if (rv < 0) {
      const j = (-1.3 * rv) / (1 / a.masa + 1 / b.masa);
      if (a.estado !== "controlado") { a.vel.x -= (j / a.masa) * nx; a.vel.y -= (j / a.masa) * ny; a.vel.z -= (j / a.masa) * nz; if (a.estado === "reposo") a.estado = "libre"; }
      if (b.estado !== "controlado") { b.vel.x += (j / b.masa) * nx; b.vel.y += (j / b.masa) * ny; b.vel.z += (j / b.masa) * nz; if (b.estado === "reposo") b.estado = "libre"; }
      if (-rv > 8) sim.emitir({ tipo: "objetoChoca", objeto: a.id, punto: copiar(a.pos), fuerza: -rv, metalico: a.metalico && b.metalico });
    }
  }
}

function colisionConLuchadores(sim) {
  for (const o of sim.objetos) {
    if (!vivo(o)) continue;
    const vel = Math.hypot(o.vel.x, o.vel.y, o.vel.z);
    for (const l of sim.luchadores) {
      const cap = hurtbox(l);
      if (!esferaContraCapsula(o.pos, o.radio, cap)) continue;
      const peligroso = vel > VEL_PELIGRO && (o.estado === "lanzado" || o.estado === "controlado" || o.estado === "libre") && o.equipo !== null && o.equipo !== l.equipo && !o.golpeados.includes(l.id);
      if (peligroso) {
        o.golpeados.push(l.id);
        const t = tipo(o);
        const factor = Math.min(1.8, vel / 18) * Math.sqrt(o.masa / 40);
        const g = golpe(0, 0, {
          dano: Math.round(t.danoBase * factor), hitstun: 30, blockstun: 16, hitstop: 9,
          empuje: { h: 4 + factor * 3, v: 3 + factor * 2 }, lanza: factor > 1.1, derriba: o.masa >= 90, desgasteGuardia: 25 + o.masa * 0.2,
        });
        const dh = Math.hypot(o.vel.x, o.vel.z) || 1;
        const r = sim.resolver(sim.luchador(o.duenio), l, g, { direccion: { x: o.vel.x / dh, z: o.vel.z / dh }, punto: copiar(o.pos), proyectil: true, objeto: o.id });
        if (r !== "nada") {
          o.vel.x *= -0.25; o.vel.z *= -0.25; o.vel.y = Math.max(o.vel.y, 2.5);
          if (o.estado === "controlado") soltar(o);
          o.estado = "libre";
          danarObjeto(sim, o, 25, o.pos);
        }
        continue;
      }
      // Cuerpo sólido: el luchador no atraviesa el objeto (empuje horizontal según masa).
      if (o.estado === "controlado" && o.controlador === l.id) continue;
      const dx = l.pos.x - o.pos.x, dz = l.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 1e-3;
      const min = o.radio + l.def.hurtbox.radio;
      if (d < min) {
        const solape = min - d, nx = dx / d, nz = dz / d;
        const pl = l.def.movilidad.peso * 70, po = o.estado === "reposo" ? o.masa * 3 : o.masa;
        const fl = po / (pl + po), fo = pl / (pl + po);
        l.pos.x += nx * solape * fl; l.pos.z += nz * solape * fl;
        if (o.estado !== "controlado") {
          o.pos.x -= nx * solape * fo; o.pos.z -= nz * solape * fo;
          // Un luchador que corre empuja los objetos livianos.
          const vl = Math.hypot(l.vel.x, l.vel.z);
          if (vl > 5 && o.masa < 60) impulsar(o, -nx * vl * 0.4, 0.5, -nz * vl * 0.4);
        }
      }
    }
  }
}

// Objetos afectables por fuerzas magnéticas dentro de un radio, ordenados por distancia.
export function objetosMagneticosCerca(sim, centro, radio, filtro = () => true) {
  return sim.objetos
    .filter((o) => vivo(o) && o.magnetico && filtro(o))
    .map((o) => ({ o, d: Math.hypot(o.pos.x - centro.x, o.pos.y - centro.y, o.pos.z - centro.z) }))
    .filter((x) => x.d <= radio)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.o);
}

export function controladosPor(sim, l) {
  return sim.objetos.filter((o) => o.estado === "controlado" && o.controlador === l.id);
}
