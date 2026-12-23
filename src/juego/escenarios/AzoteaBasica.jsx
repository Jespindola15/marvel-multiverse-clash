import { Component, useLayoutEffect, useRef } from "react";
import { esCaja } from "../fisicas/fisica.js";

// Versión de respaldo de la azotea (sin texturas ni modelos externos) con los mismos
// colisionadores. Se usa solo si los recursos del escenario no se pueden cargar.
export function AzoteaBasica({ escenario, colisionables }) {
  const g = useRef();
  useLayoutEffect(() => { const l = []; g.current?.traverse((o) => { if (o.isMesh && o.userData.colision) l.push(o); }); colisionables.current = l; }, [colisionables]);
  const L = escenario.ladoAzotea;
  return (
    <group ref={g}>
      <color attach="background" args={["#e9a777"]} />
      <hemisphereLight args={["#bcd3ff", "#6a5560", 1.2]} />
      <directionalLight position={[-20, 25, -10]} intensity={2.5} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
      {!escenario.limite && <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[L, L]} /><meshStandardMaterial color="#8b8d92" /></mesh>}
      {escenario.obstaculos.map((o) => (
        <mesh key={o.id} position={[o.x, (Math.max(o.base ?? 0, -46) + o.h) / 2, o.z]} castShadow receiveShadow userData={{ colision: true }}>
          {esCaja(o) ? <boxGeometry args={[o.ancho, o.h - Math.max(o.base ?? 0, -46), o.prof]} /> : <cylinderGeometry args={[o.r, o.r, o.h - Math.max(o.base ?? 0, -46), 24]} />}
          <meshStandardMaterial color="#9a6a52" />
        </mesh>
      ))}
    </group>
  );
}

export class RespaldoEscenario extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(e) { console.warn("[escenario] recursos no disponibles, se usa la azotea básica:", e?.message ?? e); }
  render() { return this.state.fallo ? this.props.respaldo : this.props.children; }
}
