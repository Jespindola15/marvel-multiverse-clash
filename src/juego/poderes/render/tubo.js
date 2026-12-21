import * as THREE from "three";

// Malla tubular deformable con un número fijo de segmentos: se reescribe el buffer cada
// frame (sin crear geometría nueva). Sirve para tentáculos, telarañas, cables, ataduras y
// cuerdas de balanceo. Los puntos de control se interpolan con Catmull-Rom y el grosor
// varía a lo largo (base gruesa → punta fina en los tentáculos).
export class Tubo {
  constructor(material, { segmentos = 28, lados = 7 } = {}) {
    this.S = segmentos; this.L = lados;
    const n = (segmentos + 1) * (lados + 1);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i < segmentos; i++) for (let j = 0; j < lados; j++) {
      const a = i * (lados + 1) + j, b = a + lados + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    for (let i = 0; i <= segmentos; i++) for (let j = 0; j <= lados; j++) { const k = i * (lados + 1) + j; uv[k * 2] = j / lados; uv[k * 2 + 1] = i / segmentos; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.malla = new THREE.Mesh(g, material);
    this.malla.frustumCulled = false;
    this.malla.visible = false;
    this.curva = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], false, "centripetal");
    this._p = []; for (let i = 0; i <= segmentos; i++) this._p.push(new THREE.Vector3());
    this._t = new THREE.Vector3(); this._n = new THREE.Vector3(); this._b = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
  }

  // puntos: Vector3[] (≥2); radio(t) → grosor en t∈[0,1]
  actualizar(puntos, radio) {
    if (puntos.length === 2) { const m = puntos[0].clone().lerp(puntos[1], 0.5); puntos = [puntos[0], m, puntos[1]]; }
    this.curva.points = puntos;
    const S = this.S, L = this.L;
    for (let i = 0; i <= S; i++) this.curva.getPoint(i / S, this._p[i]);
    const pos = this.malla.geometry.attributes.position.array, nor = this.malla.geometry.attributes.normal.array;
    // Marco de referencia transportado (sin giros bruscos).
    const n = this._n, b = this._b, t = this._t;
    t.subVectors(this._p[1], this._p[0]).normalize();
    n.copy(Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : this._up).cross(t).normalize();
    for (let i = 0; i <= S; i++) {
      const a = this._p[Math.max(0, i - 1)], c = this._p[Math.min(S, i + 1)];
      t.subVectors(c, a).normalize();
      b.crossVectors(t, n).normalize(); n.crossVectors(b, t).normalize();
      const r = radio(i / S);
      for (let j = 0; j <= L; j++) {
        const ang = (j / L) * Math.PI * 2, cs = Math.cos(ang), sn = Math.sin(ang);
        const nx = n.x * cs + b.x * sn, ny = n.y * cs + b.y * sn, nz = n.z * cs + b.z * sn;
        const k = (i * (L + 1) + j) * 3;
        pos[k] = this._p[i].x + nx * r; pos[k + 1] = this._p[i].y + ny * r; pos[k + 2] = this._p[i].z + nz * r;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      }
    }
    this.malla.geometry.attributes.position.needsUpdate = true;
    this.malla.geometry.attributes.normal.needsUpdate = true;
    this.malla.visible = true;
  }
}

// Puntos de control de una cuerda entre `a` y `b`:
//  - tension 1 → casi recta; 0 → cuelga/ondula.
//  - onda: ondulación lateral animada (tentáculos vivos, telaraña que sale disparada).
const tmpL = new THREE.Vector3(), tmpU = new THREE.Vector3(), tmpD = new THREE.Vector3();
export function puntosCuerda(a, b, { tension = 1, onda = 0, t = 0, fase = 0, curvatura = null, n = 5 } = {}) {
  tmpD.subVectors(b, a);
  const largo = tmpD.length() || 1e-3;
  tmpD.multiplyScalar(1 / largo);
  tmpL.set(-tmpD.z, 0, tmpD.x); if (tmpL.lengthSq() < 1e-6) tmpL.set(1, 0, 0); tmpL.normalize();
  tmpU.crossVectors(tmpL, tmpD).normalize();
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const p = a.clone().lerp(b, k);
    const env = Math.sin(k * Math.PI);
    p.y -= env * (1 - tension) * Math.min(2.5, largo * 0.18);
    if (onda) p.addScaledVector(tmpL, Math.sin(k * 7 - t * 9 + fase) * onda * env * Math.min(1, largo * 0.25));
    if (curvatura) p.addScaledVector(curvatura, env * largo * 0.18);
    out.push(p);
  }
  return out;
}
