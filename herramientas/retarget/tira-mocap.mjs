// 0.9 · Exporta las posiciones de los huesos principales de segmentos de mocap para
// dibujar tiras de poses (herramientas/retarget/tira.py). Uso:
//   node tira-mocap.mjs salida.json "135_07:0.35-1.5" "88_06:0-1.9" ...
import { NodeIO } from "@gltf-transform/core";
import fs from "node:fs";
import * as THREE from "three";
import { cmuGlb } from "../rutas.mjs";
import { analizarEsqueleto, crearEvaluador } from "./esqueleto.mjs";

const HUESOS = ["pelvis", "spine_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"];
const io = new NodeIO();
const [salida, ...specs] = process.argv.slice(2);
const out = [];
const cache = new Map();
for (const spec of specs) {
  const [id, rango] = spec.split(":");
  const [desde, hasta] = rango.split("-").map(Number);
  if (!cache.has(id)) {
    const doc = await io.read(cmuGlb(id));
    const esq = analizarEsqueleto(doc);
    cache.set(id, { esq, ev: crearEvaluador(esq, doc.getRoot().listAnimations()[0]) });
  }
  const { esq, ev } = cache.get(id);
  const poses = [];
  for (let i = 0; i < 8; i++) {
    const t = desde + ((hasta - desde) * i) / 7;
    const m = ev(t);
    poses.push(HUESOS.map((h) => { const n = esq.canon.get(h); return n ? new THREE.Vector3().setFromMatrixPosition(m.get(n)).toArray().map((v) => +v.toFixed(3)) : null; }));
  }
  out.push({ spec, poses });
}
fs.writeFileSync(salida, JSON.stringify({ huesos: HUESOS, segmentos: out }));
