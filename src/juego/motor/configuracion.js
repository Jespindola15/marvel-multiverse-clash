import { CONFIG_POR_DEFECTO } from "../../datos/controles.js";

const CLAVE = "mmc.configuracion.v1";

export function cargarConfiguracion() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    // Configuraciones de versiones anteriores: se conservan sensibilidad y opciones,
    // pero el mapeo de teclas pasa a la distribución nueva (Q/E/F/R, laterales = asistencias).
    if (guardada && (guardada.version ?? 3) < CONFIG_POR_DEFECTO.version) {
      return { ...CONFIG_POR_DEFECTO, ...guardada, version: CONFIG_POR_DEFECTO.version, teclas: structuredClone(CONFIG_POR_DEFECTO.teclas) };
    }
    if (guardada) return { ...CONFIG_POR_DEFECTO, ...guardada, teclas: { ...CONFIG_POR_DEFECTO.teclas, ...guardada.teclas } };
  } catch { /* almacenamiento no disponible o corrupto */ }
  return structuredClone(CONFIG_POR_DEFECTO);
}

export function guardarConfiguracion(cfg) {
  try { localStorage.setItem(CLAVE, JSON.stringify(cfg)); } catch { /* modo privado */ }
}

// Asigna `codigo` a `accion` en la ranura indicada, quitándolo de cualquier otra
// acción para evitar conflictos.
export function reasignar(cfg, accion, codigo, ranura = 0) {
  const teclas = Object.fromEntries(Object.entries(cfg.teclas).map(([a, cs]) => [a, cs.filter((c) => c !== codigo)]));
  const lista = [...(teclas[accion] ?? [])];
  lista[ranura] = codigo;
  teclas[accion] = lista.filter(Boolean);
  return { ...cfg, teclas };
}
