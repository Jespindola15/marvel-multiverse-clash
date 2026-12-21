// Retargeting de animaciones entre esqueletos humanoides (pose de bind → pose de bind).
//
// Para cada hueso mapeado b (destino) ← s (fuente), con F = rotación que alinea la
// orientación de la fuente con la del destino (corrige personajes que miran a otro
// eje) y A_b = rotación mínima que lleva la dirección del hueso destino en su pose de
// referencia a la dirección del hueso fuente en la suya (corrige pose T ↔ pose A):
//
//     Q_destino(t) = F · Q_fuente(t) · Q_fuente_ref⁻¹ · F⁻¹ · A_b · Q_destino_ref
//
// Así cada hueso destino apunta en la misma dirección mundo que su par en la fuente,
// conservando el giro propio del destino. La pelvis se traslada escalada por la
// relación de alturas y se corrige frame a frame para que la separación pie-suelo
// sea la de la fuente (mismo apoyo aunque cambien las proporciones de las piernas).
// Opcionalmente fija los pies en los contactos con IK de dos huesos (anti-deslizamiento).
import * as THREE from "three";
import { HIJO_DIRECCION, baseOrientacion, crearEvaluador } from "./esqueleto.mjs";

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();

// Huesos destino ← fuente (mapeo canónico + cadenas de columna/cuello de distinta longitud).
export function mapear(dest, fuente) {
  const mapa = new Map();
  for (const [c, nodo] of dest.canon) {
    if (c.startsWith("spine_") || c.startsWith("neck_") || c === "root") continue;
    if (fuente.canon.has(c)) mapa.set(nodo, fuente.canon.get(c));
  }
  const cadena = (d, f) => {
    d.forEach((c, i) => {
      const k = f.length === 1 ? 0 : Math.round((i * (f.length - 1)) / Math.max(1, d.length - 1));
      if (f[k]) mapa.set(dest.canon.get(c), fuente.canon.get(f[k]));
    });
  };
  cadena(dest.columna, fuente.columna);
  cadena(dest.cuello, fuente.cuello.length ? fuente.cuello : fuente.columna.slice(-1));
  return mapa;
}

// Dirección (mundo) de un hueso: hacia su hijo canónico.
function hijoDe(esq, c) {
  let h = HIJO_DIRECCION[c];
  if (h === "@spine0") h = esq.columna[0];
  if (c.startsWith("spine_")) { const i = esq.columna.indexOf(c); h = esq.columna[i + 1] ?? esq.cuello[0] ?? "head"; }
  if (c.startsWith("neck_")) { const i = esq.cuello.indexOf(c); h = esq.cuello[i + 1] ?? "head"; }
  return h && esq.canon.has(h) ? h : null;
}

function direccion(esq, mundo, c) {
  const h = hijoDe(esq, c);
  if (!h) return null;
  const a = V().setFromMatrixPosition(mundo.get(esq.canon.get(c))), b = V().setFromMatrixPosition(mundo.get(esq.canon.get(h)));
  const d = b.sub(a);
  return d.lengthSq() > 1e-12 ? d.normalize() : null;
}

const canonDe = (esq, nodo) => [...esq.canon].find(([, n]) => n === nodo)?.[0];

