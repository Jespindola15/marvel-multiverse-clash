import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cajaMetrica, cilindroMetrico, FORMATO, materialPBR, cargarModeloEscenario } from "./recursos.js";
import { TIPOS_OBJETO } from "../mecanicas/objetos.js";

// Render de los objetos dinámicos de la simulación (bidones, vigas, placas, tanques,
// cajas y núcleos forjados). La forma visual es propia de cada tipo; la colisión es la
// esfera de la simulación. El campo magnético se dibuja aparte (líneas y anillos en RenderPoderes).

function geometrias() {
  const viga = new THREE.Group();
  return {
    bidon: cilindroMetrico(0.36, 0.36, 0.9, 20),
    viga: (() => {
      // Perfil doble T (alma + dos alas) a lo largo de X.
      const g = [cajaMetrica(3.0, 0.3, 0.05), cajaMetrica(3.0, 0.04, 0.24).translate(0, 0.15, 0), cajaMetrica(3.0, 0.04, 0.24).translate(0, -0.15, 0)];
      return mezclar(g);
    })(),
    placa: cajaMetrica(1.6, 0.05, 1.0),
    tanqueGas: mezclar([cilindroMetrico(0.3, 0.3, 1.0, 20), new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.5, 0), cilindroMetrico(0.06, 0.06, 0.16, 10).translate(0, 0.86, 0)]),
    caja: cajaMetrica(0.85, 0.85, 0.85),
    // 0.8: núcleo forjado = chatarra compactada (placas, perfiles y tubos aplastados
    // alrededor de un centro), no una esfera lisa.
    nucleo: (() => {
      const partes = [new THREE.IcosahedronGeometry(0.4, 0)];
      let sem = 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 14; i++) {
        const tipo = i % 3;
        const g = tipo === 0 ? cajaMetrica(0.55 + rnd() * 0.3, 0.04, 0.3 + rnd() * 0.2)
          : tipo === 1 ? mezclar([cajaMetrica(0.7, 0.12, 0.025), cajaMetrica(0.7, 0.025, 0.1).translate(0, 0.06, 0)])
          : cilindroMetrico(0.05, 0.05, 0.6 + rnd() * 0.2, 8);
        g.rotateX(rnd() * 6.28).rotateY(rnd() * 6.28).rotateZ(rnd() * 6.28);
        const a = rnd() * 6.28, b = Math.acos(rnd() * 2 - 1), r = 0.34 + rnd() * 0.1;
        g.translate(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r);
        partes.push(g);
      }
      return mezclar(partes);
    })(),
    // Barrera tipo "New Jersey": perfil trapezoidal extruido a lo largo de X.
    barrera: (() => {
      const f = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.22, 0.18], [0.1, 0.85], [-0.1, 0.85], [-0.22, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)));
      return new THREE.ExtrudeGeometry(f, { depth: 2.0, bevelEnabled: false }).translate(0, 0, -1.0).rotateY(Math.PI / 2);
    })(),
    tubo: cilindroMetrico(0.22, 0.22, 2.4, 18).rotateZ(Math.PI / 2),
    // Losa de techo arrancada: bloque con bordes partidos (vértices desplazados deterministas).
    losa: (() => {
      const g = new THREE.BoxGeometry(1.7, 0.35, 1.2, 6, 1, 4).toNonIndexed();
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const borde = Math.abs(x) > 0.8 || Math.abs(z) > 0.55;
        const h = Math.sin(x * 9.1 + z * 5.3) * 0.5 + Math.sin(x * 3.7 - z * 11.2) * 0.5;
        if (borde) { p.setX(i, x * (1 + h * 0.08)); p.setZ(i, z * (1 + h * 0.1)); p.setY(i, y + h * 0.06); }
        else if (y < 0) p.setY(i, y - Math.abs(h) * 0.12);   // cara inferior irregular (hormigón roto)
      }
      g.computeVertexNormals();
      return g;
    })(),
    _viga: viga,
  };
}
function geometriasCentradas() {
  const g = geometrias();
  for (const k of Object.keys(OFFSET_Y)) g[k].translate(0, OFFSET_Y[k], 0);
  return g;
}

function mezclar(lista) {
  const conIndice = lista.map((g) => (g.index ? g.toNonIndexed() : g));
  const pos = [], nor = [], uv = [];
  for (const g of conIndice) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    uv.push(...(g.attributes.uv?.array ?? new Float32Array((g.attributes.position.count) * 2)));
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  r.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  r.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return r;
}

// Desplazamiento vertical del centro visual respecto de la esfera de colisión.
// (centro visual en reposo − centro de la esfera física en reposo: radio·0,55)
const OFFSET_Y = { bidon: 0.22, viga: -0.05, placa: -0.25, tanqueGas: 0.25, caja: 0.15, nucleo: 0, barrera: -0.6, tubo: -0.08, losa: -0.24 };

