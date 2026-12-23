import { useHud } from "../../store/gameStore.js";
import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { interpolarPos } from "../personajes/interpolacion.js";
import { adelanteCamara, derechaCamara, girarPitch, girarYaw } from "./controlCamara.js";
import { puntoDentroObstaculo } from "../fisicas/fisica.js";

// 0.8: oclusión analítica contra los colisionadores de la simulación (obstáculos del
// escenario + estructuras de poder): recorre el segmento y devuelve la distancia libre.
// 0.11: la cámara ignora parapetos, barandas y peldaños (bajos y finos: no tapan, y si la
// empujaran la pegarían al personaje en cada borde). El resto sí la detiene.
const cacheCamara = new WeakMap();
function obstaculosCamara(escenario) {
  const lista = escenario.obstaculos;
  let c = cacheCamara.get(lista);
  if (!c) { c = { ...escenario, obstaculos: lista.filter((o) => !o.baranda && !o.escalon && !(o.parapeto && o.h - (o.base ?? 0) < 1.3)) }; cacheCamara.set(lista, c); }
  return c;
}
// Sala con techo sobre el personaje (sala de máquinas, penthouse, bodega): cámara corta.
function techoSobre(escenario, p) {
  for (const o of escenario.obstaculos) if (o.losa && (o.base ?? 0) > p.y + 0.5 && (o.base ?? 0) < p.y + 4.5 && Math.abs(p.x - o.x) < o.ancho / 2 - 0.2 && Math.abs(p.z - o.z) < o.prof / 2 - 0.2) return o;
  return null;
}

function distanciaLibre(escenario, desde, dir, largo, margen = 0.35) {
  const p = { x: 0, y: 0, z: 0 };
  for (let s = 0.4; s <= largo; s += 0.2) {
    p.x = desde.x + dir.x * s; p.y = desde.y + dir.y * s; p.z = desde.z + dir.z * s;
    if (puntoDentroObstaculo(escenario, p, margen)) return Math.max(0.9, s - 0.35);
  }
  return largo;
}
// ¿Algún obstáculo tapa el segmento a→b? (para mantener visible al rival fijado).
function tapado(escenario, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1;
  const p = { x: 0, y: 0, z: 0 };
  for (let s = 0.6; s < d - 0.8; s += 0.3) {
    p.x = a.x + (dx / d) * s; p.y = a.y + (dy / d) * s; p.z = a.z + (dz / d) * s;
    if (puntoDentroObstaculo(escenario, p, 0.05)) return true;
  }
  return false;
}

const LIMITE_OFFSET_LOCK = 1.1;
const ZOOM_MIN = 3.2, ZOOM_MAX = 9;
const HOMBRO = 0.62;

const ray = new THREE.Raycaster();
const v = new THREE.Vector3();

