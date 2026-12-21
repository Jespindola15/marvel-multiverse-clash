// Animaciones ORIGINALES por poses clave (keyframes) + IK, para habilidades que no
// existen en ninguna biblioteca libre (repulsores, martillo, hechizos, garras…).
//
// Se parte de una pose base del propio personaje (normalmente su idle de combate ya
// retargeteado) y se aplican, por frame, poses clave interpoladas:
//   raiz:   { x, y, z (fracción de la altura), giro, inclina, ladeo (grados) }
//   torso:  { giro, inclina, ladeo } repartido en la columna
//   cabeza: { giro, inclina }
//   manoD / manoI: { pos: [x, y, z] en fracciones de la altura (x + = izquierda del
//           personaje, z + = adelante, y desde el suelo), polo: "abajo"|"afuera"|"atras"|"arriba" }
//   pieD / pieI:   { pos: [x, y, z] } (si no se indican, quedan plantados con IK)
// Interpolación suave (Catmull-Rom en posiciones, lineal suavizada en ángulos).
import * as THREE from "three";
import { crearEvaluador } from "./esqueleto.mjs";

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const RAD = Math.PI / 180;

function ordenJerarquico(esq) {
  const orden = [], visto = new Set();
  const visitar = (j) => { if (visto.has(j)) return; const p = esq.padre.get(j); if (p && esq.setJ.has(p)) visitar(p); visto.add(j); orden.push(j); };
  esq.joints.forEach(visitar);
  return orden;
}

function hijosDe(esq) {
  const h = new Map(esq.joints.map((j) => [j, []]));
  for (const j of esq.joints) { const p = esq.padre.get(j); if (p && h.has(p)) h.get(p).push(j); }
  return h;
}

// Pose como mapas de matrices mundo → rotaciones y posición de pelvis.
function descomponer(mundo) {
  const qW = new Map();
  for (const [j, m] of mundo) { const q = Q(); m.decompose(V(), q, V()); qW.set(j, q); }
  return qW;
}

function fk(esq, orden, qW, pel, pPel) {
  const mundo = new Map();
  for (const j of orden) {
    const p = esq.padre.get(j);
    const mp = p ? (esq.setJ.has(p) ? mundo.get(p) : esq.mundoEstatico(p)) : new THREE.Matrix4();
    const pos = j === pel ? pPel : V().setFromMatrixPosition(mp.clone().multiply(esq.bindLocal.get(j)));
    const s = V().setFromMatrixScale(esq.bindMundo.get(j));
    mundo.set(j, new THREE.Matrix4().compose(pos, qW.get(j), s));
  }
  return mundo;
}

const ease = (u) => u * u * (3 - 2 * u);

// Interpola el valor de un campo numérico/array entre poses clave.
function muestrearClave(claves, t, ruta) {
  const conValor = claves.filter((k) => obtener(k.pose, ruta) != null);
  if (!conValor.length) return null;
  if (t <= conValor[0].t) return obtener(conValor[0].pose, ruta);
  if (t >= conValor.at(-1).t) return obtener(conValor.at(-1).pose, ruta);
  let i = 0;
  while (i < conValor.length - 2 && t > conValor[i + 1].t) i++;
  const a = conValor[i], b = conValor[i + 1];
  const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const va = obtener(a.pose, ruta), vb = obtener(b.pose, ruta);
  const w = b.lineal ? u : ease(u);
  if (Array.isArray(va)) {
    // Catmull-Rom con los vecinos para trayectorias de manos suaves (arcos de golpe).
    const p0 = obtener(conValor[i - 1]?.pose, ruta) ?? va, p3 = obtener(conValor[i + 2]?.pose, ruta) ?? vb;
    return va.map((x, k) => catmull(p0[k], x, vb[k], p3[k], b.lineal ? u : ease(u)));
  }
  if (typeof va === "string") return u < 0.5 ? va : vb;
  return va + (vb - va) * w;
}
const catmull = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const obtener = (o, ruta) => ruta.split(".").reduce((x, k) => (x == null ? x : x[k]), o);

// Rota el subárbol de `raiz` (premultiplica la rotación mundo) alrededor de su posición.
function rotarSubarbol(hijos, qW, raiz, R) {
  const pila = [raiz];
  while (pila.length) { const j = pila.pop(); qW.set(j, R.clone().multiply(qW.get(j))); pila.push(...hijos.get(j)); }
}

