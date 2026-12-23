import { use, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { crearRng } from "../motor/vec.js";
import { esCaja } from "../fisicas/fisica.js";
import { FORMATO, cajaMetrica, cargadorKTX2, cilindroMetrico, materialPBR, pieza, cargarModeloEscenario, fusionarEstatico } from "./recursos.js";
import { Horizonte } from "./Horizonte.jsx";

// Azotea de Nueva York al atardecer, construida con recursos CC0 reales
// (Poly Haven / ambientCG): HDRI, materiales PBR con mapas de normales y ARM,
// y modelos de equipos de azotea. Las mallas visuales están separadas de los
// colisionadores: la cámara choca contra volúmenes invisibles generados desde
// `datos/escenarios.js`, igual que la simulación.

const MODELOS = ["ciudad_downtown", "props_cc0", "exterior_aircon_unit", "modular_airduct_rectangular_01", "rollershutter_door", "utility_box_02", "flood_lights", "modular_fire_escape", "security_light", "metal_trash_can"];
const HDRI = FORMATO === "web" ? "./escenario/cielo_atardecer.webp" : "./escenario/cielo_atardecer_2k.hdr";

let recursos = null;
function cargarRecursos(gl) {
  if (recursos) return recursos;
  // Un modelo que falte no rompe la escena: la pieza se sustituye por geometría con material PBR.
  const modelo = (id) => cargarModeloEscenario(gl, id).then((s) => [id, s]);
  const cielo = FORMATO === "web"
    ? new THREE.TextureLoader().loadAsync(HDRI).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t; })
    : new RGBELoader().loadAsync(HDRI);
  recursos = Promise.all([
    Promise.all(MODELOS.map(modelo)).then(Object.fromEntries).then((m) => { ajustarKitCiudad(m.ciudad_downtown); return m; }),
    Promise.all([
      materialPBR(gl, "concrete_floor_worn_001", { tamano: 4 }),
      materialPBR(gl, "tarred_gravel", { tamano: 3 }),
      materialPBR(gl, "red_brick_03", { tamano: 1.6 }),
      materialPBR(gl, "concrete_wall_008", { tamano: 2.5 }),
      materialPBR(gl, "rusty_metal_02", { tamano: 2 }),
      materialPBR(gl, "corrugated_iron_02", { tamano: 1.5 }),
      materialPBR(gl, "Facade018A", { tamano: 12, emision: true }),
      materialPBR(gl, "Facade020B", { tamano: 12, emision: true }),
      materialPBR(gl, "Facade012", { tamano: 16, emision: true }),
      materialPBR(gl, "Facade025B", { tamano: 14, emision: true }),
      materialPBR(gl, "Facade019A", { tamano: 12, emision: true }),
    ]).then(([suelo, grava, ladrillo, hormigon, oxido, chapa, ...fachadas]) => ({ suelo, grava, ladrillo, hormigon, oxido, chapa, fachadas })),
    cielo,
  ]).then(([modelos, mats, hdri]) => ({ modelos, mats, hdri, sol: analizarSol(hdri) }));
  return recursos;
}

// Materiales del kit Quaternius: las ventanas con "interior falso" se iluminan levemente
// (atardecer, oficinas encendidas) y el vidrio refleja el HDRI.
export function ajustarKitCiudad(escena) {
  escena?.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (m.name.includes("FakeInterior") && m.map) { m.emissive = new THREE.Color("#ffd9a8"); m.emissiveMap = m.map; m.emissiveIntensity = 0.55; }
      if (m.name.includes("Glass")) { m.transparent = true; m.opacity = 0.35; m.roughness = 0.05; m.metalness = 0.9; m.depthWrite = false; }
      // El asfalto de los techos del kit es muy oscuro para el atardecer: se aclara.
      if (m.name.includes("Asphalt")) { m.color.setScalar(2.3); m.roughness = 1; }
      m.envMapIntensity = 0.9;
    }
  });
}

