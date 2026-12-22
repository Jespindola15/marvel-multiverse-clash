// Controles por defecto (Arena Fighter, teclado + ratón). Todo es remapeable desde
// Pausa → Controles y se guarda en localStorage. Los códigos de teclado son
// `KeyboardEvent.code` (independientes del idioma); el ratón usa "Mouse0..4"
// (0 izq, 1 central, 2 der, 3 lateral atrás, 4 lateral adelante).
export const ACCIONES = [
  { id: "arriba", etiqueta: "Mover adelante", grupo: "Movimiento" },
  { id: "abajo", etiqueta: "Mover atrás", grupo: "Movimiento" },
  { id: "izquierda", etiqueta: "Mover izquierda", grupo: "Movimiento" },
  { id: "derecha", etiqueta: "Mover derecha", grupo: "Movimiento" },
  { id: "salto", etiqueta: "Salto · doble salto · mantener: ascenso/vuelo", grupo: "Movimiento" },
  { id: "descender", etiqueta: "Descenso en vuelo · caída rápida", grupo: "Movimiento" },
  { id: "esquiva", etiqueta: "Esquiva / dash · mantener: correr", grupo: "Movimiento" },
  { id: "L", etiqueta: "Ataque básico (cadena)", grupo: "Combate", corto: "Básico" },
  { id: "H", etiqueta: "Ataque secundario / lanzador", grupo: "Combate", corto: "Secundario" },
  { id: "S", etiqueta: "Habilidad ofensiva", grupo: "Combate", corto: "Ofensiva" },
  { id: "A", etiqueta: "Habilidad táctica", grupo: "Combate", corto: "Táctica" },
  { id: "M", etiqueta: "Habilidad exclusiva", grupo: "Combate", corto: "Exclusiva" },
  { id: "U", etiqueta: "Ataque definitivo (100 energía)", grupo: "Combate", corto: "Definitivo" },
  { id: "G", etiqueta: "Agarre (rompe guardia)", grupo: "Combate", corto: "Agarre" },
  { id: "bloqueo", etiqueta: "Bloquear · a tiempo: contraataque", grupo: "Combate" },
  { id: "asistencia1", etiqueta: "Asistencia: primera reserva", grupo: "Equipo" },
  { id: "asistencia2", etiqueta: "Asistencia: segunda reserva", grupo: "Equipo" },
  { id: "relevo1", etiqueta: "Relevo: integrante 1", grupo: "Equipo" },
  { id: "relevo2", etiqueta: "Relevo: integrante 2", grupo: "Equipo" },
  { id: "relevo3", etiqueta: "Relevo: integrante 3", grupo: "Equipo" },
  { id: "relevo4", etiqueta: "Relevo: integrante 4", grupo: "Equipo" },
  { id: "lock", etiqueta: "Lock-on (opcional)", grupo: "Cámara" },
  { id: "hombro", etiqueta: "Cambiar hombro de cámara", grupo: "Cámara" },
  { id: "pausa", etiqueta: "Pausa", grupo: "Sistema" },
  { id: "ayuda", etiqueta: "Mostrar/ocultar controles", grupo: "Sistema" },
  { id: "depuracion", etiqueta: "Laboratorio: hitboxes y datos", grupo: "Sistema" },
];

// Distribución Arena Fighter (v0.4): Q ofensiva · E táctica · F exclusiva · R definitivo.
export const TECLAS_POR_DEFECTO = {
  arriba: ["KeyW"], abajo: ["KeyS"], izquierda: ["KeyA"], derecha: ["KeyD"],
  salto: ["Space"], descender: ["ControlLeft"], esquiva: ["ShiftLeft"],
  L: ["Mouse0"], H: ["Mouse2"], S: ["KeyQ"], A: ["KeyE"], M: ["KeyF"], U: ["KeyR"],
  G: ["KeyG"], bloqueo: ["KeyC"],
  asistencia1: ["Mouse3"], asistencia2: ["Mouse4"],
  relevo1: ["Digit1"], relevo2: ["Digit2"], relevo3: ["Digit3"], relevo4: ["Digit4"],
  lock: ["Mouse1", "KeyT"], hombro: ["KeyV"],
  pausa: ["KeyP"], ayuda: ["KeyH"], depuracion: ["Digit0"],
};

export const CONFIG_POR_DEFECTO = {
  version: 4,
  teclas: TECLAS_POR_DEFECTO,
  sensibilidadX: 1, sensibilidadY: 1, invertirX: false, invertirY: false,
  distanciaCamara: 5.4, lockInicial: false, estiloComic: false,
  calidad: "alta", escalaHUD: 1, opacidadHUD: 1, vibracionCamara: 1, pausaImpacto: 1,
};

// Acciones que no son botones del comando de combate.
export const ACCIONES_INTERFAZ = ["pausa", "ayuda", "depuracion", "hombro", "asistencia1", "asistencia2", "relevo1", "relevo2", "relevo3", "relevo4"];
export const ACCIONES_MANTENIDAS = ["arriba", "abajo", "izquierda", "derecha", "bloqueo", "salto", "esquiva", "descender"];

export const JOYSTICK = {
  // A salto · B ofensiva · X básico · Y secundario · LB táctica · RB bloqueo · LT exclusiva · RT esquiva
  // R3 lock-on · L3 descender (mantener) · cruceta izq/der asistencias · Start pausa · Back + A definitivo (atajo: botón 8)
  botones: { salto: 0, S: 1, L: 2, H: 3, A: 4, bloqueo: 5, M: 6, esquiva: 7, U: 8, lock: 11, descender: 10, asistencia1: 14, asistencia2: 15, pausa: 9 },
  ejes: { mx: 0, my: 1, cx: 2, cy: 3 },
  zonaMuerta: 0.18,
};

const NOMBRES = {
  Mouse0: "Clic izq", Mouse1: "Clic central", Mouse2: "Clic der", Mouse3: "Lateral ◀", Mouse4: "Lateral ▶",
  Space: "Espacio", ShiftLeft: "Shift", ShiftRight: "Shift der", ControlLeft: "Ctrl", ControlRight: "Ctrl der",
  AltLeft: "Alt", Escape: "Esc", Tab: "Tab", Enter: "Enter", Backquote: "º",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
};

export function nombreCodigo(c) {
  if (NOMBRES[c]) return NOMBRES[c];
  if (c.startsWith("Key")) return c.slice(3);
  if (c.startsWith("Digit")) return c.slice(5);
  if (c.startsWith("Numpad")) return "Num " + c.slice(6);
  return c;
}
