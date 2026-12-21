import { puntoLocal, distPuntoSegmentoVertical } from "../motor/vec.js";
import { socketMundo } from "../poderes/sockets.js";

// Hurtbox: cápsula vertical desde los tobillos hasta la cabeza.
export function hurtbox(l) {
  const hb = l.def.hurtbox;
  return { base: l.pos, yMin: 0.25, yMax: hb.alto - hb.radio * 0.5, radio: hb.radio };
}

// Hitbox de un golpe en espacio mundo (esfera anclada a la orientación del atacante).
export function hitboxMundo(l, g) {
  return { centro: puntoLocal(l.pos, l.yaw, g.adelante, g.alto, g.lateral), radio: g.radio };
}

export function esferaContraCapsula(centro, radio, cap) {
  return distPuntoSegmentoVertical(centro, cap.base, cap.yMin, cap.yMax) <= radio + cap.radio;
}

// Golpes de "segmento" (tentáculos, látigos): una cadena de esferas desde el pecho
// del atacante a lo largo de la dirección del ataque (3D, sigue la mira), que crece
// durante `crecer` frames antes del primer frame activo. El render dibuja el
// tentáculo con EXACTAMENTE estos puntos, así lo que se ve coincide con lo que golpea.
export function segmentoTentaculo(l, g, f = l.f) {
  const s = g.segmento;
  const inicio = g.desde - (s.crecer ?? 4);
  const progreso = Math.max(0, Math.min(1, (f - inicio + 1) / Math.max(1, s.crecer ?? 4)));
  const retraer = f > g.hasta ? Math.max(0, 1 - (f - g.hasta) / (s.retraer ?? 6)) : 1;
  const largo = s.largo * progreso * retraer;
  const base = l.dirAtaque ?? { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) };
  // Rotación lateral (abanico) y elevación relativas a la dirección del ataque.
  const ang = s.angulo ?? 0, elev = s.elevacion ?? 0;
  const h = Math.hypot(base.x, base.z) || 1;
  let yaw = Math.atan2(base.x / h, base.z / h) + ang;
  let pitch = Math.asin(Math.max(-1, Math.min(1, base.y))) + elev;
  if (s.horizontal) pitch = elev;
  const dir = { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) };
  const origen = puntoLocal(l.pos, l.yaw, s.origenAdelante ?? 0.35, s.origenAlto ?? l.def.hurtbox.alto * 0.62, s.origenLateral ?? 0);
  return { origen, dir, largo, radio: g.radio };
}

export function puntosSegmento(seg) {
  const n = Math.max(1, Math.ceil(seg.largo / (seg.radio * 1.2)));
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const t = (seg.largo * i) / n;
    pts.push({ x: seg.origen.x + seg.dir.x * t, y: seg.origen.y + seg.dir.y * t, z: seg.origen.z + seg.dir.z * t });
  }
  return pts;
}

// Hitboxes activas del ataque en curso para el frame actual.
export function hitboxesActivas(l) {
  if (l.estado !== "ataque" || !l.ataque) return [];
  const out = [];
  l.ataque.golpes.forEach((g, i) => {
    if (l.f < g.desde || l.f > g.hasta) return;
    if (g.barrido) {
      // 0.6: colisión barrida (garras, katanas, bastones): esferas a lo largo de la
      // trayectoria real del hueso entre el frame anterior y el actual, más la hoja
      // (de la mano a la punta) en el frame actual. El rastro visual usa los mismos huesos.
      const p1 = socketMundo(l, g.barrido), p0 = socketMundo(l, g.barrido, Math.max(1, l.f - 1));
      const r = g.radio;
      const tramo = (a, b) => {
        const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.max(1, Math.ceil(d / (r * 0.9)));
        for (let k = 0; k <= n; k++) { const t = k / n; out.push({ indice: i, golpe: g, centro: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }, radio: r, barrido: true }); }
      };
      tramo(p0, p1);
      if (g.base) tramo(socketMundo(l, g.base), p1);
    } else if (g.socket) {
      // Golpe anclado a un hueso (puño, pie, martillo): la esfera sigue a ese hueso.
      const c = socketMundo(l, g.socket);
      const ex = g.extension ?? 0;
      out.push({ indice: i, golpe: g, centro: { x: c.x + Math.sin(l.yaw) * ex, y: c.y, z: c.z + Math.cos(l.yaw) * ex }, radio: g.radio });
    } else if (g.segmento) {
      const seg = segmentoTentaculo(l, g);
      for (const c of puntosSegmento(seg)) out.push({ indice: i, golpe: g, centro: c, radio: g.radio, punta: seg });
    } else out.push({ indice: i, golpe: g, ...hitboxMundo(l, g) });
  });
  return out;
}
