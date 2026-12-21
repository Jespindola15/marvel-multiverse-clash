// Controles por defecto (Arena Fighter, teclado + ratón). Todo es remapeable desde
// Pausa → Controles y se guarda en localStorage. Los códigos de teclado son
// `KeyboardEvent.code` (independientes del idioma); el ratón usa "Mouse0..4"
// (0 izq, 1 central, 2 der, 3 lateral atrás, 4 lateral adelante).
export const ACCIONES = [
  { id: "arriba", etiqueta: "Mover adelante", grupo: "Movimiento" },
  { id: "abajo", etiqueta: "Mover atrás", grupo: "Movimiento" },
  { id: "izquierda", etiqueta: "Mover izquierda", grupo: "Movimiento" },
  { id: "derecha", etiqueta: "Mover derecha", grupo: "Movimiento" },
  { id: "salto", etiqueta: "Salto · doble salto · mantener: propulsión", grupo: "Movimiento" },
  { id: "esquiva", etiqueta: "Dash / esquiva · mantener: correr", grupo: "Movimiento" },
  { id: "L", etiqueta: "Ataque ligero (cadena)", grupo: "Combate" },
  { id: "H", etiqueta: "Ataque pesado / lanzador", grupo: "Combate" },
  { id: "S", etiqueta: "Habilidad 1 · proyectil direccional", grupo: "Combate" },
  { id: "A", etiqueta: "Habilidad 2 · área", grupo: "Combate" },
  { id: "M", etiqueta: "Habilidad 3 · movilidad", grupo: "Combate" },
  { id: "U", etiqueta: "Definitivo (100 energía)", grupo: "Combate" },
  { id: "G", etiqueta: "Agarre (rompe guardia)", grupo: "Combate" },
  { id: "bloqueo", etiqueta: "Bloquear · a tiempo: contraataque", grupo: "Combate" },
  { id: "relevo", etiqueta: "Relevo: cambiar al siguiente miembro del equipo", grupo: "Combate" },
  { id: "lock", etiqueta: "Lock-on (opcional)", grupo: "Cámara" },
  { id: "hombro", etiqueta: "Cambiar hombro de cámara", grupo: "Cámara" },
  { id: "pausa", etiqueta: "Pausa", grupo: "Sistema" },
  { id: "ayuda", etiqueta: "Mostrar/ocultar ayuda", grupo: "Sistema" },
  { id: "depuracion", etiqueta: "Ver hitboxes/hurtboxes", grupo: "Sistema" },
];

export const TECLAS_POR_DEFECTO = {
  arriba: ["KeyW"], abajo: ["KeyS"], izquierda: ["KeyA"], derecha: ["KeyD"],
  salto: ["Space"], esquiva: ["ShiftLeft", "Mouse3"],
  L: ["Mouse0"], H: ["Mouse2"], S: ["KeyQ"], A: ["KeyE"], M: ["KeyR"], U: ["KeyF"],
  G: ["Mouse4", "KeyG"], bloqueo: ["KeyC"],
  relevo: ["KeyX"], lock: ["Mouse1", "KeyT"], hombro: ["ControlLeft"],
  pausa: ["KeyP"], ayuda: ["KeyH"], depuracion: ["Digit0"],
};

export const CONFIG_POR_DEFECTO = {
  teclas: TECLAS_POR_DEFECTO,
  sensibilidadX: 1, sensibilidadY: 1, invertirY: false,
  distanciaCamara: 5.4, lockInicial: false, estiloComic: false,
};

// Acciones que no son botones del comando de combate.
export const ACCIONES_INTERFAZ = ["pausa", "ayuda", "depuracion", "hombro", "relevo"];
export const ACCIONES_MANTENIDAS = ["arriba", "abajo", "izquierda", "derecha", "bloqueo", "salto", "esquiva"];

export const JOYSTICK = {
  botones: { salto: 0, S: 1, L: 2, H: 3, G: 4, bloqueo: 5, U: 6, esquiva: 7, A: 14, M: 15, lock: 11, pausa: 9 },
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