export function ObjetosDinamicos({ juego }) {
  const { gl } = useThree();
  const geoBase = useMemo(geometriasCentradas, []);
  const [geo, setGeo] = useState(geoBase);
  const [mats, setMats] = useState(null);
  const refs = useRef(new Map());
  const [ids, setIds] = useState([]);

  useEffect(() => {
    let vivo = true;
    const base = (color, rough, metal) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const cargar = FORMATO === "web" || !gl ? Promise.resolve([null, null]) : Promise.all([
      materialPBR(gl, "rusty_metal_02", { tamano: 1.2 }).catch(() => null),
      materialPBR(gl, "corrugated_iron_02", { tamano: 1.2 }).catch(() => null),
    ]);
    // Barrera New Jersey del CC0 City Environment Pack (3dmodelscc0, CC0): se ajusta al mismo
    // volumen que la barrera procedural (2 m × 0,85 m, a lo largo de X) para no cambiar la física.
    const barreraKit = FORMATO === "web" || !gl ? Promise.resolve(null) : cargarModeloEscenario(gl, "props_cc0").then((esc) => {
      let malla = null;
      esc?.getObjectByName("ConcreteRoadblock")?.traverse((o) => { if (!malla && o.isMesh) malla = o; });
      if (!malla) return null;
      malla.updateWorldMatrix(true, false);
      const g = malla.geometry.clone().applyMatrix4(malla.matrixWorld);
      g.computeBoundingBox();
      let b = g.boundingBox, t = b.getSize(new THREE.Vector3());
      if (t.z > t.x) { g.rotateY(Math.PI / 2); g.computeBoundingBox(); b = g.boundingBox; t = b.getSize(new THREE.Vector3()); }
      const c = b.getCenter(new THREE.Vector3());
      g.translate(-c.x, -b.min.y, -c.z).scale(2.0 / t.x, 0.85 / t.y, 0.6 / t.z).translate(0, OFFSET_Y.barrera, 0);
      return { g, m: malla.material };
    });
    Promise.all([cargar, barreraKit]).then(([[oxido, chapa], kit]) => {
      if (!vivo) return;
      if (kit) setGeo({ ...geoBase, barrera: kit.g });
      const m = {
        bidon: (oxido ?? base("#7d5a3a", 0.6, 0.7)).clone(),
        viga: (oxido ?? base("#6b5a4c", 0.55, 0.8)).clone(),
        placa: (chapa ?? base("#8f9598", 0.5, 0.8)).clone(),
        tanqueGas: base("#b3262a", 0.42, 0.55),
        caja: base("#8a6438", 0.85, 0.0),
        nucleo: base("#3c3f47", 0.25, 1.0),
        barrera: kit ? kit.m.clone() : base("#a9a49a", 0.9, 0.0),
        tubo: (oxido ?? base("#6b6f74", 0.45, 0.9)).clone(),
        losa: base("#76726b", 0.95, 0.0),
      };
      // Tintes: los mapas PBR ya aportan el detalle; el color base solo matiza.
      m.bidon.color = new THREE.Color(oxido ? "#9db0c4" : "#5f7a96");
      for (const k in m) { m[k].emissive = new THREE.Color("#ffd6f2"); m[k].emissiveIntensity = 0; }
      setMats(m);
    });
    return () => { vivo = false; };
  }, [gl, geoBase]);

  // Los objetos pueden aparecer (núcleos, vigas arrancadas) o reaparecer: se sigue la lista.
  useFrame(() => {
    const sim = juego.current.sim;
    if (!sim) return;
    const actuales = sim.objetos.map((o) => o.id);
    if (actuales.length !== ids.length || actuales.some((x, i) => x !== ids[i])) setIds(actuales);
    const a = juego.current.alpha ?? 1;
    const t = performance.now() / 1000;
    for (const o of sim.objetos) {
      const m = refs.current.get(o.id);
      if (!m) continue;
      m.visible = o.estado !== "destruido";
      if (!m.visible) continue;
      const lerp = (p, q) => p + (q - p) * a;
      m.position.set(lerp(o.posPrevia.x, o.pos.x), lerp(o.posPrevia.y, o.pos.y), lerp(o.posPrevia.z, o.pos.z));
      m.rotation.set(lerp(o.rotPrevia.x, o.rot.x), lerp(o.rotPrevia.y, o.rot.y), lerp(o.rotPrevia.z, o.rot.z));
      const mat = m.material;
      // El brillo magnético solo aparece con control magnético (Magneto), no al sostener a mano (Hulk).
      const controlado = o.estado === "controlado" && o.magnetico;
      // 0.8: el metal conserva su aspecto (sin bloques violetas); el campo se ve en las líneas y
      // anillos de RenderPoderes, aquí sólo un leve reflejo frío al vibrar.
      mat.emissiveIntensity = controlado ? 0.04 + Math.max(0, Math.sin(t * 9 + o.ranura)) * 0.05 : 0;
      // Daño visible: se oscurece con la pérdida de resistencia.
      if (o.destructible && o.hpMax < 900) {
        mat.userData.base ??= mat.color.clone();
        mat.color.copy(mat.userData.base).multiplyScalar(0.55 + 0.45 * Math.max(0, o.hp / o.hpMax));
      }
      if (o.tipo === "nucleo") m.scale.setScalar(0.6 + 0.4 * Math.min(1, (sim.frame - (o.formado ?? 0)) / 20) * (1 + (sim.luchador(o.controlador)?.carga ?? 0) * 0.5));
    }
  });

  if (!mats) return null;
  const sim = juego.current.sim;
  return (
    <group>
      {ids.map((id) => {
        const o = sim.objetos.find((x) => x.id === id);
        if (!o || !TIPOS_OBJETO[o.tipo]) return null;
        return (
          <mesh key={id} ref={(m) => { if (m) refs.current.set(id, m); else refs.current.delete(id); }}
            geometry={geo[o.tipo]} material={mats[o.tipo].clone()} castShadow receiveShadow />
        );
      })}
    </group>
  );
}
