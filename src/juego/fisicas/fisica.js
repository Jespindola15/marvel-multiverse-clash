import { DT } from "../motor/constantes.js";

// Física cinemática simple y determinista para luchadores:
// gravedad por personaje, suelo + plataformas (tope de obstáculos),
// colisión lateral con obstáculos y límite de la arena.
//
// 0.11 · Mundo multinivel. Cada colisionador ocupa el espacio vertical entre `base`
// (0 por defecto: apoyado en la azotea principal) y su tope `h`:
//   - azoteas de edificios vecinos y la propia azotea principal: base muy baja (−40),
//     tope a su altura; entre ellas queda el vacío de los callejones (`escenario.fondo`);
//   - puentes, losas de techo, pasarelas y plataformas elevadas: base > 0 (se puede pasar
//     por debajo y la cabeza choca contra la base);
//   - rampas (`forma: "rampa"`): caja cuyo tope varía linealmente entre `h0` (lado menor
//     del eje) y `h` (lado mayor), en el eje `eje` ("x" o "z");
//   - escalones: un luchador que camina sube solo desniveles de hasta PASO metros.

export const PASO = 0.45;

// ---- Colisionadores de escenario: cilindros { r } o cajas alineadas { ancho, prof } ----
export const esCaja = (o) => o.forma === "caja" || o.forma === "rampa";
export const baseDe = (o) => o.base ?? 0;

// Altura del tope de un colisionador en (x, z): constante salvo en las rampas.
export function alturaEn(o, x, z) {
  if (o.forma !== "rampa") return o.h;
  const t = o.eje === "x" ? (x - (o.x - o.ancho / 2)) / o.ancho : (z - (o.z - o.prof / 2)) / o.prof;
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return o.h0 + (o.h - o.h0) * c;
}

// Distancia horizontal desde (x, z) al borde del colisionador (negativa = dentro).
export function distanciaBorde(o, x, z) {
  if (esCaja(o)) {
    const dx = Math.abs(x - o.x) - o.ancho / 2, dz = Math.abs(z - o.z) - o.prof / 2;
    const fuera = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
    return fuera > 0 ? fuera : Math.max(dx, dz);
  }
  return Math.hypot(x - o.x, z - o.z) - o.r;
}

// Vector unitario hacia fuera del colisionador desde (x, z).
export function normalFuera(o, x, z) {
  if (esCaja(o)) {
    const dx = x - o.x, dz = z - o.z;
    const px = Math.abs(dx) - o.ancho / 2, pz = Math.abs(dz) - o.prof / 2;
    if (px > 0 && pz > 0) { const n = Math.hypot(px, pz); return { x: Math.sign(dx) * px / n, z: Math.sign(dz) * pz / n }; }
    return px > pz ? { x: Math.sign(dx) || 1, z: 0 } : { x: 0, z: Math.sign(dz) || 1 };
  }
  const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
  return d > 1e-4 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
}

// Altura del piso bajo `pos`: el tope más alto que esté por debajo de los pies (con la
// tolerancia `paso`), o el fondo del escenario (vacío entre edificios; 0 en las arenas
// planas anteriores). Devuelve también el colisionador que sostiene (para zonas de IA).
export function pisoBajo(escenario, pos, radio = 0, paso = 0.3) {
  let h = escenario.fondo ?? 0, apoyo = null;
  for (const o of escenario.obstaculos) {
    // Se considera "encima" si el centro está sobre el tope y venía desde arriba.
    if (distanciaBorde(o, pos.x, pos.z) >= radio * 0.35) continue;
    const t = alturaEn(o, pos.x, pos.z);
    if (pos.y >= t - paso && t > h) { h = t; apoyo = o; }
  }
  return { h, apoyo };
}

// Escenario del paso en curso (lo fija la simulación al empezar cada paso): permite que
// el código de poderes sin acceso directo a la simulación ubique zonas y estructuras sobre
// el piso real (azoteas a distintas alturas) en lugar de y = 0.
let ESC_ACTIVO = null;
export function fijarEscenarioActivo(e) { ESC_ACTIVO = e; }
export function pisoEn(x, z, yRef = 0, escenario = ESC_ACTIVO) {
  if (!escenario) return 0;
  return alturaSuelo(escenario, { x, y: yRef + 0.6, z }, 0, 0);
}

export function alturaSuelo(escenario, pos, radio = 0, paso = 0.3) {
  return pisoBajo(escenario, pos, radio, paso).h;
}

