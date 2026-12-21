// Comando de entrada por frame. Es el ÚNICO canal por el que jugador, CPU
// y (en el futuro) la red controlan a un luchador. Es plano y serializable.
//  mx, mz: dirección de movimiento en espacio mundo (magnitud 0..1)
//  ax, ay, az: dirección de apuntado (vector unitario de la mira; 0,0,0 = sin mira)
//  botones con flanco (true solo el frame en que se pulsan):
//    L ligero (clic izq) · H pesado (clic der) · S especial direccional (Q)
//    A habilidad de área (E) · M habilidad de movilidad (R) · U definitivo (F)
//    G agarre · salto · esquiva · lock
//  botones mantenidos: bloqueo, correr, saltoMantener, descender (Ctrl: bajar en vuelo / caída rápida),
//    pesadoMantener (clic derecho sostenido: ataques cargados)
export const BOTONES_FLANCO = ["L", "H", "S", "A", "M", "G", "U", "salto", "esquiva", "lock"];
export const BOTONES_MANTENIDOS = ["bloqueo", "correr", "saltoMantener", "descender", "pesadoMantener"];

export function entradaVacia() {
  return {
    mx: 0, mz: 0, ax: 0, ay: 0, az: 0,
    L: false, H: false, S: false, A: false, M: false, G: false, U: false,
    salto: false, esquiva: false, lock: false,
    bloqueo: false, correr: false, saltoMantener: false, descender: false, pesadoMantener: false,
  };
}

const q = (v) => Math.round((Math.max(-1, Math.min(1, v)) + 1) * 127.5);
const dq = (b) => { const v = b / 127.5 - 1; return Math.abs(v) < 0.01 ? 0 : v; };

// Empaquetado compacto (red / replays): movimiento 2 bytes, mira 2 bytes (yaw, pitch), 13 bits.
export function codificar(e) {
  let bits = 0;
  [...BOTONES_FLANCO, ...BOTONES_MANTENIDOS].forEach((b, i) => { if (e[b]) bits |= 1 << i; });
  const hayMira = e.ax || e.ay || e.az;
  const yaw = hayMira ? Math.atan2(e.ax, e.az) / Math.PI : 0;
  const pitch = hayMira ? Math.asin(Math.max(-1, Math.min(1, e.ay))) / (Math.PI / 2) : 0;
  return [q(e.mx), q(e.mz), hayMira ? q(yaw) : 255, q(pitch), bits];
}

export function decodificar([qx, qz, qyaw, qpitch, bits]) {
  const e = entradaVacia();
  e.mx = dq(qx); e.mz = dq(qz);
  if (qyaw !== 255) {
    const yaw = dq(qyaw) * Math.PI, pitch = dq(qpitch) * (Math.PI / 2);
    e.ax = Math.sin(yaw) * Math.cos(pitch); e.ay = Math.sin(pitch); e.az = Math.cos(yaw) * Math.cos(pitch);
  }
  [...BOTONES_FLANCO, ...BOTONES_MANTENIDOS].forEach((b, i) => { e[b] = !!(bits & (1 << i)); });
  return e;
}
