// 0.11 · Interacciones de los poderes con el escenario (deterministas, en la simulación).
//
//  - Thor: los golpes, rayos y el martillo con electricidad que caen cerca de un conductor
//    (estructuras metálicas del escenario, bidones, vigas, chatarra) lo electrifican: el
//    conductor descarga a los rivales que estén junto a él (arco visible desde el impacto).
//  - Human Torch: el fuego enciende lo inflamable (puente de tablones, tanques de madera, cajas,
//    tablones): incendios acotados (máximo 6), que dañan a los rivales cercanos, queman la
//    madera hasta romperla y se propagan a la madera vecina. Fuentes de calor para el render.
//  - Doctor Strange: sus ondas místicas levantan los objetos sueltos y escombros cercanos y los
//    arrojan hacia su objetivo (manipulación del espacio con el mismo motor de objetos).
//  - Magneto: sin metal suelto cerca, arranca maquinaria real del escenario (equipos de aire,
//    tuberías): el elemento se destruye y deja chatarra magnética que pasa a su control.
// Todo pasa por el mismo daño de escenario (destruccion.js) y de objetos (objetos.js).

import { copiar } from "../motor/vec.js";
import { alturaEn, baseDe, distanciaBorde } from "../fisicas/fisica.js";
import { danarEscena, destruido } from "./destruccion.js";
import { danarObjeto, impulsar } from "./objetos.js";
import { golpe } from "../../datos/personajes/utilidades.js";

const ELECTRICAS = new Set(["electrico", "rayo", "relampago", "mjolnir", "trueno"]);
const FUEGO = new Set(["fuego", "llamas", "anilloFuego", "supernova", "bolaFuego", "estela"]);
const MAX_INCENDIOS = 6;

// Punto de entrada: la simulación llama aquí con cada evento que emite.
export function alEventoEscena(sim, ev) {
  if (!sim.escenarioBase?.obstaculos) return;
  const clase = ev.clase ?? ev.subclase;
  if (!clase || !ev.punto) return;
  const atacante = sim.luchador(ev.atacante ?? ev.luchador);
  if ((ev.tipo === "impacto" || ev.tipo === "bloqueo" || ev.tipo === "proyectilFin" || ev.tipo === "zonaImpacto" || ev.tipo === "onda") && ELECTRICAS.has(clase)) conducir(sim, ev.punto, atacante);
  if ((ev.tipo === "impacto" || ev.tipo === "proyectilFin" || ev.tipo === "zonaImpacto" || ev.tipo === "onda" || ev.tipo === "entidad") && FUEGO.has(clase)) encender(sim, ev.punto, atacante);
  if (ev.tipo === "onda" && clase === "mistica" && atacante) telequinesis(sim, ev.punto, ev.radioMax ?? 4, atacante);
}

