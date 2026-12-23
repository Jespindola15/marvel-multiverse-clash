import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { crearRng } from "../motor/vec.js";
import { fusionarEstatico, pieza } from "./recursos.js";
import { CALLE } from "./visual011.js";
import { plano } from "./geometria011.js";

// 0.11 · Ciudad alrededor de la manzana.
//  - Cuadrícula de manzanas reales (60 m + calles de 16 m) a nivel de calle (−46 m): calles con
//    asfalto y marcas viales, veredas, faroles, autos estacionados y tráfico ambiental.
//  - Skyline con arquetipos distintos (ladrillo de media altura, torres de vidrio con
//    retranqueos, torres art déco con corona y aguja) instanciados por material: una sola
//    llamada de dibujo por fachada. Las ventanas se encienden por celdas con un patrón
//    pseudoaleatorio propio de cada edificio (iluminación selectiva, no fachadas uniformes).
//  - Tanques de agua y equipos en los techos (instancias), helicópteros lejanos con balizas,
//    vapor de las calles y techos, niebla por distancia (en ArenaManzana).
// Todo queda por debajo o lejos de la zona de combate: no tiene colisión.

const PASO = 76, CALLE_ANCHO = 16;               // manzana + calle
const CANT = { baja: 0.45, media: 0.75, alta: 1 };
const CENTRO = { x: 10, z: 8.5 };                // centro de nuestra manzana

