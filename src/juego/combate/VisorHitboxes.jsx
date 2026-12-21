import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { hitboxesActivas, hurtbox } from "./colisiones.js";
import { esInvulnerable } from "./impactos.js";

const MAX = 8;

// Vista de depuración (tecla 0): hurtboxes (verde, azul si invulnerable)
// e hitboxes activas (rojo). Lee exactamente los volúmenes que usa la simulación.
export function VisorHitboxes({ juego }) {
  const hurt = useRef([]), hit = useRef([]);
  useFrame(() => {
    const { sim, depuracion } = juego.current;
    const luch = sim?.luchadores ?? [];
    for (let i = 0; i < 2; i++) {
      const m = hurt.current[i];
      const l = luch[i];
      if (!m) continue;
      m.visible = !!(depuracion && l);
      if (!m.visible) continue;
      const c = hurtbox(l);
      const largo = c.yMax - c.yMin;
      m.position.set(l.pos.x, l.pos.y + c.yMin + largo / 2, l.pos.z);
      m.scale.set(c.radio, 1, c.radio);
      m.children[0].scale.set(1, (largo + c.radio * 2) / 2, 1);
      m.children[0].material.color.set(esInvulnerable(l) ? "#4aa3ff" : "#3dff8b");
    }
    const activas = [];
    for (const l of luch) for (const h of hitboxesActivas(l)) activas.push(h);
    for (const p of sim?.proyectiles ?? []) activas.push({ centro: p.pos, radio: p.radio });
    for (let i = 0; i < MAX; i++) {
      const m = hit.current[i];
      if (!m) continue;
      const h = activas[i];
      m.visible = !!(depuracion && h);
      if (m.visible) { m.position.set(h.centro.x, h.centro.y, h.centro.z); m.scale.setScalar(h.radio); }
    }
  });
  return (
    <group renderOrder={20}>
      {[0, 1].map((i) => (
        <group key={i} ref={(o) => (hurt.current[i] = o)} visible={false}>
          <mesh><cylinderGeometry args={[1, 1, 2, 16, 1, true]} /><meshBasicMaterial wireframe transparent opacity={0.6} depthTest={false} /></mesh>
        </group>
      ))}
      {Array.from({ length: MAX }, (_, i) => (
        <mesh key={i} ref={(o) => (hit.current[i] = o)} visible={false}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshBasicMaterial color="#ff3355" wireframe transparent opacity={0.85} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}
