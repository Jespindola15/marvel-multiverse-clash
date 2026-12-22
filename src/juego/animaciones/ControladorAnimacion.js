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
// Huesos del tren superior (capa de ataque); el resto (pelvis, piernas, raíz) es la capa inferior.
const RE_SUPERIOR = /spine|neck|head|clavicle|upperarm|lowerarm|hand|finger|thumb|index|middle|ring|pinky|weapon|arma|shield|hammer|cape|capa/i;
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
    const clave = `${s.clip}|${s.desde ?? ""}|${s.desdeFinal ?? ""}|${s.hasta ?? ""}`;
    if (this.cache.has(clave)) return this.cache.get(clave);
    const base = this.originales.get(s.clip);
    if (!base) { this.faltantes.add(s.clip); return null; }
    let c = base;
    if (s.desdeFinal != null) s.desde = Math.max(0, base.duration - s.desdeFinal);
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
    this.piernas = null;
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

  // 0.9 · Capas torso/piernas: versión de un clip que solo anima el tren superior o el
  // inferior. Las piernas siguen la locomoción direccional mientras el torso ejecuta el
  // golpe (ataques que permiten desplazarse: jabs, disparos, gestos).
  clipCapa(spec, capa) {
    const base = this.clip(spec);
    if (!base) return null;
    const clave = `${base.uuid}|${capa}`;
    if (this.cache.has(clave)) return this.cache.get(clave);
    const sup = (n) => RE_SUPERIOR.test(n.split(".")[0]);
    const tracks = base.tracks.filter((t) => (capa === "sup" ? sup(t.name) : !sup(t.name)));
    const c = new THREE.AnimationClip(`${base.name}|${capa}`, base.duration, tracks);
    this.cache.set(clave, c);
    return c;
  }

  ataqueEnMovimiento(clave, spec, { duracion, fundido, reiniciar }, dirLocal, velNorm) {
    const juego = this.perfil.caminar;
    const cl = `mix:${clave}`;
    if (this.actual?.clave !== cl || reiniciar) {
      const sup = this.clipCapa(spec, "sup");
      if (!sup) return false;
      const a = this.mixer.clipAction(sup);
      a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true;
      a.timeScale = duracion ? sup.duration / duracion : 1; a.setEffectiveWeight(1); a.play();
      const piernas = {};
      for (const [d, sp] of Object.entries(juego ?? {})) {
        const ci = this.clipCapa(sp, "inf"); if (!ci) continue;
        const ai = this.mixer.clipAction(ci);
        if (!this.actual?.acciones?.includes(ai)) { ai.reset(); ai.setLoop(THREE.LoopRepeat, Infinity); ai.play(); }
        piernas[d] = ai;
      }
      const lista = [a, ...Object.values(piernas)];
      for (const prev of this.actual?.acciones ?? []) if (!lista.includes(prev)) prev.fadeOut(fundido);
      a.fadeIn(fundido);
      this.actual = { clave: cl, acciones: lista, superior: a, inicio: performance.now(), fundido };
      this.piernas = piernas;
    }
    const n = Math.hypot(dirLocal.x, dirLocal.y) || 1, dx = dirLocal.x / n, dy = dirLocal.y / n;
    let total = 0; const w = {};
    for (const d of Object.keys(this.piernas)) { const [vx, vy] = DIRS[d] ?? [0, 1]; w[d] = Math.max(0, dx * vx + dy * vy) ** 4; total += w[d]; }
    for (const [d, a] of Object.entries(this.piernas)) { a.setEffectiveWeight(total > 0 ? w[d] / total : 0); a.timeScale = THREE.MathUtils.clamp(velNorm, 0.6, 1.5); }
    return true;
  }

  // 0.10 · Locomoción mezclada por la velocidad REAL: caminar y correr (8 direcciones cada
  // uno) suenan a la vez con pesos según la rapidez, sincronizados por fase (los pies de
  // ambos ciclos caen juntos) y con la cadencia ajustada a la velocidad. Por debajo de
  // ~0,4 m/s se funde con la guardia. Así arrancar, frenar o rodear al rival no cambia de
  // clip de golpe ni patina.
  locomocionMezcla(dirLocal, vh, mov, dt) {
    const P = this.perfil;
    if (!P.caminar || !P.correr) return false;
    const cl = "loco:mezcla";
    if (this.actual?.clave !== cl) {
      const grupos = {};
      for (const tipo of ["caminar", "correr"]) for (const [d, spec] of Object.entries(P[tipo])) {
        const a = this.accion(spec); if (!a) continue;
        a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.setEffectiveWeight(0); a.play();
        grupos[`${tipo}:${d}`] = a;
      }
      const quieto = this.accion(P.idle);
      if (quieto) { quieto.reset(); quieto.setLoop(THREE.LoopRepeat, Infinity); quieto.play(); }
      const lista = [...Object.values(grupos), quieto].filter(Boolean);
      for (const prev of this.actual?.acciones ?? []) if (!lista.includes(prev)) prev.fadeOut(0.2);
      this.actual = { clave: cl, acciones: lista, quieto, inicio: performance.now() };
      this.grupos = grupos;
      this.fase ??= 0;
    }
    const caminar = mov.caminar, correr = mov.correr;
    const kCorrer = THREE.MathUtils.smoothstep(vh, caminar * 0.95, Math.max(caminar * 1.05, correr * 0.75));
    const kMover = THREE.MathUtils.smoothstep(vh, 0.15, 0.6);
    // Cadencia: ciclos por segundo mezclados (velocidad / velocidad de diseño del ciclo).
    const durC = this.grupos["caminar:F"]?.getClip().duration ?? 1, durR = this.grupos["correr:F"]?.getClip().duration ?? 0.7;
    const ritmoC = THREE.MathUtils.clamp(vh / caminar, 0.55, 1.5) / durC, ritmoR = THREE.MathUtils.clamp(vh / correr, 0.65, 1.4) / durR;
    this.fase = (this.fase + dt * (ritmoC * (1 - kCorrer) + ritmoR * kCorrer)) % 1;
    const n = Math.hypot(dirLocal.x, dirLocal.y) || 1, dx = dirLocal.x / n, dy = dirLocal.y / n;
    const pesosDir = {};
    let total = 0;
    for (const d of Object.keys(DIRS)) { const [vx, vy] = DIRS[d]; pesosDir[d] = Math.max(0, dx * vx + dy * vy) ** 4; total += pesosDir[d]; }
    const entrada = Math.min(1, (performance.now() - this.actual.inicio) / 200);
    for (const [k, a] of Object.entries(this.grupos)) {
      const [tipo, d] = k.split(":");
      const w = (total > 0 ? (pesosDir[d] ?? 0) / total : 0) * (tipo === "correr" ? kCorrer : 1 - kCorrer) * kMover * entrada;
      a.setEffectiveWeight(w);
      a.time = this.fase * a.getClip().duration;
    }
    if (this.actual.quieto) this.actual.quieto.setEffectiveWeight((1 - kMover) * entrada + (1 - entrada) * 0);
    return true;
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
  // 0.9: memoria corta del estado anterior (frenadas, giros en el sitio, variantes).
  const M = (this.mem ??= { estado: null, yaw: l.yaw, velPrev: 0, giroAcum: 0, frenado: 0, giro: 0, giroLado: "L", variante: 0 });
  const dYaw = Math.atan2(Math.sin(l.yaw - M.yaw), Math.cos(l.yaw - M.yaw));
  M.yaw = l.yaw;
  if (l.estado !== M.estado) {
    // Frenada: de correr a quieto (sin atacar) → clip de frenado corto.
    if ((M.estado === "correr" || M.velPrev > m.correr * 0.75) && (l.estado === "idle" || l.estado === "mover") && P.frenado) M.frenado = 18;
    if (l.estado === "levantarse" || l.estado === "derribado") M.variante++;
    M.estado = l.estado;
  }
  M.velPrev = vh;
  M.dt = Math.min(0.05, Math.max(0.001, (performance.now() - (M.t ?? performance.now() - 16)) / 1000)); M.t = performance.now();
  const quieto = vh < 0.6;
  // Giro en el sitio: el cuerpo rota rápido sin desplazarse (seguir al rival que rodea).
  if (quieto && (l.estado === "idle") && Math.abs(dYaw) > 0.045) { M.giroAcum += dYaw; if (Math.abs(M.giroAcum) > 0.6 && P.giro && M.giro <= 0) { M.giro = 20; M.giroLado = M.giroAcum > 0 ? "L" : "R"; M.giroAcum = 0; } }
  else if (!quieto || l.estado !== "idle") M.giroAcum *= 0.8;
  if (M.frenado > 0) M.frenado--;
  if (M.giro > 0) M.giro--;

  switch (l.estado) {
    case "idle": case "mover": case "correr":
      if (M.frenado > 0 && vh < 1.2) unaVez("frenado", P.frenado, { fundido: 0.1, duracion: 0.45 });
      else if (vh < 0.4 && M.giro > 0 && P.giro) unaVez(`giro:${M.giroLado}`, P.giro[M.giroLado], { fundido: 0.12, duracion: 0.45 });
      else if (!this.locomocionMezcla(dl, vh, m, M.dt ?? 1 / 60)) {
        if (l.estado === "correr") this.locomover("correr", dl, vh / m.correr, 0.15);
        else if (vh > 0.6) this.locomover("caminar", dl, vh / m.caminar);
        else this.reproducir("idle", P.idle, { fundido: 0.25 });
      }
      break;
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
      // 0.10: rodada desde el suelo (recuperación activa).
      if (l.rodadaSuelo && P.rodadaSuelo) { unaVez("rodadaSuelo", P.rodadaSuelo, { fundido: 0.06, duracion: m.esquiva.frames / 60 + 0.1 }); break; }
      const d = aLocal(l.esquivaDir.x, l.esquivaDir.z, l.yaw);
      const lado = d.x >= 0 ? "L" : "R";
      const frames = m.esquiva.frames;
      if (l.f <= frames * 0.5) unaVez(`esq:${lado}`, elegir(P.esquiva, lado), { fundido: 0.04, duracion: (frames * 0.5) / 60 });
      else unaVez(`esqFin:${lado}`, elegir(P.esquivaFin, lado), { fundido: 0.08, duracion: (frames * 0.5) / 60 + 0.1 });
      break;
    }
    case "dashAereo": this.reproducir("dashAereo", P.dashAereo, { fundido: 0.06 }); break;
    case "bloqueo": case "bloqueoStun": this.reproducir("bloqueo", P.bloqueo, { fundido: 0.08 }); break;
    case "golpeado": {
      // 0.9: reacción según el lado del golpe (espalda / izquierda / derecha / frente) y su
      // intensidad (leve: capa procedural sobre la guardia; media y fuerte: clip propio).
      // Cada golpe reinicia la reacción (f === 1) y dura lo mismo que el hitstun.
      const R = P.reacciones ?? {};
      const lado = l.ladoGolpe ?? { x: 0, y: 1 };
      let spec = null, k = "leve";
      if (l.golpeEspalda && R.espalda) { spec = R.espalda; k = "espalda"; }
      else if (Math.abs(lado.x) > 0.6 && (R.izquierda || R.derecha)) { spec = lado.x > 0 ? R.izquierda : R.derecha; k = lado.x > 0 ? "izq" : "der"; }
      else if ((l.golpeFuerte || l.nivelGolpe >= 3) && P.golpeFuerte) { spec = P.golpeFuerte; k = "fuerte"; }
      else if (l.nivelGolpe >= 2 && R.medio) { spec = R.medio; k = "medio"; }
      const dur = Math.max(0.25, (l.hitstun + l.f) / 60);
      if (spec) unaVez(`golpe:${k}:${l.combo}`, spec, { fundido: 0.05, reiniciar: l.f === 1, duracion: dur });
      else this.reproducir("golpeLigero", P.golpeLigero ?? P.idle, { fundido: 0.08 });
      break;
    }
    case "agarrado": this.reproducir("agarrado", P.agarrado ?? P.lanzado, { fundido: 0.1 }); break;
    case "lanzado": this.reproducir("lanzado", P.lanzado, { fundido: 0.08 }); break;
    case "derribado": unaVez(`derribado:${l.golpeEspalda ? "B" : "F"}`, elegir(P.derribado, l.golpeEspalda ? "B" : "F"), { fundido: 0.12 }); break;
    case "levantarse": {
      // 0.9: varias formas de levantarse (de espaldas, de lado, boca abajo), alternadas.
      const vs = P.levantarseVariantes;
      const spec = vs?.length ? vs[M.variante % vs.length] : P.levantarse;
      unaVez(`levantarse:${M.variante % (vs?.length || 1)}`, spec, { fundido: 0.1, duracion: 30 / 60 + 0.1 });
      break;
    }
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
      // 0.9: si el ataque deja moverse y el personaje se desplaza, piernas y torso van por
      // separado (camina/corre mientras golpea o dispara).
      const opts = { bucle: !!seg.bucle, duracion: seg.bucle ? null : seg.frames / 60, fundido: i === 0 ? 0.06 : 0.1, reiniciar: l.f === 1 && i === 0 };
      const enMovimiento = a.movil > 0 && l.enSuelo && vh > 0.9 && !seg.bucle && this.perfil.caminar;
      if (!(enMovimiento && this.ataqueEnMovimiento(`atk:${a.id}:${i}`, seg, opts, dl, vh / m.caminar))) unaVez(`atk:${a.id}:${i}`, seg, opts);
      // Ritmo artístico: el tiempo del clip lo fija la misma curva que usa la simulación.
      if (seg.ritmo && (this.actual?.superior ?? this.actual?.acciones[0])) {
        const acc = this.actual.superior ?? this.actual.acciones[0];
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

// 0.9 · Capa de mirada: columna, cuello y cabeza giran hacia donde apunta el luchador
// (mira del jugador o rival de la CPU), repartiendo el giro y con límites. Así puede
// desplazarse en una dirección mientras mira/apunta a otra. Se desactiva en reacciones,
// derribos y animaciones de cuerpo entero que giran (acrobacias).
const ESTADOS_MIRADA = new Set(["idle", "mover", "correr", "bloqueo", "ataque", "vuelo", "caida", "salto"]);
const qMira = new THREE.Quaternion(), eMira = new THREE.Euler(0, 0, 0, "YXZ");
const qRaizTmp = new THREE.Quaternion(), qMundoTmp = new THREE.Quaternion(), qInvTmp = new THREE.Quaternion(), qPadreTmp = new THREE.Quaternion();
ControladorAnimacion.prototype.capaMirada = function capaMirada(l, dt) {
  const H = this.huesos;
  if (!H) return;
  const M = (this.mira ??= { yaw: 0, pitch: 0 });
  let yawObj = 0, pitchObj = 0;
  const activo = ESTADOS_MIRADA.has(l.estado) && !(l.ataque && (l.ataque.sinMirada || l.ataque.definitivo)) && l.apunte;
  if (activo) {
    const d = Math.atan2(l.apunte.x, l.apunte.z) - l.yaw;
    yawObj = THREE.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -0.9, 0.9);
    pitchObj = THREE.MathUtils.clamp(-Math.asin(THREE.MathUtils.clamp(l.apunte.y, -1, 1)), -0.5, 0.5) * 0.6;
  }
  const k = 1 - Math.exp(-(dt || 1 / 60) * 10);
  M.yaw += (yawObj - M.yaw) * k; M.pitch += (pitchObj - M.pitch) * k;
  if (Math.abs(M.yaw) + Math.abs(M.pitch) < 0.01) return;
  // Rotación expresada en el espacio del personaje (raíz): eje Y = vertical, X = lateral.
  // q_local' = P⁻¹ · R · P · q_local, con P = orientación mundo del padre.
  this.raiz?.updateMatrixWorld(true);
  const qRaiz = this.raiz ? this.raiz.getWorldQuaternion(qRaizTmp) : qRaizTmp.identity();
  const aplicar = (hueso, f) => {
    if (!hueso?.parent) return;
    eMira.set(M.pitch * f, M.yaw * f, 0);
    const R = qMira.setFromEuler(eMira);
    const Rm = qMundoTmp.copy(qRaiz).multiply(R).multiply(qInvTmp.copy(qRaiz).invert()); // a mundo
    const P = hueso.parent.getWorldQuaternion(qPadreTmp);
    const Pi = qInvTmp.copy(P).invert();
    hueso.quaternion.premultiply(Pi.multiply(Rm).multiply(P));
    hueso.updateMatrixWorld(true);
  };
  const n = H.columna.length || 1;
  H.columna.forEach((b) => aplicar(b, 0.45 / n));
  aplicar(H.cuello, 0.25);
  aplicar(H.cabeza, 0.3);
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
