// Genera un manifiesto de recursos por personaje a partir de su GLB original:
// clips y duraciones (clasificados), esqueleto, huesos principales, IK, escala y
// orientación en reposo, materiales, texturas, accesorios/armas, animaciones
// obligatorias que faltan y licencia. Uso:
//   node herramientas/manifiesto-personajes.mjs assets-fuente/*.glb  → datos-dev/manifiestos/*.json + RESUMEN.md
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { mat4, vec3 } from "gl-matrix";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { categoriaDe, clasificar } from "../src/juego/animaciones/clasificarClips.js";

const OBLIGATORIAS = {
  idle: /^idle/i, caminar: /^walk/i, correr: /^run/i, salto: /^jump_start/i, aterrizaje: /^jump_land/i,
  bloqueo: /block|shield|guard|repulse/i, esquiva: /dodge|dash|roll/i, ataques: /attack|punch|slash|combo|primary/i,
  reaccion: /hit|hurt|knockout|repulse|stagger/i, derribo: /liedown|knockdown|down/i, ko: /dead|death|defeat/i, victoria: /emote|victory|win/i,
};
const HUESOS = { raiz: /^root/i, pelvis: /^pelvis|^hips/i, columna: /^spine_0?1/i, cabeza: /^head/i, manoD: /^hand_r/i, manoI: /^hand_l/i, pieD: /^foot_r/i, pieI: /^foot_l/i, armaD: /^weapon_r/i, armaI: /^weapon_l/i };
const ACCESORIOS = /weapon|shield|hammer|mjolnir|sword|katana|claw|cape|cloak|gun|pistol|staff|baton|club|prop|wing|helmet/i;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const salidaDir = "datos-dev/manifiestos";
fs.mkdirSync(salidaDir, { recursive: true });
const resumen = [];

