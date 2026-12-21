// Análisis de esqueletos glTF para el retargeting.
// - Identifica huesos por nombre (convenciones Unreal/Marvel Rivals, Rigify de
//   Quaternius UAL1 y CMU/MotionBuilder) y los lleva a nombres canónicos.
// - Calcula la pose de bind (matrices inversas de bind de la piel), que es la pose
//   real del modelo; algunos GLB traen el reposo de los nodos corrupto (Spider-Man:
//   cabeza a cientos de metros), así que la referencia SIEMPRE es la pose de bind.
// - Evalúa clips (LINEAR/STEP/CUBICSPLINE) y devuelve matrices mundo por frame.
import * as THREE from "three";

// ----------------------------------------------------------------- nombres
const UE = /^(root|pelvis|spine_0\d|neck_0\d|head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr]|(index|middle|ring|pinky|thumb)_0[1-3]_[lr])$/i;

const RIGIFY = {
  "DEF-hips": "pelvis", "DEF-spine.001": "spine_01", "DEF-spine.002": "spine_02", "DEF-spine.003": "spine_03",
  "DEF-neck": "neck_01", "DEF-head": "head",
};
const CMU = {
  Hips: "pelvis", LowerBack: "spine_01", Spine: "spine_02", Spine1: "spine_03", Neck: "neck_01", Neck1: "neck_02", Head: "head",
  LeftShoulder: "clavicle_l", LeftArm: "upperarm_l", LeftForeArm: "lowerarm_l", LeftHand: "hand_l",
  RightShoulder: "clavicle_r", RightArm: "upperarm_r", RightForeArm: "lowerarm_r", RightHand: "hand_r",
  LeftUpLeg: "thigh_l", LeftLeg: "calf_l", LeftFoot: "foot_l", LeftToeBase: "ball_l",
  RightUpLeg: "thigh_r", RightLeg: "calf_r", RightFoot: "foot_r", RightToeBase: "ball_r",
};

export function nombreCanonico(n) {
  if (CMU[n]) return CMU[n];
  if (RIGIFY[n]) return RIGIFY[n];
  const m = n.match(/^DEF-(shoulder|upper_arm|forearm|hand|thigh|shin|foot|toe)\.([LR])$/);
  if (m) {
    const t = { shoulder: "clavicle", upper_arm: "upperarm", forearm: "lowerarm", hand: "hand", thigh: "thigh", shin: "calf", foot: "foot", toe: "ball" }[m[1]];
    return `${t}_${m[2].toLowerCase()}`;
  }
  const d = n.match(/^DEF-(?:f_)?(index|middle|ring|pinky|thumb)\.0([1-3])\.([LR])$/);
  if (d) return `${d[1]}_0${d[2]}_${d[3].toLowerCase()}`;
  const limpio = n.toLowerCase();
  if (UE.test(limpio)) return limpio;
  const sinSufijo = limpio.replace(/_\d+$/, "");
  if (UE.test(sinSufijo)) return sinSufijo;
  return null;
}

// Cadenas y jerarquía canónica (para direcciones de hueso y mapeo de cadenas).
export const HIJO_DIRECCION = {
  pelvis: "@spine0", clavicle_l: "upperarm_l", upperarm_l: "lowerarm_l", lowerarm_l: "hand_l", hand_l: "middle_01_l",
  clavicle_r: "upperarm_r", upperarm_r: "lowerarm_r", lowerarm_r: "hand_r", hand_r: "middle_01_r",
  thigh_l: "calf_l", calf_l: "foot_l", foot_l: "ball_l", thigh_r: "calf_r", calf_r: "foot_r", foot_r: "ball_r",
};
for (const s of ["l", "r"]) for (const d of ["index", "middle", "ring", "pinky", "thumb"]) {
  HIJO_DIRECCION[`${d}_01_${s}`] = `${d}_02_${s}`; HIJO_DIRECCION[`${d}_02_${s}`] = `${d}_03_${s}`;
}

// ----------------------------------------------------------------- matemática
const m4 = (arr) => new THREE.Matrix4().fromArray(arr);
export function matrizLocalNodo(n) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
}

