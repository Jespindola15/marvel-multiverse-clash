import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { analizarEsqueleto } from "./esqueleto.mjs";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(process.argv[2]); const e = analizarEsqueleto(doc, { enderezar: true });
const pel = new THREE.Vector3().setFromMatrixPosition(e.bindMundo.get(e.canon.get("pelvis")));
let n=0; const lejos=[];
for (const j of e.joints) { const p = new THREE.Vector3().setFromMatrixPosition(e.bindMundo.get(j)); const s=new THREE.Vector3().setFromMatrixScale(e.bindMundo.get(j)); if (p.distanceTo(pel) > e.alto*0.75 || Math.abs(s.x-1)>0.05) lejos.push(j.getName()+" d="+p.distanceTo(pel).toFixed(1)+" s="+s.toArray().map(x=>x.toFixed(2))); }
console.log("alto", e.alto.toFixed(1), "lejos", lejos.length); console.log(lejos.slice(0,30).join("\n"));
// ¿qué joints tienen peso en los vértices?
const usados = new Set();
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) { const J = prim.getAttribute("JOINTS_0"), W = prim.getAttribute("WEIGHTS_0"); if (!J) continue; const ja=J.getArray(), wa=W.getArray(); for (let i=0;i<ja.length;i++) if (wa[i]>0.01) usados.add(ja[i]); }
const skin = doc.getRoot().listSkins()[0]; const js = skin.listJoints();
console.log("joints con peso:", usados.size, "de", js.length);
console.log("lejos con peso:", [...usados].map(i=>js[i]).filter(j=>lejos.some(l=>l.startsWith(j.getName()+" "))).map(j=>j.getName()).join(", "));
