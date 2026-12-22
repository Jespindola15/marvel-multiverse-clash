import { crearSim, avanzar, A, B } from "./utilidades.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { ROSTER } from "../src/datos/personajes/roster.js";
// Distancia máxima (entre centros) a la que el primer ataque básico conecta con un rival quieto.
const ids = Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto && ROSTER[k].jugable);
for (const id of ids) {
  let max = 0;
  for (let d = 1.0; d <= 4.01; d += 0.2) {
    const sim = crearSim({ a: id, b: "venom", distancia: d, semilla: 3 });
    const l = sim.luchador(A), o = sim.luchador(B); const hp = o.hp;
    iniciarAtaque(l, ROSTER[id].inicio.suelo.L, sim, o); avanzar(sim, 50);
    if (o.hp < hp) max = d;
  }
  console.log(id.padEnd(15), "alcance L1:", max.toFixed(1), "m");
}
