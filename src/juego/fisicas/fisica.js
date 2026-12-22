import { DT } from "../motor/constantes.js";

// Física cinemática simple y determinista para luchadores:
// gravedad por personaje, suelo + plataformas (tope de obstáculos),
// colisión lateral con obstáculos y límite circular de la arena.

// ---- Colisionadores de escenario: cilindros { r } o cajas alineadas { ancho, prof } ----
export const esCaja = (o) => o.forma === "caja";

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

export function alturaSuelo(escenario, pos, radio = 0) {
  let h = 0;
  for (const o of escenario.obstaculos) {
    // Se considera "encima" si el centro está sobre el tope y venía desde arriba.
    if (distanciaBorde(o, pos.x, pos.z) < radio * 0.35 && pos.y >= o.h - 0.3) h = Math.max(h, o.h);
  }
  return h;
}

export function puntoDentroObstaculo(escenario, p, margen = 0) {
  return escenario.obstaculos.some((o) => p.y < o.h && distanciaBorde(o, p.x, p.z) < margen);
}

export function integrar(l, escenario, factorGravedad = 1) {
  const m = l.def.movilidad;
  if (!l.enSuelo && factorGravedad > 0) {
    l.vel.y -= m.gravedad * factorGravedad * DT;
    if (l.vel.y < -m.velCaidaMax) l.vel.y = -m.velCaidaMax;
  }
  l.pos.x += l.vel.x * DT;
  l.pos.y += l.vel.y * DT;
  l.pos.z += l.vel.z * DT;

  if (l.paredReciente > 0) l.paredReciente--;
  resolverObstaculos(l, escenario);
  limitarArena(l, escenario);

  const suelo = alturaSuelo(escenario, l.pos, l.def.hurtbox.radio);
  l.aterrizo = false;
  if (l.pos.y <= suelo && l.vel.y <= 0) {
    if (!l.enSuelo) { l.aterrizo = true; l.velImpacto = l.vel.y; }
    l.pos.y = suelo;
    l.vel.y = 0;
    l.enSuelo = true;
  } else if (l.pos.y > suelo + 0.02) {
    l.enSuelo = false;
  }
}

export function resolverObstaculos(l, escenario) {
  const radio = l.def.hurtbox.radio;
  for (const o of escenario.obstaculos) {
    if (l.pos.y >= o.h - 0.05) continue;
    const d = distanciaBorde(o, l.pos.x, l.pos.z);
    if (d < radio) {
      const n = normalFuera(o, l.pos.x, l.pos.z);
      const empuje = radio - d;
      l.pos.x += n.x * empuje;
      l.pos.z += n.z * empuje;
      const vn = l.vel.x * n.x + l.vel.z * n.z;
      if (vn < 0) { l.vel.x -= vn * n.x; l.vel.z -= vn * n.z; }
      l.contraPared = true;
      // Datos de la pared tocada (para adherirse a paredes escalables).
      l.normalPared = n; l.paredId = o.escalable ? o.id : null; l.paredAlto = o.h; l.paredReciente = 3;
    }
  }
}

export function limitarArena(l, escenario) {
  const max = escenario.radioArena - l.def.hurtbox.radio;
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
