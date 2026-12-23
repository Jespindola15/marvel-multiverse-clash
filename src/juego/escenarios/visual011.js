import * as THREE from "three";
import { cajaMetrica, cilindroMetrico, pieza } from "./recursos.js";
import { baseDe, esCaja } from "../fisicas/fisica.js";
import { barra, baranda, ejeLargo, peldanos, plano, rampaGeo, vigaEntre, volumen, fachadas, texturaTexto } from "./geometria011.js";
import { texturaCartel } from "./AzoteaNY.jsx";

// 0.11 · Representación visual de cada colisionador de la manzana. La forma visible coincide
// con el volumen de colisión (mismas medidas); el detalle lo aportan materiales PBR y modelos
// CC0 (Poly Haven, Quaternius, 3dmodelscc0). Devuelve un grupo en coordenadas del mundo.

export const CALLE = -46; // nivel de la calle (la azotea A está a 46 m: edificio de ~14 pisos)

const sombra = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const colocar = (m, x, y, z, ry = 0, s = 1) => { if (!m) return null; m.position.set(x, y, z); m.rotation.y = ry; if (s !== 1) m.scale.setScalar(s); return m; };

// Modelo del kit escalado para encajar en un ancho/alto dado.
function ajustado(modelo, nombre, { alto, ancho, prof } = {}) {
  const p = pieza(modelo, nombre); if (!p?.userData.tamano) return null;
  const t = p.userData.tamano;
  const k = Math.min(alto ? alto / t.y : Infinity, ancho ? ancho / t.x : Infinity, prof ? prof / t.z : Infinity);
  if (Number.isFinite(k)) p.scale.setScalar(k);
  return p;
}

function muroLadrillo(g, o, M, mat = M.ladrillo, cobertura = M.hormigon) {
  g.add(volumen(o, mat));
  const c = new THREE.Mesh(cajaMetrica(o.ancho + 0.1, 0.1, o.prof + 0.1), cobertura);
  c.position.set(o.x, o.h + 0.05, o.z); g.add(c);
}

// Puertas: marcos metálicos del kit Quaternius en los huecos de los muros de una sala.
export function marcosPuerta(g, salaId, obstaculos, modelos) {
  const muros = obstaculos.filter((o) => o.sala === salaId && o.muro);
  // Huecos: pares de tramos consecutivos del mismo lado.
  const lados = {};
  for (const m of muros) { const lado = m.id.split("-").at(-2); (lados[lado] ??= []).push(m); }
  for (const [lado, tramos] of Object.entries(lados)) {
    if (tramos.length < 2) continue;
    tramos.sort((a, b) => (lado === "n" || lado === "s" ? a.x - b.x : a.z - b.z));
    for (let i = 0; i < tramos.length - 1; i++) {
      const a = tramos[i], b = tramos[i + 1];
      const horizontal = lado === "n" || lado === "s";
      const fin = horizontal ? a.x + a.ancho / 2 : a.z + a.prof / 2, ini = horizontal ? b.x - b.ancho / 2 : b.z - b.prof / 2;
      const c = (fin + ini) / 2, ancho = ini - fin;
      const marco = ajustado(modelos.ciudad_downtown, "DoorFrame_Metal_Single", { ancho: ancho + 0.3 });
      if (!marco) continue;
      const base = baseDe(a);
      if (horizontal) colocar(marco, c, base, a.z, lado === "n" ? 0 : Math.PI);
      else colocar(marco, a.x, base, c, lado === "e" ? Math.PI / 2 : -Math.PI / 2);
      g.add(marco);
    }
  }
}

