// 0.9 · Analiza clips de mocap (GLB de CMU) y propone segmentos de golpes, patadas,
// saltos, giros y caídas a partir de la cinemática de manos, pies y pelvis.
// Uso: node herramientas/retarget/analizar-mocap.mjs <ids...>   (p. ej. 135_07 13_17)
// Salida: JSON por clip con picos (t, extremidad, velocidad, altura) y eventos de pelvis.
import { NodeIO } from "@gltf-transform/core";
import * as THREE from "three";
import { cmuGlb } from "../rutas.mjs";
import { analizarEsqueleto, crearEvaluador } from "./esqueleto.mjs";

const io = new NodeIO();
const FPS = 30;
const resultado = {};
for (const id of process.argv.slice(2)) {
  const doc = await io.read(cmuGlb(id));
  const esq = analizarEsqueleto(doc);
  const anim = doc.getRoot().listAnimations()[0];
  const ev = crearEvaluador(esq, anim);
  const dur = Math.max(...anim.listSamplers().map((s) => s.getInput().getMax([])[0] ?? 0));
  const huesos = { manoD: "hand_r", manoI: "hand_l", pieD: "foot_r", pieI: "foot_l", pelvis: "pelvis", cabeza: "head" };
  const serie = Object.fromEntries(Object.keys(huesos).map((k) => [k, []]));
  const n = Math.floor(dur * FPS);
  for (let i = 0; i <= n; i++) {
    const m = ev(i / FPS);
    for (const [k, c] of Object.entries(huesos)) {
      const nodo = esq.canon.get(c); if (!nodo) continue;
      serie[k].push(new THREE.Vector3().setFromMatrixPosition(m.get(nodo)));
    }
  }
  const pel = serie.pelvis;
  const suelo = Math.min(...serie.pieD.map((p) => p.y), ...serie.pieI.map((p) => p.y));
  const altoPel = pel[0].y - suelo;
  // Velocidad relativa a la pelvis (golpes) y absoluta (desplazamientos).
  const picos = [];
  for (const k of ["manoD", "manoI", "pieD", "pieI"]) {
    const s = serie[k];
    const v = s.map((p, i) => (i === 0 ? 0 : p.clone().sub(pel[i]).distanceTo(s[i - 1].clone().sub(pel[i - 1])) * FPS));
    for (let i = 3; i < v.length - 3; i++) {
      if (v[i] < (k.startsWith("pie") ? 4.0 : 4.5)) continue;
      if (v[i] < Math.max(...v.slice(i - 6, i + 7))) continue;
      const ext = s[i].clone().sub(pel[i]); ext.y = 0;
      picos.push({ t: +(i / FPS).toFixed(2), ext: k, v: +v[i].toFixed(1), alto: +((s[i].y - suelo) / altoPel).toFixed(2), alcance: +(ext.length() / altoPel).toFixed(2) });
    }
  }
  picos.sort((a, b) => a.t - b.t);
  // Pelvis: saltos (sube > 25 % de su altura), caídas (baja < 45 %), giros (yaw del tronco).
  const eventos = [];
  let estado = null;
  for (let i = 0; i < pel.length; i++) {
    const h = (pel[i].y - suelo) / altoPel;
    const e = h > 1.25 ? "aire" : h < 0.45 ? "suelo" : null;
    if (e !== estado) { if (e) eventos.push({ t: +(i / FPS).toFixed(2), evento: e, h: +h.toFixed(2) }); estado = e; }
  }
  const despl = pel.at(-1).clone().sub(pel[0]); despl.y = 0;
  resultado[id] = { duracion: +dur.toFixed(2), desplazamiento: +(despl.length() / altoPel).toFixed(2), picos, eventos };
}
console.log(JSON.stringify(resultado, null, 1));
