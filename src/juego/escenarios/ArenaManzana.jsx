import { use, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { crearRng } from "../motor/vec.js";
import { baseDe, esCaja } from "../fisicas/fisica.js";
import { FORMATO, cajaMetrica, cargarModeloEscenario, fusionarEstatico, pieza } from "./recursos.js";
import { ajustarKitCiudad, analizarSol } from "./AzoteaNY.jsx";
import { materiales011 } from "./materiales011.js";
import { CALLE, marcosPuerta, visualObstaculo } from "./visual011.js";
import { barra, cable } from "./geometria011.js";
import { Ciudad011 } from "./Ciudad011.jsx";
import { DestruccionEscena } from "./DestruccionEscena.jsx";

// 0.11 · MANZANA DE MIDTOWN: tres edificios conectados (ver datos/escenarios/manzana.js).
// Capas:
//  - estático fusionado por material (fachadas, techos, parapetos, puentes, escaleras, decoración);
//  - ocluyentes (salas, tanques, carteles, chimenea): grupos propios que la cámara vuelve
//    translúcidos cuando tapan al jugador;
//  - destructibles (DestruccionEscena): estados, grietas, fragmentos y escombros;
//  - ciudad (Ciudad011): skyline, calles con tráfico, helicópteros, vapor y niebla.
// La cámara choca contra volúmenes invisibles generados desde los mismos datos que la
// simulación (sin los elementos destruidos).

const MODELOS = ["props_011", "ciudad_downtown", "props_cc0", "exterior_aircon_unit", "modular_airduct_rectangular_01", "rollershutter_door", "utility_box_02", "flood_lights", "modular_fire_escape", "security_light", "metal_trash_can"];
const HDRI = FORMATO === "web" ? "./escenario/cielo_011.webp" : "./escenario/cielo_011_2k.hdr";
// Piezas que pueden tapar al jugador: se desvanecen (transparencia temporal).
const OCLUYENTES = (o) => o.muro || o.losa || ["tanque-agua", "tanque-c", "cartel", "pasarela-cartel", "chimenea", "cartel-neon", "equipos-ac", "equipos-b", "cartel-col-o", "cartel-col-e"].includes(o.id);

let recursos = null;
function cargarRecursos(gl) {
  if (recursos) return recursos;
  const modelo = (id) => cargarModeloEscenario(gl, id).then((s) => [id, s]);
  const cielo = FORMATO === "web"
    ? new THREE.TextureLoader().loadAsync(HDRI).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t; })
    : new RGBELoader().loadAsync(HDRI);
  recursos = Promise.all([
    Promise.all(MODELOS.map(modelo)).then(Object.fromEntries).then((m) => { ajustarKitCiudad(m.ciudad_downtown); return m; }),
    materiales011(gl),
    cielo,
  ]).then(([modelos, M, hdri]) => ({ modelos, M, hdri, sol: analizarSol(hdri) }));
  return recursos;
}

