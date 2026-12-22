// 0.9 · Animaciones originales por poses clave (mismo lenguaje que originales-def.mjs).
// Coordenadas en fracciones de la altura del personaje: x + = izquierda, y = altura,
// z + = adelante; manoD = mano derecha (x negativa). inclina + = hacia delante.
// Diseños propios del proyecto, pensados para las capacidades de cada personaje.

const k = (t, pose, extra = {}) => ({ t, pose, ...extra });
const libres = { pieD: { libre: true }, pieI: { libre: true } };
const apoyados = { pieD: { libre: false }, pieI: { libre: false } };
const espejo = (claves) => claves.map((c) => {
  const p = JSON.parse(JSON.stringify(c.pose));
  const swap = (a, b) => { const x = p[a], y = p[b]; delete p[a]; delete p[b]; if (x) p[b] = x; if (y) p[a] = y; };
  swap("manoD", "manoI"); swap("pieD", "pieI");
  for (const m of ["manoD", "manoI", "pieD", "pieI"]) if (p[m]?.pos) p[m].pos[0] = -p[m].pos[0];
  for (const g of ["torso", "raiz", "cabeza"]) if (p[g]?.giro) p[g].giro = -p[g].giro;
  if (p.torso?.ladeo) p.torso.ladeo = -p.torso.ladeo;
  return { ...c, pose: p };
});

// ------------------------------------------------------------------ reacciones direccionales
const golpeLado = [
  k(0, {}),
  k(0.06, { raiz: { y: -0.04 }, torso: { ladeo: -18, giro: 14, inclina: 4 }, cabeza: { inclina: 6, giro: 18 }, manoD: { pos: [-0.3, 0.72, -0.04], polo: "abajo" }, manoI: { pos: [0.2, 0.86, 0.12], polo: "abajo" } }),
  k(0.22, { raiz: { y: -0.06 }, torso: { ladeo: -10, giro: 8 }, cabeza: { giro: 8 }, pieI: { pos: [0.18, 0.0, 0.02], cuerpo: true } }),
  k(0.5, { raiz: { y: -0.02 }, torso: { ladeo: 0, giro: 0, inclina: 4 }, cabeza: { giro: 0, inclina: 0 }, manoD: { pos: [-0.12, 0.72, 0.12] }, manoI: { pos: [0.12, 0.72, 0.12] }, pieI: { pos: [0.12, 0.0, 0.0] } }),
];

const zarpazoBestial = [
  k(0, { raiz: { y: -0.05 }, torso: { inclina: 18 } }),
  k(0.14, { raiz: { y: -0.12 }, torso: { giro: -40, inclina: 22, ladeo: 8 }, manoD: { pos: [-0.42, 0.95, -0.12], polo: "afuera" }, manoI: { pos: [0.2, 0.6, 0.26] }, cabeza: { inclina: -12 } }),
  k(0.24, { raiz: { y: -0.16 }, torso: { giro: 10, inclina: 34 }, manoD: { pos: [-0.05, 0.62, 0.55], polo: "abajo" } }, { lineal: true }),
  k(0.32, { raiz: { y: -0.18 }, torso: { giro: 38, inclina: 36, ladeo: -6 }, manoD: { pos: [0.32, 0.32, 0.28], polo: "abajo" } }, { lineal: true }),
  k(0.62, { raiz: { y: -0.07 }, torso: { giro: 0, inclina: 18, ladeo: 0 }, manoD: { pos: [-0.16, 0.6, 0.2] }, manoI: { pos: [0.16, 0.6, 0.22] }, cabeza: { inclina: 0 } }),
];

