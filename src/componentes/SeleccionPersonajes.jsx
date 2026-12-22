import { Component, Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useModeloPersonaje, prepararMallas } from "../juego/animaciones/cargadorPersonajes.js";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { ROSTER } from "../datos/personajes/roster.js";
import { useHud } from "../store/gameStore.js";
import "../estilos/seleccion.css";

// Pantalla de selección (0.5). Se construye a partir del ROSTER: añadir un personaje
// (con `seleccion`, `habilidades` y `modelo`) lo muestra aquí sin tocar esta pantalla.
// Solo se cargan los modelos de los dos personajes elegidos (o el previsualizado).

const ORDEN = ["venom", "hulk", "magneto", "spiderman", "ironman", "thor", "human_torch", "black_panther", "wolverine", "doctor_strange", "deadpool", "daredevil", "ultron"];
const TECLA = { L: "IZQ", H: "DER", S: "Q", A: "E", M: "F", U: "R", G: "G" };
const ETIQUETA_STAT = { vida: "VIDA", poder: "PODER", velocidad: "VELOCIDAD", alcance: "ALCANCE", dificultad: "DIFICULTAD" };
const iniciales = (n) => n.split(/[ -]/).filter(Boolean).map((p) => p[0]).join("").slice(0, 2);

const estadoDe = (def) => def.jugable ? "completo" : "biblioteca";

// Modelo animado de vitrina: idle en bucle, escala normalizada por los huesos.
function Vitrina({ url, clip, altura = 1.9, rotacion = 0, lado, ocultar, onEstado }) {
  const gltf = useModeloPersonaje(url);
  const { escena, mixer, k } = useMemo(() => {
    const e = clonarEsqueleto(gltf.scene);
    prepararMallas(e, { ocultar, recibirSombras: false });
    const mixer = new THREE.AnimationMixer(e);
    const c = gltf.animations.find((a) => a.name === clip) ?? gltf.animations.find((a) => /idle/i.test(a.name)) ?? gltf.animations[0];
    if (c) mixer.clipAction(c).play();
    mixer.update(0.01);
    e.updateMatrixWorld(true);
    // Altura por huesos (pelvis/cabeza/pies) para encuadrar cualquier escala de exportación.
    let min = Infinity, max = -Infinity; const v = new THREE.Vector3();
    e.traverse((o) => { if (o.isBone && /^(head|foot|ball)/i.test(o.name)) { o.getWorldPosition(v); min = Math.min(min, v.y); max = Math.max(max, v.y); } });
    const alto = Number.isFinite(max) ? (max - Math.min(min, 0)) * 1.1 : 2;
    return { escena: e, mixer, k: altura / alto };
  }, [gltf, clip, altura, ocultar]);
  useEffect(() => { onEstado({ tipo: "listo", url, clips: gltf.animations.length }); return () => mixer.stopAllAction(); }, [mixer, gltf.animations.length, onEstado, url]);
  useFrame((_, dt) => { mixer.update(Math.min(dt, 0.05)); escena.rotation.y = rotacion + Math.sin(performance.now() / 2600) * 0.35 + (lado ? -0.35 : 0.35); });
  return <primitive object={escena} scale={k} />;
}

class Respaldo extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(error) { this.props.onEstado({ tipo: "error", url: this.props.url, mensaje: error?.message ?? String(error) }); }
  render() { return this.state.fallo ? <mesh position={[0, 1, 0]}><capsuleGeometry args={[0.4, 1.2, 6, 12]} /><meshStandardMaterial color="#444b58" /></mesh> : this.props.children; }
}

function Escenario3D({ def, lado }) {
  const url = def.modelo?.url ?? def.biblioteca;
  const formatoWeb = import.meta.env?.VITE_FORMATO_RECURSOS === "web";
  const [estado, setEstado] = useState(null);
  const estadoVisible = estado?.url === url ? estado : null;
  return (<>
    <Canvas camera={{ position: [0, 1.25, 4.2], fov: 32 }} dpr={[1, 1.5]} shadows gl={{ antialias: true }}
      onCreated={({ gl, camera }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; camera.lookAt(0, 1.0, 0); }}>
      <hemisphereLight args={["#cfe0ff", "#2a2230", 1.1]} />
      <directionalLight position={[2.5, 4, 3]} intensity={2.6} castShadow />
      <directionalLight position={[-3, 2, -2]} intensity={1.4} color={def.seleccion?.color ?? "#9ab"} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[1.6, 48]} /><meshStandardMaterial color="#1b1f27" roughness={0.9} /></mesh>
      <Environment resolution={128} frames={1} environmentIntensity={0.65}>
        <Lightformer intensity={1.8} color="#c8dfff" position={[0, 2, 4]} scale={[4, 3, 1]} />
        <Lightformer intensity={1.2} color="#ffffff" position={[-3, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2, 5, 1]} />
        <Lightformer intensity={0.8} color={def.seleccion?.color ?? "#b5cfff"} position={[0, 3, -3]} rotation={[0, Math.PI, 0]} scale={[3, 3, 1]} />
      </Environment>
      {url && !formatoWeb ? (
        <Respaldo key={url} url={url} onEstado={setEstado}>
          <Suspense fallback={null}>
            <Vitrina url={url} clip={def.modelo?.animaciones?.idle ?? "MMC_idle"} altura={def.apariencia?.altura ?? 1.9} rotacion={def.modelo?.rotacionY ?? 0} lado={lado} ocultar={def.sockets?.ocultarMallas} onEstado={setEstado} />
          </Suspense>
        </Respaldo>
      ) : (
        <mesh position={[0, 1, 0]}><capsuleGeometry args={[0.4, 1.2, 6, 12]} /><meshStandardMaterial color={def.apariencia?.cuerpo ?? "#555"} /></mesh>
      )}
    </Canvas>
    <div className={`estado-modelo ${estadoVisible?.tipo === "error" ? "error" : ""}`} role="status" title={estadoVisible?.mensaje ?? url}>
      {formatoWeb ? "Vista de prueba web" : !url ? "Sin modelo 3D" : estadoVisible?.tipo === "listo" ? `Modelo 3D · ${estadoVisible.clips} animaciones` : estadoVisible?.tipo === "error" ? "Error de carga del modelo (ver consola)" : "Cargando modelo 3D…"}
    </div>
  </>);
}