// Material de fachada instanciado: UV en metros desde la posición mundial y ventanas
// encendidas por celdas (semilla por instancia en el color de instancia: r = ocupación).
function materialSkyline(base, { vidrio = false } = {}) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vTecho; varying vec2 vUvM; varying float vSemilla; varying float vOcup;")
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
        vec4 mP = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 mN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vec2 uvM = abs(mN.y) > 0.7 ? mP.xz : (abs(mN.x) > abs(mN.z) ? mP.zy : mP.xy);
        vUvM = uvM;
        vTecho = abs(mN.y) > 0.7 ? 1.0 : 0.0;
        vSemilla = instanceColor.g * 97.0 + instanceColor.b * 13.0;
        vOcup = instanceColor.r;
        #ifdef USE_MAP
          vMapUv = (mapTransform * vec3(uvM, 1.0)).xy;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = (normalMapTransform * vec3(uvM, 1.0)).xy;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = (emissiveMapTransform * vec3(uvM, 1.0)).xy;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = (roughnessMapTransform * vec3(uvM, 1.0)).xy;
        #endif
        #ifdef USE_METALNESSMAP
          vMetalnessMapUv = (metalnessMapTransform * vec3(uvM, 1.0)).xy;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv = (aoMapTransform * vec3(uvM, 1.0)).xy;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying float vTecho; varying vec2 vUvM; varying float vSemilla; varying float vOcup;
        float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      // El color de instancia lleva la semilla de las ventanas: no tiñe la fachada.
      .replace("#include <color_fragment>", "")
      .replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.085, 0.095), vTecho);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          // Celdas de ~3 m (una oficina): encendida o apagada según la ocupación del edificio.
          vec2 celda = floor(vUvM / vec2(3.1, 3.4));
          float on = step(hash21(celda + vSemilla), vOcup);
          float tibia = hash21(celda * 1.7 + vSemilla);
          ${vidrio ? `
          vec2 f = fract(vUvM / vec2(3.1, 3.4));
          float ventana = step(0.08, f.x) * step(f.x, 0.92) * step(0.18, f.y) * step(f.y, 0.86);
          totalEmissiveRadiance = mix(vec3(1.0, 0.83, 0.58), vec3(0.8, 0.9, 1.0), step(0.7, tibia)) * ventana * on * 0.9;` : `
          totalEmissiveRadiance *= on * mix(0.75, 1.25, tibia);`}
          totalEmissiveRadiance *= (1.0 - vTecho);
        }`);
  };
  m.customProgramCacheKey = () => `skyline-011-${vidrio}`;
  return m;
}

// Matrices de las piezas de un modelo (con varias mallas) para instanciarlo.
function instanciarModelo(raiz, matrices, { sombra = false } = {}) {
  const g = new THREE.Group();
  if (!raiz || !matrices.length) return g;
  raiz.updateMatrixWorld(true);
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, matrices.length);
    const local = o.matrixWorld.clone();
    matrices.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, local)));
    im.instanceMatrix.needsUpdate = true; im.castShadow = sombra; im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  });
  return g;
}

function farolBajo(M) {
  const g = new THREE.Group();
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6, 6).translate(0, 3, 0), M.acero); g.add(poste);
  const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.6).translate(0, 5.9, 0.75), M.acero); g.add(brazo);
  const cabeza = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.6).translate(0, 5.82, 1.45), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.7), toneMapped: false })); g.add(cabeza);
  return g;
}
function autoBajo() {
  const g = new THREE.Group();
  const carroceria = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 4.4).translate(0, 0.55, 0), carroceria); g.add(cuerpo);
  const cabina = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.2).translate(0, 1.2, -0.2), new THREE.MeshStandardMaterial({ color: "#1b2229", roughness: 0.15, metalness: 0.8 })); g.add(cabina);
  return g;
}

export function Ciudad011({ M, modelos, calidad = "alta", acimutSol = 0, juego }) {
  const k = CANT[calidad] ?? 0.75;

  // ------------------------------------------------------------------ plan de la ciudad
  const plan = useMemo(() => {
    const r = crearRng(311);
    const lotes = { fachadas: M.fachadas.map(() => []), tanques: [], ac: [], coronas: [], agujas: [], verdes: [] };
    const R = 6; // manzanas a cada lado
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      if (i === 0 && j === 0) continue; // nuestra manzana
      const cx = CENTRO.x + i * PASO, cz = CENTRO.z + j * PASO, dist = Math.hypot(i, j) * PASO;
      if (dist > 460) continue;
      const ang = Math.atan2(cx - CENTRO.x, cz - CENTRO.z);
      const haciaSol = Math.cos(ang - acimutSol) > 0.75;
      // Lotes: la manzana se parte en 1–4 edificios.
      const div = r() < 0.35 ? 1 : r() < 0.6 ? 2 : 4;
      const lado = PASO - CALLE_ANCHO;
      const sub = div === 1 ? [[0, 0, lado, lado]] : div === 2 ? [[-lado / 4, 0, lado / 2, lado], [lado / 4, 0, lado / 2, lado]] : [[-lado / 4, -lado / 4, lado / 2, lado / 2], [lado / 4, -lado / 4, lado / 2, lado / 2], [-lado / 4, lado / 4, lado / 2, lado / 2], [lado / 4, lado / 4, lado / 2, lado / 2]];
      for (const [ox, oz, w0, d0] of sub) {
        if (r() > k && dist > 160) continue;
        const w = w0 - 1.5 - r() * 4, d = d0 - 1.5 - r() * 4;
        const x = cx + ox, z = cz + oz;
        // Arquetipo según el barrio: "midtown" al norte (torres altas), ladrillo en el resto.
        const midtown = Math.cos(ang - 1.2) > 0.55 && dist > 120;
        const tirada = r();
        const arquetipo = midtown ? (tirada < 0.55 ? "vidrio" : tirada < 0.85 ? "deco" : "ladrillo") : (tirada < 0.62 ? "ladrillo" : tirada < 0.85 ? "vidrio" : "deco");
        let alto = arquetipo === "ladrillo" ? 18 + r() * 36 : arquetipo === "vidrio" ? 60 + r() * 120 : 70 + r() * 110;
        if (midtown) alto *= 1.25;
        if (dist < 100) alto = Math.min(alto, 30 + r() * 40);   // vecinos inmediatos: no tapan la arena
        if (haciaSol) alto *= 0.55;                            // el atardecer queda a la vista
        const top = CALLE + alto;
        const mats = { ladrillo: [0, 1, 4, 8, 9], vidrio: [5, 6, 11, 12], deco: [10, 2, 3, 7] }[arquetipo];
        const mi = mats[Math.floor(r() * mats.length)];
        const ocup = 0.18 + r() * 0.45, semilla = r(), semilla2 = r();
        const tramo = (x0, z0, ww, dd, y0, y1) => lotes.fachadas[mi].push({ x: x0, z: z0, w: ww, d: dd, y0, y1, ocup, semilla, semilla2, rot: 0 });
        if (arquetipo === "ladrillo") {
          tramo(x, z, w, d, CALLE, top);
          if (r() < 0.7 && dist < 300) lotes.tanques.push({ x: x + (r() - 0.5) * w * 0.5, y: top, z: z + (r() - 0.5) * d * 0.5, s: 0.9 + r() * 0.5, ry: r() * 6 });
          if (dist < 200) for (let n = 0; n < 2; n++) lotes.ac.push({ x: x + (r() - 0.5) * w * 0.6, y: top, z: z + (r() - 0.5) * d * 0.6, ry: r() * 6 });
          if (r() < 0.25) lotes.verdes.push({ x, y: top + 0.05, z, w: w * 0.5, d: d * 0.4 });
        } else {
          // Retranqueos: dos o tres cuerpos escalonados y corona o aguja.
          const n = arquetipo === "deco" ? 3 : 2;
          let y0 = CALLE, ww = w, dd = d;
          for (let t = 0; t < n; t++) {
            const y1 = t === n - 1 ? top : y0 + (top - CALLE) * (t === 0 ? 0.55 : 0.28);
            tramo(x, z, ww, dd, y0, y1);
            y0 = y1; ww *= arquetipo === "deco" ? 0.72 : 0.8; dd *= arquetipo === "deco" ? 0.72 : 0.8;
          }
          if (arquetipo === "deco") { lotes.coronas.push({ x, z, y: top, w: ww, d: dd }); lotes.agujas.push({ x, z, y: top + 6, h: 10 + r() * 26 }); }
          else if (r() < 0.4) lotes.agujas.push({ x, z, y: top, h: 6 + r() * 10 });
        }
      }
    }
    return lotes;
  }, [M.fachadas, acimutSol, k]);

  // Instancias de fachada (una InstancedMesh por material).
  const skyline = useMemo(() => plan.fachadas.map((lista, i) => {
    if (!lista.length) return null;
    const base = M.fachadas[i];
    const mat = materialSkyline(base, { vidrio: !base.emissiveMap });
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, lista.length);
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    lista.forEach((b, n) => {
      m4.compose(new THREE.Vector3(b.x, (b.y0 + b.y1) / 2, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.y1 - b.y0, b.d));
      im.setMatrixAt(n, m4);
      im.setColorAt(n, c.setRGB(b.ocup, b.semilla, b.semilla2));
    });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false;
    return im;
  }).filter(Boolean), [plan, M.fachadas]);

  // Techos de la ciudad: tanques de agua y equipos (instanciados), coronas y agujas.
  const techos = useMemo(() => {
    const g = new THREE.Group();
    const mat = (o) => new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.ry ?? 0, 0)), new THREE.Vector3().setScalar(o.s ?? 1));
    const tq = pieza(modelos.props_cc0, "Rooftop_Watertower");
    if (tq?.userData.tamano) { const e = 9 / tq.userData.tamano.y; g.add(instanciarModelo(tq, plan.tanques.map((o) => mat({ ...o, s: (o.s ?? 1) * e })))); }
    const ac = pieza(modelos.props_cc0, "AC_Unit_OutDoor");
    if (ac?.userData.tamano) g.add(instanciarModelo(ac, plan.ac.map((o) => mat({ ...o, s: 1.8 }))));
    const corona = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.72, 1, 4, 1).rotateY(Math.PI / 4), M.metal, Math.max(1, plan.coronas.length));
    plan.coronas.forEach((c, i) => corona.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y + 3, c.z), new THREE.Quaternion(), new THREE.Vector3(c.w * 0.9, 6, c.d * 0.9))));
    corona.count = plan.coronas.length; corona.instanceMatrix.needsUpdate = true; g.add(corona);
    const aguja = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6), M.acero, Math.max(1, plan.agujas.length));
    plan.agujas.forEach((a, i) => aguja.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(a.x, a.y + a.h / 2, a.z), new THREE.Quaternion(), new THREE.Vector3(1.2, a.h, 1.2))));
    aguja.count = plan.agujas.length; aguja.instanceMatrix.needsUpdate = true; g.add(aguja);
    // Balizas rojas en las agujas (parpadean juntas, como en las ciudades reales).
    const baliza = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.4, 0.3), toneMapped: false }), Math.max(1, plan.agujas.length));
    plan.agujas.forEach((a, i) => baliza.setMatrixAt(i, new THREE.Matrix4().makeTranslation(a.x, a.y + a.h + 0.4, a.z)));
    baliza.count = plan.agujas.length; baliza.instanceMatrix.needsUpdate = true; baliza.userData.baliza = true; g.add(baliza);
    // Techos verdes (vegetación en terrazas lejanas).
    const verde = new THREE.MeshStandardMaterial({ color: "#3d5a2e", roughness: 1 });
    const vv = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.4, 1), verde, Math.max(1, plan.verdes.length));
    plan.verdes.forEach((v, i) => vv.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(v.x, v.y + 0.2, v.z), new THREE.Quaternion(), new THREE.Vector3(v.w, 1, v.d))));
    vv.count = plan.verdes.length; vv.instanceMatrix.needsUpdate = true; g.add(vv);
    g.traverse((o) => { o.frustumCulled = false; });
    return g;
  }, [plan, modelos, M]);

  // ------------------------------------------------------------------ calles
  const calles = useMemo(() => {
    const g = new THREE.Group();
    const piso = new THREE.Mesh(plano(1100, 1100), M.asfalto); piso.position.set(CENTRO.x, CALLE, CENTRO.z); piso.receiveShadow = true; g.add(piso);
    // Veredas (losas elevadas 15 cm) de cada manzana cercana, con bordillo.
    const vereda = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.15, 1), M.vereda, 13 * 13);
    let n = 0;
    const lado = PASO - CALLE_ANCHO;
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      if (Math.hypot(i, j) * PASO > 470) continue;
      vereda.setMatrixAt(n++, new THREE.Matrix4().compose(new THREE.Vector3(CENTRO.x + i * PASO, CALLE + 0.075, CENTRO.z + j * PASO), new THREE.Quaternion(), new THREE.Vector3(lado + 7, 1, lado + 7)));
    }
    vereda.count = n; vereda.instanceMatrix.needsUpdate = true; vereda.receiveShadow = true;
    // Las UV de la vereda en metros (textura de baldosas).
    vereda.material = M.vereda.clone(); vereda.material.map = M.vereda.map; g.add(vereda);
    // Marcas viales: doble amarilla en el eje y pasos de cebra en los cruces cercanos.
    const lienzo = document.createElement("canvas"); lienzo.width = 64; lienzo.height = 512;
    const c = lienzo.getContext("2d"); c.fillStyle = "#e3b21f"; c.fillRect(22, 0, 6, 512); c.fillRect(36, 0, 6, 512);
    const tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 60);
    const linea = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = -6; i <= 6; i++) {
      const xs = CENTRO.x + (i + 0.5) * PASO, zs = CENTRO.z + (i + 0.5) * PASO;
      const v = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1000).rotateX(-Math.PI / 2), linea); v.position.set(xs, CALLE + 0.02, CENTRO.z); g.add(v);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1000).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), linea); h.position.set(CENTRO.x, CALLE + 0.02, zs); g.add(h);
    }
    const cebra = document.createElement("canvas"); cebra.width = 256; cebra.height = 64;
    const cc = cebra.getContext("2d"); for (let x = 0; x < 256; x += 32) { cc.fillStyle = "#e8e6df"; cc.fillRect(x + 4, 0, 18, 64); }
    const texC = new THREE.CanvasTexture(cebra); texC.colorSpace = THREE.SRGBColorSpace;
    const matC = new THREE.MeshStandardMaterial({ map: texC, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [i, j] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const x = CENTRO.x + (i + 0.5) * PASO, z = CENTRO.z + (j + 0.5) * PASO;
      for (const [dx, dz, rot] of [[0, 10, 0], [0, -10, 0], [10, 0, Math.PI / 2], [-10, 0, Math.PI / 2]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(CALLE_ANCHO - 2, 3.5).rotateX(-Math.PI / 2), matC);
        m.rotation.y = rot; m.position.set(x + dx, CALLE + 0.03, z + dz); g.add(m);
      }
    }
    // Faroles y autos estacionados en las cuadras cercanas: mallas propias de pocos polígonos
    // (desde la azotea se ven a 46 m; el modelo de Poly Haven tiene 30 mil triángulos por farol).
    const farol = farolBajo(M), auto = autoBajo();
    const r = crearRng(77), mf = [], ma = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const cx = CENTRO.x + i * PASO, cz = CENTRO.z + j * PASO, s = lado / 2 + 2.6;
      for (let t = -s + 6; t < s - 4; t += 14) {
        for (const [x, z, ry] of [[cx + t, cz + s, Math.PI], [cx + t, cz - s, 0], [cx + s, cz + t, -Math.PI / 2], [cx - s, cz + t, Math.PI / 2]]) {
          mf.push(new THREE.Matrix4().compose(new THREE.Vector3(x, CALLE + 0.15, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1.3, 1.3, 1.3)));
          if (r() < 0.5) {
            const ox = Math.sin(ry) * -2.6, oz = Math.cos(ry) * -2.6;
            ma.push(new THREE.Matrix4().compose(new THREE.Vector3(x + ox + 3, CALLE, z + oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1)));
          }
        }
      }
    }
    g.add(instanciarModelo(farol, mf));
    const autos = instanciarModelo(auto, ma);
    autos.traverse((o) => { if (o.isInstancedMesh) { const c = new THREE.Color(); for (let i = 0; i < o.count; i++) o.setColorAt(i, c.setHSL((i * 0.137) % 1, 0.3, 0.22 + ((i * 7) % 5) * 0.07)); } });
    g.add(autos);
    // Contenedor y cajas en los callejones de la manzana.
    for (const [x, z, ry] of [[23, -8, 0], [23, 18, Math.PI / 2], [-5, 19.2, 0]]) { const d = pieza(modelos.props_cc0, "Dumpster"); if (d?.userData.tamano) { d.position.set(x, CALLE, z); d.rotation.y = ry; g.add(d); } }
    const f = fusionarEstatico(g);
    f.traverse((o) => { o.castShadow = false; });
    return f;
  }, [M, modelos]);

  // ------------------------------------------------------------------ tráfico y helicópteros
  const nAutos = Math.round(110 * k);
  const trafico = useMemo(() => {
    const r = crearRng(5);
    const autos = Array.from({ length: nAutos }, () => {
      const eje = r() < 0.5 ? "x" : "z", calle = Math.round((r() - 0.5) * 10) + 0.5, sentido = r() < 0.5 ? 1 : -1;
      return { eje, fijo: (eje === "x" ? CENTRO.z : CENTRO.x) + calle * PASO + sentido * 3.4, t: (r() - 0.5) * 900, v: (9 + r() * 7) * sentido, color: new THREE.Color().setHSL(r(), 0.35 + r() * 0.3, 0.18 + r() * 0.35) };
    });
    const cuerpo = new THREE.InstancedMesh(new THREE.BoxGeometry(1.85, 1.35, 4.4).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 }), nAutos);
    const faros = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.2), toneMapped: false }), nAutos);
    const pilotos = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.16, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.15, 0.1), toneMapped: false }), nAutos);
    autos.forEach((a, i) => cuerpo.setColorAt(i, a.color));
    for (const m of [cuerpo, faros, pilotos]) m.frustumCulled = false;
    return { autos, cuerpo, faros, pilotos };
  }, [nAutos]);

  const helis = useMemo(() => {
    const n = calidad === "baja" ? 1 : 3;
    const cuerpoM = new THREE.MeshStandardMaterial({ color: "#20262e", roughness: 0.4, metalness: 0.6 });
    const roja = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.3, 0.2), toneMapped: false });
    const blanca = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4), toneMapped: false });
    return Array.from({ length: n }, (_, i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CapsuleGeometry(1.0, 2.6, 4, 8).rotateX(Math.PI / 2), cuerpoM));
      const cola = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 5, 6).rotateX(Math.PI / 2), cuerpoM); cola.position.z = -4; g.add(cola);
      const rotor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 0.35), cuerpoM); rotor.position.y = 1.3; rotor.userData.rotor = true; g.add(rotor);
      const rotor2 = rotor.clone(); rotor2.rotation.y = Math.PI / 2; rotor2.userData.rotor = true; g.add(rotor2);
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), roja); l1.position.set(0, -1, 0); l1.userData.baliza = true; g.add(l1);
      const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), blanca); l2.position.set(0, 0, -6.4); l2.userData.blanca = true; g.add(l2);
      return { g, radio: 230 + i * 90, alto: 95 + i * 40, vel: 0.045 + i * 0.012, fase: i * 2.1, cx: CENTRO.x + (i - 1) * 120, cz: CENTRO.z + 80 - i * 60 };
    });
  }, [calidad]);

  // ------------------------------------------------------------------ vapor
  const vapor = useMemo(() => {
    const tex = new THREE.TextureLoader().load("./vfx/humo.webp");
    const mat = new THREE.SpriteMaterial({ map: tex, color: "#d8d2cc", transparent: true, opacity: 0.0, depthWrite: false, fog: true });
    const fuentes = [[23, CALLE + 0.2, -3], [10, CALLE + 0.2, 41], [-28, CALLE + 0.2, 8], [-13.6, 3.6, -9.8], [8, 0.9, -15.4], [33.6, 7.6, 6.2], [-12.0, 3.8, 11.8], [50, CALLE + 0.2, -20]];
    const n = calidad === "baja" ? 14 : 40;
    const sprites = Array.from({ length: n }, (_, i) => {
      const s = new THREE.Sprite(mat.clone()); s.userData = { f: fuentes[i % fuentes.length], t: (i / n) * 6, vida: 6 };
      return s;
    });
    return { sprites, fuentes };
  }, [calidad]);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), e: new THREE.Euler() }), []);
  const refTrafico = useRef();
  useLayoutEffect(() => {
    const g = refTrafico.current; if (!g) return;
    g.add(trafico.cuerpo, trafico.faros, trafico.pilotos);
    return () => g.remove(trafico.cuerpo, trafico.faros, trafico.pilotos);
  }, [trafico]);

  useFrame(({ clock }, dtReal) => {
    const dt = Math.min(dtReal, 0.05), t = clock.elapsedTime;
    const { autos, cuerpo, faros, pilotos } = trafico;
    autos.forEach((a, i) => {
      a.t += a.v * dt; if (a.t > 470) a.t -= 940; if (a.t < -470) a.t += 940;
      const x = a.eje === "x" ? CENTRO.x + a.t : a.fijo, z = a.eje === "x" ? a.fijo : CENTRO.z + a.t;
      const ry = a.eje === "x" ? (a.v > 0 ? Math.PI / 2 : -Math.PI / 2) : (a.v > 0 ? 0 : Math.PI);
      tmp.q.setFromEuler(tmp.e.set(0, ry, 0));
      tmp.m.compose(tmp.v.set(x, CALLE, z), tmp.q, new THREE.Vector3(1, 1, 1)); cuerpo.setMatrixAt(i, tmp.m);
      const fx = Math.sin(ry), fz = Math.cos(ry);
      tmp.m.compose(tmp.v.set(x + fx * 2.22, CALLE + 0.8, z + fz * 2.22), tmp.q, new THREE.Vector3(1, 1, 1)); faros.setMatrixAt(i, tmp.m);
      tmp.m.compose(tmp.v.set(x - fx * 2.22, CALLE + 0.85, z - fz * 2.22), tmp.q, new THREE.Vector3(1, 1, 1)); pilotos.setMatrixAt(i, tmp.m);
    });
    cuerpo.instanceMatrix.needsUpdate = faros.instanceMatrix.needsUpdate = pilotos.instanceMatrix.needsUpdate = true;
    if (cuerpo.instanceColor) cuerpo.instanceColor.needsUpdate = false;
    for (const h of helis) {
      const a = h.fase + t * h.vel;
      h.g.position.set(h.cx + Math.cos(a) * h.radio, CALLE + h.alto + Math.sin(t * 0.3 + h.fase) * 4, h.cz + Math.sin(a) * h.radio);
      h.g.rotation.y = -a; h.g.rotation.z = 0.08;
      h.g.children.forEach((c) => {
        if (c.userData.rotor) c.rotation.y += dt * 40;
        if (c.userData.baliza) c.visible = Math.sin(t * 5 + h.fase) > 0.3;
        if (c.userData.blanca) c.visible = Math.sin(t * 7 + h.fase * 2) > 0.85;
      });
    }
    for (const s of vapor.sprites) {
      const u = s.userData; u.t += dt;
      if (u.t > u.vida) { u.t = 0; }
      const k2 = u.t / u.vida, f = u.f;
      s.position.set(f[0] + Math.sin(u.t * 0.7 + f[2]) * 0.6 + k2 * 1.6, f[1] + k2 * 5.5, f[2] + Math.cos(u.t * 0.5) * 0.4);
      s.scale.setScalar(1.2 + k2 * 4.2);
      s.material.opacity = Math.sin(Math.PI * k2) * 0.28;
      s.material.rotation = u.t * 0.2;
    }
    techos.traverse((o) => { if (o.userData?.baliza) o.visible = Math.sin(t * 2.2) > 0; });
  });

  return (
    <>
      {skyline.map((im, i) => <primitive key={i} object={im} />)}
      <primitive object={techos} />
      <primitive object={calles} />
      <group ref={refTrafico} />
      {helis.map((h, i) => <primitive key={i} object={h.g} />)}
      {vapor.sprites.map((s, i) => <primitive key={i} object={s} />)}
    </>
  );
}
