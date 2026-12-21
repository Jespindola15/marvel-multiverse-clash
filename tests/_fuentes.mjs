import { crearSim, A, B } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
const [a, b] = process.argv.slice(2);
const tot = {};
for (let s = 0; s < 4; s++) {
  const sim = crearSim({ a, b, distancia: 9, semilla: 11 + s });
  const ias = [new IACpu(A, { semilla: 5 + s }), new IACpu(B, { semilla: 6 + s })];
  let ult = {};
  for (let f = 0; f < 60 * 99 && sim.fase !== "fin"; f++) {
    const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e);
    for (const ev of sim.drenarEventos()) {
      if (ev.tipo === "ataque") ult[ev.luchador] = ev.ataque;
      if (ev.tipo === "impacto") { const k = `${ev.atacante === A ? a : b}:${ev.clase ?? "-"}:${ult[ev.atacante] ?? "?"}`; tot[k] = (tot[k] ?? 0) + (ev.dano ?? 0); }
    }
  }
}
console.log(Object.entries(tot).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v)}`).join("\n"));
