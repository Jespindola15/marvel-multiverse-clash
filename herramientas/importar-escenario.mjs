// Importa los recursos CC0 del escenario (assets-fuente/escenario) al formato de juego:
//  - Modelos glTF → GLB con texturas KTX2 (Basis: ETC1S color/ARM, UASTC normales),
//    mipmaps, máximo 1024 px, y geometría con EXT_meshopt_compression.
//  - Materiales sueltos (suelo, ladrillo, metal, fachadas) → .ktx2 con mipmaps.
//  - HDRI → se copia tal cual (.hdr RGBE).
// Uso: node herramientas/importar-escenario.mjs
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, resample, textureCompress, meshopt, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { ktx2 } from "ktx2-encoder/gltf-transform";
import { encodeToKTX2 } from "ktx2-encoder";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const FUENTE = "assets-fuente/escenario", DESTINO = "public/escenario";
const decodificar = async (buffer) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
fs.mkdirSync(`${DESTINO}/modelos`, { recursive: true });
fs.mkdirSync(`${DESTINO}/texturas`, { recursive: true });
const informe = [];

for (const id of fs.readdirSync(`${FUENTE}/modelos`)) {
  const salida = `${DESTINO}/modelos/${id}.glb`;
  if (fs.existsSync(salida) && !process.argv.includes("--forzar")) continue;
  const doc = await io.read(`${FUENTE}/modelos/${id}/${id}.gltf`);
  await doc.transform(
    weld(), dedup(), prune(), resample(),
    textureCompress({ encoder: sharp, resize: [1024, 1024], targetFormat: "png" }),
    ktx2({ isUASTC: false, generateMipmap: true, qualityLevel: 160, imageDecoder: decodificar }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(salida, doc);
  informe.push(`${id}.glb ${(fs.statSync(salida).size / 1e6).toFixed(2)} MB`);
  console.log("modelo", id);
}

// Texturas sueltas: carpeta → { diff/Color, nor_gl/NormalGL, arm | Roughness+Metalness+AO, Emission }
async function ktx(entrada, salida, { normal = false } = {}) {
  if (fs.existsSync(salida) && !process.argv.includes("--forzar")) return;
  const png = await sharp(entrada).resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true }).png().toBuffer();
  const datos = await encodeToKTX2(new Uint8Array(png), { isUASTC: normal, generateMipmap: true, qualityLevel: 160, isNormalMap: normal, isKTX2File: true, imageDecoder: decodificar });
  fs.writeFileSync(salida, datos);
  informe.push(`${path.basename(salida)} ${(datos.length / 1e3).toFixed(0)} KB`);
}
for (const id of fs.readdirSync(`${FUENTE}/texturas`)) {
  const dir = `${FUENTE}/texturas/${id}`;
  const f = (re) => fs.readdirSync(dir).find((n) => re.test(n));
  await ktx(`${dir}/${f(/_diff_/)}`, `${DESTINO}/texturas/${id}_color.ktx2`);
  await ktx(`${dir}/${f(/_nor_gl_/)}`, `${DESTINO}/texturas/${id}_normal.ktx2`, { normal: true });
  await ktx(`${dir}/${f(/_arm_/)}`, `${DESTINO}/texturas/${id}_arm.ktx2`);
  console.log("textura", id);
}
// Fachadas (ambientCG): se empaqueta ARM (AO, rugosidad, metal) como en Poly Haven.
for (const id of fs.readdirSync(`${FUENTE}/fachadas`)) {
  const dir = `${FUENTE}/fachadas/${id}`;
  if (!fs.statSync(dir).isDirectory()) continue;
  const f = (s) => fs.readdirSync(dir).find((n) => n.endsWith(`_${s}.jpg`));
  await ktx(`${dir}/${f("Color")}`, `${DESTINO}/texturas/${id}_color.ktx2`);
  await ktx(`${dir}/${f("NormalGL")}`, `${DESTINO}/texturas/${id}_normal.ktx2`, { normal: true });
  if (f("Emission")) await ktx(`${dir}/${f("Emission")}`, `${DESTINO}/texturas/${id}_emision.ktx2`);
  const armSalida = `${DESTINO}/texturas/${id}_arm.ktx2`;
  if (!fs.existsSync(armSalida)) {
    const canal = async (n, def) => (n ? sharp(`${dir}/${n}`).resize(1024, 1024).greyscale().raw().toBuffer() : Buffer.alloc(1024 * 1024, def));
    const [ao, r, m] = await Promise.all([canal(f("AmbientOcclusion"), 255), canal(f("Roughness"), 200), canal(f("Metalness"), 0)]);
    const rgb = Buffer.alloc(1024 * 1024 * 3);
    for (let i = 0; i < 1024 * 1024; i++) { rgb[i * 3] = ao[i]; rgb[i * 3 + 1] = r[i]; rgb[i * 3 + 2] = m[i]; }
    const tmp = `/tmp/${id}_arm.png`;
    await sharp(rgb, { raw: { width: 1024, height: 1024, channels: 3 } }).png().toFile(tmp);
    await ktx(tmp, armSalida);
  }
  console.log("fachada", id);
}
fs.copyFileSync(`${FUENTE}/hdri/the_sky_is_on_fire_2k.hdr`, `${DESTINO}/cielo_atardecer_2k.hdr`);
fs.writeFileSync(`${DESTINO}/LICENCIAS.md`, `# Recursos del escenario\n\nTodos los recursos de esta carpeta son CC0 1.0 (dominio público):\n- Poly Haven (polyhaven.com): modelos ${fs.readdirSync(`${FUENTE}/modelos`).join(", ")}; texturas ${fs.readdirSync(`${FUENTE}/texturas`).join(", ")}; HDRI the_sky_is_on_fire.\n- ambientCG (ambientcg.com): ${fs.readdirSync(`${FUENTE}/fachadas`).filter((d) => fs.statSync(`${FUENTE}/fachadas/${d}`).isDirectory()).join(", ")}.\n`);
console.log(informe.join("\n"));
