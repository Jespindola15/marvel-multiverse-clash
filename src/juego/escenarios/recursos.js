import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

// Formato de recursos: "ktx2" (por defecto: KTX2 + GLB + HDR) o "web" (WebP y sin
// GLB/HDR, para hostings que solo sirven formatos web). Se elige al compilar.
export const FORMATO = import.meta.env?.VITE_FORMATO_RECURSOS === "web" ? "web" : "ktx2";

// Cargadores compartidos del escenario: un único KTX2Loader (transcoder Basis
// servido localmente en ./basis/, funciona offline y en Electron) y una caché
// de texturas para no subir dos veces la misma imagen a la GPU.
let ktx2 = null;
// Modelos del escenario (GLB con KTX2 + meshopt), compartidos entre componentes: una sola
// descarga y una sola subida a GPU por archivo.
const cacheModelos = new Map();
export function cargarModeloEscenario(gl, id) {
  if (FORMATO === "web") return Promise.resolve(null);
  if (!cacheModelos.has(id)) {
    cacheModelos.set(id, import("three/examples/jsm/loaders/GLTFLoader.js").then(async ({ GLTFLoader }) => {
      const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
      const g = await new GLTFLoader().setKTX2Loader(cargadorKTX2(gl)).setMeshoptDecoder(MeshoptDecoder).loadAsync(`./escenario/modelos/${id}.glb`);
      return g.scene;
    }).catch(() => null));
  }
  return cacheModelos.get(id);
}

export function cargadorKTX2(gl) {
  if (!ktx2) {
    ktx2 = new KTX2Loader().setTranscoderPath("./basis/");
    ktx2.detectSupport(gl);
    // Diagnóstico: ?ktx2=rgba fuerza texturas sin comprimir (los rasterizadores por
    // software decodifican formatos GPU texel a texel y distorsionan las mediciones).
    if (typeof location !== "undefined" && new URLSearchParams(location.search).get("ktx2") === "rgba") {
      for (const k of Object.keys(ktx2.workerConfig)) if (k.endsWith("Supported")) ktx2.workerConfig[k] = false;
    }
  }
  return ktx2;
}

const cache = new Map();
const cargadorWeb = new THREE.TextureLoader();
export function texturaKTX2(gl, url, { srgb = false, repetir = 1, anisotropia = 8 } = {}) {
  const clave = `${url}|${repetir}`;
  if (cache.has(clave)) return cache.get(clave);
  const cargador = FORMATO === "web" ? cargadorWeb : cargadorKTX2(gl);
  if (FORMATO === "web") url = url.replace(/\.ktx2$/, ".webp");
  const promesa = new Promise((ok, mal) => cargador.load(url, (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.min(anisotropia, gl.capabilities.getMaxAnisotropy());
    t.repeat.set(repetir, repetir);
    ok(t);
  }, undefined, mal));
  cache.set(clave, promesa);
  return promesa;
}

// Material PBR completo (color sRGB + normal + ARM empaquetado: AO/rugosidad/metal).
// `tamano` = metros que cubre una repetición de la textura (las geometrías usan UV en metros).
export async function materialPBR(gl, nombre, { tamano = 2, emision = false, ...props } = {}) {
  const base = `./escenario/texturas/${nombre}`;
  const rep = 1 / tamano;
  const [map, normalMap, arm, emissiveMap] = await Promise.all([
    texturaKTX2(gl, `${base}_color.ktx2`, { srgb: true, repetir: rep }),
    texturaKTX2(gl, `${base}_normal.ktx2`, { repetir: rep }),
    texturaKTX2(gl, `${base}_arm.ktx2`, { repetir: rep }),
    emision ? texturaKTX2(gl, `${base}_emision.ktx2`, { srgb: true, repetir: rep }) : null,
  ]);
  return new THREE.MeshStandardMaterial({
    map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm, aoMapIntensity: 0.9,
    roughness: 1, metalness: 1,
    ...(emissiveMap ? { emissiveMap, emissive: new THREE.Color("#ffd9a8"), emissiveIntensity: 1.4 } : {}),
    ...props,
  });
}

