// Vuelca las ranuras de las bibliotecas (datos-dev/bibliotecas/<id>.json) a un módulo JS
// que la simulación y el render pueden importar sin red: ranura → clip.
import fs from "node:fs";
const out = {}, dur = {};
for (const f of fs.readdirSync("datos-dev/bibliotecas").filter((f) => f.endsWith(".json") && f !== "verificacion.json")) {
  const m = JSON.parse(fs.readFileSync(`datos-dev/bibliotecas/${f}`, "utf8"));
  if (!m.ranuras) continue;
  out[m.id] = Object.fromEntries(Object.entries(m.ranuras).map(([k, v]) => [k, v.clip]));
  // 0.9: duración (s) de los clips generados (30 fps), para declarar ventanas completas.
  dur[m.id] = Object.fromEntries(Object.entries(m.ranuras).filter(([, v]) => v.frames).map(([k, v]) => [k, +((v.frames - 1) / 30).toFixed(3)]));
}
fs.writeFileSync("src/datos/generado/bibliotecas.js", `// Generado por herramientas/generar-perfiles.mjs — no editar a mano.\nexport const BIBLIOTECAS = ${JSON.stringify(out)};\nexport const DURACIONES = ${JSON.stringify(dur)};\n`);
console.log("bibliotecas:", Object.keys(out).join(" "));
