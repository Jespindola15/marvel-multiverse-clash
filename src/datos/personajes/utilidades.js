// Helpers para declarar frame data de forma legible.
// Convenciones:
//  - Los frames de un ataque empiezan en 1.
//  - golpe.desde/hasta = frames activos (inclusive). Startup = desde - 1.
//  - Recovery = duracion - hasta del último golpe.
//  - empuje.h > 0 aleja a la víctima del atacante; < 0 la atrae.
//  - empuje.v = velocidad vertical que recibe la víctima (m/s).

export function golpe(desde, hasta, props) {
  return {
    desde, hasta,
    adelante: 0.9, alto: 1.3, lateral: 0, radio: 0.45,
    dano: 40, hitstun: 16, blockstun: 10, chip: 0.12,
    empuje: { h: 1.5, v: 0 }, hitstop: 5,
    lanza: false, derriba: false, agarre: false, desgasteGuardia: 12,
    ...props,
  };
}

export function ataque(id, props) {
  const a = {
    id,
    nombre: id,
    pose: "golpeDerecho",
    duracion: 20,
    aereo: false,
    golpes: [],
    proyectil: null,
    avance: [],
    siguiente: {},
    cancelaEn: [],
    costo: 0,
    ganancia: 6,
    invulnerable: null,      // [desde, hasta]
    definitivo: false,
    rastreo: 6,              // frames iniciales en los que corrige la orientación hacia el objetivo
    cooldown: 0,             // frames hasta poder repetir la habilidad (Q/E/F)
    movil: 0,                // fracción de la velocidad de caminar que se conserva durante el ataque
    avance3D: false,         // el avance sigue la mira en 3D (habilidades de movilidad)
    gravedadAerea: 0.25,     // los ataques aéreos “suspenden” al atacante
    ...props,
  };
  // Metadatos derivados útiles para IA/HUD/animación.
  const primerGolpe = a.golpes[0]?.desde ?? a.proyectil?.frame ?? a.duracion;
  const ultimo = a.golpes.length ? a.golpes[a.golpes.length - 1].hasta : (a.proyectil?.frame ?? a.duracion);
  a.startup = primerGolpe - 1;
  a.finActivo = ultimo;
  a.recovery = a.duracion - ultimo;
  a.alcance = a.golpes.length
    ? Math.max(...a.golpes.map((g) => g.adelante + g.radio))
    : a.proyectil ? a.proyectil.velocidad * (a.proyectil.vida / 60) : 0;
  return a;
}

// --- Sincronización con animaciones GLB ---------------------------------------
// Un ataque basado en un clip declara su ventana [desde, hasta] (s) y la velocidad
// de reproducción. A partir del instante de impacto medido en el clip (visor →
// "Impactos estimados", herramientas/analizar-impactos) se calculan los frames
// activos exactos. Así el hitbox se activa cuando el golpe se ve en pantalla.
export const segundosAFrames = (s, velocidad = 1) => Math.max(1, Math.round((s / velocidad) * 60));

export function ventanaAnim(clip, desde, hasta, velocidad = 1) {
  return { clip, desde, hasta, velocidad, frames: segundosAFrames(hasta - desde, velocidad) };
}

// Golpe cuyo primer frame activo coincide con `tImpacto` (s, tiempo del clip).
export function golpeEn(anim, tImpacto, framesActivos, props) {
  // El frame 1 del ataque corresponde al tiempo `desde` del clip: el frame f muestra
  // el tiempo desde + (f - 1) / 60 · velocidad. Se activa un frame antes del pico para
  // que la chispa coincida con la llegada de la mano (y no después).
  const inicio = segundosAFrames(tImpacto - anim.desde, anim.velocidad);
  return golpe(Math.max(1, inicio), inicio + framesActivos - 1, props);
}

// Duración total (frames) de una secuencia de segmentos de animación.
export const duracionSecuencia = (segmentos) => segmentos.reduce((t, s) => t + s.frames, 0);

// Lista de clips que usa el juego (para generar el GLB reducido de partida).
export function clipsUsados(def) {
  const out = new Set();
  const visitar = (x) => {
    if (!x) return;
    if (typeof x === "string") out.add(x);
    else if (Array.isArray(x)) x.forEach(visitar);
    else if (x.clip) out.add(x.clip);
    else Object.values(x).forEach(visitar);
  };
  visitar(def.modelo.animaciones);
  Object.values(def.ataques).forEach((a) => visitar(a.anim));
  return [...out];
}
