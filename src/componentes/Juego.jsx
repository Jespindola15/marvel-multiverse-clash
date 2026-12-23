import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Simulacion } from "../juego/motor/Simulacion.js";
import { Entrada } from "../juego/motor/Entrada.js";
import { BucleJuego } from "../juego/motor/BucleJuego.jsx";
import { IACpu } from "../juego/inteligencia-artificial/IACpu.js";
import { CamaraCombate } from "../juego/camara/CamaraCombate.jsx";
import { Reticula } from "../juego/camara/Reticula.jsx";
import { AzoteaNY } from "../juego/escenarios/AzoteaNY.jsx";
import { AzoteaBasica, RespaldoEscenario } from "../juego/escenarios/AzoteaBasica.jsx";
import { VistaLuchador } from "../juego/personajes/VistaLuchador.jsx";
import { Efectos } from "../juego/efectos/Efectos.jsx";
import { EfectosPersonajes } from "../juego/efectos/EfectosPersonajes.jsx";
import { RenderPoderes } from "../juego/poderes/render/RenderPoderes.jsx";
import { AyudasLab, PanelLab } from "./PowerLab.jsx";

const LAB = typeof location !== "undefined" && new URLSearchParams(location.search).has("lab");
import { ObjetosDinamicos } from "../juego/escenarios/ObjetosDinamicos.jsx";
import { VisorHitboxes } from "../juego/combate/VisorHitboxes.jsx";
import { AZOTEA_NY, ESCENARIO_PRINCIPAL } from "../datos/escenarios.js";
import { ArenaManzana } from "../juego/escenarios/ArenaManzana.jsx";
// 0.11: la manzana de Midtown es la arena por defecto; ?arena=0.10 vuelve a la azotea anterior
// (comparaciones y respaldo).
const ARENA_010 = typeof location !== "undefined" && new URLSearchParams(location.search).get("arena") === "0.10";
const ESCENARIO = ARENA_010 ? AZOTEA_NY : ESCENARIO_PRINCIPAL;
import { useHud } from "../store/gameStore.js";
import { HUD } from "./HUD.jsx";
import { useGLTF } from "@react-three/drei";
import { ROSTER } from "../datos/personajes/roster.js";
import { CapaComic } from "./CapaComic.jsx";
import { cargarConfiguracion } from "../juego/motor/configuracion.js";

// Equipos de 4 (0.6: los 13 son jugables): el elegido entra primero y otros tres
// personajes quedan de reserva para relevos y asistencias. Solo se cargan los modelos de
// estos 8 (nunca los 13): se precargan durante la pantalla de carga.
const ORDEN_RESERVAS = ["venom", "spiderman", "hulk", "ironman", "thor", "magneto", "wolverine", "doctor_strange", "black_panther", "human_torch", "deadpool", "daredevil", "ultron"];
export function equiposPara(jugador, rival) {
  const libres = ORDEN_RESERVAS.filter((id) => id !== jugador && id !== rival);
  const a = [jugador, libres[0], libres[2], libres[4]];
  const b = [rival, libres[1], libres[3], libres[5]];
  for (const id of new Set([...a, ...b])) { const url = ROSTER[id]?.modelo?.url; if (url) useGLTF.preload(url); }
  return [{ nombre: "TEAM MULTIVERSE", miembros: a }, { nombre: "TEAM RIVAL", miembros: b }];
}
const COLOR_EQUIPO = ["#3fd6ff", "#ff9b3d"];

