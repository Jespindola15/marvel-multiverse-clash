// Sockets: puntos de anclaje en huesos del esqueleto, disponibles en la simulación.
//
// Las tablas (src/datos/generado/sockets.js) contienen la posición de cada hueso
// relevante (manos, pecho, cabeza, pies, armas, garras…) en cada clip de ataque,
// medida sobre el GLB real. Aquí se convierte el frame actual del ataque en tiempo de
// clip (la misma cuenta que hace ControladorAnimacion), se interpola la muestra y se
// pasa a coordenadas de mundo. Es puro y determinista: no depende del render.
//
// Así un repulsor sale de la palma que se ve en pantalla, un corte de garras barre la
// trayectoria real de la mano y una telaraña nace en la muñeca.

import { SOCKETS } from "../../datos/generado/sockets.js";

const ALIAS = { munecaD: "manoD", munecaI: "manoI", espalda: "pecho" };

export const tablaSockets = (id) => SOCKETS[id] ?? null;

// Altura en metros del modelo en el juego (sim y render la comparten).
export const alturaModelo = (def) => def.modelo?.altura ?? def.apariencia?.altura ?? def.hurtbox?.alto ?? 1.9;

// Clip y tiempo (s) que muestra el luchador en el frame `f` de su ataque.
export function clipEnFrame(ataque, f) {
  const segs = Array.isArray(ataque?.anim) ? ataque.anim : ataque?.anim ? [ataque.anim] : [];
  let resto = Math.max(1, f);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const ultimo = i === segs.length - 1;
    if (resto <= s.frames || ultimo) {
      const vel = s.velocidad ?? 1;
      if (s.ritmo) return { clip: s.clip, t: tiempoConRitmo(s, resto) };
      let t = (s.desde ?? 0) + ((resto - 1) / 60) * vel;
      const fin = s.hasta ?? t;
      if (s.bucle && fin > (s.desde ?? 0)) t = (s.desde ?? 0) + ((t - (s.desde ?? 0)) % (fin - (s.desde ?? 0)));
      else t = Math.min(t, fin);
      return { clip: s.clip, t };
    }
    resto -= s.frames;
  }
  return null;
}

// Tiempo de clip con ritmo artístico en el frame local `k` (1..frames) de un segmento.
export function tiempoConRitmo(s, k) {
  const desde = s.desde ?? 0, fin = s.hasta ?? desde, r = s.ritmo, vel = s.velocidad ?? 1;
  // Mismo redondeo que golpeEn: el primer frame activo muestra exactamente el impacto.
  const fImp = Math.max(2, Math.round(((r.impacto - desde) / vel) * 60));
  if (k <= fImp) return desde + (r.impacto - desde) * Math.pow((k - 1) / (fImp - 1), r.anticipacion);
  const ret = r.retencion;
  if (k <= fImp + ret) return r.impacto;
  const resto = Math.max(1, s.frames - fImp - ret);
  const u = Math.min(1, (k - fImp - ret) / resto);
  return r.impacto + (fin - r.impacto) * (1 - (1 - u) * (1 - u));
}

function muestra(datos, hz, t, out) {
  const n = datos.length / 3;
  const x = Math.max(0, Math.min(n - 1, t * hz));
  const i = Math.floor(x), j = Math.min(n - 1, i + 1), k = x - i;
  out.x = datos[i * 3] + (datos[j * 3] - datos[i * 3]) * k;
  out.y = datos[i * 3 + 1] + (datos[j * 3 + 1] - datos[i * 3 + 1]) * k;
  out.z = datos[i * 3 + 2] + (datos[j * 3 + 2] - datos[i * 3 + 2]) * k;
  return out;
}

