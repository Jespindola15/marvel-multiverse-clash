// Mide instantes de impacto (pico de velocidad de manos/pies) en clips de un GLB.
// Uso: node herramientas/medir-impactos.mjs <modelo.glb> <clip> [clip...]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { analizarEsqueleto, crearEvaluador } from "./retarget/esqueleto.mjs";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const [arch, ...clips] = process.argv.slice(2);
const doc = await io.read(arch); const e = analizarEsqueleto(doc);
const pel = e.canon.get("pelvis");
for (const nombre of clips) {
  const a = doc.getRoot().listAnimations().find((x) => x.getName() === nombre);
  if (!a) { console.log(nombre, "NO EXISTE"); continue; }
  const ev = crearEvaluador(e, a);
  const dur = Math.max(...a.listSamplers().map((s) => s.getInput().getMax([])[0]));
  const fps = 60; let prev = null; const res = {};
  for (const c of ["hand_r", "hand_l", "foot_r", "foot_l"]) res[c] = { v: 0, t: 0 };
  for (let t = 0; t <= dur; t += 1 / fps) {
    const m = ev(t); const pp = new THREE.Vector3().setFromMatrixPosition(m.get(pel));
    const pos = {}; for (const c in res) pos[c] = new THREE.Vector3().setFromMatrixPosition(m.get(e.canon.get(c))).sub(pp);
    if (prev) for (const c in res) { const v = pos[c].distanceTo(prev[c]) * fps / e.alto; if (v > res[c].v) res[c] = { v, t }; }
    prev = pos;
  }
  console.log(nombre.padEnd(34), dur.toFixed(2) + "s", Object.entries(res).map(([c, r]) => `${c} ${r.t.toFixed(2)}s (${r.v.toFixed(1)})`).join(" · "));
}