export function puntoDentroObstaculo(escenario, p, margen = 0) {
  return escenario.obstaculos.some((o) => p.y < alturaEn(o, p.x, p.z) && p.y > baseDe(o) && distanciaBorde(o, p.x, p.z) < margen);
}
export function obstaculoEnPunto(escenario, p, margen = 0) {
  return escenario.obstaculos.find((o) => p.y < alturaEn(o, p.x, p.z) && p.y > baseDe(o) && distanciaBorde(o, p.x, p.z) < margen) ?? null;
}

export function integrar(l, escenario, factorGravedad = 1) {
  const m = l.def.movilidad;
  if (!l.enSuelo && factorGravedad > 0) {
    l.vel.y -= m.gravedad * factorGravedad * DT;
    if (l.vel.y < -m.velCaidaMax) l.vel.y = -m.velCaidaMax;
  }
  const yPrevio = l.pos.y;
  l.pos.x += l.vel.x * DT;
  l.pos.y += l.vel.y * DT;
  l.pos.z += l.vel.z * DT;

  if (l.paredReciente > 0) l.paredReciente--;
  resolverObstaculos(l, escenario, yPrevio);
  limitarArena(l, escenario);

  // Caídas rápidas: se busca el piso desde la altura del frame anterior (no atravesar topes
  // finos como la claraboya o una losa a 30 m/s).
  const consulta = l.vel.y < 0 && yPrevio > l.pos.y ? { x: l.pos.x, y: yPrevio, z: l.pos.z } : l.pos;
  const { h: suelo, apoyo } = pisoBajo(escenario, consulta, l.def.hurtbox.radio, l.enSuelo ? PASO : 0.3);
  l.aterrizo = false;
  l.piso = suelo; l.apoyo = apoyo?.zona ?? apoyo?.id ?? null;
  if (l.pos.y <= suelo && l.vel.y <= 0) {
    if (!l.enSuelo) { l.aterrizo = true; l.velImpacto = l.vel.y; l.apoyoAterrizaje = apoyo?.id ?? null; }
    l.pos.y = suelo;
    l.vel.y = 0;
    l.enSuelo = true;
  } else if (l.enSuelo && l.vel.y <= 0 && l.pos.y - suelo < 0.55) {
    // 0.11: pegado al piso al bajar rampas y escalones (sin "despegar" en cada frame).
    l.pos.y = suelo; l.vel.y = 0;
  } else if (l.pos.y > suelo + 0.02) {
    l.enSuelo = false;
  }
}

export function resolverObstaculos(l, escenario, yPrevio = l.pos.y) {
  const radio = l.def.hurtbox.radio, alto = l.def.hurtbox.alto ?? 1.8;
  // Escalones: caminando se sube PASO; en el aire solo se "corona" un borde casi alcanzado.
  const paso = l.enSuelo ? PASO : l.vel.y <= 0 ? 0.3 : 0.05;
  for (const o of escenario.obstaculos) {
    const d0 = distanciaBorde(o, l.pos.x, l.pos.z);
    if (d0 >= radio) continue;
    const tope = alturaEn(o, l.pos.x, l.pos.z), base = baseDe(o);
    if (l.pos.y >= tope - paso) continue;
    // Venía de encima del tope (caída rápida): aterriza en él, no se lo empuja de costado.
    if (yPrevio >= tope - 0.05 && d0 < radio * 0.35) continue;
    // Desniveles bajos (peldaños, rampas, bordillos): contacto con la planta de los pies,
    // más estrecha que el cuerpo; así los personajes grandes suben escaleras de huella corta.
    const r = l.enSuelo && tope - l.pos.y < 1.0 ? radio * 0.45 : radio;
    const d = d0;
    if (d >= r) continue;
    if (l.pos.y + alto * 0.9 <= base) continue;            // pasa por debajo (puente, losa)
    // Techo: la cabeza entra en la base de una losa desde abajo.
    if (base > 0.2 && yPrevio + alto * 0.9 <= base + 0.06 && d < radio * 0.2) {
      l.pos.y = base - alto * 0.9; if (l.vel.y > 0) l.vel.y = 0;
      continue;
    }
    const n = normalFuera(o, l.pos.x, l.pos.z);
    const empuje = r - d;
    l.pos.x += n.x * empuje;
    l.pos.z += n.z * empuje;
    const vn = l.vel.x * n.x + l.vel.z * n.z;
    if (vn < 0) { l.vel.x -= vn * n.x; l.vel.z -= vn * n.z; }
    l.contraPared = true;
    // Datos de la pared tocada (para adherirse a paredes escalables).
    l.normalPared = n; l.paredId = o.escalable ? o.id : null; l.paredAlto = tope; l.paredReciente = 3;
    // ¿Se puede trepar a su tope? (superficie ancha: no parapetos, barandas ni postes).
    l.paredBorde = !o.parapeto && !o.baranda && !o.estructura && (esCaja(o) ? Math.min(o.ancho, o.prof) >= 0.8 : o.r >= 0.7);
  }
}

