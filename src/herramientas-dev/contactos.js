// Hojas de contactos: renderiza N fotogramas de cada clip de un GLB en una cuadrícula.
// Sirve para revisar visualmente animaciones (pose, escala, orientación, deformaciones)
// sin abrir el visor interactivo. Uso:
//   contactos.html?modelo=./modelos/hulk-completo.glb&clips=Punch_01|Punch_02&n=6&vista=34
// Parámetros: clips (separados por |, coincidencia parcial), n (fotogramas por clip),
// vista (0 = frente, 34 = tres cuartos, 90 = perfil), material (normal | original), tam (px).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";

const P = new URLSearchParams(location.search);
const modelo = P.get("modelo"), filtro = (P.get("clips") ?? "").split("|").filter(Boolean);
const N = +(P.get("n") ?? 6), tam = +(P.get("tam") ?? 180), vista = (+(P.get("vista") ?? 34) * Math.PI) / 180;
const material = P.get("material") ?? "normal";
const enSitio = P.get("ensitio") !== "0";
const estado = document.getElementById("estado");

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.loadAsync(modelo);
let clips = gltf.animations;
if (filtro.length) clips = filtro.flatMap((f) => clips.filter((c) => c.name === f).concat(clips.filter((c) => c.name !== f && c.name.includes(f)).slice(0, filtro.length === 1 ? 999 : 1)));
clips = [...new Set(clips)];

const escena = new THREE.Scene();
escena.background = new THREE.Color("#20242c");
escena.add(new THREE.HemisphereLight("#ffffff", "#445", 2.2));
const sol = new THREE.DirectionalLight("#ffffff", 2.5); sol.position.set(3, 6, 4); escena.add(sol);

const pj = clonarEsqueleto(gltf.scene);
const matNormal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
pj.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (material === "normal") o.material = matNormal; } });
escena.add(pj);
let pelvis = null; pj.traverse((o) => { if (!pelvis && o.isBone && /^pelvis/i.test(o.name)) pelvis = o; });
// Alto real a partir de los huesos en la primera pose del primer clip (el Box3 de una
// malla con piel mide la geometría sin deformar y falla con escalas raras).
function altoHuesos() {
  pj.updateMatrixWorld(true);
  let min = Infinity, max = -Infinity; const v = new THREE.Vector3();
  pj.traverse((o) => { if (o.isBone && /^(head|foot|ball|pelvis)/i.test(o.name)) { o.getWorldPosition(v); min = Math.min(min, v.y); max = Math.max(max, v.y); } });
  return Number.isFinite(max) ? (max - Math.min(min, 0)) * 1.12 : 2;
}
const mixer0 = new THREE.AnimationMixer(pj);
if (clips[0]) { const a0 = mixer0.clipAction(clips[0]); a0.play(); mixer0.setTime(0); }
const alto = altoHuesos();
mixer0.stopAllAction();
const mixer = new THREE.AnimationMixer(pj);

const suelo = new THREE.Mesh(new THREE.CircleGeometry(alto * 0.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#39404c" }));
escena.add(suelo);
const rejilla = new THREE.GridHelper(alto * 1.6, 8, "#59606c", "#3a404b"); escena.add(rejilla);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(tam, Math.round(tam * 1.25));
const cam = new THREE.PerspectiveCamera(32, 0.8, alto * 0.02, alto * 60);
const dist = alto * 2.6;
cam.position.set(Math.sin(vista) * dist, alto * 0.62, Math.cos(vista) * dist);
cam.lookAt(0, alto * 0.48, 0);

const hoja = document.getElementById("hoja");
const anchoEtiqueta = 210, altoCelda = Math.round(tam * 1.25);
hoja.width = anchoEtiqueta + N * tam; hoja.height = clips.length * altoCelda;
const g = hoja.getContext("2d");
g.fillStyle = "#15181e"; g.fillRect(0, 0, hoja.width, hoja.height);
const informe = [];
for (let i = 0; i < clips.length; i++) {
  const c = clips[i];
  mixer.stopAllAction();
  const a = mixer.clipAction(c); a.reset().play(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  g.fillStyle = "#dde3ee"; g.font = "bold 13px sans-serif";
  g.fillText(c.name.slice(0, 30), 6, i * altoCelda + 20);
  g.font = "12px sans-serif"; g.fillStyle = "#9aa4b5";
  g.fillText(`${c.duration.toFixed(2)} s`, 6, i * altoCelda + 38);
  const datos = { clip: c.name, duracion: +c.duration.toFixed(3), pelvisMin: Infinity, pelvisMax: -Infinity, deriva: 0 };
  let p0 = null;
  for (let k = 0; k < N; k++) {
    const t = N === 1 ? 0 : (c.duration * k) / (N - 1);
    mixer.setTime(Math.min(t, c.duration - 1e-4));
    pj.updateMatrixWorld(true);
    if (pelvis) {
      const p = pelvis.getWorldPosition(new THREE.Vector3());
      datos.pelvisMin = Math.min(datos.pelvisMin, p.y); datos.pelvisMax = Math.max(datos.pelvisMax, p.y);
      if (!p0) p0 = p.clone(); datos.deriva = Math.max(datos.deriva, Math.hypot(p.x - p0.x, p.z - p0.z));
      if (enSitio) { pj.position.x = -p.x + pj.position.x * 0; pj.position.z = -p.z; } // centra la pelvis en la celda
    }
    renderer.render(escena, cam);
    pj.position.set(0, 0, 0);
    g.drawImage(renderer.domElement, anchoEtiqueta + k * tam, i * altoCelda);
    g.fillStyle = "#9aa4b5"; g.fillText(t.toFixed(2), anchoEtiqueta + k * tam + 4, i * altoCelda + altoCelda - 6);
  }
  for (const k of ["pelvisMin", "pelvisMax", "deriva"]) datos[k] = +datos[k].toFixed(3);
  g.fillText(`pelvis ${datos.pelvisMin}–${datos.pelvisMax} m`, 6, i * altoCelda + 56);
  g.fillText(`deriva ${datos.deriva} m`, 6, i * altoCelda + 72);
  informe.push(datos);
  g.strokeStyle = "#2c323c"; g.beginPath(); g.moveTo(0, (i + 1) * altoCelda - 0.5); g.lineTo(hoja.width, (i + 1) * altoCelda - 0.5); g.stroke();
}
window.__contactos = { listo: true, alto, clips: clips.length, informe };
estado.textContent = `listo · ${clips.length} clips · alto ${alto.toFixed(2)} m`;
