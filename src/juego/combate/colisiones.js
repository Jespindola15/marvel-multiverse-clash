import { puntoLocal, distPuntoSegmentoVertical } from "../motor/vec.js";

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
    if (g.segmento) {
      const seg = segmentoTentaculo(l, g);
      for (const c of puntosSegmento(seg)) out.push({ indice: i, golpe: g, centro: c, radio: g.radio, punta: seg });
    } else out.push({ indice: i, golpe: g, ...hitboxMundo(l, g) });
  });
  return out;
}
