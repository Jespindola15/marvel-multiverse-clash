import * as THREE from "three";
import { crearBaston, crearKatana, crearPistola } from "./materiales.js";

// Ajustes por modelo después de animar (etapa de poderes):
//  - Thor: el martillo del propio modelo sigue a la entidad Mjolnir cuando vuela.
//  - Iron Man: sus armas flotantes vuelan a la posición de las torretas desplegadas.
//  - Wolverine: garras (huesos claws_*) que se extraen en combate y se retraen en reposo.
//  - Doctor Strange: capa con movimiento secundario (resortes por cadena de huesos).
//  - Deadpool / Daredevil: armas propias ancladas al hueso de arma de cada mano, con la
//    dirección de la hoja/cañón tomada del rig (weapon → WeaponPoint_end); enfundadas en la
//    espalda o en las cartucheras cuando no se usan.
//  - Black Panther: patrón emisivo de vibranium que se ilumina con la energía cinética.

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const buscar = (r, re) => r.todos.find((b) => re.test(b.name)) ?? null;

// Los ajustes son temporales: se guarda la transformación local de cada hueso tocado y se
// restaura después de dibujar el frame. Así no se acumulan en huesos que el clip no anima
// (capas, armas) y el mezclador vuelve a mandar en el siguiente frame.
const tocados = new Map();
export function marcar(hueso) {
  if (!tocados.has(hueso)) tocados.set(hueso, [hueso.position.clone(), hueso.quaternion.clone(), hueso.scale.clone()]);
}
export function restaurarModelos() {
  for (const [h, [p, q, s]] of tocados) { h.position.copy(p); h.quaternion.copy(q); h.scale.copy(s); }
  tocados.clear();
}

// Mueve un hueso para que su posición de mundo sea `pos` (y su rotación de mundo `rot`, si se da).
export function fijarMundo(hueso, pos, rot = null) {
  marcar(hueso);
  const padre = hueso.parent;
  padre.updateWorldMatrix(true, false);
  hueso.updateWorldMatrix(false, false);
  hueso.matrixWorld.decompose(v1, q1, v2);
  m1.compose(pos, rot ?? q1, v2);
  m2.copy(padre.matrixWorld).invert().multiply(m1);
  m2.decompose(hueso.position, hueso.quaternion, hueso.scale);
  hueso.updateWorldMatrix(false, true);
}

// Arma propia anclada a un hueso, con su eje +Z alineado a (hueso → punta) del rig.
function anclarArma(r, malla, huesoRe, puntaRe, rotExtra = 0) {
  const h = buscar(r, huesoRe), p = buscar(r, puntaRe);
  if (!h) return null;
  r.escena.updateMatrixWorld(true);
  const dir = p ? h.worldToLocal(p.getWorldPosition(v1)).normalize() : new THREE.Vector3(0, 0, 1);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
  malla.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  malla.rotateZ(rotExtra);
  h.getWorldScale(v2);
  malla.scale.setScalar(1 / Math.max(1e-6, v2.x));
  h.add(malla);
  return { malla, hueso: h };
}

function enfundar(r, malla, huesoRe, offset, rot) {
  const h = buscar(r, huesoRe);
  if (!h) return null;
  h.getWorldScale(v2);
  const g = new THREE.Group();
  g.scale.setScalar(1 / Math.max(1e-6, v2.x));
  malla.position.copy(offset); malla.rotation.set(...rot);
  g.add(malla); h.add(g);
  return { malla, grupo: g };
}

