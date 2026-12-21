// Animaciones originales del proyecto (poses clave). Coordenadas de las manos/pies en
// fracciones de la altura del personaje: x + = izquierda del personaje, y = altura
// desde el suelo, z + = adelante. Mano derecha = manoD (x negativa).
// `base`: pose de partida ("idle", "hover"; null = bind). `dur`: segundos.

const k = (t, pose, extra = {}) => ({ t, pose, ...extra });
const guardiaManos = { manoD: { pos: [-0.08, 0.8, 0.16], polo: "abajo" }, manoI: { pos: [0.08, 0.81, 0.18], polo: "abajo" } };
const libres = { pieD: { libre: true }, pieI: { libre: true } };

// Garra/corte en arco (derecha); la izquierda se obtiene espejando x.
const arcoD = [
  k(0, { torso: { giro: 0 }, manoD: { pos: [-0.1, 0.8, 0.15] }, manoI: { pos: [0.1, 0.8, 0.18] } }),
  k(0.12, { torso: { giro: -28, inclina: 4 }, manoD: { pos: [-0.3, 0.98, -0.02], polo: "afuera" } }),
  k(0.22, { torso: { giro: 8, inclina: 12 }, manoD: { pos: [-0.04, 0.74, 0.42], polo: "abajo" } }, { lineal: true }),
  k(0.3, { torso: { giro: 26, inclina: 14 }, manoD: { pos: [0.2, 0.5, 0.26], polo: "abajo" } }, { lineal: true }),
  k(0.55, { torso: { giro: 0, inclina: 4 }, manoD: { pos: [-0.1, 0.8, 0.15] } }),
];
const espejar = (claves) => claves.map((c) => {
  const p = JSON.parse(JSON.stringify(c.pose));
  const swap = (a, b) => { const x = p[a], y = p[b]; delete p[a]; delete p[b]; if (x) p[b] = x; if (y) p[a] = y; };
  swap("manoD", "manoI"); swap("pieD", "pieI");
  for (const m of ["manoD", "manoI", "pieD", "pieI"]) if (p[m]?.pos) p[m].pos[0] = -p[m].pos[0];
  for (const g of ["torso", "raiz", "cabeza"]) if (p[g]?.giro) p[g].giro = -p[g].giro;
  if (p.torso?.ladeo) p.torso.ladeo = -p.torso.ladeo;
  return { ...c, pose: p };
});

const circulo = (centro, radio, t0, dur, pasos = 8, fase = 0) => Array.from({ length: pasos + 1 }, (_, i) => {
  const a = fase + (i / pasos) * Math.PI * 2;
  return [t0 + (i / pasos) * dur, [centro[0] + Math.cos(a) * radio, centro[1] + Math.sin(a) * radio, centro[2]]];
});

