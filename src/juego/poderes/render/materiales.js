import * as THREE from "three";

// Geometrías, texturas y shaders propios de los poderes (0.6). Todo es procedural y
// original: no se usan recursos de películas ni de otros juegos.

const aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };

// --------------------------------------------------------------------- texturas
function lienzo(n, dibujar) {
  const c = document.createElement("canvas"); c.width = c.height = n;
  dibujar(c.getContext("2d"), n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Círculo mágico (mandala) para Doctor Strange: anillos con runas geométricas.
export const texMandala = () => lienzo(512, (g, n) => {
  g.translate(n / 2, n / 2); g.strokeStyle = "#ffffff"; g.fillStyle = "#ffffff"; g.lineCap = "round";
  const anillo = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  anillo(240, 6); anillo(222, 2); anillo(150, 4); anillo(96, 3); anillo(40, 3);
  for (let i = 0; i < 48; i++) { g.save(); g.rotate((i / 48) * Math.PI * 2); g.fillRect(-2, -238, 4, i % 4 ? 10 : 18); g.restore(); }
  for (let i = 0; i < 12; i++) {
    g.save(); g.rotate((i / 12) * Math.PI * 2);
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -150); g.lineTo(30, -205); g.lineTo(0, -222); g.lineTo(-30, -205); g.closePath(); g.stroke();
    g.beginPath(); g.arc(0, -186, 7, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  // Dos cuadrados entrelazados (estrella de 8 puntas) y triángulos internos.
  for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.lineWidth = 3; g.strokeRect(-106, -106, 212, 212); g.restore(); }
  for (let i = 0; i < 3; i++) { g.save(); g.rotate((i / 3) * Math.PI * 2); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -96); g.lineTo(83, 48); g.lineTo(-83, 48); g.closePath(); g.stroke(); g.restore(); }
});

// Rejilla hexagonal (escudo nanotecnológico).
export const texHex = () => lienzo(256, (g, n) => {
  g.strokeStyle = "#ffffff"; g.lineWidth = 3;
  const r = 22, h = Math.sqrt(3) * r;
  for (let y = -h; y < n + h; y += h) for (let x = -r * 3, k = 0; x < n + r * 3; x += r * 1.5, k++) {
    const cy = y + (k % 2 ? h / 2 : 0);
    g.beginPath();
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.stroke();
  }
});

// Telaraña radial (salpicadura en paredes y capullo sobre el rival).
export const texTelarana = () => lienzo(256, (g, n) => {
  g.translate(n / 2, n / 2); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineCap = "round";
  const rayos = 11;
  for (let i = 0; i < rayos; i++) { const a = (i / rayos) * Math.PI * 2 + Math.sin(i * 7) * 0.12; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); g.stroke(); }
  for (let r = 18; r < 124; r += 16) {
    g.lineWidth = 1.4; g.beginPath();
    for (let i = 0; i <= rayos; i++) { const a = (i / rayos) * Math.PI * 2 + Math.sin(i * 7) * 0.12; const rr = r + Math.sin(i * 3 + r) * 3; g[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); }
    g.stroke();
  }
});

// --------------------------------------------------------------------- shaders
// Haz energético: núcleo blanco y halo de color con pulsos que corren a lo largo.
export const materialHaz = (color) => new THREE.ShaderMaterial({
  ...aditivo, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(color) }, uT: { value: 0 }, uAlfa: { value: 1 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uT; uniform float uAlfa; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ float borde = abs(dot(vN, vV)); float nucleo = pow(borde, 3.0);
      float pulso = 0.75 + 0.25 * sin(vUv.y * 40.0 - uT * 30.0);
      vec3 c = mix(uColor, vec3(1.0), nucleo * 0.85);
      gl_FragColor = vec4(c * (0.6 + nucleo) * pulso, (0.25 + nucleo) * uAlfa); }`,
});

// Fuego: ruido de valor animado que sube; se usa en el chorro, las áreas y el aura.
const RUIDO = `
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*n(p); p *= 2.03; a *= 0.5; } return v; }`;

export const materialFuego = ({ suelo = false } = {}) => new THREE.ShaderMaterial({
  ...aditivo, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uAlfa: { value: 1 }, uEscala: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform float uT; uniform float uAlfa; uniform float uEscala; varying vec2 vUv; ${RUIDO}
    void main(){
      ${suelo
        ? `vec2 c = vUv - 0.5; float r = length(c) * 2.0; float a = atan(c.y, c.x);
           float f = fbm(vec2(a * 3.0, r * 4.0 - uT * 2.5) * uEscala) * (1.0 - smoothstep(0.55, 1.0, r));
           f *= smoothstep(0.0, 0.25, r + 0.2);`
        : `float f = fbm(vec2(vUv.x * 3.0, vUv.y * 2.5 - uT * 3.2) * uEscala);
           f *= (1.0 - vUv.y) * smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);`}
      vec3 col = mix(vec3(1.0, 0.25, 0.02), vec3(1.0, 0.85, 0.35), smoothstep(0.35, 0.8, f));
      gl_FragColor = vec4(col * 1.6, smoothstep(0.18, 0.6, f) * uAlfa); }`,
});

