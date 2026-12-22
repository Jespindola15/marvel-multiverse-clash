import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { interpolarPos } from "../personajes/interpolacion.js";

// Indicador de lock-on sobre el rival fijado. 0.8: discreto (sin hexágono rojo en el suelo):
// un rombo pequeño y tenue sobre la cabeza que se desvanece tras fijar y reaparece al cambiar.
export function Reticula({ juego }) {
  const g = useRef(), rombo = useRef(), est = useRef({ obj: null, desde: 0 });
  useFrame(({ clock }) => {
    const { sim, alpha } = juego.current;
    const yo = sim?.activo(0);
    const obj = yo && sim.objetivoDe(yo);
    if (!g.current) return;
    g.current.visible = !!(yo?.lockOn && obj && obj.hp > 0 && sim.fase === "combate");
    if (!g.current.visible) return;
    const p = interpolarPos(obj, alpha);
    g.current.position.set(p.x, 0, p.z);
    if (est.current.obj !== obj.id) est.current = { obj: obj.id, desde: clock.elapsedTime };
    const edad = clock.elapsedTime - est.current.desde;
    rombo.current.material.opacity = edad < 1.2 ? 0.9 : 0.35;
    rombo.current.scale.setScalar(edad < 0.25 ? 1.6 - edad * 2.4 : 1);
    rombo.current.position.y = p.y + obj.def.hurtbox.alto + 0.45 + Math.sin(clock.elapsedTime * 4) * 0.06;
    rombo.current.rotation.y = clock.elapsedTime * 2;
  });
  return (
    <group ref={g}>
      <mesh ref={rombo}>
        <octahedronGeometry args={[0.09]} />
        <meshBasicMaterial color="#ff8a96" transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