// Reescribe las UV de una geometría en metros (proyección por caras), para que una
// misma textura conserve su escala real en cualquier tamaño de pieza.
export function uvMetricas(geo, { cilindro = false } = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny > 0.7) { u = x; v = z; }
    else if (cilindro) { const r = Math.hypot(x, z); u = Math.atan2(z, x) * r; v = y; }
    else if (nx > nz) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

export const cajaMetrica = (w, h, d) => uvMetricas(new THREE.BoxGeometry(w, h, d));
export const cilindroMetrico = (r1, r2, h, seg = 32) => uvMetricas(new THREE.CylinderGeometry(r1, r2, h, seg), { cilindro: true });

const ARREGLO_ESCALA = { steel_frame_shelves_01: 0.1 };

// Clona una pieza (nodo con nombre) de un kit modular y la recentra en su base.
export function pieza(escena, nombre) {
  if (!escena) return null;
  let nodo = null;
  escena.traverse((o) => { if (!nodo && o.name === nombre) nodo = o; });
  if (!nodo) { console.warn(`[escenario] pieza no encontrada: ${nombre}`); return new THREE.Group(); }
  const c = nodo.clone(true);
  c.position.set(0, 0, 0);
  // 0.11: piezas con escala de origen errónea (Poly Haven exporta las estanterías ×10).
  if (ARREGLO_ESCALA[nombre]) c.scale.multiplyScalar(ARREGLO_ESCALA[nombre]);
  c.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(c);
  const centro = caja.getCenter(new THREE.Vector3());
  const g = new THREE.Group();
  c.position.set(-centro.x, -caja.min.y, -centro.z);
  g.add(c);
  g.userData.tamano = caja.getSize(new THREE.Vector3());
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Fusión de geometría estática por material: un grupo con decenas de piezas (postes,
// cornisas, edificios modulares) pasa a una malla por material y conjunto de atributos.
// Reduce draw calls sin cambiar el aspecto. Las mallas multimaterial se conservan tal cual.
export function fusionarEstatico(raiz) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const lotes = new Map();
  const conservar = [];
  raiz.traverse((o) => {
    if (o.isLight) { conservar.push(o); return; }
    if (!o.isMesh) return;
    for (let q = o; q && q !== raiz; q = q.parent) if (!q.visible) return; // ocultas: fuera
    if (Array.isArray(o.material) || o.isInstancedMesh || o.isSkinnedMesh) { conservar.push(o); return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    // Los GLB con meshopt traen atributos cuantizados (Int16/Int8 normalizados): se pasan a
    // Float32 ANTES de transformar (si no, applyMatrix4 recorta los valores al rango del entero)
    // y para poder fusionarlos con geometría procedural.
    for (const [k, a] of Object.entries(g.attributes)) {
      if (a.array instanceof Float32Array && !a.normalized) continue;
      const f = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
      g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
    }
    const mat = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(mat);
    // Piezas espejadas (escala negativa): se invierte el orden de los vértices para conservar
    // las caras frontales.
    if (mat.determinant() < 0) for (const a of Object.values(g.attributes)) {
      const n = a.itemSize, arr = a.array;
      for (let t = 0; t < a.count; t += 3) for (let c = 0; c < n; c++) { const i1 = (t + 1) * n + c, i2 = (t + 2) * n + c; const tmp = arr[i1]; arr[i1] = arr[i2]; arr[i2] = tmp; }
    }
    // Atributos comunes mínimos para poder fusionar piezas de orígenes distintos.
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "tangent"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const clave = `${o.material.uuid}|${Object.keys(g.attributes).sort().join(",")}`;
    if (!lotes.has(clave)) lotes.set(clave, { material: o.material, geos: [], sombra: false });
    const l = lotes.get(clave); l.geos.push(g); l.sombra ||= o.castShadow;
  });
  const salida = new THREE.Group();
  for (const { material, geos, sombra } of lotes.values()) {
    const g = mergeGeometries(geos, false);
    if (!g) continue;
    const m = new THREE.Mesh(g, material);
    m.castShadow = sombra; m.receiveShadow = true;
    salida.add(m);
  }
  for (const o of conservar) {
    const c = o.clone();
    c.matrix.multiplyMatrices(inv, o.matrixWorld);
    c.matrix.decompose(c.position, c.quaternion, c.scale);
    salida.add(c);
  }
  return salida;
}
