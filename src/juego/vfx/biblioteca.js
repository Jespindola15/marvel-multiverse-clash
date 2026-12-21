import * as THREE from "three";
import {
  BatchedRenderer, ParticleSystem, RenderMode, ConstantValue, IntervalValue, ConstantColor, RandomColor,
  SphereEmitter, PointEmitter, ConeEmitter, DonutEmitter, CircleEmitter, ColorOverLife, SizeOverLife, FrameOverLife, RotationOverLife, ApplyForce,
  SpeedOverLife, Gradient, PiecewiseBezier, Bezier, Vector3 as QV3, Vector4 as QV4,
} from "three.quarks";

// Biblioteca de VFX 0.6 (three.quarks, MIT) con texturas CC0 del Brackeys VFX Bundle
// (Kenney Particle Pack, RPicster, flipbooks de Thomas Iché, hojas de CodeManu), importadas
// por herramientas/importar-vfx.py a public/vfx. Un único BatchedRenderer agrupa todos los
// sistemas por material: pocas llamadas de dibujo aunque haya muchos efectos a la vez.
// Cada preset es un grupo de sistemas reciclables (pool): disparar = mover y reiniciar.

import HOJAS from "./hojas.js";

const RUTA = "./vfx/";
const c4 = (hex, a = 1) => { const c = new THREE.Color(hex); return new QV4(c.r, c.g, c.b, a); };
const c3 = (hex) => { const c = new THREE.Color(hex); return new QV3(c.r, c.g, c.b); };
const curva = (a, b, c, d) => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);
const grad = (cols, alfas = [[1, 0], [1, 0.6], [0, 1]]) => new Gradient(cols.map(([h, t]) => [c3(h), t]), alfas);

