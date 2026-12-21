import { crearSim, A, B } from "/home/claude/mmc/tests/utilidades.js";
import { IACpu } from "/home/claude/mmc/src/juego/inteligencia-artificial/IACpu.js";
import { iniciarAtaque } from "/home/claude/mmc/src/juego/personajes/Luchador.js";
import { ROSTER } from "/home/claude/mmc/src/datos/personajes/roster.js";
const ids = Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto);
const res = [];
for (const id of ids) {
  // 1) Cada ataque individualmente, contra un rival quieto a 3 m.
  for (const atk of Object.keys(ROSTER[id].ataques)) {
    const sim = crearSim({ a: id, b: "hulk", distancia: 3, semilla: 3 });
    const l = sim.luchador(A); l.energia = 100; l.recurso = 100;
    if (ROSTER[id].ataques[atk].aereo) { l.pos.y = 3; l.enSuelo = false; l.estado = "caida"; }
    try {
      iniciarAtaque(l, atk, sim, sim.luchador(B));
      for (let f = 0; f < 300; f++) sim.paso({});
    } catch (e) { res.push(`${id}.${atk}: ${e.message}`); }
    const ok = sim.luchadores.every((x) => Number.isFinite(x.pos.x + x.pos.y + x.pos.z + x.hp));
    if (!ok) res.push(`${id}.${atk}: valores no finitos`);
  }
  // 2) CPU contra CPU 40 s.
  const sim = crearSim({ a: id, b: ids[(ids.indexOf(id) + 5) % ids.length], distancia: 8, semilla: 9 });
  const ias = [new IACpu(A, { semilla: 1 }), new IACpu(B, { semilla: 2 })];
  const usados = new Set(); let err = null;
  try { for (let f = 0; f < 2400 && sim.fase !== "fin"; f++) { const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); for (const ev of sim.drenarEventos()) if (ev.tipo === "ataque" && ev.luchador === A) usados.add(ev.ataque); } } catch (e) { err = e.stack.split("\n").slice(0, 3).join(" | "); }
  console.log(id.padEnd(15), "usados", [...usados].join(","), err ?? "", "hp", sim.luchadores.map((l) => Math.round(l.hp)).join("/"), "entidades", sim.entidades.length);
}
console.log(res.length ? res.join("\n") : "todos los ataques ejecutan sin errores");
