import { crearSim, A, B } from "./utilidades.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { ROSTER } from "../src/datos/personajes/roster.js";
import { socketMundo } from "../src/juego/poderes/sockets.js";
const ids = process.argv[2] ? [process.argv[2]] : Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto);
for (const id of ids) {
  const fila = [];
  for (const atk of Object.keys(ROSTER[id].ataques)) {
    const a = ROSTER[id].ataques[atk];
    if (!a.golpes.length && !a.proyectiles && !a.acciones) continue;
    const sim = crearSim({ a: id, b: "hulk", distancia: Math.max(1.6, Math.min(5, (a.alcance || 2) * 0.8)), semilla: 3 });
    const l = sim.luchador(A), o = sim.luchador(B); l.energia = 100; l.recurso = 100;
    if (a.aereo) { l.pos.y = 1.2; o.pos.y = 1.2; l.enSuelo = o.enSuelo = false; }
    iniciarAtaque(l, atk, sim, o);
    let s0 = null;
    for (let f = 0; f < 240; f++) { if (f === (a.golpes[0]?.desde ?? -5)) s0 = a.golpes[0]?.socket || a.golpes[0]?.barrido ? socketMundo(l, a.golpes[0].socket ?? a.golpes[0].barrido) : null; sim.paso({}); }
    fila.push(`${atk}:${Math.round(o.def.vida - o.hp)}${s0 ? `(s ${s0.x.toFixed(1)},${s0.y.toFixed(1)},${s0.z.toFixed(1)})` : ""}`);
  }
  console.log(id.padEnd(14), fila.join("  "));
}
