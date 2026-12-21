// Clasificación automática de clips por nombre (convención de esqueletos tipo
// Unreal usada por los modelos de Marvel Rivals). Reutilizable para todo el roster:
// las reglas se evalúan en orden y la primera que coincide gana.
const REGLAS = [
  ["Emotes", /^Emote_/i],
  ["Muerte", /^(Dead_|DeathPose_|LieDown|Fight_Liedown|SmashLieDown)/i],
  ["Reacciones", /^(KnockOut|Knockout|Giddiness|Repulse_|A\d+_\d+)/i],
  ["Estados externos", /^(ChainSawed|Cobweb|GammaCage|EyeOfAgamotto|Smash|Sleep)/i],
  ["Pared y gateo", /(Onwall|LowCrawl|Wallrun|Swinging.*LowCrawl|Move_To_LowCrawl|Jump_To_LowCrawl)/i],
  ["Salto", /^Jump_/i],
  ["Locomoción", /^(Idle|Walk_|Run_|Stop_|Turn_)/i],
  ["Ataques básicos", /^\d+_Attack\d+/i],
  ["Movilidad", /^\d+_(Swing|Ground_Flight|Dash|Fire)/i],
  ["Habilidades", /^\d{5,6}_/],
  ["Intro", /^Fight_Start/i],
];

export const CATEGORIAS = [...REGLAS.map(([c]) => c), "Otros"];

export function categoriaDe(nombre) {
  for (const [cat, re] of REGLAS) if (re.test(nombre)) return cat;
  return "Otros";
}

export function clasificar(nombres) {
  const out = Object.fromEntries(CATEGORIAS.map((c) => [c, []]));
  for (const n of nombres) out[categoriaDe(n)].push(n);
  for (const c of CATEGORIAS) if (!out[c].length) delete out[c];
  return out;
}

// Dirección codificada en el sufijo del clip (F, B, LF, RF, LB, RB, L, R).
export function direccionDe(nombre) {
  const m = nombre.match(/_(Fwd|Bwd|F|B|LF|RF|LB|RB|L|R)(_C)?$/);
  if (!m) return null;
  return { Fwd: "F", Bwd: "B" }[m[1]] ?? m[1];
}