function crearContexto(dificultad, config) {
  const { jugador, rival } = useHud.getState();
  // Power Lab: 1 contra 1 sin reloj ni relevos, rival controlado por el laboratorio.
  const R = ["relleno", "relleno", "relleno"];
  const equipos = LAB ? [{ nombre: "LAB", miembros: [jugador, ...R] }, { nombre: "OBJETIVO", miembros: [rival, ...R] }] : equiposPara(jugador, rival);
  if (LAB) for (const id of [jugador, rival]) { const url = ROSTER[id]?.modelo?.url; if (url) useGLTF.preload(url); }
  const sim = new Simulacion({ equipos, escenario: ESCENARIO, semilla: (Math.random() * 1e9) | 0, saltarIntro: LAB });
  sim.luchadores[0].lockOn = config.lockInicial; // Arena Fighter: mira libre por defecto
  let lab = null;
  if (LAB) {
    sim.reloj = 1e9;
    lab = { rival: "quieto", escala: 1, pausado: false, pasos: 0, sockets: true, trayectorias: true, hitboxes: false, trayectoriasObj: {} };
    lab.reiniciar = () => {
      const [a, b] = sim.luchadores;
      Object.assign(a.pos, { x: 0, y: 0, z: -2.5 }); Object.assign(b.pos, { x: 0, y: 0, z: 2.5 });
      a.yaw = 0; b.yaw = Math.PI; a.vel = { x: 0, y: 0, z: 0 }; b.vel = { x: 0, y: 0, z: 0 };
      b.hp = b.def.vida; a.hp = a.def.vida; sim.entidades = []; sim.proyectiles = [];
      for (const l of [a, b]) { l.armaFuera = {}; l.estado = "idle"; l.ataque = null; l.f = 0; l.enSuelo = true; l.volando = false; l.efectos = Object.fromEntries(Object.keys(l.efectos).map((k) => [k, 0])); }
    };
    lab.reiniciar();
  }
  return {
    sim,
    ia: new IACpu(sim.luchadores[1].id, { dificultad, semilla: (Math.random() * 1e9) | 0 }),
    iaJugador: typeof location !== "undefined" && new URLSearchParams(location.search).has("cpu2") ? new IACpu(sim.luchadores[0].id, { dificultad, semilla: 4242 }) : null,
    cam: { yaw: 0, yawLibre: 0, offset: 0, pitch: 0.22, temblor: 0, zoom: config.distanciaCamara, hombro: 1, apunte: null },
    alpha: 0, acumulado: 0, escalaTiempo: 1, flash: 0, lineas: 0,
    tPublicar: 0, fps: 60, msSim: 0, pausa: false, depuracion: false,
    dom: {}, efectos: null, lab,
  };
}

// Expone renderer/escena para medir rendimiento en pruebas automatizadas.
function GanchoDepuracion() {
  const { gl, scene, camera, setFrameloop, invalidate } = useThree();
  useEffect(() => { window.__three = { gl, scene, camera, setFrameloop, invalidate }; }, [gl, scene, camera, setFrameloop, invalidate]);
  return null;
}

// Pantalla de carga con progreso real (gestor de carga de three.js). El progreso se lee
// del gestor una vez por cuadro (no con un setState por archivo): con los recursos ya
// precargados, decenas de archivos terminan en el mismo instante y un estado por evento
// provocaba actualizaciones anidadas de React ("Maximum update depth").
function leerGestor() {
  const g = THREE.DefaultLoadingManager;
  return g.__mmc ?? { activo: false, cargados: 0, total: 0, item: "" };
}
if (!THREE.DefaultLoadingManager.__mmcInstalado) {
  const g = THREE.DefaultLoadingManager;
  g.__mmcInstalado = true;
  const previo = { start: g.onStart, progress: g.onProgress, load: g.onLoad };
  g.__mmc = { activo: false, cargados: 0, total: 0, item: "" };
  g.onStart = (item, cargados, total) => { g.__mmc = { activo: true, cargados, total, item }; previo.start?.(item, cargados, total); };
  g.onProgress = (item, cargados, total) => { g.__mmc = { activo: cargados < total, cargados, total, item }; previo.progress?.(item, cargados, total); };
  g.onLoad = () => { g.__mmc = { ...g.__mmc, activo: false }; previo.load?.(); };
}
function PantallaCarga() {
  const [estado, setEstado] = useState(leerGestor);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    let id, vivo = true, quietoDesde = null;
    const tick = () => {
      if (!vivo) return;
      const e = leerGestor();
      setEstado((a) => (a.cargados === e.cargados && a.total === e.total && a.activo === e.activo ? a : { ...e }));
      // Terminado: sin descargas activas durante 400 ms (o cargados ≥ total).
      const libre = e.total > 0 && (!e.activo || e.cargados >= e.total);
      quietoDesde = libre ? quietoDesde ?? performance.now() : null;
      if (quietoDesde && performance.now() - quietoDesde > 400) { setVisible(false); return; }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => { vivo = false; cancelAnimationFrame(id); };
  }, []);
  const loaded = estado.cargados, total = estado.total, item = estado.item;
  const progress = total ? Math.min(100, (loaded / total) * 100) : 0;
  if (!visible) return null;
  return (
    <div className="pantalla-carga">
      <div>CARGANDO ESCENARIO Y PERSONAJES · {Math.round(progress)}%<i><b style={{ width: `${progress}%` }} /></i><small>{loaded}/{total} · {item?.split("/").pop()}</small></div>
    </div>
  );
}

