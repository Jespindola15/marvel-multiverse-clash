import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const d = await io.read(process.argv[2]);
const t = d.getRoot().listTextures();
console.log(t.length, t.map(x => x.getMimeType() + " " + (x.getSize()||[]).join("x") + " " + Math.round(x.getImage().byteLength/1024) + "KB").join("\n"));