export function prepararModelo(r) {
  const d = r.def, x = r.extra;
  if (d.id === "thor") x.martillo = buscar(r, /^Weapon_Root/i);
  if (d.id === "ironman") x.armasFlotantes = [buscar(r, /^FloatingGun_r_4/i), buscar(r, /^FloatingGun_l_4/i)].filter(Boolean);
  if (d.garras) {
    const re = new RegExp(d.garras.huesos, "i");
    // Raíces de cada garra (su padre no es otra garra): al escalarlas se recoge la garra entera.
    x.garras = r.todos.filter((b) => re.test(b.name) && !re.test(b.parent?.name ?? ""));
    x.extension = 1;
  }
  if (d.capa) {
    const re = new RegExp(d.capa.huesos, "i");
    const cadenas = {};
    // `cadena`/`indice`: grupos de captura del regex que identifican cada tira y su orden.
    for (const b of r.todos) { const m = b.name.match(re); if (m) (cadenas[m[d.capa.cadena ?? 1]] ??= []).push({ b, i: Number(m[d.capa.indice ?? 2]) }); }
    x.capa = Object.values(cadenas).map((c) => c.sort((a, b) => a.i - b.i).map((e) => e.b));
    x.resorte = { x: 0, z: 0, vx: 0, vz: 0, posPrev: null, yawPrev: null };
  }
  if (d.id === "deadpool") {
    x.armas = {
      katanaD: anclarArma(r, crearKatana(), /^weapon_r_\d+$/i, /^WeaponPoint_end/i),
      katanaI: anclarArma(r, crearKatana(), /^weapon_l_\d+$/i, /^WeaponPoint_L_end/i),
      pistolaD: anclarArma(r, crearPistola(), /^weapon_r_\d+$/i, /^WeaponPoint_end/i),
      pistolaI: anclarArma(r, crearPistola(), /^weapon_l_\d+$/i, /^WeaponPoint_L_end/i),
      fundaK1: enfundar(r, crearKatana(), /^spine_0[345](_\d+)?$/i, new THREE.Vector3(-0.12, 0.05, -0.18), [0.4, 0, 0.6]),
      fundaK2: enfundar(r, crearKatana(), /^spine_0[345](_\d+)?$/i, new THREE.Vector3(0.12, 0.05, -0.18), [0.4, 0, -0.6]),
      fundaP1: enfundar(r, crearPistola(), /^thigh_r(_\d+)?$/i, new THREE.Vector3(-0.09, 0.0, -0.12), [Math.PI / 2, 0, 0]),
      fundaP2: enfundar(r, crearPistola(), /^thigh_l(_\d+)?$/i, new THREE.Vector3(0.09, 0.0, -0.12), [Math.PI / 2, 0, 0]),
    };
  }
  if (d.id === "daredevil") {
    x.armas = {
      bastonD: anclarArma(r, crearBaston(), /^weapon_r_\d+$/i, /^WeaponPoint_end/i),
      bastonI: anclarArma(r, crearBaston(), /^weapon_l_\d+$/i, /^WeaponPoint_L_end/i),
    };
  }
  if (d.recurso === "cinetica") {
    x.uniformes = { uCarga: { value: 0 }, uT: { value: 0 } };
    r.escena.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [o.material].flat()) {
        m.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, x.uniformes);
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMmcPos;")
            .replace("#include <skinning_vertex>", "#include <skinning_vertex>\nvMmcPos = transformed;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMmcPos; uniform float uCarga; uniform float uT;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
              { vec3 p = vMmcPos * 9.0;
                float lineas = max(smoothstep(0.86, 1.0, abs(sin(p.y * 2.0 + sin(p.x * 1.3) * 1.5 - uT * 3.0))),
                                   smoothstep(0.9, 1.0, abs(sin((p.x + p.z) * 1.7 + uT * 2.0))));
                float pulso = 0.6 + 0.4 * sin(uT * 6.0 + p.y * 0.5);
                totalEmissiveRadiance += vec3(0.62, 0.32, 1.0) * uCarga * (0.18 + lineas * 2.4 * pulso); }`);
        };
        m.needsUpdate = true;
      }
    });
  }
}

// Estilo de movimiento (revisión artística 0.6): inclinación al correr y al volar según
// la velocidad, alabeo en los giros, postura de brazos en vuelo (Thor con Mjolnir delante,
// Iron Man con las palmas hacia atrás, Torch con los brazos atrás, Strange abierto),
// y peso al aterrizar (hundimiento de cadera proporcional a la velocidad de caída).
const RE_PELVIS = /^pelvis(_\d+)?$/i, RE_BRAZO = { D: /^upperarm_r(_\d+)?$/i, I: /^upperarm_l(_\d+)?$/i }, RE_MANO = { D: /^hand_r(_\d+)?$/i, I: /^hand_l(_\d+)?$/i };
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
function estiloMovimiento(r, l, dt) {
  const e = r.def.estilo, x = r.extra;
  if (!e) return;
  const S = (x.estilo ??= { pitch: 0, roll: 0, drop: 0, brazos: 0, yawPrev: l.yaw, enSueloPrev: true, vyPrev: 0, pelvis: buscar(r, RE_PELVIS),
    brazo: { D: buscar(r, RE_BRAZO.D), I: buscar(r, RE_BRAZO.I) }, mano: { D: buscar(r, RE_MANO.D), I: buscar(r, RE_MANO.I) } });
  if (!S.pelvis) return;
  const m = r.def.movilidad;
  const fw = va.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)), izq = vb.set(Math.cos(l.yaw), 0, -Math.sin(l.yaw));
  const adel = l.vel.x * fw.x + l.vel.z * fw.z, lat = l.vel.x * izq.x + l.vel.z * izq.z;
  const giro = Math.atan2(Math.sin(l.yaw - S.yawPrev), Math.cos(l.yaw - S.yawPrev)) / Math.max(dt, 1e-3);
  S.yawPrev = l.yaw;
  const volando = l.volando || l.estado === "vuelo";
  const atacando = l.estado === "ataque";
  let pObj = 0, rObj = 0;
  if (volando) {
    const vmax = m.vuelo?.velHorizontal ?? m.correr;
    pObj = (e.inclinacionVuelo ?? 0) * THREE.MathUtils.clamp(adel / vmax, -0.35, 1.1) * (atacando ? 0.4 : 1);
    rObj = -(e.alabeo ?? 0) * THREE.MathUtils.clamp(giro * 0.35 + lat / vmax * 0.8, -1, 1);
  } else if (l.enSuelo && (l.estado === "mover" || l.estado === "correr" || l.estado === "idle")) {
    pObj = (e.inclinacionCarrera ?? 0) * THREE.MathUtils.clamp(adel / m.correr, -0.4, 1);
    rObj = -(e.alabeo ?? 0) * 0.5 * THREE.MathUtils.clamp(giro * 0.2 + lat / m.correr * 0.6, -1, 1);
  }
  const k = Math.min(1, dt * 6);
  S.pitch += (pObj - S.pitch) * k; S.roll += (rObj - S.roll) * k;
  // Aterrizaje con peso.
  if (l.enSuelo && !S.enSueloPrev && S.vyPrev < -6) S.drop = (e.aterrizaje ?? 0.08) * Math.min(1.3, -S.vyPrev / 18);
  S.enSueloPrev = l.enSuelo; S.vyPrev = l.vel.y;
  S.drop *= Math.max(0, 1 - dt * 7);
  if (Math.abs(S.pitch) + Math.abs(S.roll) + S.drop > 1e-3) {
    qa.setFromAxisAngle(izq, S.pitch).multiply(qb.setFromAxisAngle(fw, S.roll));
    S.pelvis.updateWorldMatrix(true, false);
    S.pelvis.getWorldQuaternion(qb);
    S.pelvis.getWorldPosition(vc);
    vc.y -= S.drop;
    fijarMundo(S.pelvis, vc, qa.multiply(qb));
  }
  // Brazos en vuelo.
  const bObj = volando && !atacando && e.brazosVuelo ? Math.min(1, Math.hypot(adel, lat) / ((m.vuelo?.velHorizontal ?? 8) * 0.6)) : 0;
  S.brazos += (bObj - S.brazos) * Math.min(1, dt * 4);
  if (S.brazos > 0.01) for (const lado of ["D", "I"]) {
    const brazo = S.brazo[lado], mano = S.mano[lado], obj = e.brazosVuelo[lado];
    if (!brazo || !mano || !obj) continue;
    brazo.getWorldPosition(vc); mano.getWorldPosition(new THREE.Vector3());
    const actual = mano.getWorldPosition(new THREE.Vector3()).sub(vc).normalize();
    const meta = new THREE.Vector3().addScaledVector(fw, obj[0]).add(new THREE.Vector3(0, obj[1], 0)).addScaledVector(izq, obj[2]).normalize();
    qa.setFromUnitVectors(actual, meta);
    qa.slerp(new THREE.Quaternion(), 1 - S.brazos * e.brazosVuelo.peso);
    brazo.getWorldQuaternion(qb);
    fijarMundo(brazo, vc, qa.multiply(qb));
  }
  // Thor en vuelo: Mjolnir encabeza el vuelo (de la mano hacia adelante).
  if (S.brazos > 0.01 && r.extra.martillo && r.huesos.martillo && !(l.armaFuera?.mjolnir != null)) {
    const raiz = r.extra.martillo;
    raiz.getWorldPosition(vc);
    const actual = r.huesos.martillo.getWorldPosition(new THREE.Vector3()).sub(vc).normalize();
    const meta = new THREE.Vector3().addScaledVector(fw, 0.92).add(new THREE.Vector3(0, 0.25, 0)).normalize();
    qa.setFromUnitVectors(actual, meta).slerp(new THREE.Quaternion(), 1 - S.brazos * 0.9);
    raiz.getWorldQuaternion(qb);
    fijarMundo(raiz, vc, qa.multiply(qb));
  }
}

export function actualizarModelo(r, l, sim, dtRender, t) {
  const d = r.def, x = r.extra;
  if (!x.preparado) { prepararModelo(r); x.preparado = true; }
  // Los resortes y suavizados avanzan con el tiempo de SIMULACIÓN (cámara lenta, pausa y
  // pasos del laboratorio se ven igual que en juego); se aplican igual cada frame de render.
  const dt = Math.min(0.5, Math.max(0, (sim.frame - (x.frameSim ?? sim.frame)) / 60));
  x.frameSim = sim.frame;
  estiloMovimiento(r, l, dt);

  // Thor: Mjolnir en vuelo — la cabeza del martillo del modelo va donde está la entidad.
  if (x.martillo) {
    const e = l.armaFuera?.mjolnir != null && sim.entidades.find((en) => en.id === l.armaFuera.mjolnir);
    if (e) {
      const vel = v3.set(e.vel?.x ?? 0, e.vel?.y ?? 0, e.vel?.z ?? 1);
      const eje = v2.set(-vel.z, 0, vel.x); if (eje.lengthSq() < 1e-6) eje.set(1, 0, 0); eje.normalize();
      x.martillo.getWorldQuaternion(q2);
      q1.setFromAxisAngle(eje, e.giro * (e.estado === "impacto" ? 0 : 1)).multiply(q2);
      const objetivo = new THREE.Vector3(e.pos.x, e.pos.y, e.pos.z);
      fijarMundo(x.martillo, objetivo, q1);
      // Corrige para que la CABEZA (hueso del socket) quede sobre la entidad.
      const cabeza = r.huesos.martillo;
      if (cabeza) { cabeza.getWorldPosition(v1); objetivo.add(v2.copy(objetivo).sub(v1)); fijarMundo(x.martillo, objetivo, q1); }
    }
  }
  // Iron Man: armas flotantes del modelo ↔ torretas desplegadas.
  if (x.armasFlotantes?.length) {
    const torretas = sim.entidades.filter((e) => e.tipo === "dron" && e.duenio === l.id && e.clase === "torreta");
    x.armasFlotantes.forEach((h, i) => { const e = torretas[i]; if (e) fijarMundo(h, v3.set(e.pos.x, e.pos.y, e.pos.z)); });
    x.torretasConModelo = Math.min(torretas.length, x.armasFlotantes.length);
  }
  // Wolverine: garras fuera en combate/ataque, dentro en reposo prolongado (≈ snikt).
  if (x.garras) {
    const combate = l.estado === "ataque" || l.efectos?.berserker > 0 || l.estado === "bloqueo" || l.framesSinCombate < 240;
    const obj = combate ? 1 : 0.04;
    const prev = x.extension;
    x.extension += (obj - x.extension) * Math.min(1, dt * (combate ? 22 : 6));
    if (prev < 0.5 && x.extension >= 0.5) x.snikt = true;
    for (const b of x.garras) { marcar(b); b.scale.multiplyScalar(Math.max(0.02, x.extension)); b.updateWorldMatrix(false, true); }
  }
  // Doctor Strange: capa con inercia (resorte amortiguado según la velocidad local).
  if (x.capa) {
    const s = x.resorte, cfg = d.capa;
    const fw = v1.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)), der = v2.set(Math.cos(l.yaw), 0, -Math.sin(l.yaw));
    const adelanteV = l.vel.x * fw.x + l.vel.z * fw.z, lateralV = l.vel.x * der.x + l.vel.z * der.z;
    const giro = s.yawPrev == null ? 0 : Math.atan2(Math.sin(l.yaw - s.yawPrev), Math.cos(l.yaw - s.yawPrev)) / Math.max(dt, 1e-3);
    s.yawPrev = l.yaw;
    const volando = l.volando || l.estado === "vuelo";
    const objX = THREE.MathUtils.clamp(-adelanteV * (volando ? 0.12 : 0.07) + Math.min(0, l.vel.y) * 0.05 + Math.sin(t * 2.3) * 0.04, volando ? -1.5 : -0.9, 0.3);
    const objZ = THREE.MathUtils.clamp(lateralV * 0.05 + giro * 0.05, -0.6, 0.6);
    const k = cfg.rigidez * 60, a = cfg.amortiguacion;
    for (let n = Math.round(dt * 60); n > 0; n--) {
      s.vx = (s.vx + (objX - s.x) * k / 60) * a; s.vz = (s.vz + (objZ - s.z) * k / 60) * a;
      s.x += s.vx; s.z += s.vz;
    }
    for (const cadena of x.capa) cadena.forEach((b, i) => {
      if (i === 0) return;
      const f = (i / cadena.length) * (cfg.intensidad ?? 0.22);
      b.parent.getWorldQuaternion(q2);
      q1.setFromAxisAngle(der, s.x * f).multiply(new THREE.Quaternion().setFromAxisAngle(fw, s.z * f));
      // Delta de mundo → local del padre.
      const local = q2.clone().invert().multiply(q1).multiply(q2);
      marcar(b);
      b.quaternion.premultiply(local);
      b.updateWorldMatrix(false, true);
    });
  }
  // Armas propias (Deadpool / Daredevil).
  if (x.armas) {
    const A = x.armas;
    if (d.id === "deadpool") {
      const pist = l.armaActiva === "pistolas";
      for (const k of ["katanaD", "katanaI"]) if (A[k]) A[k].malla.visible = !pist;
      for (const k of ["pistolaD", "pistolaI"]) if (A[k]) A[k].malla.visible = pist;
      for (const k of ["fundaK1", "fundaK2"]) if (A[k]) A[k].malla.visible = pist;
      for (const k of ["fundaP1", "fundaP2"]) if (A[k]) A[k].malla.visible = !pist;
    } else if (d.id === "daredevil") {
      if (A.bastonD) A.bastonD.malla.visible = l.armaFuera?.baston == null;
    }
  }
  if (x.uniformes) { x.uniformes.uCarga.value += ((l.recurso ?? 0) / 100 - x.uniformes.uCarga.value) * Math.min(1, dt * 6); x.uniformes.uT.value = t; }
}

// Puntos de la hoja de un arma (base y punta en mundo) para estelas de corte.
export function hojaArma(r, socket, base, punta) {
  const A = r.extra.armas;
  const mapa = { katanaD: "katanaD", katanaI: "katanaI", bastonD: "bastonD", bastonI: "bastonI" };
  const a = A?.[mapa[socket]];
  if (a?.malla?.visible && a.malla.userData.punta) {
    a.malla.updateWorldMatrix(true, false);
    base.set(0, 0, 0.12).applyMatrix4(a.malla.matrixWorld);
    punta.copy(a.malla.userData.punta).applyMatrix4(a.malla.matrixWorld);
    return true;
  }
  return false;
}
