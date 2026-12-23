import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { crearRng } from "../motor/vec.js";
import { alturaEn, alturaSuelo, baseDe, esCaja, puntoDentroObstaculo } from "../fisicas/fisica.js";
import { fusionarEstatico } from "./recursos.js";
import { CALLE, visualObstaculo } from "./visual011.js";
import { sonar } from "../audio/sonido.js";

// 0.11 · Render de la destrucción del escenario.
//  - Cada elemento destructible tiene su malla intacta y una versión prefragmentada generada
//    al cargar (determinista): ladrillo y hormigón en bloques irregulares, vidrio en esquirlas,
//    madera en tablones, metal en chapas. Los estados del dato mandan:
//      intacto → dañado (grietas superpuestas, abolladuras en metal) → fracturado (la pieza se
//      ve partida, con huecos: parte de los fragmentos ya cayó) → destruido (todo cae).
//  - Los fragmentos tienen masa aparente, gravedad, rebote, rozamiento y choque contra el piso
//    y los volúmenes del escenario; los empujan las ondas, explosiones, impactos fuertes y los
//    luchadores que los pisan. Persisten durante la ronda (con un límite: los más viejos y
//    pequeños se desvanecen primero). Los escombros grandes son objetos de la simulación.
//  - Polvo, esquirlas y chispas al romperse; marcas persistentes (grietas, cráteres) en el piso.

const MAX_FRAG = { baja: 220, media: 420, alta: 700 };
const TAM_PIEZA = { ladrillo: 0.42, hormigon: 0.55, vidrio: 0.32, madera: 0.5, metal: 0.6 };
const MAX_MARCAS = 48;

function matFragmento(M, o) {
  switch (o.destructible.material) {
    case "vidrio": return M.vidrioRoto;
    case "madera": return M.tablas;
    case "metal": return M.metal;
    case "hormigon": return M.hormigon;
    default: return o.sala === "bodega" ? M.ladrilloMuro : o.sala === "sala-maquinas" ? M.ladrilloFabrica : M.ladrillo;
  }
}

// Fragmentación previa: rejilla con cortes desplazados al azar (bloques irregulares que
// rellenan el volumen sin huecos). El vidrio se parte en esquirlas finas; la madera en tablas.
function fracturar(o, semilla) {
  const r = crearRng(semilla);
  const mat = o.destructible.material, tam = TAM_PIEZA[mat] ?? 0.5;
  const base = baseDe(o);
  const W = esCaja(o) ? o.ancho : o.r * 1.6, D = esCaja(o) ? o.prof : o.r * 1.6;
  const alto = (o.forma === "rampa" ? Math.max(o.h, o.h0) : o.h) - base;
  const cortes = (L, t) => {
    const n = Math.max(1, Math.round(L / t)), c = [0];
    for (let i = 1; i < n; i++) c.push((i + (r() - 0.5) * 0.55) / n);
    c.push(1);
    return c.map((v) => v * L - L / 2);
  };
  const piezas = [];
  const cx = cortes(W, mat === "madera" && W > D ? W : tam), cz = cortes(D, mat === "madera" && D >= W ? D : tam), cy = cortes(Math.max(0.1, alto), mat === "madera" ? 0.12 : tam * 0.8);
  for (let i = 0; i < cx.length - 1; i++) for (let j = 0; j < cy.length - 1; j++) for (let k = 0; k < cz.length - 1; k++) {
    const sx = cx[i + 1] - cx[i], sy = cy[j + 1] - cy[j], sz = cz[k + 1] - cz[k];
    if (mat === "vidrio" && r() < 0.35) continue; // el vidrio estalla en menos piezas sólidas
    const x = o.x + (cx[i] + cx[i + 1]) / 2, y = base + alto / 2 + (cy[j] + cy[j + 1]) / 2, z = o.z + (cz[k] + cz[k + 1]) / 2;
    if (o.forma === "rampa" && y > alturaEn(o, x, z)) continue;
    const delgado = mat === "vidrio" ? 0.025 : null;
    piezas.push({ x, y, z, sx: delgado && sx < sz ? delgado : sx, sy, sz: delgado && sz <= sx ? delgado : sz, rx: (r() - 0.5) * 0.06, rz: (r() - 0.5) * 0.06, cae: r() });
  }
  return piezas.slice(0, 260);
}