// Esqueleto: joints (nodos), padres, matrices de bind mundo y nombres canónicos.
// Pose de bind en el mismo marco que usa three.js al dibujar (SkinnedMesh.bind con la
// matriz mundo M de la malla): el hueso j queda en IBM⁻¹. Con `enderezar`, se
// rota el esqueleto para que mire a +Z con +Y arriba (modelos exportados acostados o
// mirando a otro eje); solo se usa en modelos sin clips propios.
// `referencia`: "reposo" usa la jerarquía de nodos (mismo marco que evalúan los clips;
// correcto en modelos que ya traen animaciones) y "bind" usa las matrices de bind
// (modelos sin clips cuyo reposo de nodos está corrupto). Por defecto se elige solo.
export function analizarEsqueleto(doc, { enderezar = false, referencia = null } = {}) {
  const root = doc.getRoot();
  const skins = root.listSkins();
  referencia ??= root.listAnimations().length ? "reposo" : "bind";
  if (!skins.length || referencia === "reposo") {
    // Sin piel (p. ej. BVH convertido): los joints son los nodos con nombre canónico; bind = reposo.
    return analizarSinPiel(doc);
  }
  const skin = skins.reduce((a, b) => (b.listJoints().length > a.listJoints().length ? b : a));
  const joints = skin.listJoints();
  const ibm = skin.getInverseBindMatrices()?.getArray();
  const nodoMalla = root.listNodes().find((n) => n.getSkin() === skin);
  const mundoMalla = nodoMalla ? m4(nodoMalla.getWorldMatrix()) : new THREE.Matrix4();
  const padre = mapaPadres(doc);
  const bindMundo = new Map();
  const mallaInv = mundoMalla.clone().invert();
  joints.forEach((j, i) => {
    const inv = ibm ? m4(Array.from(ibm.slice(i * 16, i * 16 + 16))) : new THREE.Matrix4();
    // three.js dibuja cada vértice como Σ w·(W_j · IBM_j) · M · v; para que la malla
    // aparezca tal como fue modelada (M·v) hace falta W_j = IBM_j⁻¹.
    bindMundo.set(j, inv.clone().invert());
  });
  repararBindDegenerados(doc, skin, joints, padre, bindMundo);
  let esq = construir(doc, joints, padre, bindMundo);
  if (enderezar) {
    const B = baseOrientacion(esq);
    const canonica = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
    const C = canonica.multiply(B.clone().transpose());
    const ang = 2 * Math.acos(Math.min(1, Math.abs(new THREE.Quaternion().setFromRotationMatrix(C).w)));
    if (ang > (15 * Math.PI) / 180) {
      // Centrado en el origen (pies en y = 0) tras la rotación.
      for (const j of joints) bindMundo.set(j, C.clone().multiply(bindMundo.get(j)));
      esq = construir(doc, joints, padre, bindMundo);
      esq.enderezado = +(ang * 180 / Math.PI).toFixed(1);
    }
  }
  return esq;
}

function analizarSinPiel(doc) {
  const padre = mapaPadres(doc);
  const skins = doc.getRoot().listSkins();
  const joints = skins.length
    ? skins.reduce((a, b) => (b.listJoints().length > a.listJoints().length ? b : a)).listJoints()
    : doc.getRoot().listNodes().filter((n) => nombreCanonico(n.getName()) || n.listChildren().some((c) => nombreCanonico(c.getName())));
  const bindMundo = new Map(joints.map((j) => [j, m4(j.getWorldMatrix())]));
  return construir(doc, joints, padre, bindMundo);
}

function mapaPadres(doc) {
  const padre = new Map();
  for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) padre.set(c, n);
  return padre;
}