// Busca el píxel más brillante del HDRI para orientar la luz direccional (sol) y
// el color medio del horizonte para la niebla: luz, sombras y cielo coinciden.
export function analizarSol(tex) {
  let { data, width: w, height: h } = tex.image;
  if (!data) {
    // Cielo LDR (imagen): se leen los píxeles a través de un canvas reducido.
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d"); g.drawImage(tex.image, 0, 0, 512, 256);
    const rgba = g.getImageData(0, 0, 512, 256).data;
    data = new Float32Array(rgba.length); for (let i = 0; i < rgba.length; i++) data[i] = (rgba[i] / 255) ** 2.2;
    w = 512; h = 256;
  }
  const leer = (i) => (data instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat(data[i]) : data[i]);
  const canales = data.length / (w * h);
  let mejor = -1, bx = 0, by = 0;
  const hor = [0, 0, 0]; let nh = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const i = (y * w + x) * canales;
    const r = leer(i), g = leer(i + 1), b = leer(i + 2);
    const lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
    if (y < h * 0.48 && lum > mejor) { mejor = lum; bx = x; by = y; }
    if (Math.abs(y - h * 0.47) < h * 0.03) { hor[0] += r; hor[1] += g; hor[2] += b; nh++; }
  }
  // Convención equirectangular de three.js (flipY): v = 1 - fila/alto.
  const u = (bx + 0.5) / w, v = 1 - (by + 0.5) / h;
  const lon = (u - 0.5) * Math.PI * 2, lat = Math.max(0.42, (v - 0.5) * Math.PI); // sol ≥ 24°: sombras legibles
  const dir = new THREE.Vector3(-Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)).normalize();
  const i = (by * w + bx) * canales;
  const color = new THREE.Color(leer(i), leer(i + 1), leer(i + 2));
  const max = Math.max(color.r, color.g, color.b) || 1;
  color.multiplyScalar(1 / max).lerp(new THREE.Color("#ffffff"), 0.45); // menos dominante: los personajes conservan su color
  const niebla = new THREE.Color(hor[0] / nh, hor[1] / nh, hor[2] / nh);
  const mx = Math.max(niebla.r, niebla.g, niebla.b) || 1;
  niebla.multiplyScalar(0.55 / mx);
  return { dir, color, niebla };
}

