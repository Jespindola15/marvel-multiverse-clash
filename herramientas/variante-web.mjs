// Variante "web" del escenario para hostings que no sirven .ktx2/.glb/.hdr:
// texturas → .webp (1024 px) y HDRI → .webp tonemapeado (equirectangular LDR).
// Uso: node herramientas/variante-web.mjs  → public-web/escenario/...
import fs from "node:fs";
import sharp from "sharp";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { DataUtils, FloatType } from "three";

const F = "assets-fuente/escenario", D = "public-web/escenario/texturas";
fs.mkdirSync(D, { recursive: true });
const webp = (src, dst) => sharp(src).resize({ width: 1024, height: 1024, fit: "inside" }).webp({ quality: 86 }).toFile(dst);
for (const id of fs.readdirSync(`${F}/texturas`)) {
  const dir = `${F}/texturas/${id}`, f = (re) => fs.readdirSync(dir).find((n) => re.test(n));
  await webp(`${dir}/${f(/_diff_/)}`, `${D}/${id}_color.webp`);
  await webp(`${dir}/${f(/_nor_gl_/)}`, `${D}/${id}_normal.webp`);
  await webp(`${dir}/${f(/_arm_/)}`, `${D}/${id}_arm.webp`);
}
for (const id of fs.readdirSync(`${F}/fachadas`)) {
  const dir = `${F}/fachadas/${id}`; if (!fs.statSync(dir).isDirectory()) continue;
  const f = (s) => fs.readdirSync(dir).find((n) => n.endsWith(`_${s}.jpg`));
  await webp(`${dir}/${f("Color")}`, `${D}/${id}_color.webp`);
  await webp(`${dir}/${f("NormalGL")}`, `${D}/${id}_normal.webp`);
  if (f("Emission")) await webp(`${dir}/${f("Emission")}`, `${D}/${id}_emision.webp`);
  const canal = async (n, def) => (n ? sharp(`${dir}/${n}`).resize(1024, 1024).greyscale().raw().toBuffer() : Buffer.alloc(1024 * 1024, def));
  const [ao, r, m] = await Promise.all([canal(f("AmbientOcclusion"), 255), canal(f("Roughness"), 200), canal(f("Metalness"), 0)]);
  const rgb = Buffer.alloc(1024 * 1024 * 3);
  for (let i = 0; i < 1024 * 1024; i++) { rgb[i * 3] = ao[i]; rgb[i * 3 + 1] = r[i]; rgb[i * 3 + 2] = m[i]; }
  await sharp(rgb, { raw: { width: 1024, height: 1024, channels: 3 } }).webp({ quality: 86 }).toFile(`${D}/${id}_arm.webp`);
}
// 0.11: texturas de la manzana de Midtown (Poly Haven y ambientCG).
const F11 = "assets-fuente/escenario-011";
if (fs.existsSync(F11)) {
  for (const id of fs.readdirSync(`${F11}/texturas`)) {
    const dir = `${F11}/texturas/${id}`, f = (re) => fs.readdirSync(dir).find((n) => re.test(n));
    await webp(`${dir}/${f(/_diff_/)}`, `${D}/${id}_color.webp`);
    await webp(`${dir}/${f(/_nor_gl_/)}`, `${D}/${id}_normal.webp`);
    await webp(`${dir}/${f(/_arm_/)}`, `${D}/${id}_arm.webp`);
  }
  for (const id of fs.readdirSync(`${F11}/ambientcg`)) {
    const dir = `${F11}/ambientcg/${id}`, f = (s) => fs.readdirSync(dir).find((n) => n.endsWith(`_${s}.jpg`));
    await webp(`${dir}/${f("Color")}`, `${D}/${id}_color.webp`);
    await webp(`${dir}/${f("NormalGL")}`, `${D}/${id}_normal.webp`);
    if (f("Emission")) await webp(`${dir}/${f("Emission")}`, `${D}/${id}_emision.webp`);
    const canal = async (n, def) => (n ? sharp(`${dir}/${n}`).resize(1024, 1024).greyscale().raw().toBuffer() : Buffer.alloc(1024 * 1024, def));
    const [ao, r, m] = await Promise.all([canal(f("AmbientOcclusion"), 255), canal(f("Roughness"), 200), canal(f("Metalness"), 0)]);
    const rgb = Buffer.alloc(1024 * 1024 * 3);
    for (let i = 0; i < 1024 * 1024; i++) { rgb[i * 3] = ao[i]; rgb[i * 3 + 1] = r[i]; rgb[i * 3 + 2] = m[i]; }
    await sharp(rgb, { raw: { width: 1024, height: 1024, channels: 3 } }).webp({ quality: 86 }).toFile(`${D}/${id}_arm.webp`);
  }
}
// HDRI → LDR (tonemapping de Reinhard extendido + gamma sRGB)
for (const [entrada, salida] of [[`${F}/hdri/the_sky_is_on_fire_2k.hdr`, "cielo_atardecer.webp"], [`${F11}/hdri/kloppenheim_06_puresky_2k.hdr`, "cielo_011.webp"]]) {
if (!fs.existsSync(entrada)) continue;
const buf = fs.readFileSync(entrada);
const l = new RGBELoader(); l.setDataType(FloatType);
const t = l.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const { width: w, height: h, data } = t;
const out = Buffer.alloc(w * h * 3), exp = 1.6, blanco = 6;
for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) {
  const v = data[i * 4 + c] * exp, tm = (v * (1 + v / (blanco * blanco))) / (1 + v);
  out[i * 3 + c] = Math.round(Math.min(1, Math.pow(tm, 1 / 2.2)) * 255);
}
await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 90 }).toFile(`public-web/escenario/${salida}`);
}
fs.copyFileSync("public/escenario/LICENCIAS.md", "public-web/escenario/LICENCIAS.md");
console.log("variante web lista");