function construir(doc, joints, padre, bindMundo) {
  const setJ = new Set(joints);
  const canon = new Map();     // canónico → nodo
  for (const j of joints) {
    const c = nombreCanonico(j.getName());
    if (c && !canon.has(c)) canon.set(c, j);
  }
  // Cadenas de columna/cuello en orden jerárquico.
  const cadena = (pref) => [...canon.keys()].filter((k) => k.startsWith(pref)).sort();
  const columna = cadena("spine_"), cuello = cadena("neck_");
  // Mundo de los ancestros que no son joints (nodos raíz del archivo): estático.
  const mundoEstatico = (n) => m4(n.getWorldMatrix());
  const bindLocal = new Map();
  for (const j of joints) {
    const p = padre.get(j);
    const mp = p ? (setJ.has(p) ? bindMundo.get(p) : mundoEstatico(p)) : new THREE.Matrix4();
    bindLocal.set(j, mp.clone().invert().multiply(bindMundo.get(j)));
  }
  const pos = (c) => (canon.has(c) ? new THREE.Vector3().setFromMatrixPosition(bindMundo.get(canon.get(c))) : null);
  // Suelo de referencia y altura de pelvis en bind.
  const pies = ["foot_l", "foot_r", "ball_l", "ball_r"].map(pos).filter(Boolean);
  const suelo = pies.length ? Math.min(...pies.map((p) => p.y)) : 0;
  const pelvis = pos("pelvis");
  const cabeza = pos("head");
  const altoPelvis = pelvis ? pelvis.y - suelo : 1;
  // Altura total aproximada: cabeza + 12 % (la cabeza es el inicio del hueso).
  const alto = cabeza ? (cabeza.y - suelo) * 1.12 : altoPelvis * 1.9;
  return { doc, joints, setJ, padre, bindMundo, bindLocal, canon, columna, cuello, suelo, altoPelvis, alto, mundoEstatico };
}

// Base ortonormal (derecha, arriba, adelante) del personaje en la pose de referencia.
export function baseOrientacion(esq, mundo = esq.bindMundo) {
  const p = (c) => new THREE.Vector3().setFromMatrixPosition(mundo.get(esq.canon.get(c)));
  const derecha = p("thigh_r").sub(p("thigh_l")).normalize();
  const arriba0 = p(esq.canon.has("head") ? "head" : esq.cuello.at(-1) ?? esq.columna.at(-1)).sub(p("pelvis")).normalize();
  const adelante = new THREE.Vector3().crossVectors(arriba0, derecha).normalize();
  const arriba = new THREE.Vector3().crossVectors(derecha, adelante).normalize();
  return new THREE.Matrix4().makeBasis(derecha, arriba, adelante);
}

// ----------------------------------------------------------------- clips
export function listarClips(doc) {
  return doc.getRoot().listAnimations().map((a) => ({ nombre: a.getName(), duracion: Math.max(0, ...a.listSamplers().map((s) => s.getInput().getMax([])[0] ?? 0)), anim: a }));
}

// Muestreador de un canal glTF.
function muestrear(sampler, t, comp) {
  const tiempos = sampler.getInput().getArray(), vals = sampler.getOutput().getArray();
  const interp = sampler.getInterpolation();
  const n = tiempos.length;
  const cubica = interp === "CUBICSPLINE";
  const paso = cubica ? comp * 3 : comp;
  const off = cubica ? comp : 0;
  const leer = (i) => Array.from(vals.slice(i * paso + off, i * paso + off + comp));
  if (t <= tiempos[0]) return leer(0);
  if (t >= tiempos[n - 1]) return leer(n - 1);
  let i = 0;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tiempos[mid] <= t) lo = mid; else hi = mid; }
  i = lo;
  if (interp === "STEP") return leer(i);
  const a = leer(i), b = leer(i + 1), u = (t - tiempos[i]) / (tiempos[i + 1] - tiempos[i]);
  if (comp === 4) {
    const qa = new THREE.Quaternion(...a), qb = new THREE.Quaternion(...b);
    return qa.slerp(qb, u).toArray();
  }
  return a.map((x, k) => x + (b[k] - x) * u);
}

// Evalúa un clip en el tiempo t y devuelve matrices mundo para los joints.
export function crearEvaluador(esq, animacion) {
  const canales = new Map(); // nodo → { translation, rotation, scale }
  for (const ch of animacion.listChannels()) {
    const n = ch.getTargetNode(); if (!n) continue;
    if (!canales.has(n)) canales.set(n, {});
    canales.get(n)[ch.getTargetPath()] = ch.getSampler();
  }
  return function evaluar(t) {
    const mundo = new Map();
    const calc = (j) => {
      if (mundo.has(j)) return mundo.get(j);
      const p = esq.padre.get(j);
      const mp = p ? (esq.setJ.has(p) ? calc(p) : esq.mundoEstatico(p)) : new THREE.Matrix4();
      const c = canales.get(j) ?? {};
      const tr = c.translation ? muestrear(c.translation, t, 3) : j.getTranslation();
      const ro = c.rotation ? muestrear(c.rotation, t, 4) : j.getRotation();
      const es = c.scale ? muestrear(c.scale, t, 3) : j.getScale();
      const l = new THREE.Matrix4().compose(new THREE.Vector3(...tr), new THREE.Quaternion(...ro).normalize(), new THREE.Vector3(...es));
      const m = mp.clone().multiply(l);
      mundo.set(j, m);
      return m;
    };
    for (const j of esq.joints) calc(j);
    return mundo;
  };
}

