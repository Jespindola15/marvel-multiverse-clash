// Genera el GLB de partida de un personaje conservando solo los clips que usa el juego.
// Uso: node herramientas/filtrar-clips.mjs <completo.glb> <salida.glb> <idPersonaje>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const [entrada, salida, id] = process.argv.slice(2);
// 0.10: id de biblioteca o de juego → archivo de datos del personaje.
const ARCHIVO = { spider_man: "spiderman", iron_man: "ironman", black_panther: "blackpanther", doctor_strange: "doctorstrange", human_torch: "humantorch" };
const mod = await import(pathToFileURL(resolve(`src/datos/personajes/${ARCHIVO[id] ?? id}.js`)).href);
const usados = new Set(mod.clipsUsados(mod.default));
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(entrada);
const anims = doc.getRoot().listAnimations();
const faltan = [...usados].filter((n) => !anims.some((a) => a.getName() === n));
if (faltan.length) { console.error("Clips declarados que no existen:", faltan); process.exit(1); }
for (const a of anims) if (!usados.has(a.getName())) a.dispose();

// Pistas que están en pose de reposo en TODOS los clips conservados: no aportan nada.
// (Si un clip sí anima ese hueso, se conserva en todos: el AnimationMixer no
// restaura los huesos que un clip no anima, y quedarían "pegados" de otro clip.)
const igual = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
const reposoDe = (n, ruta) => (ruta === "translation" ? n.getTranslation() : ruta === "rotation" ? n.getRotation() : ruta === "scale" ? n.getScale() : null);
const enReposo = (ch) => {
  const reposo = reposoDe(ch.getTargetNode(), ch.getTargetPath());
  if (!reposo) return false;
  const out = ch.getSampler().getOutput().getArray(), k = reposo.length;
  for (let i = 0; i < out.length; i += k) if (!igual(Array.from(out.subarray(i, i + k)), reposo)) return false;
  return true;
};
const animadas = new Set();
const todos = [];
for (const a of doc.getRoot().listAnimations()) for (const ch of a.listChannels()) {
  const clave = ch.getTargetNode().getName() + "|" + ch.getTargetPath();
  todos.push([clave, ch]);
  if (!enReposo(ch)) animadas.add(clave);
}
let eliminadas = 0;
for (const [clave, ch] of todos) if (!animadas.has(clave)) { const sm = ch.getSampler(); ch.dispose(); sm.dispose(); eliminadas++; }
console.log(`pistas en reposo eliminadas: ${eliminadas}`);
await doc.transform(prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(salida, doc);
console.log(`${usados.size} clips conservados de ${anims.length}`);