for (const archivo of process.argv.slice(2)) {
  const bytes = fs.readFileSync(archivo);
  const doc = await io.readBinary(new Uint8Array(bytes));
  const R = doc.getRoot();
  const base = path.basename(archivo).toLowerCase();
  const id = base.includes("iron_man") ? "iron_man" : base.replace(/\.glb$/, "").replace(/(__|_-_)?marvel_rivals.*$/, "").replace(/_+$/, "");
  const limpio = (n) => n.replace(/_\d+$/, "");
  const joints = R.listSkins().flatMap((s) => s.listJoints());
  const nombresJ = [...new Set(joints.map((j) => j.getName()))];
  const mundo = (n) => { const m = n.getWorldMatrix(); return vec3.transformMat4(vec3.create(), [0, 0, 0], m); };
  const principales = {};
  for (const [k, re] of Object.entries(HUESOS)) { const j = joints.find((x) => re.test(limpio(x.getName()))); if (j) principales[k] = { hueso: j.getName(), reposo: [...mundo(j)].map((v) => +v.toFixed(3)) }; }
  // Orientación: el pie izquierdo debería quedar a +X si el modelo mira a +Z (convención del juego).
  let orientacion = "indeterminada";
  if (principales.pieI && principales.pieD && principales.cabeza && principales.pelvis) {
    const lx = principales.pieI.reposo[0] - principales.pieD.reposo[0], lz = principales.pieI.reposo[2] - principales.pieD.reposo[2];
    orientacion = Math.abs(lx) > Math.abs(lz) ? (lx > 0 ? "+Z (sin rotación)" : "-Z (rotar 180°)") : (lz < 0 ? "+X (rotar -90°)" : "-X (rotar +90°)");
  }
  let minY = Infinity, maxY = -Infinity;
  for (const n of R.listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) {
    const pos = p.getAttribute("POSITION"); if (!pos) continue;
    const m = n.getWorldMatrix(); const v = vec3.create();
    for (let i = 0; i < pos.getCount(); i += 17) { pos.getElement(i, v); vec3.transformMat4(v, v, m); minY = Math.min(minY, v[1]); maxY = Math.max(maxY, v[1]); }
  }
  const clips = R.listAnimations().map((a) => {
    let d = 0; for (const c of a.listChannels()) { const t = c.getSampler().getInput().getArray(); d = Math.max(d, t[t.length - 1]); }
    return { nombre: a.getName(), duracion: +d.toFixed(3), categoria: categoriaDe(a.getName()) };
  });
  const tris = R.listMeshes().reduce((t, m) => t + m.listPrimitives().reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0), 0);
  const texturas = R.listTextures().map((t) => ({ nombre: t.getName() || t.getURI(), tipo: t.getMimeType(), tamano: t.getSize(), kb: Math.round(t.getImage().byteLength / 1024) }));
  const materiales = R.listMaterials().map((m) => ({ nombre: m.getName(), metal: m.getMetallicFactor(), rugosidad: m.getRoughnessFactor(), mapas: ["BaseColor", "Normal", "MetallicRoughness", "Occlusion", "Emissive"].filter((k) => m[`get${k}Texture`]?.()), alfa: m.getAlphaMode() }));
  const faltan = Object.entries(OBLIGATORIAS).filter(([, re]) => !clips.some((c) => re.test(c.nombre))).map(([k]) => k);
  const m = {
    id, archivo: path.basename(archivo), bytes: bytes.length, sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    generador: R.getAsset().generator, mallas: R.listMeshes().length, triangulos: Math.round(tris),
    esqueleto: { pieles: R.listSkins().length, huesos: nombresJ.length, principales, ik: nombresJ.filter((n) => /^ik_/i.test(n)).map(limpio), dedos: nombresJ.filter((n) => /finger|thumb|index|middle|ring|pinky/i.test(n)).length },
    escala: { altoReposo: +(maxY - minY).toFixed(3), suelo: +minY.toFixed(3) }, orientacion,
    materiales, texturas, accesorios: [...new Set([...nombresJ, ...R.listNodes().map((n) => n.getName())].filter((n) => ACCESORIOS.test(n)).map(limpio))],
    animaciones: { total: clips.length, porCategoria: Object.fromEntries(Object.entries(clasificar(clips.map((c) => c.nombre))).map(([k, v]) => [k, v.length])), clips },
    animacionesFaltantes: faltan,
    licencia: "Recurso de Marvel Rivals (NetEase Games / Marvel Entertainment) obtenido vía Sketchfab. Solo para pruebas internas: NO distribuible ni publicable sin autorización de los titulares.",
  };
  fs.writeFileSync(`${salidaDir}/${id}.json`, JSON.stringify(m, null, 1));
  resumen.push(m);
  console.log(id, m.animaciones.total, "clips", m.esqueleto.huesos, "huesos", m.orientacion, "faltan:", faltan.join(","));
}
const fila = (m) => `| ${m.id} | ${(m.bytes / 1e6).toFixed(1)} MB | ${m.triangulos.toLocaleString("es")} | ${m.esqueleto.huesos} | ${m.esqueleto.ik.length} | ${m.escala.altoReposo} m | ${m.orientacion} | ${m.animaciones.total} | ${m.texturas.length} | ${m.accesorios.slice(0, 4).join(", ") || "—"} | ${m.animacionesFaltantes.join(", ") || "—"} |`;
fs.writeFileSync(`${salidaDir}/RESUMEN.md`, `# Manifiesto de personajes (generado)\n\n| Personaje | Tamaño | Triángulos | Huesos | IK | Alto reposo | Orientación | Clips | Texturas | Accesorios/armas | Faltan (obligatorias) |\n|---|---|---|---|---|---|---|---|---|---|---|\n${resumen.map(fila).join("\n")}\n\n**Alto reposo** se mide sobre la malla en pose de enlace con las transformaciones de nodos del archivo. Valores lejos de 1,8–2,8 m (por ejemplo 0,4 m o 30 m) indican unidades o escalas de exportación distintas (cm, ×0,01, ×100): ese personaje necesita normalizar la escala en el pipeline antes de integrarse.\n\n**Clips = 0**: el modelo no trae animaciones. Habrá que conseguir animaciones con licencia y hacer retargeting (no se inventan).\n\nLicencia de todos: ${resumen[0]?.licencia}\n`);
