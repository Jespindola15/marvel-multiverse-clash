import { crearSim, avanzar, A, B } from "./utilidades.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { ROSTER } from "../src/datos/personajes/roster.js";
// Alcance efectivo de cada ataque básico: daño contra rival quieto a distintas distancias.
const ids = Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto && ROSTER[k].jugable);
for (const id of ids) {
  const fila = [];
  for (const d of [1.2, 1.8, 2.4, 3.0]) {
    let tot = 0;
    for (const atk of ["L1", "H1"]) {
      const sim = crearSim({ a: id, b: "venom", distancia: d, semilla: 3 });
      const l = sim.luchador(A), o = sim.luchador(B); l.recurso = 100; l.energia = 0; o.def = { ...o.def }; 
      const hp = o.hp; iniciarAtaque(l, ROSTER[id].inicio.suelo[atk[0]], sim, o); avanzar(sim, 70);
      tot += hp - o.hp;
    }
    fila.push(`${d}m:${tot}`);
  }
  console.log(id.padEnd(15), fila.join("  "));
}