// Textura de grietas para superponer en muros y vidrios (lienzo propio).
function texturaGrietas(semilla, vidrio) {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = crearRng(semilla);
  for (let n = 0; n < 4; n++) {
    const ox = 80 + r() * 352, oy = 80 + r() * 352;
    for (let k = 0; k < (vidrio ? 14 : 8); k++) {
      let x = ox, y = oy, a = (k / (vidrio ? 14 : 8)) * Math.PI * 2 + r() * 0.4;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 10; i++) { a += (r() - 0.5) * (vidrio ? 0.25 : 0.9); const l = 10 + r() * 22; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); }
      if (!vidrio) { g.lineWidth = 9 - n; g.strokeStyle = "rgba(210,190,165,0.55)"; g.lineCap = "round"; g.stroke(); } // borde astillado claro
      g.lineWidth = vidrio ? 1.6 : 5 - n * 0.6; g.strokeStyle = vidrio ? "rgba(255,255,255,0.9)" : "rgba(8,6,5,1)"; g.lineCap = "round"; g.stroke();
    }
    if (vidrio) for (let a = 1; a <= 3; a++) { g.beginPath(); g.arc(ox, oy, a * 22 + r() * 8, 0, Math.PI * 2); g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,0.6)"; g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function DestruccionEscena({ juego, escenario, M, modelos, calidad }) {
  const maxFrag = MAX_FRAG[calidad] ?? 420;
  const sistema = useMemo(() => {
    const raiz = new THREE.Group();
    const texG = texturaGrietas(17, false), texV = texturaGrietas(23, true);
    const elementos = escenario.obstaculos.filter((o) => o.destructible).map((o, idx) => {
      const intacto = fusionarEstatico(visualObstaculo(o, M, modelos, { calidad, todos: escenario.obstaculos }));
      // Materiales propios (oscurecer, abollar y desvanecer sin afectar al resto).
      intacto.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.userData.pos0 = m.geometry.attributes.position.array.slice(); } });
      raiz.add(intacto);
      // Capa de grietas: caja apenas mayor que el volumen, con la textura recortada.
      let grietas = null;
      if (o.destructible.material !== "metal" && esCaja(o)) {
        const b = baseDe(o), alto = o.h - b;
        const mat = new THREE.MeshBasicMaterial({ map: o.destructible.material === "vidrio" ? texV : texG, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: o.destructible.material !== "vidrio" });
        grietas = new THREE.Mesh(new THREE.BoxGeometry(o.ancho + 0.02, alto + 0.02, o.prof + 0.02), mat);
        grietas.position.set(o.x, b + alto / 2, o.z);
        raiz.add(grietas);
      }
      return { o, intacto, grietas, estado: "intacto", piezas: null, fracturado: null, semilla: 1000 + idx * 37, mat: matFragmento(M, o) };
    });
    // Fragmentos: una malla instanciada por material (caja unitaria escalada por instancia).
    const lotes = new Map();
    const lote = (mat) => {
      if (!lotes.has(mat)) {
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, maxFrag);
        im.count = 0; im.castShadow = calidad !== "baja"; im.receiveShadow = true; im.frustumCulled = false;
        raiz.add(im);
        lotes.set(mat, { im, frag: [] });
      }
      return lotes.get(mat);
    };
    // Marcas persistentes en el piso (grietas, cráteres, quemaduras).
    const texM = texturaGrietas(91, false);
    const marcas = Array.from({ length: MAX_MARCAS }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texM, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: 1 }));
      m.visible = false; raiz.add(m); return m;
    });
    // 0.11: fuego de los incendios (llamas y humo en sprites aditivos) y arcos eléctricos.
    const texLlama = new THREE.TextureLoader().load("./vfx/llama.webp"), texHumo = new THREE.TextureLoader().load("./vfx/humo.webp");
    const fuegos = Array.from({ length: 6 }, () => {
      const g = new THREE.Group(); g.visible = false;
      const llamas = Array.from({ length: 4 }, (_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLlama, color: new THREE.Color(2.2, 1.2, 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); sp.userData.i = i; g.add(sp); return sp; });
      const humo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHumo, color: "#3a3330", transparent: true, opacity: 0.45, depthWrite: false })); g.add(humo);
      raiz.add(g); return { g, llamas, humo };
    });
    const arcos = Array.from({ length: 6 }, () => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
      const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(1.8, 2.6, 4), transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }));
      l.visible = false; l.frustumCulled = false; raiz.add(l); return { l, vida: 0, a: new THREE.Vector3(), b: new THREE.Vector3() };
    });
    return { raiz, elementos, lotes, lote, marcas, sigMarca: 0, simRef: null, escenaRef: null, polvo: [], fuegos, arcos, sigArco: 0 };
  }, [escenario, M, modelos, calidad, maxFrag]);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3() }), []);

  // Lanzar fragmentos (desde la pieza prefragmentada) con un impulso alejándose del golpe.
  const soltar = (el, piezas, punto, fuerza = 1) => {
    const L = sistema.lote(el.mat);
    for (const pz of piezas) {
      if (L.frag.length >= maxFrag) {
        // Límite: el fragmento más viejo y pequeño se desvanece para dejar lugar.
        let peor = 0; for (let i = 1; i < L.frag.length; i++) if (L.frag[i].edad > L.frag[peor].edad * 1.2 || L.frag[i].sx * L.frag[i].sy < L.frag[peor].sx * L.frag[peor].sy * 0.5) peor = i;
        L.frag.splice(peor, 1);
      }
      const dx = pz.x - (punto?.x ?? el.o.x), dz = pz.z - (punto?.z ?? el.o.z), dy = pz.y - (punto?.y ?? pz.y);
      const d = Math.hypot(dx, dy, dz) || 1, k = (3 + Math.random() * 3.5) * fuerza / Math.max(0.6, d);
      const vidrio = el.o.destructible.material === "vidrio";
      L.frag.push({
        p: new THREE.Vector3(pz.x, pz.y, pz.z),
        v: new THREE.Vector3((dx / d) * k + (Math.random() - 0.5) * 1.5, 1.2 + Math.random() * (vidrio ? 3 : 2.2), (dz / d) * k + (Math.random() - 0.5) * 1.5),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.rx, 0, pz.rz)),
        w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9),
        sx: pz.sx * 0.94, sy: pz.sy * 0.94, sz: pz.sz * 0.94, reposo: false, edad: 0, masa: pz.sx * pz.sy * pz.sz,
      });
    }
  };

  // Malla del estado "fracturado": las piezas que siguen en su lugar, con juntas abiertas.
  const mostrarFracturado = (el) => {
    el.piezas ??= fracturar(el.o, el.semilla);
    const quedan = el.piezas.filter((p) => p.cae > 0.32);
    const caen = el.piezas.filter((p) => p.cae <= 0.32);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), el.mat, Math.max(1, quedan.length));
    quedan.forEach((p, i) => { tmp.m.compose(tmp.p.set(p.x, p.y, p.z), tmp.q.setFromEuler(tmp.e.set(p.rx * 2, 0, p.rz * 2)), tmp.s.set(p.sx * 0.95, p.sy * 0.95, p.sz * 0.95)); im.setMatrixAt(i, tmp.m); });
    im.count = quedan.length; im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
    sistema.raiz.add(im);
    el.fracturado = { im, quedan };
    return caen;
  };

  const marca = (p, escala) => {
    const m = sistema.marcas[sistema.sigMarca++ % MAX_MARCAS];
    m.position.set(p.x, (p.y ?? 0) + 0.025 + (sistema.sigMarca % 5) * 0.002, p.z); m.rotation.y = Math.random() * 6.28;
    m.scale.setScalar(escala); m.visible = true;
  };

  // Aplica un empuje radial a los fragmentos (ondas, explosiones, golpes fuertes).
  const empujar = (c, radio, fuerza) => {
    for (const { frag } of sistema.lotes.values()) for (const f of frag) {
      const dx = f.p.x - c.x, dy = f.p.y - (c.y ?? f.p.y), dz = f.p.z - c.z, d = Math.hypot(dx, dy, dz);
      if (d > radio) continue;
      const k = fuerza * (1 - d / radio) / Math.max(0.3, Math.cbrt(f.masa) * 2.2);
      f.v.x += (dx / (d || 1)) * k; f.v.z += (dz / (d || 1)) * k; f.v.y += k * 0.6 + 1; f.reposo = false;
      f.w.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    }
  };

  useEffect(() => {
    const J = juego.current;
    J.escena = {
      evento(ev, sim) {
        const fx = J.efectos;
        switch (ev.tipo) {
          case "escena": {
            // Daño visible desde el primer golpe: saltan esquirlas del punto de impacto.
            const el = sistema.elementos.find((x) => x.o.id === ev.id);
            if (el && ev.estado !== "destruido" && ev.material !== "metal") {
              el.piezas ??= fracturar(el.o, el.semilla);
              const cerca = el.piezas.map((p) => ({ p, d: Math.hypot(p.x - ev.punto.x, p.y - ev.punto.y, p.z - ev.punto.z) })).sort((a, b) => a.d - b.d).slice(0, 3)
                .map(({ p }) => ({ ...p, sx: p.sx * 0.35, sy: p.sy * 0.35, sz: p.sz * 0.35, x: p.x + (ev.punto.x - p.x) * 0.5, z: p.z + (ev.punto.z - p.z) * 0.5 }));
              soltar(el, cerca, ev.punto, 0.7);
            }
            const vidrio = ev.material === "vidrio", madera = ev.material === "madera", metal = ev.material === "metal";
            fx?.polvo(ev.punto, vidrio ? 3 : ev.estado === "destruido" ? 26 : 8, ev.estado === "destruido" ? 5 : 2.5);
            if (metal || vidrio) fx?.impacto(ev.punto, { fuerte: ev.estado !== "danado", color: vidrio ? "#e6f6ff" : "#ffd28a" });
            if (madera && ev.estado !== "intacto") fx?.polvo(ev.punto, 6, 3);
            J.cam && (J.cam.temblor = Math.max(J.cam.temblor ?? 0, ev.estado === "destruido" ? 0.25 : 0.06));
            if (ev.estado !== ev.anterior) sonar(ev.estado === "destruido" && !vidrio && !madera ? "derrumbe" : vidrio ? "rotura" : madera ? "madera" : metal ? "metal" : "rotura", ev.estado === "destruido" ? 1 : 0.6);
            break;
          }
          case "escenaDestruida": marca({ ...ev.punto, y: alturaSuelo(sim.escenario, { ...ev.punto, y: ev.punto.y + 0.5 }, 0, 4) }, 2.2); break;
          case "aterrizajePesado": marca(ev.punto, 1.4 + ev.fuerza * 2.2); empujar(ev.punto, 3.5, 8 * ev.fuerza); break;
          case "grieta": if (ev.crater) marca(ev.punto, ev.radio * 1.2); empujar(ev.punto, ev.radio + 1, 7); break;
          case "onda": empujar(ev.punto ?? ev.centro, (ev.radioMax ?? 4) + 0.5, 10); break;
          case "zonaImpacto": empujar(ev.punto, (ev.radio ?? 3) + 1, 12); marca(ev.punto, (ev.radio ?? 2) * 1.1); break;
          case "objetoDestruido": if (ev.clase === "tanqueGas" || ev.clase === "generador") { empujar(ev.punto, 4, 14); marca(ev.punto, 2.4); } break;
          case "impacto": if (ev.fuerte) empujar(ev.punto, 1.8, 5); break;
          case "conduccion": { const a = sistema.arcos[sistema.sigArco++ % sistema.arcos.length]; a.a.set(ev.desde.x, ev.desde.y, ev.desde.z); a.b.set(ev.punto.x, ev.punto.y, ev.punto.z); a.vida = 0.35; break; }
          case "incendio": sonar("fuego", 0.8); break;
          case "proyectilFin": empujar(ev.punto, 1.4, 4); break;
          default:
        }
      },
    };
    return () => { if (J.escena) J.escena = null; };
  }, [juego, sistema]);

  useFrame((_, dtReal) => {
    const J = juego.current, sim = J.sim;
    if (!sim?.escena) return;
    const dt = J.pausa ? 0 : Math.min(dtReal, 0.05) * (J.escalaTiempo ?? 1);
    // Nueva ronda o reinicio: todo vuelve a estar intacto.
    if (sistema.escenaRef !== sim.escena && sistema.escenaRef && Object.values(sim.escena.estados).every((s) => s.estado === "intacto")) {
      for (const el of sistema.elementos) { el.estado = "__"; if (el.fracturado) { sistema.raiz.remove(el.fracturado.im); el.fracturado = null; } }
      for (const L of sistema.lotes.values()) L.frag.length = 0;
      for (const m of sistema.marcas) m.visible = false;
    }
    sistema.escenaRef = sim.escena;
    // Estados de la simulación → representación.
    for (const el of sistema.elementos) {
      const st = sim.escena.estados[el.o.id]; if (!st) continue;
      const vida = st.vida / st.max;
      if (st.estado !== el.estado) {
        const antes = el.estado;
        el.estado = st.estado;
        const metal = el.o.destructible.material === "metal";
        if (st.estado === "intacto" || st.estado === "danado") {
          el.intacto.visible = true;
          if (el.fracturado) { sistema.raiz.remove(el.fracturado.im); el.fracturado = null; }
        }
        if (st.estado === "fracturado") {
          if (metal) { el.intacto.visible = true; }
          else { el.intacto.visible = false; const caen = el.fracturado ? [] : mostrarFracturado(el); soltar(el, caen, null, 0.6); }
        }
        if (st.estado === "destruido") {
          el.intacto.visible = false;
          if (el.grietas) el.grietas.visible = false;
          const resto = el.fracturado ? el.fracturado.quedan : (el.piezas ??= fracturar(el.o, el.semilla));
          if (el.fracturado) { sistema.raiz.remove(el.fracturado.im); el.fracturado = null; }
          soltar(el, resto, null, 1.2);
        }
        // Metal: abolladuras (desplazamiento de vértices según el daño) y tono quemado.
        if (metal) {
          const k = st.estado === "danado" ? 0.03 : st.estado === "fracturado" ? 0.075 : 0;
          el.intacto.traverse((m) => {
            if (!m.isMesh || !m.userData.pos0) return;
            const a = m.geometry.attributes.position, p0 = m.userData.pos0;
            for (let i = 0; i < a.count; i++) {
              const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2];
              const n = Math.sin(x * 5.1 + z * 3.7) * Math.cos(y * 4.3 - x * 2.1);
              a.array[i * 3] = x + n * k; a.array[i * 3 + 1] = y - Math.abs(n) * k * 1.4; a.array[i * 3 + 2] = z + n * k * 0.8;
            }
            a.needsUpdate = true; m.geometry.computeVertexNormals();
          });
        }
        void antes;
      }
      // Oscurecimiento progresivo y grietas superpuestas según la vida restante.
      if (el.grietas) el.grietas.material.opacity = el.estado === "intacto" ? (vida < 0.95 ? (1 - vida) * 0.5 : 0) : el.estado === "danado" ? 0.65 : 0.9;
      el.intacto.traverse((m) => { if (m.isMesh && m.material.color) { m.material.userData.c0 ??= m.material.color.clone(); m.material.color.copy(m.material.userData.c0).multiplyScalar(0.6 + 0.4 * vida); } });
    }
    // Incendios activos de la simulación → llamas y humo.
    const t = performance.now() / 1000;
    sistema.fuegos.forEach((F, i) => {
      const f = sim.incendios?.[i];
      F.g.visible = !!f; if (!f) return;
      F.g.position.set(f.pos.x, f.pos.y, f.pos.z);
      const k = Math.min(1, f.vida / 60);
      F.llamas.forEach((sp, j) => {
        const fl = 0.8 + 0.25 * Math.sin(t * (9 + j * 2.3) + j);
        sp.position.set(Math.sin(j * 2.1) * f.radio * 0.4, 0.45 + j * 0.18 + fl * 0.15, Math.cos(j * 2.1) * f.radio * 0.4);
        sp.scale.set(f.radio * 0.9 * fl * k, f.radio * 1.4 * fl * k, 1);
      });
      F.humo.position.set(0, 1.8 + Math.sin(t) * 0.2, 0); F.humo.scale.setScalar(f.radio * 2.4 * k);
    });
    // Arcos eléctricos (zigzag que se regenera cada cuadro).
    for (const A of sistema.arcos) {
      A.vida -= dtReal; A.l.visible = A.vida > 0; if (!A.l.visible) continue;
      const pos = A.l.geometry.attributes.position;
      for (let i = 0; i < 10; i++) {
        const u = i / 9, j = i === 0 || i === 9 ? 0 : 0.35;
        pos.setXYZ(i, A.a.x + (A.b.x - A.a.x) * u + (Math.random() - 0.5) * j, A.a.y + (A.b.y - A.a.y) * u + (Math.random() - 0.5) * j, A.a.z + (A.b.z - A.a.z) * u + (Math.random() - 0.5) * j);
      }
      pos.needsUpdate = true; A.l.material.opacity = Math.min(1, A.vida * 4);
    }
    // Física de fragmentos (solo visual, pero choca con el mismo mundo que la simulación).
    const esc = sim.escenario;
    for (const L of sistema.lotes.values()) {
      const { im, frag } = L;
      for (const f of frag) {
        f.edad += dt;
        // Los luchadores que pasan por encima patean los fragmentos.
        for (const l of sim.luchadores) {
          const dx = f.p.x - l.pos.x, dz = f.p.z - l.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.55 && Math.abs(f.p.y - l.pos.y) < 0.6) { const v = Math.hypot(l.vel.x, l.vel.z); if (v > 2) { f.v.x += (dx / (d || 1)) * v * 0.35 + l.vel.x * 0.25; f.v.z += (dz / (d || 1)) * v * 0.35 + l.vel.z * 0.25; f.v.y += 1.2; f.reposo = false; } }
        }
        if (f.reposo || dt === 0) continue;
        f.v.y -= 20 * dt;
        const px = f.p.x, pz = f.p.z;
        f.p.addScaledVector(f.v, dt);
        // Rebote lateral contra muros y volúmenes.
        if (puntoDentroObstaculo(esc, f.p, 0) && f.p.y < alturaSuelo(esc, f.p, 0, 0.3) + 0.01) { /* sobre un tope: lo resuelve el piso */ }
        else if (puntoDentroObstaculo(esc, f.p, 0)) { f.p.x = px; f.p.z = pz; f.v.x *= -0.35; f.v.z *= -0.35; }
        let piso = alturaSuelo(esc, { x: f.p.x, y: f.p.y + 0.35, z: f.p.z }, 0, 0.35);
        if (piso <= (esc.fondo ?? -30) + 0.01) piso = CALLE;
        const medio = Math.min(f.sx, f.sy, f.sz) * 0.5;
        if (f.p.y - medio <= piso) {
          f.p.y = piso + medio;
          if (f.v.y < -1.5) { f.v.y *= -0.22; f.v.x *= 0.7; f.v.z *= 0.7; f.w.multiplyScalar(0.55); }
          else { f.v.y = 0; f.v.x *= 0.86; f.v.z *= 0.86; f.w.multiplyScalar(0.8); }
          if (f.v.lengthSq() < 0.05 && f.w.lengthSq() < 0.3) {
            // Asentado de plano (sin quedar en equilibrio sobre una arista).
            f.reposo = true; f.e ??= new THREE.Euler(); f.e.setFromQuaternion(f.q);
            f.q.setFromEuler(f.e.set(Math.round(f.e.x / (Math.PI / 2)) * (Math.PI / 2), f.e.y, Math.round(f.e.z / (Math.PI / 2)) * (Math.PI / 2)));
          }
        }
        if (!f.reposo) { tmp.e.set(f.w.x * dt, f.w.y * dt, f.w.z * dt); f.q.multiply(tmp.q.setFromEuler(tmp.e)); }
      }
      frag.forEach((f, i) => { im.setMatrixAt(i, tmp.m.compose(f.p, f.q, tmp.s.set(f.sx, f.sy, f.sz))); });
      im.count = frag.length; im.instanceMatrix.needsUpdate = true;
    }
  });

  return <primitive object={sistema.raiz} />;
}
