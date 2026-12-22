import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import { useModeloPersonaje, prepararMallas } from "../juego/animaciones/cargadorPersonajes.js";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { analizarImpactos } from "../juego/animaciones/analisisImpactos.js";

// ANIMATION STUDIO (0.5) — herramienta de desarrollo para las bibliotecas de los 13.
// Elegir personaje, ver todas sus animaciones (ranuras universales, exclusivas y clips
// originales), reproducir/pausar/repetir, velocidad, cuadro a cuadro, esqueleto,
// comparar dos clips o dos personajes, probar transiciones con fundido, detectar
// deformaciones, ver animaciones faltantes y marcar el fotograma de impacto.

const PERSONAJES = [
  ["venom", "VENOM", "./modelos/venom-completo.glb"], ["hulk", "HULK", "./modelos/hulk-completo.glb"], ["magneto", "MAGNETO", "./modelos/magneto-completo.glb"],
  ...["thor", "human_torch", "black_panther", "wolverine", "iron_man", "spider_man", "doctor_strange", "deadpool", "daredevil", "ultron"]
    .map((id) => [id, id.replace("_", " ").toUpperCase(), `./modelos/roster/${id}.glb`]),
];
const FPS = 30;
const CLAVE_IMPACTOS = "mmc.studio.impactos.v1";

function useModelo(url) {
  const gltf = useModeloPersonaje(url);
  return useMemo(() => {
    const escena = clonarEsqueleto(gltf.scene);
    prepararMallas(escena);
    const mixer = new THREE.AnimationMixer(escena);
    const huesos = []; escena.traverse((o) => o.isBone && huesos.push(o));
    // Escala normalizada a 1,9 m (cada exportación usa unidades distintas).
    const c0 = gltf.animations.find((a) => /idle/i.test(a.name)) ?? gltf.animations[0];
    if (c0) { mixer.clipAction(c0).play(); mixer.update(0); }
    escena.updateMatrixWorld(true);
    let min = Infinity, max = -Infinity; const v = new THREE.Vector3();
    for (const b of huesos) if (/^(head|foot|ball)/i.test(b.name)) { b.getWorldPosition(v); min = Math.min(min, v.y); max = Math.max(max, v.y); }
    const escala = Number.isFinite(max) ? 1.9 / ((max - Math.min(min, 0)) * 1.1) : 1;
    mixer.stopAllAction();
    return { escena, mixer, clips: gltf.animations, huesos, escala, esqueleto: new THREE.SkeletonHelper(escena) };
  }, [gltf]);
}

function Actor({ url, x = 0, ctl, onListo }) {
  const m = useModelo(url);
  useEffect(() => { onListo?.(m); }, [m, onListo]);
  useFrame((_, dt) => {
    const c = ctl.current;
    m.mixer.update(c.reproduciendo ? dt * c.velocidad : 0);
    m.esqueleto.visible = c.esqueleto;
  });
  return (<group position={[x, 0, 0]}><primitive object={m.escena} scale={m.escala} /><primitive object={m.esqueleto} /></group>);
}

// Deformaciones: estiramiento de huesos respecto del primer frame del clip de reposo,
// pelvis bajo el suelo y valores no finitos.
function analizarDeformaciones(m, clip) {
  const mixer = new THREE.AnimationMixer(m.escena);
  const a = mixer.clipAction(clip); a.play();
  const largo = (b) => b.parent?.isBone ? b.getWorldPosition(new THREE.Vector3()).distanceTo(b.parent.getWorldPosition(new THREE.Vector3())) : 0;
  mixer.setTime(0); m.escena.updateMatrixWorld(true);
  const ref = new Map(m.huesos.map((b) => [b, largo(b)]));
  const problemas = new Map();
  for (let t = 0; t <= clip.duration; t += 1 / 15) {
    mixer.setTime(t); m.escena.updateMatrixWorld(true);
    for (const b of m.huesos) {
      const l0 = ref.get(b); if (l0 < 1e-4) continue;
      const k = largo(b) / l0;
      if (!Number.isFinite(k) || Math.abs(k - 1) > 0.15) problemas.set(b.name, Math.max(problemas.get(b.name) ?? 0, Math.abs(k - 1)));
    }
    const p = m.huesos.find((b) => /^pelvis/i.test(b.name));
    if (p && p.getWorldPosition(new THREE.Vector3()).y < -0.05) problemas.set("pelvis bajo el suelo", t);
  }
  mixer.stopAllAction(); a.stop();
  return [...problemas.entries()].slice(0, 12);
}

