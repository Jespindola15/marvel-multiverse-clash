// Poses procedurales para el rig temporal (greybox). Cada pose es un conjunto
// de ángulos por articulación. Las animaciones definitivas vendrán de GLB
// (ver ControladorAnimacion.js); este módulo garantiza que cada estado y cada ataque
// tengan lectura visual clara de startup / active / recovery desde ya.
//
// Convenciones (radianes): valores "adelante" positivos llevan el miembro hacia
// delante; "abierto" separa del cuerpo; flexiones positivas doblan la articulación.

export const ARTICULACIONES = [
  "caderaY", "caderaRx", "caderaRy", "caderaRz", "torsoX", "torsoY", "torsoZ", "cabezaX", "cabezaY",
  "hDx", "hDz", "cDx", "hIx", "hIz", "cIx", "pDx", "pDz", "rDx", "pIx", "pIz", "rIx",
];

const CERO = Object.fromEntries(ARTICULACIONES.map((k) => [k, 0]));

const GUARDIA = {
  ...CERO, caderaY: -0.08, torsoX: 0.12, torsoY: 0.25,
  hDx: 0.75, hDz: 0.15, cDx: 1.75, hIx: 0.95, hIz: 0.15, cIx: 1.9,
  pDx: -0.25, pDz: 0.12, rDx: 0.35, pIx: 0.35, pIz: 0.1, rIx: 0.4,
};

// Poses de ataque: [anticipación, impacto]. La recuperación vuelve a GUARDIA.
const ATAQUES = {
  golpeDerecho: [
    { ...GUARDIA, torsoY: 0.75, hDx: 0.3, cDx: 2.2, pIx: 0.45 },
    { ...GUARDIA, torsoY: -0.55, torsoX: 0.25, hDx: 1.55, hDz: 0.05, cDx: 0.05, hIx: 0.6, cIx: 2.1, pIx: 0.6, rIx: 0.55, pDx: -0.45 },
  ],
  golpeIzquierdo: [
    { ...GUARDIA, torsoY: -0.4, hIx: 0.4, cIx: 2.2 },
    { ...GUARDIA, torsoY: 0.6, torsoX: 0.22, hIx: 1.55, hIz: 0.05, cIx: 0.05, hDx: 0.6, cDx: 2.0, pIx: 0.55, rIx: 0.5 },
  ],
  patada: [
    { ...GUARDIA, torsoX: -0.1, torsoY: 0.6, pDx: 1.0, rDx: 2.0, pIx: -0.1, rIx: 0.3 },
    { ...GUARDIA, torsoX: -0.35, torsoY: -0.9, caderaRy: -0.6, pDx: 1.55, pDz: 0.35, rDx: 0.05, hDx: -0.2, hDz: 0.9, cDx: 0.4, hIx: 0.4, hIz: 0.7, pIx: -0.15, rIx: 0.2 },
  ],
  uppercut: [
    { ...GUARDIA, caderaY: -0.35, torsoX: 0.45, hDx: -0.3, cDx: 1.5, rDx: 1.0, rIx: 1.0, pDx: 0.4, pIx: 0.5 },
    { ...GUARDIA, caderaY: 0.18, torsoX: -0.25, torsoY: -0.5, hDx: 2.95, hDz: 0.2, cDx: 0.35, hIx: 0.2, hIz: 0.4, cIx: 1.2, pDx: -0.2, rDx: 0.1, pIx: 0.6, rIx: 0.9 },
  ],
  aereoPatada: [
    { ...GUARDIA, torsoX: -0.1, pDx: 1.2, rDx: 2.1, pIx: 0.8, rIx: 1.9 },
    { ...GUARDIA, torsoX: -0.35, pDx: 1.45, rDx: 0.05, pIx: 0.9, rIx: 2.2, hDx: 0.2, hDz: 1.0, hIz: 1.0 },
  ],
  aereoMartillo: [
    { ...GUARDIA, torsoX: -0.45, hDx: 3.0, cDx: 0.4, hIx: 3.0, cIx: 0.4, pDx: 0.6, rDx: 1.6, pIx: 0.5, rIx: 1.6 },
    { ...GUARDIA, torsoX: 0.75, hDx: 0.95, cDx: 0.15, hIx: 0.95, cIx: 0.15, pDx: -0.3, rDx: 0.6, pIx: -0.2, rIx: 0.7 },
  ],
  proyectil: [
    { ...GUARDIA, torsoY: 0.6, hDx: 0.9, cDx: 1.3 },
    { ...GUARDIA, torsoY: -0.35, torsoX: 0.05, hDx: 1.57, hDz: 0.0, cDx: 0.0, hIx: 0.4, hIz: 0.5, cIx: 0.8, pIx: 0.5, pDx: -0.4 },
  ],
  agarre: [
    { ...GUARDIA, torsoX: 0.35, hDx: 1.35, hDz: 0.4, cDx: 0.5, hIx: 1.35, hIz: 0.4, cIx: 0.5 },
    { ...GUARDIA, torsoX: -0.2, torsoY: 1.3, hDx: 2.6, cDx: 0.3, hIx: 2.3, cIx: 0.6, pIx: 0.6, rIx: 0.7 },
  ],
  embestida: [
    { ...GUARDIA, caderaY: -0.2, torsoX: 0.4, hDx: 0.0, cDx: 1.9, rDx: 0.8, rIx: 0.8 },
    { ...GUARDIA, torsoX: 0.85, torsoY: -0.2, hDx: 1.6, cDx: 0.0, hIx: -0.4, hIz: 0.4, cIx: 0.3, pDx: -0.9, rDx: 0.5, pIx: -0.5, rIx: 0.8 },
  ],
  definitivo: [
    { ...GUARDIA, caderaY: -0.25, torsoX: -0.3, cabezaX: -0.4, hDx: 0.3, hDz: 1.35, cDx: 0.3, hIx: 0.3, hIz: 1.35, cIx: 0.3, rDx: 0.7, rIx: 0.7 },
    { ...GUARDIA, torsoX: -0.3, hDx: 1.3, hDz: 1.0, cDx: 0.1, hIx: 1.3, hIz: 1.0, cIx: 0.1 },
  ],
};

