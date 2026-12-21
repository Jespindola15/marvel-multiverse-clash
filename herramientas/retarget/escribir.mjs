// Escribe clips (retargeteados u originales) como animaciones glTF en el documento destino.
import * as THREE from "three";

export function escribirClip(doc, dest, salida, nombre, extras = {}) {
  const root = doc.getRoot();
  const buffer = root.listBuffers()[0] ?? doc.createBuffer();
  // Reemplaza un clip previo del mismo nombre (reconstrucciones idempotentes).
  for (const a of root.listAnimations()) if (a.getName() === nombre) a.dispose();
  const anim = doc.createAnimation(nombre);
  const tiempos = doc.createAccessor().setType("SCALAR").setArray(new Float32Array(salida.tiempos)).setBuffer(buffer);
  const pel = dest.canon.get("pelvis");
  for (const j of salida.animados) {
    const qs = salida.rot.get(j);
    const arr = new Float32Array(qs.length * 4);
    qs.forEach((q, i) => { arr[i * 4] = q.x; arr[i * 4 + 1] = q.y; arr[i * 4 + 2] = q.z; arr[i * 4 + 3] = q.w; });
    const out = doc.createAccessor().setType("VEC4").setArray(arr).setBuffer(buffer);
    const s = doc.createAnimationSampler().setInput(tiempos).setOutput(out).setInterpolation("LINEAR");
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(j).setTargetPath("rotation").setSampler(s));
  }
  if (salida.tras.length) {
    const arr = new Float32Array(salida.tras.length * 3);
    salida.tras.forEach((t, i) => { arr[i * 3] = t.x; arr[i * 3 + 1] = t.y; arr[i * 3 + 2] = t.z; });
    const out = doc.createAccessor().setType("VEC3").setArray(arr).setBuffer(buffer);
    const s = doc.createAnimationSampler().setInput(tiempos).setOutput(out).setInterpolation("LINEAR");
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(pel).setTargetPath("translation").setSampler(s));
  }
  anim.setExtras({ mmc: { ...extras, velocidadNatural: salida.velocidadNatural ?? 0, frames: salida.tiempos.length } });
  return anim;
}
