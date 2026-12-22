// Pipeline de importación de personajes (GLB esquelético → GLB listo para el juego).
// Uso: node herramientas/optimizar-personaje.mjs <entrada.glb> <salida.glb> [--in-place=regex]
// - Conserva el original intacto (solo lee).
// - Quita atributos UV no usados por los materiales.
// - Bloquea la traslación del hueso raíz ("root") → el desplazamiento lo decide la simulación
//   (evita el doble desplazamiento por root motion).
// - Convierte a "in place" la deriva horizontal de la pelvis en los clips indicados.
// - Reduce keyframes redundantes (resample sin pérdida visible), deduplica y poda.
// - Texturas a WebP (misma resolución) y geometría/animación con EXT_meshopt_compression.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, resample, textureCompress, meshopt, metalRough } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";

const [entrada, salida, ...opts] = process.argv.slice(2);
const inPlace = new RegExp(opts.find((o) => o.startsWith("--in-place="))?.split("=")[1] ?? "$^");
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(entrada);
const root = doc.getRoot();
const informe = { uvEliminados: 0, rootBloqueado: 0, inPlace: [] };

// 1) UV sobrantes
const usados = new Set();
for (const m of root.listMaterials()) for (const f of ["getBaseColorTextureInfo", "getNormalTextureInfo", "getOcclusionTextureInfo", "getMetallicRoughnessTextureInfo", "getEmissiveTextureInfo"]) {
  const i = m[f](); if (i) usados.add(i.getTexCoord());
}
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) for (const sem of prim.listSemantics()) {
  const m = sem.match(/^TEXCOORD_(\d+)$/);
  if (m && !usados.has(+m[1])) { prim.setAttribute(sem, null); informe.uvEliminados++; }
}

// 2) Root motion
const esRaiz = (n) => /^root(_\d+)?$/i.test(n.getName());
const esPelvis = (n) => /^pelvis(_\d+)?$/i.test(n.getName());
for (const anim of root.listAnimations()) {
  for (const ch of anim.listChannels()) {
    const nodo = ch.getTargetNode();
    const s = ch.getSampler();
    if (esRaiz(nodo) && ch.getTargetPath() !== "scale") {
      // Se fija al valor de reposo del hueso.
      const reposo = ch.getTargetPath() === "translation" ? nodo.getTranslation() : nodo.getRotation();
      const out = s.getOutput().getArray().slice();
      for (let i = 0; i < out.length; i += reposo.length) for (let k = 0; k < reposo.length; k++) out[i + k] = reposo[k];
      s.getOutput().setArray(out);
      informe.rootBloqueado++;
    }
    if (esPelvis(nodo) && ch.getTargetPath() === "translation" && inPlace.test(anim.getName())) {
      const t = s.getInput().getArray(), out = s.getOutput().getArray().slice();
      const n = t.length, t0 = t[0], t1 = t[n - 1] || 1;
      const x0 = out[0], z0 = out[2], dx = out[(n - 1) * 3] - x0, dz = out[(n - 1) * 3 + 2] - z0;
      for (let i = 0; i < n; i++) { const a = (t[i] - t0) / (t1 - t0 || 1); out[i * 3] -= dx * a; out[i * 3 + 2] -= dz * a; }
      s.getOutput().setArray(out);
      informe.inPlace.push(`${anim.getName()} (${dx.toFixed(2)}, ${dz.toFixed(2)})`);
    }
  }
}

// Texturas: WebP con tamaño máximo configurable (--max-tex=2048 por defecto; el original se conserva aparte).
const maxTex = +(opts.find((o) => o.startsWith("--max-tex="))?.split("=")[1] ?? 2048);
const paso = async (nombre, ...fns) => { const t = Date.now(); await doc.transform(...fns); console.error(`[${nombre}] ${((Date.now() - t) / 1000).toFixed(1)} s`); };
// --rapido: omite dedup/resample (muy lentos con cientos de clips); las bibliotecas
// generadas ya salen muestreadas a 30 fps.
if (!opts.includes("--rapido")) {
  await paso("dedup", dedup());
  await paso("resample", resample({ tolerance: 1e-4 }));
}
// 0.10: three.js ya no lee KHR_materials_pbrSpecularGlossiness (Daredevil, Deadpool y Ultron
// salían sin textura): se convierte a metal/rugosidad antes de comprimir.
if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === "KHR_materials_pbrSpecularGlossiness")) await paso("metalRough", metalRough());
await paso("prune", prune({ keepAttributes: false, keepLeaves: true }));
await paso("texturas", textureCompress({ encoder: sharp, targetFormat: "webp", quality: 88, effort: 4, resize: [maxTex, maxTex] }));
await paso("meshopt", meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(salida, doc);
console.log(JSON.stringify(informe, null, 1));
