import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Grid, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { clasificar } from "../juego/animaciones/clasificarClips.js";
import { analizarImpactos } from "../juego/animaciones/analisisImpactos.js";
import { aplicarEstilo } from "../juego/animaciones/estiloComic.js";

const params = new URLSearchParams(location.search);
const URL_MODELO = params.get("modelo") ?? "./modelos/venom-completo.glb";

function Modelo({ estado, onListo }) {
  const gltf = useGLTF(URL_MODELO);
  const escena = useMemo(() => {
    const c = clonarEsqueleto(gltf.scene);
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    return c;
  }, [gltf.scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(escena), [escena]);
  const esqueleto = useMemo(() => new THREE.SkeletonHelper(escena), [escena]);
  const raiz = useMemo(() => { let r = null; escena.traverse((o) => { if (!r && o.isBone && /^pelvis/i.test(o.name)) r = o; }); return r; }, [escena]);

  useEffect(() => {
    let tris = 0, huesos = 0; const mats = new Set(), texs = new Set();
    escena.traverse((o) => {
      if (o.isSkinnedMesh) { huesos = Math.max(huesos, o.skeleton.bones.length); }
      if (o.isMesh) {
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        [o.material].flat().forEach((m) => { mats.add(m); for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"]) if (m[k]) texs.add(m[k]); });
      }
    });
    const caja = new THREE.Box3().setFromObject(escena);
    onListo({
      clips: gltf.animations, escena, mixer, raiz,
      stats: { triangulos: Math.round(tris), huesos, materiales: mats.size, texturas: texs.size, alto: +(caja.max.y - caja.min.y).toFixed(3), clips: gltf.animations.length },
    });
  }, [escena, gltf.animations, mixer, onListo, raiz]);

  useFrame((_, dt) => {
    const e = estado.current;
    if (!e.accion) return;
    if (e.reproduciendo) mixer.update(dt * e.velocidad); else mixer.update(0);
    esqueleto.visible = e.verEsqueleto;
  });

  return (<><primitive object={escena} /><primitive object={esqueleto} /></>);
}

export function Visor() {
  const estado = useRef({ accion: null, reproduciendo: true, velocidad: 1, verEsqueleto: false });
  const [datos, setDatos] = useState(null);
  const [clipSel, setClipSel] = useState(null);
  const [filtro, setFiltro] = useState("");
  const [t, setT] = useState(0);
  const [, forzar] = useState(0);
  const [analisis, setAnalisis] = useState(null);
  const [estilo, setEstilo] = useState(false);

  const grupos = useMemo(() => (datos ? clasificar(datos.clips.map((c) => c.name)) : {}), [datos]);
  const porNombre = useMemo(() => new Map((datos?.clips ?? []).map((c) => [c.name, c])), [datos]);

  const reproducir = (nombre) => {
    const clip = porNombre.get(nombre);
    if (!clip) return;
    const { mixer } = datos;
    const previa = estado.current.accion;
    const a = mixer.clipAction(clip);
    // En pausa (scrub) no hay fundido: se ve el clip exacto. Reproduciendo, crossfade de 0.2 s.
    if (!estado.current.reproduciendo) mixer.stopAllAction();
    a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.play();
    if (estado.current.reproduciendo && previa && previa !== a) previa.crossFadeTo(a, 0.2, false);
    estado.current.accion = a;
    setClipSel(nombre);
    setAnalisis(analizarImpactos(datos.escena, clip));
  };

  useEffect(() => {
    if (!datos) return;
    window.__visor = { datos, reproducir, estado: estado.current, grupos, analizarImpactos, porNombre };
    if (!clipSel) reproducir(params.get("clip") ?? "Idle_C");
  });
  useEffect(() => { if (datos) aplicarEstilo(datos.escena, estilo); }, [datos, estilo]);

  useEffect(() => {
    const id = setInterval(() => { const a = estado.current.accion; if (a) setT(a.time); }, 60);
    return () => clearInterval(id);
  }, []);

  const lista = clipSel ? [...porNombre.keys()] : [];
  const mover = (d) => { const i = lista.indexOf(clipSel); reproducir(lista[(i + d + lista.length) % lista.length]); };
  const dur = porNombre.get(clipSel)?.duration ?? 0;

  return (
    <div className="visor">
      <aside className="visor-lista">
        <h1>VISOR DE ANIMACIONES</h1>
        <small>{URL_MODELO}</small>
        <input placeholder="Buscar clip…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        {Object.entries(grupos).map(([cat, nombres]) => {
          const vis = nombres.filter((n) => n.toLowerCase().includes(filtro.toLowerCase()));
          if (!vis.length) return null;
          return (
            <details key={cat} open={!!filtro || cat === "Locomoción" || cat === "Ataques básicos" || cat === "Habilidades"}>
              <summary>{cat} <span>{vis.length}</span></summary>
              {vis.map((n) => (
                <button key={n} className={n === clipSel ? "sel" : ""} onClick={() => reproducir(n)}>
                  {n}<em>{porNombre.get(n).duration.toFixed(2)}s</em>
                </button>
              ))}
            </details>
          );
        })}
      </aside>
      <main className="visor-escena">
        <Canvas shadows camera={{ position: [3.2, 2.2, 4.2], fov: 40 }} gl={{ antialias: true }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}>
          <color attach="background" args={["#141a26"]} />
          <hemisphereLight args={["#a9c1ff", "#3a2a2a", 0.6]} />
          <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
          <directionalLight position={[-4, 3, -3]} intensity={1.2} color="#8fb0ff" />
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2} position={[-5, 4, -5]} scale={[10, 4, 1]} color="#ffd2a8" />
            <Lightformer form="rect" intensity={1.4} position={[5, 5, 5]} scale={[10, 4, 1]} color="#9fb6ff" />
          </Environment>
          <Grid args={[20, 20]} cellColor="#2a3448" sectionColor="#3e5072" fadeDistance={25} infiniteGrid />
          <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[30, 30]} /><shadowMaterial opacity={0.35} /></mesh>
          <Suspense fallback={null}><Modelo estado={estado} onListo={setDatos} /></Suspense>
          <OrbitControls target={[0, 1.3, 0]} makeDefault />
        </Canvas>
        {!datos && <div className="visor-cargando">Cargando modelo…</div>}
        {datos && (
          <div className="visor-panel">
            <div className="visor-titulo"><b>{clipSel}</b> <span>{t.toFixed(2)} / {dur.toFixed(2)} s · frame {Math.round(t * 24)} / {Math.round(dur * 24)} (24 fps)</span></div>
            <input type="range" min={0} max={dur} step={1 / 24} value={t} onChange={(e) => { const a = estado.current.accion; estado.current.reproduciendo = false; a.time = +e.target.value; datos.mixer.update(0); forzar((x) => x + 1); }} />
            <div className="visor-botones">
              <button onClick={() => mover(-1)}>◀ anterior</button>
              <button onClick={() => { estado.current.reproduciendo = !estado.current.reproduciendo; forzar((x) => x + 1); }}>{estado.current.reproduciendo ? "❚❚ pausa" : "▶ reproducir"}</button>
              <button onClick={() => mover(1)}>siguiente ▶</button>
              <label>velocidad <input type="range" min={0.1} max={2} step={0.05} defaultValue={1} onChange={(e) => (estado.current.velocidad = +e.target.value)} /></label>
              <label><input type="checkbox" onChange={(e) => (estado.current.verEsqueleto = e.target.checked)} /> esqueleto</label>
              <label><input type="checkbox" checked={estilo} onChange={(e) => setEstilo(e.target.checked)} /> estilo cómic</label>
            </div>
            {analisis && (
              <div className="visor-analisis">
                <b>Impactos estimados</b> (pico de velocidad de manos / armas):{" "}
                {analisis.picos.length ? analisis.picos.map((p) => `${p.hueso} @ ${p.t.toFixed(2)}s (${p.vel.toFixed(1)} m/s)`).join(" · ") : "sin picos"}
                {" · "}deriva raíz: {analisis.deriva.toFixed(2)} m
              </div>
            )}
          </div>
        )}
        {datos && (
          <div className="visor-stats">
            {Object.entries(datos.stats).map(([k, v]) => <div key={k}><b>{v.toLocaleString("es")}</b><span>{k}</span></div>)}
          </div>
        )}
      </main>
    </div>
  );
}
