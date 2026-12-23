import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ROSTER } from "../datos/personajes/roster.js";
import { iniciarAtaque } from "../juego/personajes/Luchador.js";
import { socketMundo, clipEnFrame } from "../juego/poderes/sockets.js";
import { posSocket } from "../juego/poderes/render/registro.js";
import { useHud } from "../store/gameStore.js";
import "../estilos/lab.css";

// POWER LAB (0.6) — laboratorio de poderes: ejecutar cada habilidad aislada contra un
// rival quieto, móvil o CPU; hitboxes, trayectorias, sockets (simulación vs hueso real),
// cámara lenta, paso a paso, ajuste de parámetros y comparación animación ↔ impacto.
// Se abre con ?lab (o desde la pausa) y usa la misma simulación y render que el combate.

if (typeof window !== "undefined") window.__labIniciar = iniciarAtaque;
const PERSONAJES = Object.values(ROSTER).filter((d) => d.jugable && !d.oculto).map((d) => d.id);

export function PanelLab({ juego }) {
  const [, refrescar] = useState(0);
  const [atk, setAtk] = useState(null);
  const [json, setJson] = useState("");
  const [error, setError] = useState(null);
  const jugador = useHud((s) => s.jugador), rival = useHud((s) => s.rival);
  const J = juego.current;
  const lab = J.lab;
  useEffect(() => { const t = setInterval(() => refrescar((n) => n + 1), 120); return () => clearInterval(t); }, []);
  if (!lab || !J.sim || lab.oculto) return null;
  const sim = J.sim, l = sim.luchador("0:0");
  const def = ROSTER[jugador];
  const ataques = Object.values(def.ataques);
  const cambiar = (k, v) => { lab[k] = v; refrescar((n) => n + 1); };
  const ejecutar = (id) => {
    const yo = sim.luchador("0:0"), obj = sim.luchador("1:0");
    yo.energia = 100; yo.recurso = 100; for (const k in yo.enfriamiento) yo.enfriamiento[k] = 0;
    yo.estado = yo.enSuelo ? "idle" : "caida"; yo.ataque = null;
    if (def.ataques[id].aereo && yo.enSuelo) { yo.pos.y = 2.5; yo.enSuelo = false; yo.estado = "caida"; }
    iniciarAtaque(yo, id, sim, obj);
    lab.ultimo = id; lab.rastros = {};
    setAtk(id); setJson(JSON.stringify(editable(def.ataques[id]), null, 1));
  };
  const aplicarJson = () => {
    try {
      const nuevo = JSON.parse(json);
      aplicar(def.ataques[atk], nuevo);
      setError(null);
    } catch (e) { setError(e.message); }
  };
  const a = l?.estado === "ataque" ? l.ataque : null;
  const ce = a ? clipEnFrame(a, l.f) : null;
  return (
    <aside className="power-lab">
      <h2>POWER LAB · ESTUDIO DE MOVIMIENTOS <small>0.11</small></h2>
      <div className="fila">
        <label>Personaje <select value={jugador} onChange={(e) => useHud.getState().set({ jugador: e.target.value })}>{PERSONAJES.map((p) => <option key={p} value={p}>{ROSTER[p].nombre}</option>)}</select></label>
        <label>Rival <select value={rival} onChange={(e) => useHud.getState().set({ rival: e.target.value })}>{PERSONAJES.map((p) => <option key={p} value={p}>{ROSTER[p].nombre}</option>)}</select></label>
      </div>
      <div className="fila">
        {["quieto", "movil", "cpu"].map((m) => <button key={m} className={lab.rival === m ? "on" : ""} onClick={() => cambiar("rival", m)}>{{ quieto: "Rival quieto", movil: "Rival móvil", cpu: "Rival CPU" }[m]}</button>)}
      </div>
      <div className="fila">
        <label>Velocidad {lab.escala.toFixed(2)}× <input type="range" min="0.05" max="1" step="0.05" value={lab.escala} onChange={(e) => cambiar("escala", Number(e.target.value))} /></label>
        <button onClick={() => cambiar("pausado", !lab.pausado)}>{lab.pausado ? "▶ Reanudar" : "⏸ Pausa"}</button>
        <button disabled={!lab.pausado} onClick={() => { lab.pasos++; }}>+1 frame</button>
        <button onClick={() => { lab.reiniciar?.(); }}>Reubicar</button>
        <button className={lab.camara ? "on" : ""} onClick={() => cambiar("camara", lab.camara ? null : "lateral")}>Cámara lateral</button>
      </div>
      <div className="fila">
        {[["hitboxes", "Hitboxes"], ["sockets", "Sockets"], ["trayectorias", "Trayectorias"]].map(([k, t]) => (
          <label key={k} className="check"><input type="checkbox" checked={!!lab[k]} onChange={(e) => { cambiar(k, e.target.checked); if (k === "hitboxes") J.depuracionLab = e.target.checked; }} /> {t}</label>
        ))}
      </div>
      <div className="fila">
        <label>Filtro <select value={lab.filtro ?? "todos"} onChange={(e) => cambiar("filtro", e.target.value)}>
          {["todos", ...GRUPOS.map((g) => g[0])].map((g) => <option key={g} value={g}>{g === "todos" ? `Todos (${ataques.length})` : `${g} (${ataques.filter((x) => grupoDe(def, x) === g).length})`}</option>)}
        </select></label>
        <label>Combo <input className="combo" placeholder="L L L H  ·  carrera:L  ·  salto L L" value={lab.comboTexto ?? ""} onChange={(e) => cambiar("comboTexto", e.target.value)} /></label>
        <button onClick={() => probarCombo(J, lab.comboTexto ?? "")}>▶ Probar combo</button>
      </div>
      <div className="habilidades">
        {ataques.filter((x) => (lab.filtro ?? "todos") === "todos" || grupoDe(def, x) === lab.filtro).map((x) => (
          <button key={x.id} className={atk === x.id ? "on" : ""} title={`${x.nombre} · ${grupoDe(def, x)}${x.tipoMovimiento ? " · " + x.tipoMovimiento : ""}`} onClick={() => ejecutar(x.id)}>
            <b>{x.id}</b><span>{x.nombre}</span>
          </button>
        ))}
      </div>
      {lab.combo && <div className="estado">combo: {lab.combo.pasos.map((p, i) => <b key={i} style={{ opacity: i < lab.combo.i ? 0.45 : 1 }}>{p} </b>)} · conectados {lab.combo.conectados}</div>}
      <div className="estado">
        {a ? <>
          <div><b>{a.id}</b> · {a.nombre}</div>
          <div>frame <b>{l.f}</b>/{a.duracion} · startup {a.startup} · activos {a.golpes.map((g) => `${g.desde}–${g.hasta}`).join(", ") || "—"}</div>
          <BarraFrames a={a} f={l.f} />
          <div>clip <b>{ce?.clip ?? "—"}</b> @ {ce ? ce.t.toFixed(2) : "—"} s</div>
        </> : <div>Elegí una habilidad. Teclado y ratón siguen activos (WASD, clic, Q/E/F/R…).</div>}
        <div>entidades: {sim.entidades.filter((e) => e.tipo !== "estructura").map((e) => `${e.tipo}:${e.clase}${e.estado ? "/" + e.estado : ""}`).join(" · ") || "ninguna"}</div>
        <div>terreno: {sim.entidades.filter((e) => e.tipo === "estructura").map((e) => `${e.clase} ${Math.max(0, Math.round(e.hp))}/${e.hpMax}`).join(" · ") || "sin estructuras"}
          {" "}<button className="mini" onClick={() => { for (const e of sim.entidades.filter((x) => x.tipo === "estructura")) e.vida = 1; }}>Derrumbar</button></div>
        <div>objetos en movimiento: {sim.objetos.filter((o) => o.estado === "lanzado" || o.estado === "controlado").map((o) => `${o.tipo}/${o.estado}`).join(" · ") || "ninguno"}</div>
        <div>proyectiles: {sim.proyectiles.length} · vida rival {Math.round(sim.luchador("1:0")?.hp ?? 0)} · recurso {Math.round(l?.recurso ?? 0)}</div>
        {lab.desvio != null && <div>desvío socket simulación↔hueso: <b>{lab.desvio.toFixed(3)} m</b></div>}
      </div>
      {atk && <div className="parametros">
        <div className="titulo">Parámetros de {atk} (en memoria)</div>
        <textarea value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} />
        <button onClick={aplicarJson}>Aplicar</button> {error && <span className="error">{error}</span>}
      </div>}
    </aside>
  );
}

