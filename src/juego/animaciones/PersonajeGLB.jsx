import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { ControladorAnimacion } from "./ControladorAnimacion.js";
import { aplicarEstilo } from "./estiloComic.js";
import { useHud } from "../../store/gameStore.js";

// Personaje definitivo (GLB con esqueleto). La simulación manda: el controlador
// solo elige y escala clips; la posición/orientación vienen de VistaLuchador.
export function PersonajeGLB({ def, obtener }) {
  const gltf = useGLTF(def.modelo.url);
  const escena = useMemo(() => {
    const c = clonarEsqueleto(gltf.scene);
    c.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      // Materiales propios por instancia (los efectos de estado los modifican: coraza, furia).
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      for (const m of [o.material].flat()) { m.userData.emisivo0 = m.emissive?.clone(); m.userData.intensidad0 = m.emissiveIntensity ?? 1; }
    });
    return c;
  }, [gltf.scene]);
  const ctrl = useMemo(() => {
    const c = new ControladorAnimacion(escena, gltf.animations, def.modelo.animaciones);
    c.prepararHuesos(escena);
    return c;
  }, [escena, gltf.animations, def]);
  const estilo = useHud((s) => s.config?.estiloComic ?? false);

  useEffect(() => { aplicarEstilo(escena, estilo); }, [escena, estilo]);
  useEffect(() => {
    // Gancho de depuración/pruebas: controlador accesible por id de luchador.
    const reg = (window.__mmcAnim ??= {});
    reg[def.id] = ctrl;
    return () => { ctrl.detener(); if (reg[def.id] === ctrl) delete reg[def.id]; };
  }, [ctrl, def.id]);
  useEffect(() => {
    const t = setTimeout(() => { if (ctrl.faltantes.size) console.warn(`[${def.id}] clips no encontrados:`, [...ctrl.faltantes]); }, 3000);
    return () => clearTimeout(t);
  }, [ctrl, def.id]);

  useFrame((_, dt) => {
    const l = obtener();
    if (!l) return;
    ctrl.seguir(l);
    ctrl.actualizar(Math.min(dt, 0.05), l.hitstop > 0);
    ctrl.capaReaccion(l);
    efectoMaterial(escena, l);
    if ((ctrl.cuadro = (ctrl.cuadro ?? 0) + 1) % 10 === 0) ctrl.validar(l);
  });

  return <primitive object={escena} scale={def.modelo.escala ?? 1} rotation={[0, def.modelo.rotacionY ?? 0, 0]} />;
}

// Efectos de estado sobre los materiales: coraza simbionte (brillo frío pulsante),
// furia gamma (resplandor verde), campo/efectos sin cambio. Vuelve al original al terminar.
const C_CORAZA = new THREE.Color("#5f7bd8"), C_FURIA = new THREE.Color("#3cff4f");
function efectoMaterial(escena, l) {
  const coraza = l.efectos?.coraza > 0, furia = l.efectos?.furiaGamma > 0;
  const activo = coraza || furia;
  if (!activo && !escena.userData.efectoActivo) return;
  escena.userData.efectoActivo = activo;
  const t = performance.now() / 1000;
  const k = activo ? (coraza ? 0.35 + Math.sin(t * 6) * 0.15 : 0.45 + Math.sin(t * 9) * 0.25) : 0;
  escena.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (!m.emissive) continue;
      if (!activo) { if (m.userData.emisivo0) m.emissive.copy(m.userData.emisivo0); m.emissiveIntensity = m.userData.intensidad0; continue; }
      m.emissive.copy(coraza ? C_CORAZA : C_FURIA);
      m.emissiveIntensity = k;
    }
  });
}
