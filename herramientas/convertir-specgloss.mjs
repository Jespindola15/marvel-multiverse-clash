// 0.10 · Convierte en el sitio los GLB ya optimizados que usan KHR_materials_pbrSpecularGlossiness
// (three.js no lo soporta) a metal/rugosidad, sin tocar mallas ni animaciones.
// Uso: node herramientas/convertir-specgloss.mjs archivo.glb [...]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { metalRough, meshopt, textureCompress } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  if (!doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === "KHR_materials_pbrSpecularGlossiness")) { console.log("sin cambios:", f); continue; }
  await doc.transform(metalRough(), textureCompress({ encoder: sharp, targetFormat: "webp", quality: 88, effort: 4 }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(f, doc);
  const sin = doc.getRoot().listMaterials().filter((m) => !m.getBaseColorTexture()).map((m) => m.getName());
  console.log("convertido:", f, sin.length ? `(sin textura: ${sin.join(", ")})` : "");
}
