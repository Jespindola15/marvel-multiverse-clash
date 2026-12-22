// 0.10 · Importador local de modelos y animaciones (Windows, macOS o Linux; sin rutas fijas).
//
//   node herramientas/importar-local.mjs                 → revisa qué recursos hay y qué falta
//   node herramientas/importar-local.mjs --cmu            → descarga las tomas CMU usadas (git, sin cuenta)
//   node herramientas/importar-local.mjs --convertir      → BVH → GLB con Blender (MMC_BLENDER o rutas.json)
//   node herramientas/importar-local.mjs --construir [id] → bibliotecas, GLB de combate y del Studio,
//                                                          perfiles y tablas de sockets
//
// Rutas: herramientas/rutas.json o variables MMC_FUENTES / MMC_TRABAJO / MMC_BLENDER.
// Modelos de personajes: carpeta assets-fuente/ (los que aportó el usuario; solo uso interno).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { RAIZ, RUTAS, FUENTES_DIR, TRABAJO_DIR, cmuGlb, trabajo } from "./rutas.mjs";
import { BIBLIOTECAS, FUENTES } from "./retarget/bibliotecas.mjs";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";

const args = process.argv.slice(2);
const ejecutar = (cmd, a, opts = {}) => execFileSync(cmd, a, { stdio: "inherit", cwd: RAIZ, ...opts });
const JUGABLES = ["venom", "hulk", "magneto"];
const ROSTER = ["spider_man", "iron_man", "daredevil", "deadpool", "doctor_strange", "ultron", "thor", "human_torch", "black_panther", "wolverine"];
const TEX_1024 = new Set(["thor", "human_torch", "black_panther"]);

// Tomas CMU que usa el catálogo y las bibliotecas.
const tomasCMU = () => {
  const ids = new Set();
  for (const b of Object.values(BIBLIOTECAS)) for (const e of Object.values(b.ranuras)) if (e.r?.startsWith("CMU:")) ids.add(e.r.slice(4));
  return [...ids].sort();
};

function revisar() {
  console.log("Raíz del proyecto:", RAIZ);
  console.log("Fuentes:", FUENTES_DIR, "· trabajo:", TRABAJO_DIR);
  const filas = [
    ["Quaternius UAL1 (CC0)", RUTAS.ual1], ["Quaternius UAL2 (CC0)", RUTAS.ual2],
    ...Object.entries(FUENTES).filter(([k, f]) => typeof f.archivo === "string" && !k.startsWith("U")).map(([k, f]) => [`${k} (${f.licencia})`, path.resolve(RAIZ, f.archivo)]),
    ...[...JUGABLES.map((id) => BIBLIOTECAS[id].archivo), ...ROSTER.map((id) => BIBLIOTECAS[id].archivo)].map((a) => [`modelo ${path.basename(a)} (solo uso interno)`, path.resolve(RAIZ, a)]),
  ];
  let faltan = 0;
  for (const [n, p] of filas) { const ok = fs.existsSync(p); if (!ok) faltan++; console.log(`${ok ? "✓" : "✗"} ${n}\n    ${p}`); }
  const cmu = tomasCMU(), sinCmu = cmu.filter((id) => !fs.existsSync(cmuGlb(id)));
  console.log(`${sinCmu.length ? "✗" : "✓"} CMU mocap (uso libre, también comercial): ${cmu.length - sinCmu.length}/${cmu.length} tomas convertidas en ${RUTAS.cmuGlb}`);
  if (sinCmu.length) console.log("    faltan:", sinCmu.join(" "), "\n    → node herramientas/importar-local.mjs --cmu --convertir");
  if (faltan) console.log(`\nFaltan ${faltan} recursos. UAL: https://quaternius.com (descarga directa gratuita, CC0); copiar las carpetas en ${path.join(FUENTES_DIR, "ual")}.`);
  return faltan + sinCmu.length;
}

