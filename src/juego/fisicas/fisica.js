import { DT } from "../motor/constantes.js";

// Física cinemática simple y determinista para luchadores:
// gravedad por personaje, suelo + plataformas (tope de obstáculos),
// colisión lateral con obstáculos y límite circular de la arena.

export function alturaSuelo(escenario, pos, radio = 0) {
  let h = 0;
  for (const o of escenario.obstaculos) {
    const d = Math.hypot(pos.x - o.x, pos.z - o.z);
    // Se considera "encima" si el centro está sobre el tope y venía desde arriba.
    if (d < o.r + radio * 0.35 && pos.y >= o.h - 0.3) h = Math.max(h, o.h);
  }
  return h;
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

  resolverObstaculos(l, escenario);
  limitarArena(l, escenario);

  const suelo = alturaSuelo(escenario, l.pos, l.def.hurtbox.radio);
  l.aterrizo = false;
  if (l.pos.y <= suelo && l.vel.y <= 0) {
    if (!l.enSuelo) l.aterrizo = true;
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
    const dx = l.pos.x - o.x, dz = l.pos.z - o.z;
    const d = Math.hypot(dx, dz);
    const min = o.r + radio;
    if (d < min) {
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      l.pos.x = o.x + nx * min;
      l.pos.z = o.z + nz * min;
      const vn = l.vel.x * nx + l.vel.z * nz;
      if (vn < 0) { l.vel.x -= vn * nx; l.vel.z -= vn * nz; }
      l.contraPared = true;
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
    l.contraPared = true;
  }
}

// Empuje entre cuerpos para que no se superpongan (solo si se solapan en altura).
export function separar(a, b) {
  const altoA = a.def.hurtbox.alto, altoB = b.def.hurtbox.alto;
  if (a.pos.y > b.pos.y + altoB * 0.8 || b.pos.y > a.pos.y + altoA * 0.8) return;
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
  const d = Math.hypot(dx, dz);
  const min = (a.def.hurtbox.radio + b.def.hurtbox.radio) * 0.92;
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
