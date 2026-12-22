import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
for (const f of process.argv.slice(2)) { const d = await io.read(f); const n = d.getRoot().listAnimations().map(a=>{const dur=Math.max(...a.listSamplers().map(s=>s.getInput().getMax([])[0]??0));return a.getName()+"("+dur.toFixed(1)+")"}); console.log("##", f.split('/').pop(), n.length); console.log(n.filter(x=>!x.startsWith("MMC_")).join(" ")); }
