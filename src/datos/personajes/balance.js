// Balance 0.7 por arquetipo. Se aplica una sola vez al cargar el roster, encima de los
// números de cada kit, para que el ajuste sea legible y reversible en un solo lugar.
//
// Diagnóstico (torneo CPU 0.6, 24 combates por personaje): los voladores y zoners ganaban
// 18–22 de 24 y los de cuerpo a cuerpo 0–10. Las causas medidas con tests/_duelo.mjs y
// tests/_alcance.mjs: daño por golpe cuerpo a cuerpo bajo, poco alcance efectivo y ningún
// coste real por pelear desde el aire. Las reglas que acompañan esta tabla viven en el motor:
//  - castigo aéreo (impactos.js): golpe cuerpo a cuerpo limpio a quien vuela = +20 % y corta
//    el vuelo 100 frames;
//  - las cuerdas (telaraña, tentáculo, cable) cortan el vuelo del rival al engancharlo;
//  - atacar mientras se vuela consume combustible extra (Luchador.js).
//
// cuerpo: multiplica el daño de los golpes cuerpo a cuerpo; distancia: proyectiles, haces,
// ondas, zonas y cuerdas; definitivo: todo el daño del ataque definitivo; vida; movilidad.
export const BALANCE_07 = {
  // Cuerpo a cuerpo: más daño por golpe, más alcance de avance, más movilidad para acercarse.
  spiderman: { lungeL1: 2.0, cuerpo: 1.75, distancia: 1.3, vida: 1.2, correr: 1.1, salto: 1.06, avance: 1.35 },
  wolverine: { cuerpo: 1.35, distancia: 1.0, vida: 1.05, correr: 1.1, salto: 1.05, avance: 1.35 },
  deadpool: { lungeL1: 2.2, cuerpo: 1.85, distancia: 1.3, vida: 1.2, correr: 1.1, salto: 1.05, avance: 1.35 },
  daredevil: { lungeL1: 2.4, cuerpo: 2.0, distancia: 1.35, vida: 1.6, correr: 1.1, salto: 1.06, avance: 1.35 },
  black_panther: { cuerpo: 1.35, distancia: 1.1, vida: 1.05, correr: 1.1, salto: 1.05, avance: 1.3 },
  venom: { cuerpo: 1.2, distancia: 1.1, vida: 1.04, correr: 1.06, avance: 1.2 },
  // Pesados: ya pegan fuerte; solo un poco más de vida para aguantar el acercamiento.
  hulk: { cuerpo: 0.82, distancia: 0.85, vida: 0.86 },
  // Voladores y zoners: menos daño a distancia y en el definitivo, un poco menos de vida.
  ironman: { cuerpo: 1.0, distancia: 0.8, definitivo: 0.75, vida: 0.92, combustible: 0.85 },
  ultron: { cuerpo: 1.0, distancia: 0.82, definitivo: 0.8, vida: 0.92, combustible: 0.85 },
  human_torch: { cuerpo: 1.0, distancia: 0.8, definitivo: 0.75, vida: 0.92, combustible: 0.85 },
  thor: { cuerpo: 0.88, distancia: 0.5, definitivo: 0.7, vida: 0.9, combustible: 0.9, enfriamiento: 1.7 },   // 0.10: dominaba a Daredevil (habilidades encadenadas)
  magneto: { cuerpo: 1.0, distancia: 0.86, definitivo: 0.85, vida: 0.95, combustible: 0.9 },
  doctor_strange: { cuerpo: 1.0, distancia: 0.92, definitivo: 0.9, vida: 1.0 },
};

// Los definitivos decidían los combates (500–700 de daño por partida en cada lado): todos
// bajan al 75 % (multiplicado por el factor propio del arquetipo, si lo tiene).
const DEFINITIVO_GLOBAL = 0.75;

// Alcance real del primer básico (tests/_alcanceL.mjs, rival quieto, distancia entre
// centros) menos un margen: la IA empieza el combo solo dentro de ese alcance.
const ALCANCE_IA = { venom: 2.3, hulk: 2.9, spiderman: 2.9, thor: 2.3, black_panther: 2.3, wolverine: 2.3, deadpool: 3.1, daredevil: 2.9 };

const escalar = (g, k) => { if (g && typeof g.dano === "number" && k !== 1) g.dano = Math.round(g.dano * k); };

export function aplicarBalance(def) {
  const b = BALANCE_07[def.id];
  if (!b || def.balance07) return;
  def.balance07 = true;
  if (ALCANCE_IA[def.id] && def.ia) def.ia.alcance = ALCANCE_IA[def.id];
  if (b.vida) def.vida = Math.round(def.vida * b.vida);
  const m = def.movilidad;
  if (b.correr) { m.correr *= b.correr; m.caminar *= Math.sqrt(b.correr); }
  if (b.salto) m.salto *= b.salto;
  if (b.combustible && m.vuelo?.combustible) m.vuelo.combustible = Math.round(m.vuelo.combustible * b.combustible);
  for (const a of Object.values(def.ataques)) {
    if (b.enfriamiento && a.cooldown) a.cooldown = Math.round(a.cooldown * b.enfriamiento);
    const kDef = a.definitivo ? (b.definitivo ?? 1) * DEFINITIVO_GLOBAL : 1;
    for (const g of a.golpes ?? []) escalar(g, (b.cuerpo ?? 1) * kDef);
    for (const p of a.proyectiles ?? []) escalar(p.golpe, (b.distancia ?? 1) * kDef);
    for (const ac of a.acciones ?? []) escalar(ac.golpe, (b.distancia ?? 1) * kDef);
    if (b.avance && !a.aereo && !a.definitivo) for (const av of a.avance ?? []) av.vel *= b.avance;
    // Primer golpe de la cadena básica: paso adelante más largo para no quedar fuera de
    // alcance de los pesados (medido con tests/_alcanceL.mjs).
    if (b.lungeL1 && a.id === def.inicio?.suelo?.L) for (const av of a.avance ?? []) av.vel *= b.lungeL1;
  }
}
