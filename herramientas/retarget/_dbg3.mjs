import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { analizarEsqueleto, crearEvaluador } from "./esqueleto.mjs";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("/home/claude/mmc/public/_prueba_spidey.glb");
const e = analizarEsqueleto(doc);
const a = doc.getRoot().listAnimations().find(x=>x.getName()===process.argv[2]);
const ev = crearEvaluador(e, a); const m = ev(0.3);
const pel = new THREE.Vector3().setFromMatrixPosition(m.get(e.canon.get("pelvis")));
const skin = doc.getRoot().listSkins()[0]; const js=skin.listJoints();
const usados = new Set(); for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) { const J = prim.getAttribute("JOINTS_0"), W = prim.getAttribute("WEIGHTS_0"); if (!J) continue; const ja=J.getArray(), wa=W.getArray(); for (let i=0;i<ja.length;i++) if (wa[i]>0.01) usados.add(js[ja[i]]); }
const out=[];
for (const j of usados) { const p=new THREE.Vector3().setFromMatrixPosition(m.get(j)); const b=new THREE.Vector3().setFromMatrixPosition(e.bindMundo.get(j)); const s=new THREE.Vector3().setFromMatrixScale(m.get(j)); out.push([p.distanceTo(pel), j.getName(), s.toArray().map(x=>+x.toFixed(2)), a.listChannels().some(c=>c.getTargetNode()===j)]); }
out.sort((x,y)=>y[0]-x[0]); console.log(out.slice(0,12).map(x=>x.join(" ")).join("\n"));
for (const c of ["pelvis","spine_05","neck_01","neck_02","head"]) { const j=e.canon.get(c); const p=new THREE.Vector3().setFromMatrixPosition(m.get(j)); const b=new THREE.Vector3().setFromMatrixPosition(e.bindMundo.get(j)); const s=new THREE.Vector3().setFromMatrixScale(m.get(j)); const sb=new THREE.Vector3().setFromMatrixScale(e.bindMundo.get(j)); console.log(c, j.getName(), "anim", p.toArray().map(x=>x.toFixed(1)), "bind", b.toArray().map(x=>x.toFixed(1)), "s", s.toArray().map(x=>x.toFixed(2)), "sb", sb.toArray().map(x=>x.toFixed(2)), "par", e.padre.get(j)?.getName()); }