export function AnimationStudio() {
  const P = new URLSearchParams(location.search);
  const [idA, setIdA] = useState(P.get("personaje") ?? "venom");
  const [idB, setIdB] = useState(null);
  const [manifiesto, setManifiesto] = useState(null);
  const [mA, setMA] = useState(null), [mB, setMB] = useState(null);
  const [clipA, setClipA] = useState(null), [clipB, setClipB] = useState(null);
  const [filtro, setFiltro] = useState("");
  const [t, setT] = useState(0);
  const [, refrescar] = useState(0);
  const [fundido, setFundido] = useState(0.25);
  const [def, setDef] = useState(null), [impactos, setImpactos] = useState(null);
  const [marcas, setMarcas] = useState(() => { try { return JSON.parse(localStorage.getItem(CLAVE_IMPACTOS) ?? "{}"); } catch { return {}; } });
  const ctl = useRef({ reproduciendo: true, velocidad: 1, esqueleto: false, bucle: true });
  const accA = useRef(null), accB = useRef(null);
  const urlA = PERSONAJES.find((p) => p[0] === idA)[2];
  const urlB = idB ? PERSONAJES.find((p) => p[0] === idB)[2] : null;

  useEffect(() => { fetch(`./animaciones/${idA}.json`).then((r) => r.json()).then(setManifiesto).catch(() => setManifiesto(null)); setClipA(null); setMA(null); }, [idA]);

  const tocar = (m, nombre, ref, { fundir = 0 } = {}) => {
    const clip = m?.clips.find((c) => c.name === nombre); if (!clip) return;
    const a = m.mixer.clipAction(clip);
    a.reset(); a.setLoop(ctl.current.bucle ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (fundir > 0 && ref.current && ref.current !== a) ref.current.crossFadeTo(a, fundir, false);
    else if (ref.current && ref.current !== a) ref.current.stop();
    ref.current = a;
  };
  const elegirA = (n) => { setClipA(n); tocar(mA, n, accA); setDef(null); const c = mA?.clips.find((x) => x.name === n); setImpactos(c ? analizarImpactos(mA.escena, c) : null); };
  const elegirB = (n) => { setClipB(n); tocar(mB ?? mA, n, accB); };
  const alListoB = useCallback((m) => { setMB(m); if (clipB) tocar(m, clipB, accB); }, [clipB]);
  useEffect(() => { if (mA && !clipA) elegirA(mA.clips.find((c) => /idle/i.test(c.name))?.name ?? mA.clips[0]?.name); }, [mA]);
  useEffect(() => { const id = setInterval(() => accA.current && setT(accA.current.time), 60); return () => clearInterval(id); }, []);
  useEffect(() => { window.__studio = { mA, mB, elegirA, elegirB, ctl: ctl.current, manifiesto, analizarDeformaciones }; });

  const durA = mA?.clips.find((c) => c.name === clipA)?.duration ?? 0;
  const paso = (d) => { const a = accA.current; if (!a) return; ctl.current.reproduciendo = false; a.time = Math.max(0, Math.min(durA, a.time + d / FPS)); mA.mixer.update(0); if (accB.current) { accB.current.time = Math.min(accB.current.getClip().duration, a.time); (mB ?? mA).mixer.update(0); } refrescar((x) => x + 1); };

  // Agrupación: ranuras universales / exclusivas (manifiesto) y resto de clips del modelo.
  const ranuras = manifiesto?.ranuras ?? {};
  const porClip = new Map(Object.entries(ranuras).map(([r, v]) => [v.clip, { ranura: r, ...v }]));
  const universales = new Set(["idle", "idleCombate", "giro_L", "giro_R", "saltoInicio", "saltoAire", "caida", "aterrizaje", "dash", "esquiva_L", "esquiva_R", "esquiva_F", "esquiva_B", "bloqueo", "contraataque", "golpeLigero", "golpeFuerte", "lanzado", "derribo", "recuperacion", "ko", "victoria", "derrota", "entrada", "asistencia", "relevo"]);
  const esUniversal = (r) => universales.has(r) || /^(caminar|correr)_/.test(r);
  const f = filtro.toLowerCase();
  const grupoU = Object.entries(ranuras).filter(([r, v]) => esUniversal(r) && (r + v.clip).toLowerCase().includes(f));
  const grupoE = Object.entries(ranuras).filter(([r, v]) => !esUniversal(r) && (r + v.clip).toLowerCase().includes(f));
  const resto = (mA?.clips ?? []).filter((c) => !porClip.has(c.name) && c.name.toLowerCase().includes(f));
  const info = porClip.get(clipA);
  const marcasClip = marcas[idA]?.[clipA] ?? [];
  const marcar = () => {
    const nuevo = { ...marcas, [idA]: { ...(marcas[idA] ?? {}), [clipA]: [...marcasClip, +t.toFixed(3)].sort((a, b) => a - b) } };
    setMarcas(nuevo); localStorage.setItem(CLAVE_IMPACTOS, JSON.stringify(nuevo));
  };
  const exportar = () => {
    const blob = new Blob([JSON.stringify(marcas, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "impactos-studio.json"; a.click();
  };
  const fila = (r, v) => (
    <button key={r} className={`${v.clip === clipA ? "sel" : ""} t-${v.tipo}`} onClick={() => elegirA(v.clip)} onContextMenu={(e) => { e.preventDefault(); elegirB(v.clip); }} title="Clic: A · clic derecho: B">
      <b>{r}</b><em>{v.tipo}</em>
    </button>
  );

  return (
    <div className="studio">
      <aside className="studio-lista">
        <h1>ANIMATION STUDIO</h1>
        <select value={idA} onChange={(e) => setIdA(e.target.value)}>{PERSONAJES.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
        <input placeholder="Buscar ranura o clip…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        {manifiesto && (
          <div className="resumen">
            {Object.keys(ranuras).length} ranuras · {mA?.clips.length ?? "…"} clips en el modelo
            {manifiesto.faltantes?.length ? <div className="falta">Faltan: {manifiesto.faltantes.join(", ")}</div> : <div className="ok">Ninguna ranura universal faltante</div>}
          </div>
        )}
        <details open><summary>Universales <span>{grupoU.length}</span></summary>{grupoU.map(([r, v]) => fila(r, v))}</details>
        <details open><summary>Exclusivas <span>{grupoE.length}</span></summary>{grupoE.map(([r, v]) => fila(r, v))}</details>
        <details><summary>Otros clips del modelo <span>{resto.length}</span></summary>
          {resto.map((c) => <button key={c.name} className={c.name === clipA ? "sel" : ""} onClick={() => elegirA(c.name)} onContextMenu={(e) => { e.preventDefault(); elegirB(c.name); }}>{c.name}<em>{c.duration.toFixed(2)}s</em></button>)}
        </details>
      </aside>
      <main className="studio-escena">
        <Canvas shadows camera={{ position: [0.8, 1.6, 4.6], fov: 40 }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}>
          <color attach="background" args={["#141a26"]} />
          <hemisphereLight args={["#c9d8ff", "#3a2a2a", 1.0]} />
          <directionalLight position={[3, 6, 4]} intensity={2.4} castShadow />
          <directionalLight position={[-4, 3, -3]} intensity={1.0} color="#8fb0ff" />
          <Grid args={[20, 20]} cellColor="#2a3448" sectionColor="#3e5072" fadeDistance={25} infiniteGrid />
          <Suspense fallback={null}><Actor key={urlA} url={urlA} x={idB || clipB ? -0.9 : 0} ctl={ctl} onListo={setMA} /></Suspense>
          {(urlB || clipB) && <Suspense fallback={null}><Actor key={`b-${urlB ?? urlA}`} url={urlB ?? urlA} x={0.9} ctl={ctl} onListo={alListoB} /></Suspense>}
          <OrbitControls target={[0, 1.0, 0]} makeDefault />
        </Canvas>
        {!mA && <div className="studio-cargando">Cargando {idA}…</div>}
        {mA && (
          <div className="studio-panel">
            <div className="titulo"><b>A: {clipA}</b>{clipB && <b> · B: {clipB}</b>} <span>{t.toFixed(3)} / {durA.toFixed(2)} s · frame {Math.round(t * FPS)} / {Math.round(durA * FPS)} ({FPS} fps)</span></div>
            {info && <div className="meta">ranura <b>{info.ranura}</b> · {info.tipo} · fuente: {info.fuente} · licencia: {info.licencia}</div>}
            <input type="range" min={0} max={durA} step={1 / FPS} value={t} onChange={(e) => { const a = accA.current; ctl.current.reproduciendo = false; a.time = +e.target.value; mA.mixer.update(0); refrescar((x) => x + 1); }} />
            <div className="botones">
              <button onClick={() => paso(-1)}>◀ frame</button>
              <button onClick={() => { ctl.current.reproduciendo = !ctl.current.reproduciendo; refrescar((x) => x + 1); }}>{ctl.current.reproduciendo ? "❚❚ pausa" : "▶ reproducir"}</button>
              <button onClick={() => paso(1)}>frame ▶</button>
              <button onClick={() => { ctl.current.bucle = !ctl.current.bucle; elegirA(clipA); refrescar((x) => x + 1); }}>{ctl.current.bucle ? "⟳ repetir: sí" : "⟳ repetir: no"}</button>
              <label>velocidad <input type="range" min={0.05} max={2} step={0.05} defaultValue={1} onChange={(e) => (ctl.current.velocidad = +e.target.value)} /></label>
              <label><input type="checkbox" onChange={(e) => (ctl.current.esqueleto = e.target.checked)} /> esqueleto</label>
            </div>
            <div className="botones">
              <span>Comparar con</span>
              <select value={idB ?? ""} onChange={(e) => { setIdB(e.target.value || null); setMB(null); }}>
                <option value="">(mismo personaje)</option>{PERSONAJES.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
              </select>
              <small>clic derecho en la lista: clip B</small>
              <span>Transición A→B</span>
              <input type="number" min={0} max={2} step={0.05} value={fundido} onChange={(e) => setFundido(+e.target.value)} />s
              <button disabled={!clipB} onClick={() => tocar(mA, clipB, accA, { fundir: fundido })}>probar fundido</button>
            </div>
            <div className="botones">
              <button onClick={marcar}>◆ marcar impacto en {t.toFixed(3)} s</button>
              <span>marcas: {marcasClip.join(", ") || "—"}</span>
              <button onClick={exportar}>exportar marcas (JSON)</button>
              <button onClick={() => setDef(analizarDeformaciones(mA, mA.clips.find((c) => c.name === clipA)))}>detectar deformaciones</button>
            </div>
            {impactos && <div className="meta">Impactos estimados: {impactos.picos.length ? impactos.picos.map((p) => `${p.hueso} @ ${p.t.toFixed(2)}s`).join(" · ") : "sin picos"}</div>}
            {def && <div className={def.length ? "falta" : "ok"}>{def.length ? `Posibles deformaciones: ${def.map(([n, v]) => `${n} (${typeof v === "number" ? (v * 100).toFixed(0) + "%" : v})`).join(", ")}` : "Sin deformaciones detectadas (huesos ±15 %, pelvis sobre el suelo)"}</div>}
          </div>
        )}
      </main>
    </div>
  );
}
