// Importa una selección del "Downtown City MegaKit" de Quaternius (CC0) a un único GLB de
// juego: public/escenario/modelos/ciudad_downtown.glb. Cada pieza queda como nodo raíz con su
// nombre original (se recupera con pieza(modelos.ciudad_downtown, "Nombre")). Texturas →
// KTX2 (ETC1S color/ORM, UASTC normales) a 512–1024 px con mipmaps; geometría con meshopt.
// Los originales (glTF + PNG) quedan en assets-fuente/escenario/downtown (fuera del navegador).
// Uso: node herramientas/importar-ciudad.mjs
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, textureCompress, meshopt, weld, mergeDocuments, unpartition, flatten, join } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { ktx2 } from "ktx2-encoder/gltf-transform";
import sharp from "sharp";
import fs from "node:fs";

const FUENTE = "assets-fuente/escenario/downtown", SALIDA = "public/escenario/modelos/ciudad_downtown.glb";
export const PIEZAS = [
  "Building_Small_1", "Building_Medium_2_001", "Building_Large_2",
  "Prop_ACUnit", "Prop_Bollard", "Prop_Planter_Single", "Prop_Drain", "Prop_ManholeCover",
  "Cornice_Brick_Center", "Cornice_Metal_Center", "Brick_TopTrim", "Trim_Wall_Guard",
  "Brick_Plain_3", "Brick_Window_Square_Single", "Brick_Inset_Window", "Metal_FirstFloor_Window",
  "Stairs_Rails_Metal_Straight_1", "Roof_Slate_Window_1",
];
const decodificar = async (buffer) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

const doc = await io.read(`${FUENTE}/${PIEZAS[0]}.gltf`);
const nombrarRaiz = (d, nombre, escenas) => {
  for (const s of escenas) for (const n of s.listChildren()) { n.setName(nombre); }
};
nombrarRaiz(doc, PIEZAS[0], doc.getRoot().listScenes());
const escenaPrincipal = doc.getRoot().listScenes()[0];
for (const id of PIEZAS.slice(1)) {
  const otro = await io.read(`${FUENTE}/${id}.gltf`);
  const mapa = mergeDocuments(doc, otro);
  for (const s of otro.getRoot().listScenes()) {
    const s2 = mapa.get(s);
    for (const n of s2.listChildren()) { n.setName(id); escenaPrincipal.addChild(n); }
    s2.dispose();
  }
}
// Varias piezas usan el mismo nombre de nodo hijo; los nodos raíz ya llevan el nombre de pieza.
await doc.transform(
  unpartition(), weld(), dedup(), prune(),
  // Las texturas de ventanas falsas (interiores) se quedan en 512; el resto en 1024.
  textureCompress({ encoder: sharp, resize: [1024, 1024], targetFormat: "png" }),
  ktx2({ isUASTC: false, generateMipmap: true, qualityLevel: 150, imageDecoder: decodificar }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
await io.write(SALIDA, doc);
console.log(SALIDA, (fs.statSync(SALIDA).size / 1e6).toFixed(2), "MB,", doc.getRoot().listTextures().length, "texturas,", doc.getRoot().listMeshes().length, "mallas");
