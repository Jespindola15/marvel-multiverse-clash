// Diagnóstico de un duelo CPU vs CPU: tiempo en el aire, distancia, daño por fuente.
import { crearSim, A, B } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
const [a, b, n = 4] = process.argv.slice(2);
const tot = { gana: { [a]: 0, [b]: 0 } };
for (let s = 0; s < +n; s++) {
  const sim = crearSim({ a, b, distancia: 9, semilla: 11 + s * 7 });
  const ias = [new IACpu(A, { semilla: 5 + s }), new IACpu(B, { semilla: 6 + s })];
  const st = { aireB: 0, altB: 0, dist: 0, f: 0, danoA: {}, danoB: {}, intencionA: {} };
  for (let f = 0; f < 60 * 99 && sim.fase !== "fin"; f++) {
    const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e);
    for (const ev of sim.drenarEventos()) if (ev.tipo === "impacto" || ev.tipo === "bloqueo" || ev.tipo === "armadura") {
      const at = sim.luchador(ev.atacante); if (!at) continue;
      const m = at.id === A ? st.danoA : st.danoB; const k = (at.ataque?.id ?? "proy") + ":" + ev.tipo; m[k] = (m[k] ?? 0) + (ev.dano ?? 0);
    }
    const la = sim.luchador(A), lb = sim.luchador(B);
    st.f++; st.dist += Math.hypot(la.pos.x - lb.pos.x, la.pos.z - lb.pos.z); if (!lb.enSuelo) st.aireB++; st.altB += lb.pos.y;
    st.intencionA[ias[0].intencion] = (st.intencionA[ias[0].intencion] ?? 0) + 1;
  }
  const la = sim.luchador(A), lb = sim.luchador(B);
  const w = sim.fase === "fin" ? (sim.ganador === 0 ? a : b) : (la.hp / la.def.vida > lb.hp / lb.def.vida ? a : b);
  tot.gana[w]++;
  const top = (m) => Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k}=${v}`).join(" ");
  console.log(`#${s} gana ${w} en ${(st.f / 60).toFixed(0)}s · ${b} en el aire ${(100 * st.aireB / st.f).toFixed(0)}% alt ${(st.altB / st.f).toFixed(1)} · dist ${(st.dist / st.f).toFixed(1)}`);
  console.log(`   daño ${a}: ${top(st.danoA)}`);
  console.log(`   daño ${b}: ${top(st.danoB)}`);
  console.log(`   intención IA ${a}: ${top(st.intencionA)}`);
}
console.log(tot.gana);
