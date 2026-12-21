import { Suspense, useCallback, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigProcedural } from "./RigProcedural.jsx";
import { PersonajeGLB } from "../animaciones/PersonajeGLB.jsx";
import { interpolarPos, interpolarYaw } from "./interpolacion.js";

// Contenedor de render de un luchador: posición/orientación interpoladas,
// temblor de hitstop y elección GLB ↔ rig procedural.
export function VistaLuchador({ juego, id, def, color }) {
  const grupo = useRef();
  const obtener = useCallback(() => juego.current.sim?.luchador(id), [juego, id]);

  useFrame(() => {
    const l = obtener();
    const g = grupo.current;
    if (!l || !g) return;
    const p = interpolarPos(l, juego.current.alpha);
    let ox = 0, oz = 0;
    if (l.hitstop > 0 && (l.estado === "golpeado" || l.estado === "lanzado" || l.estado === "bloqueoStun")) {
      ox = (Math.random() - 0.5) * 0.08; oz = (Math.random() - 0.5) * 0.08;
    }
    g.position.set(p.x + ox, p.y, p.z + oz);
    g.rotation.y = interpolarYaw(l, juego.current.alpha);
  });

  const procedural = <RigProcedural def={def} obtener={obtener} color={color} />;
  return (
    <group ref={grupo}>
      {def.modelo?.url ? (
        <Suspense fallback={procedural}><PersonajeGLB def={def} obtener={obtener} /></Suspense>
      ) : procedural}
    </group>
  );
}
