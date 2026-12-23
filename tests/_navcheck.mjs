// 0.11 · Recorre cada arista caminable del grafo de navegación con la física real.
// Uso: node tests/_navcheck.mjs [personaje]
import { crearSim, ent, A } from "./utilidades.js";
import { MANZANA_NY } from "../src/datos/escenarios.js";
const pj = process.argv[2] ?? "wolverine";
const nodos = Object.fromEntries(MANZANA_NY.nav.nodos.map((n) => [n.id, n]));
let ok = 0, mal = [];
for (const [a, b, opt] of MANZANA_NY.nav.aristas) {
  if (opt?.trepar) continue;
  for (const [p, q] of [[a, b], [b, a]]) {
    const sim = crearSim({ a: pj, b: "spiderman_proto", distancia: 40 });
    const l = sim.luchador(A), o = sim.luchador("1:0");
    o.pos = { x: -19, y: 0, z: -15 };
    const P = nodos[p], Q = nodos[q];
    l.pos = { x: P.x, y: P.y + 0.05, z: P.z }; l.posPrevia = { ...l.pos }; l.enSuelo = false; l.vel = { x: 0, y: 0, z: 0 };
    let llego = -1;
    for (let f = 0; f < 420; f++) {
      const dx = Q.x - l.pos.x, dz = Q.z - l.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.7 && Math.abs(l.pos.y - Q.y) < 0.6) { llego = f; break; }
      sim.paso({ [A]: ent({ mx: dx / (d || 1), mz: dz / (d || 1) }) }); sim.drenarEventos();
    }
    if (llego >= 0) ok++; else mal.push(`${p} → ${q}: quedó en (${l.pos.x.toFixed(1)}, ${l.pos.y.toFixed(2)}, ${l.pos.z.toFixed(1)}) estado ${l.estado}`);
  }
}
console.log(`${pj}: ${ok} recorridos correctos, ${mal.length} fallidos`);
for (const m of mal) console.log("  ✗", m);
