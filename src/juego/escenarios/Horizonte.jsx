import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { crearRng } from "../motor/vec.js";
import { cajaMetrica, fusionarEstatico, pieza } from "./recursos.js";

// Ciudad alrededor de la azotea:
//  - Vecinos cercanos (mallas individuales) con fachadas PBR reales, UV en metros,
//    azoteas con grava y una escalera de incendio.
//  - Skyline lejano instanciado (un draw call por fachada) con un shader que
//    proyecta las UV en metros desde la posición mundial de cada instancia:
//    las ventanas conservan su tamaño real en edificios de cualquier altura.
const CANTIDAD = { baja: 70, media: 150, alta: 240 };

export function Horizonte({ mats, calidad, modelos, acimutSol = 0 }) {
  const vecinos = useMemo(() => {
    const r = crearRng(23);
    const lista = [];
    const posiciones = [[-30, -6], [-28, 18], [-6, 31], [20, 29], [33, 10], [31, -16], [8, -33], [-17, -30], [-36, -26], [38, 34]];
    posiciones.forEach(([x, z], i) => {
      const ancho = 12 + r() * 10, prof = 12 + r() * 10;
      // Casi todos más bajos que nuestra azotea (sensación de altura); dos torres altas
      // lejos del sol para enmarcar sin tapar el atardecer.
      const haciaSol = Math.cos(Math.atan2(x, z) - acimutSol) > 0.5;
      const alto = i % 4 === 0 && !haciaSol ? 14 + r() * 22 : -16 + r() * 11;
      lista.push({ x, z, ancho, prof, alto, mat: i % mats.fachadas.length, rot: (r() - 0.5) * 0.25 });
    });
    return lista;
  }, [mats.fachadas.length, acimutSol]);

  const escalera = useMemo(() => {
    const e = pieza(modelos.modular_fire_escape, "modular_fire_escape_platform_middle");
    const s = pieza(modelos.modular_fire_escape, "modular_fire_escape_stairs");
    const g = new THREE.Group();
    if (!e || !s) return g;
    for (let k = 0; k < 3; k++) {
      const p = e.clone(); p.position.y = -k * 3.2; g.add(p);
      const q = s.clone(); q.position.y = -k * 3.2 - 3.2; g.add(q);
    }
    return g;
  }, [modelos]);

  // Edificios cercanos más bajos que la azotea: su tramo superior es un edificio modular del
  // kit Quaternius (CC0) con ventanas, cornisas y equipos; debajo continúa la fachada PBR.
  const kit = useMemo(() => {
    const tipos = ["Building_Small_1", "Building_Medium_2_001", "Building_Large_2"];
    return vecinos.map((v, i) => {
      // Calidad baja: sin edificios del kit (≈450 mil triángulos menos); quedan las cajas PBR.
      if (v.alto >= 0 || !modelos.ciudad_downtown || calidad === "baja") return null;
      const b = pieza(modelos.ciudad_downtown, tipos[i % tipos.length]);
      if (!b?.userData.tamano) return null;
      const t = b.userData.tamano;
      b.position.y = v.alto - t.y;
      // Techo con la misma grava alquitranada de la azotea (coherencia de materiales).
      b.traverse((o) => { if (o.isMesh && [o.material].flat().some((m) => m.name.includes("Asphalt"))) o.material = mats.grava; });
      // Techo: tanque de agua neoyorquino y equipos de aire (CC0 City Environment Pack).
      const extras = [];
      if (modelos.props_cc0 && i % 2 === 0) {
        const tq = pieza(modelos.props_cc0, "Rooftop_Watertower");
        if (tq.userData.tamano) { tq.position.set(t.x * 0.22, v.alto, -t.z * 0.3); tq.rotation.y = i; extras.push(tq); }
      }
      for (let k = 0; k < 3; k++) {
        const ac = modelos.props_cc0 ? pieza(modelos.props_cc0, "AC_Unit_OutDoor") : pieza(modelos.ciudad_downtown, "Prop_ACUnit");
        ac.scale.setScalar(1.6); ac.position.set(-t.x * 0.25 + k * 1.9, v.alto, t.z * 0.22); ac.rotation.y = Math.PI; extras.push(ac);
      }
      b.userData.extras = extras;
      return { b, t };
    });
  }, [vecinos, modelos, mats.grava, calidad]);

  // Todos los edificios del kit (con sus techos y equipos) se fusionan por material:
  // ~10 edificios × 15 materiales pasan a ~20 draw calls.
  const kitFusionado = useMemo(() => {
    const g = new THREE.Group();
    vecinos.forEach((v, i) => {
      const k = kit[i]; if (!k) return;
      const n = new THREE.Group();
      n.position.set(v.x, 0, v.z); n.rotation.y = v.rot + Math.atan2(-v.x, -v.z);
      n.add(k.b); for (const e of k.b.userData.extras ?? []) n.add(e);
      g.add(n);
    });
    // Están por debajo de la azotea: no proyectan sombra sobre la zona de combate.
    const f = fusionarEstatico(g);
    f.traverse((o) => { o.castShadow = false; });
    return f;
  }, [vecinos, kit]);

  return (
    <>
      <primitive object={kitFusionado} />
      {vecinos.map((v, i) => {
        const k = kit[i];
        if (k) {
          const base = -60, tope = v.alto - k.t.y;
          return (
            <group key={i} position={[v.x, 0, v.z]} rotation-y={v.rot + (Math.atan2(-v.x, -v.z))}>
              <mesh position={[0, (base + tope) / 2, 0]} material={mats.fachadas[v.mat]} geometry={cajaMetrica(k.t.x * 0.98, tope - base, k.t.z * 0.98)} receiveShadow />
            </group>
          );
        }
        const base = -60;
        const altoTotal = v.alto - base;
        return (
          <group key={i} position={[v.x, 0, v.z]} rotation-y={v.rot}>
            <mesh position={[0, base + altoTotal / 2, 0]} material={mats.fachadas[v.mat]} geometry={cajaMetrica(v.ancho, altoTotal, v.prof)} castShadow={v.alto > 0} receiveShadow />
            <mesh position={[0, v.alto + 0.05, 0]} material={mats.grava} geometry={cajaMetrica(v.ancho - 0.6, 0.1, v.prof - 0.6)} receiveShadow />
            <mesh position={[0, v.alto + 0.5, 0]} material={mats.hormigon} geometry={cajaMetrica(v.ancho + 0.2, 1, v.prof + 0.2).translate(0, 0, 0)} >
            </mesh>
            {i === 2 && <primitive object={escalera} position={[0, v.alto - 2, -v.prof / 2 - 0.8]} />}
          </group>
        );
      })}
      {mats.fachadas.map((m, i) => <Instancias key={i} indice={i} total={mats.fachadas.length} material={m} cantidad={CANTIDAD[calidad] ?? 150} acimutSol={acimutSol} />)}
    </>
  );
}