// ------------------------------------------------------------------ electricidad
function conducir(sim, p, a) {
  if (!a) return;
  if ((a.ultimaConduccion ?? -99) > sim.frame - 20) return;
  const conductores = [];
  for (const o of sim.escenario.obstaculos) {
    if (o.material !== "metal" || o.techo || destruido(sim, o.id)) continue;
    const d = Math.max(0, distanciaBorde(o, p.x, p.z));
    if (d > 2.4 || p.y > alturaEn(o, p.x, p.z) + 2 || p.y < baseDe(o) - 2) continue;
    conductores.push({ x: Math.min(Math.max(p.x, o.x - (o.ancho ?? o.r) / 2), o.x + (o.ancho ?? o.r) / 2), y: Math.min(o.h, Math.max(baseDe(o), p.y)), z: Math.min(Math.max(p.z, o.z - (o.prof ?? o.r) / 2), o.z + (o.prof ?? o.r) / 2), obs: o, d });
  }
  for (const ob of sim.objetos) {
    if (ob.estado === "destruido" || !ob.metalico) continue;
    const d = Math.hypot(ob.pos.x - p.x, ob.pos.y - p.y, ob.pos.z - p.z);
    if (d < 3) conductores.push({ x: ob.pos.x, y: ob.pos.y, z: ob.pos.z, objeto: ob, d });
  }
  if (!conductores.length) return;
  a.ultimaConduccion = sim.frame;
  conductores.sort((x, y) => x.d - y.d);
  for (const c of conductores.slice(0, 2)) {
    // Descarga del conductor: zona eléctrica breve alrededor del elemento metálico.
    sim.crearZonaEscena?.({ pos: { x: c.x, y: c.y, z: c.z }, radio: c.obs ? 2.4 : 1.8, retardo: 6, equipo: a.equipo, duenio: a.id, clase: "conduccion",
      golpe: golpe(0, 0, { clase: "electrico", dano: 22, hitstun: 26, blockstun: 10, empuje: { h: 2.5, v: 2 }, hitstop: 6 }) });
    if (c.obs?.destructible) danarEscena(sim, c.obs, 30, { x: c.x, y: c.y, z: c.z }, "rayo", a.id);
    if (c.objeto) danarObjeto(sim, c.objeto, 20, c.objeto.pos);
    sim.emitir({ tipo: "conduccion", luchador: a.id, desde: copiar(p), punto: { x: c.x, y: c.y + 0.3, z: c.z }, elemento: c.obs?.id ?? c.objeto?.id });
  }
}

// ------------------------------------------------------------------ fuego
function encender(sim, p, a) {
  sim.incendios ??= [];
  const prender = (cfg) => {
    if (sim.incendios.some((f) => Math.hypot(f.pos.x - cfg.pos.x, f.pos.z - cfg.pos.z) < 1.4 && Math.abs(f.pos.y - cfg.pos.y) < 1.5)) return;
    if (sim.incendios.length >= MAX_INCENDIOS) sim.incendios.shift();
    const f = { id: (sim.sigIncendio = (sim.sigIncendio ?? 0) + 1), vida: 420, equipo: a?.equipo ?? -1, duenio: a?.id ?? null, radio: 1.3, ...cfg };
    sim.incendios.push(f);
    sim.emitir({ tipo: "incendio", id: f.id, punto: copiar(f.pos), radio: f.radio, elemento: f.obstaculo ?? f.objeto ?? null });
  };
  for (const o of sim.escenario.obstaculos) {
    if (o.material !== "madera" && o.destructible?.material !== "madera") continue;
    if (destruido(sim, o.id)) continue;
    const d = Math.max(0, distanciaBorde(o, p.x, p.z));
    if (d > 1.8 || p.y > alturaEn(o, p.x, p.z) + 1.8 || p.y < baseDe(o) - 1.5) continue;
    const x = Math.min(Math.max(p.x, o.x - (o.ancho ?? o.r) / 2), o.x + (o.ancho ?? o.r) / 2), z = Math.min(Math.max(p.z, o.z - (o.prof ?? o.r) / 2), o.z + (o.prof ?? o.r) / 2);
    prender({ pos: { x, y: alturaEn(o, x, z), z }, obstaculo: o.id });
  }
  for (const ob of sim.objetos) {
    if (ob.estado === "destruido" || !(ob.tipo === "caja" || ob.tipo === "tablon")) continue;
    if (Math.hypot(ob.pos.x - p.x, ob.pos.y - p.y, ob.pos.z - p.z) < 1.6) prender({ pos: copiar(ob.pos), objeto: ob.id, radio: 1.0, vida: 300 });
  }
}

