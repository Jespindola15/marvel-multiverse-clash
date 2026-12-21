// Genera docs/ANIMACIONES-ROSTER.md a partir de los manifiestos de datos-dev/bibliotecas.
// Uso: node herramientas/retarget/informe.mjs
import fs from "node:fs";
import { BIBLIOTECAS, FUENTES, UNIVERSALES } from "./bibliotecas.mjs";

const NOMBRES = { venom: "Venom", hulk: "Hulk", magneto: "Magneto", thor: "Thor", human_torch: "Human Torch", black_panther: "Black Panther", wolverine: "Wolverine", iron_man: "Iron Man", spider_man: "Spider-Man", doctor_strange: "Doctor Strange", deadpool: "Deadpool", daredevil: "Daredevil", ultron: "Ultron" };
const verificacion = fs.existsSync("datos-dev/bibliotecas/verificacion.json") ? JSON.parse(fs.readFileSync("datos-dev/bibliotecas/verificacion.json", "utf8")) : {};
const lineas = [];
const p = (s = "") => lineas.push(s);
p("# Bibliotecas de animación de los 13 personajes (0.5)");
p();
p("Generado por `herramientas/retarget/informe.mjs` a partir de `datos-dev/bibliotecas/*.json`.");
p();
p("## Fuentes y licencias");
p();
p("| Clave | Fuente | Licencia | Descarga |");
p("|---|---|---|---|");
for (const [k, f] of Object.entries(FUENTES)) p(`| ${k} | ${typeof f.archivo === "string" ? f.archivo.split("/").slice(-1)[0] : "cmu_<id>.glb (BVH convertido con Blender)"} | ${f.licencia} | ${f.url ?? "modelo provisto por el usuario"} |`);
p();
p("- **Retarget**: animación de otra fuente adaptada al esqueleto y proporciones del personaje (corrección pose T/A por hueso, escala por altura de pelvis, apoyo de pies, in-place, IK de pies en contactos).");
p("- **Derivada**: dirección (lateral/diagonal/atrás) generada desde el ciclo hacia adelante del propio personaje (orientación del tren inferior + contrarrotación del torso).");
p("- **Original**: creada para este proyecto con poses clave + IK (herramientas/retarget/originales-def.mjs).");
p("- **Nativa**: clip que ya traía el modelo.");
p();
p("## Resumen");
p();
p("| Personaje | Clips originales del modelo | Ranuras | Nativas | Retarget | Derivadas | Originales | Universales faltantes | Revisión visual |");
p("|---|---|---|---|---|---|---|---|---|");
const datos = {};
for (const id of Object.keys(BIBLIOTECAS)) {
  const f = `datos-dev/bibliotecas/${id}.json`;
  if (!fs.existsSync(f)) continue;
  const m = JSON.parse(fs.readFileSync(f, "utf8"));
  datos[id] = m;
  const r = Object.values(m.ranuras);
  const c = (t) => r.filter((x) => x.tipo === t).length;
  const propios = m.clipsTotales - r.filter((x) => x.tipo !== "nativo").length;
  p(`| ${NOMBRES[id]} | ${propios} | ${r.length} | ${c("nativo")} | ${c("retarget")} | ${c("derivado")} | ${c("original")} | ${m.faltantes.length ? m.faltantes.join(", ") : "ninguna"} | ${verificacion[id]?.resumen ?? "hoja de contactos"} |`);
}
for (const [id, m] of Object.entries(datos)) {
  p();
  p(`## ${NOMBRES[id]}`);
  p();
  p(`Archivo de partida: \`${m.archivo}\` · altura de referencia ${m.alto} (unidades del archivo).`);
  if (verificacion[id]?.notas) p(`\nRevisión visual: ${verificacion[id].notas}`);
  p();
  p("| Ranura | Clip | Tipo | Origen | Licencia |");
  p("|---|---|---|---|---|");
  for (const [r, v] of Object.entries(m.ranuras)) p(`| ${r}${UNIVERSALES.includes(r) ? "" : " ★"} | ${v.clip} | ${v.tipo} | ${v.fuente} | ${v.licencia} |`);
  if (m.errores?.length) { p(); p(`Errores: ${m.errores.map((e) => `${e.ranura}: ${e.error}`).join("; ")}`); }
}
p();
p("★ = animación exclusiva del personaje.");
fs.writeFileSync("docs/ANIMACIONES-ROSTER.md", lineas.join("\n") + "\n");
console.log("docs/ANIMACIONES-ROSTER.md", lineas.length, "líneas");
