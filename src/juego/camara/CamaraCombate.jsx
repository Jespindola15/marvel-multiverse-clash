import { useHud } from "../../store/gameStore.js";
import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { interpolarPos } from "../personajes/interpolacion.js";
import { adelanteCamara, derechaCamara, girarPitch, girarYaw } from "./controlCamara.js";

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
  const s = useRef({ pivote: new THREE.Vector3(), pos: new THREE.Vector3(), mira: new THREE.Vector3(), dist: 5.4, fov: 55, temblor: 0, yawLock: 0, iniciada: false, distCol: 99 });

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
    const objetivoPivote = v.set(p.x, p.y + alto, p.z);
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
      const ang = atac.yaw + 0.9 + prog * 1.6;
      const r = (atac.def.camara?.distCinematica ?? 3.4) + prog * 2.5;
      posObj = new THREE.Vector3(ap.x + Math.sin(ang) * r, ap.y + alto * 0.8 + prog * 1.2, ap.z + Math.cos(ang) * r);
      miraObj = new THREE.Vector3(ap.x, ap.y + alto * 0.8, ap.z);
      fov = 42;
    } else {
      const base = S.pivote.clone().addScaledVector(derecha, HOMBRO * cam.hombro);
      const distBase = cam.zoom * (yo.def.camara?.escalaDistancia ?? 1);
      // Colisión: rayo desde el pivote hacia atrás; la cámara se acerca si choca.
      let dist = distBase;
      if (colisionables.current?.length) {
        ray.set(base, fw.clone().negate()); ray.far = distBase;
        const hit = ray.intersectObjects(colisionables.current, false)[0];
        if (hit) dist = Math.max(0.9, hit.distance - 0.3);
      }
      // Entra rápido (para no atravesar) y sale suave.
      S.distCol = dist < S.distCol ? dist : S.distCol + (dist - S.distCol) * (1 - Math.exp(-dt * 4));
      posObj = base.clone().addScaledVector(fw, -S.distCol);
      posObj.y = Math.max(posObj.y, 0.35);
      miraObj = base.clone().addScaledVector(fw, 12);
      const veloz = ["correr", "esquiva", "dashAereo", "vuelo"].includes(yo.estado) || yo.ataque?.avance3D;
      fov = 55 + (veloz ? 8 : 0);
    }

    if (!S.iniciada) { S.pos.copy(posObj); S.mira.copy(miraObj); S.iniciada = true; }
    if (cin) {
      const k = 1 - Math.exp(-dt * 9);
      S.pos.lerp(posObj, k); S.mira.lerp(miraObj, k);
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
