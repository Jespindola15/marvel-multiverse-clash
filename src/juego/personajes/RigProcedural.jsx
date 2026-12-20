import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARTICULACIONES, GUARDIA, poseObjetivo } from "../animaciones/poses.js";

function Cap({ radio, largo, mat, y = 0, ...p }) {
  return (
    <mesh castShadow position={[0, y, 0]} material={mat} {...p}>
      <capsuleGeometry args={[radio, largo, 6, 14]} />
    </mesh>
  );
}

// Maniquí articulado temporal (greybox). Sirve para validar escala, lectura de
// ataques y timing hasta que existan modelos GLB con licencia. Las proporciones
// y materiales salen de `def.apariencia`; no replica el diseño de ningún personaje.
export function RigProcedural({ def, obtener, color }) {
  const ap = def.apariencia;
  const s = ap.altura / 1.75;
  const ancho = ap.hombros, masa = ap.masa;
  const j = useRef({});
  const actual = useRef({ ...GUARDIA });
  const mats = useMemo(() => ({
    cuerpo: new THREE.MeshPhysicalMaterial({ color: ap.cuerpo, roughness: 0.42, metalness: masa > 1 ? 0.65 : 0.15, clearcoat: masa > 1 ? 0.6 : 0.2, clearcoatRoughness: 0.35 }),
    detalle: new THREE.MeshStandardMaterial({ color: ap.detalle, roughness: 0.55, metalness: masa > 1 ? 0.5 : 0.05 }),
    articulacion: new THREE.MeshStandardMaterial({ color: "#1b2230", roughness: 0.7, metalness: 0.3 }),
    brillo: new THREE.MeshStandardMaterial({ color: ap.brillo, emissive: ap.brillo, emissiveIntensity: 1.2, roughness: 0.3 }),
    puno: new THREE.MeshStandardMaterial({ color: ap.detalle, emissive: ap.brillo, emissiveIntensity: 0.15, roughness: 0.4, metalness: 0.4 }),
    anillo: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }),
  }), [ap, masa, color]);

  const ref = (k) => (o) => { if (o) j.current[k] = o; };
  const r = (v) => v * s;
  const caderaH = r(0.98), torsoL = r(0.5), brazoL = r(0.3), antebrazoL = r(0.28), musloL = r(0.46), tibiaL = r(0.45);
  const hombroX = r(0.21) * ancho, caderaX = r(0.11) * ancho;
  const grosor = (v) => r(v) * (0.85 + masa * 0.15);

  useFrame(({ clock }, dt) => {
    const l = obtener();
    if (!l) return;
    const { pose, vel } = poseObjetivo(l, clock.elapsedTime);
    const c = actual.current;
    if (l.hitstop <= 0) {
      const k = 1 - Math.exp(-vel * Math.min(dt, 0.05));
      for (const a of ARTICULACIONES) c[a] += (pose[a] - c[a]) * k;
    }
    const J = j.current;
    if (!J.cuerpo) return;
    J.cuerpo.position.y = caderaH + c.caderaY * s;
    J.cuerpo.rotation.set(c.caderaRx, c.caderaRy, c.caderaRz);
    J.torso.rotation.set(c.torsoX, -c.torsoY, c.torsoZ);
    J.cabeza.rotation.set(c.cabezaX, c.cabezaY, 0);
    J.hD.rotation.set(-c.hDx, 0, -c.hDz); J.cD.rotation.set(-c.cDx, 0, 0);
    J.hI.rotation.set(-c.hIx, 0, c.hIz); J.cI.rotation.set(-c.cIx, 0, 0);
    J.pD.rotation.set(-c.pDx, 0, -c.pDz); J.rD.rotation.set(c.rDx, 0, 0);
    J.pI.rotation.set(-c.pIx, 0, c.pIz); J.rI.rotation.set(c.rIx, 0, 0);
    // Los puños brillan durante los frames activos: lectura directa del timing.
    const activo = l.estado === "ataque" && l.ataque && l.f > l.ataque.startup && l.f <= l.ataque.finActivo;
    mats.puno.emissiveIntensity += ((activo ? 3 : 0.15) - mats.puno.emissiveIntensity) * 0.5;
    mats.brillo.emissiveIntensity = l.estado === "ko" ? 0.1 : 1.2 + (l.estado === "vuelo" ? 1.5 : 0);
    mats.anillo.opacity = l.hp > 0 ? 0.55 : 0.1;
  });

  const brazo = (lado) => {
    const sgn = lado === "D" ? -1 : 1;
    return (
      <group ref={ref(`h${lado}`)} position={[sgn * hombroX, torsoL - r(0.06), 0]}>
        <mesh castShadow material={mats.detalle} scale={[ancho, 1, 1]}><sphereGeometry args={[grosor(0.075), 14, 10]} /></mesh>
        <Cap radio={grosor(0.05)} largo={brazoL - grosor(0.1)} mat={mats.cuerpo} y={-brazoL / 2} />
        <group ref={ref(`c${lado}`)} position={[0, -brazoL, 0]}>
          <mesh material={mats.articulacion}><sphereGeometry args={[grosor(0.045), 10, 8]} /></mesh>
          <Cap radio={grosor(0.044)} largo={antebrazoL - grosor(0.09)} mat={mats.cuerpo} y={-antebrazoL / 2} />
          <mesh material={mats.brillo} position={[sgn * grosor(0.04), -antebrazoL * 0.55, 0]}><boxGeometry args={[0.012, antebrazoL * 0.5, grosor(0.03)]} /></mesh>
          <mesh castShadow material={mats.puno} position={[0, -antebrazoL - r(0.03), 0]}><sphereGeometry args={[grosor(0.058), 12, 10]} /></mesh>
        </group>
      </group>
    );
  };

  const pierna = (lado) => {
    const sgn = lado === "D" ? -1 : 1;
    return (
      <group ref={ref(`p${lado}`)} position={[sgn * caderaX, -r(0.04), 0]}>
        <Cap radio={grosor(0.07)} largo={musloL - grosor(0.14)} mat={mats.cuerpo} y={-musloL / 2} />
        <group ref={ref(`r${lado}`)} position={[0, -musloL, 0]}>
          <mesh material={mats.detalle}><sphereGeometry args={[grosor(0.058), 10, 8]} /></mesh>
          <Cap radio={grosor(0.056)} largo={tibiaL - grosor(0.11)} mat={mats.cuerpo} y={-tibiaL / 2} />
          <mesh castShadow material={mats.detalle} position={[0, -tibiaL - r(0.01), r(0.05)]}><boxGeometry args={[grosor(0.1), r(0.07), r(0.24)]} /></mesh>
        </group>
      </group>
    );
  };

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={mats.anillo}>
        <ringGeometry args={[def.hurtbox.radio + 0.12, def.hurtbox.radio + 0.2, 40]} />
      </mesh>
      <group ref={ref("cuerpo")} position={[0, caderaH, 0]}>
        <mesh castShadow material={mats.articulacion} scale={[ancho, 1, 0.8]}><sphereGeometry args={[grosor(0.13), 16, 12]} /></mesh>
        <group ref={ref("torso")}>
          <Cap radio={grosor(0.11)} largo={r(0.16)} mat={mats.cuerpo} y={r(0.16)} scale={[ancho * 1.05, 1, 0.78]} />
          <mesh castShadow material={mats.cuerpo} position={[0, torsoL - r(0.15), 0]} scale={[ancho, 0.8, 0.72]}><sphereGeometry args={[grosor(0.19), 18, 14]} /></mesh>
          <mesh material={mats.detalle} position={[0, torsoL - r(0.13), grosor(0.115)]} scale={[ancho, 1, 1]}><boxGeometry args={[r(0.2), r(0.14), r(0.04)]} /></mesh>
          <mesh material={mats.brillo} position={[0, torsoL - r(0.2), grosor(0.14)]}><boxGeometry args={[r(0.12), 0.012, 0.01]} /></mesh>
          <group ref={ref("cabeza")} position={[0, torsoL + r(0.06), 0]}>
            <Cap radio={grosor(0.045)} largo={r(0.04)} mat={mats.articulacion} y={0} />
            <mesh castShadow material={mats.cuerpo} position={[0, r(0.13), 0]} scale={[0.9, 1.08, 1]}><sphereGeometry args={[r(0.115), 20, 16]} /></mesh>
            <mesh material={mats.brillo} position={[0, r(0.145), r(0.098)]}><boxGeometry args={[r(0.13), r(0.022), r(0.03)]} /></mesh>
          </group>
          {brazo("D")}
          {brazo("I")}
        </group>
        {pierna("D")}
        {pierna("I")}
      </group>
    </group>
  );
}