export function ArenaManzana({ escenario, colisionables, calidad = "alta", juego }) {
  const { gl, scene } = useThree();
  const R = use(cargarRecursos(gl));
  const { M, modelos, sol } = R;
  const colliders = useRef();
  const luzSol = useRef();
  const sombra = calidad === "baja" ? 1024 : calidad === "media" ? 2048 : 4096;

  // Estático fusionado y ocluyentes separados (con materiales propios para poder desvanecerlos).
  const { estatico, ocluyentes } = useMemo(() => {
    const g = new THREE.Group(), oc = [];
    for (const o of escenario.obstaculos) {
      if (o.destructible) continue; // los dibuja DestruccionEscena
      const v = visualObstaculo(o, M, modelos, { calidad, todos: escenario.obstaculos });
      if (OCLUYENTES(o)) {
        const f = fusionarEstatico(v);
        f.traverse((m) => { if (m.isMesh) m.material = [m.material].flat().map((x) => x.clone()).at(0); });
        oc.push({ o, grupo: f, opacidad: 1 });
      } else g.add(v);
    }
    for (const sala of ["sala-maquinas", "penthouse", "bodega"]) marcosPuerta(g, sala, escenario.obstaculos, modelos);
    g.add(decoracion(escenario, M, modelos, calidad));
    return { estatico: fusionarEstatico(g), ocluyentes: oc };
  }, [escenario, M, modelos, calidad]);

  // Colisionadores de cámara (mismos volúmenes que la simulación, sin los destruidos).
  const versionColl = useRef(-1);
  const actualizarColisionables = () => {
    const sim = juego?.current?.sim;
    const lista = [];
    colliders.current?.traverse((m) => { if (m.isMesh && !(sim?.escena?.estados[m.userData.id]?.estado === "destruido")) lista.push(m); });
    colisionables.current = lista;
    versionColl.current = sim?.escena?.version ?? 0;
  };
  useLayoutEffect(actualizarColisionables, [colisionables, escenario]);

  // La luz del sol cubre toda la manzana (sombras de 60 × 50 m centradas en el complejo).
  useLayoutEffect(() => {
    const l = luzSol.current; if (!l) return;
    l.target.position.set(10, 0, 8); scene.add(l.target);
    return () => scene.remove(l.target);
  }, [scene]);

  // Transparencia temporal de lo que tapa al jugador + baliza parpadeante + colisionables.
  const seg = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), caja: new THREE.Box3(), ray: new THREE.Ray() }), []);
  useFrame(({ camera }, dt) => {
    const J = juego?.current, sim = J?.sim;
    if (!sim) return;
    if ((sim.escena?.version ?? 0) !== versionColl.current) actualizarColisionables();
    const yo = sim.luchadores.find((l) => l.equipo === 0 && !l.esAsistencia);
    if (yo) {
      seg.a.copy(camera.position); seg.b.set(yo.pos.x, yo.pos.y + 1.2, yo.pos.z);
      const largo = seg.a.distanceTo(seg.b);
      seg.ray.set(seg.a, seg.d.subVectors(seg.b, seg.a).normalize());
      for (const oc of ocluyentes) {
        const o = oc.o, b = baseDe(o);
        seg.caja.min.set(o.x - (esCaja(o) ? o.ancho / 2 : o.r), b, o.z - (esCaja(o) ? o.prof / 2 : o.r));
        seg.caja.max.set(o.x + (esCaja(o) ? o.ancho / 2 : o.r), o.h + 0.3, o.z + (esCaja(o) ? o.prof / 2 : o.r));
        const hit = seg.ray.intersectBox(seg.caja, seg.d);
        const tapa = hit && hit.distanceTo(seg.a) < largo - 0.6 && !seg.caja.containsPoint(seg.b);
        const meta = tapa ? 0.18 : 1;
        oc.opacidad += (meta - oc.opacidad) * Math.min(1, dt * 9);
        const transp = oc.opacidad < 0.985;
        oc.grupo.traverse((m) => {
          if (!m.isMesh) return;
          const mat = m.material;
          if (mat.userData.transpBase === undefined) mat.userData.transpBase = mat.transparent, mat.userData.opBase = mat.opacity;
          mat.transparent = transp || mat.userData.transpBase;
          mat.opacity = (mat.userData.opBase ?? 1) * (transp ? oc.opacidad : 1);
          mat.depthWrite = !transp && !mat.userData.transpBase;
          m.castShadow = !transp;
        });
      }
    }
  });

  const solPos = sol.dir.clone().multiplyScalar(70).add(new THREE.Vector3(10, 0, 8));
  return (
    <>
      <Environment map={R.hdri} background backgroundBlurriness={0.01} backgroundIntensity={1.05} environmentIntensity={1.2} />
      {/* Niebla atmosférica exponencial teñida con el horizonte del cielo. */}
      <fogExp2 attach="fog" args={[sol.niebla.clone().multiplyScalar(0.9), calidad === "baja" ? 0.0034 : 0.0026]} />
      <hemisphereLight args={["#c3d3f0", "#6a5a50", 1.05]} />
      <directionalLight
        ref={luzSol} position={solPos.toArray()} intensity={3.2} color={sol.color} castShadow
        shadow-mapSize={[sombra, sombra]} shadow-bias={-0.00025} shadow-normalBias={0.035}
        shadow-camera-left={-36} shadow-camera-right={36} shadow-camera-top={34} shadow-camera-bottom={-34}
        shadow-camera-near={10} shadow-camera-far={160}
      />
      <primitive object={estatico} />
      {ocluyentes.map((oc) => <primitive key={oc.o.id} object={oc.grupo} />)}
      <DestruccionEscena juego={juego} escenario={escenario} M={M} modelos={modelos} calidad={calidad} />
      <Ciudad011 M={M} modelos={modelos} calidad={calidad} acimutSol={Math.atan2(sol.dir.x, sol.dir.z)} juego={juego} />
      <LucesInteriores calidad={calidad} />

      <group ref={colliders} visible={false}>
        {escenario.obstaculos.filter((o) => !o.baranda && !o.escalon && !o.parapeto).map((o) => {
          const b = Math.max(baseDe(o), CALLE), alto = o.h - b;
          return (
            <mesh key={o.id} userData={{ id: o.id }} position={[o.x, b + alto / 2, o.z]}>
              {esCaja(o) ? <boxGeometry args={[o.ancho, alto, o.prof]} /> : <cylinderGeometry args={[o.r, o.r, alto, 16]} />}
              <meshBasicMaterial />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

// Luces de interiores (sala de máquinas, penthouse, bodega) y de los focos del cartel.
function LucesInteriores({ calidad }) {
  if (calidad === "baja") return null;
  return (
    <>
      <pointLight position={[-13.7, 2.9, -11.2]} intensity={9} distance={8} color="#dfe8ff" />
      <pointLight position={[36.7, 8.7, -8.2]} intensity={8} distance={8} color="#ffe2b8" />
      <pointLight position={[0.5, -0.8, 27.7]} intensity={8} distance={8} color="#dfe8ff" />
      {calidad === "alta" && <spotLight position={[-5, 5.6, 13.6]} angle={0.7} penumbra={0.5} intensity={90} distance={14} color="#fff1d6" target-position={[-5, 7.5, 15.2]} />}
    </>
  );
}

// Decoración sin colisión: mástiles, reflectores, macetas, cámaras de seguridad, cables entre
// edificios, escaleras de incendio en las fachadas, mobiliario de la terraza de la torre.
function decoracion(esc, M, modelos, calidad) {
  const g = new THREE.Group();
  const r = crearRng(41);
  const poner = (modelo, nombre, x, y, z, ry = 0, s = 1) => {
    const p = pieza(modelo, nombre); if (!p?.userData.tamano) return null;
    p.position.set(x, y, z); p.rotation.y = ry; if (s !== 1) p.scale.setScalar(s); g.add(p); return p;
  };
  // Mástiles de iluminación (anclajes de telarañas, tentáculos y cables).
  for (const a of esc.anclajes) {
    if (!a.id.startsWith("mastil")) continue;
    g.add(barra([a.x, 0, a.z], [a.x, a.y, a.z], 0.14, M.oxido, 10));
    const brazo = new THREE.Mesh(cajaMetrica(1.6, 0.12, 0.12), M.oxido); brazo.position.set(a.x, a.y - 0.2, a.z); brazo.rotation.y = Math.atan2(-a.x, -a.z) + Math.PI / 2; g.add(brazo);
    for (const s of [-0.7, 0.7]) {
      const f = new THREE.Mesh(cajaMetrica(0.4, 0.22, 0.3), new THREE.MeshStandardMaterial({ color: "#2a2c30", emissive: "#ffe8c0", emissiveIntensity: 1.6, roughness: 0.4 }));
      f.position.set(a.x + Math.cos(brazo.rotation.y) * s, a.y - 0.38, a.z - Math.sin(brazo.rotation.y) * s); g.add(f);
    }
  }
  // Reflectores en las esquinas de A apuntando al centro.
  [[-18.6, -14.6], [18.4, 14.6]].forEach(([x, z], i) => { const f = poner(modelos.flood_lights, i ? "flood_lights_floor_double_b_light_01" : "flood_lights_floor_single_a_light", x, 0, z, 0, 2.2); f?.lookAt(0, 0, 0); });
  // Vegetación en A (esquina noreste) y en la terraza de la torre B (bar al aire libre).
  for (const [x, z, n] of [[18.2, 14.4, "planter_box_01"], [16.6, 14.4, "planter_box_01"], [-18.4, 9.5, "planter_box_02"], [-18.4, 7.4, "planter_box_02"]]) {
    poner(modelos.props_011, n, x, 0, z, Math.PI / 2);
    poner(modelos.props_011, r() < 0.5 ? "shrub_03_c" : "fern_02_b", x, 0.55, z, r() * 6);
  }
  for (const [x, z, ry] of [[35.2, 3.0, 0.3], [37.8, -1.2, 1.9]]) poner(modelos.props_011, "outdoor_table_chair_set_01", x, 6, z, ry);
  for (const [x, z] of [[32, -10.6], [39, 10.6], [39, -3.4], [32, 10.6]]) poner(modelos.props_011, "potted_plant_04", x, 6, z, r() * 6, 4);
  poner(modelos.props_011, "painted_wooden_bench", 38.9, 6, 2.4, -Math.PI / 2);
  poner(modelos.props_011, "modular_street_seating", 33.4, 6, 9.6, 0);
  // Guirnalda de luces sobre la terraza de la torre.
  const bombilla = new THREE.MeshStandardMaterial({ color: "#332211", emissive: "#ffcf7a", emissiveIntensity: 3, toneMapped: false });
  const cableM = new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.8 });
  for (const [a, b] of [[[31.6, 8.4, -11.4], [39.4, 8.4, 11.4]], [[39.4, 8.4, -4.6], [31.6, 8.4, 11.4]]]) {
    g.add(cable(a, b, 0.6, 0.012, cableM));
    for (let i = 1; i < 14; i++) { const t = i / 14; const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bombilla); s.position.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.6 * 4 * t * (1 - t) - 0.08, a[2] + (b[2] - a[2]) * t); g.add(s); }
  }
  // Cámaras de seguridad y luces en las salas.
  poner(modelos.props_011, "security_camera_01", -10.4, 2.9, -8.6, Math.PI * 0.75);
  poner(modelos.props_011, "security_camera_01", 34.1, 8.7, -5.1, Math.PI * 1.25);
  poner(modelos.props_011, "industrial_caged_sconce_a", -0.3, -1.2, 24.9, Math.PI);
  // Interior de la sala de máquinas y de la bodega (estanterías, cajas, herramientas).
  poner(modelos.props_011, "worn_metal_rack", -16.4, 0, -12.6, Math.PI / 2);
  poner(modelos.props_011, "steel_frame_shelves_01", -16.4, 0, -10.0, Math.PI / 2);
  poner(modelos.props_011, "portable_welding_cart", -11.6, 0, -13.3, -0.4);
  poner(modelos.props_011, "steel_frame_shelves_01", -2.4, -3.5, 29.9, 0);
  poner(modelos.props_011, "worn_metal_rack", 1.0, -3.5, 30.0, 0);
  poner(modelos.props_011, "old_military_crate", 3.2, -3.5, 26.4, 0.6);
  poner(modelos.props_011, "cardboard_box_01", -2.3, -3.5, 26.0, 0.3);
  poner(modelos.props_011, "plastic_crate_03", 3.0, -3.5, 25.6, 1.2);
  // Utilería de azotea junto a los bordes (fuera de las rutas).
  for (const [n, x, y, z] of [["propane_tank", 11.2, 0, -15.0], ["barrel_03", 4.2, 0, -15.2], ["Barrel_01", 4.9, 0, -14.6], ["old_tyre", -18.6, 0, -6.6], ["small_lpg_tank", 27.2, 3, 11.0], ["ladder_sectioned_01", -16.8, 0, -8.2], ["barrel_03", 27.4, 3, -11.0], ["cardboard_box_01", 30.4, 3, 10.8], ["Barrel_01", -17.0, -3.5, 22.0], ["old_tyre", 7.0, -3.5, 22.2]]) poner(modelos.props_011, n, x, y, z, r() * 6);
  // Cables de servicio entre edificios (cruzan los callejones).
  const cableN = new THREE.MeshStandardMaterial({ color: "#16181b", roughness: 0.7 });
  for (const [a, b, c] of [[[19.8, 6.5, -15], [26.2, 9.5, -11.6], 0.8], [[19.8, 6.0, 15.4], [26.2, 7.5, 11.6], 0.7], [[-16, 5, 16], [-16, 1, 21.2], 0.5], [[10, 4, 16], [7.6, 2, 21.2], 0.4], [[-19.6, 8.6, -15.6], [-30, 20, -40], 2.2]]) g.add(cable(a, b, c, 0.025, cableN));
  // Escaleras de incendio en las fachadas exteriores (sur de A y norte de C).
  const plataforma = pieza(modelos.modular_fire_escape, "modular_fire_escape_platform_middle");
  const escalera = pieza(modelos.modular_fire_escape, "modular_fire_escape_stairs");
  if (plataforma?.userData.tamano && escalera?.userData.tamano && calidad !== "baja") {
    for (const [x, z, ry, tope] of [[6, -16.9, Math.PI, -3], [-8, -16.9, Math.PI, -3], [-10, 33.9, 0, -6.5], [30, -12.9, Math.PI, 0]]) {
      for (let k = 0; k < 5; k++) {
        const p = plataforma.clone(); p.position.set(x, tope - k * 3.2, z); p.rotation.y = ry; g.add(p);
        const s = escalera.clone(); s.position.set(x, tope - k * 3.2 - 3.2, z); s.rotation.y = ry; g.add(s);
      }
    }
  }
  // Puertas enrollables en muros ciegos (interiores de las salas) y conductos de ventilación.
  poner(modelos.rollershutter_door, "rollershutter_door_graffiti", -17.18, 0, -11.2, -Math.PI / 2);
  poner(modelos.rollershutter_door, "rollershutter_door", 4.18, -3.5, 27.7, Math.PI / 2);
  return g;
}
