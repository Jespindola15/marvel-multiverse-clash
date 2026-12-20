import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { interpolarPos } from "../personajes/interpolacion.js";

// Indicador de lock-on sobre el rival fijado.
export function Reticula({ juego }) {
  const g = useRef(), anillo = useRef(), rombo = useRef();
  useFrame(({ clock }) => {
    const { sim, alpha } = juego.current;
    const yo = sim?.luchadores.find((l) => l.equipo === 0);
    const obj = yo && sim.objetivoDe(yo);
    if (!g.current) return;
    g.current.visible = !!(yo?.lockOn && obj && obj.hp > 0 && sim.fase === "combate");
    if (!g.current.visible) return;
    const p = interpolarPos(obj, alpha);
    g.current.position.set(p.x, 0, p.z);
    anillo.current.rotation.z = clock.elapsedTime * 1.4;
    rombo.current.position.y = p.y + obj.def.hurtbox.alto + 0.45 + Math.sin(clock.elapsedTime * 4) * 0.06;
    rombo.current.rotation.y = clock.elapsedTime * 2;
  });
  return (
    <group ref={g}>
      <mesh ref={anillo} rotation-x={-Math.PI / 2} position-y={0.035}>
        <ringGeometry args={[0.72, 0.8, 6, 1]} />
        <meshBasicMaterial color="#ff5b6e" transparent opacity={0.85} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={rombo}>
        <octahedronGeometry args={[0.13]} />
        <meshBasicMaterial color="#ff5b6e" toneMapped={false} />
      </mesh>
    </group>
  );
}