export const ORIGINALES_09 = {
  golpeEspalda: { base: "idle", dur: 0.55, claves: [
    k(0, {}),
    k(0.07, { raiz: { y: -0.05, inclina: 14 }, torso: { inclina: 26 }, cabeza: { inclina: 28 }, manoD: { pos: [-0.26, 0.7, 0.24] }, manoI: { pos: [0.26, 0.72, 0.22] } }),
    k(0.24, { raiz: { y: -0.07, inclina: 8 }, torso: { inclina: 18 }, cabeza: { inclina: 10 }, pieD: { pos: [-0.12, 0.0, 0.18], cuerpo: true } }),
    k(0.55, { raiz: { y: -0.02, inclina: 0 }, torso: { inclina: 6 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.13, 0.7, 0.12] }, manoI: { pos: [0.13, 0.7, 0.12] }, pieD: { pos: [-0.12, 0.0, 0.02] } })] },
  golpeIzquierda: { base: "idle", dur: 0.5, claves: golpeLado },
  golpeDerecha: { base: "idle", dur: 0.5, claves: espejo(golpeLado) },
  golpeMedio: { base: "idle", dur: 0.55, claves: [
    k(0, {}),
    k(0.06, { raiz: { y: -0.05, inclina: -10 }, torso: { inclina: -18, giro: 6 }, cabeza: { inclina: -24 }, manoD: { pos: [-0.24, 0.8, 0.06] }, manoI: { pos: [0.2, 0.88, 0.1] } }),
    k(0.2, { raiz: { y: -0.08, inclina: -4 }, torso: { inclina: 4 }, cabeza: { inclina: 6 }, pieD: { pos: [-0.12, 0.0, -0.14], cuerpo: true } }),
    k(0.55, { raiz: { y: -0.02, inclina: 0 }, torso: { inclina: 6 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.13, 0.72, 0.12] }, manoI: { pos: [0.13, 0.72, 0.12] }, pieD: { pos: [-0.12, 0.0, -0.02] } })] },
  aturdidoHumano: { base: "idle", dur: 2.0, claves: [
    k(0, { raiz: { y: -0.06 }, torso: { inclina: 16, ladeo: 8 }, cabeza: { inclina: 22, giro: 10 }, manoD: { pos: [-0.2, 0.5, 0.06] }, manoI: { pos: [0.2, 0.52, 0.04] } }),
    k(0.5, { torso: { ladeo: -6, giro: -8 }, cabeza: { giro: -14 }, raiz: { y: -0.08 } }),
    k(1.0, { torso: { ladeo: 9, giro: 6 }, cabeza: { giro: 12 }, raiz: { y: -0.05 } }),
    k(1.5, { torso: { ladeo: -5, giro: -4 }, cabeza: { giro: -10 }, raiz: { y: -0.08 } }),
    k(2.0, { torso: { ladeo: 8, giro: 0 }, cabeza: { giro: 10 }, raiz: { y: -0.06 } })] },
  rebotePared: { base: "idle", dur: 0.7, claves: [
    k(0, { raiz: { inclina: -30 }, torso: { inclina: -24 }, cabeza: { inclina: -30 }, manoD: { pos: [-0.38, 0.92, -0.12] }, manoI: { pos: [0.38, 0.92, -0.12] }, ...libres }),
    k(0.12, { raiz: { inclina: -12 }, torso: { inclina: 22 }, cabeza: { inclina: 28 }, manoD: { pos: [-0.18, 0.62, 0.2] }, manoI: { pos: [0.18, 0.62, 0.2] } }, { lineal: true }),
    k(0.7, { raiz: { inclina: 10 }, torso: { inclina: 34 }, cabeza: { inclina: 20 }, manoD: { pos: [-0.2, 0.5, 0.26] }, manoI: { pos: [0.2, 0.5, 0.26] } })] },

  // ------------------------------------------------------------------ Spider-Man
  aterrizajeArana: { base: "idle", dur: 0.6, claves: [
    k(0, { raiz: { y: -0.32 }, torso: { inclina: 34 }, cabeza: { inclina: -24 }, manoD: { pos: [-0.12, 0.02, 0.3], polo: "abajo" }, manoI: { pos: [0.28, 0.44, 0.08] }, pieD: { pos: [-0.2, 0.0, -0.12] }, pieI: { pos: [0.16, 0.0, 0.14] } }),
    k(0.35, { raiz: { y: -0.3 } }),
    k(0.6, { raiz: { y: -0.17 }, torso: { inclina: 22 }, cabeza: { inclina: -18 }, manoD: { pos: [-0.22, 0.42, 0.24] }, manoI: { pos: [0.24, 0.5, 0.14] }, pieD: { pos: [-0.17, 0.0, 0.05] }, pieI: { pos: [0.17, 0.0, -0.05] } })] },
  patadaDosPies: { base: "idle", dur: 0.75, claves: [
    k(0, { raiz: { y: -0.1 }, torso: { inclina: 10 } }),
    k(0.14, { raiz: { y: 0.12, inclina: -40 }, torso: { inclina: -10 }, manoD: { pos: [-0.3, 0.8, -0.06] }, manoI: { pos: [0.3, 0.8, -0.06] }, pieD: { pos: [-0.08, 0.5, 0.18], cuerpo: true }, pieI: { pos: [0.08, 0.5, 0.18], cuerpo: true } }),
    k(0.26, { raiz: { y: 0.16, inclina: -62 }, torso: { inclina: -16 }, pieD: { pos: [-0.07, 0.62, 0.62] }, pieI: { pos: [0.07, 0.6, 0.6] } }, { lineal: true }),
    k(0.5, { raiz: { y: 0.0, inclina: -20 }, torso: { inclina: 4 }, pieD: { pos: [-0.12, 0.08, 0.1] }, pieI: { pos: [0.12, 0.08, 0.06] } }),
    k(0.75, { raiz: { y: -0.15, inclina: 0 }, torso: { inclina: 20 }, manoD: { pos: [-0.2, 0.42, 0.24] }, manoI: { pos: [0.22, 0.5, 0.14] }, pieD: { pos: [-0.16, 0.0, 0.04] }, pieI: { pos: [0.16, 0.0, -0.04] } })] },
  impulsoDoble: { base: "idle", dur: 0.7, claves: [
    k(0, {}),
    k(0.12, { raiz: { y: -0.06 }, torso: { inclina: -6 }, manoD: { pos: [-0.1, 0.9, 0.5], giro: -70 }, manoI: { pos: [0.1, 0.9, 0.5], giro: 70 } }),
    k(0.32, { raiz: { y: -0.1, inclina: 18 }, torso: { inclina: 26 }, manoD: { pos: [-0.24, 0.7, -0.08], polo: "abajo" }, manoI: { pos: [0.24, 0.7, -0.08], polo: "abajo" } }, { lineal: true }),
    k(0.7, { raiz: { y: 0.04, inclina: 30 }, torso: { inclina: 30 }, manoD: { pos: [-0.2, 0.52, 0.36] }, manoI: { pos: [0.2, 0.52, 0.36] }, ...libres })] },
  patadaPared: { base: "idle", dur: 0.7, claves: [
    k(0, { raiz: { y: 0.05, inclina: -20 }, torso: { inclina: 22 }, manoD: { pos: [-0.24, 0.76, -0.16] }, manoI: { pos: [0.24, 0.76, -0.16] }, pieD: { pos: [-0.1, 0.35, -0.2], cuerpo: true }, pieI: { pos: [0.1, 0.3, -0.24], cuerpo: true } }),
    k(0.16, { raiz: { y: 0.1, inclina: 10 }, torso: { inclina: 30 }, pieD: { pos: [-0.08, 0.5, 0.5] }, pieI: { pos: [0.12, 0.3, 0.1] }, ...{} }, { lineal: true }),
    k(0.36, { raiz: { y: 0.08, inclina: -6 }, torso: { inclina: 12 }, pieD: { pos: [-0.1, 0.2, 0.2] } }),
    k(0.7, { raiz: { y: 0, inclina: 0 }, torso: { inclina: 16 }, pieD: { pos: [-0.14, 0.05, 0.05] }, pieI: { pos: [0.14, 0.05, -0.05] }, manoD: { pos: [-0.22, 0.5, 0.2] }, manoI: { pos: [0.22, 0.5, 0.16] } })] },
  barridoArana: { base: "idle", dur: 0.7, claves: [
    k(0, { raiz: { y: -0.1 }, torso: { inclina: 20 } }),
    k(0.1, { raiz: { y: -0.34, giro: -40 }, torso: { inclina: 30 }, manoD: { pos: [-0.14, 0.02, 0.2] }, manoI: { pos: [0.18, 0.02, 0.12] }, pieD: { pos: [-0.3, 0.02, 0.2], cuerpo: true } }),
    k(0.25, { raiz: { y: -0.36, giro: 80 }, pieD: { pos: [0.1, 0.03, 0.6] } }, { lineal: true }),
    k(0.4, { raiz: { y: -0.36, giro: 200 }, pieD: { pos: [0.35, 0.03, -0.2] } }, { lineal: true }),
    k(0.7, { raiz: { y: -0.17, giro: 360 }, torso: { inclina: 22 }, manoD: { pos: [-0.22, 0.42, 0.24] }, manoI: { pos: [0.24, 0.5, 0.14] }, pieD: { pos: [-0.17, 0.0, 0.05] } })] },

  // ------------------------------------------------------------------ Venom
  zarpazoBestialD: { base: "idle", dur: 0.62, claves: zarpazoBestial },
  zarpazoBestialI: { base: "idle", dur: 0.62, claves: espejo(zarpazoBestial) },
  azoteDoble: { base: "idle", dur: 0.85, claves: [
    k(0, { raiz: { y: -0.04 }, torso: { inclina: 10 } }),
    k(0.25, { raiz: { y: 0.03 }, torso: { inclina: -16 }, cabeza: { inclina: -18 }, manoD: { pos: [-0.2, 1.22, -0.06], polo: "afuera" }, manoI: { pos: [0.2, 1.22, -0.06], polo: "afuera" } }),
    k(0.38, { raiz: { y: -0.2 }, torso: { inclina: 40 }, cabeza: { inclina: 10 }, manoD: { pos: [-0.14, 0.12, 0.5], polo: "abajo" }, manoI: { pos: [0.14, 0.12, 0.5], polo: "abajo" } }, { lineal: true }),
    k(0.85, { raiz: { y: -0.08 }, torso: { inclina: 18 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.18, 0.56, 0.24] }, manoI: { pos: [0.18, 0.56, 0.24] } })] },
  embestidaAgachada: { base: "idle", dur: 0.8, claves: [
    k(0, { raiz: { y: -0.08 }, torso: { inclina: 20 } }),
    k(0.16, { raiz: { y: -0.3 }, torso: { inclina: 48 }, cabeza: { inclina: -30 }, manoD: { pos: [-0.24, 0.12, 0.3] }, manoI: { pos: [0.24, 0.12, 0.3] } }),
    k(0.4, { raiz: { y: -0.22 }, torso: { inclina: 54 }, manoD: { pos: [-0.22, 0.5, 0.6] }, manoI: { pos: [0.22, 0.5, 0.6] } }, { lineal: true }),
    k(0.8, { raiz: { y: -0.06 }, torso: { inclina: 18 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.18, 0.56, 0.22] }, manoI: { pos: [0.18, 0.56, 0.22] } })] },
  saltoBestial: { base: "idle", dur: 0.95, claves: [
    k(0, { raiz: { y: -0.05 } }),
    k(0.2, { raiz: { y: -0.3 }, torso: { inclina: 44 }, cabeza: { inclina: -26 }, manoD: { pos: [-0.2, 0.05, 0.28] }, manoI: { pos: [0.2, 0.05, 0.28] } }),
    k(0.42, { raiz: { y: 0.14, inclina: 30 }, torso: { inclina: 30 }, manoD: { pos: [-0.26, 1.0, 0.36], polo: "afuera" }, manoI: { pos: [0.26, 1.0, 0.36], polo: "afuera" }, ...libres }),
    k(0.62, { raiz: { y: -0.24, inclina: 10 }, torso: { inclina: 46 }, manoD: { pos: [-0.2, 0.06, 0.5] }, manoI: { pos: [0.2, 0.06, 0.5] }, ...apoyados }, { lineal: true }),
    k(0.95, { raiz: { y: -0.08, inclina: 0 }, torso: { inclina: 18 }, manoD: { pos: [-0.18, 0.56, 0.22] }, manoI: { pos: [0.18, 0.56, 0.22] } })] },
  rugidoVenom: { base: "idle", dur: 1.3, claves: [
    k(0, {}),
    k(0.3, { raiz: { y: -0.1 }, torso: { inclina: 28 }, cabeza: { inclina: 20 }, manoD: { pos: [-0.24, 0.5, 0.16] }, manoI: { pos: [0.24, 0.5, 0.16] } }),
    k(0.55, { raiz: { y: 0.02 }, torso: { inclina: -20 }, cabeza: { inclina: -34 }, manoD: { pos: [-0.44, 0.86, 0.04], polo: "abajo" }, manoI: { pos: [0.44, 0.86, 0.04], polo: "abajo" } }, { lineal: true }),
    k(1.0, { torso: { inclina: -22 }, cabeza: { inclina: -30 } }),
    k(1.3, { raiz: { y: -0.04 }, torso: { inclina: 14 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.18, 0.56, 0.22] }, manoI: { pos: [0.18, 0.56, 0.22] } })] },
  mordida: { base: "idle", dur: 0.6, claves: [
    k(0, { torso: { inclina: 14 } }),
    k(0.14, { raiz: { y: -0.08 }, torso: { inclina: -10 }, cabeza: { inclina: -30 }, manoD: { pos: [-0.3, 0.8, 0.2] }, manoI: { pos: [0.3, 0.8, 0.2] } }),
    k(0.26, { raiz: { y: -0.12 }, torso: { inclina: 44 }, cabeza: { inclina: 14 }, manoD: { pos: [-0.22, 0.6, 0.46] }, manoI: { pos: [0.22, 0.6, 0.46] } }, { lineal: true }),
    k(0.6, { raiz: { y: -0.04 }, torso: { inclina: 16 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.18, 0.56, 0.22] }, manoI: { pos: [0.18, 0.56, 0.22] } })] },

  // ------------------------------------------------------------------ Hulk
  aplastamientoDoble: { base: "idle", dur: 1.0, claves: [
    k(0, {}),
    k(0.35, { raiz: { y: 0.03 }, torso: { inclina: -18 }, cabeza: { inclina: -20 }, manoD: { pos: [-0.08, 1.24, -0.04], polo: "afuera" }, manoI: { pos: [0.08, 1.24, -0.04], polo: "afuera" } }),
    k(0.48, { raiz: { y: -0.24 }, torso: { inclina: 46 }, cabeza: { inclina: 6 }, manoD: { pos: [-0.06, 0.1, 0.46], polo: "abajo" }, manoI: { pos: [0.06, 0.1, 0.46], polo: "abajo" } }, { lineal: true }),
    k(0.7, { raiz: { y: -0.22 }, torso: { inclina: 42 } }),
    k(1.0, { raiz: { y: -0.04 }, torso: { inclina: 10 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.2, 0.6, 0.2] }, manoI: { pos: [0.2, 0.6, 0.2] } })] },
  embestidaHombro: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.2, { raiz: { y: -0.1, giro: 30 }, torso: { inclina: 34, giro: 26 }, cabeza: { inclina: -20 }, manoD: { pos: [0.02, 0.62, 0.28] }, manoI: { pos: [0.3, 0.6, -0.1] } }),
    k(0.6, { raiz: { y: -0.12, giro: 34 }, torso: { inclina: 38, giro: 28 } }),
    k(0.9, { raiz: { y: -0.04, giro: 0 }, torso: { inclina: 10, giro: 0 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.2, 0.6, 0.2] }, manoI: { pos: [0.2, 0.6, 0.2] } })] },
  pisoton: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.3, { raiz: { y: 0.04 }, torso: { inclina: -8, ladeo: 10 }, manoD: { pos: [-0.36, 0.86, 0.06], polo: "abajo" }, manoI: { pos: [0.3, 0.7, 0.1] }, pieD: { pos: [-0.14, 0.42, 0.18], cuerpo: true } }),
    k(0.42, { raiz: { y: -0.16 }, torso: { inclina: 24, ladeo: 0 }, manoD: { pos: [-0.34, 0.5, 0.18] }, manoI: { pos: [0.34, 0.5, 0.18] }, pieD: { pos: [-0.16, 0.0, 0.2] } }, { lineal: true }),
    k(0.9, { raiz: { y: -0.04 }, torso: { inclina: 8 }, manoD: { pos: [-0.2, 0.6, 0.2] }, manoI: { pos: [0.2, 0.6, 0.2] }, pieD: { pos: [-0.14, 0.0, 0.04] } })] },
  rugidoHulk: { base: "idle", dur: 1.5, claves: [
    k(0, {}),
    k(0.35, { raiz: { y: -0.14 }, torso: { inclina: 26 }, manoD: { pos: [-0.3, 0.55, 0.18] }, manoI: { pos: [0.3, 0.55, 0.18] } }),
    k(0.6, { raiz: { y: 0.02 }, torso: { inclina: -24 }, cabeza: { inclina: -36 }, manoD: { pos: [-0.46, 0.9, -0.02], polo: "abajo" }, manoI: { pos: [0.46, 0.9, -0.02], polo: "abajo" } }, { lineal: true }),
    k(1.2, { torso: { inclina: -26 } }),
    k(1.5, { raiz: { y: -0.02 }, torso: { inclina: 6 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.2, 0.6, 0.2] }, manoI: { pos: [0.2, 0.6, 0.2] } })] },
  uppercutGamma: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.22, { raiz: { y: -0.2 }, torso: { inclina: 30, giro: -24 }, manoD: { pos: [-0.24, 0.24, 0.12], polo: "abajo" }, manoI: { pos: [0.22, 0.62, 0.22] } }),
    k(0.36, { raiz: { y: 0.06 }, torso: { inclina: -16, giro: 16 }, cabeza: { inclina: -20 }, manoD: { pos: [-0.06, 1.18, 0.3], polo: "afuera" } }, { lineal: true }),
    k(0.9, { raiz: { y: -0.02 }, torso: { inclina: 6, giro: 0 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.2, 0.6, 0.2] }, manoI: { pos: [0.2, 0.6, 0.2] } })] },

  // ------------------------------------------------------------------ Magneto (gestos de campo)
  gestoEmpujeDoble: { base: "idle", dur: 0.8, claves: [
    k(0, {}),
    k(0.2, { torso: { inclina: -10 }, manoD: { pos: [-0.16, 0.86, 0.06], giro: -80 }, manoI: { pos: [0.16, 0.86, 0.06], giro: 80 } }),
    k(0.34, { torso: { inclina: 14 }, raiz: { y: -0.04 }, manoD: { pos: [-0.14, 0.84, 0.5] }, manoI: { pos: [0.14, 0.84, 0.5] } }, { lineal: true }),
    k(0.8, { torso: { inclina: 2 }, raiz: { y: 0 }, manoD: { pos: [-0.16, 0.7, 0.2] }, manoI: { pos: [0.16, 0.7, 0.2] } })] },
  gestoElevar: { base: "idle", dur: 1.0, claves: [
    k(0, { manoD: { pos: [-0.24, 0.36, 0.24], polo: "abajo" }, manoI: { pos: [0.24, 0.36, 0.24], polo: "abajo" }, torso: { inclina: 12 } }),
    k(0.5, { manoD: { pos: [-0.3, 1.1, 0.2], polo: "afuera" }, manoI: { pos: [0.3, 1.1, 0.2], polo: "afuera" }, torso: { inclina: -14 }, cabeza: { inclina: -20 } }),
    k(1.0, { manoD: { pos: [-0.32, 1.12, 0.2] }, manoI: { pos: [0.32, 1.12, 0.2] }, torso: { inclina: -14 } })] },
  gestoOrbita: { base: "idle", dur: 1.4, claves: [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 4) * Math.PI * 2;
    return k(i * 0.35, { torso: { giro: Math.sin(a) * 16 }, manoD: { pos: [-0.2 + Math.cos(a) * 0.16, 0.84 + Math.sin(a) * 0.12, 0.32] }, manoI: { pos: [0.2 + Math.cos(a + Math.PI) * 0.16, 0.84 + Math.sin(a + Math.PI) * 0.12, 0.32] } });
  }) },
  gestoBarrera: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.2, { torso: { inclina: 8 }, manoD: { pos: [0.08, 0.86, 0.3] }, manoI: { pos: [-0.08, 0.86, 0.3] } }),
    k(0.4, { torso: { inclina: -6 }, raiz: { y: -0.03 }, manoD: { pos: [-0.46, 0.8, 0.22], polo: "abajo", giro: -60 }, manoI: { pos: [0.46, 0.8, 0.22], polo: "abajo", giro: 60 } }, { lineal: true }),
    k(0.9, { raiz: { y: -0.03 } })] },
  gestoAplastar: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.3, { manoD: { pos: [-0.12, 1.16, 0.3], polo: "afuera" }, manoI: { pos: [0.18, 0.8, 0.24] }, torso: { inclina: -12 } }),
    k(0.45, { manoD: { pos: [-0.12, 0.4, 0.46], polo: "abajo" }, torso: { inclina: 20 }, raiz: { y: -0.05 } }, { lineal: true }),
    k(0.9, { manoD: { pos: [-0.16, 0.7, 0.2] }, torso: { inclina: 2 }, raiz: { y: 0 } })] },

  // ------------------------------------------------------------------ armas y golpes del resto
  martilloGiro: { base: "idle", dur: 0.85, claves: [
    k(0, { manoD: { pos: [-0.36, 0.86, 0.12] } }),
    k(0.2, { raiz: { giro: 120, y: -0.05 } }, { lineal: true }), k(0.4, { raiz: { giro: 240 } }, { lineal: true }), k(0.6, { raiz: { giro: 360 } }, { lineal: true }),
    k(0.85, { raiz: { giro: 360, y: 0 }, manoD: { pos: [-0.16, 0.66, 0.16] } })] },
  golpeAscendente: { base: "idle", dur: 0.75, claves: [
    k(0, {}),
    k(0.18, { raiz: { y: -0.16 }, torso: { inclina: 28 }, manoD: { pos: [-0.2, 0.2, 0.2], polo: "abajo" } }),
    k(0.3, { raiz: { y: 0.05 }, torso: { inclina: -18 }, cabeza: { inclina: -18 }, manoD: { pos: [-0.08, 1.2, 0.24], polo: "afuera" } }, { lineal: true }),
    k(0.75, { raiz: { y: 0 }, torso: { inclina: 2 }, cabeza: { inclina: 0 }, manoD: { pos: [-0.16, 0.66, 0.16] } })] },
  golpeDescendente: { base: "idle", dur: 0.8, claves: [
    k(0, {}),
    k(0.25, { raiz: { y: 0.03 }, torso: { inclina: -16 }, manoD: { pos: [-0.1, 1.24, -0.06], polo: "afuera" }, manoI: { pos: [0.1, 1.16, -0.02] } }),
    k(0.36, { raiz: { y: -0.18 }, torso: { inclina: 40 }, manoD: { pos: [-0.06, 0.22, 0.5], polo: "abajo" }, manoI: { pos: [0.06, 0.24, 0.46] } }, { lineal: true }),
    k(0.8, { raiz: { y: -0.02 }, torso: { inclina: 6 }, manoD: { pos: [-0.16, 0.66, 0.16] }, manoI: { pos: [0.16, 0.66, 0.16] } })] },
  garraAscendente: { base: "idle", dur: 0.6, claves: [
    k(0, { raiz: { y: -0.08 }, torso: { inclina: 16 } }),
    k(0.12, { raiz: { y: -0.22 }, torso: { inclina: 34, giro: -20 }, manoD: { pos: [-0.24, 0.12, 0.24], polo: "abajo" }, manoI: { pos: [0.2, 0.5, 0.2] } }),
    k(0.24, { raiz: { y: 0.08 }, torso: { inclina: -14, giro: 14 }, manoD: { pos: [-0.04, 1.2, 0.26], polo: "afuera" } }, { lineal: true }),
    k(0.6, { raiz: { y: -0.04 }, torso: { inclina: 10, giro: 0 }, manoD: { pos: [-0.14, 0.66, 0.14] }, manoI: { pos: [0.14, 0.66, 0.14] } })] },
  garraGiro: { base: "idle", dur: 0.7, claves: [
    k(0, { manoD: { pos: [-0.44, 0.72, 0.1] }, manoI: { pos: [0.44, 0.72, 0.1] }, torso: { inclina: 14 } }),
    k(0.15, { raiz: { giro: 110, y: -0.08 } }, { lineal: true }), k(0.3, { raiz: { giro: 230, y: -0.1 } }, { lineal: true }), k(0.45, { raiz: { giro: 360, y: -0.08 } }, { lineal: true }),
    k(0.7, { raiz: { giro: 360, y: -0.03 }, manoD: { pos: [-0.14, 0.66, 0.14] }, manoI: { pos: [0.14, 0.66, 0.14] }, torso: { inclina: 8 } })] },
  latigoMistico: { base: "idle", dur: 0.8, claves: [
    k(0, {}),
    k(0.22, { torso: { giro: -30, inclina: -6 }, manoD: { pos: [-0.36, 1.0, -0.1], polo: "afuera" }, manoI: { pos: [0.16, 0.74, 0.24] } }),
    k(0.36, { torso: { giro: 24, inclina: 12 }, manoD: { pos: [0.16, 0.6, 0.5], polo: "abajo" } }, { lineal: true }),
    k(0.8, { torso: { giro: 0, inclina: 0 }, manoD: { pos: [-0.13, 0.69, 0.24] }, manoI: { pos: [0.1, 0.75, 0.2] } })] },
  mandala: { base: "idle", dur: 1.2, claves: [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const a = (i / 6) * Math.PI * 2;
    return k(i * 0.2, { manoD: { pos: [-0.12 + Math.cos(a) * 0.2, 0.8 + Math.sin(a) * 0.2, 0.36] }, manoI: { pos: [0.12 - Math.cos(a) * 0.2, 0.8 - Math.sin(a) * 0.2, 0.36] } });
  }) },
  explosionCuerpo: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    k(0.3, { raiz: { y: -0.16 }, torso: { inclina: 30 }, cabeza: { inclina: 20 }, manoD: { pos: [-0.06, 0.6, 0.12] }, manoI: { pos: [0.06, 0.6, 0.12] } }),
    k(0.42, { raiz: { y: 0.04 }, torso: { inclina: -20 }, cabeza: { inclina: -24 }, manoD: { pos: [-0.5, 0.9, 0.0], polo: "abajo" }, manoI: { pos: [0.5, 0.9, 0.0], polo: "abajo" } }, { lineal: true }),
    k(0.9, { raiz: { y: 0 }, torso: { inclina: 0 }, cabeza: { inclina: 0 } })] },
  rafagaAlterna: { base: "idle", dur: 0.9, claves: [
    k(0, {}),
    ...[0, 1, 2, 3].map((i) => k(0.1 + i * 0.18, { torso: { giro: i % 2 ? 16 : -16 }, manoD: { pos: i % 2 ? [-0.14, 0.72, 0.16] : [-0.12, 0.82, 0.46], giro: -80 }, manoI: { pos: i % 2 ? [0.12, 0.82, 0.46] : [0.14, 0.72, 0.16], giro: 80 } }, { lineal: true })),
    k(0.9, { torso: { giro: 0 }, manoD: { pos: [-0.13, 0.62, 0.12] }, manoI: { pos: [0.13, 0.62, 0.12] } })] },
  patadaPropulsada: { base: "idle", dur: 0.8, claves: [
    k(0, {}),
    k(0.18, { raiz: { y: 0.04, inclina: -14 }, torso: { inclina: -6 }, manoD: { pos: [-0.36, 0.6, -0.12], giro: -80 }, manoI: { pos: [0.36, 0.6, -0.12], giro: 80 }, pieD: { pos: [-0.1, 0.4, 0.16], cuerpo: true } }),
    k(0.3, { raiz: { y: 0.08, inclina: -28 }, pieD: { pos: [-0.08, 0.66, 0.6] } }, { lineal: true }),
    k(0.8, { raiz: { y: 0, inclina: 0 }, torso: { inclina: 0 }, manoD: { pos: [-0.13, 0.62, 0.12] }, manoI: { pos: [0.13, 0.62, 0.12] }, pieD: { pos: [-0.12, 0.0, 0.02] } })] },
  bastonGiro: { base: "idle", dur: 0.8, claves: [
    k(0, { manoD: { pos: [-0.2, 0.8, 0.3] }, manoI: { pos: [0.14, 0.8, 0.3] } }),
    k(0.2, { raiz: { giro: 120 }, torso: { inclina: 10 } }, { lineal: true }), k(0.4, { raiz: { giro: 240 } }, { lineal: true }), k(0.6, { raiz: { giro: 360 } }, { lineal: true }),
    k(0.8, { raiz: { giro: 360 }, torso: { inclina: 4 }, manoD: { pos: [-0.14, 0.7, 0.2] }, manoI: { pos: [0.12, 0.7, 0.18] } })] },
  provocacion: { base: "idle", dur: 1.4, claves: [
    k(0, {}), k(0.3, { manoD: { pos: [-0.14, 0.82, 0.4], polo: "afuera" }, torso: { inclina: -4 }, cabeza: { inclina: -8 } }),
    k(0.6, { manoD: { pos: [-0.1, 0.84, 0.3] } }), k(0.9, { manoD: { pos: [-0.14, 0.82, 0.42] } }), k(1.4, { manoD: { pos: [-0.14, 0.6, 0.12] }, torso: { inclina: 0 }, cabeza: { inclina: 0 } })] },
  golpeDobleMartillo: { base: "idle", dur: 0.85, claves: [
    k(0, {}),
    k(0.28, { raiz: { y: 0.02 }, torso: { inclina: -14 }, manoD: { pos: [-0.05, 1.2, -0.02], polo: "afuera" }, manoI: { pos: [0.05, 1.2, -0.02], polo: "afuera" } }),
    k(0.38, { raiz: { y: -0.12 }, torso: { inclina: 34 }, manoD: { pos: [-0.04, 0.34, 0.5], polo: "abajo" }, manoI: { pos: [0.04, 0.34, 0.5], polo: "abajo" } }, { lineal: true }),
    k(0.85, { raiz: { y: 0 }, torso: { inclina: 4 }, manoD: { pos: [-0.13, 0.62, 0.12] }, manoI: { pos: [0.13, 0.62, 0.12] } })] },
};
