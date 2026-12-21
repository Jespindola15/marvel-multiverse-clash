import * as THREE from "three";

// Registro de modelos en escena: por luchador (id de simulación) guarda su escena GLB y
// los huesos que usan los poderes (sockets). Lo llena PersonajeGLB al montarse y lo lee
// la etapa de poderes (RenderPoderes) DESPUÉS de animar, para que telarañas, rayos,
// estelas y armas nazcan exactamente en el hueso que se ve.

const BASE = {
  manoD: /^hand_r(_\d+)?$/i, manoI: /^hand_l(_\d+)?$/i, cabeza: /^head(_\d+)?$/i,
  pieD: /^foot_r(_\d+)?$/i, pieI: /^foot_l(_\d+)?$/i, pelvis: /^pelvis(_\d+)?$/i,
  pecho: /^spine_0[345](_\d+)?$/i,
};

export const registro = new Map();
if (typeof window !== "undefined") window.__mmcRegistro = registro;

export function registrarModelo(id, def, escena) {
  const huesos = {};
  const todos = [];
  escena.traverse((o) => { if (o.isBone) todos.push(o); });
  for (const [s, re] of Object.entries(BASE)) {
    const candidatos = todos.filter((b) => re.test(b.name));
    // Pecho: el hueso de columna más alto de la cadena.
    huesos[s] = s === "pecho" ? candidatos.sort((a, b) => b.name.localeCompare(a.name))[0] : candidatos[0];
  }
  for (const [s, re] of Object.entries(def.sockets?.huesos ?? {})) huesos[s] = todos.find((b) => new RegExp(re, "i").test(b.name)) ?? null;
  const entrada = { id, def, escena, huesos, todos, extra: {} };
  registro.set(id, entrada);
  return entrada;
}

export function desregistrar(id, escena) {
  if (registro.get(id)?.escena === escena) registro.delete(id);
}

const v = new THREE.Vector3();
// Posición de mundo del socket (requiere matrices actualizadas en este frame).
export function posSocket(id, socket, out = new THREE.Vector3()) {
  const r = registro.get(id);
  const h = r?.huesos[socket] ?? r?.huesos[{ munecaD: "manoD", munecaI: "manoI", espalda: "pecho", canonD: "pecho", canonI: "pecho" }[socket]];
  if (!h) return null;
  return h.getWorldPosition(out);
}

// Actualiza las matrices de mundo de todos los modelos registrados (después de que cada
// VistaLuchador fijó su posición y cada mezclador animó su esqueleto).
export function actualizarMatrices() {
  for (const r of registro.values()) {
    let raiz = r.escena;
    while (raiz.parent && raiz.parent.type !== "Scene") raiz = raiz.parent;
    raiz.updateWorldMatrix(true, true);
  }
}

export { v as _tmp };
