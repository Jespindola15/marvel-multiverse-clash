import { BIBLIOTECAS, DURACIONES } from "../generado/bibliotecas.js";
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
  // 0.9 · reacciones direccionales y por intensidad, caídas y levantadas variadas,
  // frenado y giros en el sitio (clips de la ampliación 0.9 cuando existen).
  const ventanaFinal = (k, largo) => (r[k] ? { clip: r[k], desdeFinal: largo } : undefined);
  p.reacciones = {
    espalda: c("golpeEspalda"), izquierda: c("golpeIzquierda"), derecha: c("golpeDerecha"),
    medio: c("golpeMedio"), fuerte: c("golpeFuerte"), tambaleo: c("r_tambaleo"), trastabillar: c("r_trastabillar"),
  };
  if (r.r_caidaEspalda) p.derribado = { F: { clip: r.r_caidaEspalda, desde: 0.55 }, B: r.r_caidaCara ? { clip: r.r_caidaCara, desde: 0.9 } : { clip: r.r_caidaEspalda, desde: 0.55 } };
  const lev = [ventanaFinal("r_levantarseEspalda", 1.0), ventanaFinal("r_levantarseLado", 1.0), ventanaFinal("r_levantarseCara", 1.0)].filter(Boolean);
  if (lev.length) p.levantarseVariantes = lev;
  if (r.aturdido) p.aturdido = { clip: r.aturdido, bucle: true };
  if (r.rebotePared) p.rebotePared = { clip: r.rebotePared };
  const fren = r.frenado ?? r.l_frenado;
  if (fren) p.frenado = { clip: fren, hasta: r.frenado ? undefined : 0.7 };
  if (r.l_giroRapidoI) p.giroRapido = { L: { clip: r.l_giroRapidoI, hasta: 0.6 }, R: { clip: r.l_giroRapidoD, hasta: 0.6 } };
  if (r.l_defensaLateral) p.pasoLateral = { clip: r.l_defensaLateral };
  // 0.10: rodada en el suelo para la recuperación activa (rodar y levantarse).
  if (r.r_rodarSuelo || r.rodada || r.r_levantarseLado) p.rodadaSuelo = r.r_rodarSuelo ? { clip: r.r_rodarSuelo } : r.rodada ? { clip: r.rodada } : { clip: r.r_levantarseLado, desdeFinal: 1.0 };
  if (r.giro_L) p.giro = { L: { clip: r.giro_L }, R: { clip: r.giro_R ?? r.giro_L } };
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
  // 0.9: sin `hasta`, la ventana llega al final del clip generado.
  if (hasta == null) hasta = DURACIONES?.[id]?.[ranura];
  if (hasta == null) throw new Error(`[${id}] ${ranura}: falta "hasta" (clip sin duración conocida)`);
  return ventanaAnim(nombre, desde, hasta, velocidad);
}

export const clipDe = (id, ranura) => BIBLIOTECAS[id]?.[ranura];
export const duracionRanura = (id, ranura) => DURACIONES?.[id]?.[ranura];
