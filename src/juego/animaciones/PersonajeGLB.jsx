import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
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
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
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
    if ((ctrl.cuadro = (ctrl.cuadro ?? 0) + 1) % 10 === 0) ctrl.validar(l);
  });

  return <primitive object={escena} scale={def.modelo.escala ?? 1} rotation={[0, def.modelo.rotacionY ?? 0, 0]} />;
}
