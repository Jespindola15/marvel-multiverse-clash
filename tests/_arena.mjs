// Métricas de arena: cuerpo a cuerpo contra voladores y tiradores (balance del tamaño del escenario).
// Uso: node tests/_arena.mjs [partidas]   (ESC=nombre del escenario exportado en datos/escenarios.js)
import { crearSim, A, B } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
import * as ESCENARIOS from "../src/datos/escenarios.js";
const n = +(process.argv[2] ?? 6);
const esc = process.env.ESC ? ESCENARIOS[process.env.ESC] : undefined;
const PARES = [["spiderman", "ironman"], ["wolverine", "ultron"], ["hulk", "magneto"], ["daredevil", "human_torch"], ["venom", "doctor_strange"], ["black_panther", "thor"]];
const filas = [];
for (const [a, b] of PARES) {
  const t = { ganaA: 0, f: 0, aireA: 0, aireB: 0, altA: 0, altB: 0, dist: 0, cerca: 0, golpesA: 0, golpesB: 0, caidas: 0 };
  for (let s = 0; s < n; s++) {
    for (const [x, y] of [[a, b], [b, a]]) {
      const sim = crearSim({ a: x, b: y, distancia: 9, semilla: 11 + s * 7, ...(esc ? { escenario: esc } : {}) });
      const ias = [new IACpu(A, { semilla: 5 + s }), new IACpu(B, { semilla: 6 + s })];
      let f = 0;
      for (; f < 60 * 99 && sim.fase !== "fin"; f++) {
        const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e);
        const la = sim.luchador(A), lb = sim.luchador(B);
        const melee = x === a ? la : lb, rango = x === a ? lb : la;
        for (const ev of sim.drenarEventos()) {
          if (ev.tipo === "impacto") { if (ev.atacante === melee.id) t.golpesA++; else if (ev.atacante === rango.id) t.golpesB++; }
          if (ev.tipo === "caida") t.caidas++;
        }
        t.aireA += !melee.enSuelo; t.aireB += !rango.enSuelo; t.altA += melee.pos.y; t.altB += rango.pos.y;
        const d = Math.hypot(la.pos.x - lb.pos.x, la.pos.z - lb.pos.z); t.dist += d; if (d < 3 && Math.abs(la.pos.y - lb.pos.y) < 2) t.cerca++;
      }
      t.f += f;
      const la = sim.luchador(A), lb = sim.luchador(B);
      const ganaPrimero = sim.fase === "fin" ? sim.ganador === 0 : la.hp / la.def.vida > lb.hp / lb.def.vida;
      if ((x === a) === ganaPrimero) t.ganaA++;
    }
  }
  const P = 2 * n, F = t.f;
  filas.push({ par: `${a} vs ${b}`, "gana cuerpo a cuerpo": `${t.ganaA}/${P}`, "duración (s)": +(F / P / 60).toFixed(1), "aire c/c %": +(100 * t.aireA / F).toFixed(1), "aire rival %": +(100 * t.aireB / F).toFixed(1), "altura media rival": +(t.altB / F).toFixed(2), "distancia media": +(t.dist / F).toFixed(1), "cerca %": +(100 * t.cerca / F).toFixed(1), "golpes c/c": t.golpesA, "golpes rival": t.golpesB, caídas: t.caidas });
}
console.table(filas);
if (process.env.JSON) console.log(JSON.stringify(filas));
