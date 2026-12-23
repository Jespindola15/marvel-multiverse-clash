import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { actualizarMatrices, posSocket, registro } from "./registro.js";
import { actualizarModelo, hojaArma, restaurarModelos } from "./modelos.js";
import { Tubo, puntosCuerda } from "./tubo.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Estela } from "./estela.js";
import {
  aditivo, crearBaston, crearDron, crearMisil, materialFuego, materialHaz, materialMistico, materialPortal,
  texHex, texMandala, texTelarana,
} from "./materiales.js";
import { segmentoTentaculo } from "../../combate/colisiones.js";
import { socketMundo } from "../sockets.js";
import { interpolarPos } from "../../personajes/interpolacion.js";
import { useHud } from "../../../store/gameStore.js";
import { BibliotecaVFX } from "../../vfx/biblioteca.js";
import { LightningStrike } from "../../vfx/externos/LightningStrike.js";
import { Fire } from "../../vfx/externos/Fire.js";
import { crearPostproceso } from "../../vfx/postproceso.js";
import { TerrenoPoder } from "./terreno.js";

// Etapa de poderes (0.6). Corre DESPUÉS de que todos los personajes animaron (prioridad 1)
// y luego dibuja el frame: así cada poder sale del hueso real en el mismo frame.
//
// Dibuja: tentáculos/telarañas/cables/ataduras (tubos deformables), cuerdas de balanceo,
// armas lanzadas, drones, portales (con RenderTarget), áreas de fuego/tormenta/dimensión,
// haces continuos, escudos, rayos ramificados, estelas de corte, aura de fuego, propulsores,
// círculos mágicos, sentido arácnido, radar de Daredevil, telarañas pegadas al rival y los
// proyectiles propios de cada personaje. Presupuestos fijos (pools), sin crear geometría
// por frame.

const MAX_TUBOS = 34, MAX_DRONES = 8, MAX_PORTALES = 2, MAX_AREAS = 10, MAX_HACES = 6, MAX_RAYOS = 6;
const MAX_PROY = 48, MAX_LLAMAS = 160, MAX_SALPICADURAS = 10, MAX_ESTELAS = 8;
const TIPOS_PROPIOS = new Set(["telaranaBola", "repulsor", "misil", "bolaFuego", "mistico", "misticoPesado", "bala", "laserUltron", "laserDron", "repulsorTorreta"]);
export const TIPOS_PROYECTIL_PODERES = TIPOS_PROPIOS;

const COLOR_HAZ = { unibeam: "#9ff1ff", unibeamMax: "#c9f7ff", repulsorMax: "#9ff1ff", laserUltron: "#ff3a2a", laserUltronMax: "#ff5a3a", llamas: "#ff8a2a" };
const COLOR_ESTELA = { adamantium: "#c9e2ff", corte: "#b07bff", katana: "#ffffff", baston: "#ff3b3b", golpe: "#ffd7a0" };
const COLOR_PROY = { telaranaBola: "#ffffff", repulsor: "#9ff1ff", bolaFuego: "#ff8a2a", mistico: "#ffb347", misticoPesado: "#ffcf6a", bala: "#ffe27a", laserUltron: "#ff3a2a", laserDron: "#ff5a4a", repulsorTorreta: "#bff6ff", misil: "#ffffff" };

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();
// 0.8: red de telaraña tridimensional (antes un disco plano con textura): cúpula de 10
// radios curvos + 3 anillos irregulares, hecha de cilindros finos. Se abre en vuelo.
function geometriaRed3D() {
  const partes = [], R = 1, rad = 0.028;
  const radio = (a, k) => new THREE.Vector3(Math.cos(a) * R * k, -0.35 * k * k, Math.sin(a) * R * k);
  const N = 10;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (i % 2) * 0.07;
    const pts = [0, 0.35, 0.7, 1].map((k) => radio(a, k));
    const curva = new THREE.CatmullRomCurve3(pts);
    partes.push(new THREE.TubeGeometry(curva, 6, rad, 4, false));
  }
  for (const [k, desv] of [[0.33, 0.04], [0.62, 0.06], [0.92, 0.05]]) {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const p = radio(a, k + Math.sin(i * 2.7) * desv);
      if (i < N) { const b = (i + 0.5) / N * Math.PI * 2; pts.push(p, radio(b, (k + Math.sin(i * 2.7) * desv) * 0.93)); } else pts.push(p);
    }
    partes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), N * 4, rad * 0.8, 4, true));
  }
  return mergeGeometries(partes.map((g) => { g.deleteAttribute("uv"); return g; }));
}
const tmpD = new THREE.Vector3(), tmpE = new THREE.Vector3(), tmpF = new THREE.Vector3(), tmpG = new THREE.Vector3();
const ARRIBA = new THREE.Vector3(0, 1, 0);

