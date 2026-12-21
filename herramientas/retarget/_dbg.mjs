import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { analizarEsqueleto } from "/home/claude/mmc/herramientas/retarget/esqueleto.mjs";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
for (const f of process.argv.slice(2)) {
const doc = await io.read(f); const e = analizarEsqueleto(doc);
const root = doc.getRoot();
console.log(f.split("/").pop(), "skins", root.listSkins().map(s=>s.listJoints().length), "nodosMalla", root.listNodes().filter(n=>n.getSkin()).map(n=>n.getName()+" "+JSON.stringify(n.getWorldMatrix().map(x=>+x.toFixed(3)))));
for (const c of ["root","pelvis","head","foot_l","hand_r"]) { const n=e.canon.get(c); if(!n) continue; const p=new THREE.Vector3().setFromMatrixPosition(e.bindMundo.get(n)); console.log(" ",c,n.getName(),p.toArray().map(x=>+x.toFixed(3))); }
let p=e.canon.get("pelvis"); const cadena=[]; while(p){cadena.push(p.getName()+JSON.stringify(p.getScale().map(x=>+x.toFixed(3)))); p=e.padre.get(p);} console.log(" ", cadena.join(" <- "));
}