const lerpPose = (a, b, t) => {
  const o = {};
  for (const k of ARTICULACIONES) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};
const suave = (t) => t * t * (3 - 2 * t);

// Devuelve { pose, velocidad } para el estado actual del luchador.
// `tiempo` en segundos (solo para ciclos idle/locomoción).
export function poseObjetivo(l, tiempo) {
  const f = l.f;
  const v = Math.hypot(l.vel.x, l.vel.z);
  switch (l.estado) {
    case "idle": case "aterrizaje": {
      const r = Math.sin(tiempo * 2.6) * 0.04;
      return { pose: { ...GUARDIA, caderaY: GUARDIA.caderaY + r * 0.6 - (l.estado === "aterrizaje" ? 0.25 : 0), torsoX: GUARDIA.torsoX + r }, vel: 12 };
    }
    case "mover": case "correr": {
      const corre = l.estado === "correr";
      const fase = tiempo * (corre ? 13 : 9) * Math.min(1.4, 0.5 + v / 8);
      const a = Math.sin(fase), b = Math.cos(fase);
      const amp = corre ? 0.95 : 0.55;
      const base = corre ? { ...CERO, torsoX: 0.4, hDx: 0, cDx: 1.6, cIx: 1.6 } : GUARDIA;
      return {
        pose: {
          ...base,
          caderaY: base.caderaY - Math.abs(b) * 0.06,
          pDx: a * amp, rDx: 0.35 + Math.max(0, -b) * (corre ? 1.4 : 0.7),
          pIx: -a * amp, rIx: 0.35 + Math.max(0, b) * (corre ? 1.4 : 0.7),
          hDx: corre ? -a * 0.9 : base.hDx + a * 0.12, hIx: corre ? a * 0.9 : base.hIx - a * 0.12,
          pDz: 0.05, pIz: 0.05,
        },
        vel: 18,
      };
    }
    case "salto": return { pose: { ...GUARDIA, torsoX: 0.2, pDx: 0.9, rDx: 1.6, pIx: 0.3, rIx: 1.2, hDx: 1.4, hIx: 1.1, hDz: 0.5, hIz: 0.5, caderaRx: l.saltosUsados > 1 ? -f * 0.35 : 0 }, vel: 16 };
    case "caida": return { pose: { ...GUARDIA, torsoX: 0.05, pDx: 0.35, rDx: 0.6, pIx: -0.1, rIx: 0.3, hDz: 0.8, hIz: 0.8, hDx: 0.6, hIx: 0.6 }, vel: 8 };
    case "vuelo": return { pose: { ...CERO, torsoX: 0.55, hDx: -0.35, hDz: 0.35, cDx: 0.1, hIx: -0.35, hIz: 0.35, cIx: 0.1, pDx: -0.3, pIx: -0.15, rDx: 0.3, rIx: 0.5 }, vel: 8 };
    case "esquiva": {
      const t = Math.min(1, f / Math.max(1, l.def.movilidad.esquiva.frames));
      return { pose: { ...GUARDIA, caderaY: -0.45, torsoX: 0.75, rDx: 1.5, rIx: 1.5, pDx: 0.9, pIx: 0.6, caderaRz: Math.sin(t * Math.PI) * 0.3 }, vel: 26 };
    }
    case "dashAereo": return { pose: { ...CERO, torsoX: 0.85, hDx: -0.6, hDz: 0.3, hIx: -0.6, hIz: 0.3, pDx: -0.5, rDx: 0.8, pIx: -0.2, rIx: 0.4 }, vel: 22 };
    case "bloqueo": case "bloqueoStun": {
      const golpe = l.estado === "bloqueoStun" ? Math.max(0, 1 - f / 6) * 0.25 : 0;
      return { pose: { ...GUARDIA, caderaY: -0.18, torsoX: 0.25 - golpe, torsoY: 0, hDx: 1.45, hDz: -0.35, cDx: 2.2, hIx: 1.45, hIz: -0.35, cIx: 2.2, rDx: 0.6, rIx: 0.6, cabezaX: 0.25 }, vel: 30 };
    }
    case "golpeado": {
      const t = Math.max(0, 1 - f / 10);
      return { pose: { ...GUARDIA, torsoX: -0.55 * t, cabezaX: -0.6 * t, torsoZ: 0.2 * t, hDx: 0.2, hDz: 0.6 * t, hIz: 0.5 * t, rDx: 0.5, rIx: 0.6 }, vel: 30 };
    }
    case "lanzado": return { pose: { ...CERO, caderaRx: -0.7 - Math.min(0.6, f * 0.02), torsoX: -0.35, cabezaX: -0.4, hDx: 0.4, hDz: 1.2, hIx: 0.6, hIz: 1.1, pDx: 0.6, rDx: 0.6, pIx: 0.3, rIx: 1.0 }, vel: 14 };
    case "recuperacionAerea": return { pose: { ...GUARDIA, caderaRx: (f / 12) * Math.PI * 2, rDx: 1.8, rIx: 1.8, pDx: 1.2, pIx: 1.2 }, vel: 40 };
    case "derribado": case "ko": return { pose: { ...CERO, caderaY: -0.78, caderaRx: -1.5, torsoX: -0.05, hDz: 0.6, hIz: 0.4, hDx: 0.3, pDx: 0.15, rDx: 0.2, pIz: 0.2 }, vel: 10 };
    case "levantarse": {
      const t = suave(Math.min(1, f / 16));
      return { pose: lerpPose({ ...CERO, caderaY: -0.6, caderaRx: -0.6, rDx: 1.8, rIx: 1.8, pDx: 1.4, pIx: 1.2 }, GUARDIA, t), vel: 16 };
    }
    case "aturdido": {
      const w = Math.sin(tiempo * 9);
      return { pose: { ...CERO, caderaY: -0.1, torsoX: 0.35, torsoZ: w * 0.15, cabezaX: 0.5, cabezaY: w * 0.4, hDx: 0.2, hIx: 0.2, rDx: 0.4, rIx: 0.4 }, vel: 8 };
    }
    case "victoria": return { pose: { ...CERO, torsoX: -0.1, cabezaX: -0.25, hDx: 2.9, hDz: 0.25, cDx: 0.15, hIx: 0.3, hIz: 0.5, cIx: 1.9, pDz: 0.15, pIz: 0.15 }, vel: 6 };
    case "ataque": return poseAtaque(l);
    default: return { pose: GUARDIA, vel: 12 };
  }
}

