import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const d = await io.read(process.argv[2]); const r = d.getRoot();
let tex = 0; for (const t of r.listTextures()) { const im = t.getImage(); tex += im?.byteLength ?? 0; }
let anim = 0; for (const a of r.listAnimations()) for (const s of a.listSamplers()) anim += (s.getInput().getByteLength() + s.getOutput().getByteLength());
let geo = 0, tris = 0; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { for (const s of p.listSemantics()) geo += p.getAttribute(s).getByteLength(); const i = p.getIndices(); if (i) { geo += i.getByteLength(); tris += i.getCount() / 3; } }
console.log(process.argv[2].split("/").pop(), "texturas", (tex/1e6).toFixed(1), "MB (", r.listTextures().length, ") anim(sin comprimir)", (anim/1e6).toFixed(1), "MB geo", (geo/1e6).toFixed(1), "MB tris", tris, "huesos", r.listSkins()[0]?.listJoints().length);
