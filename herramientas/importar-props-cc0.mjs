// Importa props del "CC0 City Environment Pack" (3dmodelscc0, itch.io, CC0) al formato de juego.
// Origen: FBX + PNG (assets-fuente/escenario/cc0-city). El FBX se convierte antes a GLB con
// FBX2glTF (npm fbx2gltf); aquí se asignan las texturas PBR (normal DirectX → OpenGL, ORM
// empaquetado: R=1, G=rugosidad, B=metal), se normaliza la escala a metros y se comprime
// (KTX2 + meshopt) en un único GLB: public/escenario/modelos/props_cc0.glb.
import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, meshopt, mergeDocuments, unpartition, textureCompress } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { ktx2 } from "ktx2-encoder/gltf-transform";
import sharp from "sharp";
import fs from "node:fs";

const F = "assets-fuente/escenario/cc0-city", SALIDA = "public/escenario/modelos/props_cc0.glb";
// nombre: [prefijo de texturas, altura real en metros]
const PROPS = {
  // Las alturas originales ya están en metros salvo la barrera (0.5 m → barrera New Jersey de 0.82 m).
  Rooftop_Watertower: ["Rooftop_Watertower", null], AC_Unit_OutDoor: ["AC_Unit_Outdoor", null], ConcreteRoadblock: ["RoadBlock", 0.82],
  Traffic_Cone: ["Traffic_Cone", null], Dumpster: ["Dumpster", null],
};
const decodificar = async (buffer) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const buscar = (dir, sufijo) => fs.readdirSync(dir).find((f) => f.endsWith(sufijo));
const png = async (ruta, op) => { let s = sharp(ruta).resize(1024, 1024, { fit: "inside" }); if (op) s = op(s); return s.png().toBuffer(); };

const doc = new (await import("@gltf-transform/core")).Document();
doc.createBuffer();
const escena = doc.createScene("props");
for (const [id, [pref, altura]] of Object.entries(PROPS)) {
  const otro = await io.read(`${F}/${id}.glb`);
  const dir = `${F}/${id}`;
  const p = pref ?? (buscar(dir, "_Base_Color.png") ?? "").replace("_Base_Color.png", "");
  const mapa = mergeDocuments(doc, otro);
  const raiz = doc.createNode(id);
  for (const s of otro.getRoot().listScenes()) { const s2 = mapa.get(s); for (const n of s2.listChildren()) raiz.addChild(n); s2.dispose(); }
  escena.addChild(raiz);
  // Escala a la altura real.
  const b = getBounds(raiz);
  const alto = b.max[1] - b.min[1];
  if (altura) raiz.setScale([altura / alto, altura / alto, altura / alto]);
  // Texturas PBR.
  const color = [`${dir}/${p}_Base_Color.png`, `${dir}/${p}_Mat_BaseMap.png`].find((r) => fs.existsSync(r)) ?? null;
  const normal = `${dir}/${p}_Normal_DirectX.png`, rug = `${dir}/${p}_Roughness.png`, met = `${dir}/${p}_Metallic.png`;
  const mats = new Set(); raiz.traverse((n) => n.getMesh()?.listPrimitives().forEach((pr) => pr.getMaterial() && mats.add(pr.getMaterial())));
  const tColor = color && doc.createTexture(`${id}_color`).setImage(await png(color)).setMimeType("image/png");
  // Normal DirectX → OpenGL: invertir canal verde.
  const tNormal = fs.existsSync(normal) && doc.createTexture(`${id}_normal`).setImage(await sharp(await png(normal)).raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => {
    for (let i = 1; i < data.length; i += info.channels) data[i] = 255 - data[i];
    return sharp(data, { raw: info }).png().toBuffer();
  })).setMimeType("image/png");
  let tOrm = null;
  if (fs.existsSync(rug)) {
    const R = await sharp(rug).resize(1024, 1024, { fit: "inside" }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const M = fs.existsSync(met) ? await sharp(met).resize(R.info.width, R.info.height).greyscale().raw().toBuffer() : null;
    const out = Buffer.alloc(R.info.width * R.info.height * 3);
    for (let i = 0; i < R.info.width * R.info.height; i++) { out[i * 3] = 255; out[i * 3 + 1] = R.data[i]; out[i * 3 + 2] = M ? M[i] : 0; }
    tOrm = doc.createTexture(`${id}_orm`).setImage(await sharp(out, { raw: { width: R.info.width, height: R.info.height, channels: 3 } }).png().toBuffer()).setMimeType("image/png");
  }
  for (const m of mats) {
    if (tColor) m.setBaseColorTexture(tColor).setBaseColorFactor([1, 1, 1, 1]);
    if (tNormal) m.setNormalTexture(tNormal);
    if (tOrm) m.setMetallicRoughnessTexture(tOrm).setRoughnessFactor(1).setMetallicFactor(1);
    else m.setRoughnessFactor(0.7).setMetallicFactor(0.3);
  }
  console.log(id, "alto original", alto.toFixed(2), "→", altura ?? alto, "m; texturas:", !!tColor, !!tNormal, !!tOrm);
}
for (const b of doc.getRoot().listBuffers().slice(1)) { b.dispose(); }
await doc.transform(unpartition(), weld(), dedup(), prune(),
  ktx2({ isUASTC: false, generateMipmap: true, qualityLevel: 150, imageDecoder: decodificar }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(SALIDA, doc);
console.log(SALIDA, (fs.statSync(SALIDA).size / 1e6).toFixed(2), "MB");