export function visualObstaculo(o, M, modelos, { calidad = "alta", todos = [] } = {}) {
  const g = new THREE.Group();
  const add = (m) => { if (m) g.add(m); return m; };
  const id = o.id;
  const base = baseDe(o);

  // ------------------------------------------------------------------ edificios (techos)
  if (o.techo) {
    const x0 = o.x - o.ancho / 2, x1 = o.x + o.ancho / 2, z0 = o.z - o.prof / 2, z1 = o.z + o.prof / 2;
    const fach = { "techo-a": M.porNombre.Facade020B, "podio-b": M.porNombre.Facade006, "torre-b": M.porNombre.Facade024B, "techo-c": M.porNombre.Facade018A }[id] ?? M.fachadas[0];
    const piso = { "techo-a": M.suelo, "podio-b": M.antideslizante, "torre-b": M.deck, "techo-c": M.grava }[id] ?? M.suelo;
    fachadas(g, { x0, x1, z0, z1, y0: CALLE, y1: o.h }, fach, id === "podio-b" ? "e" : "");
    const techo = new THREE.Mesh(plano(o.ancho, o.prof), piso); techo.position.set(o.x, o.h + 0.004, o.z); techo.receiveShadow = true; add(techo);
    // Planta baja con escaparates y friso en el arranque (vista desde la calle).
    const zocalo = new THREE.Group();
    fachadas(zocalo, { x0: x0 - 0.15, x1: x1 + 0.15, z0: z0 - 0.15, z1: z1 + 0.15, y0: CALLE, y1: CALLE + 4.5 }, M.losetas, id === "podio-b" ? "e" : "");
    add(zocalo);
    // Cornisa del kit urbano bajo el borde del techo (ladrillo en A y C, metal en B).
    cornisa(g, { x0, x1, z0, z1, y: o.h }, modelos, id === "torre-b" || id === "podio-b" ? "Cornice_Metal_Center" : "Cornice_Brick_Center", id === "podio-b" ? "e" : "");
    // Franja de impermeabilización (membrana) junto a los parapetos.
    return sombra(g);
  }

  // ------------------------------------------------------------------ parapetos y barandas
  if (o.parapeto) {
    if (id.startsWith("parapeto-t")) {
      // Torre Meridian: balaustrada de vidrio con pasamanos de acero.
      const vid = new THREE.Mesh(cajaMetrica(Math.max(0.03, o.ancho - 0.3), o.h - base - 0.12, Math.max(0.03, o.prof - 0.3)), M.vidrio);
      vid.position.set(o.x, base + (o.h - base - 0.12) / 2, o.z); add(vid);
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, 0.08, o.prof), M.acero), o.x, o.h - 0.04, o.z));
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho + 0.05, 0.12, o.prof + 0.05), M.hormigonPrefab), o.x, base + 0.06, o.z));
    } else if (id.startsWith("parapeto-b")) muroLadrillo(g, o, M, M.hormigonPrefab, M.metal);
    else if (id.startsWith("parapeto-c")) muroLadrillo(g, o, M, M.ladrilloPintado, M.hormigon);
    else muroLadrillo(g, o, M, M.ladrillo, M.hormigon);
    return sombra(g);
  }
  if (o.baranda) { baranda(g, o, M.acero); return sombra(g); }

  // ------------------------------------------------------------------ rampas, escaleras y puentes
  if (id === "rampa-terraza" || id === "rampa-jardin") {
    const m = new THREE.Mesh(rampaGeo(o), id === "rampa-jardin" ? M.deck : M.antideslizante); m.position.set(o.x, 0, o.z); add(m);
    return sombra(g);
  }
  if (id === "puente-acero") {
    // Cercha de acero con tablero de rejilla: se ve el callejón a través del piso.
    const deck = new THREE.Mesh(rampaGeo(o, 0.06), M.rejilla); deck.position.set(o.x, 0, o.z); add(deck);
    const { a, b } = ejeLargo(o);
    for (const s of [-1, 1]) {
      const dz = s * (o.prof / 2 - 0.08);
      const pa = [a[0], a[1] - 0.35, a[2] + dz], pb = [b[0], b[1] - 0.35, b[2] + dz];
      add(vigaEntre(pa, pb, 0.18, 0.5, M.aceroPintado));
      const pa2 = [a[0], a[1] - 1.5, a[2] + dz], pb2 = [b[0], b[1] - 1.5, b[2] + dz];
      add(vigaEntre(pa2, pb2, 0.14, 0.3, M.aceroPintado));
      for (let k = 0; k < 4; k++) {
        const t0 = k / 4, t1 = (k + 1) / 4, lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
        add(barra(lerp(pa2, pb2, t0), lerp(pa, pb, t1), 0.05, M.aceroPintado, 6));
        add(barra(lerp(pa2, pb2, t0), lerp(pa, pb, t0), 0.05, M.aceroPintado, 6));
      }
    }
    for (let k = 0; k <= 5; k++) {
      const t = k / 5, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      add(vigaEntre([x, y - 0.12, a[2] - o.prof / 2], [x, y - 0.12, a[2] + o.prof / 2], 0.1, 0.14, M.acero));
    }
    return sombra(g);
  }
  if (id === "puente-madera") {
    // Tablones de obra sobre andamio tubular (destructible: se parte y cae al callejón).
    const deck = new THREE.Mesh(rampaGeo(o, 0.1), M.tablas); deck.position.set(o.x, 0, o.z); add(deck);
    const { a, b } = ejeLargo(o);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      for (const s of [-1, 1]) add(barra([x, y - 0.12, o.z + s * (o.prof / 2 - 0.1)], [x, y - 9, o.z + s * (o.prof / 2 - 0.1)], 0.04, M.oxido, 6));
      add(barra([x, y - 0.15, o.z - o.prof / 2], [x, y - 0.15, o.z + o.prof / 2], 0.04, M.oxido, 6));
    }
    for (const s of [-1, 1]) add(barra([a[0], a[1] - 2.2, o.z + s * (o.prof / 2 - 0.1)], [b[0], b[1] - 2.2, o.z + s * (o.prof / 2 - 0.1)], 0.035, M.oxido, 6));
    return sombra(g);
  }
  if (id === "escalera-incendio" || id === "puente-tuberias") {
    peldanos(g, o, M.rejilla, M.aceroPintado, id === "escalera-incendio" ? 0.3 : 0.6);
    if (id === "puente-tuberias") {
      // Tres tuberías de servicio bajo la pasarela (el puente se apoya en ellas).
      const { a, b } = ejeLargo(o);
      for (const [dx, r, dy] of [[-0.55, 0.32, -0.55], [0.15, 0.4, -0.65], [0.7, 0.22, -0.45]]) add(barra([a[0] + dx, a[1] + dy, a[2] - 1.2], [b[0] + dx, b[1] + dy, b[2] + 1.2], r, M.oxido, 16));
    }
    return sombra(g);
  }
  if (o.escalon) {
    add(colocar(new THREE.Mesh(cajaMetrica(o.ancho + 0.02, 0.06, o.prof), M.estriada), o.x, o.h - 0.03, o.z));
    add(colocar(new THREE.Mesh(cajaMetrica(0.05, o.h - base, o.prof), M.acero), o.x - o.ancho / 2, base + (o.h - base) / 2, o.z));
    return sombra(g);
  }

  // ------------------------------------------------------------------ salas (muros y losas)
  if (o.muro) {
    const mat = o.material === "vidrio" ? null : { "sala-maquinas": M.ladrilloFabrica, penthouse: M.hormigonPrefab, bodega: M.ladrilloMuro }[o.sala] ?? M.ladrillo;
    if (mat) add(volumen(o, mat));
    else {
      // Fachada vidriada del penthouse: paños de vidrio con montantes de aluminio.
      const largoX = o.ancho > o.prof, L = largoX ? o.ancho : o.prof, n = Math.max(1, Math.round(L / 1.4));
      add(colocar(new THREE.Mesh(cajaMetrica(largoX ? L : 0.04, o.h - base, largoX ? 0.04 : L), M.vidrio), o.x, base + (o.h - base) / 2, o.z));
      for (let k = 0; k <= n; k++) {
        const u = -L / 2 + (L * k) / n;
        add(colocar(new THREE.Mesh(cajaMetrica(0.08, o.h - base, 0.1), M.acero), largoX ? o.x + u : o.x, base + (o.h - base) / 2, largoX ? o.z : o.z + u));
      }
      for (const y of [base + 0.04, o.h - 0.04]) add(colocar(new THREE.Mesh(cajaMetrica(largoX ? L : 0.12, 0.08, largoX ? 0.12 : L), M.acero), o.x, y, o.z));
    }
    return sombra(g);
  }
  if (o.losa) {
    add(volumen(o, M.hormigon));
    add(colocar(new THREE.Mesh(plano(o.ancho - 0.1, o.prof - 0.1), M.grava), o.x, o.h + 0.005, o.z));
    // Bajo la losa: tubos fluorescentes (Poly Haven) que iluminan el interior.
    const luz = pieza(modelos.props_011, "mounted_fluorescent_lights_a");
    if (luz?.userData.tamano) { luz.rotation.x = Math.PI; luz.position.set(o.x, base - 0.02, o.z); g.add(luz); }
    if (o.sala === "sala-maquinas") {
      const ac = ajustado(modelos.exterior_aircon_unit, "exterior_aircon_unit_rusted", { alto: 1.1 });
      add(colocar(ac, o.x + 1.4, o.h, o.z - 1.2, Math.PI / 2));
      add(barra([o.x - 1.8, o.h, o.z + 1.6], [o.x - 1.8, o.h + 1.4, o.z + 1.6], 0.16, M.oxido, 12));
    }
    if (o.sala === "penthouse") {
      // Antena de comunicaciones (anclaje de telarañas y cables) con baliza roja.
      const x = 37.6, z = -8.2;
      for (const [dx, dz] of [[0.35, 0], [-0.18, 0.3], [-0.18, -0.3]]) add(barra([x + dx, o.h, z + dz], [x + dx * 0.25, 15.3, z + dz * 0.25], 0.035, M.acero, 6));
      for (let y = o.h + 0.8; y < 15; y += 0.9) {
        const k = 1 - (y - o.h) / (15.3 - o.h) * 0.75;
        add(barra([x + 0.35 * k, y, z], [x - 0.18 * k, y + 0.45, z + 0.3 * k], 0.018, M.acero, 4));
        add(barra([x - 0.18 * k, y + 0.45, z + 0.3 * k], [x - 0.18 * k, y + 0.9, z - 0.3 * k], 0.018, M.acero, 4));
      }
      const baliza = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: "#300", emissive: "#ff2a1a", emissiveIntensity: 4, toneMapped: false }));
      baliza.position.set(x, 15.45, z); baliza.userData.baliza = true; g.add(baliza);
      for (const [px, pz] of [[35, -10.5], [38.6, -6]]) {
        const plant = pieza(modelos.props_011, "potted_plant_04"); if (plant?.userData.tamano) { plant.scale.setScalar(4); plant.position.set(px, 6, pz); g.add(plant); }
      }
    }
    return sombra(g);
  }

  // ------------------------------------------------------------------ piezas singulares
  switch (id) {
    case "terraza-este": {
      add(volumen(o, M.ladrilloGrande));
      add(colocar(new THREE.Mesh(plano(o.ancho, o.prof), M.deck), o.x, o.h + 0.005, o.z));
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho + 0.12, 0.12, 0.12), M.hormigon), o.x, o.h - 0.06, o.z - o.prof / 2));
      for (const dz of [-5.6, 5.6]) {
        const p = pieza(modelos.props_011, "planter_box_02"); if (!p?.userData.tamano) continue;
        p.position.set(o.x + 2.6, o.h, o.z + dz); g.add(p);
        const s = pieza(modelos.props_011, "shrub_03_a"); if (s?.userData.tamano) { s.scale.setScalar(0.8); s.position.set(o.x + 2.6, o.h + 0.6, o.z + dz); g.add(s); }
      }
      break;
    }
    case "terraza-jardin": {
      add(volumen(o, M.ladrilloPintado));
      add(colocar(new THREE.Mesh(plano(o.ancho, o.prof), M.deck), o.x, o.h + 0.005, o.z));
      // Pérgola de madera y jardineras con arbustos y helechos (vegetación en terrazas).
      for (const [dx, dz] of [[-3.4, -2.4], [3.4, -2.4], [-3.4, 2.4], [3.4, 2.4]]) add(barra([o.x + dx, o.h, o.z + dz], [o.x + dx, o.h + 2.6, o.z + dz], 0.08, M.madera, 6));
      for (const dz of [-2.4, 2.4]) add(vigaEntre([o.x - 3.7, o.h + 2.65, o.z + dz], [o.x + 3.7, o.h + 2.65, o.z + dz], 0.14, 0.2, M.madera));
      for (let k = -3; k <= 3; k++) add(vigaEntre([o.x + k * 1.05, o.h + 2.8, o.z - 2.7], [o.x + k * 1.05, o.h + 2.8, o.z + 2.7], 0.08, 0.12, M.madera));
      [["planter_box_01", -2.6, -2.2, 0], ["planter_box_01", 2.6, -2.2, 0], ["planter_box_02", -2.6, 2.2, 0], ["outdoor_table_chair_set_01", 0.6, 0.3, 0.6]].forEach(([n, dx, dz, ry]) => {
        const p = pieza(modelos.props_011, n); if (p?.userData.tamano) { p.position.set(o.x + dx, o.h, o.z + dz); p.rotation.y = ry; g.add(p); }
        if (n.startsWith("planter")) { const s = pieza(modelos.props_011, dz < 0 ? "shrub_03_b" : "fern_02_a"); if (s?.userData.tamano) { s.position.set(o.x + dx, o.h + 0.55, o.z + dz); g.add(s); } }
      });
      break;
    }
    case "equipos-ac": case "equipos-b": {
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, 0.18, o.prof), M.hormigon), o.x, base + 0.09, o.z));
      const n = id === "equipos-b" ? 2 : 2;
      for (let i = 0; i < n; i++) {
        const u = ajustado(modelos.exterior_aircon_unit, i % 2 ? "exterior_aircon_unit_rusted" : "exterior_aircon_unit", { alto: o.h - base - 0.2, ancho: o.prof / n });
        if (!u) continue;
        u.rotation.y = -Math.PI / 2; u.position.set(o.x, base + 0.18, o.z + (i - (n - 1) / 2) * (o.prof / n)); g.add(u);
      }
      break;
    }
    case "tanque-agua": case "tanque-c": {
      // Tanque de agua neoyorquino (CC0 City Environment Pack) a la escala del colisionador.
      const alto = o.h - (id === "tanque-c" ? -3.5 : 0);
      const t = ajustado(modelos.props_cc0, "Rooftop_Watertower", { alto });
      if (t) { t.position.set(o.x, id === "tanque-c" ? -3.5 : 0, o.z); g.add(t); }
      else add(volumen(o, M.madera));
      break;
    }
    case "tanque-plataforma": case "tanque-pata-0": case "tanque-pata-1": case "tanque-pata-2": case "tanque-pata-3":
    case "tanque-c-pata-0": case "tanque-c-pata-1": case "tanque-c-pata-2": case "tanque-c-pata-3":
      break; // incluidos en el modelo del tanque
    case "pasarela-cartel": {
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, 0.06, o.prof), M.rejilla), o.x, o.h - 0.03, o.z));
      add(vigaEntre([o.x - o.ancho / 2, o.h - 0.2, o.z - o.prof / 2], [o.x + o.ancho / 2, o.h - 0.2, o.z - o.prof / 2], 0.1, 0.25, M.acero));
      add(vigaEntre([o.x - o.ancho / 2, o.h - 0.2, o.z + o.prof / 2], [o.x + o.ancho / 2, o.h - 0.2, o.z + o.prof / 2], 0.1, 0.25, M.acero));
      baranda(g, { forma: "caja", x: o.x, z: o.z - o.prof / 2 + 0.05, ancho: o.ancho, prof: 0.1, h: o.h + 1.0 }, M.acero, 1.6);
      for (const dx of [-2.6, 2.6]) {
        const f = ajustado(modelos.security_light, "security_light", { alto: 0.35 });
        if (f) { f.position.set(o.x + dx, o.h + 0.05, o.z - 0.3); f.rotation.x = -0.6; g.add(f); }
      }
      break;
    }
    case "cartel": {
      const lienzo = texturaCartel();
      const frente = new THREE.MeshStandardMaterial({ map: lienzo, emissive: "#ffffff", emissiveMap: lienzo, emissiveIntensity: 0.5, roughness: 0.6 });
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, o.h - base - 0.3, 0.1), [M.metal, M.metal, M.metal, M.metal, frente, M.metal]), o.x, base + 0.15 + (o.h - base - 0.3) / 2, o.z - 0.05));
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho + 0.2, 0.18, 0.3), M.acero), o.x, o.h - 0.09, o.z));
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho + 0.2, 0.18, 0.3), M.acero), o.x, base + 0.09, o.z));
      for (let dx = -o.ancho / 2; dx <= o.ancho / 2 + 0.01; dx += o.ancho / 4) add(vigaEntre([o.x + dx, base, o.z + 0.12], [o.x + dx, o.h, o.z + 0.12], 0.1, 0.1, M.acero));
      break;
    }
    case "cartel-col-o": case "cartel-col-e":
      add(colocar(new THREE.Mesh(cajaMetrica(0.32, o.h, 0.32), M.aceroPintado), o.x, o.h / 2, o.z));
      break;
    case "cartel-neon": {
      const tex = texturaTexto("MERIDIAN", { color: "#45e6ff" });
      const neon = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05), side: THREE.DoubleSide });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho, o.h - base - 0.2), neon);
      panel.position.set(o.x, base + 0.1 + (o.h - base - 0.2) / 2, o.z - 0.2); panel.rotation.y = Math.PI; panel.userData.neon = true; g.add(panel);
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, 0.12, 0.2), M.acero), o.x, base + 0.06, o.z));
      for (const dx of [-o.ancho / 2 + 0.2, 0, o.ancho / 2 - 0.2]) add(vigaEntre([o.x + dx, base, o.z + 0.05], [o.x + dx, o.h, o.z + 0.05], 0.08, 0.08, M.acero));
      break;
    }
    case "chimenea":
      muroLadrillo(g, o, M, M.ladrillo, M.hormigon);
      add(barra([o.x, o.h, o.z], [o.x, o.h + 0.6, o.z], 0.22, M.oxido, 14));
      break;
    case "conductos": {
      const tramos = Math.floor(o.prof / 0.6);
      for (let i = 0; i < tramos; i++) {
        const t = pieza(modelos.modular_airduct_rectangular_01, "modular_airduct_rectangular_01_single_01") ?? new THREE.Mesh(cajaMetrica(0.66, 0.52, 0.6).translate(0, 0.26, 0), M.chapa);
        t.position.set(o.x, 0.38, o.z - o.prof / 2 + 0.3 + i * 0.6 + (o.prof - tramos * 0.6) / 2);
        g.add(t);
        if (i % 3 === 0) add(colocar(new THREE.Mesh(cajaMetrica(0.75, 0.38, 0.08), M.oxido), o.x, 0.19, t.position.z));
      }
      break;
    }
    case "claraboya": {
      add(colocar(new THREE.Mesh(cajaMetrica(o.ancho, 0.35, o.prof), M.hormigon), o.x, 0.175, o.z));
      const vid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, Math.hypot(o.ancho, o.prof) / 2 - 0.15, o.h - 0.35, 4, 1).rotateY(Math.PI / 4).scale(o.ancho / Math.hypot(o.ancho, o.prof) * 1.41, 1, o.prof / Math.hypot(o.ancho, o.prof) * 1.41), M.vidrio);
      vid.position.set(o.x, 0.35 + (o.h - 0.35) / 2, o.z); add(vid);
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(barra([o.x + sx * (o.ancho / 2 - 0.12), 0.35, o.z + sz * (o.prof / 2 - 0.12)], [o.x, o.h, o.z], 0.025, M.acero, 5));
      break;
    }
    case "muro-ladrillo-s": case "muro-ladrillo-o":
      muroLadrillo(g, o, M, M.ladrillo, M.hormigon);
      break;
    case "caja-electrica": {
      const c = ajustado(modelos.utility_box_02, "utility_box_02", { alto: o.h, ancho: o.ancho });
      if (c) { c.rotation.y = Math.PI; c.position.set(o.x, 0, o.z); g.add(c); } else add(volumen(o, M.chapa));
      break;
    }
    case "tuberias-sur": {
      for (const [dz, r, y] of [[-0.2, 0.18, 0.3], [0.15, 0.13, 0.25], [0.32, 0.09, 0.55]]) add(barra([o.x - o.ancho / 2, y, o.z + dz], [o.x + o.ancho / 2, y, o.z + dz], r, M.oxido, 12));
      for (let dx = -o.ancho / 2 + 0.4; dx < o.ancho / 2; dx += 1.6) add(colocar(new THREE.Mesh(cajaMetrica(0.12, 0.7, 0.8), M.acero), o.x + dx, 0.35, o.z));
      break;
    }
    default:
      if (o.material === "metal") add(volumen(o, M.aceroPintado));
      else add(volumen(o, M.hormigon));
  }
  return sombra(g);
}

// Cornisa del kit urbano repetida a lo largo de los bordes de un techo.
function cornisa(g, { x0, x1, z0, z1, y }, modelos, nombre, omitir = "") {
  const base = pieza(modelos.ciudad_downtown, nombre);
  if (!base?.userData.tamano) return;
  const t = base.userData.tamano;
  const caras = [
    ["s", x1 - x0, (u) => [x0 + u, z0], Math.PI], ["n", x1 - x0, (u) => [x0 + u, z1], 0],
    ["e", z1 - z0, (u) => [x1, z0 + u], Math.PI / 2], ["o", z1 - z0, (u) => [x0, z0 + u], -Math.PI / 2],
  ];
  for (const [k, largo, pos, rot] of caras) {
    if (omitir.includes(k)) continue;
    const n = Math.max(1, Math.round(largo / t.x)), esc = largo / (n * t.x);
    for (let i = 0; i < n; i++) {
      const m = base.clone();
      const [x, z] = pos((i + 0.5) * t.x * esc);
      m.scale.set(esc, 0.6, 1); m.position.set(x, y - t.y * 0.6, z); m.rotation.y = rot; m.translateZ(t.z * 0.5);
      g.add(m);
    }
  }
}
