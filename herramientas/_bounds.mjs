import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(process.argv[2]);
for (const n of doc.getRoot().listScenes()[0].listChildren()) {
  const b = getBounds(n); const s = b.max.map((v, i) => (v - b.min[i]).toFixed(2));
  console.log(n.getName(), s.join(" x "), n.getScale().map(v=>v.toFixed(2)).join(","));
}
