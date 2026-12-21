import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";

const HUESOS_GOLPE = /^(hand_[lr]|weapon_[lr]|foot_[lr]|lowerarm_[lr])(_\d+)?$/i;

// Muestrea un clip a 60 Hz sobre una copia del esqueleto y mide la velocidad de
// manos/armas/pies en espacio mundo. Los picos marcan el momento del golpe: es
// la referencia para fijar los frames activos de la frame data del personaje,
// de modo que el hitbox coincide con la animación original.
export function analizarImpactos(escena, clip, { fps = 60, umbral = 5, separacion = 0.12 } = {}) {
  const copia = clonarEsqueleto(escena);
  const mixer = new THREE.AnimationMixer(copia);
  const accion = mixer.clipAction(clip);
  accion.play();
  const huesos = [];
  let pelvis = null;
  copia.traverse((o) => {
    if (!o.isBone) return;
    if (HUESOS_GOLPE.test(o.name)) huesos.push(o);
    if (!pelvis && /^pelvis/i.test(o.name)) pelvis = o;
  });
  const n = Math.max(2, Math.ceil(clip.duration * fps));
  const curvas = Object.fromEntries(huesos.map((h) => [limpio(h.name), []]));
  const prev = new Map();
  const v = new THREE.Vector3();
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i <= n; i++) {
    const t = Math.min(clip.duration, i / fps);
    mixer.setTime(t);
    copia.updateMatrixWorld(true);
    for (const h of huesos) {
      h.getWorldPosition(v);
      const p = prev.get(h);
      curvas[limpio(h.name)].push(p ? v.distanceTo(p) * fps : 0);
      prev.set(h, v.clone());
    }
    if (pelvis) {
      pelvis.getWorldPosition(v);
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minZ = Math.min(minZ, v.z); maxZ = Math.max(maxZ, v.z);
    }
  }
  const picos = [];
  for (const [hueso, c] of Object.entries(curvas)) {
    for (let i = 2; i < c.length - 1; i++) {
      if (c[i] >= umbral && c[i] >= c[i - 1] && c[i] >= c[i + 1]) picos.push({ hueso, t: i / fps, frame60: i, vel: c[i] });
    }
  }
  picos.sort((a, b) => b.vel - a.vel);
  const elegidos = [];
  for (const p of picos) if (!elegidos.some((e) => Math.abs(e.t - p.t) < separacion)) elegidos.push(p);
  elegidos.sort((a, b) => a.t - b.t);
  mixer.stopAllAction();
  return { clip: clip.name, duracion: clip.duration, picos: elegidos.slice(0, 8), curvas, deriva: Math.hypot(maxX - minX, maxZ - minZ) };
}

const limpio = (n) => n.replace(/_\d+$/, "");
