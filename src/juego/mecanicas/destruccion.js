// 0.11 · Destrucción del escenario.
//
// Los colisionadores con `destructible: { material, vida }` tienen estado propio en la
// simulación (determinista, se guarda con el rollback):
//   intacto (> 66 % de vida) → dañado (> 33 %) → fracturado (> 0) → destruido.
// Cada cambio de estado emite un evento `escena` (el render pinta grietas, deformaciones,
// polvo y fragmentos pregenerados). Al destruirse:
//   - el colisionador desaparece del mundo físico en ese mismo frame (se puede pasar, caer
//     o disparar a través) y la navegación de la IA descarta las aristas que lo requerían;
//   - deja escombros dinámicos con masa y gravedad (objetos del motor de 0.5: se pueden
//     lanzar, Magneto atrae los de metal, las ondas los empujan, el fuego quema la madera);
//   - los objetos que descansaban encima vuelven a caer;
//   - las losas cuyos soportes cayeron todos se derrumban.
// Daño: golpes cuerpo a cuerpo (con `rompeObjetos`), proyectiles, ondas con `rompe`,
// objetos lanzados, aterrizajes pesados y efectos de poderes (fuego en madera, rayo en metal).

import { copiar } from "../motor/vec.js";
import { alturaEn, baseDe, distanciaBorde, esCaja } from "../fisicas/fisica.js";
import { crearObjeto } from "./objetos.js";

// Resistencia por material: multiplicador del daño recibido según la fuente.
export const MATERIALES = {
  vidrio: { golpe: 1.6, proyectil: 1.4, onda: 2.0, objeto: 1.8, fuego: 0.3, rayo: 0.5, escombro: null },
  madera: { golpe: 1.1, proyectil: 0.9, onda: 1.2, objeto: 1.2, fuego: 2.2, rayo: 0.6, escombro: "tablon" },
  ladrillo: { golpe: 0.85, proyectil: 0.7, onda: 1.0, objeto: 1.0, fuego: 0.1, rayo: 0.4, escombro: "cascote" },
  hormigon: { golpe: 0.6, proyectil: 0.55, onda: 0.8, objeto: 0.9, fuego: 0.05, rayo: 0.3, escombro: "cascote" },
  metal: { golpe: 0.45, proyectil: 0.5, onda: 0.6, objeto: 0.7, fuego: 0.2, rayo: 1.4, escombro: "chatarra" },
};
const UMBRALES = [["intacto", 0.66], ["danado", 0.33], ["fracturado", 0]];
export const estadoPorVida = (f) => (f <= 0 ? "destruido" : UMBRALES.find(([, u]) => f > u)[0]);

export function iniciarEscena(sim) {
  const est = {};
  for (const o of sim.escenarioBase.obstaculos) if (o.destructible) est[o.id] = { vida: o.destructible.vida, max: o.destructible.vida, estado: "intacto", ultimo: 0 };
  sim.escena = { estados: est, version: 0, destruidos: [] };
  sim._cacheObst = null;
}

export function estadoEscena(sim, id) { return sim.escena?.estados[id]?.estado ?? "intacto"; }
export function destruido(sim, id) { return sim.escena?.estados[id]?.estado === "destruido"; }

// Colisionadores fijos vigentes (sin los destruidos). Se recalcula al cambiar la versión.
export function obstaculosActivos(sim) {
  const v = sim.escena?.version ?? 0;
  if (sim._cacheObst && sim._cacheObst.v === v && sim._cacheObst.base === sim.escenarioBase) return sim._cacheObst.lista;
  const lista = sim.escena?.destruidos.length ? sim.escenarioBase.obstaculos.filter((o) => !destruido(sim, o.id)) : sim.escenarioBase.obstaculos;
  sim._cacheObst = { v, lista, base: sim.escenarioBase };
  return lista;
}

const ID_ESCOMBRO = (sim) => `escombro-${(sim.escena.sigEscombro = (sim.escena.sigEscombro ?? 0) + 1)}`;

// Daña un colisionador del escenario. `fuente`: golpe | proyectil | onda | objeto | fuego | rayo.
export function danarEscena(sim, o, dano, punto, fuente = "golpe", atacante = null) {
  const s = sim.escena?.estados[o.id];
  if (!s || s.estado === "destruido" || dano <= 0) return false;
  const mat = MATERIALES[o.destructible.material] ?? MATERIALES.hormigon;
  const real = dano * (mat[fuente] ?? 1);
  if (real < 1) return false;
  const antes = s.estado;
  s.vida = Math.max(0, s.vida - real);
  s.estado = estadoPorVida(s.vida / s.max);
  const p = punto ? copiar(punto) : { x: o.x, y: (baseDe(o) + o.h) / 2, z: o.z };
  if (s.estado !== antes || sim.frame - s.ultimo > 6) {
    s.ultimo = sim.frame;
    sim.emitir({ tipo: "escena", id: o.id, estado: s.estado, anterior: antes, material: o.destructible.material, punto: p, dano: real, fuente, atacante });
  }
  if (s.estado === "destruido") destruirEscena(sim, o, p, atacante);
  return true;
}