// ¿El reposo de los nodos coincide con la pose de bind? (si no, hay que normalizar)
export function desviacionReposo(esq) {
  const mundoReposo = new Map();
  const calc = (j) => {
    if (mundoReposo.has(j)) return mundoReposo.get(j);
    const p = esq.padre.get(j);
    const mp = p ? (esq.setJ.has(p) ? calc(p) : esq.mundoEstatico(p)) : new THREE.Matrix4();
    const m = mp.clone().multiply(matrizLocalNodo(j));
    mundoReposo.set(j, m);
    return m;
  };
  let max = 0;
  for (const j of esq.joints) {
    const a = new THREE.Vector3().setFromMatrixPosition(calc(j)), b = new THREE.Vector3().setFromMatrixPosition(esq.bindMundo.get(j));
    max = Math.max(max, a.distanceTo(b));
  }
  return max / Math.max(1e-6, esq.alto);
}

// Normaliza el reposo de los nodos a la pose de bind (repara esqueletos con reposo corrupto).
export function normalizarReposo(esq) {
  for (const j of esq.joints) {
    const t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    esq.bindLocal.get(j).decompose(t, q, s);
    j.setTranslation(t.toArray()); j.setRotation(q.normalize().toArray()); j.setScale(s.toArray());
  }
}

// Algunos exportadores dejan la matriz inversa de bind por defecto (identidad, escala
// 0,01…) en huesos sin peso: su "bind" cae en el origen y rompe la cadena (Spider-Man:
// neck_01/neck_02). Se reconstruyen a partir del padre y de su primer hijo válido.
function repararBindDegenerados(doc, skin, joints, padre, bindMundo) {
  const conPeso = new Set();
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const J = prim.getAttribute("JOINTS_0"), W = prim.getAttribute("WEIGHTS_0");
    if (!J || !W) continue;
    const ja = J.getArray(), wa = W.getArray();
    for (let i = 0; i < ja.length; i++) if (wa[i] > 0.001) conPeso.add(joints[ja[i]]);
  }
  const setJ = new Set(joints);
  const posDe = (j) => new THREE.Vector3().setFromMatrixPosition(bindMundo.get(j));
  const escala = (j) => new THREE.Vector3().setFromMatrixScale(bindMundo.get(j)).x;
  // Escala típica de los huesos con peso (referencia de "sano").
  const escalas = [...conPeso].map(escala).sort((a, b) => a - b);
  const escTipica = escalas[escalas.length >> 1] ?? 1;
  const degenerado = (j) => !conPeso.has(j) && (Math.abs(escala(j) / escTipica - 1) > 0.2 || posDe(j).lengthSq() < 1e-10);
  const orden = [];
  const visto = new Set();
  const visitar = (j) => { if (visto.has(j)) return; const p = padre.get(j); if (p && setJ.has(p)) visitar(p); visto.add(j); orden.push(j); };
  joints.forEach(visitar);
  const reparados = [];
  for (const j of orden) {
    if (!degenerado(j)) continue;
    const p = padre.get(j);
    if (!p || !setJ.has(p)) continue;
    // Primer descendiente con bind sano (para ubicar el hueso a mitad de camino).
    let hijo = null;
    const buscar = (n) => { for (const c of n.listChildren()) { if (!setJ.has(c)) continue; if (!degenerado(c)) { hijo = c; return; } buscar(c); if (hijo) return; } };
    buscar(j);
    const mp = bindMundo.get(p);
    const pos = hijo ? posDe(p).lerp(posDe(hijo), 0.5) : posDe(p);
    const q = new THREE.Quaternion(); mp.decompose(new THREE.Vector3(), q, new THREE.Vector3());
    bindMundo.set(j, new THREE.Matrix4().compose(pos, q, new THREE.Vector3(escTipica, escTipica, escTipica)));
    reparados.push(j.getName());
  }
  if (reparados.length) bindMundo.reparados = reparados;
}
