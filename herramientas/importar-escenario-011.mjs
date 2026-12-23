// 0.11 · Importa los recursos CC0 de assets-fuente/escenario-011 al formato de juego.
//  - Modelos Poly Haven → un único GLB (public/escenario/modelos/props_011.glb). Cada modelo es
//    un nodo raíz con su id (sus piezas conservan el nombre original), texturas KTX2 (Basis:
//    ETC1S color/ARM, UASTC normales) a 512 px (1024 en piezas grandes) y meshopt.
//  - Texturas sueltas (Poly Haven / ambientCG) → .ktx2 con mipmaps en public/escenario/texturas.
//    ambientCG: AO/Roughness/Metalness → ARM; Opacity → canal alfa del color (rejillas).
//  - HDRI → public/escenario/cielo_011_2k.hdr (y una versión WebP LDR para el formato web).
// Uso: node herramientas/importar-escenario-011.mjs [--forzar]
import { NodeIO, Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, textureCompress, meshopt, weld, mergeDocuments, unpartition, resample } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { ktx2 } from "ktx2-encoder/gltf-transform";
import { encodeToKTX2 } from "ktx2-encoder";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const F = "assets-fuente/escenario-011", D = "public/escenario";
const forzar = process.argv.includes("--forzar");
const decodificar = async (buffer) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const informe = [];

// ------------------------------------------------------------------ modelos
const GRANDES = new Set(["covered_car", "concrete_road_barrier_02", "street_lamp_01", "street_lamp_02", "portable_generator", "modular_street_seating"]);
const salidaModelos = `${D}/modelos/props_011.glb`;
if (forzar || !fs.existsSync(salidaModelos)) {
  const doc = new Document();
  doc.createBuffer();
  const escena = doc.createScene("props_011");
  for (const id of fs.readdirSync(`${F}/modelos`).sort()) {
    const otro = await io.read(`${F}/modelos/${id}/${id}.gltf`);
    const tam = GRANDES.has(id) ? 1024 : 512;
    await otro.transform(textureCompress({ encoder: sharp, resize: [tam, tam], targetFormat: "png" }));
    const mapa = mergeDocuments(doc, otro);
    const raiz = doc.createNode(id);
    for (const s of otro.getRoot().listScenes()) {
      const s2 = mapa.get(s);
      for (const n of s2.listChildren()) raiz.addChild(n);
      s2.dispose();
    }
    escena.addChild(raiz);
    console.log("modelo", id, tam);
  }
  await doc.transform(
    unpartition(), weld(), dedup(), prune(), resample(),
    ktx2({ isUASTC: false, generateMipmap: true, qualityLevel: 150, imageDecoder: decodificar }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(salidaModelos, doc);
  informe.push(`props_011.glb ${(fs.statSync(salidaModelos).size / 1e6).toFixed(2)} MB, ${doc.getRoot().listTextures().length} texturas`);
}

// ------------------------------------------------------------------ texturas
async function ktx(buffer, salida, { normal = false, tam = 1024 } = {}) {
  if (fs.existsSync(salida) && !forzar) return;
  const png = await sharp(buffer).resize({ width: tam, height: tam, fit: "inside", withoutEnlargement: true }).png().toBuffer();
  const datos = await encodeToKTX2(new Uint8Array(png), { isUASTC: normal, generateMipmap: true, qualityLevel: 160, isNormalMap: normal, isKTX2File: true, imageDecoder: decodificar });
  fs.writeFileSync(salida, datos);
  informe.push(`${path.basename(salida)} ${(datos.length / 1e3).toFixed(0)} KB`);
}
const SECUNDARIAS = new Set(["rebar_reinforced_concrete", "concrete_debris", "plywood", "weathered_planks", "metal_plate_02", "rusty_metal_grid", "pavement_03", "white_bricks", "road_damaged", "rusty_corrugated_iron"]);
for (const id of fs.readdirSync(`${F}/texturas`)) {
  const dir = `${F}/texturas/${id}`, f = (re) => fs.readdirSync(dir).find((n) => re.test(n));
  const tam = SECUNDARIAS.has(id) ? 512 : 1024;
  await ktx(`${dir}/${f(/_diff_/)}`, `${D}/texturas/${id}_color.ktx2`, { tam });
  await ktx(`${dir}/${f(/_nor_gl_/)}`, `${D}/texturas/${id}_normal.ktx2`, { normal: true, tam });
  await ktx(`${dir}/${f(/_arm_/)}`, `${D}/texturas/${id}_arm.ktx2`, { tam });
  console.log("textura", id);
}
for (const id of fs.readdirSync(`${F}/ambientcg`)) {
  const dir = `${F}/ambientcg/${id}`, f = (s) => fs.readdirSync(dir).find((n) => n.endsWith(`_${s}.jpg`));
  const color = f("Color"), opac = f("Opacity");
  let colorBuf = fs.readFileSync(`${dir}/${color}`);
  if (opac) {
    // Rejilla: el alfa recorta los huecos (alphaTest en el material).
    const { width, height } = await sharp(colorBuf).metadata();
    const a = await sharp(`${dir}/${opac}`).resize(width, height).greyscale().raw().toBuffer();
    colorBuf = await sharp(colorBuf).removeAlpha().joinChannel(a, { raw: { width, height, channels: 1 } }).png().toBuffer();
  }
  await ktx(colorBuf, `${D}/texturas/${id}_color.ktx2`);
  await ktx(`${dir}/${f("NormalGL")}`, `${D}/texturas/${id}_normal.ktx2`, { normal: true });
  if (f("Emission")) await ktx(`${dir}/${f("Emission")}`, `${D}/texturas/${id}_emision.ktx2`);
  const armSalida = `${D}/texturas/${id}_arm.ktx2`;
  if (forzar || !fs.existsSync(armSalida)) {
    const N = 1024;
    const canal = async (n, def) => (n ? sharp(`${dir}/${n}`).resize(N, N).greyscale().raw().toBuffer() : Buffer.alloc(N * N, def));
    const [ao, r, m] = await Promise.all([canal(f("AmbientOcclusion"), 255), canal(f("Roughness"), 200), canal(f("Metalness"), 0)]);
    const rgb = Buffer.alloc(N * N * 3);
    for (let i = 0; i < N * N; i++) { rgb[i * 3] = ao[i]; rgb[i * 3 + 1] = r[i]; rgb[i * 3 + 2] = m[i]; }
    await ktx(await sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer(), armSalida);
  }
  console.log("ambientcg", id, opac ? "(con alfa)" : "");
}

// ------------------------------------------------------------------ cielo
const hdr = fs.readdirSync(`${F}/hdri`)[0];
fs.copyFileSync(`${F}/hdri/${hdr}`, `${D}/cielo_011_2k.hdr`);
informe.push(`cielo_011_2k.hdr ${(fs.statSync(`${D}/cielo_011_2k.hdr`).size / 1e6).toFixed(1)} MB`);
console.log(informe.join("\n"));