function poseAtaque(l) {
  const a = l.ataque;
  if (!a) return { pose: GUARDIA, vel: 12 };
  let tipo = a.pose;
  // El definitivo multigolpe alterna puñetazos durante la fase activa.
  if (tipo === "definitivo" && a.golpes.length > 1 && l.f > a.startup) {
    tipo = Math.floor(l.f / 5) % 2 ? "golpeDerecho" : "golpeIzquierdo";
  }
  const [anticip, impacto] = ATAQUES[tipo] ?? ATAQUES.golpeDerecho;
  const f = l.f, inicioActivo = a.startup + 1, finActivo = a.finActivo;
  if (f < inicioActivo) {
    // Startup: anticipación y extensión rápida al final.
    const t = f / Math.max(1, inicioActivo);
    if (t < 0.65) return { pose: anticip, vel: 22 };
    return { pose: lerpPose(anticip, impacto, suave((t - 0.65) / 0.35)), vel: 60 };
  }
  if (f <= finActivo) return { pose: impacto, vel: 70 };
  // Recovery: mantener un instante la extensión y volver a guardia.
  const r = (f - finActivo) / Math.max(1, a.recovery);
  return { pose: lerpPose(impacto, GUARDIA, suave(Math.min(1, r * 1.3))), vel: 16 };
}

export { GUARDIA };