// Opciones: desde, hasta (s de la fuente), fps (salida), velocidad, enSitio, apoyo ("suelo" | "libre"),
// fijarPies (IK en contactos), espejo (intercambia izquierda/derecha), ajustes por hueso (rotaciones extra).
export function retargetClip(dest, fuente, animFuente, opts = {}) {
  const fps = opts.fps ?? 30;
  const evaluar = crearEvaluador(fuente, animFuente);
  const dur = Math.max(...animFuente.listSamplers().map((s) => s.getInput().getMax([])[0] ?? 0));
  const desde = opts.desde ?? 0, hasta = Math.min(dur, opts.hasta ?? dur);
  const vel = opts.velocidad ?? 1;
  const n = Math.max(2, Math.round(((hasta - desde) / vel) * fps) + 1);

  const mapa = mapear(dest, fuente);
  // Pose de referencia de la fuente: bind (o el primer frame si se pide, p. ej. CMU con pose T añadida).
  const refFuente = opts.referenciaFuente === "frame0" ? evaluar(0) : fuente.bindMundo;
  const Bd = baseOrientacion(dest), Bf = baseOrientacion(fuente, refFuente);
  const F = new THREE.Matrix4().multiplyMatrices(Bd, Bf.clone().transpose());
  const qF = Q().setFromRotationMatrix(F), qFi = qF.clone().invert();

  // A_b por hueso mapeado.
  const A = new Map();
  for (const [nd, nf] of mapa) {
    const c = canonDe(dest, nd);
    const dd = direccion(dest, dest.bindMundo, c), df0 = direccion(fuente, refFuente, canonDe(fuente, nf));
    if (dd && df0) A.set(nd, Q().setFromUnitVectors(dd, df0.applyQuaternion(qF)));
    else A.set(nd, Q());
  }
  const qRefF = new Map([...mapa.values()].map((nf) => [nf, Q().setFromRotationMatrix(V3rot(refFuente.get(nf)))]));
  const qRefD = new Map(dest.joints.map((j) => [j, Q().setFromRotationMatrix(V3rot(dest.bindMundo.get(j)))]));
  const sRefD = new Map(dest.joints.map((j) => [j, V().setFromMatrixScale(dest.bindMundo.get(j))]));

  const pelD = dest.canon.get("pelvis"), pelF = fuente.canon.get("pelvis");
  const pRefF = V().setFromMatrixPosition(refFuente.get(pelF));
  const pRefD = V().setFromMatrixPosition(dest.bindMundo.get(pelD));
  const sueloF = refSuelo(fuente, refFuente);
  const k = dest.altoPelvis / Math.max(1e-6, pRefF.y - sueloF);

  // Orden jerárquico de los joints destino.
  const orden = ordenJerarquico(dest);
  const salida = { tiempos: [], rot: new Map(), tras: [], mundoPies: [] };
  for (const j of orden) salida.rot.set(j, []);
  const contactoPrevio = { l: null, r: null };
  let deriva0 = null;

  for (let i = 0; i < n; i++) {
    const tF = desde + (i / fps) * vel;
    const mf = evaluar(Math.min(tF, hasta));
    // 1) Rotaciones mundo destino.
    const qW = new Map();
    for (const j of orden) {
      const nf = mapa.get(j);
      if (nf) {
        const qs = Q().setFromRotationMatrix(V3rot(mf.get(nf)));
        const delta = qF.clone().multiply(qs).multiply(qRefF.get(nf).clone().invert()).multiply(qFi);
        let q = delta.multiply(A.get(j)).multiply(qRefD.get(j));
        const aj = opts.ajustes?.[canonDe(dest, j)];
        if (aj) q = q.multiply(Q().setFromEuler(new THREE.Euler(...aj.map((g) => (g * Math.PI) / 180))));
        qW.set(j, q);
      }
    }
    // 2) Pelvis: traslación escalada (en el marco del destino).
    const pF = V().setFromMatrixPosition(mf.get(pelF)).sub(pRefF).applyMatrix4(new THREE.Matrix4().extractRotation(F)).multiplyScalar(k);
    const pPel = pRefD.clone().add(pF);
    // 3) Cinemática directa del destino.
    let mundo = fk(dest, orden, qW, pelD, pPel, sRefD);
    // 4) Apoyo: misma separación pie-suelo que la fuente (escalada).
    if ((opts.apoyo ?? "suelo") === "suelo") {
      const holguraF = alturaPies(fuente, mf) - sueloF;
      const deseada = dest.suelo + Math.max(0, holguraF) * k;
      const actual = alturaPies(dest, mundo);
      pPel.y += deseada - actual;
      mundo = fk(dest, orden, qW, pelD, pPel, sRefD);
    }
    // 5) Fijar pies en contacto (IK de dos huesos).
    if (opts.fijarPies) {
      for (const lado of ["l", "r"]) {
        const contacto = enContacto(fuente, mf, evaluar(Math.max(0, Math.min(tF, hasta) - 1 / fps)), lado, sueloF, k, fps);
        const pie = dest.canon.get(`foot_${lado}`);
        const pp = V().setFromMatrixPosition(mundo.get(pie));
        if (contacto) {
          if (!contactoPrevio[lado]) contactoPrevio[lado] = pp.clone();
          else { resolverIK(dest, qW, mundo, lado, contactoPrevio[lado]); mundo = fk(dest, orden, qW, pelD, pPel, sRefD); }
        } else contactoPrevio[lado] = null;
      }
    }
    if (opts.enSitio) {
      if (!deriva0) deriva0 = pPel.clone();
    }
    // 6) Locales.
    salida.tiempos.push(i / fps);
    for (const j of orden) {
      const p = dest.padre.get(j);
      const mp = p ? (dest.setJ.has(p) ? mundo.get(p) : dest.mundoEstatico(p)) : new THREE.Matrix4();
      const l = mp.clone().invert().multiply(mundo.get(j));
      const t = V(), q = Q(), s = V();
      l.decompose(t, q, s);
      salida.rot.get(j).push(q.normalize());
      if (j === pelD) salida.tras.push(t);
    }
  }
  if (opts.enSitio) quitarDeriva(salida, dest, pelD);
  // Continuidad de cuaterniones (evita giros de 360° al interpolar).
  for (const lista of salida.rot.values()) for (let i = 1; i < lista.length; i++) if (lista[i].dot(lista[i - 1]) < 0) lista[i].set(-lista[i].x, -lista[i].y, -lista[i].z, -lista[i].w);
  // Solo los huesos cuya rotación difiere de la de bind necesitan pista.
  salida.animados = [...salida.rot.keys()].filter((j) => mapa.has(j) || variaRespectoBind(dest, j, salida.rot.get(j)));
  salida.mapa = mapa;
  salida.velocidadNatural = velocidadNatural(salida, dest);
  return salida;
}

function V3rot(m) { return new THREE.Matrix4().extractRotation(m); }

