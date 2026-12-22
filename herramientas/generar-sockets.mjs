// Genera las tablas de sockets (puntos de anclaje en huesos) que usa la simulación.
//
// Para cada personaje jugable con modelo GLB se evalúa el esqueleto en cada clip de
// sus ataques (30 muestras por segundo) y se guarda la posición de los huesos que
// originan poderes: manos, pecho, cabeza, pies y los huesos propios de cada uno
// (martillo de Thor, garras de Wolverine, bastones de Daredevil, katanas…).
//
// Las posiciones se guardan en espacio del personaje (adelante = +Z, arriba = +Y),
// normalizadas por la altura del modelo. La simulación las escala por
// `def.modelo.altura` y el render escala el GLB con la MISMA altura, así el proyectil
// que la simulación crea en la mano derecha sale exactamente de la mano que se ve.
//
// Uso: node herramientas/generar-sockets.mjs [id...]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import fs from "node:fs";
import { analizarEsqueleto, crearEvaluador } from "./retarget/esqueleto.mjs";
import { ROSTER } from "../src/datos/personajes/roster.js";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const HZ = 30;
const BASE = { manoD: "hand_r", manoI: "hand_l", cabeza: "head", pieD: "foot_r", pieI: "foot_l", pelvis: "pelvis" };
const SALIDA = "src/datos/generado/sockets.js";

const previo = fs.existsSync(SALIDA) ? (await import(`../${SALIDA}?t=${Date.now()}`)).SOCKETS : {};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ROSTER).filter((k) => ROSTER[k].jugable && ROSTER[k].modelo?.url);
const salida = { ...previo };

const clipsDeAtaques = (def) => {
  const out = new Set([def.modelo.animaciones.idle?.clip ?? def.modelo.animaciones.idle]);
  const ver = (x) => { if (!x) return; if (Array.isArray(x)) x.forEach(ver); else if (typeof x === "string") out.add(x); else if (x.clip) out.add(x.clip); };
  for (const a of Object.values(def.ataques)) ver(a.anim);
  for (const k of def.sockets?.clipsExtra ?? []) out.add(k);
  return [...out].filter(Boolean);
};

