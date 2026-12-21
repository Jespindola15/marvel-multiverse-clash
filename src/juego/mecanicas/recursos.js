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
  // 0.6
  telarana: { nombre: "FLUIDO ARÁCNIDO", color: "#e8f1ff", max: 100, inicial: 100, regen: 0.32, regenAire: 0.2, alGolpear: 0.6, alRecibir: 0, decaeTras: Infinity },
  reactor: { nombre: "REACTOR ARC", color: "#7fe8ff", max: 100, inicial: 80, regen: 0.2, regenAire: 0.14, alGolpear: 1, alRecibir: 0, decaeTras: Infinity },
  trueno: { nombre: "CARGA DE TRUENO", color: "#9fd3ff", max: 100, inicial: 25, regen: 0.03, regenAire: 0.03, alGolpear: 4, alRecibir: 0.04, decaeTras: Infinity },
  calor: { nombre: "CALOR", color: "#ff9a3d", max: 100, inicial: 60, regen: 0.24, regenAire: 0.24, alGolpear: 1.2, alRecibir: 0, decaeTras: Infinity },
  cinetica: { nombre: "ENERGÍA CINÉTICA", color: "#c68bff", max: 100, inicial: 0, regen: -0.04, regenAire: -0.04, alGolpear: 0.6, alRecibir: 0.32, decaeTras: 300 },
  berserker: { nombre: "FURIA BERSERKER", color: "#ffd04a", max: 100, inicial: 0, regen: -0.05, regenAire: -0.05, alGolpear: 2.6, alRecibir: 0.12, decaeTras: 240 },
  municion: { nombre: "MUNICIÓN", color: "#ff5b5b", max: 12, inicial: 12, regen: 0, regenAire: 0, alGolpear: 0, alRecibir: 0, decaeTras: Infinity, entero: true },
  concentracion: { nombre: "SENTIDO RADAR", color: "#ff6464", max: 100, inicial: 60, regen: 0.14, regenAire: 0.14, alGolpear: 0.8, alRecibir: 0, decaeTras: Infinity },
  magia: { nombre: "MAGIA ARCANA", color: "#ffb347", max: 100, inicial: 70, regen: 0.21, regenAire: 0.21, alGolpear: 0.8, alRecibir: 0, decaeTras: Infinity },
  nucleo: { nombre: "NÚCLEO", color: "#ff4b4b", max: 100, inicial: 60, regen: 0.16, regenAire: 0.16, alGolpear: 1, alRecibir: 0, decaeTras: Infinity },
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

// Factor de regeneración (Wolverine, Deadpool): misma idea, con parámetros propios.
export function actualizarRegeneracion(l, sim) {
  const r = l.def.regeneracion;
  if (!r || sim.fase !== "combate" || l.hp <= 0 || l.vidaRecuperable <= 0) return;
  const retraso = l.efectos.berserker > 0 ? r.retraso * 0.4 : r.retraso;
  if (l.framesSinDano < retraso) return;
  const cura = Math.min(r.porFrame * (l.efectos.berserker > 0 ? 2 : 1), l.vidaRecuperable);
  l.hp = Math.min(l.def.vida, l.hp + cura);
  l.vidaRecuperable -= cura;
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
  if (victima.def.regeneracion) victima.vidaRecuperable = Math.min(victima.def.vida * victima.def.regeneracion.max, victima.vidaRecuperable + dano * victima.def.regeneracion.porcentaje);
  if (victima.def.recurso === "biomasa") victima.vidaRecuperable = Math.min(victima.def.vida * 0.3, victima.vidaRecuperable + dano * 0.35);
}

// Multiplicador de daño del atacante (furia de Hulk, estado de furia gamma).
export function multiplicadorDano(l) {
  let m = 1;
  if (l.def.recurso === "furia") m *= 1 + 0.4 * (l.recurso / 100);
  if (l.efectos.furiaGamma > 0) m *= 1.25;
  if (l.efectos.berserker > 0) m *= 1.3;
  if (l.efectos.electrico > 0) m *= 1.2;
  if (l.efectos.combustion > 0) m *= 1.2;
  return m;
}

// Reducción de daño de la víctima (coraza simbionte, campo magnético).
export function reduccionDano(v, { proyectil }) {
  if (v.efectos.coraza > 0) return 0.5;
  if (v.efectos.campo > 0) return proyectil ? 0.25 : 0.6;
  if (v.efectos.berserker > 0) return 0.8;
  return 1;
}

// ¿Este golpe ligero no interrumpe a la víctima? (armadura de habilidad, furia, coraza, campo)
export function resisteInterrupcion(v, g) {
  if (g.lanza || g.derriba || g.agarre) return false;
  const ligero = g.dano <= 60 && Math.abs(g.empuje.h) < 6;
  if (!ligero) return false;
  if (v.efectos.coraza > 0 || v.efectos.campo > 0 || v.efectos.furiaGamma > 0 || v.efectos.berserker > 0) return true;
  const a = v.ataque;
  if (v.estado === "ataque" && a?.armadura && v.f >= a.armadura[0] && v.f <= a.armadura[1]) return true;
  // Furia ≥ 50: la cadena de puñetazos de Hulk no se interrumpe con golpes ligeros.
  if (v.estado === "ataque" && v.def.recurso === "furia" && v.recurso >= 50 && a && /^L\d/.test(a.id)) return true;
  return false;
}