export function Juego() {
  const juego = useRef(null);
  const colisionables = useRef([]);
  const dificultad = useHud((s) => s.dificultad);
  const calidad = useHud((s) => s.config?.calidad ?? "alta");
  const [luchadores, setLuchadores] = useState([]);

  if (!juego.current) {
    const config = useHud.getState().config ?? cargarConfiguracion();
    useHud.getState().set({ config });
    juego.current = crearContexto(dificultad, config);
  }

  const sincronizarVistas = () => setLuchadores(juego.current.sim.luchadores.map((l) => ({ id: l.id, def: l.def, equipo: l.equipo })));

  const iniciarEntrada = (lienzo) => {
    if (juego.current.entrada) return;
    juego.current.entrada = new Entrada({
      objetivo: window, lienzo, config: useHud.getState().config,
      // Perder el puntero (Esc, alt-tab) en pleno combate pausa el juego.
      onBloqueoPuntero: (bloqueado, sinSoporte = false) => {
        const h = useHud.getState();
        h.set({ punteroBloqueado: bloqueado || sinSoporte, sinPointerLock: sinSoporte });
        if (!bloqueado && !sinSoporte && !h.pausa && juego.current.sim.fase !== "fin") h.set({ pausa: true });
      },
    });
    juego.current.reanudar = () => { useHud.getState().set({ pausa: false }); juego.current.entrada.pedirBloqueo(); };
  };

  useEffect(() => {
    sincronizarVistas();
    // Gancho de depuración/pruebas automatizadas.
    window.__mmc = juego.current;
    // La Entrada vive lo mismo que el lienzo (se crea en onCreated); no se destruye en
    // el doble montaje de StrictMode.
  }, []);

  const reiniciar = () => {
    const J = juego.current;
    const nuevo = crearContexto(useHud.getState().dificultad, useHud.getState().config);
    Object.assign(J, { sim: nuevo.sim, ia: nuevo.ia, iaJugador: nuevo.iaJugador, acumulado: 0, escalaTiempo: 1 });
    J.cam.offset = 0;
    useHud.getState().set({ pausa: false, combo: null, avisos: [] });
    J.entrada?.pedirBloqueo();
    sincronizarVistas();
  };

  return (
    <>
      <Canvas
        shadows
        dpr={calidad === "baja" ? 0.75 : calidad === "media" ? 1 : [1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 50, near: 0.1, far: 900, position: [0, 5, -12] }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; iniciarEntrada(gl.domElement); }}
      >
        <BucleJuego juego={juego} onRelevo={sincronizarVistas} />
        <GanchoDepuracion />
        <RespaldoEscenario respaldo={<AzoteaBasica escenario={ESCENARIO} colisionables={colisionables} />}>
          <Suspense fallback={null}>
            {ARENA_010
              ? <AzoteaNY escenario={AZOTEA_NY} colisionables={colisionables} calidad={calidad} />
              : <ArenaManzana escenario={ESCENARIO} colisionables={colisionables} calidad={calidad} juego={juego} />}
          </Suspense>
        </RespaldoEscenario>
        {luchadores.map((l) => (
          <VistaLuchador key={l.id + l.def.id} juego={juego} id={l.id} def={l.def} color={COLOR_EQUIPO[l.equipo]} />
        ))}
        <ObjetosDinamicos juego={juego} />
        <Efectos juego={juego} />
        <EfectosPersonajes juego={juego} />
        <RenderPoderes juego={juego} />
        {LAB && <AyudasLab juego={juego} />}
        <Reticula juego={juego} />
        <VisorHitboxes juego={juego} />
        <CamaraCombate juego={juego} colisionables={colisionables} />
      </Canvas>
      <CapaComic juego={juego} />
      <PantallaCarga />
      <HUD onReiniciar={reiniciar} juego={juego} />
      {LAB && <PanelLab juego={juego} />}
    </>
  );
}
