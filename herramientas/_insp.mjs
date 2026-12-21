import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f); const r = doc.getRoot();
  const anims = r.listAnimations();
  console.log(f.split("/").pop(), "skins", r.listSkins().length, "joints", r.listSkins()[0]?.listJoints().length, "anims", anims.length);
  console.log(" joints:", r.listSkins()[0]?.listJoints().map(j=>j.getName()).join(","));
  console.log(" clips:", anims.map(a=>a.getName()+"("+(a.listSamplers()[0]?.getInput()?.getMax([])[0]??0).toFixed?.(2)+")").join(", "));
}