// Cámara de Arena Fighter en tercera persona sobre el hombro.
//  - Libre (por defecto): el ratón (pointer lock) gira yaw/pitch sin suavizado,
//    el movimiento es relativo a la cámara y la mira del centro de pantalla es
//    la dirección de ataque.
//  - Lock-on (opcional): el yaw sigue la línea jugador→rival; el ratón añade
//    un desvío limitado para no perderlo de vista.
//  - Cinemática durante los definitivos y prevención de colisiones con raycast.
export function CamaraCombate({ juego, colisionables }) {
  const { camera } = useThree();
  const s = useRef({ pivote: new THREE.Vector3(), pos: new THREE.Vector3(), mira: new THREE.Vector3(), dist: 5.4, fov: 55, temblor: 0, yawLock: 0, iniciada: false, distCol: 99, extraLock: 0, alzar: 0, miraLock: new THREE.Vector3() });

  useFrame((_, dtReal) => {
    const J = juego.current;
    const { sim, cam, alpha } = J;
    if (!sim) return;
    const dt = Math.min(dtReal, 0.05);
    const S = s.current;
    const yo = sim.activo(0);
    if (!yo) return;
    const rival = sim.objetivoDe(yo);
    const p = interpolarPos(yo, alpha);
    // Power Lab: cámara lateral fija que encuadra a ambos (para revisar poses e impactos).
    // Cámara libre (Power Lab / capturas del escenario): posición y punto de mira explícitos.
    if (J.lab?.camara === "libre" && J.lab.camPos) {
      camera.position.set(...J.lab.camPos);
      camera.lookAt(...(J.lab.camMira ?? [0, 1, 0]));
      return;
    }
    if (J.lab?.camara === "jugador") {
      // Retrato lateral del personaje (3/4 de frente) para juzgar poses en movimiento.
      const ang = yo.yaw + (J.lab.anguloCam ?? 1.1), dist = 4.6 * (J.lab.zoom ?? 1), alt = p.y + yo.def.hurtbox.alto * 0.55;
      camera.position.set(p.x + Math.sin(ang) * dist, alt + 0.4, p.z + Math.cos(ang) * dist);
      camera.lookAt(p.x, alt, p.z);
      return;
    }
    if (J.lab?.camara && rival) {
      const q = interpolarPos(rival, alpha);
      const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
      const lado = J.lab.camara === "lateral2" ? -1 : 1, dist = Math.max(5.5, d * 1.25) * (J.lab.zoom ?? 1);
      const alt = yo.def.hurtbox.alto * 0.6 + Math.max(p.y, q.y) * 0.6;
      camera.position.set(mx + (-dz / d) * dist * lado, alt + 0.6 + (J.lab.alturaCam ?? 0), mz + (dx / d) * dist * lado);
      camera.lookAt(mx, alt, mz);
      return;
    }
    const alto = yo.def.camara?.altura ?? 1.55;
    const lock = yo.lockOn && rival && rival.hp > 0;

    const { dx, dy, zoom } = J.entrada?.consumirCamara() ?? { dx: 0, dy: 0, zoom: 0 };
    cam.zoom = THREE.MathUtils.clamp(cam.zoom + zoom, ZOOM_MIN, ZOOM_MAX);
    cam.pitch = girarPitch(cam.pitch, dy);

    // Pivote que sigue al jugador (suavizado leve: evita tirones sin añadir lag de giro).
    // 0.8: con fijación, el pivote se corre un poco hacia el rival para encuadrar a los dos.
    const objetivoPivote = v.set(p.x, p.y + alto, p.z);
    if (lock) {
      const t = interpolarPos(rival, alpha);
      const sep = Math.hypot(t.x - p.x, t.z - p.z);
      const k = Math.min(0.22, sep * 0.025);
      objetivoPivote.x += (t.x - p.x) * k; objetivoPivote.z += (t.z - p.z) * k;
      // 0.10: también hacia abajo (jugador en el aire o en una cornisa con el rival debajo).
      objetivoPivote.y += THREE.MathUtils.clamp((t.y - p.y) * 0.3, -1.6, 3);
    }
    if (!S.iniciada) S.pivote.copy(objetivoPivote);
    S.pivote.lerp(objetivoPivote, 1 - Math.exp(-dt * 18));

    let yaw;
    if (lock) {
      const t = interpolarPos(rival, alpha);
      const sep = Math.hypot(t.x - p.x, t.z - p.z);
      const yawLinea = Math.atan2(t.x - p.x, t.z - p.z);
      if (!S.iniciada || sep > 1.1) S.yawLock = lerpAngulo(S.yawLock, yawLinea, S.iniciada ? 1 - Math.exp(-dt * 7) : 1);
      cam.offset = THREE.MathUtils.clamp(girarYaw(cam.offset, dx), -LIMITE_OFFSET_LOCK, LIMITE_OFFSET_LOCK);
      if (Math.abs(dx) < 1e-5) cam.offset *= 1 - Math.min(1, dt * 0.8);
      yaw = S.yawLock + cam.offset;
      cam.yawLibre = yaw;
    } else {
      cam.yawLibre = girarYaw(cam.yawLibre, dx);
      yaw = cam.yawLibre;
      S.yawLock = yaw; cam.offset = 0;
    }
    const pitch = cam.pitch;
    const f0 = adelanteCamara(yaw, pitch), d0 = derechaCamara(yaw);
    const fw = new THREE.Vector3(f0.x, f0.y, f0.z);
    const derecha = new THREE.Vector3(d0.x, d0.y, d0.z);

    let posObj, miraObj, fov;
    const cin = sim.cinematica;
    if (cin) {
      const atac = sim.luchador(cin.luchador) ?? yo;
      const ap = interpolarPos(atac, alpha);
      const total = atac.ataque?.duracion ?? 60;
      const prog = 1 - cin.restante / total;
      // 0.8: plano corto que encuadra al atacante y a su objetivo (punto medio ponderado),
      // gira poco y no atraviesa paredes ni tanques.
      const altA = atac.def.hurtbox.alto;
      const obj = sim.objetivoDe(atac);
      const op = obj ? interpolarPos(obj, alpha) : ap;
      const sepC = Math.hypot(op.x - ap.x, op.z - ap.z);
      const k = obj && sepC < 14 ? 0.35 : 0;
      const centro = new THREE.Vector3(ap.x + (op.x - ap.x) * k, Math.max(ap.y, op.y * k + ap.y * (1 - k)) + altA * 0.7, ap.z + (op.z - ap.z) * k);
      const ang = atac.yaw + 1.1 + prog * 0.9;
      const r = (atac.def.camara?.distCinematica ?? 3.4) + prog * 1.6 + sepC * k * 0.6;
      const dirC = new THREE.Vector3(Math.sin(ang), 0.32 + prog * 0.15, Math.cos(ang)).normalize();
      const libre = distanciaLibre(sim.escenario, centro, dirC, r, 0.5);
      posObj = centro.clone().addScaledVector(dirC, Math.max(altA * 1.2 + 0.6, libre));
      miraObj = centro;
      fov = 46;
    } else {
      const base = S.pivote.clone().addScaledVector(derecha, HOMBRO * cam.hombro);
      // 0.8: distancia dinámica: con fijación se aleja según la separación y la altura del
      // rival (los dos en cuadro); en pleno intercambio cuerpo a cuerpo se acerca un poco.
      let extra = 0;
      if (lock) {
        const t = interpolarPos(rival, alpha);
        const sep = Math.hypot(t.x - p.x, t.z - p.z);
        extra = THREE.MathUtils.clamp((sep - 3) * 0.22, -0.4, 2.4) + Math.min(1.5, Math.abs(t.y - p.y) * 0.25);
      }
      S.extraLock += (extra - S.extraLock) * (1 - Math.exp(-dt * 3));
      let distBase = cam.zoom * (yo.def.camara?.escalaDistancia ?? 1) + S.extraLock;
      // 0.11: encierro controlado bajo techo — más cerca y sin subir por encima de la losa.
      const techo = techoSobre(sim.escenario, p);
      S.interior = (S.interior ?? 0) + ((techo ? 1 : 0) - (S.interior ?? 0)) * (1 - Math.exp(-dt * 5));
      distBase = THREE.MathUtils.lerp(distBase, Math.min(distBase, 3.3), S.interior);
      // Colisión: rayo contra las mallas registradas y, además, recorrido analítico contra
      // los colisionadores de la simulación (tanques, torre, depósito, losas, muros).
      let dist = distBase;
      const atras = fw.clone().negate();
      if (colisionables.current?.length) {
        ray.set(base, atras); ray.far = distBase;
        const hit = ray.intersectObjects(colisionables.current, false)[0];
        if (hit) dist = Math.max(0.9, hit.distance - 0.3);
      }
      const escCam = obstaculosCamara(sim.escenario);
      dist = Math.min(dist, distanciaLibre(escCam, base, atras, distBase));
      // Rival fijado tapado por un obstáculo: la cámara sube hasta verlo por encima.
      if (lock) {
        const t = interpolarPos(rival, alpha);
        const cand = base.clone().addScaledVector(fw, -dist);
        // Lo que se desvanece (muros, tanques, carteles) no obliga a subir: solo los edificios.
        const tap = tapado(escCam, cand, { x: t.x, y: t.y + (rival.def.hurtbox.alto ?? 1.8) * 0.6, z: t.z });
        const cerca = dist < distBase * 0.45; // pegada a un tanque o pared: mejor subir
        S.alzar += ((tap || cerca ? 1 : 0) - S.alzar) * (1 - Math.exp(-dt * (tap || cerca ? 4 : 1.5)));
      } else {
        // 0.8: sin fijación también sube si el obstáculo la deja casi encima del personaje.
        const cerca = dist < distBase * 0.45;
        S.alzar += ((cerca ? 0.8 : 0) - S.alzar) * (1 - Math.exp(-dt * (cerca ? 4 : 2)));
      }
      // Entra rápido (para no atravesar) y sale suave.
      S.distCol = dist < S.distCol ? dist : S.distCol + (dist - S.distCol) * (1 - Math.exp(-dt * 4));
      posObj = base.clone().addScaledVector(fw, -S.distCol);
      posObj.y = Math.max(posObj.y, 0.35) + S.alzar * 2.6;
      miraObj = base.clone().addScaledVector(fw, 12);
      miraObj.y -= S.alzar * 1.2;
      // 0.10: con fijación la mirada se inclina hacia la altura del rival (arriba o abajo).
      if (lock) {
        const t = interpolarPos(rival, alpha);
        S.inclLock = (S.inclLock ?? 0) + (THREE.MathUtils.clamp((t.y - p.y) * 0.6, -3, 3) - (S.inclLock ?? 0)) * (1 - Math.exp(-dt * 4));
      } else S.inclLock = (S.inclLock ?? 0) * (1 - Math.min(1, dt * 4));
      miraObj.y += S.inclLock;
      const veloz = ["correr", "esquiva", "dashAereo", "vuelo"].includes(yo.estado) || yo.ataque?.avance3D;
      // 0.10: pelea en altura con fijación: el encuadre se abre para no perder a ninguno.
      const dyLock = lock && rival ? Math.abs(interpolarPos(rival, alpha).y - p.y) : 0;
      fov = 55 + (veloz ? 8 : 0) + Math.min(9, Math.max(0, dyLock - 2) * 2.2);
    }

    if (!S.iniciada) { S.pos.copy(posObj); S.mira.copy(miraObj); S.iniciada = true; }
    if (cin) {
      const k = 1 - Math.exp(-dt * 9);
      S.pos.lerp(posObj, k); S.mira.lerp(miraObj, k);
      S.salidaCin = 1;
    } else if (S.salidaCin > 0.01) {
      // 0.10: al terminar el definitivo la cámara vuelve en ~0,3 s (sin salto de
      // perspectiva); el control del personaje ya es del jugador desde el primer frame.
      S.salidaCin *= Math.exp(-dt * 12);
      const k = 1 - S.salidaCin;
      S.pos.lerp(posObj, Math.max(0.35, k)); S.mira.lerp(miraObj, Math.max(0.35, k));
    } else {
      // Sin suavizado de rotación: el ratón debe sentirse directo.
      S.pos.copy(posObj); S.mira.copy(miraObj);
    }
    S.fov += (fov - S.fov) * (1 - Math.exp(-dt * 6));

    S.temblor = Math.max(S.temblor * Math.exp(-dt * 10), cam.temblor);
    cam.temblor = 0;
    // 0.7: intensidad configurable (Pausa → Opciones → Vibración de cámara; 0 = apagada).
    const sh = S.temblor * (useHud.getState().config?.vibracionCamara ?? 1);
    camera.position.set(S.pos.x + (Math.random() - 0.5) * sh, S.pos.y + (Math.random() - 0.5) * sh, S.pos.z + (Math.random() - 0.5) * sh);
    camera.lookAt(S.mira);
    if (Math.abs(camera.fov - S.fov) > 0.01) { camera.fov = S.fov; camera.updateProjectionMatrix(); }

    // Datos para la entrada: yaw de movimiento y vector de la mira desde el pecho del
    // personaje hasta el punto que hay bajo el centro de pantalla (corrige el paralaje del hombro).
    cam.yaw = yaw;
    const objetivoMira = camera.position.clone().addScaledVector(fw, 40);
    const pecho = new THREE.Vector3(p.x, p.y + alto * 0.85, p.z);
    const dir = objetivoMira.sub(pecho).normalize();
    cam.apunte = { x: dir.x, y: dir.y, z: dir.z };
  });
  return null;
}

function lerpAngulo(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
