import { useEffect, useState } from "react";
import { useHud } from "../store/gameStore.js";
import { ACCIONES, nombreCodigo } from "../datos/controles.js";
import { MenuControles } from "./MenuControles.jsx";
import { guardarConfiguracion } from "../juego/motor/configuracion.js";
import { FPS } from "../juego/motor/constantes.js";
import "../estilos/hud.css";

const iniciales = (n) => n.split(/[ -]/).filter(Boolean).map((p) => p[0]).join("").slice(0, 2);
const CORTOS = { Mouse0: "IZQ", Mouse1: "RUEDA", Mouse2: "DER", Mouse3: "◀", Mouse4: "▶", ShiftLeft: "⇧", ControlLeft: "CTRL", Space: "ESP" };
const tecla = (config, accion) => { const c = config?.teclas[accion]?.[0]; return c ? CORTOS[c] ?? nombreCodigo(c) : "—"; };

// Iconos originales y simples por tipo de acción (no reproducen ningún logotipo).
const ICONOS = {
  L: <path d="M6 18 L12 6 L18 18 M8.5 13 H15.5" />,
  H: <path d="M5 16 L12 5 L19 16 L12 12 Z" />,
  S: <path d="M4 12 H16 M12 7 L17 12 L12 17" />,
  A: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.5" /></>,
  M: <path d="M5 17 C8 6, 16 6, 19 17 M14 7 L19 6 L18 11" />,
  U: <path d="M12 3 L14.5 9.5 L21 10 L16 14.5 L17.5 21 L12 17.5 L6.5 21 L8 14.5 L3 10 L9.5 9.5 Z" />,
  G: <path d="M7 19 V10 a2 2 0 0 1 4 0 V7 a2 2 0 0 1 4 0 v3 a2 2 0 0 1 4 0 v5 c0 3-2 5-5 5 h-3 c-2 0-3-1-4-2 L4 14 a1.5 1.5 0 0 1 2.5-1.6 Z" />,
};
const ACCION_BOTON = { L: "L", H: "H", S: "S", A: "A", M: "M", U: "U", G: "G" };
const RECURSOS = { biomasa: { nombre: "BIOMASA", clase: "biomasa" }, furia: { nombre: "FURIA GAMMA", clase: "furia" }, magnetismo: { nombre: "MAGNETISMO", clase: "magnetismo" } };

