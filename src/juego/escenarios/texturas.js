import * as THREE from "three";
import { crearRng } from "../motor/vec.js";

// Texturas generadas en canvas: sin descargas externas (funciona offline / Electron).

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

export function texturaHormigon() {
  const [c, g] = canvas(512, 512);
  const r = crearRng(11);
  g.fillStyle = "#4b5059"; g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 26;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgba(20,22,26,${0.04 + r() * 0.08})`;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 60, 8 + r() * 40, r() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(15,16,20,.55)"; g.lineWidth = 3;
  for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function texturaVentanas(semilla = 3, columnas = 8, filas = 24) {
  const [c, g] = canvas(256, 512);
  const r = crearRng(semilla);
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 512);
  const cw = 256 / columnas, ch = 512 / filas;
  for (let y = 0; y < filas; y++) for (let x = 0; x < columnas; x++) {
    const v = r();
    if (v < 0.42) continue;
    const calida = r() < 0.7;
    const b = 0.35 + r() * 0.65;
    g.fillStyle = calida ? `rgba(255,${190 + r() * 40},${120 + r() * 50},${b})` : `rgba(${150 + r() * 40},${200 + r() * 40},255,${b})`;
    g.fillRect(x * cw + cw * 0.18, y * ch + ch * 0.22, cw * 0.64, ch * 0.56);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function texturaFachada(semilla = 5) {
  const [c, g] = canvas(256, 512);
  const r = crearRng(semilla);
  g.fillStyle = "#1a1f29"; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = `rgba(${40 + r() * 20},${50 + r() * 20},${70 + r() * 25},1)`;
    g.fillRect(x * 32 + 6, y * 21.3 + 5, 20, 12);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