// 0.9 · grupos del estudio de movimientos: por contexto de inicio y por tipo.
const GRUPOS = [["cadena"], ["remates"], ["carrera"], ["contraataque"], ["atrás"], ["aéreos"], ["habilidades"], ["otros"]];
function grupoDe(def, a) {
  const I = def.inicio ?? {};
  const en = (ctx) => Object.values(I[ctx] ?? {}).includes(a.id);
  if (en("carrera")) return "carrera";
  if (en("contra")) return "contraataque";
  if (en("atras")) return "atrás";
  if (a.aereo || en("aire") || en("persecucion") || en("descenso") || /^A[LHRP]\d/.test(a.id)) return "aéreos";
  if (/^L\d$/.test(a.id)) return "cadena";
  if (/^LH\d$/.test(a.id)) return "remates";
  if (a.cooldown || a.definitivo || /^(S|A|M|G|H)1/.test(a.id) || a.id === "DEF") return "habilidades";
  return "otros";
}

// Prueba de combos: la secuencia se escribe como botones («L L L H»), con contexto
// opcional («carrera:L», «contra:L», «atras:H») y «salto» para la persecución. Se ejecuta
// por la simulación real (buffer de entrada + cancelaciones), como si se jugara.
function probarCombo(J, texto) {
  const pasos = texto.trim().split(/\s+/).filter(Boolean);
  if (!pasos.length) return;
  J.lab.combo = { pasos, i: 0, espera: 0, conectados: 0 };
}
export function entradaCombo(J, sim, base) {
  const c = J.lab?.combo;
  if (!c) return base;
  const yo = sim.luchador("0:0"), obj = sim.luchador("1:0");
  if (!yo) return base;
  if (c.i >= c.pasos.length) { if (yo.estado !== "ataque") J.lab.combo = null; return base; }
  const e = { ...base };
  const paso = c.pasos[c.i];
  const [ctx, boton] = paso.includes(":") ? paso.split(":") : [null, paso];
  const hacia = () => { const dx = obj.pos.x - yo.pos.x, dz = obj.pos.z - yo.pos.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d }; };
  c.espera++;
  const listo = yo.estado !== "ataque" || (yo.conectado && yo.f >= (yo.ataque?.golpes?.[0]?.hasta ?? 1)) || (yo.ataque && yo.f > yo.ataque.finActivo);
  if (ctx === "carrera" && c.espera < 26) { const h = hacia(); e.mx = h.x; e.mz = h.z; e.correr = true; return e; }
  if (ctx === "atras") { const h = hacia(); e.mx = -h.x; e.mz = -h.z; }
  if (ctx === "contra" && c.espera === 1) { const h = hacia(); e.mx = h.z; e.mz = -h.x; e.esquiva = true; return e; }
  if (ctx === "contra" && c.espera < 12) return e;
  if (!listo && c.espera < 90) return e;
  if (yo.conectado) c.conectados++;
  if (boton === "salto") e.salto = true; else e[boton] = true;
  c.i++; c.espera = 0;
  return e;
}

