// 0.9 · Genera docs/HABILIDADES-0.9.md: repertorio de cada personaje por contexto.
import fs from "node:fs";
import { ROSTER } from "../src/datos/personajes/roster.js";
const ids = ["spiderman", "venom", "hulk", "magneto", "thor", "ironman", "wolverine", "black_panther", "doctor_strange", "human_torch", "deadpool", "daredevil", "ultron"];
const BIB = { spiderman: "spider_man", ironman: "iron_man" };
const CTX = [["suelo", "Base en suelo"], ["carrera", "En carrera"], ["contra", "Tras esquivar (contraataque)"], ["atras", "Alejándose del rival"], ["aire", "En el aire"], ["persecucion", "Persecución (rival lanzado)"], ["descenso", "Bajando (remate)"]];
let md = "# Repertorio de combate 0.10 (generado)\n\nGenerado por `herramientas/listar-movimientos.mjs` a partir de los datos del juego. L = clic izquierdo, H = clic derecho, S/A/M/U = Q/E/F/R, G = agarre/esquiva ofensiva.\n\n**0.10:** en los remates (fuerte, lanzador, barrido, giratorio) la dirección elige la salida del rival: lateral = despide hacia ese lado, atrás = lo levanta para perseguirlo. Derribado: esquiva + dirección = rodar y levantarse lejos; esquiva sola = levantarse rápido.\n";
for (const id of ids) {
  const d = ROSTER[id];
  const m = JSON.parse(fs.readFileSync(`public/animaciones/${BIB[id] ?? id}.json`, "utf8"));
  const distintas = Object.values(m.ranuras).filter((v) => v.tipo !== "derivado").length;
  const nombre = (aid) => d.ataques[aid] ? `${d.ataques[aid].nombre} (${aid}${d.ataques[aid].tipoMovimiento ? ", " + d.ataques[aid].tipoMovimiento : ""})` : aid;
  md += `\n## ${d.nombre}\n\nAnimaciones en biblioteca: ${distintas} (sin contar direcciones derivadas). Ataques definidos: ${Object.keys(d.ataques).length}.\n\n`;
  // Cadena L desde L1 siguiendo siguiente.L y remates H
  const cadena = []; let a = d.inicio.suelo.L, vistos = new Set();
  while (a && d.ataques[a] && !vistos.has(a)) { vistos.add(a); const x = d.ataques[a]; cadena.push(`${nombre(a)}${x.siguiente?.H ? ` → H: ${nombre(x.siguiente.H)}` : ""}`); a = x.siguiente?.L; }
  md += `- **Cadena L**: ${cadena.join(" ⟶ ")}\n`;
  for (const [c, t] of CTX.slice(1)) if (d.inicio[c]) md += `- **${t}**: ${Object.entries(d.inicio[c]).filter(([b]) => ["L", "H"].includes(b)).map(([b, x]) => `${b} = ${nombre(x)}`).join(" · ")}\n`;
  if (d.ia?.tactica) md += `- **IA táctica**: distancia ${d.ia.tactica.distancia} m · entradas ${d.ia.tactica.entradas.join(", ")} · salidas ${d.ia.tactica.salidas.join(", ")}\n`;
}
fs.writeFileSync("docs/HABILIDADES-0.10.md", md);
console.log("ok", md.length);