// Definición de presets: textura, mezcla, forma, vida, velocidad, tamaño, color y comportamiento.
// "hoja": [columnas, filas, cuadros] para flipbooks animados.
const PRESETS = {
  chispas: { tex: "chispa", n: 16, vida: [0.18, 0.4], vel: [6, 14], tam: [0.08, 0.16], modo: "estirado", gravedad: 9, forma: "esfera", radio: 0.05 },
  chispasFinas: { tex: "chispa3", n: 10, vida: [0.12, 0.28], vel: [4, 9], tam: [0.05, 0.1], modo: "estirado", gravedad: 6, forma: "esfera", radio: 0.05 },
  destello: { tex: "destello", n: 1, vida: [0.09, 0.12], vel: [0, 0], tam: [1.1, 1.4], crece: [0.6, 1.4] },
  luz: { tex: "luz", n: 1, vida: [0.18, 0.22], vel: [0, 0], tam: [1.6, 2], crece: [0.5, 1.3] },
  golpe: { tex: "impactoBlanco", hoja: true, n: 1, vida: [0.2, 0.2], vel: [0, 0], tam: [0.9, 1.1] },
  golpeGrande: { tex: "golpeGrande", hoja: true, n: 1, vida: [0.26, 0.26], vel: [0, 0], tam: [1.5, 1.8] },
  explosion: { tex: "explosionAnim", hoja: true, n: 2, vida: [0.7, 0.9], vel: [0.2, 1], tam: [2.6, 3.4], mezcla: "normal", radio: 0.3 },
  humo: { tex: "humoExplosionAnim", hoja: true, n: 4, vida: [1.1, 1.6], vel: [0.5, 1.6], tam: [1.6, 2.6], mezcla: "normal", radio: 0.5, sube: 1.2 },
  polvo: { tex: "humo", n: 10, vida: [0.6, 1.1], vel: [2, 5], tam: [0.6, 1.3], mezcla: "normal", forma: "anillo", radio: 0.6, gravedad: -0.6, crece: [0.6, 1.8], rot: 1.5 },
  humoNegro: { tex: "humo", n: 8, vida: [0.5, 0.9], vel: [1.5, 4], tam: [0.5, 1], mezcla: "normal", radio: 0.2, crece: [0.6, 1.6], rot: 2 },
  anilloElectrico: { tex: "anilloElectrico", hoja: true, n: 1, vida: [0.3, 0.3], vel: [0, 0], tam: [1.7, 1.9] },
  arcos: { tex: "chispa2", n: 8, vida: [0.08, 0.16], vel: [3, 7], tam: [0.25, 0.45], radio: 0.3, rot: 12 },
  magia: { tex: "magia", n: 12, vida: [0.3, 0.6], vel: [1.5, 4], tam: [0.14, 0.28], radio: 0.15, rot: 4, frena: true },
  simbolo: { tex: "simbolo", n: 1, vida: [0.35, 0.35], vel: [0, 0], tam: [1.2, 1.2], crece: [0.7, 1.4], rot: 2 },
  vortice: { tex: "vortice", hoja: true, n: 1, vida: [0.5, 0.5], vel: [0, 0], tam: [3, 3] },
  corte: { tex: "corte", n: 1, vida: [0.12, 0.14], vel: [0, 0], tam: [1.6, 1.9], crece: [0.8, 1.25], rotInicial: true },
  corteDoble: { tex: "corte2", n: 2, vida: [0.12, 0.16], vel: [0, 0], tam: [1.3, 1.7], crece: [0.8, 1.3], rotInicial: true },
  fogonazo: { tex: "fogonazo", n: 1, vida: [0.05, 0.06], vel: [0, 0], tam: [0.55, 0.7], rotInicial: true },
  estrella: { tex: "estrella", n: 3, vida: [0.15, 0.25], vel: [0.5, 2], tam: [0.4, 0.7], radio: 0.1, rotInicial: true },
  ondaPurpura: { tex: "ondaPurpura", hoja: true, n: 1, vida: [0.4, 0.4], vel: [0, 0], tam: [2.4, 2.6] },
  fuego: { tex: "fuegoAnim", hoja: true, n: 6, vida: [0.45, 0.8], vel: [0.6, 2], tam: [0.8, 1.4], radio: 0.3, sube: 2.2 },
  llamarada: { tex: "llama", n: 10, vida: [0.25, 0.5], vel: [2, 6], tam: [0.4, 0.8], radio: 0.15, crece: [1, 0.3], rot: 3, sube: 1.5 },
  anilloFuego: { tex: "anilloFuego", hoja: true, n: 1, vida: [0.45, 0.45], vel: [0, 0], tam: [3, 3.2] },
  simbionte: { tex: "humo2", n: 9, vida: [0.3, 0.55], vel: [3, 7], tam: [0.3, 0.6], mezcla: "normal", radio: 0.1, crece: [1, 0.2], gravedad: 7, rot: 3 },
  tela: { tex: "humo2", n: 7, vida: [0.3, 0.5], vel: [1.5, 3.5], tam: [0.3, 0.55], mezcla: "normal", radio: 0.1, crece: [0.7, 1.5], rot: 1 },
  carga: { tex: "carga", hoja: true, n: 1, vida: [0.45, 0.45], vel: [0, 0], tam: [2.2, 2.2] },
  estallido: { tex: "estallidoEstrella", hoja: true, n: 1, vida: [0.4, 0.4], vel: [0, 0], tam: [3, 3.2] },
  remolino: { tex: "remolino", n: 1, vida: [0.3, 0.3], vel: [0, 0], tam: [1.4, 1.4], crece: [0.5, 1.5], rot: 8 },
};

