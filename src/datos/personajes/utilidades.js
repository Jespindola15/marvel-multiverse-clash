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
  // Se recuerda el instante de impacto del clip: el ritmo artístico (anticipación →
  // impacto → retención → recuperación) se curva alrededor de él (ver aplicarRitmo).
  const g = golpe(Math.max(1, inicio), inicio + framesActivos - 1, props);
  Object.defineProperty(g, "ritmoClip", { value: { anim, tImpacto }, enumerable: false });
  return g;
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

// ---------------------------------------------------------------------------------
// Ritmo artístico de los golpes (0.6). La ventana del clip no se reproduce a velocidad
// constante: la anticipación se estira (arranque lento que acelera), el golpe llega en el
// mismo frame que la hitbox, el impacto se retiene unos frames y la recuperación sale con
// desaceleración. La curva la usan IGUAL la simulación (sockets/hitboxes) y el render
// (ControladorAnimacion), así que lo que se ve sigue coincidiendo con lo que golpea.
// `estilo.anticipacion` (exponente) y `estilo.retencion` (frames) definen el peso de cada
// personaje: Hulk y Thor cargan más y retienen más; Spider-Man y Black Panther son secos.
export function aplicarRitmo(def) {
  const est = def.estilo ?? {};
  const a0 = est.anticipacion ?? 1.5, ret0 = est.retencion ?? 2;
  for (const atk of Object.values(def.ataques)) {
    if (!atk.anim || atk.sinRitmo) continue;
    const segs = Array.isArray(atk.anim) ? atk.anim : [atk.anim];
    const g = atk.golpes.find((x) => x.ritmoClip && segs.includes(x.ritmoClip.anim));
    if (!g) continue;
    const i = segs.indexOf(g.ritmoClip.anim);
    const s = segs[i];
    if (s.bucle) continue;
    const fuerte = g.lanza || g.derriba || g.dano >= 60 || atk.definitivo;
    const nuevo = { ...s, ritmo: { impacto: g.ritmoClip.tImpacto, anticipacion: fuerte ? a0 * 1.15 : a0, retencion: fuerte ? ret0 + 1 : ret0 } };
    if (Array.isArray(atk.anim)) atk.anim = segs.map((x, k) => (k === i ? nuevo : x)); else atk.anim = nuevo;
  }
  return def;
}

// Ajuste del instante de impacto (0.6): para los golpes anclados a un hueso, el impacto se
// coloca donde ese hueso alcanza su máxima extensión hacia adelante dentro de la ventana
// del clip (golpe que "llega"). Si el hueso nunca queda delante (patadas giratorias de
// mocap, embestidas con los brazos atrás), el golpe pasa a una esfera frontal y se avisa.
export function ajustarImpactos(def, socketEnTiempo, socketLocal) {
  const avisos = [];
  for (const atk of Object.values(def.ataques)) for (const g of atk.golpes) {
    const s = g.socket ?? g.barrido;
    if (!s) continue;
    const rc = g.ritmoClip;
    let mejorZ = -9, mejorT = null;
    if (rc) {
      // 0.9: en ataques de varios golpes, cada uno busca su pico cerca de su instante
      // declarado (si no, todos caerían en la misma extensión máxima del clip).
      const multi = atk.golpes.filter((x) => x.ritmoClip?.anim === rc.anim).length > 1;
      const w = g.ventanaAjuste ?? (multi ? 0.16 : Infinity);
      const t0 = Math.max(rc.anim.desde, rc.tImpacto - w), t1 = Math.min(rc.anim.hasta, rc.tImpacto + w);
      for (let t = t0; t <= t1 + 1e-6; t += 1 / 60) {
        const p = socketEnTiempo(def, s, rc.anim.clip, t);
        if (p && p.y > 0.3 && p.z > mejorZ) { mejorZ = p.z; mejorT = t; }
      }
    }
    if (rc && mejorT != null && mejorZ >= 0.35) {
      const nuevo = Math.max(1, segundosAFrames(mejorT - rc.anim.desde, rc.anim.velocidad));
      const d = nuevo - g.desde;
      g.desde += d; g.hasta += d;
      rc.tImpacto = mejorT;
      continue;
    }
    if (!rc) {
      // Golpes con frames manuales: se comprueba la ventana activa con la curva real.
      let z = -9;
      for (let f = g.desde; f <= g.hasta; f++) z = Math.max(z, socketLocal(def, s, atk, f).z);
      if (z >= 0.35) continue;
      mejorZ = z;
    }
    avisos.push(`${def.id}.${atk.id}: ${s} no queda delante (z máx ${mejorZ.toFixed(2)} m) → esfera frontal`);
    delete g.socket; delete g.barrido; delete g.base;
    g.adelante = Math.max(g.adelante ?? 0.9, 1.0); g.alto = def.hurtbox.alto * 0.55; g.radio = Math.max(g.radio, 0.6);
  }
  // Metadatos derivados (startup / fin activo) tras mover los golpes.
  for (const atk of Object.values(def.ataques)) if (atk.golpes.length) {
    atk.golpes.sort((a, b) => a.desde - b.desde);
    atk.startup = atk.golpes[0].desde - 1;
    atk.finActivo = atk.golpes[atk.golpes.length - 1].hasta;
    atk.recovery = atk.duracion - atk.finActivo;
  }
  return avisos;
}
