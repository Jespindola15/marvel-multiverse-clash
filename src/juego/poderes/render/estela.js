import * as THREE from "three";
import { aditivo } from "./materiales.js";

// Estela de corte: cinta entre dos puntos de un arma (base y punta) que guarda las
// últimas N posiciones y se desvanece. Sigue la trayectoria REAL de los huesos (las
// mismas posiciones que barre la colisión de la simulación).
export class Estela {
  constructor(color, n = 16) {
    this.n = n; this.h = []; // historial [{a, b}]
    const pos = new Float32Array(n * 2 * 3), edad = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aEdad", new THREE.BufferAttribute(edad, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      ...aditivo, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uAlfa: { value: 1 } },
      vertexShader: `attribute float aEdad; varying float vE; void main(){ vE = aEdad; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uAlfa; varying float vE; void main(){ float a = (1.0 - vE); a = a * a; gl_FragColor = vec4(mix(uColor, vec3(1.0), a * 0.6) * 1.4, a * 0.85 * uAlfa); }`,
    });
    this.malla = new THREE.Mesh(g, this.mat);
    this.malla.frustumCulled = false;
    this.malla.visible = false;
    this.activa = false;
  }

  // Añade una muestra (o deja que se apague si `activa` es false).
  paso(a, b, activa) {
    if (activa) { this.h.unshift({ a: a.clone(), b: b.clone() }); if (this.h.length > this.n) this.h.pop(); }
    else if (this.h.length) this.h.pop();
    const vis = this.h.length >= 2;
    this.malla.visible = vis;
    if (!vis) return;
    const pos = this.malla.geometry.attributes.position.array, edad = this.malla.geometry.attributes.aEdad.array;
    for (let i = 0; i < this.n; i++) {
      const m = this.h[Math.min(i, this.h.length - 1)];
      pos.set([m.a.x, m.a.y, m.a.z, m.b.x, m.b.y, m.b.z], i * 6);
      const e = Math.min(1, i / Math.max(1, this.h.length - 1));
      edad[i * 2] = e; edad[i * 2 + 1] = e;
    }
    this.malla.geometry.attributes.position.needsUpdate = true;
    this.malla.geometry.attributes.aEdad.needsUpdate = true;
  }
}
