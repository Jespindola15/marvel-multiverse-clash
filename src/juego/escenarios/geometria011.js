import * as THREE from "three";
import { cajaMetrica, cilindroMetrico, uvMetricas } from "./recursos.js";
import { baseDe, esCaja } from "../fisicas/fisica.js";

// 0.11 · Geometría de apoyo para la manzana: paredes con UV en metros, rampas, barras y vigas
// entre dos puntos, escaleras y barandas. Todo cuadra con los colisionadores de datos.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Una pared plana (PlaneGeometry) mirando hacia `normal`, con UV en metros (u horizontal, v alto).
export function pared(ancho, alto, tamUV = 1) {
  const g = new THREE.PlaneGeometry(ancho, alto);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * ancho) / tamUV, (uv.getY(i) * alto) / tamUV);
  return g;
}

// Cuatro fachadas de un volumen (sin techo ni base), opcionalmente omitiendo caras: n s e o.
export function fachadas(grupo, { x0, x1, z0, z1, y0, y1 }, mat, omitir = "") {
  const w = x1 - x0, d = z1 - z0, h = y1 - y0, cy = (y0 + y1) / 2;
  const caras = [
    ["n", w, [(x0 + x1) / 2, cy, z1], 0], ["s", w, [(x0 + x1) / 2, cy, z0], Math.PI],
    ["e", d, [x1, cy, (z0 + z1) / 2], Math.PI / 2], ["o", d, [x0, cy, (z0 + z1) / 2], -Math.PI / 2],
  ];
  for (const [k, largo, p, rot] of caras) {
    if (omitir.includes(k)) continue;
    const m = new THREE.Mesh(pared(largo, h), mat);
    m.position.set(...p); m.rotation.y = rot; m.receiveShadow = true; m.castShadow = y1 > -1;
    grupo.add(m);
  }
}

// Plano horizontal con UV en metros (techos, cubiertas, calles).
export function plano(ancho, prof) {
  const g = new THREE.PlaneGeometry(ancho, prof);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
  return g;
}

// Prisma de rampa: caja cuyo tope sube de h0 a h a lo largo del eje, con espesor `grosor`
// bajo el tope (o hasta `base` si se indica). Coordenadas locales centradas en (x, z) del dato.
export function rampaGeo(o, grosor = null) {
  const g = new THREE.BoxGeometry(o.ancho, 1, o.prof, 1, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = o.eje === "x" ? x / o.ancho + 0.5 : z / o.prof + 0.5;
    const tope = o.h0 + (o.h - o.h0) * t;
    p.setY(i, y > 0 ? tope : grosor != null ? tope - grosor : baseDe(o));
  }
  g.computeVertexNormals();
  return uvMetricas(g);
}

// Cilindro entre dos puntos (tubos, barandas, diagonales de cerchas, cables rígidos).
export function barra(a, b, r, mat, seg = 8) {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const m = new THREE.Mesh(cilindroMetrico(r, r, L, seg), mat);
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Viga rectangular (perfil) entre dos puntos.
export function vigaEntre(a, b, ancho, alto, mat) {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const m = new THREE.Mesh(cajaMetrica(L, alto, ancho), mat);
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  const dir = d.normalize();
  m.quaternion.setFromUnitVectors(V(1, 0, 0), dir);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Extremos (en el mundo) del eje largo de un colisionador de caja o rampa, a la altura del tope.
export function ejeLargo(o) {
  const largoX = o.forma === "rampa" ? o.eje === "x" : o.ancho >= o.prof;
  const L = largoX ? o.ancho : o.prof;
  const hIni = o.forma === "rampa" ? o.h0 : o.h, hFin = o.h;
  const a = largoX ? [o.x - L / 2, hIni, o.z] : [o.x, hIni, o.z - L / 2];
  const b = largoX ? [o.x + L / 2, hFin, o.z] : [o.x, hFin, o.z + L / 2];
  return { a, b, L, largoX };
}

// Baranda metálica sobre un colisionador fino (pasamanos, travesaño y postes cada `paso`).
export function baranda(grupo, o, mat, paso = 1.25) {
  const { a, b, L } = ejeLargo(o);
  const top = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const arriba = (p, dy) => [p[0], p[1] + dy, p[2]];
  grupo.add(barra(arriba(top(0), -0.04), arriba(top(1), -0.04), 0.035, mat));
  grupo.add(barra(arriba(top(0), -0.5), arriba(top(1), -0.5), 0.022, mat));
  const n = Math.max(1, Math.round(L / paso));
  for (let k = 0; k <= n; k++) { const p = top(k / n); grupo.add(barra(arriba(p, -1.0), arriba(p, -0.02), 0.028, mat, 6)); }
}

// Escalera visual sobre una rampa (peldaños + zancas), para escaleras de incendio y puentes.
export function peldanos(grupo, o, matPeldano, matZanca, huella = 0.32) {
  const { a, b, L, largoX } = ejeLargo(o);
  const n = Math.max(2, Math.round(L / huella));
  const ancho = largoX ? o.prof : o.ancho;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const m = new THREE.Mesh(largoX ? cajaMetrica(L / n + 0.02, 0.05, ancho) : cajaMetrica(ancho, 0.05, L / n + 0.02), matPeldano);
    m.position.set(p[0], p[1] - 0.03, p[2]); m.castShadow = true; m.receiveShadow = true;
    grupo.add(m);
  }
  for (const s of [-1, 1]) {
    const off = (ancho / 2 - 0.05) * s;
    const da = largoX ? [0, 0, off] : [off, 0, 0];
    grupo.add(vigaEntre([a[0] + da[0], a[1] - 0.18, a[2] + da[2]], [b[0] + da[0], b[1] - 0.18, b[2] + da[2]], 0.06, 0.3, matZanca));
  }
}

// Caja visual de un colisionador (cilindro o caja) entre su base y su tope.
export function volumen(o, mat, recorte = 0) {
  const base = Math.max(baseDe(o), -60), alto = o.h - base;
  const m = new THREE.Mesh(esCaja(o) ? cajaMetrica(o.ancho - recorte, alto, o.prof - recorte) : cilindroMetrico(o.r - recorte, o.r - recorte, alto, 24), mat);
  m.position.set(o.x, base + alto / 2, o.z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Tubo de cable colgante entre dos puntos (catenaria aproximada con una parábola).
export function cable(a, b, caida, r, mat) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - caida * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5, false), mat);
  m.castShadow = false;
  return m;
}

// Lienzo de cartel luminoso (marcas ficticias del proyecto).
export function texturaTexto(texto, { ancho = 1024, alto = 256, color = "#ff3fa4", fondo = null, fuente = "900 170px Barlow Condensed, Impact, sans-serif", resplandor = 28 } = {}) {
  const c = document.createElement("canvas"); c.width = ancho; c.height = alto;
  const g = c.getContext("2d");
  if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, ancho, alto); }
  g.font = fuente; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = color; g.shadowBlur = resplandor; g.fillStyle = color;
  g.fillText(texto, ancho / 2, alto / 2 + 6);
  g.shadowBlur = 0; g.fillStyle = "#fff6fb"; g.globalAlpha = 0.85; g.fillText(texto, ancho / 2, alto / 2 + 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
