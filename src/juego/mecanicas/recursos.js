// Recursos exclusivos por personaje (0.5). Independientes de la energía de equipo
// (que sigue alimentando los definitivos). Cada tipo define cómo se gana, cómo se
// recupera y qué efectos pasivos tiene. Todo es determinista y vive en el luchador
// (`l.recurso`), así que entra en guardar/restaurar sin trabajo extra.
//
//  biomasa (Venom)      se regenera sola y al golpear; la consumen la coraza y la
//                       regeneración limitada de vida.
//  furia (Hulk)         sube al golpear y al recibir daño; decae fuera de combate;
//                       multiplica el daño y, desde 50, da armadura a la cadena básica.
//  magnetismo (Magneto) se regenera rápido (más lento en vuelo); la gastan las
//                       habilidades; el campo la recarga al absorber proyectiles.

import { COMBATE } from "../motor/constantes.js";

export const TIPOS_RECURSO = {
  biomasa: { nombre: "BIOMASA", color: "#d8e2ff", max: 100, inicial: 60, regen: 0.045, regenAire: 0.045, alGolpear: 2.5, alRecibir: 0.0, decaeTras: Infinity },
  furia: { nombre: "FURIA GAMMA", color: "#59ff7a", max: 100, inicial: 0, regen: -0.06, regenAire: -0.06, alGolpear: 3.5, alRecibir: 0.09, decaeTras: 180 },
  magnetismo: { nombre: "MAGNETISMO", color: "#c792ff", max: 100, inicial: 70, regen: 0.22, regenAire: 0.09, alGolpear: 1.2, alRecibir: 0.0, decaeTras: Infinity },
};

export const tipoRecurso = (l) => (l.def.recurso ? TIPOS_RECURSO[l.def.recurso] : null);

export function recursoInicial(def) {
  return def.recurso ? TIPOS_RECURSO[def.recurso].inicial : 0;
}

export function sumarRecurso(l, cantidad) {
  const t = tipoRecurso(l);
  if (!t) return;
  l.recurso = Math.max(0, Math.min(t.max, l.recurso + cantidad));
}

// Paso por frame: regeneración/decaimiento y regeneración limitada de vida (Venom).
export function actualizarRecurso(l, sim) {
  const t = tipoRecurso(l);
  if (!t || sim.fase !== "combate") return;
  l.framesSinDano++;
  l.framesSinCombate++;
  const enAire = !l.enSuelo;
  let r = enAire ? t.regenAire : t.regen;
  if (r < 0 && l.framesSinCombate < t.decaeTras) r = 0;  // la furia solo decae fuera de combate
  if (l.efectos.furiaGamma > 0) r = Math.max(r, 0);
  if (l.efectos.coraza > 0) r = -0.16;                     // la coraza consume biomasa
  sumarRecurso(l, r);

  // Regeneración limitada (biomasa): solo recupera la parte "gris" de la vida
  // (un porcentaje del último daño recibido) y solo tras un rato sin recibir golpes.
  if (l.def.recurso === "biomasa" && l.vidaRecuperable > 0 && l.framesSinDano > COMBATE.framesRegenerarTrasDano && l.recurso > 1 && l.hp > 0) {
    const cura = Math.min(0.6, l.vidaRecuperable);
    l.hp = Math.min(l.def.vida, l.hp + cura);
    l.vidaRecuperable -= cura;
    sumarRecurso(l, -cura * 0.06);
  }
}

// Ganancias al golpear / recibir daño.
export function alGolpear(atacante, dano) {
  const t = tipoRecurso(atacante);
  if (!t) return;
  atacante.framesSinCombate = 0;
  sumarRecurso(atacante, t.alGolpear * Math.min(2, dano / 50));
}

export function alRecibir(victima, dano) {
  victima.framesSinDano = 0;
  victima.framesSinCombate = 0;
  const t = tipoRecurso(victima);
  if (!t) return;
  sumarRecurso(victima, t.alRecibir * dano);
  if (victima.def.recurso === "biomasa") victima.vidaRecuperable = Math.min(victima.def.vida * 0.3, victima.vidaRecuperable + dano * 0.35);
}

// Multiplicador de daño del atacante (furia de Hulk, estado de furia gamma).
export function multiplicadorDano(l) {
  let m = 1;
  if (l.def.recurso === "furia") m *= 1 + 0.4 * (l.recurso / 100);
  if (l.efectos.furiaGamma > 0) m *= 1.25;
  return m;
}

// Reducción de daño de la víctima (coraza simbionte, campo magnético).
export function reduccionDano(v, { proyectil }) {
  if (v.efectos.coraza > 0) return 0.5;
  if (v.efectos.campo > 0) return proyectil ? 0.25 : 0.6;
  return 1;
}

// ¿Este golpe ligero no interrumpe a la víctima? (armadura de habilidad, furia, coraza, campo)
export function resisteInterrupcion(v, g) {
  if (g.lanza || g.derriba || g.agarre) return false;
  const ligero = g.dano <= 60 && Math.abs(g.empuje.h) < 6;
  if (!ligero) return false;
  if (v.efectos.coraza > 0 || v.efectos.campo > 0 || v.efectos.furiaGamma > 0) return true;
  const a = v.ataque;
  if (v.estado === "ataque" && a?.armadura && v.f >= a.armadura[0] && v.f <= a.armadura[1]) return true;
  // Furia ≥ 50: la cadena de puñetazos de Hulk no se interrumpe con golpes ligeros.
  if (v.estado === "ataque" && v.def.recurso === "furia" && v.recurso >= 50 && a && /^L\d/.test(a.id)) return true;
  return false;
}
