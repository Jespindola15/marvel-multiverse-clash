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
  // 0.6: sonidos propios de cada poder (síntesis original).
  telarana: (t) => { ruido(t, 0.14, { tipo: "bandpass", f: 3200, q: 4, fFin: 900, pico: 0.45 }); tono(t, 0.08, { f: 1400, fFin: 600, tipo: "triangle", pico: 0.06 }); },
  repulsor: (t) => { tono(t, 0.22, { f: 1800, fFin: 320, tipo: "sawtooth", pico: 0.07 }); ruido(t, 0.16, { tipo: "bandpass", f: 2400, q: 1.5, fFin: 500, pico: 0.35 }); },
  misil: (t) => { ruido(t, 0.5, { tipo: "bandpass", f: 500, q: 1, fFin: 2500, pico: 0.25 }); },
  explosion: (t, k) => { ruido(t, 0.6, { f: 1200, fFin: 80, pico: 0.9 * k }); tono(t, 0.5, { f: 70, fFin: 30, pico: 0.7 * k }); },
  trueno: (t, k) => { ruido(t, 0.05, { tipo: "highpass", f: 4000, pico: 0.9 * k }); ruido(t + 0.03, 1.2, { f: 700, fFin: 60, pico: 0.9 * k }); tono(t, 0.9, { f: 55, fFin: 30, pico: 0.6 * k }); },
  electrico: (t) => { tono(t, 0.18, { f: 90, tipo: "square", pico: 0.05 }); ruido(t, 0.18, { tipo: "highpass", f: 5000, pico: 0.25 }); },
  fuego: (t, k) => { ruido(t, 0.45, { tipo: "lowpass", f: 900, fFin: 300, pico: 0.45 * k }); ruido(t, 0.3, { tipo: "highpass", f: 3000, pico: 0.12 * k }); },
  mistico: (t) => { tono(t, 0.5, { f: 880, fFin: 1320, tipo: "sine", pico: 0.06 }); tono(t, 0.5, { f: 1320, fFin: 1760, tipo: "sine", pico: 0.04 }); ruido(t, 0.2, { tipo: "bandpass", f: 5000, q: 8, pico: 0.1 }); },
  portal: (t) => { tono(t, 0.9, { f: 120, fFin: 480, tipo: "sawtooth", pico: 0.05 }); ruido(t, 0.9, { tipo: "bandpass", f: 900, q: 3, fFin: 3000, pico: 0.2 }); },
  escudo: (t) => { tono(t, 0.3, { f: 520, fFin: 780, tipo: "triangle", pico: 0.1 }); },
  laser: (t) => { tono(t, 0.16, { f: 2400, fFin: 700, tipo: "square", pico: 0.05 }); },
  bala: (t) => { ruido(t, 0.07, { tipo: "highpass", f: 1500, pico: 0.7 }); tono(t, 0.06, { f: 180, fFin: 60, pico: 0.4 }); },
  katana: (t) => { ruido(t, 0.18, { tipo: "bandpass", f: 6000, q: 6, fFin: 2500, pico: 0.3 }); tono(t, 0.25, { f: 2200, tipo: "sine", pico: 0.03 }); },
  garra: (t) => { ruido(t, 0.12, { tipo: "bandpass", f: 4200, q: 3, fFin: 1800, pico: 0.35 }); },
  snikt: (t) => { tono(t, 0.12, { f: 1600, fFin: 2600, tipo: "triangle", pico: 0.08 }); ruido(t, 0.08, { tipo: "highpass", f: 5000, pico: 0.3 }); },
  baston: (t) => { tono(t, 0.1, { f: 420, fFin: 200, tipo: "triangle", pico: 0.25 }); ruido(t, 0.06, { tipo: "bandpass", f: 1500, q: 2, pico: 0.3 }); },
  cable: (t) => { ruido(t, 0.25, { tipo: "bandpass", f: 1800, q: 5, fFin: 4500, pico: 0.25 }); },
  radar: (t) => { tono(t, 0.6, { f: 660, fFin: 640, tipo: "sine", pico: 0.08 }); tono(t + 0.15, 0.5, { f: 990, tipo: "sine", pico: 0.03 }); },
  cinetica: (t, k) => { tono(t, 0.6, { f: 90, fFin: 260, tipo: "sawtooth", pico: 0.08 * k }); ruido(t, 0.5, { tipo: "bandpass", f: 1200, q: 2, pico: 0.4 * k }); },
  dron: (t) => { tono(t, 0.12, { f: 1300, fFin: 900, tipo: "square", pico: 0.03 }); },
  reparacion: (t) => { tono(t, 0.5, { f: 300, fFin: 900, tipo: "square", pico: 0.03 }); },
  sentido: (t) => { tono(t, 0.25, { f: 1500, tipo: "sine", pico: 0.05 }); tono(t + 0.06, 0.25, { f: 2250, tipo: "sine", pico: 0.04 }); },
  // 0.7: terreno de poder
  brotar: (t, k) => { tono(t, 0.35, { f: 48, fFin: 90, pico: 0.7 * k }); ruido(t, 0.4, { f: 300, fFin: 900, pico: 0.45 * k }); ruido(t + 0.05, 0.2, { tipo: "highpass", f: 2500, pico: 0.2 * k }); },
  arrancar: (t) => { ruido(t, 0.5, { f: 1500, fFin: 200, pico: 0.7 }); tono(t, 0.4, { f: 75, fFin: 40, pico: 0.6 }); ruido(t + 0.12, 0.3, { tipo: "highpass", f: 3000, pico: 0.25 }); },
  derrumbe: (t, k) => { ruido(t, 0.7, { f: 800, fFin: 90, pico: 0.8 * k }); for (let i = 0; i < 4; i++) ruido(t + 0.08 + i * 0.07, 0.08, { tipo: "bandpass", f: 900 + i * 300, q: 3, pico: 0.3 * k }); },
  rugido: (t) => { tono(t, 0.9, { f: 70, fFin: 52, tipo: "sawtooth", pico: 0.22 }); ruido(t, 0.9, { tipo: "bandpass", f: 300, q: 1.5, pico: 0.5 }); },
};

export function sonar(nombre, fuerza = 1) {
  if (!iniciar() || ctx.state !== "running") return;
  const f = EFECTOS[nombre];
  if (f) f(ctx.currentTime + 0.002, Math.max(0.2, Math.min(1.5, fuerza)));
}