// Paleta de impacto de cada personaje: qué presets usa y con qué color. Ningún personaje
// comparte combinación: Wolverine corta con chispas de metal, Deadpool con dos tajos blancos
// y fogonazos, Thor descarga anillos eléctricos, Torch quema, Venom salpica biomasa…
export const PERFIL_VFX = {
  venom: { golpe: [["simbionte", "#0b0b14"], ["golpe", "#d8d8ff"]], fuerte: [["golpeGrande", "#cfd2ff"], ["simbionte", "#0b0b14"]] },
  spiderman: { golpe: [["golpe", "#ffffff"], ["tela", "#f4f4f4"]], fuerte: [["golpeGrande", "#ffffff"], ["chispasFinas", "#ff4a4a"]] },
  hulk: { golpe: [["golpeGrande", "#b8ff9a"], ["polvo", "#8f8577"]], fuerte: [["golpeGrande", "#d6ffb8"], ["polvo", "#8f8577"], ["humoNegro", "#6e6a62"]] },
  thor: { golpe: [["anilloElectrico", "#bfe4ff"], ["arcos", "#cfeaff"]], fuerte: [["anilloElectrico", "#e2f2ff"], ["arcos", "#cfeaff"], ["polvo", "#8a8a90"]] },
  ironman: { golpe: [["destello", "#9ff1ff"], ["chispas", "#bff6ff"]], fuerte: [["estallido", "#9ff1ff"], ["chispas", "#ffd27a"]] },
  doctor_strange: { golpe: [["magia", "#ffb347"], ["simbolo", "#ffae3a"]], fuerte: [["estallido", "#ffae3a"], ["magia", "#ffcf7a"]] },
  wolverine: { golpe: [["corte", "#e8f0ff"], ["chispas", "#ffe9b0"]], fuerte: [["corteDoble", "#ffffff"], ["chispas", "#ffe9b0"]] },
  deadpool: { golpe: [["corteDoble", "#ffffff"], ["chispasFinas", "#ff3b3b"]], fuerte: [["corteDoble", "#ffffff"], ["golpe", "#ff6a6a"]], bala: [["chispasFinas", "#ffe27a"]] },
  daredevil: { golpe: [["golpe", "#ff6a6a"], ["estrella", "#ff4a4a"]], fuerte: [["golpeGrande", "#ff7a7a"], ["estrella", "#ff4a4a"]] },
  black_panther: { golpe: [["corte", "#c68bff"], ["chispasFinas", "#b07bff"]], fuerte: [["ondaPurpura", "#c9a0ff"], ["chispas", "#b07bff"]] },
  magneto: { golpe: [["remolino", "#ff5ad1"], ["chispasFinas", "#ff8ae0"]], fuerte: [["estallido", "#ff5ad1"], ["chispas", "#ffb0ee"]] },
  human_torch: { golpe: [["llamarada", "#ffb050"], ["fuego", "#ffffff"]], fuerte: [["anilloFuego", "#ffffff"], ["fuego", "#ffffff"], ["llamarada", "#ffb050"]] },
  ultron: { golpe: [["destello", "#ff4b4b"], ["chispas", "#ff8a6a"]], fuerte: [["estallido", "#ff5a3a"], ["chispas", "#ff8a6a"]] },
};

export class BibliotecaVFX {
  constructor(padre, { calidad = "media" } = {}) {
    this.lote = new BatchedRenderer();
    this.lote.frustumCulled = false;
    this.lote.renderOrder = 3;
    padre.add(this.lote);
    this.padre = padre;
    this.factor = calidad === "baja" ? 0.5 : calidad === "media" ? 0.8 : 1;
    this.cargador = new THREE.TextureLoader();
    this.texturas = new Map();
    this.pools = new Map();
    this.continuos = new Map();
    this.activos = 0;
  }

  textura(nombre) {
    let t = this.texturas.get(nombre);
    if (!t) {
      t = this.cargador.load(`${RUTA}${nombre}.webp`);
      t.colorSpace = THREE.SRGBColorSpace;
      this.texturas.set(nombre, t);
    }
    return t;
  }

