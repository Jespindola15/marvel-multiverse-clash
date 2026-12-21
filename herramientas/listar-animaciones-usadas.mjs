// Genera docs/ANIMACIONES-USADAS.md: clips que usa el juego por personaje jugable y para qué.
import fs from "node:fs";
import venom from "../src/datos/personajes/venom.js";
import hulk from "../src/datos/personajes/hulk.js";
import magneto from "../src/datos/personajes/magneto.js";
const lin = ["# Animaciones utilizadas por Venom, Hulk y Magneto (0.5)", "", "Generado por `herramientas/listar-animaciones-usadas.mjs` desde los datos de cada personaje.", ""];
const nombreClip = (x) => typeof x === "string" ? x : x?.clip;
for (const def of [venom, hulk, magneto]) {
  lin.push(`## ${def.nombre}`, "", "### Perfil (locomoción, reacciones, estados)", "", "| Uso | Clip(s) |", "|---|---|");
  for (const [k, v] of Object.entries(def.modelo.animaciones)) {
    const clips = typeof v === "string" ? [v] : Array.isArray(v) ? v.map(nombreClip) : v.clip ? [v.clip] : Object.entries(v).map(([d, c]) => `${d}: ${nombreClip(c)}`);
    lin.push(`| ${k} | ${clips.join(" · ")} |`);
  }
  lin.push("", "### Ataques y habilidades", "", "| Id | Nombre | Clip(s) y ventana | Frames | Startup / activos / recuperación |", "|---|---|---|---|---|");
  for (const a of Object.values(def.ataques)) {
    const segs = (Array.isArray(a.anim) ? a.anim : a.anim ? [a.anim] : []).map((s) => `${s.clip} [${s.desde.toFixed(2)}–${s.hasta.toFixed(2)} s${s.velocidad !== 1 ? ` ×${s.velocidad}` : ""}${s.bucle ? ", bucle" : ""}]`);
    lin.push(`| ${a.id} | ${a.nombre} | ${segs.join(" → ")} | ${a.duracion} | ${a.startup} / ${a.finActivo - a.startup} / ${a.recovery} |`);
  }
  lin.push("");
}
fs.writeFileSync("docs/ANIMACIONES-USADAS.md", lin.join("\n"));
console.log("ok", lin.length);
