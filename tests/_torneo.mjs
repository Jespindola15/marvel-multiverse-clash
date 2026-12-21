import { crearSim, A, B } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
import { ROSTER } from "../src/datos/personajes/roster.js";
const ids = Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto && ROSTER[k].jugable);
const gan = Object.fromEntries(ids.map((i) => [i, 0])), dur = [];
const t0 = Date.now();
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (const lado of [0, 1]) {
  const [a, b] = lado ? [ids[j], ids[i]] : [ids[i], ids[j]];
  const sim = crearSim({ a, b, distancia: 9, semilla: i * 31 + j * 7 + lado });
  const ias = [new IACpu(A, { semilla: 5 + lado }), new IACpu(B, { semilla: 6 + lado })];
  let f = 0;
  for (; f < 60 * 99 && sim.fase !== "fin"; f++) { const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); sim.drenarEventos(); }
  const w = sim.fase === "fin" ? (sim.ganador === 0 ? a : b) : (sim.luchador(A).hp / sim.luchador(A).def.vida > sim.luchador(B).hp / sim.luchador(B).def.vida ? a : b);
  gan[w]++; dur.push(f / 60);
}
dur.sort((x, y) => x - y);
console.log("victorias (de 24):", Object.entries(gan).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
console.log("duración s: mediana", dur[dur.length >> 1].toFixed(0), "p10", dur[Math.floor(dur.length * 0.1)].toFixed(0), "p90", dur[Math.floor(dur.length * 0.9)].toFixed(0), "· partidas", dur.length, "·", ((Date.now() - t0) / 1000).toFixed(0), "s");
