import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TIPOS_PROYECTIL_PODERES } from "../poderes/render/RenderPoderes.jsx";
import { interpolarPos } from "../personajes/interpolacion.js";

const MAX_CHISPAS = 220;
const MAX_ESTALLIDOS = 10;
const MAX_ANILLOS = 10;
const MAX_POLVO = 40;
const MAX_PROYECTILES = 16;

const COLOR_PROYECTIL = { telaraña: "#f4f8ff", repulsor: "#8fe9ff", haz: "#ffd89a", simbionte: "#b9c4ff", metal: "#cfd6e2", metalPesado: "#d6a8ff" };
const CON_LINEA = new Set(["telaraña", "simbionte"]);

function estrella(puntas = 10, rExt = 1, rInt = 0.48) {
  const s = new THREE.Shape();
  for (let i = 0; i <= puntas * 2; i++) {
    const r = i % 2 === 0 ? rExt * (0.82 + ((i * 37) % 7) / 30) : rInt;
    const a = (i / (puntas * 2)) * Math.PI * 2;
    i === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

// Sistema de efectos con pools fijos (sin crear objetos en caliente):
// chispas, estallidos de cómic (impact frames), ondas, polvo y proyectiles.
export function Efectos({ juego }) {
  const { camera } = useThree();
  const chispas = useRef();
  const luz = useRef();
  const estado = useMemo(() => ({
    chispas: Array.from({ length: MAX_CHISPAS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), vida: 0, max: 1, color: new THREE.Color() })),
    estallidos: Array.from({ length: MAX_ESTALLIDOS }, () => ({ vida: 0, max: 1, escala: 1, p: new THREE.Vector3(), rot: 0 })),
    anillos: Array.from({ length: MAX_ANILLOS }, () => ({ vida: 0, max: 1, escala: 1, p: new THREE.Vector3(), suelo: true, color: new THREE.Color() })),
    polvo: Array.from({ length: MAX_POLVO }, () => ({ vida: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), escala: 1 })),
    sigChispa: 0, sigEstallido: 0, sigAnillo: 0, sigPolvo: 0, luz: 0,
  }), []);

  const geo = useMemo(() => ({
    estrella: estrella(), estrellaBorde: estrella(10, 1.15, 0.58),
    anillo: new THREE.RingGeometry(0.75, 1, 48), polvo: new THREE.SphereGeometry(1, 10, 8),
    nucleo: new THREE.SphereGeometry(1, 16, 12), estela: new THREE.CylinderGeometry(0.55, 0.05, 1, 12, 1, true),
    chispa: new THREE.BoxGeometry(0.03, 0.03, 0.32),
  }), []);
  const refs = useRef({ estallidos: [], bordes: [], anillos: [], polvo: [], nucleos: [], estelas: [], lineas: [] });

  // Disparadores públicos que usa el bucle al drenar eventos de la simulación.
  juego.current.efectos = {
    impacto(p, { fuerte, bloqueo, parry, color, ligero }) {
      const n = ligero ? 0 : parry ? 30 : bloqueo ? 10 : fuerte ? 34 : 18;
      for (let i = 0; i < n; i++) {
        const c = estado.chispas[estado.sigChispa++ % MAX_CHISPAS];
        c.p.set(p.x, p.y, p.z);
        c.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(4 + Math.random() * (fuerte ? 12 : 7));
        c.vida = c.max = 0.18 + Math.random() * 0.25;
        c.color.set(parry ? "#7ff7ff" : bloqueo ? "#9fc3ff" : color ?? "#ffe08a");
      }
      if (!bloqueo) {
        const e = estado.estallidos[estado.sigEstallido++ % MAX_ESTALLIDOS];
        e.p.set(p.x, p.y, p.z); e.vida = e.max = fuerte ? 0.22 : 0.14; e.escala = fuerte ? 1.05 : 0.6; e.rot = Math.random() * Math.PI;
      }
      if (fuerte || parry) this.anillo(p, { suelo: false, color: parry ? "#7ff7ff" : "#ffffff", escala: parry ? 2.4 : 2 });
      estado.luz = fuerte ? 1 : 0.6;
      luz.current?.position.set(p.x, p.y, p.z);
      luz.current?.color.set(parry ? "#7ff7ff" : bloqueo ? "#9fc3ff" : "#ffcf80");
    },
    anillo(p, { suelo = true, color = "#ffffff", escala = 2.2 } = {}) {
      const a = estado.anillos[estado.sigAnillo++ % MAX_ANILLOS];
      a.p.set(p.x, suelo ? (p.y ?? 0) + 0.04 : p.y, p.z); a.vida = a.max = 0.35; a.escala = escala; a.suelo = suelo; a.color.set(color);
    },
    polvo(p, cantidad = 6, fuerza = 2) {
      for (let i = 0; i < cantidad; i++) {
        const d = estado.polvo[estado.sigPolvo++ % MAX_POLVO];
        const a = Math.random() * Math.PI * 2;
        d.p.set(p.x, p.y + 0.1, p.z); d.v.set(Math.cos(a) * fuerza, 0.4 + Math.random() * 0.6, Math.sin(a) * fuerza);
        d.vida = d.max = 0.45 + Math.random() * 0.3; d.escala = 0.18 + Math.random() * 0.15;
      }
    },
  };

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const eje = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const escalaV = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dtReal) => {
    const dt = juego.current.pausa ? 0 : Math.min(dtReal, 0.05);
    const R = refs.current;
    // Chispas (instanciadas, orientadas según su velocidad).
    const inst = chispas.current;
    if (inst) {
      estado.chispas.forEach((c, i) => {
        if (c.vida > 0) {
          c.vida -= dt;
          c.v.y -= 14 * dt;
          c.p.addScaledVector(c.v, dt);
          const t = Math.max(0, c.vida / c.max);
          q.setFromUnitVectors(eje, v.copy(c.v).normalize());
          m4.compose(c.p, q, escalaV.set(t, t, 0.4 + t));
          inst.setColorAt(i, c.color);
        } else m4.makeScale(0, 0, 0);
        inst.setMatrixAt(i, m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
    estado.estallidos.forEach((e, i) => {
      const m = R.estallidos[i], b = R.bordes[i];
      if (!m) return;
      e.vida -= dt;
      const vis = e.vida > 0;
      m.visible = b.visible = vis;
      if (!vis) return;
      const t = 1 - e.vida / e.max;
      const s = e.escala * (0.6 + t * 0.7);
      for (const o of [m, b]) { o.position.copy(e.p); o.quaternion.copy(camera.quaternion); o.rotateZ(e.rot); o.scale.setScalar(s); }
      b.position.addScaledVector(v.set(0, 0, -1).applyQuaternion(camera.quaternion), 0.02);
      m.material.opacity = b.material.opacity = 1 - t * t;
    });
    estado.anillos.forEach((a, i) => {
      const m = R.anillos[i];
      if (!m) return;
      a.vida -= dt;
      m.visible = a.vida > 0;
      if (!m.visible) return;
      const t = 1 - a.vida / a.max;
      m.position.copy(a.p);
      if (a.suelo) m.rotation.set(-Math.PI / 2, 0, 0); else m.quaternion.copy(camera.quaternion);
      m.scale.setScalar(0.2 + t * a.escala);
      m.material.opacity = (1 - t) * 0.9;
      m.material.color.copy(a.color);
    });
    estado.polvo.forEach((d, i) => {
      const m = R.polvo[i];
      if (!m) return;
      d.vida -= dt;
      m.visible = d.vida > 0;
      if (!m.visible) return;
      d.p.addScaledVector(d.v, dt); d.v.multiplyScalar(1 - dt * 3);
      const t = 1 - d.vida / d.max;
      m.position.copy(d.p); m.scale.setScalar(d.escala * (1 + t * 2));
      m.material.opacity = (1 - t) * 0.35;
    });
    estado.luz = Math.max(0, estado.luz - dt * 8);
    if (luz.current) luz.current.intensity = estado.luz * 60;

    // Proyectiles: núcleo brillante + estela orientada + línea al lanzador (telaraña).
    const sim = juego.current.sim;
    const alpha = juego.current.alpha;
    // Los proyectiles propios de los personajes 0.6 los dibuja la etapa de poderes.
    const generales = sim ? sim.proyectiles.filter((x) => !TIPOS_PROYECTIL_PODERES.has(x.tipo)) : [];
    for (let i = 0; i < MAX_PROYECTILES; i++) {
      const p = generales[i];
      const n = R.nucleos[i], e = R.estelas[i], ln = R.lineas[i];
      if (!n) continue;
      n.visible = e.visible = ln.visible = !!p;
      if (!p) continue;
      const pos = interpolarPos(p, alpha);
      const r = p.radio * (p.tipo === "haz" ? 1.1 : 0.7);
      const col = COLOR_PROYECTIL[p.tipo] ?? "#ffffff";
      n.position.set(pos.x, pos.y, pos.z); n.scale.setScalar(r); n.material.color.set(col);
      const vel = v.set(p.vel.x, p.vel.y, p.vel.z);
      const largo = Math.min(p.tipo === "haz" ? 7 : 2.4, Math.hypot(pos.x - p.origen.x, pos.y - p.origen.y, pos.z - p.origen.z));
      e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vel.clone().normalize().negate());
      e.position.set(pos.x, pos.y, pos.z).addScaledVector(vel.normalize(), -largo / 2);
      e.scale.set(r * 1.4, largo, r * 1.4); e.material.color.set(col);
      if (CON_LINEA.has(p.tipo)) {
        const duenio = sim.luchador(p.duenio);
        if (duenio) {
          const d = interpolarPos(duenio, alpha);
          const attr = ln.geometry.attributes.position;
          attr.setXYZ(0, d.x + Math.sin(duenio.yaw) * 0.5, d.y + 1.35, d.z + Math.cos(duenio.yaw) * 0.5);
          attr.setXYZ(1, pos.x, pos.y, pos.z);
          attr.needsUpdate = true;
          ln.geometry.computeBoundingSphere();
        }
      } else ln.visible = false;
    }
  });

  const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false };
  return (
    <group>
      <pointLight ref={luz} intensity={0} distance={9} decay={2} />
      <instancedMesh ref={chispas} args={[geo.chispa, undefined, MAX_CHISPAS]} frustumCulled={false}>
        <meshBasicMaterial {...add} />
      </instancedMesh>
      {Array.from({ length: MAX_ESTALLIDOS }, (_, i) => (
        <group key={i}>
          <mesh ref={(o) => (refs.current.bordes[i] = o)} geometry={geo.estrellaBorde} visible={false} renderOrder={10}>
            <meshBasicMaterial color="#111" transparent depthWrite={false} depthTest={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={(o) => (refs.current.estallidos[i] = o)} geometry={geo.estrella} visible={false} renderOrder={11}>
            <meshBasicMaterial color="#fff6c8" transparent depthWrite={false} depthTest={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: MAX_ANILLOS }, (_, i) => (
        <mesh key={i} ref={(o) => (refs.current.anillos[i] = o)} geometry={geo.anillo} visible={false}>
          <meshBasicMaterial {...add} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {Array.from({ length: MAX_POLVO }, (_, i) => (
        <mesh key={i} ref={(o) => (refs.current.polvo[i] = o)} geometry={geo.polvo} visible={false}>
          <meshBasicMaterial color="#b9b2a8" transparent depthWrite={false} />
        </mesh>
      ))}
      {Array.from({ length: MAX_PROYECTILES }, (_, i) => (
        <group key={i}>
          <mesh ref={(o) => (refs.current.nucleos[i] = o)} geometry={geo.nucleo} visible={false}><meshBasicMaterial {...add} /></mesh>
          <mesh ref={(o) => (refs.current.estelas[i] = o)} geometry={geo.estela} visible={false}><meshBasicMaterial {...add} opacity={0.55} side={THREE.DoubleSide} /></mesh>
          <line ref={(o) => (refs.current.lineas[i] = o)} visible={false} frustumCulled={false}>
            <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(6), 3]} /></bufferGeometry>
            <lineBasicMaterial color="#eef4ff" transparent opacity={0.85} />
          </line>
        </group>
      ))}
    </group>
  );
}
