// 0.10 · Demostración de combos por simulación real (misma lógica que el probador del Power Lab).
// Uso: node tests/_combos.mjs  → tabla por personaje y combo (golpes, daño, desplazamiento, altura).
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
const IDS = ["spiderman", "venom", "hulk", "magneto", "thor", "ironman", "wolverine", "black_panther", "doctor_strange", "human_torch", "deadpool", "daredevil", "ultron"];
const COMBOS = ["L L L L", "L L H", "L H", "carrera:L L H", "contra:L L H", "L L lado:H", "L L atrasR:H salto L"];
export function combo(id, texto, rival = "venom") {
  const sim = crearSim({ a: id, b: rival, distancia: 1.8 });
  const yo = sim.luchador(A), obj = sim.luchador(B);
  if (texto.startsWith("carrera")) { obj.pos.z = yo.pos.z + 7; }
  const pasos = texto.split(/\s+/); let i = 0, espera = 0;
  const p0 = { ...yo.pos }, q0 = { ...obj.pos }, hp0 = obj.hp; let golpes = 0, hMax = 0, ids = [];
  const ev = avanzar(sim, 420, () => {
    const e = ent();
    const h = (() => { const dx = obj.pos.x - yo.pos.x, dz = obj.pos.z - yo.pos.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d }; })();
    hMax = Math.max(hMax, obj.pos.y);
    if (yo.ataque && ids.at(-1) !== yo.ataque.id) ids.push(yo.ataque.id);
    if (i >= pasos.length) return { [A]: e };
    const [ctx, b] = pasos[i].includes(":") ? pasos[i].split(":") : [null, pasos[i]];
    espera++;
    const listo = yo.estado !== "ataque" || (yo.conectado && yo.f >= (yo.ataque?.golpes?.[0]?.hasta ?? 1)) || (yo.ataque && yo.f > yo.ataque.finActivo);
    if (ctx === "carrera" && espera < 30) { e.mx = h.x; e.mz = h.z; e.correr = true; return { [A]: e }; }
    if (ctx === "contra" && espera === 1) { e.mx = h.z; e.mz = -h.x; e.esquiva = true; return { [A]: e }; }
    if (ctx === "contra" && espera < 12) return { [A]: e };
    if (ctx === "lado") { e.mx = h.z; e.mz = -h.x; }
    if (ctx === "atrasR") { e.mx = -h.x; e.mz = -h.z; }
    if (!listo && espera < 90) return { [A]: e };
    if (b === "salto") e.salto = true; else e[b] = true;
    i++; espera = 0;
    return { [A]: e };
  });
  golpes = ev.filter((x) => x.tipo === "impacto" && x.atacante === yo.id).length;
  return {
    golpes, dano: Math.round(hp0 - obj.hp), ataques: ids.join(">"),
    avanceAtacante: +Math.hypot(yo.pos.x - p0.x, yo.pos.z - p0.z).toFixed(2),
    desplazRival: +Math.hypot(obj.pos.x - q0.x, obj.pos.z - q0.z).toFixed(2),
    alturaRival: +hMax.toFixed(2), remate: obj.remate ?? "-",
  };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  let md = "| Personaje | Combo | Ataques | Golpes | Daño | Avance atacante (m) | Desplazamiento rival (m) | Altura máx. rival (m) | Remate |\n|---|---|---|---|---|---|---|---|---|\n";
  for (const id of IDS) for (const c of COMBOS) {
    const r = combo(id, c, id === "venom" ? "spiderman" : "venom");
    md += `| ${id} | ${c} | ${r.ataques} | ${r.golpes} | ${r.dano} | ${r.avanceAtacante} | ${r.desplazRival} | ${r.alturaRival} | ${r.remate} |\n`;
  }
  console.log(md);
}
