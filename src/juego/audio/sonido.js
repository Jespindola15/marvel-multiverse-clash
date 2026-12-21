// Sonido 100 % original y procedural (Web Audio): no usa ni imita grabaciones de
// películas o videojuegos. Cada efecto se sintetiza con ruido filtrado y osciladores.
// Se activa tras la primera interacción del usuario (política de autoplay).

let ctx = null, maestro = null, ruidoBuf = null;
const volumen = { valor: 0.55 };

function iniciar() {
  if (ctx || typeof window === "undefined" || !window.AudioContext) return ctx;
  ctx = new AudioContext();
  maestro = ctx.createDynamicsCompressor();
  maestro.threshold.value = -14; maestro.ratio.value = 4;
  const g = ctx.createGain(); g.gain.value = volumen.valor;
  maestro.connect(g).connect(ctx.destination);
  maestro.salida = g;
  ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
if (typeof window !== "undefined") {
  const arrancar = () => { iniciar(); ctx?.resume?.(); };
  window.addEventListener("pointerdown", arrancar, { once: false });
  window.addEventListener("keydown", arrancar, { once: false });
}

export function setVolumen(v) { volumen.valor = v; if (maestro?.salida) maestro.salida.gain.value = v; }

function env(nodo, t0, a, d, pico = 1) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(pico, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  nodo.connect(g);
  return g;
}

function ruido(t0, dur, { tipo = "lowpass", f = 800, q = 0.7, fFin = null, pico = 1 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = ruidoBuf;
  const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
  if (fFin) fl.frequency.exponentialRampToValueAtTime(fFin, t0 + dur);
  s.connect(fl);
  const g = env(fl, t0, 0.004, dur, pico);
  g.connect(maestro);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
}

function tono(t0, dur, { f = 120, fFin = null, tipo = "sine", pico = 0.6 } = {}) {
  const o = ctx.createOscillator(); o.type = tipo;
  o.frequency.setValueAtTime(f, t0);
  if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t0 + dur);
  const g = env(o, t0, 0.005, dur, pico);
  g.connect(maestro);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

// Biblioteca de efectos (nombres de juego, no de origen).
const EFECTOS = {
  golpe: (t, k) => { ruido(t, 0.09, { f: 1800, fFin: 400, pico: 0.5 * k }); tono(t, 0.08, { f: 160, fFin: 70, pico: 0.35 * k }); },
  golpeFuerte: (t, k) => { ruido(t, 0.22, { f: 900, fFin: 120, pico: 0.8 * k }); tono(t, 0.25, { f: 90, fFin: 38, pico: 0.8 * k }); },
  bloqueo: (t) => { ruido(t, 0.06, { tipo: "bandpass", f: 2600, q: 3, pico: 0.4 }); tono(t, 0.05, { f: 420, tipo: "triangle", pico: 0.15 }); },
  metal: (t, k) => { tono(t, 0.35, { f: 620, fFin: 560, tipo: "triangle", pico: 0.18 * k }); tono(t, 0.3, { f: 1477, tipo: "sine", pico: 0.1 * k }); ruido(t, 0.05, { tipo: "highpass", f: 3000, pico: 0.3 * k }); },
  sismo: (t, k) => { tono(t, 0.6, { f: 60, fFin: 28, pico: 0.9 * k }); ruido(t, 0.7, { f: 400, fFin: 60, pico: 0.7 * k }); },
  aplauso: (t) => { ruido(t, 0.05, { tipo: "bandpass", f: 1500, q: 1.2, pico: 1 }); tono(t, 0.4, { f: 220, fFin: 40, pico: 0.5 }); ruido(t + 0.02, 0.4, { f: 600, fFin: 80, pico: 0.4 }); },
  tentaculo: (t) => { ruido(t, 0.18, { tipo: "bandpass", f: 500, q: 2, fFin: 1600, pico: 0.35 }); tono(t, 0.15, { f: 90, fFin: 140, tipo: "sawtooth", pico: 0.06 }); },
  magnetismo: (t) => { tono(t, 0.5, { f: 110, fFin: 220, tipo: "sawtooth", pico: 0.08 }); tono(t, 0.5, { f: 113, fFin: 226, tipo: "sawtooth", pico: 0.08 }); ruido(t, 0.3, { tipo: "bandpass", f: 3000, q: 6, pico: 0.12 }); },
  rotura: (t, k) => { ruido(t, 0.35, { tipo: "highpass", f: 1200, pico: 0.5 * k }); ruido(t, 0.4, { f: 500, fFin: 100, pico: 0.5 * k }); },
  madera: (t) => { ruido(t, 0.18, { tipo: "bandpass", f: 700, q: 2.5, pico: 0.6 }); tono(t, 0.12, { f: 180, fFin: 90, tipo: "triangle", pico: 0.25 }); },
  zumbido: (t) => { tono(t, 0.25, { f: 300, fFin: 900, tipo: "square", pico: 0.04 }); },
  salto: (t, k) => { ruido(t, 0.12, { f: 600, fFin: 1600, pico: 0.15 * k }); },
  definitivo: (t) => { tono(t, 1.1, { f: 55, fFin: 110, tipo: "sawtooth", pico: 0.12 }); ruido(t, 1.0, { f: 200, fFin: 2000, pico: 0.25 }); },
  rugido: (t) => { tono(t, 0.9, { f: 70, fFin: 52, tipo: "sawtooth", pico: 0.22 }); ruido(t, 0.9, { tipo: "bandpass", f: 300, q: 1.5, pico: 0.5 }); },
};

export function sonar(nombre, fuerza = 1) {
  if (!iniciar() || ctx.state !== "running") return;
  const f = EFECTOS[nombre];
  if (f) f(ctx.currentTime + 0.002, Math.max(0.2, Math.min(1.5, fuerza)));
}