function Instancias({ indice, total, material, cantidad, acimutSol }) {
  const ref = useRef();
  const mat = useMemo(() => {
    const m = material.clone();
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vTecho;")
        .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
          vec4 mP = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 mN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          vec2 uvM = abs(mN.y) > 0.7 ? mP.xz : (abs(mN.x) > abs(mN.z) ? mP.zy : mP.xy);
          vTecho = abs(mN.y) > 0.7 ? 1.0 : 0.0;
          #ifdef USE_MAP
            vMapUv = (mapTransform * vec3(uvM, 1.0)).xy;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv = (normalMapTransform * vec3(uvM, 1.0)).xy;
          #endif
          #ifdef USE_EMISSIVEMAP
            vEmissiveMapUv = (emissiveMapTransform * vec3(uvM, 1.0)).xy;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv = (roughnessMapTransform * vec3(uvM, 1.0)).xy;
          #endif
          #ifdef USE_METALNESSMAP
            vMetalnessMapUv = (metalnessMapTransform * vec3(uvM, 1.0)).xy;
          #endif
          #ifdef USE_AOMAP
            vAoMapUv = (aoMapTransform * vec3(uvM, 1.0)).xy;
          #endif`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vTecho;")
        .replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.09, 0.1), vTecho);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= (1.0 - vTecho);");
    };
    m.customProgramCacheKey = () => "fachada-instanciada";
    return m;
  }, [material]);

  useLayoutEffect(() => {
    const r = crearRng(100 + indice);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let n = 0;
    for (let k = 0; k < cantidad * 3 && n < Math.ceil(cantidad / total); k++) {
      const ang = r() * Math.PI * 2;
      const dist = 90 + r() * 240;
      // Sector del sol más abierto y bajo: el atardecer queda a la vista.
      const sol = Math.cos(ang - acimutSol);
      if (sol > 0.82 && r() < 0.8) continue;
      const ancho = 12 + r() * 18, prof = 12 + r() * 18;
      const alto = (sol > 0.6 ? -10 : 0) + (dist > 180 ? 20 : -10) + r() * (dist > 180 ? 120 : 60);
      const base = -70;
      // Las agujas altas se agrupan en un "midtown" hacia el norte.
      const midtown = Math.cos(ang - 1.2) > 0.6 && dist > 90;
      const h = midtown ? alto * 1.8 + 60 : alto;
      q.setFromEuler(e.set(0, Math.round(r() * 3) * (Math.PI / 2) + (r() - 0.5) * 0.15, 0));
      m4.compose(new THREE.Vector3(Math.sin(ang) * dist, base + (h - base) / 2, Math.cos(ang) * dist), q, new THREE.Vector3(ancho, h - base, prof));
      ref.current.setMatrixAt(n++, m4);
    }
    ref.current.count = n;
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [cantidad, indice, total, acimutSol]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.ceil(cantidad / total)]} material={mat} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}