export function AzoteaNY({ escenario, colisionables, calidad = "alta" }) {
  const { gl } = useThree();
  const R = use(cargarRecursos(gl));
  const { mats, modelos, sol } = R;
  const colliders = useRef();
  const L = escenario.ladoAzotea;
  const sombra = calidad === "baja" ? 1024 : 2048;

  useLayoutEffect(() => {
    const lista = [];
    colliders.current?.traverse((o) => { if (o.isMesh) lista.push(o); });
    colisionables.current = lista;
  }, [colisionables]);

  const solPos = sol.dir.clone().multiplyScalar(45);
  return (
    <>
      <Environment map={R.hdri} background backgroundBlurriness={0.015} backgroundIntensity={1.15} environmentIntensity={1.25} />
      <fog attach="fog" args={[sol.niebla, 120, 420]} />
      <hemisphereLight args={["#bcd3ff", "#6a5560", 0.95]} />
      <directionalLight
        position={solPos.toArray()} intensity={3.6} color={sol.color} castShadow
        shadow-mapSize={[sombra, sombra]} shadow-bias={-0.0003} shadow-normalBias={0.04}
        shadow-camera-left={-27} shadow-camera-right={27} shadow-camera-top={27} shadow-camera-bottom={-27}
        shadow-camera-near={5} shadow-camera-far={110}
      />

      {/* Losa: concreto en la zona de combate, grava alquitranada en los bordes. */}
      <Suelo L={L} radio={escenario.radioArena} mats={mats} />
      <mesh position={[0, -30.05, 0]} receiveShadow material={mats.fachadas[0]} geometry={cajaMetrica(L + 0.6, 60, L + 0.6)} />
      <Parapeto L={L} mats={mats} />
      <MarcasArena radio={escenario.radioArena} />

      {escenario.obstaculos.map((o) => <Obstaculo key={o.id} o={o} mats={mats} modelos={modelos} calidad={calidad} />)}
      <Decoracion L={L} modelos={modelos} mats={mats} calidad={calidad} escenario={escenario} />
      <Horizonte mats={mats} calidad={calidad} modelos={modelos} acimutSol={Math.atan2(sol.dir.x, sol.dir.z)} />

      {/* Colisionadores invisibles para la cámara (los mismos volúmenes que usa la simulación). */}
      <group ref={colliders} visible={false}>
        {escenario.obstaculos.map((o) => (
          <mesh key={o.id} position={[o.x, o.h / 2, o.z]}>
            {esCaja(o) ? <boxGeometry args={[o.ancho, o.h, o.prof]} /> : <cylinderGeometry args={[o.r, o.r, o.h, 16]} />}
            <meshBasicMaterial />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Suelo({ L, radio, mats }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(L, L, 1, 1);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    return g;
  }, [L]);
  const disco = useMemo(() => {
    const g = new THREE.CircleGeometry(radio + 0.6, 96);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    return g;
  }, [radio]);
  return (
    <>
      <mesh geometry={geo} material={mats.grava} receiveShadow />
      <mesh geometry={disco} material={mats.suelo} receiveShadow position-y={0.006} />
    </>
  );
}

function Parapeto({ L, mats }) {
  const h = 1.1, e = 0.45;
  const muros = [[0, L / 2, L + e, e], [0, -L / 2, L + e, e], [L / 2, 0, e, L], [-L / 2, 0, e, L]];
  return muros.map(([x, z, w, d], i) => (
    <group key={i}>
      <mesh position={[x, h / 2, z]} castShadow receiveShadow material={mats.ladrillo} geometry={cajaMetrica(w, h, d)} />
      <mesh position={[x, h + 0.06, z]} castShadow receiveShadow material={mats.hormigon} geometry={cajaMetrica(w + 0.12, 0.12, d + 0.12)} />
    </group>
  ));
}

function MarcasArena({ radio }) {
  const mat = (color, opacidad) => (
    <meshStandardMaterial color={color} roughness={0.8} transparent opacity={opacidad} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
  );
  return (
    <group position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh><ringGeometry args={[radio - 0.28, radio, 128]} />{mat("#f2c230", 0.95)}</mesh>
      <mesh><ringGeometry args={[radio - 0.62, radio - 0.48, 128]} />{mat("#f2c230", 0.55)}</mesh>
      <mesh><ringGeometry args={[4.5, 4.72, 96]} />{mat("#f4f1ea", 0.6)}</mesh>
    </group>
  );
}

// Cartel publicitario original (marcas inventadas para el proyecto).
let _cartel = null;
export function texturaCartel() {
  if (_cartel) return _cartel;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 464;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 1024, 464); gr.addColorStop(0, "#1a1240"); gr.addColorStop(1, "#c2185b");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 464);
  g.fillStyle = "#ffe14a"; g.font = "900 150px Barlow Condensed, Impact, sans-serif"; g.fillText("NOVA COLA", 60, 210);
  g.fillStyle = "#ffffff"; g.font = "700 64px Barlow, Arial, sans-serif"; g.fillText("ENERGÍA PARA OTRO UNIVERSO", 64, 320);
  g.strokeStyle = "#ffe14a"; g.lineWidth = 14; g.strokeRect(20, 20, 984, 424);
  _cartel = new THREE.CanvasTexture(c); _cartel.colorSpace = THREE.SRGBColorSpace;
  return _cartel;
}

function Obstaculo({ o, mats, modelos, calidad }) {
  const contenido = useMemo(() => {
    const g = new THREE.Group();
    const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    switch (o.id) {
      case "caseta-escalera": {
        add(new THREE.Mesh(cajaMetrica(o.ancho, o.h, o.prof), mats.ladrillo), 0, o.h / 2, 0);
        add(new THREE.Mesh(cajaMetrica(o.ancho + 0.3, 0.14, o.prof + 0.3), mats.chapa), 0, o.h + 0.07, 0);
        const puerta = pieza(modelos.rollershutter_door, "rollershutter_door_graffiti") ?? new THREE.Mesh(cajaMetrica(1.1, 2.4, 0.12).translate(0, 1.2, 0), mats.chapa);
        puerta.position.set(-0.6, 0, o.prof / 2 + 0.01);
        g.add(puerta);
        const luz = pieza(modelos.security_light, "security_light");
        if (luz) { luz.position.set(-0.6, 2.55, o.prof / 2 + 0.02); g.add(luz); }
        break;
      }
      case "tanque-agua": {
        const patas = 1.0, cuerpo = o.h - patas - 0.55;
        for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(new THREE.Mesh(cajaMetrica(0.16, patas, 0.16), mats.oxido), px * o.r * 0.62, patas / 2, pz * o.r * 0.62);
        add(new THREE.Mesh(cajaMetrica(o.r * 1.6, 0.12, o.r * 1.6), mats.oxido), 0, patas, 0);
        add(new THREE.Mesh(cilindroMetrico(o.r, o.r, cuerpo, 40), mats.oxido), 0, patas + cuerpo / 2, 0);
        add(new THREE.Mesh(new THREE.ConeGeometry(o.r * 1.04, 0.55, 40), mats.chapa), 0, patas + cuerpo + 0.27, 0);
        for (const t of [0.2, 0.5, 0.8]) add(new THREE.Mesh(new THREE.TorusGeometry(o.r + 0.015, 0.03, 6, 48).rotateX(Math.PI / 2), mats.oxido), 0, patas + cuerpo * t, 0);
        break;
      }
      case "equipos-ac": {
        add(new THREE.Mesh(cajaMetrica(o.ancho, 0.18, o.prof), mats.hormigon), 0, 0.09, 0);
        ["exterior_aircon_unit", "exterior_aircon_unit_rusted"].forEach((n, i) => {
          const u = pieza(modelos.exterior_aircon_unit, n);
          if (!u) { add(new THREE.Mesh(cajaMetrica(o.ancho * 0.8, o.h - 0.2, o.prof / 2 - 0.15), mats.chapa), 0, 0.18 + (o.h - 0.2) / 2, (i - 0.5) * o.prof / 2); return; }
          const t = u.userData.tamano;
          const esc = Math.min((o.h - 0.18) / t.y, (o.prof / 2 - 0.1) / t.x);
          u.scale.setScalar(esc);
          u.rotation.y = -Math.PI / 2; // rejilla mirando a la arena (−X)
          u.position.set(0, 0.18, (i - 0.5) * o.prof / 2);
          g.add(u);
        });
        break;
      }
      case "conductos": {
        const tramos = Math.floor(o.prof / 0.6);
        for (let i = 0; i < tramos; i++) {
          const t = pieza(modelos.modular_airduct_rectangular_01, "modular_airduct_rectangular_01_single_01") ?? new THREE.Mesh(cajaMetrica(0.66, 0.52, 0.6).translate(0, 0.26, 0), mats.chapa);
          t.position.set(0, 0.38, -o.prof / 2 + 0.3 + i * 0.6 + (o.prof - tramos * 0.6) / 2);
          g.add(t);
          if (i % 3 === 0) add(new THREE.Mesh(cajaMetrica(0.75, 0.38, 0.08), mats.oxido), 0, 0.19, t.position.z);
        }
        break;
      }
      case "chimenea":
        add(new THREE.Mesh(cajaMetrica(o.ancho, o.h, o.prof), mats.ladrillo), 0, o.h / 2, 0);
        add(new THREE.Mesh(cajaMetrica(o.ancho + 0.16, 0.14, o.prof + 0.16), mats.hormigon), 0, o.h + 0.07, 0);
        add(new THREE.Mesh(cilindroMetrico(0.22, 0.22, 0.6, 16), mats.oxido), 0, o.h + 0.44, 0);
        break;
      case "claraboya": {
        add(new THREE.Mesh(cajaMetrica(o.ancho, 0.35, o.prof), mats.hormigon), 0, 0.175, 0);
        const vidrio = new THREE.MeshPhysicalMaterial({ color: "#9fc7e6", roughness: 0.08, metalness: 0.1, transmission: calidad === "alta" ? 0.6 : 0, transparent: true, opacity: 0.6, envMapIntensity: 1.5 });
        add(new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.2, o.h - 0.35, o.prof - 0.2), vidrio), 0, 0.35 + (o.h - 0.35) / 2, 0);
        break;
      }
      case "caja-electrica": {
        const c = pieza(modelos.utility_box_02, "utility_box_02");
        if (!c) { add(new THREE.Mesh(cajaMetrica(o.ancho, o.h, o.prof), mats.chapa), 0, o.h / 2, 0); break; }
        const t = c.userData.tamano;
        c.scale.setScalar(Math.min(o.ancho / t.x, o.h / t.y));
        c.rotation.y = Math.PI;
        g.add(c);
        break;
      }
      // --- 0.6: azoteas conectadas (el volumen visual coincide con el colisionador).
      case "terraza-este": case "plataforma-oeste": case "torre-oeste": {
        add(new THREE.Mesh(cajaMetrica(o.ancho, o.h, o.prof), mats.ladrillo), 0, o.h / 2, 0);
        add(new THREE.Mesh(cajaMetrica(o.ancho + 0.2, 0.16, o.prof + 0.2), mats.hormigon), 0, o.h + 0.08, 0);
        // Barandilla en el borde exterior (lado opuesto a la arena) con postes.
        const ext = Math.sign(o.x) * (o.ancho / 2 - 0.1);
        add(new THREE.Mesh(cilindroMetrico(0.035, 0.035, o.prof, 8).rotateX(Math.PI / 2), mats.oxido), ext, o.h + 1.05, 0);
        for (let z = -o.prof / 2 + 0.3; z <= o.prof / 2 - 0.3; z += 1.6) add(new THREE.Mesh(cilindroMetrico(0.03, 0.03, 1.0, 6), mats.oxido), ext, o.h + 0.6, z);
        // Franjas de ventilación y una puerta de servicio en la cara que mira a la arena.
        const cara = -Math.sign(o.x) * (o.ancho / 2 + 0.01);
        const puerta = pieza(modelos.rollershutter_door, "rollershutter_door_graffiti");
        if (puerta && o.h > 2.5) { puerta.position.set(cara, 0, o.prof * 0.2); puerta.rotation.y = Math.sign(o.x) * -Math.PI / 2; g.add(puerta); }
        for (let i = 0; i < 3; i++) add(new THREE.Mesh(cajaMetrica(0.06, 0.32, 1.2), mats.chapa), cara, o.h - 0.5, -o.prof / 2 + 1.5 + i * 1.6);
        // Kit urbano (Quaternius, CC0): cornisa de ladrillo en el borde superior y, en la torre,
        // ventanas de ladrillo en las caras exteriores.
        vestirConKit(g, o, modelos, o.id === "torre-oeste" ? "Cornice_Brick_Center" : "Cornice_Metal_Center");
        if (o.id === "torre-oeste") ventanasKit(g, o, modelos);
        if (o.id === "terraza-este") {
          const borde = o.prof * 0.5 - 1.1;
          for (const dz of [borde, -borde]) {
            const m = pieza(modelos.ciudad_downtown, "Prop_Planter_Single");
            if (!m?.userData.tamano) continue;
            m.scale.setScalar(0.7); m.position.set(Math.sign(o.x) * (o.ancho / 2 - 0.9), o.h + 0.16, dz); g.add(m);
          }
        }
        if (o.id === "torre-oeste") {
          // Cartel publicitario propio (marca ficticia) con estructura de acero: además es punto de anclaje.
          const marco = new THREE.Group();
          for (const sx of [-1.6, 1.6]) { const p = new THREE.Mesh(cilindroMetrico(0.08, 0.08, 2.2, 8), mats.oxido); p.position.set(0, 1.1, sx); marco.add(p); }
          const cartel = new THREE.Mesh(cajaMetrica(0.12, 1.9, 4.2), new THREE.MeshStandardMaterial({ map: texturaCartel(), emissive: "#ffffff", emissiveMap: texturaCartel(), emissiveIntensity: 0.55, roughness: 0.6 }));
          cartel.position.set(0, 2.9, 0); marco.add(cartel);
          marco.position.set(Math.sign(o.x) * (o.ancho / 2 - 0.4), o.h + 0.16, 0);
          marco.rotation.y = 0;
          marco.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
          g.add(marco);
        }
        break;
      }
      case "pasarela-norte": {
        vestirConKit(g, { ...o, h: o.h - 0.25, prof: o.prof * 0.7 }, modelos, "Cornice_Metal_Center", true);
        // Pasarela: muro de soporte de ladrillo + tablero de rejilla metálica con baranda.
        add(new THREE.Mesh(cajaMetrica(o.ancho, o.h - 0.25, o.prof * 0.7), mats.ladrillo), 0, (o.h - 0.25) / 2, 0);
        add(new THREE.Mesh(cajaMetrica(o.ancho, 0.25, o.prof), mats.chapa), 0, o.h - 0.125, 0);
        for (const sz of [-1, 1]) {
          add(new THREE.Mesh(cilindroMetrico(0.03, 0.03, o.ancho, 8).rotateZ(Math.PI / 2), mats.oxido), 0, o.h + 1.0, sz * (o.prof / 2 - 0.06));
          for (let x = -o.ancho / 2 + 0.3; x <= o.ancho / 2; x += 1.4) add(new THREE.Mesh(cilindroMetrico(0.025, 0.025, 1.0, 6), mats.oxido), x, o.h + 0.5, sz * (o.prof / 2 - 0.06));
        }
        break;
      }
      case "deposito-sur": {
        add(new THREE.Mesh(cilindroMetrico(o.r, o.r, o.h, 40), mats.oxido), 0, o.h / 2, 0);
        add(new THREE.Mesh(new THREE.ConeGeometry(o.r * 1.03, 0.5, 40), mats.chapa), 0, o.h + 0.25, 0);
        for (const t of [0.25, 0.55, 0.85]) add(new THREE.Mesh(new THREE.TorusGeometry(o.r + 0.02, 0.035, 6, 48).rotateX(Math.PI / 2), mats.chapa), 0, o.h * t, 0);
        // Escalera de gato (decorativa; el depósito es escalable para Venom y Spider-Man).
        for (let y = 0.3; y < o.h; y += 0.35) add(new THREE.Mesh(cajaMetrica(0.5, 0.03, 0.03), mats.oxido), 0, y, -o.r - 0.12);
        break;
      }
      case "escalon-este-n": case "escalon-este-s": case "escalon-oeste": case "escalon-norte": case "muro-sur":
        add(new THREE.Mesh(cajaMetrica(o.ancho, o.h, o.prof), mats.hormigon), 0, o.h / 2, 0);
        add(new THREE.Mesh(cajaMetrica(o.ancho + 0.06, 0.06, o.prof + 0.06), mats.chapa), 0, o.h + 0.03, 0);
        break;
      default:
        add(new THREE.Mesh(esCaja(o) ? cajaMetrica(o.ancho, o.h, o.prof) : cilindroMetrico(o.r, o.r, o.h), mats.hormigon), 0, o.h / 2, 0);
    }
    return fusionarEstatico(g);
  }, [o, mats, modelos, calidad]);
  return <primitive object={contenido} position={[o.x, 0, o.z]} />;
}