// Campos ajustables: golpes (daño, radio, empuje, hitstun) y acciones/proyectiles (velocidades, alcances).
function editable(a) {
  const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  return {
    golpes: a.golpes.map((g) => pick(g, ["desde", "hasta", "radio", "dano", "hitstun", "adelante", "alto", "extension"])),
    proyectiles: (a.proyectiles ?? []).map((p) => pick(p, ["frame", "velocidad", "vida", "radio", "guiado", "arco", "inmoviliza"])),
    acciones: (a.acciones ?? []).map((x) => pick(x, ["frame", "vel", "largoMax", "fuerza", "frames", "radio", "radioMax", "largo", "alcance", "vida", "cadencia", "n", "h", "r", "hp", "subir", "adelante", "separacion"])),
  };
}
function aplicar(a, n) {
  n.golpes?.forEach((g, i) => a.golpes[i] && Object.assign(a.golpes[i], g));
  n.proyectiles?.forEach((p, i) => a.proyectiles?.[i] && Object.assign(a.proyectiles[i], p));
  n.acciones?.forEach((x, i) => a.acciones?.[i] && Object.assign(a.acciones[i], x));
}

function BarraFrames({ a, f }) {
  const celdas = [];
  for (let i = 1; i <= a.duracion; i++) {
    const activo = a.golpes.some((g) => i >= g.desde && i <= g.hasta);
    const accion = (a.acciones ?? []).some((x) => x.frame === i) || (a.proyectiles ?? []).some((p) => p.frame === i);
    celdas.push(<i key={i} className={`${activo ? "activo" : ""} ${accion ? "accion" : ""} ${i === f ? "actual" : ""}`} />);
  }
  return <div className="barra-frames">{celdas}</div>;
}

