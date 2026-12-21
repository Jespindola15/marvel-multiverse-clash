// Interpolación entre el estado previo y el actual de la simulación para
// renderizar suave a cualquier tasa de refresco (paso fijo de 60 Hz).
export function interpolarPos(l, alpha) {
  const a = l.posPrevia, b = l.pos;
  return { x: a.x + (b.x - a.x) * alpha, y: a.y + (b.y - a.y) * alpha, z: a.z + (b.z - a.z) * alpha };
}

export function interpolarYaw(l, alpha) {
  let d = l.yaw - l.yawPrevio;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return l.yawPrevio + d * alpha;
}