for (const id of ids) {
  const def = ROSTER[id];
  const archivo = "public/" + def.modelo.url.replace(/^\.\//, "");
  const t0 = Date.now();
  const doc = await io.read(archivo);
  const e = analizarEsqueleto(doc);
  const anims = new Map(doc.getRoot().listAnimations().map((a) => [a.getName(), a]));
  // Huesos de cada socket: canónicos + propios del personaje (regex sobre el nombre).
  const huesos = {};
  for (const [s, c] of Object.entries(BASE)) if (e.canon.get(c)) huesos[s] = e.canon.get(c);
  huesos.pecho = e.canon.get(e.columna[e.columna.length - 1]) ?? e.canon.get("pelvis");
  for (const [s, re] of Object.entries(def.sockets?.huesos ?? {})) {
    const n = e.joints.find((j) => new RegExp(re, "i").test(j.getName()));
    if (n) huesos[s] = n; else console.warn(`[${id}] socket ${s}: ningún hueso coincide con /${re}/`);
  }
  // Pose de referencia: primer frame del idle (o el bind si no hay idle).
  const idleNombre = def.modelo.animaciones.idle?.clip ?? def.modelo.animaciones.idle;
  const evIdle = anims.get(idleNombre) ? crearEvaluador(e, anims.get(idleNombre)) : null;
  const m0 = evIdle ? evIdle(0) : e.bindMundo;
  const P = (m, n) => new THREE.Vector3().setFromMatrixPosition(m.get(n));
  // Altura en la pose de bind (de pie): los idles de combate suelen estar agachados.
  const piesB = ["foot_l", "foot_r", "ball_l", "ball_r"].map((c) => e.canon.get(c)).filter(Boolean);
  const sueloB = Math.min(...piesB.map((n) => P(e.bindMundo, n).y));
  const alto = (P(e.bindMundo, huesos.cabeza).y - sueloB) * 1.12;
  const suelo = Math.min(0, ...piesB.map((n) => P(m0, n).y));
  // Orientación del modelo en bind: adelante = (izquierda − derecha) × arriba, con brazos
  // (más fiables en pose T/A), muslos o manos. `modelo.rotacionY` del personaje manda.
  const par = [["upperarm_l", "upperarm_r"], ["thigh_l", "thigh_r"], ["hand_l", "hand_r"]].find(([a, b]) => e.canon.get(a) && e.canon.get(b));
  const lat = par ? P(e.bindMundo, e.canon.get(par[0])).sub(P(e.bindMundo, e.canon.get(par[1]))) : new THREE.Vector3(1, 0, 0);
  const adel = new THREE.Vector3().crossVectors(lat, new THREE.Vector3(0, 1, 0));
  const ang = def.modelo.rotacionY != null ? -def.modelo.rotacionY : adel.lengthSq() > 1e-12 ? Math.atan2(adel.x, adel.z) : 0;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const local = (v) => [+(((v.x * ca - v.z * sa) / alto).toFixed(3)), +(((v.y - suelo) / alto).toFixed(3)), +(((v.x * sa + v.z * ca) / alto).toFixed(3))];

  // Sockets virtuales: punta de un arma que el juego dibuja (katana, bastón): a `largo`
  // metros del hueso `desde`, en la dirección (desde → hacia) del rig.
  const virtuales = {};
  for (const [s, cfg] of Object.entries(def.sockets?.virtuales ?? {})) {
    const a = e.joints.find((j) => new RegExp(cfg.desde, "i").test(j.getName())), b = e.joints.find((j) => new RegExp(cfg.hacia, "i").test(j.getName()));
    if (a && b) virtuales[s] = { a, b, largo: cfg.largo };
    else console.warn(`[${id}] socket virtual ${s}: huesos no encontrados`);
  }
  const nombres = [...Object.keys(huesos), ...Object.keys(virtuales)];
  const escalaModelo = alto / (def.modelo.altura ?? alto);  // metros → unidades del modelo
  const posSocket = (m, s) => {
    if (huesos[s]) return P(m, huesos[s]);
    const vs = virtuales[s], pa = P(m, vs.a), pb = P(m, vs.b);
    return pa.clone().add(pb.sub(pa).normalize().multiplyScalar(vs.largo * escalaModelo));
  };
  // Anclaje por la pelvis: en el juego el modelo se recoloca cada frame para que su pelvis
  // quede sobre la posición del luchador (en XZ); los sockets se miden igual.
  const anclar = (m, p) => { const pv = P(m, huesos.pelvis ?? huesos.pecho); p.x -= pv.x; p.z -= pv.z; return p; };
  const reposo = Object.fromEntries(nombres.map((s) => [s, local(anclar(m0, posSocket(m0, s)))]));
  const clips = {};
  for (const nombre of clipsDeAtaques(def)) {
    const a = anims.get(nombre);
    if (!a) { console.warn(`[${id}] clip ${nombre} no está en el GLB`); continue; }
    const dur = Math.max(...a.listSamplers().map((s) => s.getInput().getMax([])[0]));
    const ev = crearEvaluador(e, a);
    const n = Math.max(2, Math.round(dur * HZ) + 1);
    const datos = Object.fromEntries(nombres.map((s) => [s, []]));
    // 0.10 · root motion: trayectoria horizontal de la pelvis (sin anclar), en espacio del
    // personaje y normalizada por la altura. La simulación la convierte en desplazamiento
    // real del luchador; el render ancla la pelvis a la raíz, así no se aplica dos veces.
    const raiz = [];
    for (let i = 0; i < n; i++) {
      const m = ev(Math.min(dur, i / HZ));
      for (const s of nombres) datos[s].push(...local(anclar(m, posSocket(m, s))));
      const pv = local(P(m, huesos.pelvis ?? huesos.pecho));
      raiz.push(pv[0], pv[2]);
    }
    clips[nombre] = { dur: +dur.toFixed(3), ...datos, raiz };
  }
  salida[id] = { alto: +alto.toFixed(4), rotacionY: +(-ang).toFixed(4), hz: HZ, reposo, clips };
  console.log(`[${id}] alto ${alto.toFixed(3)} (unidades del modelo) · orientación ${(ang * 180 / Math.PI).toFixed(0)}° · ${Object.keys(clips).length} clips · sockets ${nombres.join(",")} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

fs.mkdirSync("src/datos/generado", { recursive: true });
fs.writeFileSync(SALIDA, `// Generado por herramientas/generar-sockets.mjs — no editar a mano.\n// Posiciones de huesos por clip (espacio del personaje, normalizadas por la altura del modelo).\nexport const SOCKETS = ${JSON.stringify(salida)};\n`);
console.log("escrito", SALIDA, (fs.statSync(SALIDA).size / 1024).toFixed(0), "KB");
