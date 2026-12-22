// Construye la biblioteca de animaciones de un personaje a partir de bibliotecas.mjs.
// Uso: node herramientas/retarget/construir-biblioteca.mjs <id> [salida.glb]
//  - Conserva el modelo original (solo lo lee).
//  - Retargeting (UAL1/UAL2/CMU/clips del juego), direcciones derivadas y animaciones
//    originales por poses clave. Las nuevas se llaman MMC_<ranura>.
//  - Escribe el GLB y un manifiesto (datos-dev/bibliotecas/<id>.json) con origen y licencia.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import fs from "node:fs";
import * as THREE from "three";
import { analizarEsqueleto, crearEvaluador, desviacionReposo, normalizarReposo } from "./esqueleto.mjs";
import { retargetClip } from "./retarget.mjs";
import { crearOriginal } from "./originales.mjs";
import { escribirClip } from "./escribir.mjs";
import { BIBLIOTECAS, FUENTES, UNIVERSALES } from "./bibliotecas.mjs";
import { trabajo } from "../rutas.mjs";
import { DERIVADAS, ORIGINALES as ORIG_BASE } from "./originales-def.mjs";
import { ORIGINALES_09 } from "./originales-09.mjs";
const ORIGINALES = { ...ORIG_BASE, ...ORIGINALES_09 };

await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const [id, salidaArg] = process.argv.slice(2);
const bib = BIBLIOTECAS[id];
if (!bib) throw new Error(`Personaje sin biblioteca: ${id}`);
const salida = salidaArg ?? trabajo(`${id}-biblioteca.glb`);
const t0 = Date.now();
const doc = await io.read(bib.archivo);
const tieneClips = doc.getRoot().listAnimations().length > 0;
// Huesos secundarios (arma, capa, faldón) de modelos con clips propios: su reposo pasa a ser
// el primer frame del idle nativo. Así, en los clips nuevos (que solo animan rotaciones y la
// pelvis) el martillo de Thor y similares quedan en la mano en lugar de en su posición de bind.
function reposoDesdeIdle(d, nombreIdle) {
  const anim = d.getRoot().listAnimations().find((a) => a.getName() === nombreIdle);
  if (!anim) return 0;
  const e0 = analizarEsqueleto(d);
  const canonicos = new Set(e0.canon.values());
  let n = 0;
  for (const ch of anim.listChannels()) {
    const nodo = ch.getTargetNode(), ruta = ch.getTargetPath();
    if (!nodo || canonicos.has(nodo) || !e0.setJ.has(nodo)) continue;
    const salidaS = ch.getSampler().getOutput();
    const v = salidaS.getElement(0, []);
    if (ruta === "translation") nodo.setTranslation(v);
    else if (ruta === "rotation") nodo.setRotation(v);
    else if (ruta === "scale") nodo.setScale(v);
    else continue;
    n++;
  }
  return n;
}
const ajustados = tieneClips && bib.ranuras.idle?.nativo ? reposoDesdeIdle(doc, bib.ranuras.idle.nativo) : 0;
if (ajustados) console.log(`[${id}] reposo de huesos secundarios tomado de ${bib.ranuras.idle.nativo}: ${ajustados} canales`);
const dest = analizarEsqueleto(doc);
const desv = desviacionReposo(dest);
if (!tieneClips) normalizarReposo(dest);
console.log(`[${id}] joints ${dest.joints.length} · alto ${dest.alto.toFixed(2)} · desvío reposo ${desv.toFixed(2)} · clips propios ${doc.getRoot().listAnimations().length}${dest.reparados ? " · bind reparado" : ""}`);

// Mocap largo (CMU): elige automáticamente la ventana de `dur` segundos con más
// movimiento de extremidades (energía angular), para extraer el golpe/acrobacia.
function buscarVentana(esq, anim, dur, en = null) {
  const ev = crearEvaluador(esq, anim);
  const total = Math.max(...anim.listSamplers().map((x) => x.getInput().getMax([])[0] ?? 0));
  const huesos = ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "pelvis"].map((c) => esq.canon.get(c)).filter(Boolean);
  const fps = 15, energia = [];
  let prev = null;
  for (let t = 0; t <= total; t += 1 / fps) {
    const m = ev(t);
    const q = huesos.map((h) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m.get(h))));
    // Se ignora el primer medio segundo: la pose T añadida al inicio de cada toma CMU produce un salto falso.
    energia.push(prev && t > 0.6 ? q.reduce((a, x, i) => a + (1 - Math.abs(x.dot(prev[i]))), 0) : 0);
    prev = q;
  }
  const n = Math.round(dur * fps);
  // 0.9: búsqueda restringida a un rango [a, b] de la toma (tomas con varios movimientos).
  const i0 = en ? Math.max(0, Math.round(en[0] * fps)) : 0, i1 = en ? Math.min(energia.length, Math.round(en[1] * fps)) : energia.length;
  let mejor = i0, suma = energia.slice(i0, i0 + n).reduce((a, b) => a + b, 0), max = suma;
  for (let i = i0 + 1; i + n <= i1; i++) { suma += energia[i + n - 1] - energia[i - 1]; if (suma > max) { max = suma; mejor = i; } }
  // Margen de anticipación y asentamiento alrededor del tramo más activo.
  const desde = Math.max(0, mejor / fps - 0.25), hasta = Math.min(total, (mejor + n) / fps + 0.3);
  return { desde, hasta };
}

const fuentes = new Map();
async function fuente(clave, cmuId) {
  const k = cmuId ? `CMU:${cmuId}` : clave;
  if (fuentes.has(k)) return fuentes.get(k);
  const f = FUENTES[clave];
  const archivo = cmuId ? f.archivo(cmuId) : f.archivo;
  const d = await io.read(archivo);
  const r = { doc: d, esq: analizarEsqueleto(d), licencia: f.licencia, archivo };
  fuentes.set(k, r);
  return r;
}

