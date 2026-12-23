// 0.11 · Navegación de la CPU entre alturas y edificios.
//
// El escenario declara un grafo (`escenario.nav`): nodos sobre las superficies
// transitables, agrupados por `zona` (azotea A, terraza, puentes, podio B, torre B, azotea C…)
// y aristas caminables. Una arista puede depender de una estructura destructible
// (`requiere`): si se rompe (el puente de tablones), la ruta se descarta y la CPU busca otra.
// Las aristas `trepar` solo las usan los personajes que escalan paredes.
//
// La CPU sigue la ruta solo cuando el rival está en otra zona a la que no llega caminando en
// línea recta; dentro de la misma zona manda el neutral táctico de siempre. Además, ningún
// luchador de suelo controlado por la CPU camina hacia un borde con caída (prevención de
// caídas), salvo si sigue una arista de la ruta.

import { alturaEn, baseDe, distanciaBorde, pisoBajo } from "../fisicas/fisica.js";

const cache = new WeakMap();
function preparar(esc) {
  const base = Object.getPrototypeOf(esc)?.nav ? Object.getPrototypeOf(esc) : esc;
  if (cache.has(base)) return cache.get(base);
  if (!base.nav) { cache.set(base, null); return null; }
  const nodos = new Map(base.nav.nodos.map((n) => [n.id, n]));
  const ady = new Map([...nodos.keys()].map((k) => [k, []]));
  for (const [a, b, opt = {}] of base.nav.aristas) {
    if (!nodos.has(a) || !nodos.has(b)) continue;
    ady.get(a).push({ a, b, ...opt }); ady.get(b).push({ a: b, b: a, ...opt });
  }
  // Zona heredada: un obstáculo sin zona pertenece a la superficie sobre la que se apoya.
  const zonaDe = new Map();
  const conZona = base.obstaculos.filter((o) => o.zona);
  for (const o of base.obstaculos) {
    if (o.zona) { zonaDe.set(o.id, o.zona); continue; }
    let mejor = null, hMejor = -Infinity;
    for (const z of conZona) {
      if (distanciaBorde(z, o.x, o.z) > 0) continue;
      const t = alturaEn(z, o.x, o.z);
      if (t <= baseDe(o) + 0.25 && t > hMejor) { hMejor = t; mejor = z; }
    }
    if (mejor) zonaDe.set(o.id, mejor.zona);
  }
  const porZona = new Map();
  for (const n of nodos.values()) { if (!porZona.has(n.zona)) porZona.set(n.zona, []); porZona.get(n.zona).push(n); }
  const P = { nodos, ady, zonaDe, porZona };
  cache.set(base, P);
  return P;
}

// Zona de la superficie bajo un punto (o null sobre el vacío).
export function zonaEn(esc, pos) {
  const P = preparar(esc); if (!P) return null;
  const { apoyo } = pisoBajo(esc, { x: pos.x, y: pos.y + 0.3, z: pos.z }, 0, 0.3);
  if (!apoyo) return null;
  return apoyo.zona ?? P.zonaDe.get(apoyo.id) ?? null;
}

// Zona bajo un luchador en el aire: la de la superficie más alta debajo de él.
export function zonaDebajo(esc, pos) {
  const P = preparar(esc); if (!P) return null;
  const { apoyo } = pisoBajo(esc, pos, 0, 0);
  if (!apoyo) return null;
  return apoyo.zona ?? P.zonaDe.get(apoyo.id) ?? null;
}

const d3 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z);

// A* entre la posición del luchador y la zona destino. Devuelve la lista de nodos.
export function ruta(sim, l, destino, zonaDestino) {
  const esc = sim.escenario, P = preparar(esc); if (!P) return null;
  const zonaOrigen = zonaEn(esc, l.pos);
  if (!zonaOrigen || !zonaDestino || zonaOrigen === zonaDestino) return null;
  const inicio = P.porZona.get(zonaOrigen); if (!inicio?.length) return null;
  const metas = new Set((P.porZona.get(zonaDestino) ?? []).map((n) => n.id)); if (!metas.size) return null;
  const trepa = !!l.def.movilidad.pared;
  const roto = (id) => sim.escena?.estados[id]?.estado === "destruido";
  const g = new Map(), prev = new Map(), abiertos = new Map();
  for (const n of inicio) { const c = d3(l.pos, n); g.set(n.id, c); abiertos.set(n.id, c + d3(n, destino)); }
  let fin = null;
  for (let iter = 0; iter < 400 && abiertos.size; iter++) {
    let actual = null, f = Infinity;
    for (const [k, v] of abiertos) if (v < f) { f = v; actual = k; }
    abiertos.delete(actual);
    if (metas.has(actual)) { fin = actual; break; }
    const na = P.nodos.get(actual);
    for (const ar of P.ady.get(actual)) {
      if (ar.trepar && !trepa) continue;
      if (ar.requiere && roto(ar.requiere)) continue;
      const nb = P.nodos.get(ar.b);
      const c = g.get(actual) + d3(na, nb) * (ar.trepar ? 1.6 : 1);
      if (c < (g.get(ar.b) ?? Infinity)) { g.set(ar.b, c); prev.set(ar.b, actual); abiertos.set(ar.b, c + d3(nb, destino)); }
    }
  }
  if (!fin) return null;
  const camino = [];
  for (let k = fin; k; k = prev.get(k)) camino.unshift(P.nodos.get(k));
  return camino;
}

// ¿Caminar `dist` metros en (ux, uz) lleva a un borde con caída mayor que `caidaMax`?
export function hayCaida(esc, l, ux, uz, dist = 1.1, caidaMax = 1.7) {
  const piso = l.piso ?? 0;
  for (const k of [0.6, 1]) {
    const x = l.pos.x + ux * dist * k, z = l.pos.z + uz * dist * k;
    const { h } = pisoBajo(esc, { x, y: l.pos.y + 0.5, z }, 0, 0.6);
    if (h < piso - caidaMax) return true;
  }
  return false;
}