  crearSistema(id) {
    const p = PRESETS[id];
    const meta = p.hoja ? HOJAS[p.tex] : null;
    const hoja = meta ? [meta.columnas, meta.filas, meta.cuadros] : null;
    const normal = p.mezcla === "normal";
    const material = new THREE.MeshBasicMaterial({
      map: this.textura(p.tex), transparent: true, depthWrite: false,
      blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const forma = p.forma === "anillo" ? new ConeEmitter({ radius: p.radio ?? 0.5, angle: Math.PI / 2.1, thickness: 0.2 })
      : p.radio ? new SphereEmitter({ radius: p.radio, thickness: 1 }) : new PointEmitter();
    const n = Math.max(1, Math.round(p.n * (p.n > 2 ? this.factor : 1)));
    const sis = new ParticleSystem({
      duration: 1, looping: false, autoDestroy: false, worldSpace: true,
      startLife: new IntervalValue(p.vida[0], p.vida[1]),
      startSpeed: new IntervalValue(p.vel[0], p.vel[1]),
      startSize: new IntervalValue(p.tam[0], p.tam[1]),
      startRotation: p.rotInicial ? new IntervalValue(0, Math.PI * 2) : new ConstantValue(0),
      startColor: new ConstantColor(new QV4(1, 1, 1, 1)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(n), cycle: 1, interval: 0.01, probability: 1 }],
      shape: forma, material,
      renderMode: p.modo === "estirado" ? RenderMode.StretchedBillBoard : RenderMode.BillBoard,
      rendererEmitterSettings: p.modo === "estirado" ? { speedFactor: 0.04, lengthFactor: 1 } : undefined,
      uTileCount: hoja?.[0] ?? 1, vTileCount: hoja?.[1] ?? 1,
      renderOrder: 3,
    });
    // Color: blanco → color del personaje (el tinte se aplica por disparo en startColor).
    sis.addBehavior(new ColorOverLife(grad([["#ffffff", 0], ["#ffffff", 1]], normal ? [[0.9, 0], [0.7, 0.5], [0, 1]] : [[1, 0], [0.8, 0.4], [0, 1]])));
    if (hoja) sis.addBehavior(new FrameOverLife(curva(0, hoja[2] / 3, (hoja[2] * 2) / 3, hoja[2] - 1)));
    if (p.crece) sis.addBehavior(new SizeOverLife(curva(p.crece[0], (p.crece[0] * 2 + p.crece[1]) / 3, (p.crece[0] + p.crece[1] * 2) / 3, p.crece[1])));
    if (p.rot) sis.addBehavior(new RotationOverLife(new IntervalValue(-p.rot, p.rot)));
    if (p.gravedad) sis.addBehavior(new ApplyForce(new QV3(0, -1, 0), new ConstantValue(p.gravedad)));
    if (p.sube) sis.addBehavior(new ApplyForce(new QV3(0, 1, 0), new ConstantValue(p.sube)));
    if (p.frena) sis.addBehavior(new SpeedOverLife(curva(1, 0.5, 0.2, 0)));
    this.lote.addSystem(sis);
    this.padre.add(sis.emitter);
    return sis;
  }

  // Dispara un preset en un punto con un tinte. Cada preset recicla hasta 6 sistemas.
  disparar(id, punto, color = "#ffffff", escala = 1) {
    if (!PRESETS[id]) return;
    let pool = this.pools.get(id);
    if (!pool) { pool = { sis: [], i: 0 }; this.pools.set(id, pool); }
    let sis;
    if (pool.sis.length < 6) { sis = this.crearSistema(id); pool.sis.push(sis); }
    else { sis = pool.sis[pool.i]; pool.i = (pool.i + 1) % pool.sis.length; }
    sis.emitter.position.set(punto.x, punto.y, punto.z);
    sis.emitter.scale.setScalar(escala);
    sis.emitter.rotation.set(id === "polvo" ? -Math.PI / 2 : 0, 0, 0);
    sis.emitter.updateMatrixWorld(true);
    sis.startColor = new ConstantColor(c4(color));
    sis.restart();
    sis.play();
  }

  // Impacto con la paleta propia del personaje atacante.
  impacto(idPersonaje, punto, { fuerte = false, clase } = {}) {
    const perfil = PERFIL_VFX[idPersonaje];
    if (!perfil) return false;
    const lista = (clase === "bala" && perfil.bala) || (fuerte ? perfil.fuerte : perfil.golpe);
    for (const [id, color] of lista) {
      const enSuelo = id === "polvo";
      this.disparar(id, enSuelo ? { x: punto.x, y: 0.05, z: punto.z } : punto, color, fuerte ? 1.15 : 1);
    }
    return true;
  }

  // Emisores continuos (anillo de fuego, charcos de combustión, aura): un sistema en bucle por
  // clave; cada frame se reposiciona y se ajusta su forma. Si no se toca en el frame, deja de
  // emitir y sus partículas terminan su vida.
  continuo(clave, tipo, punto, { radio = 1, tasa = 30, color = "#ffffff" } = {}) {
    let c = this.continuos.get(clave);
    if (!c) {
      const fuego = tipo !== "chispasContinuas";
      const material = new THREE.MeshBasicMaterial({ map: this.textura(fuego ? "fuegoAnim" : "chispa"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const forma = tipo === "aro" ? new DonutEmitter({ radius: 1, thickness: 0.15, donutRadius: 0.05 }) : new CircleEmitter({ radius: 1, thickness: 1 });
      const sis = new ParticleSystem({
        duration: 1, looping: true, worldSpace: true,
        startLife: new IntervalValue(0.45, 0.85), startSpeed: new IntervalValue(0.1, 0.5), startSize: new IntervalValue(fuego ? 0.9 : 0.06, fuego ? 1.6 : 0.12),
        startRotation: new IntervalValue(-0.3, 0.3), startColor: new ConstantColor(c4(color)),
        emissionOverTime: new ConstantValue(tasa * this.factor), shape: forma, material,
        renderMode: RenderMode.BillBoard, uTileCount: 8, vTileCount: 8, startTileIndex: new ConstantValue(0), renderOrder: 3,
      });
      sis.addBehavior(new FrameOverLife(curva(0, 21, 42, 63)));
      sis.addBehavior(new ColorOverLife(grad([["#ffffff", 0], ["#ffd2a0", 1]], [[0, 0], [1, 0.15], [0.8, 0.6], [0, 1]])));
      sis.addBehavior(new SizeOverLife(curva(0.6, 1, 0.9, 0.5)));
      sis.addBehavior(new ApplyForce(new QV3(0, 1, 0), new ConstantValue(2.6)));
      sis.emitter.rotation.x = -Math.PI / 2; // círculo/donut en el plano del suelo
      this.lote.addSystem(sis); this.padre.add(sis.emitter);
      c = { sis, tocado: true, tasa };
      this.continuos.set(clave, c);
    }
    c.tocado = true;
    c.sis.emitter.position.set(punto.x, punto.y, punto.z);
    c.sis.emitterShape.radius = radio;
    c.sis.emissionOverTime = new ConstantValue(tasa * this.factor);
  }

  actualizar(dt) {
    for (const c of this.continuos.values()) {
      if (!c.tocado) c.sis.emissionOverTime = new ConstantValue(0);
      c.tocado = false;
    }
    this.lote.update(dt);
  }

  // Precarga: crea un sistema de cada preset usado por los personajes en combate (evita
  // tirones de compilación de shaders la primera vez que se golpea).
  precargar(ids) {
    const usados = new Set(["explosion", "humo", "polvo", "destello", "fogonazo", "vortice", "anilloElectrico", "carga"]);
    for (const id of ids) for (const k of ["golpe", "fuerte", "bala"]) for (const [p] of PERFIL_VFX[id]?.[k] ?? []) usados.add(p);
    for (const p of usados) if (!this.pools.has(p)) this.pools.set(p, { sis: [this.crearSistema(p)], i: 0 });
  }

  dispose() {
    for (const c of this.continuos.values()) { this.lote.deleteSystem(c.sis); c.sis.emitter.parent?.remove(c.sis.emitter); c.sis.dispose(); }
    for (const { sis } of this.pools.values()) for (const s of sis) { this.lote.deleteSystem(s); s.emitter.parent?.remove(s.emitter); s.dispose(); }
    this.lote.parent?.remove(this.lote);
    for (const t of this.texturas.values()) t.dispose();
  }
}

export const PRESETS_VFX = Object.keys(PRESETS);