// Mandala/área mística giratoria.
export const materialMistico = (tex, color = "#ffae3a") => new THREE.MeshBasicMaterial({ ...aditivo, map: tex, color, side: THREE.DoubleSide, opacity: 1 });

// Portal: borde de chispas + interior con la vista del otro lado (RenderTarget) y remolino.
export const materialPortal = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  uniforms: { uVista: { value: null }, uT: { value: 0 }, uAbre: { value: 0 }, uHayVista: { value: 0 } },
  vertexShader: `varying vec2 vUv; varying vec4 vPos; void main(){ vUv = uv; vPos = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = vPos; }`,
  fragmentShader: `uniform sampler2D uVista; uniform float uT; uniform float uAbre; uniform float uHayVista; varying vec2 vUv; varying vec4 vPos; ${RUIDO}
    void main(){ vec2 c = vUv - 0.5; float r = length(c) * 2.0; float a = atan(c.y, c.x);
      float radio = uAbre;
      if (r > radio + 0.06) discard;
      vec2 sUv = vPos.xy / vPos.w * 0.5 + 0.5;
      vec3 vista = texture2D(uVista, vec2(1.0 - vUv.x, vUv.y)).rgb;
      float giro = fbm(vec2(a * 2.0 + uT * 1.5, r * 6.0 - uT * 2.0));
      vec3 interior = mix(vec3(0.05, 0.02, 0.08) + giro * vec3(0.4, 0.2, 0.05), vista, uHayVista * smoothstep(radio, radio * 0.6, r));
      float borde = smoothstep(radio - 0.12, radio, r) * (1.0 - smoothstep(radio, radio + 0.06, r));
      float chispas = step(0.62, fbm(vec2(a * 9.0 - uT * 6.0, r * 30.0))) * borde;
      vec3 col = interior + vec3(1.0, 0.55, 0.12) * (borde * 2.2 + chispas * 2.0);
      gl_FragColor = vec4(col, 1.0); }`,
});

// --------------------------------------------------------------------- mallas
const metal = (color, rough = 0.3) => new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: rough });

export function crearKatana() {
  const g = new THREE.Group();
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.78).translate(0, 0, 0.47), metal("#d9dde3", 0.18));
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 4).rotateX(Math.PI / 2).translate(0, 0, 0.895), hoja.material);
  const guarda = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12).rotateX(Math.PI / 2).translate(0, 0, 0.075), metal("#2a2a2a", 0.5));
  const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.2, 8).rotateX(Math.PI / 2).translate(0, 0, -0.03), new THREE.MeshStandardMaterial({ color: "#1b1b1b", roughness: 0.9 }));
  g.add(hoja, punta, guarda, mango);
  g.userData.punta = new THREE.Vector3(0, 0, 0.93);
  return g;
}

export function crearPistola() {
  const g = new THREE.Group();
  const cuerpo = metal("#1d1f23", 0.45);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.05, 0.19).translate(0, 0.02, 0.07), cuerpo));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.045).rotateX(0.25).translate(0, -0.035, -0.005), cuerpo));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 8).rotateX(Math.PI / 2).translate(0, 0.03, 0.18), metal("#0d0d0f", 0.3)));
  g.userData.canon = new THREE.Vector3(0, 0.03, 0.2);
  return g;
}

export function crearBaston() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: "#7a0f12", roughness: 0.35, metalness: 0.4 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.62, 10).rotateX(Math.PI / 2).translate(0, 0, 0.2), m));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 10).rotateX(Math.PI / 2).translate(0, 0, -0.06), new THREE.MeshStandardMaterial({ color: "#2b0607", roughness: 0.8 })));
  g.userData.punta = new THREE.Vector3(0, 0, 0.5);
  return g;
}

export function crearDron(clase) {
  const g = new THREE.Group();
  if (clase === "torreta") {
    const oro = metal("#d2a43b", 0.3), rojo = metal("#9a1a1a", 0.35);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 6), rojo));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.42).translate(0, 0.02, 0.18), oro));
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8).translate(0, 0.02, 0.4), new THREE.MeshBasicMaterial({ color: "#a8f2ff", toneMapped: false }));
    g.add(luz); g.userData.ojo = luz;
  } else {
    const casco = metal("#8a939c", 0.35);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12).scale(1, 0.8, 1.2), casco));
    for (let i = 0; i < 3; i++) {
      const aleta = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.32).translate(0, 0, -0.18), casco);
      aleta.rotation.y = Math.PI + (i - 1) * 0.7; aleta.rotation.x = 0.25;
      g.add(aleta);
    }
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10).translate(0, 0.02, 0.22), new THREE.MeshBasicMaterial({ color: "#ff3a2a", toneMapped: false }));
    g.add(ojo); g.userData.ojo = ojo;
  }
  return g;
}

export function crearMisil() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10).rotateX(Math.PI / 2), metal("#c9ccd2", 0.35)));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 10).rotateX(Math.PI / 2).translate(0, 0, 0.27), metal("#a3191c", 0.4)));
  for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.09, 0.08).translate(0, 0.06, -0.17), metal("#555", 0.6)); a.rotation.z = (i / 4) * Math.PI * 2; g.add(a); }
  return g;
}

export { aditivo };
