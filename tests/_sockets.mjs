import { ROSTER } from "../src/datos/personajes/roster.js";
import { socketLocal } from "../src/juego/poderes/sockets.js";
const malos = [];
for (const def of Object.values(ROSTER)) {
  if (def.oculto) continue;
  for (const a of Object.values(def.ataques)) a.golpes.forEach((g, i) => {
    const s = g.socket ?? g.barrido; if (!s) return;
    let mejor = -9;
    for (let f = g.desde; f <= g.hasta; f++) mejor = Math.max(mejor, socketLocal(def, s, a, f).z);
    if (mejor < 0.35) malos.push(`${def.id}.${a.id}[${i}] ${s} z=${mejor.toFixed(2)}`);
  });
}
console.log(malos.join("\n") || "ok");
