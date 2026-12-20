import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGameStore } from "../store/gameStore";

export function Combatant({ kind, position, color, accent, isPlayer = false }) {
  const group = useRef();
  const body = useRef();
  const attack = useRef(0);
  const keys = useRef({});
  const damageEnemy = useGameStore((s) => s.damageEnemy);
  const damagePlayer = useGameStore((s) => s.damagePlayer);
  const useSpecial = useGameStore((s) => s.useSpecial);
  const enemyHp = useGameStore((s) => s.enemyHp);
  const playerHp = useGameStore((s) => s.playerHp);

  useEffect(() => {
    if (!isPlayer) return;
    const down = (e) => {
      keys.current[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyJ" || e.code === "KeyK") {
        attack.current = e.code === "KeyJ" ? 0.22 : 0.45;
        if (Math.abs(group.current.position.x - 2.5) < 3.1 && playerHp > 0 && enemyHp > 0) {
          if (e.code === "KeyK") {
            if (useSpecial()) damageEnemy(22);
          } else damageEnemy(9);
        }
      }
    };
    const up = (e) => { keys.current[e.code] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [isPlayer, damageEnemy, useSpecial, enemyHp, playerHp]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const g = group.current;
    if (isPlayer) {
      const k = keys.current;
      const speed = 5.2 * delta;
      if (k.KeyA || k.ArrowLeft) g.position.x -= speed;
      if (k.KeyD || k.ArrowRight) g.position.x += speed;
      if (k.KeyW || k.ArrowUp) g.position.z -= speed;
      if (k.KeyS || k.ArrowDown) g.position.z += speed;
      g.position.x = Math.max(-7, Math.min(7, g.position.x));
      g.position.z = Math.max(-4, Math.min(4, g.position.z));
      g.rotation.y = Math.atan2(2.5 - g.position.x, 0.1);
    } else {
      const targetX = 2.5;
      const dist = targetX - g.position.x;
      if (Math.abs(dist) > 1.65) g.position.x += Math.sign(dist) * Math.min(Math.abs(dist), delta * 1.7);
      g.rotation.y = Math.PI;
      if (Math.abs(dist) <= 1.9 && Math.random() < delta * 0.55 && playerHp > 0 && enemyHp > 0) {
        damagePlayer(4);
      }
    }
    if (attack.current > 0) {
      attack.current -= delta;
      if (body.current) body.current.scale.z = 1 + Math.sin((attack.current / 0.45) * Math.PI) * 0.24;
    } else if (body.current) body.current.scale.z = 1;
    if (body.current) body.current.position.y = 1.15 + Math.sin(performance.now() * 0.002 + (isPlayer ? 0 : 1)) * 0.035;
  });

  return (
    <group ref={group} position={position}>
      {/* Temporary greybox character rig: replace with licensed/owned GLB model and animation set. */}
      <group ref={body}>
        <mesh castShadow position={[0, 1.15, 0]}>
          <capsuleGeometry args={[0.43, 0.95, 8, 16]} />
          <meshStandardMaterial color={color} roughness={0.42} metalness={0.16} />
        </mesh>
        <mesh castShadow position={[0, 2.0, 0]}>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.25} />
        </mesh>
        <mesh castShadow position={[0, 1.05, 0.43]}>
          <boxGeometry args={[0.48, 0.16, 0.12]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.18} />
        </mesh>
      </group>
      <pointLight position={[0, 2.1, 0.5]} color={accent} intensity={1.2} distance={3} />
    </group>
  );
}