// --- Kit urbano Quaternius (CC0) ----------------------------------------------------------
// Las piezas modulares miden 2 m de ancho; se repiten a lo largo de cada cara con su frente
// hacia afuera. Las cornisas quedan bajo el borde superior (no cambian la colisión).
function vestirConKit(g, o, modelos, nombre, soloLargos = false) {
  const base = pieza(modelos.ciudad_downtown, nombre);
  if (!base?.userData.tamano) return;
  const t = base.userData.tamano;
  const caras = [
    { largo: o.ancho, pos: (u) => [u, -o.prof / 2], rot: Math.PI },
    { largo: o.ancho, pos: (u) => [u, o.prof / 2], rot: 0 },
    { largo: o.prof, pos: (u) => [o.ancho / 2, -u], rot: Math.PI / 2 },
    { largo: o.prof, pos: (u) => [-o.ancho / 2, u], rot: -Math.PI / 2 },
  ];
  for (const [i, c] of caras.entries()) {
    if (soloLargos && i > 1) continue;
    const n = Math.max(1, Math.round(c.largo / t.x));
    const esc = c.largo / (n * t.x);
    for (let k = 0; k < n; k++) {
      const m = k === 0 && i === 0 ? base : base.clone();
      const u = -c.largo / 2 + (k + 0.5) * t.x * esc;
      const [x, z] = c.pos(u);
      m.scale.set(esc, 0.5, 1);
      m.position.set(x, o.h - t.y * 0.5, z);
      m.rotation.y = c.rot;
      // Frente de la pieza (+Z local) hacia afuera; desplaza medio espesor para que asome.
      m.translateZ(t.z * 0.5);
      g.add(m);
    }
  }
}
function ventanasKit(g, o, modelos) {
  const base = pieza(modelos.ciudad_downtown, "Brick_Window_Square_Single");
  if (!base?.userData.tamano) return;
  const t = base.userData.tamano;
  // Cara exterior (opuesta a la arena) y laterales: una fila de ventanas entre 1.2 m y el cornisamiento.
  const ext = Math.sign(o.x);
  const filas = [{ x: ext * (o.ancho / 2), rot: ext > 0 ? Math.PI / 2 : -Math.PI / 2, largo: o.prof, eje: "z" }];
  for (const f of filas) {
    const n = Math.floor(f.largo / t.x);
    for (let k = 0; k < n; k++) {
      const m = base.clone();
      const u = -((n - 1) * t.x) / 2 + k * t.x;
      m.position.set(f.x, 1.2, u); m.rotation.y = f.rot; m.translateZ(0.02);
      m.scale.y = Math.min(1, (o.h - 1.8) / t.y);
      g.add(m);
    }
  }
}