const manifiesto = { id, archivo: bib.archivo, alto: +dest.alto.toFixed(3), ranuras: {}, generado: new Date().toISOString() };
const clipDe = (r) => manifiesto.ranuras[r]?.clip;
const animPorNombre = (n) => doc.getRoot().listAnimations().find((a) => a.getName() === n);
const errores = [];

const entradas = Object.entries(bib.ranuras);
const fases = [
  entradas.filter(([, e]) => e.nativo || e.r),
  entradas.filter(([, e]) => e.d),
  entradas.filter(([, e]) => e.o),
];
for (const lista of fases) for (const [ranura, e] of lista) {
  try {
    if (e.nativo) {
      if (!animPorNombre(e.nativo)) throw new Error(`clip nativo inexistente: ${e.nativo}`);
      manifiesto.ranuras[ranura] = { clip: e.nativo, tipo: "nativo", fuente: `${id}:${e.nativo}`, licencia: "Marvel Rivals · solo uso interno", enSitio: !!e.enSitio };
      continue;
    }
    const nombre = `MMC_${ranura}`;
    if (e.r) {
      const [clave, clip] = e.r.split(":");
      const src = clave === "CMU" ? await fuente("CMU", clip) : await fuente(clave);
      const nombreClip = clave === "CMU" ? FUENTES.CMU.clip(clip) : clip;
      const anim = src.doc.getRoot().listAnimations().find((a) => a.getName() === nombreClip);
      if (!anim) throw new Error(`clip fuente inexistente: ${e.r}`);
      let ventana = { desde: e.desde, hasta: e.hasta };
      if (e.auto) ventana = buscarVentana(src.esq, anim, e.auto, e.en);
      // CMU: el frame 0 es la pose T añadida por la conversión (mismo marco vertical que la toma).
      const s = retargetClip(dest, src.esq, anim, { referenciaFuente: clave === "CMU" ? "frame0" : undefined, ...ventana, velocidad: e.vel, enSitio: e.enSitio, fijarPies: e.pies, apoyo: e.apoyo });
      escribirClip(doc, dest, s, nombre, { ranura, tipo: "retarget", fuente: e.r });
      manifiesto.ranuras[ranura] = { clip: nombre, tipo: "retarget", fuente: e.r + (e.auto ? ` [${ventana.desde.toFixed(2)}–${ventana.hasta.toFixed(2)} s]` : ""), licencia: src.licencia, frames: s.tiempos.length, huesos: s.animados.length };
    } else if (e.d) {
      const baseClip = clipDe(e.d);
      const base = baseClip && animPorNombre(baseClip);
      if (!base) throw new Error(`base de derivada inexistente: ${e.d}`);
      const dd = DERIVADAS[e.modo];
      const dur = Math.max(...base.listSamplers().map((x) => x.getInput().getMax([])[0] ?? 0));
      const s = crearOriginal(dest, {
        duracion: dur, base: { anim: base }, baseInvertida: dd.invertir,
        claves: [{ t: 0, pose: { raiz: { giro: dd.giro }, torso: { giro: -dd.giro * 0.78 }, cabeza: { giro: -dd.giro * 0.2 }, pieD: { libre: true }, pieI: { libre: true } } }],
      });
      escribirClip(doc, dest, s, nombre, { ranura, tipo: "derivado", fuente: `${baseClip} (${e.modo})` });
      manifiesto.ranuras[ranura] = { clip: nombre, tipo: "derivado", fuente: `${baseClip} → ${e.modo}`, licencia: manifiesto.ranuras[e.d]?.licencia ?? "", frames: s.tiempos.length };
    } else if (e.o) {
      const def = ORIGINALES[e.o];
      if (!def) throw new Error(`original inexistente: ${e.o}`);
      const baseClip = def.base ? (clipDe(def.base) ?? clipDe("idle")) : null;
      const base = baseClip ? animPorNombre(baseClip) : null;
      const s = crearOriginal(dest, { duracion: def.dur, claves: def.claves, base: base ? { anim: base } : null });
      escribirClip(doc, dest, s, nombre, { ranura, tipo: "original", fuente: e.o });
      manifiesto.ranuras[ranura] = { clip: nombre, tipo: "original", fuente: `original:${e.o} (base ${baseClip ?? "bind"})`, licencia: "Original del proyecto", frames: s.tiempos.length };
    }
  } catch (err) {
    errores.push({ ranura, error: err.message });
    console.warn(`  ✗ ${ranura}: ${err.message}`);
  }
}
manifiesto.faltantes = UNIVERSALES.filter((u) => !manifiesto.ranuras[u]);
manifiesto.errores = errores;
manifiesto.clipsTotales = doc.getRoot().listAnimations().length;
await io.write(salida, doc);
fs.mkdirSync("datos-dev/bibliotecas", { recursive: true });
fs.writeFileSync(`datos-dev/bibliotecas/${id}.json`, JSON.stringify(manifiesto, null, 1));
fs.mkdirSync("public/animaciones", { recursive: true });
fs.writeFileSync(`public/animaciones/${id}.json`, JSON.stringify(manifiesto)); // lo lee el Animation Studio
const cuenta = (t) => Object.values(manifiesto.ranuras).filter((x) => x.tipo === t).length;
console.log(`[${id}] ${Object.keys(manifiesto.ranuras).length} ranuras · nativas ${cuenta("nativo")} · retarget ${cuenta("retarget")} · derivadas ${cuenta("derivado")} · originales ${cuenta("original")} · faltan ${manifiesto.faltantes.length} · errores ${errores.length} · ${((Date.now() - t0) / 1000).toFixed(1)} s → ${salida}`);