// Paso de los incendios (lo llama la simulación cada frame).
export function actualizarIncendios(sim) {
  if (!sim.incendios?.length) return;
  const vivos = [];
  for (const f of sim.incendios) {
    f.vida--;
    const ob = f.objeto ? sim.objetos.find((o) => o.id === f.objeto) : null;
    if (ob) { if (ob.estado === "destruido") f.vida = 0; else f.pos = copiar(ob.pos); }
    const obs = f.obstaculo ? sim.escenarioBase.obstaculos.find((o) => o.id === f.obstaculo) : null;
    if (obs && destruido(sim, obs.id)) f.vida = Math.min(f.vida, 40);
    if (sim.frame % 20 === 0) {
      // Quema a los rivales que estén dentro (y a todos si el fuego no tiene dueño).
      for (const l of sim.luchadores) {
        if (l.hp <= 0 || (f.equipo >= 0 && l.equipo === f.equipo)) continue;
        if (Math.hypot(l.pos.x - f.pos.x, l.pos.z - f.pos.z) > f.radio + l.def.hurtbox.radio || Math.abs(l.pos.y - f.pos.y) > 1.6) continue;
        sim.resolver(sim.luchador(f.duenio), l, golpe(0, 0, { clase: "fuego", dano: 9, hitstun: 10, blockstun: 4, empuje: { h: 1.5, v: 0.5 }, hitstop: 2 }), { direccion: { x: 0, z: 1 }, punto: { x: l.pos.x, y: l.pos.y + 0.5, z: l.pos.z }, proyectil: true });
      }
      if (obs?.destructible) danarEscena(sim, obs, 14, f.pos, "fuego", f.duenio);
      if (ob) danarObjeto(sim, ob, 8, ob.pos);
    }
    // Propagación a la madera vecina (determinista: cada 90 frames, si queda vida).
    if (f.vida % 90 === 0 && f.vida > 120) encender(sim, { x: f.pos.x + Math.sin(f.id * 2.3) * 1.6, y: f.pos.y, z: f.pos.z + Math.cos(f.id * 2.3) * 1.6 }, sim.luchador(f.duenio) ?? { equipo: f.equipo, id: f.duenio });
    if (f.vida > 0) vivos.push(f);
    else sim.emitir({ tipo: "incendioFin", id: f.id, punto: copiar(f.pos) });
  }
  sim.incendios = vivos;
}

// ------------------------------------------------------------------ Doctor Strange
function telequinesis(sim, c, radio, a) {
  const obj = sim.objetivoDe(a);
  let n = 0;
  for (const o of sim.objetos) {
    if (o.estado === "destruido" || o.estado === "controlado" || !o.lanzable || n >= 4) continue;
    const d = Math.hypot(o.pos.x - c.x, o.pos.z - c.z);
    if (d > radio + 1 || Math.abs(o.pos.y - c.y) > 3) continue;
    const t = obj ? { x: obj.pos.x - o.pos.x, y: obj.pos.y + 1 - o.pos.y, z: obj.pos.z - o.pos.z } : { x: o.pos.x - c.x, y: 1, z: o.pos.z - c.z };
    const m = Math.hypot(t.x, t.y, t.z) || 1, f = Math.min(30, 9 + o.masa * 0.06);
    impulsar(o, (t.x / m) * f * o.masa / 40, 6 * o.masa / 40 + 2, (t.z / m) * f * o.masa / 40, a.equipo, a.id);
    n++;
  }
  if (n) sim.emitir({ tipo: "telequinesis", luchador: a.id, punto: copiar(c), objetos: n });
}

// ------------------------------------------------------------------ Magneto
// Devuelve cuántos elementos arrancó (sus restos quedan en sim.objetos como chatarra).
export function arrancarMetalEscena(sim, l, radio) {
  let n = 0;
  for (const o of sim.escenario.obstaculos) {
    if (o.destructible?.material !== "metal" || destruido(sim, o.id) || n >= 1) continue;
    const d = Math.max(0, distanciaBorde(o, l.pos.x, l.pos.z));
    if (d > radio || Math.abs(baseDe(o) - (l.piso ?? l.pos.y)) > 3) continue;
    danarEscena(sim, o, 9999, { x: o.x, y: (baseDe(o) + o.h) / 2, z: o.z }, "magnetismo", l.id);
    sim.emitir({ tipo: "metalArrancado", luchador: l.id, elemento: o.id, punto: { x: o.x, y: o.h, z: o.z } });
    n++;
  }
  return n;
}
