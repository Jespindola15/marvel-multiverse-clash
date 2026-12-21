import * as THREE from "three";
import { tiempoConRitmo } from "../poderes/sockets.js";

// Controlador de animaciones esqueléticas reutilizable para todo el roster.
// Traduce el estado de la simulación a pistas del AnimationMixer:
//  - Locomoción direccional (8 direcciones mezclando los clips F/B/LF/RF/LB/RB
//    originales) con mezcla caminar↔correr por velocidad.
//  - Salto/caída/aterrizaje direccionales.
//  - Ataques y habilidades: ventanas de clip [desde, hasta] reescaladas a la
//    duración exacta de la frame data → el impacto visual coincide con el hitbox.
//  - Reacciones según la dirección del golpe, KO direccional, hitstop (congela).
//  - Crossfades configurables. El root motion ya viene bloqueado del pipeline:
//    la posición la decide siempre la simulación.
//
// `perfil` (en datos del personaje, campo modelo.animaciones) describe qué clip
// usar para cada cosa. Un clip puede ser "Nombre" o { clip, desde, hasta, bucle, velocidad }.

const FPS_CLIP = 24;
const DIRS = { F: [0, 1], B: [0, -1], LF: [0.7071, 0.7071], RF: [-0.7071, 0.7071], LB: [0.7071, -0.7071], RB: [-0.7071, -0.7071], L: [1, 0], R: [-1, 0] };

export class ControladorAnimacion {
  constructor(raiz, clips, perfil) {
    this.mixer = new THREE.AnimationMixer(raiz);
    this.perfil = perfil;
    this.originales = new Map(clips.map((c) => [c.name, c]));
    this.cache = new Map();
    this.actual = null;           // { clave, acciones: [{accion, peso}] }
    this.locomocion = null;       // acciones por dirección para mezclar
    this.faltantes = new Set();
  }

  // Devuelve (y cachea) el AnimationClip para una especificación de perfil.
  clip(spec) {
    if (!spec) return null;
    const s = typeof spec === "string" ? { clip: spec } : spec;
    const clave = `${s.clip}|${s.desde ?? ""}|${s.hasta ?? ""}`;
    if (this.cache.has(clave)) return this.cache.get(clave);
    const base = this.originales.get(s.clip);
    if (!base) { this.faltantes.add(s.clip); return null; }
    let c = base;
    if (s.desde != null || s.hasta != null) {
      const ini = Math.round((s.desde ?? 0) * FPS_CLIP), fin = Math.round((s.hasta ?? base.duration) * FPS_CLIP);
      c = THREE.AnimationUtils.subclip(base, clave, ini, Math.max(ini + 1, fin), FPS_CLIP);
    }
    if (s.enSitio) c = enSitio(c === base ? base.clone() : c);
    this.cache.set(clave, c);
    return c;
  }

  accion(spec) {
    const c = this.clip(spec);
    return c ? this.mixer.clipAction(c) : null;
  }