function Ficha({ def, titulo, lado }) {
  const st = def.seleccion?.estadisticas;
  const estado = estadoDe(def);
  return (
    <section className={`ficha ${lado ? "der" : "izq"}`} style={{ "--acento": def.seleccion?.color ?? "#9fb4d8" }}>
      <header><small>{titulo}</small><h2>{def.nombre}</h2><em>{def.seleccion?.rol ?? def.arquetipo}</em></header>
      <div className="vitrina"><Escenario3D def={def} lado={lado} /></div>
      {estado === "biblioteca" && <p className="nota">Biblioteca de animación preparada (vista previa). Su kit jugable llega en la próxima etapa.</p>}
      {estado === "prototipo" && <p className="nota">Prototipo 0.3 con rig temporal (sin modelo final).</p>}
      {st && (
        <dl className="stats">
          {Object.entries(st).map(([k, v]) => (
            <div key={k}><dt>{ETIQUETA_STAT[k] ?? k}</dt><dd>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= v ? "on" : ""} />)}</dd></div>
          ))}
        </dl>
      )}
      {def.habilidades && (
        <ul className="kit">
          {Object.entries(def.habilidades).map(([b, txt]) => (
            <li key={b}><kbd>{TECLA[b]}</kbd><span><b>{def.ataques?.[def.inicio?.suelo?.[b]]?.nombre ?? ""}</b> {txt}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SeleccionPersonajes() {
  const s = useHud();
  const [lado, setLado] = useState(0);        // 0 = jugador, 1 = CPU
  const [preview, setPreview] = useState(null);
  const lista = ORDEN.map((id) => ROSTER[id]).filter(Boolean);
  const elegir = (def) => {
    if (!def.jugable) { setPreview(def.id); return; }
    setPreview(null);
    s.set(lado === 0 ? { jugador: def.id } : { rival: def.id });
    if (lado === 0) setLado(1);
  };
  const jugador = ROSTER[s.jugador], rival = ROSTER[s.rival];
  const vistaDer = preview ? ROSTER[preview] : rival;
  return (
    <div className="seleccion">
      <h1>MARVEL MULTIVERSE CLASH <small>0.6 · SELECCIÓN DE PERSONAJES</small></h1>
      <div className="seleccion-cuerpo">
        <Ficha def={jugador} titulo="JUGADOR" lado={0} />
        <div className="rejilla-centro">
          <div className="pestanas">
            <button className={lado === 0 ? "sel" : ""} onClick={() => setLado(0)}>ELEGIR JUGADOR</button>
            <button className={lado === 1 ? "sel" : ""} onClick={() => setLado(1)}>ELEGIR RIVAL (CPU)</button>
          </div>
          <div className="rejilla">
            {lista.map((def) => {
              const estado = estadoDe(def);
              return (
                <button key={def.id} className={`celda ${estado} ${s.jugador === def.id ? "j1" : ""} ${s.rival === def.id ? "cpu" : ""} ${preview === def.id ? "prev" : ""}`}
                  style={{ "--acento": def.seleccion?.color ?? "#6b7486" }} onClick={() => elegir(def)} title={def.arquetipo}>
                  <span className="ini">{iniciales(def.nombre)}</span>
                  <span className="nom">{def.nombre}</span>
                  <span className="etq">{estado === "completo" ? "JUGABLE" : estado === "prototipo" ? "PROTOTIPO" : "ANIMACIONES LISTAS"}</span>
                  {s.jugador === def.id && <b className="marca j">J1</b>}
                  {s.rival === def.id && <b className="marca c">CPU</b>}
                </button>
              );
            })}
          </div>
          <div className="opciones-sel">
            <span>DIFICULTAD</span>
            {["facil", "normal", "dificil"].map((d) => (
              <button key={d} className={s.dificultad === d ? "sel" : ""} onClick={() => s.set({ dificultad: d })}>{d === "facil" ? "FÁCIL" : d === "dificil" ? "DIFÍCIL" : "NORMAL"}</button>
            ))}
          </div>
          <button className="combatir" onClick={() => s.set({ pantalla: "combate", pausa: false, avisos: [], combo: null })}>¡COMBATIR!</button>
          <small className="ayuda-sel">Clic: elige para el lado activo · los espejos (mismo personaje) están permitidos</small>
        </div>
        <Ficha def={vistaDer} titulo={preview ? "VISTA PREVIA" : "RIVAL · CPU"} lado={1} />
      </div>
    </div>
  );
}