// Elementos fuera de la zona de combate: reflectores, papeleras, escalera de incendio.
function Decoracion({ L, modelos, mats, calidad, escenario }) {
  const grupo = useMemo(() => {
    const g = new THREE.Group();
    const r = crearRng(9);
    // Reflectores en tres esquinas, apuntando al centro.
    [[-1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => {
      const f = pieza(modelos.flood_lights, i % 2 ? "flood_lights_floor_double_b_light_01" : "flood_lights_floor_single_a_light");
      if (!f) return;
      f.scale.setScalar(2.2);
      f.position.set(sx * (L / 2 - 1.4), 0, sz * (L / 2 - 1.4));
      f.lookAt(0, 0, 0);
      g.add(f);
    });
    for (let i = 0; i < 3; i++) {
      const t = pieza(modelos.metal_trash_can, i % 2 ? "metal_trash_can_rust" : "metal_trash_can");
      if (!t) continue;
      t.position.set(L / 2 - 1.2, 0, -6 + i * 1.1 + r() * 0.3);
      t.rotation.y = r() * 6;
      g.add(t);
    }
    // 0.7: mástiles de iluminación junto al parapeto (puntos de anclaje de telarañas/tentáculos).
    for (const a of escenario?.anclajes ?? []) {
      if (!a.id.startsWith("mastil")) continue;
      const m = new THREE.Group();
      const poste = new THREE.Mesh(cilindroMetrico(0.12, 0.17, a.y, 10), mats.oxido); poste.position.y = a.y / 2; m.add(poste);
      const base = new THREE.Mesh(cajaMetrica(0.7, 0.25, 0.7), mats.hormigon ?? mats.oxido); base.position.y = 0.12; m.add(base);
      const brazo = new THREE.Mesh(cajaMetrica(1.6, 0.12, 0.12), mats.oxido); brazo.position.y = a.y - 0.2; m.add(brazo);
      for (const sx of [-0.7, 0.7]) {
        const foco = new THREE.Mesh(cajaMetrica(0.4, 0.22, 0.3), new THREE.MeshStandardMaterial({ color: "#2a2c30", emissive: "#ffe8c0", emissiveIntensity: 1.6, roughness: 0.4 }));
        foco.position.set(sx, a.y - 0.38, 0); m.add(foco);
      }
      m.position.set(a.x, 0, a.z); m.rotation.y = Math.atan2(-a.x, -a.z) + Math.PI / 2;
      m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      g.add(m);
    }
    // Props CC0 (3dmodelscc0): contenedor de basura y conos junto al parapeto, fuera del anillo de combate.
    const ad = (nombre, x, z, ry = 0) => { const m = pieza(modelos.props_cc0, nombre); if (m?.userData.tamano) { m.position.set(x, 0, z); m.rotation.y = ry; g.add(m); } };
    if (modelos.props_cc0) {
      ad("Dumpster", -L / 2 + 1.3, -L / 2 + 3.2, Math.PI / 2);
      ad("Traffic_Cone", L / 2 - 2.2, -L / 2 + 1.6, 0.4); ad("Traffic_Cone", L / 2 - 3.0, -L / 2 + 1.3, 1.2);
      ad("AC_Unit_OutDoor", -L / 2 + 1.0, L / 2 - 6.5, Math.PI / 2); ad("AC_Unit_OutDoor", -L / 2 + 1.0, L / 2 - 8.0, Math.PI / 2);
    }
    return fusionarEstatico(g);
  }, [L, modelos]);
  return (
    <>
      <primitive object={grupo} />
      {calidad === "alta" && (
        <>
          <spotLight position={[-L / 2 + 1.6, 1.2, -L / 2 + 1.6]} angle={0.6} penumbra={0.6} intensity={60} distance={40} color="#fff1d6" />
          <spotLight position={[L / 2 - 1.6, 1.2, L / 2 - 1.6]} angle={0.6} penumbra={0.6} intensity={60} distance={40} color="#fff1d6" />
        </>
      )}
      <pointLight position={[-9.5 - 0.6, 2.4, -8.5 + 1.9]} intensity={6} distance={7} color="#ffe2b0" />
    </>
  );
}