  // Reproduce una pista única con crossfade. `duracion` (s) reescala el clip.
  reproducir(clave, spec, { bucle = true, duracion = null, fundido = 0.15, reiniciar = false } = {}) {
    if (this.actual?.clave === clave && !reiniciar) return;
    const a = this.accion(spec);
    if (!a) return;
    const s = typeof spec === "string" ? {} : spec;
    a.enabled = true;
    a.reset();
    a.setLoop((bucle || s.bucle) && s.bucle !== false ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = true;
    a.timeScale = duracion ? a.getClip().duration / duracion : (s.velocidad ?? 1);
    a.setEffectiveWeight(1);
    a.play();
    this.fundirDesde(a, fundido);
    this.actual = { clave, acciones: [a] };
    this.locomocion = null;
  }

  fundirDesde(nueva, fundido) {
    for (const prev of this.actual?.acciones ?? []) if (prev !== nueva) prev.fadeOut(fundido);
    if (fundido > 0) nueva.fadeIn(fundido);
  }

  // Locomoción direccional: `dir` local (x lateral +izq, y adelante), `vel` 0..1+ (1 = correr).
  locomover(tipo, dirLocal, velNorm, fundido = 0.2) {
    const juego = this.perfil[tipo];
    if (!juego) return;
    const clave = `loco:${tipo}`;
    if (this.actual?.clave !== clave) {
      const acciones = {};
      for (const [d, spec] of Object.entries(juego)) {
        const a = this.accion(spec);
        if (!a) continue;
        a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.setEffectiveWeight(0); a.play();
        acciones[d] = a;
      }
      const lista = Object.values(acciones);
      // Sincroniza la fase de todos los ciclos.
      lista.forEach((a) => { a.time = 0; });
      for (const prev of this.actual?.acciones ?? []) if (!lista.includes(prev)) prev.fadeOut(fundido);
      this.actual = { clave, acciones: lista, inicio: performance.now(), fundido };
      this.locomocion = acciones;
    }
    // Pesos por similitud angular con cada dirección disponible.
    const n = Math.hypot(dirLocal.x, dirLocal.y) || 1;
    const dx = dirLocal.x / n, dy = dirLocal.y / n;
    const pesos = {};
    let total = 0;
    for (const d of Object.keys(this.locomocion)) {
      const [vx, vy] = DIRS[d] ?? [0, 1];
      const w = Math.max(0, dx * vx + dy * vy) ** 4;
      pesos[d] = w; total += w;
    }
    const entrada = Math.min(1, (performance.now() - this.actual.inicio) / 1000 / Math.max(0.01, this.actual.fundido));
    for (const [d, a] of Object.entries(this.locomocion)) {
      a.setEffectiveWeight(total > 0 ? (pesos[d] / total) * entrada : 0);
      a.timeScale = THREE.MathUtils.clamp(velNorm, 0.6, 1.5);
    }
  }

  actualizar(dt, congelado) {
    this.mixer.update(congelado ? 0 : dt);
  }

  detener() { this.mixer.stopAllAction(); }
}

// Convierte un clip a "in place": resta la deriva horizontal lineal de la pelvis
// (la simulación decide la posición; evita desplazamientos inesperados).
export function enSitio(clip) {
  for (const t of clip.tracks) {
    if (!/^pelvis(_\d+)?\.position$/i.test(t.name)) continue;
    const v = t.values, n = t.times.length;
    if (n < 2) continue;
    const t0 = t.times[0], t1 = t.times[n - 1];
    const dx = v[(n - 1) * 3] - v[0], dz = v[(n - 1) * 3 + 2] - v[2];
    for (let i = 0; i < n; i++) { const a = (t.times[i] - t0) / (t1 - t0 || 1); v[i * 3] -= dx * a; v[i * 3 + 2] -= dz * a; }
  }
  return clip;
}

// Dirección local de un vector mundo respecto a la orientación del personaje.
export function aLocal(vx, vz, yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // adelante = (s, c); izquierda = (c, -s) (convención yaw=0 → +Z, izquierda = +X)
  return { x: vx * c - vz * s, y: vx * s + vz * c };
}

// ------------------------------------------------------------------------------
// Selección de clips a partir del estado de la simulación (común a todo el roster).
const elegir = (grupo, dir) => {
  if (!grupo || typeof grupo === "string" || grupo.clip) return grupo;
  return grupo[dir] ?? grupo[dir?.[0]] ?? grupo.F ?? grupo.C ?? Object.values(grupo)[0];
};

function claveDireccion(dl, umbral = 0.35) {
  const n = Math.hypot(dl.x, dl.y);
  if (n < umbral) return "C";
  const a = Math.atan2(dl.x, dl.y); // 0 = adelante, + = izquierda
  const sector = Math.round(a / (Math.PI / 4));
  return { 0: "F", 1: "LF", 2: "L", 3: "LB", 4: "B", [-4]: "B", [-3]: "RB", [-2]: "R", [-1]: "RF" }[sector];
}

ControladorAnimacion.prototype.seguir = function seguir(l) {
  const P = this.perfil;
  const m = l.def.movilidad;
  const vh = Math.hypot(l.vel.x, l.vel.z);
  const dl = aLocal(l.vel.x, l.vel.z, l.yaw);
  const dir = claveDireccion({ x: dl.x / Math.max(vh, 1e-3) * Math.min(1, vh / 2), y: dl.y / Math.max(vh, 1e-3) * Math.min(1, vh / 2) });
  const unaVez = (clave, spec, opts = {}) => this.reproducir(clave, spec, { bucle: false, ...opts });

  switch (l.estado) {
    case "idle":
      if (vh > 0.6) this.locomover("caminar", dl, vh / m.caminar);
      else this.reproducir("idle", P.idle, { fundido: 0.25 });
      break;
    case "mover": this.locomover("caminar", dl, vh / m.caminar); break;
    case "correr": this.locomover("correr", dl, vh / m.correr, 0.15); break;
    case "salto": unaVez(`salto:${l.saltosUsados}`, elegir(P.saltoInicio, dir), { fundido: 0.08 }); break;
    case "caida": this.reproducir("caida", elegir(P.caida, dir), { fundido: 0.3 }); break;
    case "vuelo":
      // Vuelo continuo (Magneto y futuros voladores): direccional, hover y ascenso.
      if (P.vuelo) {
        const vMax = m.vuelo?.velHorizontal ?? m.correr;
        if (l.vel.y > 2.5 && P.vueloSubir) this.reproducir("vueloSubir", P.vueloSubir, { fundido: 0.25 });
        else if (vh > 1.2) this.locomover("vuelo", dl, Math.max(0.8, vh / vMax), 0.25);
        else this.reproducir("vueloQuieto", P.vueloQuieto ?? P.idle, { fundido: 0.3 });
      } else this.reproducir("caida", elegir(P.caida, dir), { fundido: 0.3 });
      break;
    case "balanceo": {
      const segs = Array.isArray(P.balanceo) ? P.balanceo : [P.balanceo ?? P.caida];
      if (segs.length > 1 && l.f <= 8) unaVez("balanceo0", segs[0], { fundido: 0.05, duracion: 8 / 60 });
      else unaVez("balanceo1", segs.at(-1), { fundido: 0.1, duracion: (l.def.movilidad.balanceo?.frames ?? 48) / 60 });
      break;
    }
    case "pared":
      if (Math.abs(l.vel.y) > 1 && P.paredMover) this.reproducir("paredMover", P.paredMover, { fundido: 0.15 });
      else this.reproducir("pared", P.pared ?? P.idle, { fundido: 0.15 });
      break;
    case "recuperacionAerea": unaVez("recAerea", P.recuperacionAerea, { fundido: 0.05 }); break;
    case "aterrizaje": unaVez("aterrizaje", elegir(P.aterrizaje, dir), { fundido: 0.06, duracion: Math.max(0.15, l.framesAterrizaje / 60 * 2) }); break;
    case "esquiva": {
      const d = aLocal(l.esquivaDir.x, l.esquivaDir.z, l.yaw);
      const lado = d.x >= 0 ? "L" : "R";
      const frames = m.esquiva.frames;
      if (l.f <= frames * 0.5) unaVez(`esq:${lado}`, elegir(P.esquiva, lado), { fundido: 0.04, duracion: (frames * 0.5) / 60 });
      else unaVez(`esqFin:${lado}`, elegir(P.esquivaFin, lado), { fundido: 0.08, duracion: (frames * 0.5) / 60 + 0.1 });
      break;
    }
    case "dashAereo": this.reproducir("dashAereo", P.dashAereo, { fundido: 0.06 }); break;
    case "bloqueo": case "bloqueoStun": this.reproducir("bloqueo", P.bloqueo, { fundido: 0.08 }); break;
    case "golpeado":
      // Golpe fuerte: clip de retroceso. Golpe ligero: pose de guardia + reacción procedural (capa aditiva).
      if (l.golpeFuerte && P.golpeFuerte) unaVez(`golpeF:${l.combo}`, P.golpeFuerte, { fundido: 0.05, reiniciar: l.f === 1, duracion: Math.max(0.25, (l.hitstun + l.f) / 60) });
      else this.reproducir("golpeLigero", P.golpeLigero ?? P.idle, { fundido: 0.08 });
      break;
    case "agarrado": this.reproducir("agarrado", P.agarrado ?? P.lanzado, { fundido: 0.1 }); break;
    case "lanzado": this.reproducir("lanzado", P.lanzado, { fundido: 0.08 }); break;
    case "derribado": unaVez("derribado", elegir(P.derribado, "F"), { fundido: 0.1 }); break;
    case "levantarse": unaVez("levantarse", P.levantarse, { fundido: 0.1, duracion: 16 / 60 + 0.15 }); break;
    case "aturdido": this.reproducir("aturdido", P.aturdido, { fundido: 0.15 }); break;
    case "ko": unaVez("ko", elegir(P.ko, "F"), { fundido: 0.1 }); break;
    case "victoria": this.reproducir("victoria", P.victoria, { fundido: 0.4 }); break;
    case "ataque": {
      const a = l.ataque;
      const anim = a?.anim;
      if (!anim) { this.reproducir("idle", P.idle); break; }
      const segs = Array.isArray(anim) ? anim : [anim];
      let acum = 0, i = 0;
      for (; i < segs.length - 1 && l.f > acum + segs[i].frames; i++) acum += segs[i].frames;
      const seg = segs[i];
      // Reescalado exacto: la ventana del clip dura lo mismo que el ataque en la simulación.
      unaVez(`atk:${a.id}:${i}`, seg, {
        bucle: !!seg.bucle, duracion: seg.bucle ? null : seg.frames / 60,
        fundido: i === 0 ? 0.06 : 0.1, reiniciar: l.f === 1 && i === 0,
      });
      // Ritmo artístico: el tiempo del clip lo fija la misma curva que usa la simulación.
      if (seg.ritmo && this.actual?.acciones[0]) {
        const acc = this.actual.acciones[0];
        acc.timeScale = 0;
        acc.time = Math.max(0, tiempoConRitmo(seg, l.f - acum) - (seg.desde ?? 0));
      }
      break;
    }
    default: this.reproducir("idle", P.idle);
  }
};

// ------------------------------------------------------------------------------
// Capa procedural de reacción a golpes ligeros (sobre el clip que esté sonando).
// Se aplica después de mixer.update: inclina columna, cuello y cabeza alejándolas
// del lado del impacto y decae en ~0,25 s. No mueve la raíz ni escala nada.
const RE_COLUMNA = /^spine_0[2-4](_\d+)?$/i, RE_CUELLO = /^neck_01(_\d+)?$/i, RE_CABEZA = /^head(_\d+)?$/i, RE_PELVIS = /^pelvis(_\d+)?$/i;
const qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler(), vTmp = new THREE.Vector3();

ControladorAnimacion.prototype.prepararHuesos = function prepararHuesos(raiz) {
  this.huesos = { columna: [], cuello: null, cabeza: null, pelvis: null };
  raiz.traverse((o) => {
    if (!o.isBone) return;
    if (RE_COLUMNA.test(o.name)) this.huesos.columna.push(o);
    else if (RE_CUELLO.test(o.name)) this.huesos.cuello = o;
    else if (RE_CABEZA.test(o.name) && !this.huesos.cabeza) this.huesos.cabeza = o;
    else if (RE_PELVIS.test(o.name) && !this.huesos.pelvis) this.huesos.pelvis = o;
  });
  this.raiz = raiz;
};

ControladorAnimacion.prototype.capaReaccion = function capaReaccion(l) {
  const H = this.huesos;
  if (!H) return;
  const ligero = l.estado === "golpeado" && !l.golpeFuerte;
  const bloqueo = l.estado === "bloqueoStun";
  if (!ligero && !bloqueo) return;
  const t = l.f / 60;
  const fuerza = (bloqueo ? 0.12 : 0.32) * Math.exp(-t * 9) * Math.sin(Math.min(1, t * 30) * Math.PI * 0.5 + 0.5);
  const lado = l.ladoGolpe ?? { x: 0, y: 1 };
  // El golpe empuja hacia atrás (alejándose de su origen) y gira hacia el lado contrario.
  const pitch = -lado.y * fuerza, roll = lado.x * fuerza * 0.8;
  const aplicar = (hueso, k) => {
    if (!hueso) return;
    eTmp.set(pitch * k, 0, roll * k);
    hueso.quaternion.multiply(qTmp.setFromEuler(eTmp));
  };
  H.columna.forEach((b) => aplicar(b, 0.6));
  aplicar(H.cuello, 0.8);
  aplicar(H.cabeza, 1.0);
};

// Protección: si un clip dejara el esqueleto fuera de los límites razonables
// (NaN, pelvis bajo el suelo o lejos del origen del personaje), se vuelve a idle.
ControladorAnimacion.prototype.validar = function validar(l) {
  const p = this.huesos?.pelvis;
  if (!p || !this.raiz) return true;
  this.raiz.updateMatrixWorld(true);
  p.getWorldPosition(vTmp);
  const rp = this.raiz.getWorldPosition(new THREE.Vector3());
  const dy = vTmp.y - rp.y, dxz = Math.hypot(vTmp.x - rp.x, vTmp.z - rp.z);
  const ok = Number.isFinite(dy + dxz) && dy > -0.4 && dxz < 2.5;
  if (!ok) {
    this.incidencias = (this.incidencias ?? 0) + 1;
    if (this.incidencias < 5) console.warn(`[animación] pose inválida en "${this.actual?.clave}" (estado ${l.estado}); se restablece idle`);
    this.actual = null;
    this.mixer.stopAllAction();
    this.reproducir("idle", this.perfil.idle, { fundido: 0 });
  }
  return ok;
};