function Lado({ equipo, l, lado, config }) {
  if (!equipo || !l) return null;
  const pct = Math.max(0, (l.hp / l.vidaMax) * 100);
  return (
    <div className={`lado ${lado ? "der" : "izq"}`}>
      <div className="retrato"><span>{iniciales(l.nombre)}</span></div>
      <div className="lado-info">
        <div className="lado-nombre"><b>{l.nombre}</b><small>{Math.ceil(pct)}%</small></div>
        <div className="vida">{l.vidaRecuperable > 0 && <i className="recuperable" style={{ width: `${Math.min(100, pct + (l.vidaRecuperable / l.vidaMax) * 100)}%` }} />}<i className="rastro" style={{ width: `${pct}%` }} /><i className={`relleno ${pct < 25 ? "critica" : ""}`} style={{ width: `${pct}%` }} /></div>
        <div className="guardia"><i style={{ width: `${l.guardia}%` }} /></div>
        <div className="pips">
          {equipo.miembros.map((m, i) => (
            <div key={i} className={`pip ${m.activo ? "activo" : ""} ${m.jugable ? "" : "bloq"} ${m.hp <= 0 && m.jugable ? "caido" : ""}`} title={m.jugable ? m.nombre : `${m.nombre} · próximamente`}>
              {lado === 0 && <kbd>{tecla(config, `relevo${i + 1}`)}</kbd>}
              <span>{iniciales(m.nombre)}</span>
              {m.jugable && <i style={{ width: `${(m.hp / m.vidaMax) * 100}%` }} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Habilidades({ l, config, equipo }) {
  if (!l) return null;
  return (
    <div className="habilidades">
      <div className="asistencias">
        {[1, 2].map((n) => {
          const m = equipo?.miembros.find((x) => x.asistencia === n - 1);
          const cd = m?.enfriamientoAsistencia ?? 0;
          return (
            <div key={n} className={`asis ${!m || cd > 0 ? "off" : ""}`}>
              <kbd>{tecla(config, `asistencia${n}`)}</kbd>
              <span>{m ? iniciales(m.nombre) : "—"}</span>
              {cd > 0 && <em>{Math.ceil(cd / FPS)}</em>}
            </div>
          );
        })}
      </div>
      {l.habilidades.map((h) => {
        const cd = l.enfriamiento[h.boton] ?? 0;
        const sinEnergia = h.costo > l.energia || (h.costoRecurso > 0 && (l.recurso?.valor ?? 0) < h.costoRecurso);
        const frac = h.cooldown ? cd / h.cooldown : 0;
        const listo = h.boton === "U" && l.energia >= 100;
        return (
          <div key={h.boton} className={`hab ${cd > 0 || sinEnergia ? "off" : ""} ${listo ? "listo" : ""} ${h.boton === "U" ? "def" : ""}`} title={`${h.nombre}${h.descripcion ? " — " + h.descripcion : ""}`}>
            <svg viewBox="0 0 24 24">{ICONOS[h.boton]}</svg>
            {cd > 0 && <div className="cd" style={{ background: `conic-gradient(#000a ${frac * 360}deg, transparent 0)` }}><b>{(cd / FPS).toFixed(cd < 60 ? 1 : 0)}</b></div>}
            <kbd>{tecla(config, ACCION_BOTON[h.boton])}</kbd>
            {h.costo > 0 && <small>{h.costo}</small>}
            {h.costoRecurso > 0 && <small className={`rec ${l.recurso?.tipo ?? ""}`}>{h.costoRecurso}</small>}
          </div>
        );
      })}
    </div>
  );
}

function Recursos({ l }) {
  if (!l) return null;
  const seg = [0, 1, 2, 3];
  return (
    <div className="recursos">
      <div className={`definitivo ${l.energia >= 100 ? "listo" : ""}`}>
        {seg.map((i) => <i key={i}><b style={{ width: `${Math.max(0, Math.min(1, (l.energia - i * 25) / 25)) * 100}%` }} /></i>)}
        <span>{l.energia >= 100 ? "DEFINITIVO LISTO" : `${Math.floor(l.energia)}`}</span>
      </div>
      {l.recurso && (
        <div className={`recurso-propio ${RECURSOS[l.recurso.tipo]?.clase ?? ""} ${l.efectos?.furiaGamma > 0 || l.efectos?.coraza > 0 ? "activo" : ""}`}>
          <span>{RECURSOS[l.recurso.tipo]?.nombre}{l.polaridad ? ` · ${l.polaridad === "atraer" ? "ATRACCIÓN" : "REPULSIÓN"}` : ""}</span>
          <i><b style={{ width: `${l.recurso.valor}%` }} /></i>
        </div>
      )}
      {l.combustibleMax > 0 && (
        <div className="recurso-propio"><span>{l.recurso?.tipo === "magnetismo" ? "LEVITACIÓN" : "PROPULSIÓN"}</span><i><b style={{ width: `${(l.combustible / l.combustibleMax) * 100}%` }} /></i></div>
      )}
    </div>
  );
}

function Depuracion({ yo, rival, intencionIA, rendimiento: r }) {
  return (
    <aside className="lab">
      <div className="titulo">LABORATORIO · 0</div>
      {[yo, rival].map((l) => l && (
        <div key={l.id}><b>{l.nombre}</b> {l.estado} · f{l.f}
          {l.ataque && <div className="fd">{l.ataque.nombre}: {l.ataque.startup}/{l.ataque.activo}/{l.ataque.recovery} ({l.ataque.duracion}f)</div>}
        </div>
      ))}
      <div>IA: {intencionIA}</div>
      <div>{r.fps} fps · frame {r.msFrame?.toFixed(1)} ms · sim {r.msSim?.toFixed(2)} ms</div>
      <div>{r.llamadas} draw calls · {(r.triangulos / 1000).toFixed(0)}k tris · {r.geometrias} geo · {r.texturas} tex{r.memoriaMB ? ` · ${r.memoriaMB} MB JS` : ""}</div>
      <div className="leyenda"><i className="verde" /> hurtbox <i className="azul" /> invulnerable <i className="rojo" /> hitbox</div>
    </aside>
  );
}

export function HUD({ onReiniciar, juego }) {
  const s = useHud();
  const [panel, setPanel] = useState(null); // null | "controles"
  const yo = s.luchadores.find((l) => l.equipo === 0);
  const rival = s.luchadores.find((l) => l.equipo === 1);
  const config = s.config;
  const reanudar = () => { setPanel(null); juego.current.reanudar(); };
  const cambiar = (parcial) => { const c = { ...config, ...parcial }; s.set({ config: c }); guardarConfiguracion(c); juego.current.entrada?.setConfig(c); };

  useEffect(() => {
    const enter = (e) => { if (e.code === "Enter" && useHud.getState().fase === "fin") onReiniciar(); };
    window.addEventListener("keydown", enter);
    return () => window.removeEventListener("keydown", enter);
  }, [onReiniciar]);

  const segundos = Math.ceil((s.reloj ?? 0) / FPS);
  return (
    <div className="hud-raiz" style={{ "--escala": config?.escalaHUD ?? 1, "--opacidad": config?.opacidadHUD ?? 1 }}>
      <div className="hud-capa">
        <Lado equipo={s.equipos[0]} l={yo} lado={0} config={config} />
        <div className="reloj"><b className={segundos <= 10 ? "urgente" : ""}>{segundos}</b><span>RONDA {s.ronda}</span></div>
        <Lado equipo={s.equipos[1]} l={rival} lado={1} config={config} />
        <Recursos l={yo} />
        <Habilidades l={yo} config={config} equipo={s.equipos[0]} />
        {s.combo && s.combo.hits >= 2 && performance.now() < s.combo.hasta && (
          <div className={`combo ${s.combo.lado === 1 ? "der" : ""}`} key={s.combo.hits}><b>{s.combo.hits}</b><span>HITS · {s.combo.dano}</span></div>
        )}
        <div className="avisos">{s.avisos.map((a) => <div key={a.id} className={`aviso ${a.tipo}`}>{a.texto}</div>)}</div>
        {yo && <div className={`lock-tag ${yo.lockOn ? "on" : ""}`}>{yo.lockOn ? "◆ LOCK-ON" : "◇ MIRA LIBRE"}</div>}
      </div>

      {yo && !yo.lockOn && s.fase === "combate" && <div className="mira"><i /><i /><i /><i /></div>}
      {s.fase === "intro" && <div className="banner-ronda">{s.tFase < 55 ? `RONDA ${s.ronda}` : "¡LISTOS!"}</div>}
      {s.cinematica && <div className="banner-definitivo">{s.cinematica}</div>}
      {!s.punteroBloqueado && !s.pausa && s.fase !== "fin" && <div className="aviso-puntero">CLIC PARA CAPTURAR EL RATÓN</div>}
      {s.benchmark === "midiendo" && <div className="aviso-puntero">MIDIENDO RENDIMIENTO… (10 s, seguí jugando)</div>}

      {s.ayuda && config && (
        <aside className="controles-panel">
          <div className="titulo">CONTROLES <span>H oculta · remapeables en pausa</span></div>
          <div><kbd>WASD</kbd> mover (relativo a la cámara) · <kbd>Ratón</kbd> cámara y mira · <kbd>Rueda</kbd> zoom</div>
          {ACCIONES.filter((a) => !["arriba", "abajo", "izquierda", "derecha"].includes(a.id) && !a.id.startsWith("relevo")).map((a) => (
            <div key={a.id}><kbd>{config.teclas[a.id].map(nombreCodigo).join(" / ")}</kbd>{a.etiqueta}</div>
          ))}
          <div><kbd>1 2 3 4</kbd>Relevo directo de integrante</div>
        </aside>
      )}
      {s.depuracion && <Depuracion yo={yo} rival={rival} intencionIA={s.intencionIA} rendimiento={s.rendimiento} />}

      {s.pausa && (
        <div className="modal">
          {panel === "controles" ? <div className="modal-caja ancha"><MenuControles juego={juego} onCerrar={() => setPanel(null)} /></div> : (
            <div className="modal-caja">
              <h2>PAUSA</h2>
              <button onClick={reanudar}>REANUDAR</button>
              <button onClick={() => setPanel("controles")}>CONTROLES Y CÁMARA</button>
              <button onClick={onReiniciar}>REINICIAR COMBATE</button>
              <button onClick={() => { juego.current.benchmark = { inicio: performance.now() + 1500, muestras: [], llamadas: 0, triangulos: 0 }; s.set({ benchmark: "midiendo" }); reanudar(); }}>MEDIR RENDIMIENTO (10 s)</button>
              {s.benchmark && s.benchmark !== "midiendo" && (
                <div className="bench">
                  <b>{s.benchmark.fps} FPS</b> promedio · 1% bajo {s.benchmark.fpsBajo1} · {s.benchmark.msPromedio} ms/cuadro<br />
                  {s.benchmark.resolucion} (×{s.benchmark.pixelRatio}) · {s.benchmark.llamadas} draw calls · {(s.benchmark.triangulos / 1000).toFixed(0)}k tris · {s.benchmark.texturasGPU} texturas · JS {s.benchmark.memoriaJS}<br />
                  <small>{s.benchmark.gpu}</small>
                </div>
              )}
              <div className="opciones">
                <span>PERSONAJES</span>
                <button onClick={() => { juego.current.entrada?.liberarBloqueo(); s.set({ pantalla: "seleccion", pausa: false }); }}>CAMBIAR PERSONAJES</button>
                <span>DIFICULTAD CPU</span>
                {["facil", "normal", "dificil"].map((d) => (
                  <button key={d} className={s.dificultad === d ? "sel" : ""} onClick={() => { s.set({ dificultad: d }); onReiniciar(); }}>{d === "facil" ? "FÁCIL" : d === "dificil" ? "DIFÍCIL" : "NORMAL"}</button>
                ))}
                <span>CALIDAD GRÁFICA</span>
                {["baja", "media", "alta"].map((c) => (
                  <button key={c} className={config?.calidad === c ? "sel" : ""} onClick={() => cambiar({ calidad: c })}>{c.toUpperCase()}</button>
                ))}
              </div>
              <div className="deslizadores">
                <label>Escala del HUD <b>{(config?.escalaHUD ?? 1).toFixed(2)}</b><input type="range" min="0.7" max="1.3" step="0.05" value={config?.escalaHUD ?? 1} onChange={(e) => cambiar({ escalaHUD: +e.target.value })} /></label>
                <label>Vibración de cámara <b>{Math.round((config?.vibracionCamara ?? 1) * 100)}%</b><input type="range" min="0" max="1.5" step="0.1" value={config?.vibracionCamara ?? 1} onChange={(e) => cambiar({ vibracionCamara: +e.target.value })} /></label>
                <label>Pausa de impacto (hitstop) <b>{Math.round((config?.pausaImpacto ?? 1) * 100)}%</b><input type="range" min="0" max="1.5" step="0.25" value={config?.pausaImpacto ?? 1} onChange={(e) => cambiar({ pausaImpacto: +e.target.value })} /></label>
                <label>Opacidad del HUD <b>{Math.round((config?.opacidadHUD ?? 1) * 100)}%</b><input type="range" min="0.4" max="1" step="0.05" value={config?.opacidadHUD ?? 1} onChange={(e) => cambiar({ opacidadHUD: +e.target.value })} /></label>
                <label className="check"><input type="checkbox" checked={!!config?.estiloComic} onChange={(e) => cambiar({ estiloComic: e.target.checked })} /> Estilo cómic en personajes (cel shading + contorno)</label>
              </div>
            </div>
          )}
        </div>
      )}

      {s.fase === "fin" && s.tFase > 70 && (
        <div className="modal">
          <div className={`modal-caja fin ${s.ganador === 0 ? "victoria" : "derrota"}`}>
            <h2>{s.ganador === 0 ? "VICTORIA" : "DERROTA"}</h2>
            {yo && (
              <div className="stats">
                <div><b>{yo.estadisticas.golpes}</b><span>golpes</span></div>
                <div><b>{yo.estadisticas.mejorCombo}</b><span>mejor combo</span></div>
                <div><b>{yo.estadisticas.bloqueos}</b><span>bloqueos</span></div>
                <div><b>{yo.estadisticas.parries}</b><span>contraataques</span></div>
              </div>
            )}
            <button onClick={onReiniciar}>REVANCHA <kbd>Enter</kbd></button>
          </div>
        </div>
      )}
    </div>
  );
}