class SistemaPoderes {
  constructor(scene, calidad) {
    this.raiz = new THREE.Group(); this.raiz.name = "poderes";
    scene.add(this.raiz);
    this.calidad = calidad;
    this.t = 0;
    this.efimeros = []; // rayos, salpicaduras, destellos
    const tex = { mandala: texMandala(), hex: texHex(), tela: texTelarana() };
    this.tex = tex;
    // --- materiales de cuerdas
    this.matCuerda = {
      tentaculo: new THREE.MeshStandardMaterial({ color: "#07080c", roughness: 0.18, metalness: 0.4, emissive: "#151a33", emissiveIntensity: 0.6 }),
      telarana: new THREE.MeshStandardMaterial({ color: "#f4f7ff", roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.35, transparent: true, opacity: 0.92 }),
      cable: new THREE.MeshStandardMaterial({ color: "#2a2b30", roughness: 0.4, metalness: 0.8 }),
      atadura: new THREE.MeshBasicMaterial({ color: "#ffa83a", ...aditivo, opacity: 0.95 }),
      // 0.8: líneas de campo magnético (tubos finos y brillantes, sin bloques de color).
      campo: new THREE.MeshBasicMaterial({ color: "#ffb8f0", ...aditivo, opacity: 0.55 }),
    };
    // Anillos de campo alrededor de cada objeto bajo control magnético.
    this.anillosCampo = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 40), new THREE.MeshBasicMaterial({ color: "#ffc8f4", ...aditivo, opacity: 0.5 }));
      m.visible = false; m.frustumCulled = false; this.raiz.add(m); return m;
    });
    this.tubos = Array.from({ length: MAX_TUBOS }, () => { const t = new Tubo(this.matCuerda.telarana, { segmentos: 32, lados: 10 }); t.malla.castShadow = true; this.raiz.add(t.malla); return t; });
    // --- haces
    this.haces = Array.from({ length: MAX_HACES }, () => {
      const mat = materialHaz("#ffffff");
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, 0.5, 0), mat);
      const llama = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 18, 1, true).rotateX(Math.PI).translate(0, 0.5, 0), materialFuego());
      m.visible = llama.visible = false; m.frustumCulled = llama.frustumCulled = false;
      this.raiz.add(m, llama);
      return { m, llama };
    });
    // --- drones y torretas
    this.drones = Array.from({ length: MAX_DRONES }, () => ({ ultron: crearDron("ultron"), torreta: crearDron("torreta") }));
    for (const d of this.drones) { d.ultron.visible = d.torreta.visible = false; this.raiz.add(d.ultron, d.torreta); }
    // --- bastón lanzado
    this.baston = crearBaston(); this.baston.visible = false; this.raiz.add(this.baston);
    // --- portales: disco con shader + cámara virtual (RenderTarget) en la otra boca
    this.portales = Array.from({ length: MAX_PORTALES * 2 }, () => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), materialPortal());
      m.visible = false; m.frustumCulled = false; this.raiz.add(m);
      return m;
    });
    const res = calidad === "alta" ? 384 : calidad === "media" ? 256 : 0;
    this.rt = res ? [new THREE.WebGLRenderTarget(res, res), new THREE.WebGLRenderTarget(res, res)] : null;
    this.camPortal = new THREE.PerspectiveCamera(70, 1, 0.2, 200);
    // --- áreas
    this.areas = Array.from({ length: MAX_AREAS }, () => {
      const g = new THREE.Group();
      const suelo = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), materialFuego({ suelo: true }));
      const mandala = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), materialMistico(tex.mandala, "#ffae3a"));
      const cilindro = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), materialFuego());
      const nube = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1c2230", transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
      for (const o of [suelo, mandala, cilindro, nube]) { o.frustumCulled = false; o.renderOrder = 2; g.add(o); }
      g.visible = false; this.raiz.add(g);
      return { g, suelo, mandala, cilindro, nube };
    });
    // --- escudos
    this.escudos = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ ...aditivo, map: tex.mandala, color: "#ffae3a", side: THREE.DoubleSide }));
      m.visible = false; m.frustumCulled = false; this.raiz.add(m);
      return m;
    });
    // --- círculos mágicos en las manos (Strange) y propulsores (Iron Man)
    this.circulos = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshBasicMaterial({ ...aditivo, map: tex.mandala, color: "#ffae3a", side: THREE.DoubleSide })); m.visible = false; this.raiz.add(m); return m; });
    this.propulsores = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 12, 1, true).translate(0, -0.27, 0), new THREE.MeshBasicMaterial({ ...aditivo, color: "#9ff1ff", side: THREE.DoubleSide })); m.visible = false; this.raiz.add(m); return m; });
    // --- llamas (aura de Human Torch y estelas de fuego): billboards instanciados
    this.llamas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...aditivo, map: this.texLlama(), color: "#ffffff" }), MAX_LLAMAS);
    this.llamas.frustumCulled = false; this.raiz.add(this.llamas);
    this.particulas = []; // {p, v, vida, max, escala, color}
    // --- estelas de corte (por luchador y mano)
    this.estelas = new Map();
    // --- marcas (salpicaduras de telaraña, marcas eléctricas)
    this.salpicaduras = Array.from({ length: MAX_SALPICADURAS }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex.tela, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }));
      m.visible = false; this.raiz.add(m); return { m, vida: 0, max: 1 };
    });
    // --- telarañas/ataduras pegadas al cuerpo del rival (capullo)
    this.capullos = Array.from({ length: 4 }, () => {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const anillo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false }));
        anillo.rotation.x = Math.PI / 2 + (i - 1.5) * 0.25; anillo.position.y = 0.35 + i * 0.32;
        g.add(anillo);
      }
      g.visible = false; this.raiz.add(g); return g;
    });
    // --- sentido arácnido y radar
    this.sentido = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ ...aditivo, map: this.texSentido(), color: "#ffdf6a" }));
    this.sentido.visible = false; this.raiz.add(this.sentido);
    this.radar = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...aditivo, color: "#ff4a4a", side: THREE.DoubleSide })); m.visible = false; this.raiz.add(m); return m; });
    this.siluetas = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.0, 6, 14), new THREE.MeshBasicMaterial({ color: "#ff3030", wireframe: true, transparent: true, opacity: 0.6, depthTest: false })); m.renderOrder = 20; m.visible = false; this.raiz.add(m); return m; });
    // --- rayos (Thor): polilíneas ramificadas
    this.rayos = Array.from({ length: MAX_RAYOS }, () => {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(160 * 3), 3));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#d9f0ff", transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
      l.frustumCulled = false; l.visible = false; this.raiz.add(l);
      return { l, vida: 0, max: 0.3 };
    });
    this.luzRayo = new THREE.PointLight("#bfe4ff", 0, 26, 2); this.raiz.add(this.luzRayo);
    // Rayos del cielo con geometría LightningStrike (yomboprime, MIT): tronco y ramas que se
    // propagan y se desvanecen en el tiempo; 2 geometrías reutilizadas.
    this.rayosCielo = Array.from({ length: 2 }, () => {
      const params = { sourceOffset: new THREE.Vector3(), destOffset: new THREE.Vector3(), radius0: 0.22, radius1: 0.08, minRadius: 0.025,
        maxIterations: calidad === "baja" ? 6 : 7, isEternal: false, birthTime: 0, deathTime: 0.34, timeScale: 0.9, propagationTimeFactor: 0.12, vanishingTimeFactor: 0.8,
        subrayPeriod: 0.09, subrayDutyCycle: 0.6, maxSubrayRecursion: 3, ramification: 6, recursionProbability: 0.55, roughness: 0.85, straightness: 0.65 };
      const geo = new LightningStrike(params);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#e4f3ff", toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      const halo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#5aa8ff", toneMapped: false, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(1); m.add(halo);
      m.frustumCulled = halo.frustumCulled = false; m.visible = false; this.raiz.add(m);
      return { m, geo, params, t: 0, vida: 0 };
    });
    // Fuego volumétrico por raymarching (THREE.Fire, mattatz, MIT) para las zonas de combustión
    // de Human Torch; desactivado en calidad baja (cae al cilindro/suelo con shader propio).
    this.fuegos = [];
    if (calidad !== "baja") {
      const tex = new THREE.TextureLoader().load("./vfx/fuego_volumetrico.png");
      this.fuegos = Array.from({ length: 4 }, () => { const f = new Fire(tex, new THREE.Color("#ffb060"), { iteraciones: calidad === "alta" ? 20 : 12 }); f.visible = false; f.frustumCulled = false; f.renderOrder = 3; this.raiz.add(f); return f; });
    }
    // Biblioteca de VFX (three.quarks + texturas CC0): impactos con paleta por personaje,
    // explosiones y humo en flipbook, polvo de suelo, ondas, portales, fogonazos.
    this.vfx = new BibliotecaVFX(this.raiz, { calidad });
    // 0.7: estructuras de poder, cascotes persistentes y grietas.
    this.terreno = new TerrenoPoder(this.raiz);
    // Escombros (destrucción localizada): trozos instanciados con física simple, reutilizados.
    // 0.8: trozos irregulares (icosaedro deformado, facetado) en lugar de cubos perfectos.
    const geoTrozo = new THREE.IcosahedronGeometry(0.62, 0).toNonIndexed();
    { const a = geoTrozo.attributes.position, mapa = new Map();
      for (let i = 0; i < a.count; i++) { const k = `${a.getX(i).toFixed(3)},${a.getY(i).toFixed(3)},${a.getZ(i).toFixed(3)}`; if (!mapa.has(k)) mapa.set(k, 0.7 + ((mapa.size * 7919) % 13) / 13 * 0.55); const f = mapa.get(k); a.setXYZ(i, a.getX(i) * f * 1.25, a.getY(i) * f * 0.7, a.getZ(i) * f); }
      geoTrozo.computeVertexNormals(); }
    this.escombrosMalla = new THREE.InstancedMesh(geoTrozo, new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.05, flatShading: true }), 90);
    this.escombrosMalla.castShadow = true; this.escombrosMalla.frustumCulled = false; this.escombrosMalla.count = 0;
    this.raiz.add(this.escombrosMalla);
    this.trozos = [];
    this.luzFuego = new THREE.PointLight("#ff8a3a", 0, 9, 2); this.raiz.add(this.luzFuego);
    // --- proyectiles propios
    this.proy = Array.from({ length: MAX_PROY }, () => {
      const g = new THREE.Group();
      const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ ...aditivo, color: "#fff" }));
      const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ ...aditivo, color: "#fff", opacity: 0.35 }));
      const estela = new THREE.Mesh(new THREE.CylinderGeometry(0, 1, 1, 10, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ ...aditivo, color: "#fff", opacity: 0.45, side: THREE.DoubleSide }));
      this.geoRed3D ??= geometriaRed3D();
      const red = new THREE.Mesh(this.geoRed3D, this.matCuerda.telarana);
      red.castShadow = true;
      const misil = crearMisil();
      const mandala = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ ...aditivo, map: tex.mandala, color: "#ffb347", side: THREE.DoubleSide }));
      g.add(nucleo, halo, estela, red, misil, mandala);
      g.visible = false; this.raiz.add(g);
      return { g, nucleo, halo, estela, red, misil, mandala };
    });
  }

  texLlama() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 38, 2, 32, 34, 30);
    gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.3, "rgba(255,190,70,0.9)"); gr.addColorStop(0.7, "rgba(255,80,10,0.35)"); gr.addColorStop(1, "rgba(255,40,0,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(32, 36, 22, 28, 0, 0, Math.PI * 2); g.fill();
    return new THREE.CanvasTexture(c);
  }
  texSentido() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 84;
    const g = c.getContext("2d"); g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = "round";
    for (const [x, rot] of [[30, -0.5], [64, 0], [98, 0.5]]) {
      g.save(); g.translate(x, 70); g.rotate(rot); g.beginPath();
      for (let i = 0; i <= 10; i++) g[i ? "lineTo" : "moveTo"](Math.sin(i * 1.4) * 7, -i * 6);
      g.stroke(); g.restore();
    }
    return new THREE.CanvasTexture(c);
  }

  // ------------------------------------------------------------------ eventos
  evento(ev, sim) {
    this.terreno.evento(ev, sim);
    if (ev.tipo === "onda" && (ev.clase === "sismica" || ev.clase === "sismicaGamma" || ev.clase === "simbionte")) this.terreno.grieta(ev.punto, Math.min(4, ev.radioMax * 0.4), ev.clase === "sismicaGamma");
    if (ev.tipo === "estructuraRota") { this.vfx.disparar("polvo", { x: ev.punto.x, y: 0.05, z: ev.punto.z }, ev.clase === "chatarra" ? "#7a6c62" : "#8f8a82", 1.2); if (ev.clase === "chatarra") this.vfx.disparar("chispas", ev.punto, "#ffb0ee"); }
    if (ev.tipo === "estructuraGolpe") this.vfx.disparar(ev.clase === "chatarra" ? "chispasFinas" : "humoNegro", ev.punto, ev.clase === "chatarra" ? "#ffd2a0" : "#8a857e", 0.6);
    if (ev.tipo === "entidad" && ev.subtipo === "estructura") this.vfx.disparar("polvo", { x: ev.punto.x, y: 0.05, z: ev.punto.z }, "#8f8577", 0.7);
    if (ev.tipo === "pegadoPared") { this.salpicadura(ev.punto, 2.2, 5); this.vfx.disparar("tela", ev.punto, "#f4f4f4", 1.4); }
    if (ev.tipo === "losaArrancada") { this.vfx.disparar("polvo", { x: ev.punto.x, y: 0.05, z: ev.punto.z }, "#8f8577", 1); this.escombros(ev.punto, 8, "#7f7a72", 4, 0.12); }
    switch (ev.tipo) {
      case "impacto": this.vfx.impacto(sim.luchador(ev.atacante)?.def.id, ev.punto, { fuerte: ev.fuerte, clase: ev.clase }); break;
      case "zonaImpacto": if (ev.clase === "rayo") {
        const p = new THREE.Vector3(ev.punto.x, 0, ev.punto.z);
        if (!this.rayoCielo(p)) this.rayo(p, ev.radio); else this.marca(p, ev.radio ?? 1.6);
        this.vfx.disparar("anilloElectrico", { x: p.x, y: 0.6, z: p.z }, "#d8eeff", 1.6);
        this.vfx.disparar("polvo", { x: p.x, y: 0.05, z: p.z }, "#8a8f99", 1.4);
        this.vfx.disparar("arcos", { x: p.x, y: 0.4, z: p.z }, "#cfeaff", 1.5);
      } break;
      case "impactoSuperficie":
        if (ev.clase === "telarana") this.salpicadura(ev.punto, 0.9, 6);
        if (ev.clase === "mjolnir") this.rayo(new THREE.Vector3(ev.punto.x, ev.punto.y, ev.punto.z), 1.2, true);
        break;
      case "armaImpacto":
        if (ev.clase === "mjolnir") { this.rayo(new THREE.Vector3(ev.punto.x, ev.punto.y, ev.punto.z), 1, true); this.vfx.disparar("anilloElectrico", ev.punto, "#e2f2ff", 1.2); }
        else this.vfx.disparar("estrella", ev.punto, "#ff4a4a");
        break;
      case "dronDestruido": this.explosion(ev.punto, "#ff7a3a", 8); this.vfx.disparar("explosion", ev.punto, "#ffffff", 0.7); this.vfx.disparar("humo", ev.punto, "#4a4646", 0.6); this.vfx.disparar("chispas", ev.punto, "#ff8a6a"); break;
      case "descarga": this.explosion({ ...ev.punto, y: ev.punto.y + 1 }, "#b07bff", 8 + ev.carga * 10); this.vfx.disparar("ondaPurpura", { ...ev.punto, y: ev.punto.y + 1 }, "#d2b0ff", 1.5 + ev.carga * 2); this.vfx.disparar("polvo", { ...ev.punto, y: 0.05 }, "#7d7488", 1 + ev.carga); break;
      case "portalCruce": this.vfx.disparar("vortice", ev.punto, "#ffb347", 0.9); break;
      case "contraataque": this.vfx.disparar(ev.clase === "cinetica" ? "ondaPurpura" : "estrella", ev.punto, ev.clase === "cinetica" ? "#c9a0ff" : "#ff4a4a"); break;
      case "curacion": this.explosion({ ...ev.punto, y: ev.punto.y + 1 }, ev.clase === "reparacion" ? "#ff4b4b" : "#ffd04a", 12, true); break;
      case "proyectil": {
        const l = sim.luchador(ev.luchador);
        if (l?.def.id === "ironman" || l?.def.id === "ultron") this.destello(ev.punto, l.def.id === "ironman" ? "#bff6ff" : "#ff5a3a");
        if (l?.def.id === "deadpool") { this.destello(ev.punto, "#ffd27a"); this.vfx.disparar("fogonazo", ev.punto, "#ffd27a"); }
        if (l?.def.id === "doctor_strange") this.vfx.disparar("magia", ev.punto, "#ffb347", 0.6);
        if (l?.def.id === "human_torch") this.vfx.disparar("llamarada", ev.punto, "#ffb050", 0.6);
        break;
      }
      case "objetoDestruido": {
        const o = sim.objetos.find((x) => x.id === ev.objeto);
        const col = ev.madera ? "#8a6438" : o?.tipo === "barrera" ? "#a9a49a" : "#6e6a66";
        const pd = ev.punto ?? o?.pos ?? { x: 0, y: 0.5, z: 0 };
        this.escombros(pd, o?.tipo === "barrera" ? 22 : 14, col, 6, o?.tipo === "barrera" ? 0.24 : 0.14);
        this.vfx.disparar("polvo", { x: pd.x, y: 0.05, z: pd.z }, ev.madera ? "#8a6a48" : "#8f8a82", 1.2);
        this.vfx.disparar("humoNegro", pd, "#6e6a64");
        break;
      }
      case "onda":
        if (ev.clase === "sismica" || ev.clase === "sismicaGamma") { this.escombros(ev.punto, Math.round(ev.radioMax * 2.5), "#7f7a72", 7, 0.16); this.vfx.disparar("polvo", { ...ev.punto, y: 0.05 }, "#8f8577", 1 + ev.radioMax * 0.3); this.vfx.disparar("humoNegro", { ...ev.punto, y: 0.4 }, "#7a7468", 1.5); }
        if (ev.clase === "supernova") { this.explosion({ ...ev.punto, y: ev.punto.y + 1 }, "#ffb23a", 10); this.vfx.disparar("anilloFuego", { ...ev.punto, y: ev.punto.y + 1 }, "#ffffff", 2.5); this.vfx.disparar("explosion", { ...ev.punto, y: ev.punto.y + 1 }, "#ffffff", 1.6); this.vfx.disparar("fuego", ev.punto, "#ffffff", 2); }
        if (ev.clase === "cinetica") { this.explosion({ ...ev.punto, y: ev.punto.y + 1 }, "#b07bff", 10); this.vfx.disparar("ondaPurpura", { ...ev.punto, y: ev.punto.y + 1 }, "#d2b0ff", 2.2); }
        if (ev.clase === "electrica") this.vfx.disparar("anilloElectrico", { ...ev.punto, y: ev.punto.y + 1 }, "#d8eeff", 2.4);
        if (ev.clase === "magnetica" || ev.clase === "disruptiva") this.vfx.disparar("estallido", { ...ev.punto, y: ev.punto.y + 1 }, ev.clase === "magnetica" ? "#e8eef8" : "#ff4b4b", 2);
        break;
      case "proyectilFin":
        // Marcas temporales en superficies: quemaduras de repulsor/misil/fuego.
        if ((ev.clase === "misil" || ev.clase === "bolaFuego" || ev.clase === "repulsor") && ev.punto.y < 0.6) this.quemadura(ev.punto, ev.clase === "misil" ? 1.6 : 0.8);
        if (ev.clase === "misil") { this.escombros(ev.punto, 6, "#5a5650", 5, 0.1); this.vfx.disparar("explosion", ev.punto, "#ffffff", 0.8); this.vfx.disparar("humo", ev.punto, "#5a5552", 0.7); }
        if (ev.clase === "bolaFuego") { this.vfx.disparar("fuego", ev.punto, "#ffffff", 0.8); this.vfx.disparar("llamarada", ev.punto, "#ffb050"); }
        if (ev.clase === "repulsor" || ev.clase === "repulsorTorreta") this.vfx.disparar("destello", ev.punto, "#9ff1ff", 0.7);
        if (ev.clase === "mistico" || ev.clase === "misticoPesado") this.vfx.disparar("magia", ev.punto, "#ffb347", ev.clase === "misticoPesado" ? 1.4 : 0.9);
        if (ev.clase === "telaranaBola") this.vfx.disparar("tela", ev.punto, "#f4f4f4");
        if (ev.clase === "laserUltron" || ev.clase === "laserDron") this.vfx.disparar("chispasFinas", ev.punto, "#ff6a4a");
        break;
      case "esquivaPerfecta": this.explosion({ ...ev.punto, y: ev.punto.y + 1 }, "#ffdf6a", 6); this.vfx.disparar("estrella", { ...ev.punto, y: ev.punto.y + 1.2 }, "#ffdf6a"); break;
      default:
    }
  }

  escombros(p, n, color, fuerza = 6, tam = 0.18) {
    for (let i = 0; i < n; i++) {
      if (this.trozos.length >= 90) this.trozos.shift();
      const a = Math.random() * Math.PI * 2;
      this.trozos.push({ p: new THREE.Vector3(p.x, Math.max(0.1, p.y), p.z), v: new THREE.Vector3(Math.cos(a) * fuerza * (0.3 + Math.random()), 2 + Math.random() * fuerza, Math.sin(a) * fuerza * (0.3 + Math.random())),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), s: tam * (0.5 + Math.random()), vida: 2.2 + Math.random(), color: new THREE.Color(color).multiplyScalar(0.8 + Math.random() * 0.4) });
    }
  }

  rayo(destino, radio = 1.6, horizontal = false) {
    const r = this.rayos.find((x) => x.vida <= 0) ?? this.rayos[0];
    const pos = r.l.geometry.attributes.position.array;
    let k = 0;
    const seg = (a, b) => { if (k + 6 > pos.length) return; pos.set([a.x, a.y, a.z, b.x, b.y, b.z], k); k += 6; };
    // Rama principal desde el cielo (o arcos horizontales alrededor del punto) y ramificaciones.
    const rama = (desde, hasta, n, des) => {
      let p = desde.clone();
      for (let i = 1; i <= n; i++) {
        const q = desde.clone().lerp(hasta, i / n);
        if (i < n) q.add(tmpA.set((Math.random() - 0.5) * des, (Math.random() - 0.5) * des * 0.3, (Math.random() - 0.5) * des));
        seg(p, q);
        if (Math.random() < 0.18 && i < n - 1) { const fin = q.clone().add(tmpB.set((Math.random() - 0.5) * 3, -1.5 - Math.random() * 2, (Math.random() - 0.5) * 3)); let pp = q.clone(); for (let j = 1; j <= 4; j++) { const qq = q.clone().lerp(fin, j / 4).add(tmpC.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)); seg(pp, qq); pp = qq; } }
        p = q;
      }
    };
    if (horizontal) for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2; rama(destino, destino.clone().add(tmpA.set(Math.cos(a) * radio * 1.6, (Math.random() - 0.3) * radio, Math.sin(a) * radio * 1.6)), 6, 0.5); }
    else rama(destino.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 26, (Math.random() - 0.5) * 3)), destino, 18, 2.2);
    for (let i = k; i < pos.length; i++) pos[i] = 0;
    r.l.geometry.attributes.position.needsUpdate = true;
    r.l.geometry.setDrawRange(0, k / 3);
    r.vida = r.max = horizontal ? 0.18 : 0.32;
    r.l.visible = true;
    this.luzRayo.position.copy(destino).y += 2; this.luzRayo.intensity = horizontal ? 60 : 220;
    if (!horizontal) this.marca(destino, radio);
  }
  // Rayo del cielo con LightningStrike. Devuelve false si no hay geometría libre.
  rayoCielo(destino) {
    const r = this.rayosCielo.find((x) => x.vida <= 0); if (!r) return false;
    r.params.sourceOffset.set(destino.x + (Math.random() - 0.5) * 4, 24, destino.z + (Math.random() - 0.5) * 4);
    r.params.destOffset.set(destino.x, destino.y, destino.z);
    r.t = 0; r.vida = 0.36; r.m.visible = true;
    r.geo.update(0);
    this.luzRayo.position.copy(destino).y += 2; this.luzRayo.intensity = 240;
    return true;
  }
  quemadura(p, radio) { const s = this.salpicaduras.find((x) => x.vida <= 0) ?? this.salpicaduras[0]; s.m.material.map = this.tex.mandala; s.m.material.color.set("#120c08"); s.m.position.set(p.x, (p.y ?? 0) + 0.03, p.z); s.m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s.m.scale.setScalar(radio * 1.6); s.vida = s.max = 5; s.m.visible = true; }
  marca(p, radio) { const s = this.salpicaduras.find((x) => x.vida <= 0) ?? this.salpicaduras[0]; s.m.material.map = this.tex.mandala; s.m.material.color.set("#2a3448"); s.m.position.set(p.x, (p.y ?? 0) + 0.03, p.z); s.m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s.m.scale.setScalar(radio * 2.2); s.vida = s.max = 4; s.m.visible = true; }
  salpicadura(p, tam, vida) { const s = this.salpicaduras.find((x) => x.vida <= 0) ?? this.salpicaduras[0]; s.m.material.map = this.tex.tela; s.m.material.color.set("#ffffff"); s.m.position.set(p.x, Math.max(0.04, p.y), p.z); s.m.lookAt(this.camara?.position ?? new THREE.Vector3(0, 5, 0)); s.m.scale.setScalar(tam); s.vida = s.max = vida; s.m.visible = true; }
  explosion(p, color, n, sube = false) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 0.8;
      this.particulas.push({ p: new THREE.Vector3(p.x, p.y, p.z), v: new THREE.Vector3(Math.cos(a) * (sube ? 1 : 6) * (0.5 + e), sube ? 2 + Math.random() * 2 : (Math.random() - 0.2) * 6, Math.sin(a) * (sube ? 1 : 6) * (0.5 + e)), vida: 0.6, max: 0.6, escala: 0.35, color: new THREE.Color(color) });
    }
  }
  destello(p, color) { this.particulas.push({ p: new THREE.Vector3(p.x, p.y, p.z), v: new THREE.Vector3(), vida: 0.08, max: 0.08, escala: 0.6, color: new THREE.Color(color) }); }

  // ------------------------------------------------------------------ frame
  actualizar(sim, alpha, dt, camara, gl, scene) {
    this.t += dt; this.camara = camara;
    const t = this.t;
    actualizarMatrices();
    // 1) Modelos: armas, garras, capa, emisivos.
    for (const r of registro.values()) {
      const l = sim.luchador(r.id);
      if (l && l.def === r.def) actualizarModelo(r, l, sim, dt, t);
    }
    let it = 0;
    const tubo = (clase, a, b, opts, radio) => {
      const tb = this.tubos[it++]; if (!tb) return;
      tb.malla.material = this.matCuerda[clase] ?? this.matCuerda.telarana;
      tb.actualizar(puntosCuerda(a, b, { t, ...opts }), radio);
    };
    // 0.8: tentáculos de Venom gruesos y articulados: base de ~0,17 m que se afina hacia la
    // punta, anillos musculares (protuberancias periódicas que viajan) y punta en garfio.
    const anillo = (k, fase = 0) => Math.pow(Math.max(0, Math.sin(k * 30 - t * 10 + fase)), 6);
    const R = {
      telarana: () => 0.022, cable: () => 0.014, atadura: (k) => 0.045 + Math.sin(k * 30 - t * 12) * 0.012,
      tentaculo: (k) => (0.17 * Math.pow(1 - k, 0.8) + 0.018) * (1 + anillo(k) * 0.28) + (k > 0.9 ? (k - 0.9) * 0.4 : 0),
      zarcillo: (k) => (0.065 * (1 - k * 0.85) + 0.008) * (1 + anillo(k, 1.7) * 0.35),
      campo: () => 0.012,
    };
    // Tentáculo principal + zarcillo secundario enroscado (volumen orgánico).
    const tentaculo = (a, b, fase, tension = 0.75, onda = 0.55) => {
      const d = tmpD.subVectors(b, a); const largo = d.length();
      const curva = tmpE.set(-d.z, largo * 0.35, d.x).normalize().multiplyScalar(0.5 + 0.3 * Math.sin(fase));
      tubo("tentaculo", a, b, { tension, onda, fase, curvatura: curva, n: 7 }, R.tentaculo);
      if (largo > 1.2) tubo("tentaculo", a, tmpF.copy(b).lerp(a, 0.25), { tension: tension - 0.1, onda: onda * 1.6, fase: fase + 2.1, curvatura: curva.clone().multiplyScalar(-1.3), n: 6 }, R.zarcillo);
    };
    const socketA = (l, s, out) => posSocket(l.id, s, out) ?? out.copy(socketMundo(l, s));
    // 2) Cuerdas (entidades).
    for (const e of sim.entidades) {
      if (e.tipo !== "cuerda") continue;
      const l = sim.luchador(e.duenio); if (!l) continue;
      socketA(l, e.socket, tmpA);
      tmpB.set(e.punta.x, e.punta.y, e.punta.z);
      if (e.victima != null) { const v = sim.luchador(e.victima); if (v) { const vp = posSocket(v.id, "pecho", tmpC); if (vp) tmpB.copy(vp); } }
      const tension = e.estado === "unida" ? 0.97 : e.estado === "extender" ? 0.85 : 0.35;
      tubo(e.clase, tmpA, tmpB, { tension, onda: e.clase === "tentaculo" ? 0.4 : e.estado === "retraer" ? 0.25 : 0.06, fase: e.id }, R[e.clase] ?? R.telarana);
    }
    // 3) Tentáculos de Venom (golpes de segmento), conexiones de arrastre/agarre y cuerdas de balanceo.
    for (const l of sim.luchadores) {
      const r = registro.get(l.id);
      if (l.def.id === "venom" && l.estado === "ataque" && l.ataque) {
        l.ataque.golpes.forEach((g, i) => {
          if (!g.segmento) return;
          const inicio = g.desde - (g.segmento.crecer ?? 4), fin = g.hasta + (g.segmento.retraer ?? 6);
          if (l.f < inicio || l.f > fin) return;
          const seg = segmentoTentaculo(l, g);
          if (seg.largo < 0.05) return;
          // Base en la espalda/hombros reales de Venom; punta = punta del hitbox.
          const base = r ? (posSocket(l.id, "pecho", tmpA) ?? tmpA.set(seg.origen.x, seg.origen.y, seg.origen.z)) : tmpA.set(seg.origen.x, seg.origen.y, seg.origen.z);
          base.y += 0.1;
          tmpB.set(seg.origen.x + seg.dir.x * seg.largo, seg.origen.y + seg.dir.y * seg.largo, seg.origen.z + seg.dir.z * seg.largo);
          tentaculo(base, tmpB, i * 2.3);
        });
      }
      // 0.8 · biomasa: durante sus habilidades y la coraza, zarcillos salen de la espalda y
      // cambian la silueta de Venom (crecen, ondulan y se retraen).
      if (l.def.id === "venom" && r) {
        const activa = (l.estado === "ataque" && /^(A1|G1|DEF|S1|H1|M1)/.test(l.ataque?.id ?? "")) || l.efectos?.coraza > 0;
        r.extra.biomasa = (r.extra.biomasa ?? 0) + ((activa ? 1 : 0) - (r.extra.biomasa ?? 0)) * Math.min(1, dt * (activa ? 10 : 4));
        const k = r.extra.biomasa;
        if (k > 0.05) {
          const pecho = posSocket(l.id, "pecho", tmpA) ?? tmpA.set(l.pos.x, l.pos.y + 1.6, l.pos.z);
          const fx = Math.sin(l.yaw), fz = Math.cos(l.yaw);
          for (let j = 0; j < 4; j++) {
            const lado = j < 2 ? -1 : 1, alto = j % 2;
            const ang = l.yaw + Math.PI + lado * (0.55 + alto * 0.35);
            const largo = (1.0 + alto * 0.5) * k;
            const base = tmpC.copy(pecho).add(tmpG.set(-fx * 0.25, 0.15 + alto * 0.15, -fz * 0.25));
            tmpB.set(base.x + Math.sin(ang) * largo, base.y + (0.5 + alto * 0.5) * largo + Math.sin(t * 3 + j) * 0.12 * k, base.z + Math.cos(ang) * largo);
            tubo("tentaculo", base, tmpB, { tension: 0.6, onda: 0.35, fase: j * 1.9, n: 5 }, (u) => R.tentaculo(u) * 0.55 * Math.max(0.3, k));
          }
        }
      }
      // La víctima arrastrada por un tentáculo/agarre sigue unida a Venom.
      if (l.efectos?.arrastrado > 0 && l.arrastradoPor) {
        const a = sim.luchador(l.arrastradoPor);
        if (a?.def.id === "venom") tentaculo(socketA(a, "pecho", tmpA), posSocket(l.id, "pecho", tmpB) ?? tmpB.set(l.pos.x, l.pos.y + 1.1, l.pos.z), 5.1, 0.9, 0.3);
      }
      if (l.def.id === "venom" && l.agarrando) {
        const v = sim.luchador(l.agarrando);
        if (v) tentaculo(socketA(l, "pecho", tmpA), posSocket(v.id, "pecho", tmpB) ?? tmpB.set(v.pos.x, v.pos.y + 1.1, v.pos.z), 3.3, 0.85, 0.35);
      }
      if (l.estado === "balanceo" && l.ancla) {
        const clase = l.def.id === "venom" ? "tentaculo" : l.def.id === "spiderman" ? "telarana" : "cable";
        tubo(clase, socketA(l, "manoD", tmpA), tmpB.set(l.ancla.x, l.ancla.y, l.ancla.z), { tension: 0.99 }, clase === "tentaculo" ? (k) => 0.09 * (1 - k * 0.6) : R[clase]);
      }
    }
    // 0.8 · campo magnético de Magneto: dos líneas de campo enroscadas desde su mano a cada
    // objeto que controla, y un anillo que gira alrededor del objeto.
    let iAn = 0;
    for (const o of sim.objetos) {
      if (o.estado !== "controlado" || !o.magnetico) continue;
      const l = sim.luchador(o.controlador); if (!l) continue;
      const mano = socketA(l, "manoD", tmpA);
      tmpB.set(o.pos.x, o.pos.y, o.pos.z);
      for (let j = 0; j < 2; j++) tubo("campo", mano, tmpB, { tension: 0.95, onda: 0.35, fase: j * Math.PI + o.ranura, n: 6 }, R.campo);
      const an = this.anillosCampo[iAn++];
      if (an) {
        an.visible = true; an.position.copy(tmpB);
        an.scale.setScalar(o.radio * 1.7 + Math.sin(t * 6 + o.ranura) * 0.06);
        an.rotation.set(t * 1.7 + o.ranura, t * 2.3, 0);
        an.material.opacity = 0.35 + Math.sin(t * 9 + o.ranura) * 0.12;
      }
    }
    for (; iAn < this.anillosCampo.length; iAn++) this.anillosCampo[iAn].visible = false;
    for (; it < this.tubos.length; it++) this.tubos[it].malla.visible = false;

    // 4) Haces continuos.
    let ih = 0;
    for (const e of sim.entidades) {
      if (e.tipo !== "haz" || !e.origen) continue;
      const h = this.haces[ih++]; if (!h) break;
      const l = sim.luchador(e.duenio);
      const o = l ? socketA(l, e.socket, tmpA) : tmpA.set(e.origen.x, e.origen.y, e.origen.z);
      const dir = tmpB.set(e.dir.x, e.dir.y, e.dir.z).normalize();
      const largo = Math.max(0.1, e.largo);
      const llama = e.clase === "llamas";
      h.m.visible = !llama; h.llama.visible = llama;
      const m = llama ? h.llama : h.m;
      m.position.copy(o); m.quaternion.setFromUnitVectors(ARRIBA, dir);
      const pulso = 1 + Math.sin(t * 40) * 0.08;
      if (llama) { m.scale.set(e.radioFin * 1.2, largo, e.radioFin * 1.2); m.material.uniforms.uT.value = t; }
      else { m.scale.set(e.radio * pulso, largo, e.radio * pulso); m.material.uniforms.uColor.value.set(COLOR_HAZ[e.clase] ?? "#ffffff"); m.material.uniforms.uT.value = t; }
      if (llama || e.clase.startsWith("unibeam")) { this.luzFuego.position.copy(o).addScaledVector(dir, Math.min(largo, 3)); this.luzFuego.color.set(llama ? "#ff8a3a" : "#9ff1ff"); this.luzFuego.intensity = 40; }
    }
    for (; ih < this.haces.length; ih++) { this.haces[ih].m.visible = false; this.haces[ih].llama.visible = false; }

    // 5) Drones / torretas.
    let id = 0;
    for (const e of sim.entidades) {
      if (e.tipo !== "dron") continue;
      const d = this.drones[id++]; if (!d) break;
      const l = sim.luchador(e.duenio);
      const conModelo = e.clase === "torreta" && registro.get(e.duenio)?.extra.torretasConModelo > (id - 1);
      const malla = e.clase === "torreta" ? d.torreta : d.ultron;
      (e.clase === "torreta" ? d.ultron : d.torreta).visible = false;
      malla.visible = !conModelo;
      malla.position.set(e.pos.x, e.pos.y + Math.sin(t * 3 + e.id) * 0.05, e.pos.z);
      const obj = e.objetivo != null ? sim.luchador(e.objetivo) : l;
      if (obj) malla.lookAt(obj.pos.x, obj.pos.y + 1.2, obj.pos.z);
      if (malla.userData.ojo) malla.userData.ojo.scale.setScalar(e.recarga < 8 ? 1.6 : 1);
    }
    for (; id < this.drones.length; id++) { this.drones[id].ultron.visible = false; this.drones[id].torreta.visible = false; }

    // 6) Bastón lanzado (Daredevil).
    const baston = sim.entidades.find((e) => e.tipo === "arma" && e.clase === "baston");
    this.baston.visible = !!baston;
    if (baston) { this.baston.position.set(baston.pos.x, baston.pos.y, baston.pos.z); this.baston.rotation.set(Math.PI / 2, 0, baston.giro * 1.4); }
    // Mjolnir: estela eléctrica alrededor del martillo en vuelo.
    for (const e of sim.entidades) if (e.tipo === "arma" && e.clase === "mjolnir" && Math.random() < 0.5) this.particulas.push({ p: new THREE.Vector3(e.pos.x + (Math.random() - 0.5) * 0.6, e.pos.y + (Math.random() - 0.5) * 0.6, e.pos.z + (Math.random() - 0.5) * 0.6), v: new THREE.Vector3(), vida: 0.12, max: 0.12, escala: 0.25, color: new THREE.Color("#bfe4ff") });

    // 7) Portales.
    let ip = 0;
    for (const e of sim.entidades) {
      if (e.tipo !== "portal") continue;
      const abre = Math.min(1, e.t / 18) * Math.min(1, e.vida / 18);
      [e.a, e.b].forEach((boca, k) => {
        const m = this.portales[ip++]; if (!m) return;
        m.visible = true;
        m.position.set(boca.x, boca.y, boca.z); m.rotation.set(0, boca.yaw, 0);
        m.scale.setScalar(e.radio);
        m.material.uniforms.uT.value = t; m.material.uniforms.uAbre.value = abre;
        // Vista del otro lado: cámara virtual en la otra boca mirando hacia fuera.
        const otra = k === 0 ? e.b : e.a;
        if (this.rt && gl && (Math.floor(t * 60) % 2 === k)) {
          this.camPortal.position.set(otra.x - Math.sin(otra.yaw) * 0.2, otra.y, otra.z - Math.cos(otra.yaw) * 0.2);
          this.camPortal.lookAt(otra.x + Math.sin(otra.yaw) * 10, otra.y, otra.z + Math.cos(otra.yaw) * 10);
          const vis = this.portales.map((p) => p.visible); this.portales.forEach((p) => (p.visible = false));
          gl.setRenderTarget(this.rt[k]); gl.render(scene, this.camPortal); gl.setRenderTarget(null);
          this.portales.forEach((p, i) => (p.visible = vis[i]));
        }
        m.material.uniforms.uVista.value = this.rt ? this.rt[k].texture : null;
        m.material.uniforms.uHayVista.value = this.rt ? 1 : 0;
        for (let s = 0; s < 2; s++) { const a = Math.random() * Math.PI * 2; this.particulas.push({ p: new THREE.Vector3(boca.x + Math.cos(boca.yaw) * Math.cos(a) * e.radio * abre, boca.y + Math.sin(a) * e.radio * abre, boca.z - Math.sin(boca.yaw) * Math.cos(a) * e.radio * abre), v: new THREE.Vector3((Math.random() - 0.5) * 2, -1.5, (Math.random() - 0.5) * 2), vida: 0.4, max: 0.4, escala: 0.12, color: new THREE.Color("#ffb347") }); }
      });
    }
    for (; ip < this.portales.length; ip++) this.portales[ip].visible = false;

    // 8) Áreas (fuego, anillo, estela, tormenta, dimensión).
    let ia = 0, ifu = 0;
    for (const e of sim.entidades) {
      if (e.tipo !== "area") continue;
      // Llamas en flipbook (three.quarks) a lo largo del anillo o sobre la zona de combustión.
      if (e.clase === "anilloFuego") this.vfx.continuo(`area${e.id}`, "aro", { x: e.pos.x, y: 0.1, z: e.pos.z }, { radio: e.radio, tasa: 26 + e.radio * 8 });
      if (e.clase === "fuego" || e.clase === "estela") this.vfx.continuo(`area${e.id}`, "charco", { x: e.pos.x, y: 0.1, z: e.pos.z }, { radio: e.radio * 0.8, tasa: 6 + e.radio * 6 });
      // Columna de fuego volumétrico (raymarching) en el centro de las zonas de combustión.
      if (e.clase === "fuego" && this.fuegos[ifu]) {
        const f = this.fuegos[ifu++], v = Math.min(1, e.vida / 30, e.t / 10);
        const r = Math.min(e.radio, 1.6);
        f.visible = true; f.position.set(e.pos.x, 1.0 * v, e.pos.z);
        f.scale.set(r * 1.3, 2.0 * v + 0.01, r * 1.3);
        f.update(t * 1.2 + e.id);
      }
      const A = this.areas[ia++]; if (!A) break;
      const vida = Math.min(1, e.vida / 30, e.t / 12);
      A.g.visible = true; A.g.position.set(e.pos.x, (e.pos.y ?? 0) + 0.05, e.pos.z);
      const fuego = e.clase === "fuego" || e.clase === "estela", anillo = e.clase === "anilloFuego", tormenta = e.clase === "tormenta", dim = e.clase === "dimensional";
      A.suelo.visible = fuego; A.cilindro.visible = anillo; A.mandala.visible = dim; A.nube.visible = tormenta;
      if (fuego) { A.suelo.scale.setScalar(e.radio); A.suelo.material.uniforms.uT.value = t + e.id; A.suelo.material.uniforms.uAlfa.value = vida; }
      if (anillo) { A.cilindro.scale.set(e.radio, 1.6 + Math.sin(t * 6) * 0.15, e.radio); A.cilindro.material.uniforms.uT.value = t; A.cilindro.material.uniforms.uAlfa.value = vida * 0.5; }
      if (dim) { A.mandala.scale.setScalar(e.radio); A.mandala.rotation.y = t * 0.6; A.mandala.material.opacity = vida * 0.9; }
      if (tormenta) { A.nube.position.y = 13; A.nube.scale.setScalar(e.radio * 1.3); A.nube.material.opacity = vida * 0.7; }
    }
    for (; ia < this.areas.length; ia++) this.areas[ia].g.visible = false;
    for (; ifu < this.fuegos.length; ifu++) this.fuegos[ifu].visible = false;

    // 9) Por luchador: escudos, círculos mágicos, propulsores, aura de fuego, capullos,
    //    sentido arácnido, radar, estelas de corte, electricidad.
    let ie = 0, ic = 0, ipr = 0, icap = 0, isil = 0;
    this.sentido.visible = false;
    this.radar.forEach((m) => (m.visible = false));
    const jugadorEq0 = sim.luchadores.find((x) => x.equipo === 0 && !x.esAsistencia);
    for (const l of sim.luchadores) {
      const p = interpolarPos(l, alpha);
      const r = registro.get(l.id);
      if (l.efectos?.escudo > 0 && this.escudos[ie]) {
        const m = this.escudos[ie++]; m.visible = true;
        const nano = l.escudoClase === "nano";
        m.material.map = nano ? this.tex.hex : this.tex.mandala; m.material.color.set(nano ? "#ffcf4a" : "#ffae3a");
        m.position.set(p.x + Math.sin(l.yaw) * 0.9, p.y + l.def.hurtbox.alto * 0.55, p.z + Math.cos(l.yaw) * 0.9);
        m.rotation.set(0, l.yaw, nano ? 0 : t * 1.2);
        m.scale.setScalar((l.def.hurtbox.alto / 1.9) * Math.min(1, l.efectos.escudo / 10));
        m.material.opacity = 0.55 + 0.35 * Math.max(0, l.escudoHp / 320);
      }
      // Círculos mágicos en las manos mientras Strange lanza hechizos.
      if (l.def.id === "doctor_strange" && (l.estado === "ataque" || l.volando) && r) for (const s of ["manoD", "manoI"]) {
        const m = this.circulos[ic++]; if (!m || !posSocket(l.id, s, tmpA)) continue;
        m.visible = true; m.position.copy(tmpA); m.quaternion.copy(camara.quaternion); m.rotateZ(t * (s === "manoD" ? 2 : -2));
        m.scale.setScalar(l.estado === "ataque" ? 1 : 0.55);
      }
      // Propulsores (Iron Man / Ultron en vuelo; Iron Man también al dar el puño propulsado).
      if ((l.def.movilidad.vuelo?.estilo === "propulsores" || l.def.movilidad.vuelo?.estilo === "reactor") && (l.volando || l.estado === "vuelo") && r) {
        for (const s of l.def.movilidad.vuelo.estilo === "propulsores" ? ["manoD", "manoI", "pieD", "pieI"] : ["pieD", "pieI"]) {
          const m = this.propulsores[ipr++]; if (!m || !posSocket(l.id, s, tmpA)) continue;
          m.visible = true; m.position.copy(tmpA); m.rotation.set(0, 0, 0);
          m.scale.set(1, 0.7 + Math.random() * 0.5 + Math.min(1, Math.hypot(l.vel.x, l.vel.z) / 8), 1);
          m.material.color.set(l.def.id === "ultron" ? "#ff5a3a" : "#9ff1ff");
        }
      }
      // Aura de fuego (Human Torch): llamas que nacen de los huesos y se quedan atrás al moverse.
      if (l.def.estelaFuego && r && l.hp > 0) {
        const n = l.efectos.combustion > 0 ? 4 : 2;
        for (let k = 0; k < n; k++) {
          const s = ["pecho", "manoD", "manoI", "cabeza", "pieD", "pieI", "pelvis"][Math.floor(Math.random() * 7)];
          if (!posSocket(l.id, s, tmpA)) continue;
          this.particulas.push({ p: tmpA.clone().add(tmpB.set((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2)), v: new THREE.Vector3(-l.vel.x * 0.3, 1.2 + Math.random(), -l.vel.z * 0.3), vida: 0.35, max: 0.35, escala: l.efectos.combustion > 0 ? 0.55 : 0.38, color: new THREE.Color("#ffffff"), llama: true });
        }
      }
      // Electricidad de Thor cargado: chispas entre manos, martillo y pecho.
      if (l.efectos?.electrico > 0 && r && Math.random() < 0.35) {
        const a = posSocket(l.id, Math.random() < 0.5 ? "martillo" : "manoI", tmpA);
        if (a) this.particulas.push({ p: a.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3), vida: 0.15, max: 0.15, escala: 0.22, color: new THREE.Color("#bfe4ff") });
      }
      // Telaraña / atadura pegada al cuerpo.
      if (l.efectos?.atadura > 0 && this.capullos[icap]) {
        const g = this.capullos[icap++]; g.visible = true;
        g.position.set(p.x, p.y, p.z); g.rotation.y = t * (l.ataduraClase === "atadura" ? 1.5 : 0);
        const esc = l.def.hurtbox.radio * 1.15, k = Math.min(1, l.efectos.atadura / 12);
        g.children.forEach((an, i) => { an.scale.setScalar(esc * k); an.position.y = (0.35 + i * 0.32) * (l.def.hurtbox.alto / 1.9); an.material.color.set(l.ataduraClase === "atadura" ? "#ffa83a" : "#ffffff"); an.material.blending = l.ataduraClase === "atadura" ? THREE.AdditiveBlending : THREE.NormalBlending; });
      }
      // Sentido arácnido (sólo el del jugador para no saturar).
      // 0.8: aviso breve (10 frames, que se desvanece) y como mucho uno cada 1,5 s: antes
      // se veía casi todo el tiempo en el cuerpo a cuerpo.
      if (l.def.sentidoAracnido && l.efectos?.sentido > 0) {
        this.sentidoDesde ??= {};
        const ini = this.sentidoDesde[l.id];
        if (ini == null || sim.frame - ini > 90) this.sentidoDesde[l.id] = sim.frame;
        const edad = sim.frame - this.sentidoDesde[l.id];
        if (edad < 10) {
          this.sentido.visible = true;
          this.sentido.position.set(p.x, p.y + l.def.hurtbox.alto + 0.35, p.z);
          this.sentido.quaternion.copy(camara.quaternion);
          this.sentido.scale.setScalar(0.7 + edad * 0.03);
          this.sentido.material.opacity = 1 - edad / 10;
        }
      }
      // Radar de Daredevil: pulsos y siluetas de amenazas (visibles a través de paredes).
      if (l.efectos?.radar > 0 && l === jugadorEq0) {
        this.radar.forEach((m, i) => { const k = ((t * 0.7 + i / 3) % 1); m.visible = true; m.position.set(p.x, (l.piso ?? 0) + 0.08, p.z); m.scale.setScalar(1 + k * 16); m.material.opacity = (1 - k) * 0.8; });
        for (const o of sim.luchadores) if (o.equipo !== l.equipo && this.siluetas[isil]) {
          const m = this.siluetas[isil++]; const op = interpolarPos(o, alpha);
          m.visible = true; m.position.set(op.x, op.y + o.def.hurtbox.alto / 2, op.z);
          m.scale.set(o.def.hurtbox.radio / 0.42, o.def.hurtbox.alto / 1.84, o.def.hurtbox.radio / 0.42);
          m.material.color.set(o.estado === "ataque" ? "#ff1a1a" : "#ff7070"); m.material.opacity = 0.35 + 0.35 * Math.abs(Math.sin(t * 6));
        }
      }
      // Estelas de corte: siguen los huesos de la hoja/garra durante los golpes barridos.
      if (r) this.estelasDe(l, r);
    }
    for (; ie < this.escudos.length; ie++) this.escudos[ie].visible = false;
    for (; ic < this.circulos.length; ic++) this.circulos[ic].visible = false;
    for (; ipr < this.propulsores.length; ipr++) this.propulsores[ipr].visible = false;
    for (; icap < this.capullos.length; icap++) this.capullos[icap].visible = false;
    for (; isil < this.siluetas.length; isil++) this.siluetas[isil].visible = false;

    // 10) Proyectiles propios.
    let iq = 0;
    for (const pr of sim.proyectiles) {
      if (!TIPOS_PROPIOS.has(pr.tipo)) continue;
      const P = this.proy[iq++]; if (!P) break;
      const pos = interpolarPos(pr, alpha);
      const col = COLOR_PROY[pr.tipo] ?? "#ffffff";
      P.g.visible = true; P.g.position.set(pos.x, pos.y, pos.z);
      const dir = tmpA.set(pr.vel.x, pr.vel.y, pr.vel.z).normalize();
      P.g.quaternion.setFromUnitVectors(ARRIBA, dir);
      const tipo = pr.tipo;
      P.misil.visible = tipo === "misil";
      P.red.visible = tipo === "telaranaBola";
      P.mandala.visible = tipo === "mistico" || tipo === "misticoPesado";
      P.nucleo.visible = P.halo.visible = tipo !== "misil" && tipo !== "telaranaBola";
      P.estela.visible = tipo !== "telaranaBola";
      const r = pr.radio;
      P.nucleo.scale.setScalar(r * (tipo === "bala" ? 0.6 : 0.7)); P.nucleo.material.color.set(tipo === "bolaFuego" ? "#fff2c0" : "#ffffff");
      P.halo.scale.setScalar(r * (tipo === "bolaFuego" ? 2.1 : 1.5) * (1 + Math.sin(t * 40) * 0.08)); P.halo.material.color.set(col);
      const largo = Math.min(tipo === "bala" ? 2.2 : tipo === "misil" ? 1.6 : 1.4, Math.hypot(pos.x - pr.origen.x, pos.y - pr.origen.y, pos.z - pr.origen.z));
      P.estela.scale.set(r * (tipo === "misil" ? 0.6 : 0.9), largo, r * (tipo === "misil" ? 0.6 : 0.9)); P.estela.material.color.set(tipo === "misil" ? "#d8d8d8" : col);
      if (P.misil.visible) P.misil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ARRIBA);
      if (P.red.visible) {
        // La cúpula mira hacia donde vuela (convexa hacia delante), gira y se abre al viajar.
        const abre = Math.min(1, 0.35 + Math.hypot(pos.x - pr.origen.x, pos.y - pr.origen.y, pos.z - pr.origen.z) / 4);
        P.red.quaternion.setFromAxisAngle(ARRIBA, t * 5); P.red.position.set(0, 0, 0);
        P.red.scale.set(r * 2.2 * abre, r * 2.2, r * 2.2 * abre);
      }
      if (P.mandala.visible) { P.mandala.quaternion.copy(camara.quaternion); P.g.quaternion.identity(); P.mandala.scale.setScalar(r * 2.4); P.mandala.rotateZ(t * 6); P.estela.visible = false; }
      if (tipo === "bolaFuego" && Math.random() < 0.7) this.particulas.push({ p: new THREE.Vector3(pos.x, pos.y, pos.z), v: new THREE.Vector3((Math.random() - 0.5), 0.8, (Math.random() - 0.5)), vida: 0.3, max: 0.3, escala: r * 1.8, color: new THREE.Color("#ffffff"), llama: true });
      if (tipo === "misil" && Math.random() < 0.8) this.particulas.push({ p: new THREE.Vector3(pos.x, pos.y, pos.z), v: new THREE.Vector3(0, 0.3, 0), vida: 0.5, max: 0.5, escala: 0.22, color: new THREE.Color("#9a9a9a") });
    }
    for (; iq < this.proy.length; iq++) this.proy[iq].g.visible = false;

    // 11) Efímeros: rayos, marcas, partículas (presupuesto fijo).
    // En el Power Lab en pausa, los VFX avanzan solo con los pasos de simulación (dtExterno).
    const dtV = this.congelado ? (this.dtExterno ?? 0) : dt; this.dtExterno = 0;
    for (const r of this.rayosCielo) if (r.vida > 0) { r.vida -= dtV; r.t += dtV; r.geo.update(r.t); r.m.visible = r.vida > 0; }
    if (!this.vfxPrecargado) { this.vfx.precargar(sim.luchadores.map((l) => l.def.id)); this.vfxPrecargado = true; }
    this.vfx.actualizar(dtV);
    this.terreno.actualizar(sim, dtV);
    for (const r of this.rayos) { if (r.vida > 0) { r.vida -= dt; r.l.material.opacity = Math.max(0, r.vida / r.max) * (Math.random() < 0.3 ? 0.4 : 1); r.l.visible = r.vida > 0; } }
    this.luzRayo.intensity = Math.max(0, this.luzRayo.intensity - dt * 900);
    this.luzFuego.intensity = Math.max(0, this.luzFuego.intensity - dt * 200);
    for (const s of this.salpicaduras) if (s.vida > 0) { s.vida -= dt; s.m.material.opacity = Math.min(1, s.vida / 0.6); s.m.visible = s.vida > 0; }
    if (this.particulas.length > MAX_LLAMAS) this.particulas.splice(0, this.particulas.length - MAX_LLAMAS);
    const mat = new THREE.Matrix4(), q = camara.quaternion, esc = new THREE.Vector3();
    let n = 0;
    this.particulas = this.particulas.filter((pa) => (pa.vida -= dt) > 0);
    for (const pa of this.particulas) {
      pa.p.addScaledVector(pa.v, dt);
      const k = pa.vida / pa.max;
      const s = pa.escala * (pa.llama ? 0.6 + (1 - k) * 0.7 : k);
      mat.compose(pa.p, q, esc.set(s, s * (pa.llama ? 1.4 : 1), s));
      this.llamas.setMatrixAt(n, mat);
      this.llamas.setColorAt(n, pa.llama ? tmpC.set(1, 0.55 + k * 0.45, 0.25 + k * 0.6).multiplyScalar(k * 1.2 + 0.2) : pa.color.clone().multiplyScalar(k * 1.5));
      n++;
    }
    this.llamas.count = n;
    // Escombros.
    let ne = 0;
    this.trozos = this.trozos.filter((tz) => (tz.vida -= dt) > 0);
    for (const tz of this.trozos) {
      tz.v.y -= 22 * dt; tz.p.addScaledVector(tz.v, dt);
      if (tz.p.y < tz.s / 2) { tz.p.y = tz.s / 2; tz.v.y = Math.abs(tz.v.y) * 0.3; tz.v.x *= 0.7; tz.v.z *= 0.7; tz.w.multiplyScalar(0.7); }
      tz.r.x += tz.w.x * dt; tz.r.y += tz.w.y * dt;
      mat.compose(tz.p, new THREE.Quaternion().setFromEuler(tz.r), esc.setScalar(tz.s * Math.min(1, tz.vida * 2)));
      this.escombrosMalla.setMatrixAt(ne, mat); this.escombrosMalla.setColorAt(ne, tz.color); ne++;
    }
    this.escombrosMalla.count = ne;
    this.escombrosMalla.instanceMatrix.needsUpdate = true;
    if (this.escombrosMalla.instanceColor) this.escombrosMalla.instanceColor.needsUpdate = true;
    this.llamas.instanceMatrix.needsUpdate = true;
    if (this.llamas.instanceColor) this.llamas.instanceColor.needsUpdate = true;
  }

  estelasDe(l, r) {
    const a = l.estado === "ataque" ? l.ataque : null;
    const activos = new Set();
    if (a) for (const g of a.golpes) {
      if (!g.barrido || l.f < g.desde - 1 || l.f > g.hasta + 1) continue;
      activos.add(g.barrido);
    }
    for (const s of ["garraD", "garraI", "manoD", "manoI", "katanaD", "katanaI", "bastonD", "bastonI", "pieD"]) {
      const clave = `${l.id}:${s}`;
      let e = this.estelas.get(clave);
      const activa = activos.has(s);
      if (!e && !activa) continue;
      if (!e) {
        const clase = a?.golpes.find((g) => g.barrido === s)?.clase ?? "golpe";
        e = new Estela(COLOR_ESTELA[clase] ?? "#ffffff"); this.raiz.add(e.malla); this.estelas.set(clave, e);
        if (this.estelas.size > MAX_ESTELAS * 2) { const [k0, e0] = this.estelas.entries().next().value; this.raiz.remove(e0.malla); this.estelas.delete(k0); }
      }
      let ok = hojaArma(r, s, tmpA, tmpB);
      if (!ok) {
        const base = s === "garraD" ? "manoD" : s === "garraI" ? "manoI" : null;
        ok = !!posSocket(l.id, s, tmpB);
        if (base) posSocket(l.id, base, tmpA); else if (ok) { tmpA.copy(tmpB); tmpA.y -= 0.12; }
      }
      e.paso(tmpA, tmpB, activa && ok);
    }
  }

  dispose() { this.vfx.dispose(); this.raiz.parent?.remove(this.raiz); this.rt?.forEach((r) => r.dispose()); }
}