function ordenJerarquico(esq) {
  const orden = [], visto = new Set();
  const visitar = (j) => { if (visto.has(j)) return; const p = esq.padre.get(j); if (p && esq.setJ.has(p)) visitar(p); visto.add(j); orden.push(j); };
  esq.joints.forEach(visitar);
  return orden;
}

function fk(esq, orden, qW, pel, pPel, sRef) {
  const mundo = new Map();
  for (const j of orden) {
    const p = esq.padre.get(j);
    const mp = p ? (esq.setJ.has(p) ? mundo.get(p) : esq.mundoEstatico(p)) : new THREE.Matrix4();
    if (qW.has(j)) {
      const pos = j === pel ? pPel.clone() : V().setFromMatrixPosition(mp.clone().multiply(esq.bindLocal.get(j)));
      mundo.set(j, new THREE.Matrix4().compose(pos, qW.get(j), sRef.get(j)));
    } else {
      const m = mp.clone().multiply(esq.bindLocal.get(j));
      if (j === pel) m.setPosition(pPel);
      mundo.set(j, m);
    }
  }
  return mundo;
}

function refSuelo(esq, mundo) {
  const ys = ["foot_l", "foot_r", "ball_l", "ball_r"].filter((c) => esq.canon.has(c)).map((c) => V().setFromMatrixPosition(mundo.get(esq.canon.get(c))).y);
  return ys.length ? Math.min(...ys) : 0;
}
const alturaPies = refSuelo;

function enContacto(esq, ahora, antes, lado, suelo, k, fps) {
  const c = esq.canon.get(`foot_${lado}`);
  const a = V().setFromMatrixPosition(ahora.get(c)), b = V().setFromMatrixPosition(antes.get(c));
  const velH = Math.hypot(a.x - b.x, a.z - b.z) * fps;
  const altura = esq.altoPelvis;
  return a.y - suelo < altura * 0.06 && velH < altura * 0.25;
}

// IK analítica de dos huesos (muslo-pantorrilla) llevando el pie a `objetivo`.
function resolverIK(esq, qW, mundo, lado, objetivo) {
  const muslo = esq.canon.get(`thigh_${lado}`), rodilla = esq.canon.get(`calf_${lado}`), pie = esq.canon.get(`foot_${lado}`);
  if (!qW.has(muslo) || !qW.has(rodilla)) return;
  const H = V().setFromMatrixPosition(mundo.get(muslo)), K = V().setFromMatrixPosition(mundo.get(rodilla)), P = V().setFromMatrixPosition(mundo.get(pie));
  const a = H.distanceTo(K), b = K.distanceTo(P);
  const HT = objetivo.clone().sub(H);
  const d = Math.min(HT.length(), (a + b) * 0.999);
  if (d < 1e-5) return;
  const u = HT.normalize();
  const polo = K.clone().sub(H); polo.sub(u.clone().multiplyScalar(polo.dot(u)));
  if (polo.lengthSq() < 1e-10) return;
  polo.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const K2 = H.clone().add(u.clone().multiplyScalar(a * cosA)).add(polo.multiplyScalar(a * sinA));
  const T = H.clone().add(u.clone().multiplyScalar(d));
  const rot1 = Q().setFromUnitVectors(K.clone().sub(H).normalize(), K2.clone().sub(H).normalize());
  const qPie = qW.get(pie)?.clone();
  qW.set(muslo, rot1.clone().multiply(qW.get(muslo)));
  const P1 = P.clone().sub(H).applyQuaternion(rot1).add(H);
  const rot2 = Q().setFromUnitVectors(P1.clone().sub(K2).normalize(), T.clone().sub(K2).normalize());
  qW.set(rodilla, rot2.multiply(rot1).multiply(qW.get(rodilla)));
  if (qPie) qW.set(pie, qPie); // el pie conserva su orientación mundo
}

function quitarDeriva(salida, dest, pel) {
  const tr = salida.tras, n = tr.length;
  if (n < 2) return;
  // Convierte la deriva horizontal (en el espacio del padre de la pelvis) a lineal → in place.
  const d = tr[n - 1].clone().sub(tr[0]);
  salida.derivaQuitada = d.length();
  // Componente "vertical" del padre: se conserva (la del eje que apunta arriba en mundo).
  const p = dest.padre.get(pel);
  const mp = p ? (dest.setJ.has(p) ? dest.bindMundo.get(p) : dest.mundoEstatico(p)) : new THREE.Matrix4();
  const arribaLocal = V(0, 1, 0).applyMatrix4(V3rot(mp).invert()).normalize();
  const dh = d.clone().sub(arribaLocal.clone().multiplyScalar(d.dot(arribaLocal)));
  for (let i = 0; i < n; i++) tr[i].sub(dh.clone().multiplyScalar(i / (n - 1)));
}

function variaRespectoBind(esq, j, lista) {
  const qb = Q(); esq.bindLocal.get(j).decompose(V(), qb, V());
  return lista.some((q) => Math.abs(q.dot(qb)) < 0.99999);
}

function velocidadNatural(salida, dest) {
  return salida.derivaQuitada ? +(salida.derivaQuitada / Math.max(1e-3, salida.tiempos.at(-1))).toFixed(3) : 0;
}