// Ayudas 3D del laboratorio: sockets (rojo = simulación, verde = hueso del modelo) y
// trayectorias de proyectiles y entidades. Se dibujan antes de la etapa de poderes.
export function AyudasLab({ juego }) {
  const grupo = useRef();
  const recursos = useMemo(() => ({
    sim: Array.from({ length: 8 }, () => new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff3030", depthTest: false }))),
    hueso: Array.from({ length: 8 }, () => new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: "#30ff6a", depthTest: false, wireframe: true }))),
    lineas: Array.from({ length: 16 }, () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(240 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#ffe14a", depthTest: false })); l.frustumCulled = false; return l; }),
  }), []);
  useEffect(() => { const g = grupo.current; [...recursos.sim, ...recursos.hueso, ...recursos.lineas].forEach((o) => { o.renderOrder = 30; g.add(o); }); }, [recursos]);
  useFrame(() => {
    const J = juego.current, lab = J.lab, sim = J.sim;
    if (!lab || !sim) return;
    const l = sim.luchador("0:0");
    // Sockets usados por la habilidad en curso (o manos/pecho).
    const usados = new Set(["manoD", "manoI", "pecho"]);
    if (l?.ataque) { for (const g of l.ataque.golpes) { if (g.socket) usados.add(g.socket); if (g.barrido) usados.add(g.barrido); } for (const p of l.ataque.proyectiles ?? []) if (p.socket) usados.add(p.socket); for (const x of l.ataque.acciones ?? []) if (x.socket) usados.add(x.socket); }
    const lista = [...usados].slice(0, 8);
    let desvio = 0, n = 0;
    recursos.sim.forEach((m, i) => {
      const s = lista[i];
      m.visible = recursos.hueso[i].visible = !!(lab.sockets && s && l);
      if (!m.visible) return;
      const p = socketMundo(l, s); m.position.set(p.x, p.y, p.z);
      const h = posSocket(l.id, s, recursos.hueso[i].position);
      if (h) { desvio += h.distanceTo(m.position); n++; } else recursos.hueso[i].visible = false;
    });
    lab.desvio = lab.sockets && n ? desvio / n : null;
    // Trayectorias: `lab.trayectorias` es el interruptor; los puntos se guardan en `lab.rastros`
    // una vez por frame de simulación (también al avanzar de a un frame en pausa).
    lab.rastros ??= {};
    if (lab.trayectorias && sim.frame !== lab.frameRastro) {
      lab.frameRastro = sim.frame;
      for (const p of sim.proyectiles) (lab.rastros[`p${p.id}`] ??= []).push([p.pos.x, p.pos.y, p.pos.z]);
      for (const e of sim.entidades) { const q = e.pos ?? e.punta; if (q) (lab.rastros[`e${e.id}`] ??= []).push([q.x, q.y, q.z]); }
      for (const o of sim.objetos) if (o.estado === "lanzado" || o.estado === "controlado") (lab.rastros[`o${o.id}`] ??= []).push([o.pos.x, o.pos.y, o.pos.z]);
    }
    const claves = Object.keys(lab.rastros).slice(-16);
    recursos.lineas.forEach((ln, i) => {
      const pts = lab.rastros[claves[i]];
      ln.visible = !!(lab.trayectorias && pts && pts.length > 1);
      if (!ln.visible) return;
      const arr = ln.geometry.attributes.position.array, k = Math.min(240, pts.length);
      for (let j = 0; j < k; j++) arr.set(pts[pts.length - k + j], j * 3);
      ln.geometry.setDrawRange(0, k); ln.geometry.attributes.position.needsUpdate = true;
    });
  });
  return <group ref={grupo} />;
}