function ik2(esq, hijos, qW, mundo, a, b, c, objetivo, poloDir) {
  const H = V().setFromMatrixPosition(mundo.get(a)), K = V().setFromMatrixPosition(mundo.get(b)), P = V().setFromMatrixPosition(mundo.get(c));
  const l1 = H.distanceTo(K), l2 = K.distanceTo(P);
  const HT = objetivo.clone().sub(H);
  const d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(HT.length(), (l1 + l2) * 0.9995));
  const u = HT.normalize();
  let polo = poloDir ? poloDir.clone() : K.clone().sub(H);
  polo.sub(u.clone().multiplyScalar(polo.dot(u)));
  if (polo.lengthSq() < 1e-10) { polo = K.clone().sub(H); polo.sub(u.clone().multiplyScalar(polo.dot(u))); }
  polo.normalize();
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const K2 = H.clone().add(u.clone().multiplyScalar(l1 * cosA)).add(polo.multiplyScalar(l1 * sinA));
  const T = H.clone().add(u.clone().multiplyScalar(d));
  const r1 = Q().setFromUnitVectors(K.clone().sub(H).normalize(), K2.clone().sub(H).normalize());
  rotarSubarbol(hijos, qW, a, r1);
  const P1 = P.clone().sub(H).applyQuaternion(r1).add(H);
  const r2 = Q().setFromUnitVectors(P1.clone().sub(K2).normalize(), T.clone().sub(K2).normalize());
  rotarSubarbol(hijos, qW, b, r2);
}

