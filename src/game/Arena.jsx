import { Grid, Environment, ContactShadows } from "@react-three/drei";
import { Combatant } from "./Combatant.jsx";

export default function Arena() {
  return (
    <>
      <color attach="background" args={["#080d18"]} />
      <fog attach="fog" args={["#080d18", 13, 28]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 10, 4]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[-6, 4, -3]} color="#4c8dff" intensity={25} distance={18} />
      <pointLight position={[7, 3, 2]} color="#ff4d6d" intensity={18} distance={14} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 16]} />
        <meshStandardMaterial color="#111a2a" metalness={0.28} roughness={0.7} />
      </mesh>
      <Grid position={[0, 0.015, 0]} args={[24, 16]} cellSize={1} cellThickness={0.7} cellColor="#263c5c" sectionSize={4} sectionThickness={1.2} sectionColor="#426a9d" fadeDistance={22} />
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-10 + i * 2.8, 2.2, -6.4]} castShadow>
          <boxGeometry args={[0.55, 4.4 + (i % 3) * 1.1, 0.55]} />
          <meshStandardMaterial color="#17263d" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}
      <Combatant kind="spider-man" position={[-2.5, 0, 0]} color="#b51f35" accent="#1b4f91" isPlayer />
      <Combatant kind="iron-man" position={[2.5, 0, 0]} color="#a52b25" accent="#e6b84a" />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.42} scale={20} blur={2.5} far={5} />
      <Environment preset="city" />
    </>
  );
}