import { useLayoutEffect, useMemo, useRef } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { crearRng } from "../motor/vec.js";
import { texturaFachada, texturaHormigon, texturaVentanas } from "./texturas.js";

const LADO_AZOTEA = 36;

// Azotea en Nueva York al anochecer. Los obstáculos visibles coinciden 1:1 con
// los colisionadores de `datos/escenarios.js`; también bloquean la cámara.
export function AzoteaNY({ escenario, colisionables }) {
  const grupoObstaculos = useRef();
  const hormigon = useMemo(() => {
    const t = texturaHormigon();
    t.repeat.set(LADO_AZOTEA / 6, LADO_AZOTEA / 6);
    return t;
  }, []);

  useLayoutEffect(() => {
    const lista = [];
    grupoObstaculos.current?.traverse((o) => { if (o.isMesh && o.userData.colision) lista.push(o); });
    colisionables.current = lista;
  }, [colisionables]);

  return (
    <>
      <Cielo />
      <fog attach="fog" args={["#2a2440", 38, 190]} />
      <hemisphereLight args={["#8fa8ff", "#3a2a2a", 0.55]} />
      <directionalLight
        position={[-14, 18, -8]} intensity={2.4} color="#ffc48a" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20}
        shadow-camera-near={1} shadow-camera-far={60}
      />
      <directionalLight position={[16, 9, 14]} intensity={0.9} color="#6f8cff" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffb070" position={[-10, 6, -10]} scale={[18, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#6d8dff" position={[12, 8, 10]} scale={[16, 6, 1]} />
        <Lightformer form="circle" intensity={1.2} color="#ffffff" position={[0, 14, 0]} rotation-x={Math.PI / 2} scale={6} />
        <Lightformer form="rect" intensity={0.6} color="#ff5a8a" position={[0, 2, 18]} scale={[30, 2, 1]} />
      </Environment>

      {/* Losa de la azotea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[LADO_AZOTEA, LADO_AZOTEA]} />
        <meshStandardMaterial map={hormigon} roughness={0.92} metalness={0.05} />
      </mesh>
      <mesh position={[0, -20.5, 0]}>
        <boxGeometry args={[LADO_AZOTEA + 0.6, 41, LADO_AZOTEA + 0.6]} />
        <meshStandardMaterial color="#232832" roughness={0.9} />
      </mesh>
      <Parapeto />
      <MarcasArena radio={escenario.radioArena} />

      <group ref={grupoObstaculos}>
        {escenario.obstaculos.map((o) => <Obstaculo key={o.id} o={o} />)}
      </group>

      <Horizonte />
      <Antenas />
    </>
  );
}

function Cielo() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { arriba: { value: new THREE.Color("#0b1030") }, medio: { value: new THREE.Color("#3b2a5e") }, horizonte: { value: new THREE.Color("#ff8a5c") } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: `uniform vec3 arriba; uniform vec3 medio; uniform vec3 horizonte; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = mix(horizonte, medio, smoothstep(-0.02, 0.18, h)); c = mix(c, arriba, smoothstep(0.18, 0.7, h));
      gl_FragColor = vec4(c, 1.0); }`,
  }), []);
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[400, 32, 16]} /></mesh>;
}

function Parapeto() {
  const h = 1.1, e = 0.45, L = LADO_AZOTEA;
  const mat = <meshStandardMaterial color="#5a5f68" roughness={0.85} />;
  return (
    <group>
      {[[0, L / 2, L + e, e], [0, -L / 2, L + e, e], [L / 2, 0, e, L], [-L / 2, 0, e, L]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, h / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />{mat}
        </mesh>
      ))}
    </group>
  );
}

function MarcasArena({ radio }) {
  return (
    <group position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh><ringGeometry args={[radio - 0.25, radio, 96]} /><meshStandardMaterial color="#e0b23a" roughness={0.7} /></mesh>
      <mesh><ringGeometry args={[radio - 0.55, radio - 0.4, 96]} /><meshStandardMaterial color="#e0b23a" roughness={0.7} transparent opacity={0.5} /></mesh>
      <mesh><ringGeometry args={[4.6, 4.8, 64]} /><meshStandardMaterial color="#d7dbe2" roughness={0.75} transparent opacity={0.55} /></mesh>
      <mesh><circleGeometry args={[0.6, 32]} /><meshStandardMaterial color="#d7dbe2" roughness={0.75} transparent opacity={0.35} /></mesh>
    </group>
  );
}

function Obstaculo({ o }) {
  const col = { colision: true };
  if (o.tipo === "tanque") {
    return (
      <group position={[o.x, 0, o.z]}>
        <mesh position={[0, o.h / 2, 0]} castShadow receiveShadow userData={col}>
          <cylinderGeometry args={[o.r, o.r, o.h, 28]} />
          <meshStandardMaterial color="#6b4a33" roughness={0.8} />
        </mesh>
        {[0.25, 0.55, 0.85].map((t) => (
          <mesh key={t} position={[0, o.h * t, 0]}><torusGeometry args={[o.r + 0.02, 0.035, 6, 32]} /><meshStandardMaterial color="#2c2f35" metalness={0.8} roughness={0.4} /></mesh>
        ))}
        <mesh position={[0, o.h + 0.45, 0]} castShadow><coneGeometry args={[o.r * 1.05, 0.9, 28]} /><meshStandardMaterial color="#3a3f47" roughness={0.6} metalness={0.4} /></mesh>
      </group>
    );
  }
  if (o.tipo === "pilar") {
    return (
      <mesh position={[o.x, o.h / 2, o.z]} castShadow receiveShadow userData={col}>
        <cylinderGeometry args={[o.r, o.r * 1.05, o.h, 20]} />
        <meshStandardMaterial color="#7a4b3c" roughness={0.9} />
      </mesh>
    );
  }
  // Caja: equipos de aire acondicionado / claraboya, inscritos en el cilindro de colisión.
  const lado = o.r * 1.41;
  return (
    <group position={[o.x, 0, o.z]}>
      <mesh position={[0, o.h / 2, 0]} castShadow receiveShadow userData={col}>
        <boxGeometry args={[lado, o.h, lado]} />
        <meshStandardMaterial color={o.id === "claraboya" ? "#7fa7c9" : "#8c939d"} roughness={o.id === "claraboya" ? 0.15 : 0.5} metalness={o.id === "claraboya" ? 0.3 : 0.6} transparent={o.id === "claraboya"} opacity={o.id === "claraboya" ? 0.75 : 1} />
      </mesh>
      {o.id !== "claraboya" && (
        <mesh position={[0, o.h + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[lado * 0.36, 24]} /><meshStandardMaterial color="#2a2d33" /></mesh>
      )}
    </group>
  );
}

// Skyline instanciado: un draw call por tipo de fachada.
function Horizonte() {
  const grupos = useMemo(() => {
    const r = crearRng(42);
    const tipos = [0, 1, 2].map((i) => ({ ventanas: texturaVentanas(10 + i), fachada: texturaFachada(20 + i), edificios: [] }));
    for (let k = 0; k < 140; k++) {
      const ang = r() * Math.PI * 2;
      const dist = 50 + r() * 140;
      const ancho = 7 + r() * 12, prof = 7 + r() * 12;
      const alto = -30 + r() * (dist > 110 ? 150 : 75);
      tipos[k % 3].edificios.push({ x: Math.sin(ang) * dist, z: Math.cos(ang) * dist, ancho, prof, alto, rot: r() * 0.3 });
    }
    return tipos;
  }, []);
  return grupos.map((g, i) => <GrupoEdificios key={i} {...g} />);
}

function GrupoEdificios({ ventanas, fachada, edificios }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    edificios.forEach((b, i) => {
      q.setFromEuler(e.set(0, b.rot, 0));
      m.compose(new THREE.Vector3(b.x, b.alto / 2 - 40, b.z), q, new THREE.Vector3(b.ancho, b.alto + 80, b.prof));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [edificios]);
  const mat = useMemo(() => {
    ventanas.repeat.set(1, 4); fachada.repeat.set(1, 4);
    return new THREE.MeshStandardMaterial({ map: fachada, emissiveMap: ventanas, emissive: "#ffffff", emissiveIntensity: 1.1, roughness: 0.75, metalness: 0.2 });
  }, [ventanas, fachada]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, edificios.length]} material={mat}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

function Antenas() {
  return (
    <group position={[11, 0, -11]}>
      <mesh position={[0, 3.5, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 7, 8]} /><meshStandardMaterial color="#9aa1ab" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 7.1, 0]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#ff3b3b" emissive="#ff3b3b" emissiveIntensity={3} /></mesh>
    </group>
  );
}
