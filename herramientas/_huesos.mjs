import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const base = (n) => n.replace(/_\d+$/, "").replace(/_0\d*$/, "");
const out = {};
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  const j = doc.getRoot().listSkins()[0].listJoints().map((x) => base(x.getName()));
  out[f.split("/").pop()] = j;
}
const nombres = Object.keys(out);
const clave = ["root","pelvis","spine_01","spine_02","spine_03","spine_04","spine_05","neck_01","neck_02","head","Head","clavicle_l","upperarm_l","lowerarm_l","hand_l","clavicle_r","upperarm_r","lowerarm_r","hand_r","thigh_l","calf_l","foot_l","ball_l","thigh_r","calf_r","foot_r","ball_r"];
console.log("hueso".padEnd(12), nombres.map(n=>n.slice(0,6)).join(" "));
for (const c of clave) console.log(c.padEnd(12), nombres.map(n => out[n].includes(c) ? "  x   " : "  .   ").join(" "));