// Posición del socket en espacio del personaje (metros; adelante +Z, izquierda +X).
export function socketLocal(def, nombre, ataque = null, f = 1) {
  const tabla = SOCKETS[def.id];
  const s = ALIAS[nombre] && !tabla?.reposo?.[nombre] ? ALIAS[nombre] : nombre;
  const h = alturaModelo(def);
  const out = { x: 0, y: 0, z: 0 };
  if (!tabla || !tabla.reposo[s]) {
    // Sin tabla (rig procedural): aproximación por proporciones.
    const fijo = { manoD: [-0.2, 0.55, 0.3], manoI: [0.2, 0.55, 0.3], pecho: [0, 0.72, 0.1], cabeza: [0, 0.9, 0.05], pieD: [-0.1, 0.05, 0.1], pieI: [0.1, 0.05, 0.1], pelvis: [0, 0.52, 0] }[s] ?? [0, 0.6, 0.3];
    return { x: fijo[0] * h, y: fijo[1] * h, z: fijo[2] * h };
  }
  const ce = ataque ? clipEnFrame(ataque, f) : null;
  const c = ce && tabla.clips[ce.clip];
  if (c && c[s]) muestra(c[s], tabla.hz, ce.t, out);
  else { const r = tabla.reposo[s]; out.x = r[0]; out.y = r[1]; out.z = r[2]; }
  out.x *= h; out.y *= h; out.z *= h;
  return out;
}

// Socket en mundo para un luchador en su frame actual (o en `f`).
export function socketMundo(l, nombre, f = l.f) {
  const ataque = l.estado === "ataque" ? l.ataque : null;
  const v = socketLocal(l.def, nombre, ataque, f);
  const s = Math.sin(l.yaw), c = Math.cos(l.yaw);
  return { x: l.pos.x + v.x * c + v.z * s, y: l.pos.y + v.y, z: l.pos.z - v.x * s + v.z * c };
}

// Socket en espacio del personaje a un tiempo de clip concreto (para herramientas y ajustes).
export function socketEnTiempo(def, nombre, clip, t) {
  const tabla = SOCKETS[def.id], c = tabla?.clips[clip];
  if (!c || !c[nombre]) return null;
  const out = muestra(c[nombre], tabla.hz, t, { x: 0, y: 0, z: 0 });
  const h = alturaModelo(def);
  return { x: out.x * h, y: out.y * h, z: out.z * h };
}

// 0.10 · Root motion: desplazamiento horizontal (m, espacio del personaje: x izquierda,
// z adelante) que la animación del ataque recorre entre los frames f-1 y f.
function raizEn(c, hz, t) {
  const d = c.raiz, n = d.length / 2;
  const x = Math.max(0, Math.min(n - 1, t * hz)), i = Math.floor(x), j = Math.min(n - 1, i + 1), k = x - i;
  return { x: d[i * 2] + (d[j * 2] - d[i * 2]) * k, z: d[i * 2 + 1] + (d[j * 2 + 1] - d[i * 2 + 1]) * k };
}
export function deltaRaiz(def, ataque, f) {
  const tabla = SOCKETS[def.id];
  if (!tabla || f < 2) return null;
  const a = clipEnFrame(ataque, f - 1), b = clipEnFrame(ataque, f);
  if (!a || !b || a.clip !== b.clip) return null;           // cambio de segmento: sin salto
  const c = tabla.clips[b.clip];
  if (!c?.raiz) return null;
  const h = alturaModelo(def);
  const p0 = raizEn(c, tabla.hz, a.t), p1 = raizEn(c, tabla.hz, b.t);
  return { x: (p1.x - p0.x) * h, z: (p1.z - p0.z) * h };
}
// Recorrido total (m) de la raíz durante un ataque: decide si usa root motion.
export function recorridoRaiz(def, ataque) {
  let total = 0, adelante = 0;
  for (let f = 2; f <= ataque.duracion; f++) {
    const d = deltaRaiz(def, ataque, f);
    if (!d) continue;
    total += Math.hypot(d.x, d.z); adelante += d.z;
  }
  return { total, adelante };
}
