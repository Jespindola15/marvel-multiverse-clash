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

// Hitboxes activas del ataque en curso para el frame actual.
export function hitboxesActivas(l) {
  if (l.estado !== "ataque" || !l.ataque) return [];
  const out = [];
  l.ataque.golpes.forEach((g, i) => {
    if (l.f >= g.desde && l.f <= g.hasta) out.push({ indice: i, golpe: g, ...hitboxMundo(l, g) });
  });
  return out;
}