function descargarCMU() {
  const repo = path.join(FUENTES_DIR, "cmubvh");
  if (!fs.existsSync(repo)) ejecutar("git", ["clone", "--filter=blob:none", "--no-checkout", "--depth", "1", "https://github.com/Shriinivas/cmubvh.git", repo]);
  const seqs = fs.readdirSync(repo).filter((d) => d.startsWith("Sequence-"));
  const ruta = (id) => {
    const s = +id.split("_")[0];
    let d = seqs.find((x) => { const [a, b] = x.split("-").slice(1).map(Number); return a <= s && s <= b; });
    if (!d) { // el repo sin checkout todavía no tiene carpetas: rangos conocidos
      const R = [[1, 9], [10, 14], [15, 19], [20, 29], [30, 34], [35, 39], [40, 45], [46, 56], [60, 75], [76, 80], [81, 85], [86, 94], [102, 111], [113, 128], [131, 135], [136, 140], [141, 144]];
      const [a, b] = R.find(([a, b]) => a <= s && s <= b); d = `Sequence-${String(a).padStart(3, "0")}-${String(b).padStart(3, "0")}`;
    }
    return `${d}/${s < 100 ? String(s).padStart(2, "0") : s}/Data/${id}.zip`;
  };
  const paths = tomasCMU().map(ruta);
  ejecutar("git", ["-C", repo, "sparse-checkout", "set", "--no-cone", ...paths.map((p) => "/" + p)]);
  ejecutar("git", ["-C", repo, "checkout"]);
  fs.mkdirSync(RUTAS.cmuBvh, { recursive: true });
  for (const p of paths) {
    const zip = path.join(repo, p);
    if (!fs.existsSync(zip)) { console.warn("no descargado:", p); continue; }
    // Descompresión en JavaScript (igual en Windows, macOS y Linux).
    const archivos = unzipSync(new Uint8Array(fs.readFileSync(zip)));
    for (const [nombre, datos] of Object.entries(archivos)) if (nombre.endsWith(".bvh")) fs.writeFileSync(path.join(RUTAS.cmuBvh, path.basename(nombre)), datos);
  }
  console.log("BVH en", RUTAS.cmuBvh);
}

function convertir() {
  if (!RUTAS.blender) throw new Error("Indicá Blender en herramientas/rutas.json (\"blender\": \"C:/Program Files/Blender Foundation/Blender 4.2/blender.exe\") o MMC_BLENDER.");
  const bvh = tomasCMU().map((id) => path.join(RUTAS.cmuBvh, `${id}.bvh`)).filter((f) => fs.existsSync(f) && !fs.existsSync(cmuGlb(path.basename(f, ".bvh"))));
  if (!bvh.length) return console.log("Nada para convertir.");
  const script = path.join(RAIZ, "herramientas/blender/bvh_a_glb.py");
  const esBlender = /blender(\.exe)?$/i.test(RUTAS.blender);
  ejecutar(RUTAS.blender, esBlender ? ["-b", "--python", script, "--", RUTAS.cmuGlb, ...bvh] : [script, "--", RUTAS.cmuGlb, ...bvh]);
}

function construir(ids) {
  const node = process.execPath;
  const lista = ids.length ? ids : [...JUGABLES, ...ROSTER];
  for (const id of lista) {
    const tmp = trabajo(`${id}-biblioteca.glb`);
    ejecutar(node, ["herramientas/retarget/construir-biblioteca.mjs", id, tmp]);
    if (JUGABLES.includes(id)) {
      ejecutar(node, ["herramientas/optimizar-personaje.mjs", tmp, `public/modelos/${id}-completo.glb`, "--rapido"], { stdio: "ignore" });
    } else {
      fs.mkdirSync(path.join(RAIZ, "public/modelos/roster-completo"), { recursive: true }); fs.mkdirSync(path.join(RAIZ, "public/modelos/roster"), { recursive: true });
      ejecutar(node, ["herramientas/optimizar-personaje.mjs", tmp, `public/modelos/roster-completo/${id}.glb`, "--rapido"], { stdio: "ignore" });
    }
  }
  ejecutar(node, ["herramientas/generar-perfiles.mjs"]);
  for (const id of lista) {
    if (JUGABLES.includes(id)) ejecutar(node, ["herramientas/filtrar-clips.mjs", `public/modelos/${id}-completo.glb`, `public/modelos/${id}.glb`, id]);
    else {
      ejecutar(node, ["herramientas/filtrar-clips.mjs", `public/modelos/roster-completo/${id}.glb`, `public/modelos/roster/${id}.glb`, id]);
      if (TEX_1024.has(id)) ejecutar(node, ["herramientas/optimizar-personaje.mjs", `public/modelos/roster/${id}.glb`, `public/modelos/roster/${id}.glb`, "--rapido", "--max-tex=1024"], { stdio: "ignore" });
    }
  }
  ejecutar(node, ["herramientas/generar-sockets.mjs"]);
  console.log("Listo. Probar con: npm run dev");
}

const faltan = revisar();
if (args.includes("--cmu")) descargarCMU();
if (args.includes("--convertir")) convertir();
if (args.includes("--construir")) {
  if (faltan && !args.includes("--forzar")) { console.error("\nFaltan recursos (ver arriba). --forzar para intentar igual."); process.exit(1); }
  construir(args.filter((a) => !a.startsWith("--")));
}
