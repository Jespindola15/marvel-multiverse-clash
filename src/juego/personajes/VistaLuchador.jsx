import { Component, Suspense, useCallback, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigProcedural } from "./RigProcedural.jsx";
import { PersonajeGLB } from "../animaciones/PersonajeGLB.jsx";
import { interpolarPos, interpolarYaw } from "./interpolacion.js";

// Si el GLB no está disponible (404, error de red), se usa el rig procedural:
// el personaje sigue siendo jugable con su moveset completo.
class RespaldoModelo extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(e) { console.warn("[modelo] no disponible, se usa el rig temporal:", e?.message ?? e); }
  render() { return this.state.fallo ? this.props.respaldo : this.props.children; }
}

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
      {def.modelo?.url && import.meta.env?.VITE_FORMATO_RECURSOS !== "web" ? (
        <RespaldoModelo key={def.modelo.url} respaldo={procedural}><Suspense fallback={procedural}><PersonajeGLB def={def} obtener={obtener} /></Suspense></RespaldoModelo>
      ) : procedural}
    </group>
  );
}
