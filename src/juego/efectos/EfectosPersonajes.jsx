import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { segmentoTentaculo, puntosSegmento } from "../combate/colisiones.js";
import { interpolarPos } from "../personajes/interpolacion.js";

// Efectos específicos por personaje (0.5). Todo se dibuja leyendo el estado de la
// simulación, así lo que se ve coincide con lo que golpea:
//  - Venom: tentáculos orgánicos (misma cadena de esferas que su hitbox), tentáculo de
//    balanceo hasta el ancla, onda simbionte.
//  - Hulk: ondas sísmicas con polvo, grietas temporales en el suelo, onda sónica, aura gamma.
//  - Magneto: campo magnético (cáscara con fresnel), líneas de fuerza hacia los objetos
//    controlados, marca de zona del definitivo, estelas metálicas.

const MAX_TENT = 14, SEG = 12;
const MAX_ONDAS = 8, MAX_GRIETAS = 8, MAX_ZONAS = 3, MAX_LINEAS = 8;

const COLOR_ONDA = {
  sismica: "#e6d3b0", sismicaGamma: "#7dff6a", sonica: "#dff6ff", simbionte: "#1a1d26", magnetica: "#c792ff", explosion: "#ffb25a",
};

// Textura procedural de grieta (dibujada en un canvas: recurso propio).
function texturaGrieta(semilla = 1) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  let s = semilla;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.translate(128, 128);
  for (let r = 0; r < 9; r++) {
    let x = 0, y = 0, a = (r / 9) * Math.PI * 2 + rnd() * 0.5;
    g.beginPath(); g.moveTo(0, 0);
    for (let i = 0; i < 9; i++) {
      a += (rnd() - 0.5) * 0.9; const l = 8 + rnd() * 10;
      x += Math.cos(a) * l; y += Math.sin(a) * l;
      g.lineTo(x, y);
    }
    g.lineWidth = 5 - r * 0.3; g.strokeStyle = "rgba(15,12,10,0.95)"; g.lineCap = "round"; g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = "rgba(255,240,220,0.25)"; g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const materialCampo = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color("#b67bff") }, uT: { value: 0 }, uFuerza: { value: 0 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uT; uniform float uFuerza; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5);
      float lineas = smoothstep(0.85, 1.0, sin(vP.y * 9.0 - uT * 6.0) * 0.5 + 0.5) * 0.35;
      gl_FragColor = vec4(uColor * (f * 1.4 + lineas), (f * 0.85 + lineas) * uFuerza); }`,
});

export function EfectosPersonajes({ juego }) {
  const tent = useRef(), refs = useRef({ ondas: [], grietas: [], zonas: [], campos: [], lineas: [], auras: [] });
  const recursos = useMemo(() => ({
    segmento: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
    matTent: new THREE.MeshStandardMaterial({ color: "#0b0c12", roughness: 0.22, metalness: 0.35, emissive: "#1d2340", emissiveIntensity: 0.25 }),
    anillo: new THREE.RingGeometry(0.86, 1, 64),
    anilloGrueso: new THREE.RingGeometry(0.6, 1, 64),
    cilindro: new THREE.CylinderGeometry(1, 1, 1, 48, 1, true),
    plano: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    esfera: new THREE.SphereGeometry(1, 32, 20),
    grietas: [1, 7, 13].map((s) => texturaGrieta(s * 977)),
    m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1),
  }), []);
  const estado = useMemo(() => ({ grietas: Array.from({ length: MAX_GRIETAS }, () => ({ vida: 0, max: 1, p: new THREE.Vector3(), escala: 1, rot: 0 })), sig: 0 }), []);

  // API usada por el bucle al procesar eventos.
  juego.current.efectosPersonajes = {
    grieta(p, escala = 2.2) {
      const g = estado.grietas[estado.sig++ % MAX_GRIETAS];
      g.p.set(p.x, 0.03, p.z); g.vida = g.max = 4.5; g.escala = escala; g.rot = Math.random() * Math.PI * 2;
    },
  };

  useFrame(() => {
    const J = juego.current, sim = J.sim;
    if (!sim) return;
    const R = refs.current, { m4, q, v, z } = recursos;
    const t = performance.now() / 1000;
    const dt = J.pausa ? 0 : 1 / 60;

    // ---------------------------------------------------------------- tentáculos
    let n = 0;
    const dibujar = (pts, grosor) => {
      for (let i = 0; i < pts.length - 1 && n < MAX_TENT * SEG; i++) {
        const a = pts[i], b = pts[i + 1];
        v.set(b.x - a.x, b.y - a.y, b.z - a.z);
        const largo = v.length(); if (largo < 1e-4) continue;
        q.setFromUnitVectors(z, v.normalize());
        const r = grosor * (1 - (i / pts.length) * 0.65);
        m4.compose(v.set(a.x, a.y, a.z), q, new THREE.Vector3(r, r, largo * 1.05));
        tent.current.setMatrixAt(n++, m4);
      }
    };
    const conOndulacion = (origen, puntos, fase) => {
      const out = [origen, ...puntos];
      return out.map((p, i) => {
        const k = (i / out.length) * (1 - i / out.length) * 0.5; // ondulación nula en la punta (coincide con la hitbox)
        return { x: p.x + Math.sin(t * 14 + i + fase) * k * 0.3, y: p.y + Math.cos(t * 11 + i * 1.3 + fase) * k * 0.3, z: p.z + Math.sin(t * 9 + i * 0.7 + fase) * k * 0.3 };
      });
    };
    for (const l of sim.luchadores) {
      const a = l.ataque;
      if (l.estado === "ataque" && a) a.golpes.forEach((g, gi) => {
        if (!g.segmento) return;
        const inicio = g.desde - (g.segmento.crecer ?? 4);
        if (l.f < inicio || l.f > g.hasta + (g.segmento.retraer ?? 6)) return;
        const seg = segmentoTentaculo(l, g);
        if (seg.largo < 0.05) return;
        const pts = puntosSegmento({ ...seg, radio: Math.max(seg.radio, seg.largo / SEG) });
        dibujar(conOndulacion(seg.origen, pts, gi * 2.1), g.radio * 0.55);
      });
      // Presa: tentáculo hasta la víctima sujeta.
      if (l.agarrando && l.def.id === "venom") {
        const vct = sim.luchador(l.agarrando);
        if (vct) {
          const o = { x: l.pos.x + Math.sin(l.yaw) * 0.4, y: l.pos.y + l.def.hurtbox.alto * 0.62, z: l.pos.z + Math.cos(l.yaw) * 0.4 };
          const d = { x: vct.pos.x, y: vct.pos.y + vct.def.hurtbox.alto * 0.5, z: vct.pos.z };
          const pts = Array.from({ length: 8 }, (_, i) => ({ x: o.x + (d.x - o.x) * (i + 1) / 8, y: o.y + (d.y - o.y) * (i + 1) / 8 + Math.sin(((i + 1) / 8) * Math.PI) * 0.4, z: o.z + (d.z - o.z) * (i + 1) / 8 }));
          dibujar(conOndulacion(o, pts, 5), 0.2);
        }
      }
      // Balanceo: tentáculo desde la mano hasta el ancla.
      if (l.estado === "balanceo" && l.ancla) {
        const p = interpolarPos(l, J.alpha);
        const o = { x: p.x, y: p.y + l.def.hurtbox.alto * 0.85, z: p.z };
        const pts = Array.from({ length: 9 }, (_, i) => ({ x: o.x + (l.ancla.x - o.x) * (i + 1) / 9, y: o.y + (l.ancla.y - o.y) * (i + 1) / 9, z: o.z + (l.ancla.z - o.z) * (i + 1) / 9 }));
        dibujar(conOndulacion(o, pts, 9), 0.13);
      }
    }
    for (let i = n; i < MAX_TENT * SEG; i++) { m4.makeScale(0, 0, 0); tent.current.setMatrixAt(i, m4); }
    tent.current.instanceMatrix.needsUpdate = true;
    tent.current.count = MAX_TENT * SEG;

    // ---------------------------------------------------------------- ondas
    for (let i = 0; i < MAX_ONDAS; i++) {
      const o = sim.ondas[i], m = R.ondas[i];
      if (!m) continue;
      m.visible = !!o;
      if (!o) continue;
      const k = o.radio / o.radioMax;
      const col = COLOR_ONDA[o.clase] ?? "#ffffff";
      m.position.set(o.centro.x, o.centro.y + 0.05, o.centro.z);
      m.scale.setScalar(Math.max(0.1, o.radio));
      m.material.color.set(col);
      m.material.opacity = (1 - k) * (o.clase === "simbionte" ? 0.9 : 0.75);
      m.material.blending = o.clase === "simbionte" ? THREE.NormalBlending : THREE.AdditiveBlending;
      // Onda sónica/cono: muro vertical traslúcido en lugar de anillo plano.
      const muro = m.children[0];
      muro.visible = o.clase === "sonica" || o.clase === "magnetica" || o.clase === "sismicaGamma";
      muro.scale.set(1, o.alto * 0.7 * (1 - k * 0.5), 1);
      muro.material.color.set(col); muro.material.opacity = (1 - k) * 0.35;
    }
    // ---------------------------------------------------------------- grietas
    estado.grietas.forEach((g, i) => {
      const m = R.grietas[i]; if (!m) return;
      g.vida -= dt; m.visible = g.vida > 0; if (!m.visible) return;
      m.position.copy(g.p); m.rotation.y = g.rot; m.scale.setScalar(g.escala * Math.min(1, (g.max - g.vida) * 12));
      m.material.opacity = Math.min(1, g.vida / 1.2) * 0.9;
    });
    // ---------------------------------------------------------------- zonas (definitivo de Magneto)
    for (let i = 0; i < MAX_ZONAS; i++) {
      const zn = sim.zonas[i], m = R.zonas[i]; if (!m) continue;
      m.visible = !!zn; if (!zn) continue;
      m.position.set(zn.pos.x, 0.06, zn.pos.z);
      const pulso = 0.85 + Math.sin(t * 10) * 0.15;
      m.scale.setScalar(zn.radio * pulso);
      m.material.opacity = 0.35 + 0.4 * (1 - zn.restante / 120);
    }
    // ---------------------------------------------------------------- campos, auras y líneas
    let iCampo = 0, iLinea = 0;
    for (const l of sim.luchadores) {
      const p = interpolarPos(l, J.alpha);
      if (l.efectos?.campo > 0 && iCampo < 2) {
        const m = R.campos[iCampo++];
        m.visible = true; m.position.set(p.x, p.y + 1.1, p.z);
        m.scale.setScalar(2.6 + Math.sin(t * 5) * 0.05);
        m.material.uniforms.uT.value = t; m.material.uniforms.uFuerza.value = Math.min(1, l.efectos.campo / 30);
      }
      for (const o of sim.objetos) {
        if (o.estado !== "controlado" || o.controlador !== l.id || iLinea >= MAX_LINEAS) continue;
        const ln = R.lineas[iLinea++];
        const attr = ln.geometry.attributes.position;
        const mano = { x: p.x + Math.sin(l.yaw) * 0.6, y: p.y + l.def.hurtbox.alto * 0.7, z: p.z + Math.cos(l.yaw) * 0.6 };
        for (let s = 0; s <= 10; s++) {
          const u = s / 10, j = Math.sin(t * 30 + s * 2.3) * 0.08 * Math.sin(u * Math.PI);
          attr.setXYZ(s, mano.x + (o.pos.x - mano.x) * u + j, mano.y + (o.pos.y - mano.y) * u + Math.sin(u * Math.PI) * 0.4 + j, mano.z + (o.pos.z - mano.z) * u - j);
        }
        attr.needsUpdate = true; ln.geometry.computeBoundingSphere(); ln.visible = true;
        ln.material.opacity = 0.45 + Math.sin(t * 20) * 0.2;
      }
    }
    for (let i = iCampo; i < 2; i++) if (R.campos[i]) R.campos[i].visible = false;
    for (let i = iLinea; i < MAX_LINEAS; i++) if (R.lineas[i]) R.lineas[i].visible = false;
  });

  const aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };
  return (
    <group>
      <instancedMesh ref={tent} args={[recursos.segmento, recursos.matTent, MAX_TENT * SEG]} frustumCulled={false} castShadow />
      {Array.from({ length: MAX_ONDAS }, (_, i) => (
        <mesh key={`o${i}`} ref={(m) => (refs.current.ondas[i] = m)} geometry={recursos.anilloGrueso} rotation-x={-Math.PI / 2} visible={false}>
          <meshBasicMaterial {...aditivo} side={THREE.DoubleSide} />
          <mesh geometry={recursos.cilindro} rotation-x={Math.PI / 2} position={[0, 0, -0.5]}>
            <meshBasicMaterial {...aditivo} side={THREE.DoubleSide} opacity={0.3} />
          </mesh>
        </mesh>
      ))}
      {Array.from({ length: MAX_GRIETAS }, (_, i) => (
        <mesh key={`g${i}`} ref={(m) => (refs.current.grietas[i] = m)} geometry={recursos.plano} visible={false} renderOrder={2}>
          <meshBasicMaterial map={recursos.grietas[i % 3]} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {Array.from({ length: MAX_ZONAS }, (_, i) => (
        <mesh key={`z${i}`} ref={(m) => (refs.current.zonas[i] = m)} geometry={recursos.anillo} rotation-x={-Math.PI / 2} visible={false}>
          <meshBasicMaterial color="#d46bff" {...aditivo} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <mesh key={`c${i}`} ref={(m) => (refs.current.campos[i] = m)} geometry={recursos.esfera} material={materialCampo()} visible={false} />
      ))}
      {Array.from({ length: MAX_LINEAS }, (_, i) => (
        <line key={`l${i}`} ref={(o) => (refs.current.lineas[i] = o)} visible={false} frustumCulled={false}>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(33), 3]} /></bufferGeometry>
          <lineBasicMaterial color="#d6a8ff" transparent opacity={0.6} toneMapped={false} />
        </line>
      ))}
    </group>
  );
}
