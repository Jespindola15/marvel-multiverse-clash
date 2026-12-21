// Utilidades vectoriales mínimas sobre objetos planos {x,y,z}.
// No dependen de Three.js para que la simulación sea serializable y
// ejecutable en Node (tests y futuro servidor).
export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const copiar = (a) => ({ x: a.x, y: a.y, z: a.z });
export const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function anguloHacia(desde, hacia) {
  return Math.atan2(hacia.x - desde.x, hacia.z - desde.z);
}

export function difAngulo(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function girarHacia(actual, objetivo, maxPaso) {
  const d = difAngulo(actual, objetivo);
  return actual + clamp(d, -maxPaso, maxPaso);
}

// Vector adelante (en XZ) para una orientación yaw. yaw=0 mira hacia +Z.
export const adelante = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });

// Punto en coordenadas locales del luchador -> mundo.
export function puntoLocal(pos, yaw, adelanteM, alto, lateral = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return {
    x: pos.x + s * adelanteM + c * lateral,
    y: pos.y + alto,
    z: pos.z + c * adelanteM - s * lateral,
  };
}

// Distancia de un punto a un segmento vertical (cápsula de hurtbox).
export function distPuntoSegmentoVertical(p, base, yMin, yMax) {
  const y = clamp(p.y, base.y + yMin, base.y + yMax);
  return Math.hypot(p.x - base.x, p.y - y, p.z - base.z);
}

// Generador pseudoaleatorio determinista (mulberry32) para IA y efectos
// reproducibles: imprescindible para rollback/servidor autoritativo.
export function crearRng(semilla = 1) {
  let s = semilla >>> 0;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.estado = () => s;
  rng.fijar = (n) => { s = n >>> 0; };
  return rng;
}
