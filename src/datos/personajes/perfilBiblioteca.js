import { BIBLIOTECAS } from "../generado/bibliotecas.js";
import { ventanaAnim } from "./utilidades.js";

// Perfil de animación a partir de la biblioteca preparada en la 0.5 (ranura → clip).
// Todas las bibliotecas comparten las ranuras universales, así que el perfil de
// locomoción, saltos, esquivas, reacciones y vuelo se arma igual para todos; lo propio
// de cada personaje (ataques) se declara en su archivo con `clip(id, ranura)`.
export function perfilBiblioteca(id, extra = {}) {
  const r = BIBLIOTECAS[id];
  if (!r) throw new Error(`Sin biblioteca para ${id}`);
  const c = (k, alt) => r[k] ?? (alt ? r[alt] : undefined);
  const dir8 = (base) => ({
    F: c(`${base}_F`), B: c(`${base}_B`, `${base}_F`), L: c(`${base}_L`, `${base}_F`), R: c(`${base}_R`, `${base}_F`),
    LF: c(`${base}_FL`, `${base}_F`), RF: c(`${base}_FR`, `${base}_F`), LB: c(`${base}_BL`, `${base}_B`), RB: c(`${base}_BR`, `${base}_B`),
  });
  const p = {
    idle: c("idleCombate", "idle"),
    caminar: dir8("caminar"),
    correr: dir8("correr"),
    saltoInicio: { C: c("saltoInicio") },
    caida: { C: c("caida", "saltoAire") },
    aterrizaje: { C: { clip: c("aterrizaje"), hasta: 0.45 } },
    esquiva: { L: c("esquiva_L"), R: c("esquiva_R") },
    esquivaFin: { L: { clip: c("aterrizaje") }, R: { clip: c("aterrizaje") } },
    dashAereo: { clip: c("dash", "caida"), bucle: true },
    bloqueo: { clip: c("bloqueo"), bucle: true },
    golpeLigero: c("idleCombate", "idle"),
    golpeFuerte: { clip: c("golpeFuerte") },
    lanzado: { clip: c("lanzado"), bucle: true },
    agarrado: { clip: c("lanzado"), bucle: true },
    derribado: { clip: c("derribo") },
    levantarse: { clip: c("recuperacion") },
    aturdido: { clip: c("golpeFuerte"), bucle: true },
    ko: { clip: c("ko") },
    victoria: { clip: c("victoria"), bucle: true },
    recuperacionAerea: c("saltoInicio"),
  };
  if (r.vuelo_F) {
    p.vuelo = dir8("vuelo");
    p.vueloQuieto = { clip: c("hover", "idle"), bucle: true };
    p.vueloSubir = { clip: c("vuelo_U", "vuelo_F"), bucle: true };
  }
  return { ...p, ...extra };
}

// Ventana de un clip de la biblioteca por ranura: clip(id, "corte1", 0, 0.55, 1.1).
export function clipRanura(id, ranura, desde, hasta, velocidad = 1) {
  const nombre = BIBLIOTECAS[id]?.[ranura];
  if (!nombre) throw new Error(`[${id}] ranura sin clip: ${ranura}`);
  return ventanaAnim(nombre, desde, hasta, velocidad);
}

export const clipDe = (id, ranura) => BIBLIOTECAS[id]?.[ranura];