// Límite de la arena: rectángulo (`limite`, 0.11) o círculo (`radioArena`, arenas anteriores).
export function limitarArena(l, escenario) {
  const r = l.def.hurtbox.radio;
  const L = escenario.limite;
  if (L) {
    let tocado = false;
    if (l.pos.x < L.x0 + r) { l.pos.x = L.x0 + r; if (l.vel.x < 0) l.vel.x = 0; tocado = true; }
    if (l.pos.x > L.x1 - r) { l.pos.x = L.x1 - r; if (l.vel.x > 0) l.vel.x = 0; tocado = true; }
    if (l.pos.z < L.z0 + r) { l.pos.z = L.z0 + r; if (l.vel.z < 0) l.vel.z = 0; tocado = true; }
    if (l.pos.z > L.z1 - r) { l.pos.z = L.z1 - r; if (l.vel.z > 0) l.vel.z = 0; tocado = true; }
    if (tocado) { l.contraPared = true; l.paredId = null; }
    return;
  }
  const max = escenario.radioArena - r;
  const d = Math.hypot(l.pos.x, l.pos.z);
  if (d > max) {
    const nx = l.pos.x / d, nz = l.pos.z / d;
    l.pos.x = nx * max;
    l.pos.z = nz * max;
    const vn = l.vel.x * nx + l.vel.z * nz;
    if (vn > 0) { l.vel.x -= vn * nx; l.vel.z -= vn * nz; }
    l.contraPared = true; l.paredId = null;
  }
}

// ¿(x, z) está dentro de los límites de la arena (con margen)?
export function dentroDeArena(escenario, x, z, margen = 0) {
  const L = escenario.limite;
  if (L) return x > L.x0 + margen && x < L.x1 - margen && z > L.z0 + margen && z < L.z1 - margen;
  return Math.hypot(x, z) < escenario.radioArena - margen;
}

// 0.8: radio del cuerpo visible para no superponerse (los modelos anchos como Venom o Hulk
// ocupan más que su cápsula de daño); por defecto un 15 % más que la cápsula.
export const radioCuerpo = (def) => def.radioCuerpo ?? def.hurtbox.radio * 1.15;

// Empuje entre cuerpos para que no se superpongan (solo si se solapan en altura).
export function separar(a, b) {
  const altoA = a.def.hurtbox.alto, altoB = b.def.hurtbox.alto;
  if (a.pos.y > b.pos.y + altoB * 0.8 || b.pos.y > a.pos.y + altoA * 0.8) return;
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
  const d = Math.hypot(dx, dz);
  const min = radioCuerpo(a.def) + radioCuerpo(b.def);
  if (d >= min) return;
  const nx = d > 1e-4 ? dx / d : Math.sin(a.yaw), nz = d > 1e-4 ? dz / d : Math.cos(a.yaw);
  const solape = min - d;
  const pa = a.def.movilidad.peso, pb = b.def.movilidad.peso;
  const fa = pb / (pa + pb), fb = pa / (pa + pb);
  a.pos.x -= nx * solape * fa; a.pos.z -= nz * solape * fa;
  b.pos.x += nx * solape * fb; b.pos.z += nz * solape * fb;
}

export function friccion(l, valor) {
  const v = Math.hypot(l.vel.x, l.vel.z);
  if (v < 1e-4) { l.vel.x = 0; l.vel.z = 0; return; }
  const nv = Math.max(0, v - valor * DT);
  l.vel.x *= nv / v; l.vel.z *= nv / v;
}

export function acelerarHacia(l, objX, objZ, aceleracion) {
  const dx = objX - l.vel.x, dz = objZ - l.vel.z;
  const d = Math.hypot(dx, dz);
  const paso = aceleracion * DT;
  if (d <= paso) { l.vel.x = objX; l.vel.z = objZ; }
  else { l.vel.x += (dx / d) * paso; l.vel.z += (dz / d) * paso; }
}