function destruirEscena(sim, o, punto, atacante) {
  sim.escena.destruidos.push(o.id);
  sim.escena.version++;
  const mat = MATERIALES[o.destructible.material];
  // Escombros dinámicos: pocos y grandes (los pequeños son solo visuales en el render).
  if (mat?.escombro) {
    const tam = esCaja(o) ? o.ancho * o.prof * (o.h - baseDe(o)) : Math.PI * o.r * o.r * (o.h - baseDe(o));
    const n = Math.max(1, Math.min(4, Math.round(tam / 1.6)));
    const a = sim.luchador(atacante);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = esCaja(o) ? o.x + (o.ancho > o.prof ? (t - 0.5) * o.ancho * 0.8 : 0) : o.x;
      const z = esCaja(o) ? o.z + (o.prof >= o.ancho ? (t - 0.5) * o.prof * 0.8 : 0) : o.z;
      const y = baseDe(o) + (o.h - baseDe(o)) * (0.35 + 0.4 * ((i * 7) % 3) / 2);
      const ob = crearObjeto({ tipo: mat.escombro, x, y: Math.max(y, baseDe(o) + 0.3), z, rotY: i * 1.3 }, ID_ESCOMBRO(sim), { temporal: 0, reaparece: 0 });
      // Salen despedidos alejándose del golpe.
      const dx = x - (punto?.x ?? o.x), dz = z - (punto?.z ?? o.z), d = Math.hypot(dx, dz) || 1;
      ob.vel = { x: (dx / d) * 3.2, y: 2.5 + i * 0.6, z: (dz / d) * 3.2 };
      ob.velAng = { x: 3 + i, y: 1.5, z: -2 - i };
      ob.estado = "libre";
      ob.origenEscena = o.id;
      if (a) { ob.equipo = null; ob.duenio = null; }
      sim.objetos.push(ob);
    }
  }
  // Presupuesto: como mucho 24 escombros dinámicos; los más viejos se disuelven.
  const escombros = sim.objetos.filter((ob) => ob.origenEscena && ob.estado !== "destruido");
  for (const ob of escombros.slice(0, Math.max(0, escombros.length - 24))) { ob.estado = "destruido"; ob.reaparece = 0; sim.emitir({ tipo: "objetoDisuelto", objeto: ob.id, punto: copiar(ob.pos) }); }
  sim.emitir({ tipo: "escenaDestruida", id: o.id, material: o.destructible.material, punto: copiar(punto), atacante });
  // Lo que descansaba encima vuelve a caer.
  for (const ob of sim.objetos) {
    if (ob.estado !== "reposo") continue;
    if (distanciaBorde(o, ob.pos.x, ob.pos.z) < ob.radio && Math.abs(ob.pos.y - ob.radio * 0.55 - alturaEn(o, ob.pos.x, ob.pos.z)) < 0.4) ob.estado = "libre";
  }
  for (const l of sim.luchadores) if (l.enSuelo && Math.abs(l.pos.y - alturaEn(o, l.pos.x, l.pos.z)) < 0.1 && distanciaBorde(o, l.pos.x, l.pos.z) < 0) l.enSuelo = false;
  // Derrumbe: losas sin ningún soporte en pie.
  for (const losa of sim.escenarioBase.obstaculos) {
    if (!losa.soporte?.includes(o.id) || destruido(sim, losa.id)) continue;
    if (losa.soporte.every((id) => destruido(sim, id) || !sim.escena.estados[id])) {
      const quedan = losa.soporte.filter((id) => !sim.escena.estados[id]);
      if (quedan.length) continue; // hay soportes indestructibles
      if (!sim.escena.estados[losa.id]) sim.escena.estados[losa.id] = { vida: 0, max: 1, estado: "destruido", ultimo: sim.frame };
      else sim.escena.estados[losa.id].estado = "destruido";
      sim.emitir({ tipo: "escena", id: losa.id, estado: "destruido", anterior: "intacto", material: losa.material ?? "hormigon", punto: { x: losa.x, y: losa.h, z: losa.z }, dano: 0, fuente: "derrumbe" });
      destruirEscena(sim, { ...losa, destructible: { material: losa.material ?? "hormigon" } }, { x: losa.x, y: losa.h, z: losa.z }, atacante);
    }
  }
}

// Distancia de una esfera a un colisionador (contacto si < radio), con su rango vertical.
export function esferaContraObstaculo(o, c, r) {
  const top = alturaEn(o, c.x, c.z), base = baseDe(o);
  if (c.y > top + r || c.y < base - r) return false;
  return distanciaBorde(o, c.x, c.z) < r;
}

// Destructibles que toca una esfera.
export function destructiblesEn(sim, c, r) {
  const out = [];
  for (const o of sim.escenario.obstaculos) if (o.destructible && !destruido(sim, o.id) && esferaContraObstaculo(o, c, r)) out.push(o);
  return out;
}

// Daño de área (ondas, explosiones, aterrizajes): a todos los destructibles en el radio.
export function danarEscenaArea(sim, centro, radio, dano, fuente = "onda", atacante = null, alto = 3) {
  for (const o of sim.escenario.obstaculos) {
    if (!o.destructible || destruido(sim, o.id)) continue;
    const d = Math.max(0, distanciaBorde(o, centro.x, centro.z));
    if (d > radio || centro.y > o.h + alto || centro.y < baseDe(o) - alto) continue;
    danarEscena(sim, o, dano * (1 - 0.6 * (d / radio)), { x: centro.x, y: Math.min(o.h, Math.max(baseDe(o), centro.y + 0.6)), z: centro.z }, fuente, atacante);
  }
}