export function RenderPoderes({ juego }) {
  const { scene, gl, camera } = useThree();
  const calidad = useHud((s) => s.config?.calidad ?? "media");
  const sistema = useMemo(() => new SistemaPoderes(scene, calidad), [scene, calidad]);
  useEffect(() => { juego.current.poderes = sistema; return () => { sistema.dispose(); if (juego.current.poderes === sistema) juego.current.poderes = null; }; }, [sistema, juego]);
  // Postproceso (pmndrs/postprocessing): bloom selectivo de emisivos + tono ACES + SMAA.
  // Desactivado en calidad baja (render directo, como en 0.5).
  const post = useMemo(() => (calidad === "baja" ? null : crearPostproceso(gl, scene, camera, calidad)), [gl, scene, camera, calidad]);
  useEffect(() => () => post?.dispose(), [post]);
  // Prioridad 1: después de animar a todos; esta etapa también presenta el frame.
  useFrame((estado, dt) => {
    const J = juego.current;
    sistema.congelado = !!J.lab?.pausado;
    if (J.sim) sistema.actualizar(J.sim, J.alpha ?? 1, Math.min(dt, 0.05), estado.camera, gl, scene);
    if (post && !juego.current.sinPost) {
      // Fuentes de calor: Human Torch (más fuerte en combustión) y zonas/anillos de fuego.
      const f = [];
      if (J.sim) {
        for (const l of J.sim.luchadores) if (l.def.id === "human_torch" && l.estado !== "ko" && l.activo !== false) f.push({ x: l.pos.x, y: l.pos.y + 1.1, z: l.pos.z, radio: 1.6, intensidad: l.efectos?.combustion > 0 ? 1 : 0.55 });
        for (const e of J.sim.entidades) if (e.tipo === "area" && (e.clase === "anilloFuego" || e.clase === "fuego")) f.push({ x: e.pos.x, y: (e.pos.y ?? 0) + 1.2, z: e.pos.z, radio: e.radio * 1.2, intensidad: 0.8 });
        // 0.11: incendios del escenario (madera encendida por Human Torch).
        for (const i of J.sim.incendios ?? []) f.push({ x: i.pos.x, y: i.pos.y + 1, z: i.pos.z, radio: i.radio * 1.4, intensidad: 0.7 });
      }
      post.calor(estado.camera, f, sistema.t);
      post.render(estado.camera, dt);
    }
    else gl.render(scene, estado.camera);
    restaurarModelos();
  }, 1);
  return null;
}
