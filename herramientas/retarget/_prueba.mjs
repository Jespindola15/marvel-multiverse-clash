import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { analizarEsqueleto, desviacionReposo, normalizarReposo } from "./esqueleto.mjs";
import { retargetClip } from "./retarget.mjs";
import { escribirClip } from "./escribir.mjs";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [destino, salidaArch, ...pares] = process.argv.slice(2);
const doc = await io.read(destino);
const dest = analizarEsqueleto(doc, { enderezar: doc.getRoot().listAnimations().length === 0 });
console.log("destino: joints", dest.joints.length, "alto", dest.alto.toFixed(3), "pelvis", dest.altoPelvis.toFixed(3), "suelo", dest.suelo.toFixed(3), "desv", desviacionReposo(dest).toFixed(3), "enderezado", dest.enderezado, "columna", dest.columna, "cuello", dest.cuello);
normalizarReposo(dest);
import * as THREE from "three";
{
  const rot = new Map(); let tras = [];
  for (const j of dest.joints) { const t = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); dest.bindLocal.get(j).decompose(t, q, sc); rot.set(j, [q, q]); if (j === dest.canon.get("pelvis")) tras = [t, t]; }
  escribirClip(doc, dest, { tiempos: [0, 0.5], rot, tras, animados: dest.joints }, "BIND", {});
}
const cache = new Map();
for (const p of pares) {
  const [arch, clip, desde, hasta, nombre, extra] = p.split("::");
  if (!cache.has(arch)) { const d = await io.read(arch); cache.set(arch, { d, e: analizarEsqueleto(d) }); }
  const { d, e } = cache.get(arch);
  const a = d.getRoot().listAnimations().find((x) => x.getName() === clip);
  if (!a) { console.log("NO EXISTE", clip); continue; }
  const t0 = Date.now();
  const s = retargetClip(dest, e, a, { desde: desde ? +desde : undefined, hasta: hasta ? +hasta : undefined, enSitio: extra?.includes("ensitio"), fijarPies: extra?.includes("pies") });
  escribirClip(doc, dest, s, nombre, { fuente: arch.split("/").pop() + ":" + clip });
  console.log("ok", nombre, s.tiempos.length, "frames", s.animados.length, "huesos", (Date.now() - t0) + " ms", "mapeados", s.mapa.size, "vNat", s.velocidadNatural);
}
await io.write(salidaArch, doc);