export const ORIGINALES = {
  lanzadoAire: { base: "idle", dur: 1.0, claves: [
    k(0, { raiz: { inclina: -24 }, torso: { inclina: -22 }, cabeza: { inclina: -20 }, manoD: { pos: [-0.36, 0.95, -0.02], polo: "abajo" }, manoI: { pos: [0.34, 0.9, 0.04], polo: "abajo" }, pieD: { pos: [-0.12, 0.2, 0.22], cuerpo: true }, pieI: { pos: [0.1, 0.08, 0.1], cuerpo: true } }),
    k(0.5, { raiz: { inclina: -28 }, manoD: { pos: [-0.32, 0.88, 0.06] }, manoI: { pos: [0.38, 0.96, -0.02] }, pieD: { pos: [-0.1, 0.1, 0.12] }, pieI: { pos: [0.12, 0.2, 0.2] } }),
    k(1.0, { raiz: { inclina: -24 }, manoD: { pos: [-0.36, 0.95, -0.02] }, manoI: { pos: [0.34, 0.9, 0.04] }, pieD: { pos: [-0.12, 0.2, 0.22] }, pieI: { pos: [0.1, 0.08, 0.1] } })] },
  // Reacción a golpe fuerte: tambaleo hacia atrás sin caer (el derribo es otra ranura).
  golpeTambaleo: { base: "idle", dur: 0.75, claves: [
    k(0, { raiz: { y: 0 } }),
    k(0.08, { raiz: { y: -0.06, inclina: -16 }, torso: { inclina: -24, giro: 10 }, cabeza: { inclina: -22 }, manoD: { pos: [-0.34, 0.86, -0.06], polo: "abajo" }, manoI: { pos: [0.3, 0.98, 0.02], polo: "abajo" } }),
    k(0.22, { raiz: { y: -0.1, inclina: -12 }, torso: { inclina: -16, giro: 6 }, cabeza: { inclina: -10 }, pieD: { pos: [-0.13, 0.0, -0.16], cuerpo: true } }),
    k(0.45, { raiz: { y: -0.12, inclina: 4 }, torso: { inclina: 14, giro: 0 }, cabeza: { inclina: 6 }, manoD: { pos: [-0.2, 0.6, 0.12] }, manoI: { pos: [0.2, 0.62, 0.1] }, pieD: { pos: [-0.13, 0.0, -0.1] } }),
    k(0.75, { raiz: { y: -0.03, inclina: 0 }, torso: { inclina: 6 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.14, 0.7, 0.1] }, manoI: { pos: [0.14, 0.7, 0.1] }, pieD: { pos: [-0.12, 0.0, -0.02] } })] },
  guardia: { base: "idle", dur: 2, claves: [k(0, { raiz: { y: -0.025 }, torso: { inclina: 6 }, ...guardiaManos }), k(1, { raiz: { y: -0.035 } }), k(2, { raiz: { y: -0.025 } })] },
  guardiaBoxeo: { base: "idle", dur: 1, claves: [
    k(0, { raiz: { y: -0.03 }, torso: { inclina: 8, giro: -12 }, manoD: { pos: [-0.06, 0.84, 0.12], polo: "abajo" }, manoI: { pos: [0.07, 0.83, 0.2], polo: "abajo" } }),
    k(0.5, { raiz: { y: -0.05 } }), k(1, { raiz: { y: -0.03 } })] },
  guardiaArana: { base: "idle", dur: 2, claves: [
    k(0, { raiz: { y: -0.17 }, torso: { inclina: 22 }, cabeza: { inclina: -18 }, manoD: { pos: [-0.22, 0.42, 0.24] }, manoI: { pos: [0.24, 0.5, 0.14] }, pieD: { pos: [-0.17, 0.02, 0.05] }, pieI: { pos: [0.17, 0.02, -0.05] } }),
    k(1, { raiz: { y: -0.19 } }), k(2, { raiz: { y: -0.17 } })] },
  guardiaHechicero: { base: "idle", dur: 2.4, claves: [
    k(0, { manoD: { pos: [-0.13, 0.69, 0.24] }, manoI: { pos: [0.1, 0.75, 0.2] } }),
    k(1.2, { manoD: { pos: [-0.1, 0.73, 0.22] }, manoI: { pos: [0.13, 0.7, 0.23] } }),
    k(2.4, { manoD: { pos: [-0.13, 0.69, 0.24] }, manoI: { pos: [0.1, 0.75, 0.2] } })] },
  dash: { base: "idle", dur: 0.45, claves: [
    k(0, { torso: { inclina: 0 } }),
    k(0.08, { raiz: { y: -0.05 }, torso: { inclina: 28 }, manoD: { pos: [-0.18, 0.55, -0.16] }, manoI: { pos: [0.18, 0.55, -0.16] } }),
    k(0.32, { raiz: { y: -0.05 }, torso: { inclina: 26 } }),
    k(0.45, { raiz: { y: 0 }, torso: { inclina: 4 }, manoD: { pos: [-0.12, 0.62, 0.08] }, manoI: { pos: [0.12, 0.62, 0.08] } })] },
  saltoAtras: { base: "idle", dur: 0.55, claves: [
    k(0, { raiz: { y: 0 } }),
    k(0.08, { raiz: { y: -0.08 }, torso: { inclina: 10 } }),
    k(0.22, { raiz: { y: 0.1, inclina: -14 }, torso: { inclina: -6 }, manoD: { pos: [-0.22, 0.75, 0.1] }, manoI: { pos: [0.22, 0.75, 0.1] }, ...libres }),
    k(0.4, { raiz: { y: -0.06, inclina: 0 }, torso: { inclina: 12 }, pieD: { libre: false }, pieI: { libre: false } }),
    k(0.55, { raiz: { y: 0 }, torso: { inclina: 4 } })] },
  embestidaCorta: { base: "idle", dur: 0.5, claves: [
    k(0, {}), k(0.1, { raiz: { y: -0.06 }, torso: { inclina: 32 }, manoD: { pos: [-0.2, 0.6, 0.28] }, manoI: { pos: [0.2, 0.6, 0.28] } }),
    k(0.38, { raiz: { y: -0.06 }, torso: { inclina: 30 } }), k(0.5, { raiz: { y: 0 }, torso: { inclina: 6 } })] },
  bloqueoBrazos: { base: "idle", dur: 1, claves: [
    k(0, { raiz: { y: -0.04 }, torso: { inclina: 10 }, cabeza: { inclina: 8 }, manoD: { pos: [0.05, 0.86, 0.17], polo: "abajo" }, manoI: { pos: [-0.05, 0.82, 0.2], polo: "abajo" } }),
    k(1, { raiz: { y: -0.045 } })] },
  victoriaPuno: { base: "idle", dur: 2.2, claves: [
    k(0, {}), k(0.35, { torso: { inclina: -8 }, cabeza: { inclina: -12 }, manoD: { pos: [-0.1, 1.16, 0.06], polo: "afuera" }, manoI: { pos: [0.16, 0.5, 0.04] } }),
    k(0.8, { manoD: { pos: [-0.1, 1.1, 0.06] } }), k(1.2, { manoD: { pos: [-0.1, 1.17, 0.06] } }), k(2.2, { manoD: { pos: [-0.1, 1.15, 0.06] } })] },
  derrotaRodilla: { base: "idle", dur: 1.6, claves: [
    k(0, {}),
    k(0.7, { raiz: { y: -0.27 }, torso: { inclina: 34 }, cabeza: { inclina: 26 }, manoD: { pos: [-0.14, 0.32, 0.17] }, manoI: { pos: [0.14, 0.27, 0.22] }, pieD: { pos: [-0.1, 0.0, 0.16] }, pieI: { pos: [0.1, 0.04, -0.24] } }),
    k(1.6, { raiz: { y: -0.28 } })] },
  relevoSalida: { base: "idle", dur: 0.9, claves: [
    k(0, {}), k(0.25, { manoD: { pos: [-0.1, 1.02, 0.26], polo: "afuera" }, torso: { inclina: -4 } }),
    k(0.55, { torso: { giro: 30 }, manoD: { pos: [-0.24, 0.98, 0.12] } }), k(0.9, { torso: { giro: 0 } })] },
  despegue: { base: "idle", dur: 0.6, claves: [
    k(0, {}), k(0.18, { raiz: { y: -0.12 }, torso: { inclina: 20 }, manoD: { pos: [-0.16, 0.45, 0.05] }, manoI: { pos: [0.16, 0.45, 0.05] } }),
    k(0.4, { raiz: { y: 0.14 }, torso: { inclina: -4 }, manoD: { pos: [-0.17, 0.45, -0.1] }, manoI: { pos: [0.17, 0.45, -0.1] }, ...libres }),
    k(0.6, { raiz: { y: 0.18 } })] },
  recibirObjeto: { base: "idle", dur: 0.6, claves: [
    k(0, { manoD: { pos: [-0.22, 0.86, 0.36], polo: "abajo" }, torso: { giro: -10 } }),
    k(0.18, { manoD: { pos: [-0.17, 0.8, 0.16] }, torso: { giro: -22, inclina: -6 }, raiz: { y: -0.03 } }),
    k(0.6, { manoD: { pos: [-0.15, 0.7, 0.12] }, torso: { giro: 0, inclina: 0 }, raiz: { y: 0 } })] },
  invocarRayo: { base: "idle", dur: 1.6, claves: [
    k(0, {}), k(0.45, { manoD: { pos: [-0.05, 1.2, 0.06], polo: "afuera" }, torso: { inclina: -10 }, cabeza: { inclina: -22 }, raiz: { y: 0.02 } }),
    k(1.15, { manoD: { pos: [-0.05, 1.22, 0.06] } }),
    k(1.35, { manoD: { pos: [-0.16, 0.42, 0.36] }, torso: { inclina: 22 }, cabeza: { inclina: 0 }, raiz: { y: -0.08 } }, { lineal: true }),
    k(1.6, { raiz: { y: -0.06 } })] },
  vueloMartillo: { base: "hover", dur: 1.2, claves: [
    k(0, { raiz: { inclina: 68 }, manoD: { pos: [-0.06, 1.16, 0.08], polo: "afuera" }, manoI: { pos: [0.17, 0.48, -0.06] }, cabeza: { inclina: -40 }, ...libres }),
    k(0.6, { raiz: { inclina: 70, y: 0.01 } }), k(1.2, { raiz: { inclina: 68, y: 0 } })] },
  propulsion: { base: "hover", dur: 1.2, claves: [
    k(0, { raiz: { inclina: 64 }, manoD: { pos: [-0.19, 0.46, -0.08] }, manoI: { pos: [0.19, 0.46, -0.08] }, cabeza: { inclina: -38 }, ...libres }),
    k(0.6, { raiz: { inclina: 66, y: 0.01 } }), k(1.2, { raiz: { inclina: 64 } })] },
  repulsor: { base: "idle", dur: 0.6, claves: [
    k(0, {}), k(0.1, { torso: { giro: -18 }, manoD: { pos: [-0.12, 0.8, 0.44], polo: "abajo", giro: -80 }, manoI: { pos: [0.1, 0.7, 0.12] } }),
    k(0.18, { torso: { giro: -14 }, manoD: { pos: [-0.12, 0.82, 0.37] } }, { lineal: true }),
    k(0.36, { manoD: { pos: [-0.12, 0.8, 0.42] } }), k(0.6, { torso: { giro: 0 }, manoD: { pos: [-0.13, 0.62, 0.12] } })] },
  repulsorDoble: { base: "idle", dur: 0.7, claves: [
    k(0, {}), k(0.14, { torso: { inclina: 4 }, raiz: { y: -0.03 }, manoD: { pos: [-0.1, 0.8, 0.44], giro: -80 }, manoI: { pos: [0.1, 0.8, 0.44], giro: 80 } }),
    k(0.24, { manoD: { pos: [-0.1, 0.82, 0.36] }, manoI: { pos: [0.1, 0.82, 0.36] } }, { lineal: true }),
    k(0.45, { manoD: { pos: [-0.1, 0.8, 0.42] }, manoI: { pos: [0.1, 0.8, 0.42] } }), k(0.7, { raiz: { y: 0 }, torso: { inclina: 0 } })] },
  unibeam: { base: "idle", dur: 1.4, claves: [
    k(0, {}), k(0.25, { torso: { inclina: -12 }, raiz: { y: -0.05 }, cabeza: { inclina: -4 }, manoD: { pos: [-0.32, 0.6, -0.12], polo: "abajo" }, manoI: { pos: [0.32, 0.6, -0.12], polo: "abajo" } }),
    k(1.1, { torso: { inclina: -14 }, raiz: { y: -0.06 } }), k(1.4, { torso: { inclina: 0 }, raiz: { y: 0 } })] },
  misiles: { base: "idle", dur: 1.2, claves: [
    k(0, {}), k(0.25, { torso: { inclina: -10 }, cabeza: { inclina: -14 }, manoD: { pos: [-0.3, 0.56, 0.06], polo: "afuera" }, manoI: { pos: [0.3, 0.56, 0.06], polo: "afuera" } }),
    k(0.5, { torso: { inclina: -7 } }), k(0.7, { torso: { inclina: -11 } }), k(1.2, { torso: { inclina: 0 }, cabeza: { inclina: 0 } })] },
  tironTelarana: { base: "idle", dur: 0.7, claves: [
    k(0, {}), k(0.12, { manoD: { pos: [-0.1, 0.86, 0.46], giro: -70 }, torso: { giro: -8 } }),
    k(0.32, { manoD: { pos: [-0.2, 0.76, -0.04], polo: "abajo" }, torso: { giro: -32, inclina: -10 }, raiz: { y: -0.04 } }, { lineal: true }),
    k(0.7, { torso: { giro: 0, inclina: 0 }, raiz: { y: 0 }, manoD: { pos: [-0.14, 0.62, 0.1] } })] },
  gestosHechiceria: {
    base: "idle", dur: 1.6,
    claves: circulo([-0.11, 0.72, 0.3], 0.07, 0, 1.6, 8).map(([t, p], i) => k(t, { manoD: { pos: p }, manoI: { pos: [0.11 - (p[0] + 0.11), 1.44 - p[1], p[2]] } })),
  },
  abrirPortal: {
    base: "idle", dur: 1.4,
    claves: [k(0, { manoI: { pos: [0.1, 0.72, 0.2] } }), ...circulo([-0.05, 0.76, 0.4], 0.24, 0.2, 1.0, 10, Math.PI / 2).map(([t, p]) => k(t, { manoD: { pos: p, polo: "abajo" }, torso: { giro: -10 } })), k(1.4, { manoD: { pos: [-0.12, 0.7, 0.3] } })],
  },
  escudoMistico: { base: "idle", dur: 1, claves: [
    k(0, { torso: { inclina: 8 }, raiz: { y: -0.03 }, manoD: { pos: [-0.12, 0.8, 0.36], giro: -80 }, manoI: { pos: [0.12, 0.8, 0.36], giro: 80 } }),
    k(1, { raiz: { y: -0.035 } })] },
  levitacionMeditacion: { base: "idle", dur: 2.4, claves: [
    k(0, { raiz: { y: 0.11 }, torso: { inclina: 4 }, manoD: { pos: [-0.14, 0.4, 0.18] }, manoI: { pos: [0.14, 0.4, 0.18] }, pieD: { pos: [0.06, 0.26, 0.14], cuerpo: false }, pieI: { pos: [-0.06, 0.28, 0.13], cuerpo: false } }),
    k(1.2, { raiz: { y: 0.14 }, pieD: { pos: [0.06, 0.29, 0.14] }, pieI: { pos: [-0.06, 0.31, 0.13] } }),
    k(2.4, { raiz: { y: 0.11 }, pieD: { pos: [0.06, 0.26, 0.14] }, pieI: { pos: [-0.06, 0.28, 0.13] } })] },
  proyeccionAstral: { base: "idle", dur: 1.4, claves: [
    k(0, {}), k(0.5, { raiz: { y: 0.04 }, torso: { inclina: -20 }, cabeza: { inclina: -26 }, manoD: { pos: [-0.36, 0.96, 0.02], polo: "abajo" }, manoI: { pos: [0.36, 0.96, 0.02], polo: "abajo" } }),
    k(1.4, { raiz: { y: 0.05 } })] },
  garraD: { base: "idle", dur: 0.55, claves: arcoD },
  garraI: { base: "idle", dur: 0.55, claves: espejar(arcoD) },
  garrasX: { base: "idle", dur: 0.6, claves: [
    k(0, {}), k(0.14, { torso: { inclina: -6 }, raiz: { y: 0.01 }, manoD: { pos: [-0.3, 0.98, 0.04], polo: "afuera" }, manoI: { pos: [0.3, 0.98, 0.04], polo: "afuera" } }),
    k(0.26, { torso: { inclina: 16 }, raiz: { y: -0.05 }, manoD: { pos: [0.12, 0.52, 0.36], polo: "abajo" }, manoI: { pos: [-0.12, 0.52, 0.36], polo: "abajo" } }, { lineal: true }),
    k(0.6, { torso: { inclina: 2 }, raiz: { y: 0 }, manoD: { pos: [-0.12, 0.66, 0.12] }, manoI: { pos: [0.12, 0.66, 0.12] } })] },
  descargaCinetica: { base: "idle", dur: 1.0, claves: [
    k(0, {}), k(0.3, { raiz: { y: -0.14 }, torso: { inclina: 22 }, manoD: { pos: [-0.04, 0.66, 0.14] }, manoI: { pos: [0.04, 0.66, 0.14] } }),
    k(0.42, { raiz: { y: 0.01 }, torso: { inclina: -12 }, manoD: { pos: [-0.42, 0.76, 0.06], polo: "abajo" }, manoI: { pos: [0.42, 0.76, 0.06], polo: "abajo" } }, { lineal: true }),
    k(1.0, { raiz: { y: 0 }, torso: { inclina: -6 } })] },
  abalanzarse: { base: "idle", dur: 0.8, claves: [
    k(0, {}), k(0.14, { raiz: { y: -0.15 }, torso: { inclina: 26 }, manoD: { pos: [-0.16, 0.5, 0.12] }, manoI: { pos: [0.16, 0.5, 0.12] } }),
    k(0.34, { raiz: { y: 0.2 }, torso: { inclina: 36 }, manoD: { pos: [-0.13, 0.9, 0.42] }, manoI: { pos: [0.13, 0.9, 0.42] }, ...libres }),
    k(0.55, { raiz: { y: -0.1 }, torso: { inclina: 30 }, manoD: { pos: [-0.16, 0.42, 0.36] }, manoI: { pos: [0.16, 0.42, 0.36] }, pieD: { libre: false }, pieI: { libre: false } }, { lineal: true }),
    k(0.8, { raiz: { y: -0.04 }, torso: { inclina: 10 } })] },
  regeneracion: { base: "idle", dur: 1.6, claves: [
    k(0, {}), k(0.6, { raiz: { y: -0.24 }, torso: { inclina: 20 }, cabeza: { inclina: -6 }, manoD: { pos: [0.02, 0.6, 0.14] }, manoI: { pos: [0.18, 0.3, 0.12] }, pieD: { pos: [-0.1, 0.0, 0.16] }, pieI: { pos: [0.1, 0.04, -0.22] } }),
    k(1.6, { raiz: { y: -0.23 }, torso: { inclina: 16 } })] },
  berserker: {
    base: "idle", dur: 1.5,
    claves: [
      k(0, {}),
      ...[0, 1, 2, 3].flatMap((i) => {
        const d = i % 2 === 0 ? 1 : -1, t = 0.08 + i * 0.25;
        return [
          k(t, { torso: { giro: -24 * d, inclina: 10 }, manoD: { pos: d > 0 ? [-0.3, 0.95, 0.02] : [-0.12, 0.6, 0.2] }, manoI: { pos: d > 0 ? [0.12, 0.6, 0.2] : [0.3, 0.95, 0.02] } }),
          k(t + 0.12, { torso: { giro: 22 * d, inclina: 14 }, manoD: { pos: d > 0 ? [0.16, 0.5, 0.32] : [-0.14, 0.62, 0.18] }, manoI: { pos: d > 0 ? [0.14, 0.62, 0.18] : [-0.16, 0.5, 0.32] } }, { lineal: true }),
        ];
      }),
      k(1.2, { torso: { giro: 0, inclina: -14 }, cabeza: { inclina: -24 }, manoD: { pos: [-0.36, 0.86, 0.04], polo: "abajo" }, manoI: { pos: [0.36, 0.86, 0.04], polo: "abajo" } }),
      k(1.5, { torso: { inclina: -12 } }),
    ],
  },
  cambioArma: { base: "idle", dur: 0.8, claves: [
    k(0, {}), k(0.3, { manoD: { pos: [-0.04, 0.95, -0.12], polo: "afuera" }, torso: { giro: -12 } }),
    k(0.55, { manoD: { pos: [-0.16, 0.72, 0.3], polo: "abajo" }, torso: { giro: 4 } }), k(0.8, { torso: { giro: 0 } })] },
  ataqueGiratorio: { base: "idle", dur: 0.7, claves: [
    k(0, { raiz: { giro: 0 }, manoD: { pos: [-0.42, 0.74, 0.06] }, manoI: { pos: [0.42, 0.74, 0.06] } }),
    k(0.15, { raiz: { giro: 90 } }, { lineal: true }), k(0.3, { raiz: { giro: 180 } }, { lineal: true }), k(0.45, { raiz: { giro: 270 } }, { lineal: true }), k(0.6, { raiz: { giro: 360 } }, { lineal: true }),
    k(0.7, { raiz: { giro: 360 }, manoD: { pos: [-0.15, 0.62, 0.12] }, manoI: { pos: [0.15, 0.62, 0.12] } })] },
  gestoHumor: { base: "idle", dur: 1.8, claves: [
    k(0, { manoI: { pos: [0.18, 0.55, 0.02], polo: "afuera" }, torso: { ladeo: 8 } }),
    k(0.3, { manoD: { pos: [-0.2, 1.0, 0.12], polo: "afuera" } }), k(0.6, { manoD: { pos: [-0.33, 0.96, 0.06] } }),
    k(0.9, { manoD: { pos: [-0.2, 1.0, 0.12] } }), k(1.2, { manoD: { pos: [-0.33, 0.96, 0.06] } }), k(1.8, { manoD: { pos: [-0.16, 0.5, 0.04] }, torso: { ladeo: 4 } })] },
  riposte: { base: "idle", dur: 0.6, claves: [
    k(0, {}), k(0.1, { manoD: { pos: [-0.04, 0.86, 0.2], polo: "afuera" }, torso: { giro: -12 } }),
    k(0.24, { manoD: { pos: [-0.1, 0.76, 0.52], polo: "abajo" }, torso: { giro: 18, inclina: 10 }, raiz: { y: -0.04 } }, { lineal: true }),
    k(0.6, { torso: { giro: 0, inclina: 0 }, raiz: { y: 0 }, manoD: { pos: [-0.12, 0.66, 0.14] } })] },
  pulsoEnergia: { base: "idle", dur: 0.9, claves: [
    k(0, {}), k(0.22, { manoD: { pos: [-0.05, 0.72, 0.12] }, manoI: { pos: [0.05, 0.72, 0.12] }, torso: { inclina: 8 } }),
    k(0.34, { manoD: { pos: [-0.36, 0.74, 0.2], polo: "abajo" }, manoI: { pos: [0.36, 0.74, 0.2], polo: "abajo" }, torso: { inclina: -8 } }, { lineal: true }),
    k(0.9, { torso: { inclina: 0 } })] },
};

// Direcciones derivadas de un ciclo hacia adelante (orientación del tren inferior).
export const DERIVADAS = {
  L: { giro: 70, invertir: false }, R: { giro: -70, invertir: false },
  FL: { giro: 38, invertir: false }, FR: { giro: -38, invertir: false },
  B: { giro: 0, invertir: true }, BL: { giro: -38, invertir: true }, BR: { giro: 38, invertir: true },
};
