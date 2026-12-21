import { useState } from "react";
import { useHud } from "../store/gameStore.js";
import { ACCIONES, CONFIG_POR_DEFECTO, nombreCodigo } from "../datos/controles.js";
import { guardarConfiguracion, reasignar } from "../juego/motor/configuracion.js";

// Remapeo de controles (teclado y ratón, 2 ranuras por acción) y sensibilidad.
export function MenuControles({ juego, onCerrar }) {
  const config = useHud((s) => s.config);
  const [esperando, setEsperando] = useState(null); // { accion, ranura }

  const aplicar = (nueva) => {
    useHud.getState().set({ config: nueva });
    guardarConfiguracion(nueva);
    juego.current.entrada?.setConfig(nueva);
  };

  const capturar = (accion, ranura) => {
    setEsperando({ accion, ranura });
    juego.current.entrada?.capturar((codigo) => {
      setEsperando(null);
      if (codigo === "Escape") return;
      aplicar(reasignar(useHud.getState().config, accion, codigo, ranura));
    });
  };

  const grupos = [...new Set(ACCIONES.map((a) => a.grupo))];
  return (
    <div className="menu-controles">
      <div className="mc-cabecera">
        <h3>CONTROLES</h3>
        <button onClick={() => aplicar(structuredClone(CONFIG_POR_DEFECTO))}>RESTABLECER</button>
        <button onClick={onCerrar}>VOLVER</button>
      </div>
      <div className="mc-sliders">
        <label>Sensibilidad horizontal <b>{config.sensibilidadX.toFixed(2)}</b>
          <input type="range" min="0.2" max="3" step="0.05" value={config.sensibilidadX} onChange={(e) => aplicar({ ...config, sensibilidadX: +e.target.value })} /></label>
        <label>Sensibilidad vertical <b>{config.sensibilidadY.toFixed(2)}</b>
          <input type="range" min="0.2" max="3" step="0.05" value={config.sensibilidadY} onChange={(e) => aplicar({ ...config, sensibilidadY: +e.target.value })} /></label>
        <label>Distancia de cámara <b>{config.distanciaCamara.toFixed(1)}</b>
          <input type="range" min="3.2" max="9" step="0.1" value={config.distanciaCamara} onChange={(e) => { aplicar({ ...config, distanciaCamara: +e.target.value }); juego.current.cam.zoom = +e.target.value; }} /></label>
        <label className="check"><input type="checkbox" checked={config.invertirX} onChange={(e) => aplicar({ ...config, invertirX: e.target.checked })} /> Invertir eje X</label>
        <label className="check"><input type="checkbox" checked={config.invertirY} onChange={(e) => aplicar({ ...config, invertirY: e.target.checked })} /> Invertir eje Y</label>
        <label className="check"><input type="checkbox" checked={config.lockInicial} onChange={(e) => aplicar({ ...config, lockInicial: e.target.checked })} /> Empezar con lock-on</label>
      </div>
      <div className="mc-lista">
        {grupos.map((g) => (
          <div key={g}>
            <h4>{g}</h4>
            {ACCIONES.filter((a) => a.grupo === g).map((a) => (
              <div key={a.id} className="mc-fila">
                <span>{a.etiqueta}</span>
                {[0, 1].map((r) => {
                  const activo = esperando?.accion === a.id && esperando?.ranura === r;
                  const cod = config.teclas[a.id]?.[r];
                  return (
                    <button key={r} className={activo ? "esperando" : ""} onMouseDown={(e) => { if (!esperando) { e.stopPropagation(); setTimeout(() => capturar(a.id, r), 0); } }}>
                      {activo ? "pulsá…" : cod ? nombreCodigo(cod) : "—"}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="mc-nota">Hacé clic en una casilla y pulsá una tecla o un botón del ratón (incluidos los laterales). Esc cancela.</p>
    </div>
  );
}
