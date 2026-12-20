import { useEffect, useState } from "react";
import { useHud } from "../store/gameStore.js";
import { ACCIONES, nombreCodigo } from "../datos/controles.js";
import { MenuControles } from "./MenuControles.jsx";
import { guardarConfiguracion } from "../juego/motor/configuracion.js";

function PanelEquipo({ equipo, l, lado }) {
  if (!equipo || !l) return <div className={`panel-equipo ${lado === 1 ? "derecha" : ""}`} />;
  const pct = (l.hp / l.vidaMax) * 100;
  const segmentos = [0, 1, 2, 3];
  return (
    <div className={`panel-equipo ${lado === 1 ? "derecha" : ""}`}>
      <div className="equipo-nombre">{equipo.nombre}<span>{lado === 0 ? "JUGADOR" : "CPU"}</span></div>
      <div className="luchador-nombre">
        <b>{l.nombre}</b><small>{l.arquetipo}</small><strong>{Math.ceil(pct)}%</strong>
      </div>
      <div className="barra-vida">
        <div className="vida-rastro" style={{ width: `${pct}%` }} />
        <div className={`vida-relleno ${pct < 25 ? "critica" : ""}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="barra-guardia"><div style={{ width: `${l.guardia}%` }} /></div>
      <div className="fila-energia">
        <span>ENERGÍA</span>
        <div className={`energia ${l.energia >= 100 ? "lista" : ""}`}>
          {segmentos.map((i) => (
            <div key={i} className="segmento"><div style={{ width: `${Math.max(0, Math.min(1, (l.energia - i * 25) / 25)) * 100}%` }} /></div>
          ))}
        </div>
        <em>{l.energia >= 100 ? "DEFINITIVO" : Math.floor(l.energia)}</em>
      </div>
      {l.combustibleMax > 0 && (
        <div className="fila-energia combustible"><span>PROPULSIÓN</span><div className="barra-combustible"><div style={{ width: `${(l.combustible / l.combustibleMax) * 100}%` }} /></div></div>
      )}
      <div className="slots">
        {equipo.miembros.map((m, i) => (
          <div key={i} className={`slot ${m.activo ? "activo" : ""} ${m.jugable ? "" : "bloqueado"}`} title={m.jugable ? m.nombre : `${m.nombre} · disponible en Fase 3`}>
            <i>{m.nombre.split(/[ -]/).map((p) => p[0]).join("").slice(0, 2)}</i>
            <span>{m.activo ? "EN ARENA" : m.jugable ? "ASIST." : "PRÓX."}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Combo({ combo }) {
  if (!combo || combo.hits < 2 || performance.now() > combo.hasta) return null;
  return (
    <div className={`combo ${combo.lado === 1 ? "derecha" : ""}`} key={combo.hits}>
      <b>{combo.hits}</b><span>HITS</span><small>{combo.dano} DAÑO</small>
    </div>
  );
}

function Depuracion({ yo, intencionIA, rendimiento, rival }) {
  return (
    <aside className="depuracion">
      <div className="titulo">LABORATORIO · TECLA 0</div>
      {[yo, rival].map((l) => l && (
        <div key={l.id} className="dep-bloque">
          <b>{l.nombre}</b> <span>{l.estado} · f{l.f}</span>
          {l.ataque && <div className="fd">{l.ataque.nombre}: startup {l.ataque.startup} · activo {l.ataque.activo} · recovery {l.ataque.recovery} ({l.ataque.duracion}f)</div>}
        </div>
      ))}
      <div className="dep-bloque">IA: <span>{intencionIA}</span></div>
      <div className="dep-bloque">{rendimiento.fps} fps · sim {rendimiento.msSim?.toFixed(2)} ms · {rendimiento.llamadas} draw calls · {(rendimiento.triangulos / 1000).toFixed(0)}k tris</div>
      <div className="leyenda"><i className="verde" /> hurtbox <i className="azul" /> invulnerable <i className="rojo" /> hitbox activa</div>
    </aside>
  );
}

export function HUD({ onReiniciar, juego }) {
  const s = useHud();
  const [verControles, setVerControles] = useState(false);
  const reanudar = () => { setVerControles(false); juego.current.reanudar(); };
  const yo = s.luchadores.find((l) => l.equipo === 0);
  const rival = s.luchadores.find((l) => l.equipo === 1);

  useEffect(() => {
    const enter = (e) => { if (e.code === "Enter" && useHud.getState().fase === "fin") onReiniciar(); };
    window.addEventListener("keydown", enter);
    return () => window.removeEventListener("keydown", enter);
  }, [onReiniciar]);

  return (
    <div className="hud-raiz">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><div><b>MARVEL MULTIVERSE CLASH</b><small>COMBAT PROTOTYPE · BUILD 0.2 · FASE 1</small></div></div>
        <div className="match-tag">AZOTEA · NUEVA YORK <i /></div>
      </header>

      <section className="hud">
        <PanelEquipo equipo={s.equipos[0]} l={yo} lado={0} />
        <div className="versus">VS</div>
        <PanelEquipo equipo={s.equipos[1]} l={rival} lado={1} />
      </section>

      {s.fase === "intro" && <div className="banner-ronda">{s.tFase < 55 ? "RONDA 1" : "¡LISTOS!"}</div>}
      {s.cinematica && <div className="banner-definitivo">{s.cinematica}</div>}
      <div className="avisos">
        {s.avisos.map((a) => <div key={a.id} className={`aviso ${a.tipo} ${a.lado === 1 ? "derecha" : a.lado === 0 ? "izquierda" : ""}`}>{a.texto}</div>)}
      </div>
      <Combo combo={s.combo} />

      {yo && !yo.lockOn && s.fase === "combate" && <div className="mira"><i /><i /><i /><i /></div>}
      {yo && <div className={`lock-tag ${yo.lockOn ? "on" : ""}`}>{yo.lockOn ? "◆ LOCK-ON" : "◇ MIRA LIBRE"} <kbd>{nombreCodigo(s.config?.teclas.lock?.[0] ?? "")}</kbd></div>}
      {!s.punteroBloqueado && !s.pausa && s.fase !== "fin" && <div className="aviso-puntero">HACÉ CLIC PARA CAPTURAR EL RATÓN</div>}

      {s.ayuda && (
        <aside className="controls">
          <div className="controls-title">CONTROLES <span>H oculta · P / Esc pausa · remapeables en pausa</span></div>
          {s.config && ACCIONES.filter((a) => a.grupo !== "Sistema" && !["arriba", "abajo", "izquierda", "derecha"].includes(a.id)).map((a) => (
            <div key={a.id}><kbd>{s.config.teclas[a.id].map(nombreCodigo).join(" / ")}</kbd>{a.etiqueta}</div>
          ))}
          <div><kbd>WASD</kbd>Movimiento 360° relativo a la cámara · <kbd>Ratón</kbd>cámara y mira · <kbd>Rueda</kbd>zoom</div>
        </aside>
      )}
      {s.depuracion && <Depuracion yo={yo} rival={rival} intencionIA={s.intencionIA} rendimiento={s.rendimiento} />}

      {s.pausa && (
        <div className="modal">
          {verControles ? <div className="modal-caja ancha"><MenuControles juego={juego} onCerrar={() => setVerControles(false)} /></div> : (
          <div className="modal-caja">
            <h2>PAUSA</h2>
            <button onClick={reanudar}>REANUDAR</button>
            <button onClick={() => setVerControles(true)}>CONTROLES Y SENSIBILIDAD</button>
            <button onClick={onReiniciar}>REINICIAR COMBATE</button>
            <div className="dificultad">
              <span>TU PERSONAJE</span>
              {["venom", "spiderman", "ironman"].map((id) => (
                <button key={id} className={s.jugador === id ? "sel" : ""} onClick={() => { s.set({ jugador: id, rival: s.rival === id ? (id === "ironman" ? "venom" : "ironman") : s.rival }); onReiniciar(); }}>{id === "venom" ? "VENOM" : id === "spiderman" ? "SPIDER-MAN" : "IRON MAN"}</button>
              ))}
              <span>RIVAL CPU</span>
              {["venom", "spiderman", "ironman"].map((id) => (
                <button key={id} disabled={s.jugador === id} className={s.rival === id ? "sel" : ""} onClick={() => { s.set({ rival: id }); onReiniciar(); }}>{id === "venom" ? "VENOM" : id === "spiderman" ? "SPIDER-MAN" : "IRON MAN"}</button>
              ))}
              <label className="check-estilo"><input type="checkbox" checked={!!s.config?.estiloComic} onChange={(e) => { const c = { ...s.config, estiloComic: e.target.checked }; s.set({ config: c }); guardarConfiguracion(c); }} /> Estilo cómic (cel shading + contorno) en modelos GLB</label>
            </div>
            <div className="dificultad">
              <span>DIFICULTAD CPU</span>
              {["facil", "normal", "dificil"].map((d) => (
                <button key={d} className={s.dificultad === d ? "sel" : ""} onClick={() => { s.set({ dificultad: d }); onReiniciar(); }}>{d === "facil" ? "FÁCIL" : d === "dificil" ? "DIFÍCIL" : "NORMAL"}</button>
              ))}
            </div>
          </div>)}
        </div>
      )}

      {s.fase === "fin" && s.tFase > 70 && (
        <div className="modal">
          <div className={`modal-caja fin ${s.ganador === 0 ? "victoria" : "derrota"}`}>
            <h2>{s.ganador === 0 ? "VICTORIA" : "DERROTA"}</h2>
            <p>{s.ganador === 0 ? `${yo?.nombre} gana el combate` : `${rival?.nombre} gana el combate`}</p>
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

      {!s.pausa && s.fase !== "fin" && <button className="reset-button" onClick={() => { s.set({ pausa: true }); juego.current.entrada?.liberarBloqueo(); }}>PAUSA <kbd>Esc</kbd></button>}
      <footer>ARENA FIGHTER 3D · PROTOTIPO DE MECÁNICAS · 0 = HITBOXES</footer>
    </div>
  );
}