// Crea un clip original. `base`: { anim (glTF Animation del destino), t } o null (pose de bind).
export function crearOriginal(esq, { claves, duracion, fps = 30, base = null, baseBucle = true, baseInvertida = false }) {
  const orden = ordenJerarquico(esq);
  const hijos = hijosDe(esq);
  const pel = esq.canon.get("pelvis");
  const evaluar = base?.anim ? crearEvaluador(esq, base.anim) : null;
  const durBase = base?.anim ? Math.max(...base.anim.listSamplers().map((s) => s.getInput().getMax([])[0] ?? 0)) : 0;
  const alto = esq.alto;
  const n = Math.max(2, Math.round(duracion * fps) + 1);
  const salida = { tiempos: [], rot: new Map(orden.map((j) => [j, []])), tras: [] };
  const C = (c) => esq.canon.get(c);
  // Marco del personaje (en la pose de referencia): derecha, arriba, adelante.
  const pRef = (c) => V().setFromMatrixPosition(esq.bindMundo.get(C(c)));
  const derecha = pRef("thigh_r").sub(pRef("thigh_l")).normalize();
  const arriba = V(0, 1, 0);
  const adelante = V().crossVectors(arriba, derecha).normalize();
  const izquierda = derecha.clone().negate();
  const origen = pRef("pelvis"); origen.y = esq.suelo;
  const aMundo = ([x, y, z], raiz) => origen.clone().add(raiz).add(izquierda.clone().multiplyScalar(x * alto)).add(arriba.clone().multiplyScalar(y * alto)).add(adelante.clone().multiplyScalar(z * alto));
  const polos = { abajo: arriba.clone().negate(), afuera: null, atras: adelante.clone().negate(), arriba: arriba.clone(), adelante: adelante.clone() };

  for (let i = 0; i < n; i++) {
    const t = i / fps;
    let tb = baseBucle ? t % Math.max(1e-3, durBase) : Math.min(t, durBase);
    if (baseInvertida) tb = durBase - tb;
    const mBase = evaluar ? evaluar(tb) : esq.bindMundo;
    const qW = descomponer(mBase);
    const pPel = V().setFromMatrixPosition(mBase.get(pel));
    let mundo = fk(esq, orden, qW, pel, pPel);
    const piesPlantados = { l: V().setFromMatrixPosition(mundo.get(C("foot_l"))), r: V().setFromMatrixPosition(mundo.get(C("foot_r"))) };
    const g = (ruta) => muestrearClave(claves, t, ruta);

    // Raíz: traslación y rotación de todo el cuerpo alrededor de la pelvis.
    const desp = V(); let giroR = 0, inclR = 0, ladR = 0;
    if (g("raiz.x") != null) desp.add(izquierda.clone().multiplyScalar(g("raiz.x") * alto));
    if (g("raiz.y") != null) desp.add(arriba.clone().multiplyScalar(g("raiz.y") * alto));
    if (g("raiz.z") != null) desp.add(adelante.clone().multiplyScalar(g("raiz.z") * alto));
    giroR = g("raiz.giro") ?? 0; inclR = g("raiz.inclina") ?? 0; ladR = g("raiz.ladeo") ?? 0;
    let Rraiz = null;
    if (giroR || inclR || ladR) {
      const R = Q().setFromAxisAngle(arriba, giroR * RAD).multiply(Q().setFromAxisAngle(derecha, inclR * RAD)).multiply(Q().setFromAxisAngle(adelante, ladR * RAD));
      rotarSubarbol(hijos, qW, pel, R);
      Rraiz = R;
    }
    const pivote = pPel.clone().add(desp);
    pPel.add(desp);
    // Los objetivos de las manos se expresan en el marco del cuerpo: giran con la raíz.
    const enCuerpo = (v) => (Rraiz ? v.clone().sub(pivote).applyQuaternion(Rraiz).add(pivote) : v);
    // Torso repartido en la columna.
    const tg = g("torso.giro") ?? 0, ti = g("torso.inclina") ?? 0, tl = g("torso.ladeo") ?? 0;
    if (tg || ti || tl) {
      const k = 1 / Math.max(1, esq.columna.length);
      for (const c of esq.columna) {
        const R = Q().setFromAxisAngle(arriba, tg * k * RAD).multiply(Q().setFromAxisAngle(derecha, ti * k * RAD)).multiply(Q().setFromAxisAngle(adelante, tl * k * RAD));
        rotarSubarbol(hijos, qW, C(c), R);
      }
    }
    const cg = g("cabeza.giro") ?? 0, ci = g("cabeza.inclina") ?? 0;
    if ((cg || ci) && C("head")) rotarSubarbol(hijos, qW, C("head"), Q().setFromAxisAngle(arriba, cg * RAD).multiply(Q().setFromAxisAngle(derecha, ci * RAD)));
    mundo = fk(esq, orden, qW, pel, pPel);

    // Brazos por IK.
    for (const [lado, sl] of [["D", "r"], ["I", "l"]]) {
      const pos = g(`mano${lado}.pos`);
      if (!pos) continue;
      const objetivo = enCuerpo(aMundo(pos, desp));
      const poloNombre = g(`mano${lado}.polo`) ?? "abajo";
      let polo = poloNombre === "afuera" ? (sl === "r" ? derecha.clone() : izquierda.clone()) : polos[poloNombre].clone();
      if (Rraiz) polo.applyQuaternion(Rraiz);
      ik2(esq, hijos, qW, mundo, C(`upperarm_${sl}`), C(`lowerarm_${sl}`), C(`hand_${sl}`), objetivo, polo.clone().add(adelante.clone().multiplyScalar(-0.2)));
      mundo = fk(esq, orden, qW, pel, pPel);
      const giroM = g(`mano${lado}.giro`);
      if (giroM) {
        const dirAnte = V().setFromMatrixPosition(mundo.get(C(`hand_${sl}`))).sub(V().setFromMatrixPosition(mundo.get(C(`lowerarm_${sl}`)))).normalize();
        rotarSubarbol(hijos, qW, C(`hand_${sl}`), Q().setFromAxisAngle(dirAnte, giroM * RAD));
        mundo = fk(esq, orden, qW, pel, pPel);
      }
    }
    // Piernas: objetivo explícito o pies plantados (IK) si la raíz se movió.
    for (const [lado, sl] of [["D", "r"], ["I", "l"]]) {
      const pos = g(`pie${lado}.pos`);
      const libre = g(`pie${lado}.libre`);
      if (libre) continue;
      const objetivo = pos ? (g(`pie${lado}.cuerpo`) ? enCuerpo(aMundo(pos, desp)) : aMundo(pos, V(desp.x, 0, desp.z))) : piesPlantados[sl];
      if (!pos && desp.length() < 1e-6 && !giroR && !inclR && !ladR) continue;
      ik2(esq, hijos, qW, mundo, C(`thigh_${sl}`), C(`calf_${sl}`), C(`foot_${sl}`), objetivo, adelante.clone().add(V(0, 0.1, 0)));
      mundo = fk(esq, orden, qW, pel, pPel);
    }

    salida.tiempos.push(t);
    for (const j of orden) {
      const p = esq.padre.get(j);
      const mp = p ? (esq.setJ.has(p) ? mundo.get(p) : esq.mundoEstatico(p)) : new THREE.Matrix4();
      const tl2 = V(), q = Q(), s = V();
      mp.clone().invert().multiply(mundo.get(j)).decompose(tl2, q, s);
      salida.rot.get(j).push(q.normalize());
      if (j === pel) salida.tras.push(tl2);
    }
  }
  for (const lista of salida.rot.values()) for (let i = 1; i < lista.length; i++) if (lista[i].dot(lista[i - 1]) < 0) lista[i].set(-lista[i].x, -lista[i].y, -lista[i].z, -lista[i].w);
  salida.animados = [...salida.rot.keys()].filter((j) => {
    const qb = Q(); esq.bindLocal.get(j).decompose(V(), qb, V());
    return salida.rot.get(j).some((q) => Math.abs(q.dot(qb)) < 0.99999);
  });
  salida.velocidadNatural = 0;
  return salida;
}
