import { COMBATE, DT, ESTADOS as E, ESTADOS_LIBRES } from "../motor/constantes.js";
import { adelante, anguloHacia, copiar, difAngulo, distXZ, girarHacia, puntoLocal } from "../motor/vec.js";
import { acelerarHacia, friccion } from "../fisicas/fisica.js";

const BOTONES_ATAQUE = ["U", "G", "M", "A", "S", "H", "L"];
export const BOTONES_HABILIDAD = ["S", "A", "M", "G"];
const CONO_MAGNETISMO = 0.5;   // rad: la mira "imanta" golpes cuerpo a cuerpo hacia un rival cercano
const DIST_MAGNETISMO = 5;

export function crearLuchador(def, { id, equipo, pos, yaw = 0 }) {
  return {
    id, equipo, def,
    pos: copiar(pos), posPrevia: copiar(pos), vel: { x: 0, y: 0, z: 0 },
    yaw, yawPrevio: yaw,
    hp: def.vida, energia: 0, guardia: COMBATE.guardiaMax,
    estado: E.IDLE, f: 0,
    ataque: null, golpesHechos: [], conectado: false, lanzo: null,
    hitstop: 0, hitstun: 0, derribar: false,
    enSuelo: true, aterrizo: false, contraPared: false,
    saltosUsados: 0, dashesAereos: 0,
    combustible: def.movilidad.vuelo?.combustible ?? 0,
    esquivaDir: { x: 0, y: 0, z: 0 },
    buffer: { L: 0, H: 0, S: 0, A: 0, M: 0, G: 0, U: 0, salto: 0, esquiva: 0 },
    apunte: null, dirAtaque: null, magnetizado: false,
    golpeFuerte: false, ladoGolpe: { x: 0, y: 1 },
    enfriamiento: { S: 0, A: 0, M: 0, G: 0 }, esAsistencia: false,
    framesDesdeBloqueo: 99, bloqueoPrev: false,
    lockOn: true, objetivoId: null,
    combo: 0, danoCombo: 0, ultimoAtacante: null, cancelLibre: 0,
    framesAterrizaje: COMBATE.framesAterrizaje,
    estadisticas: { golpes: 0, mejorCombo: 0, bloqueos: 0, esquivas: 0, parries: 0 },
  };
}

function setEstado(l, estado) {
  if (l.estado !== estado) { l.estado = estado; l.f = 0; }
}

// Paso lógico de un luchador. Devuelve el factor de gravedad a usar en la
// integración física, o null si el luchador está congelado (hitstop).
export function actualizarLuchador(l, e, sim) {
  // Buffer de entrada (se registra incluso durante el hitstop).
  for (const b of BOTONES_ATAQUE) if (e[b]) l.buffer[b] = COMBATE.bufferEntrada;
  if (e.salto) l.buffer.salto = 6;
  if (e.esquiva) l.buffer.esquiva = 6;
  if (e.bloqueo && !l.bloqueoPrev) l.framesDesdeBloqueo = 0;
  l.bloqueoPrev = e.bloqueo;
  if (e.lock) l.lockOn = !l.lockOn;
  const largoMira = Math.hypot(e.ax ?? 0, e.ay ?? 0, e.az ?? 0);
  l.apunte = largoMira > 0.5 ? { x: e.ax / largoMira, y: e.ay / largoMira, z: e.az / largoMira } : null;

  if (l.hitstop > 0) { l.hitstop--; return null; }

  l.framesDesdeBloqueo++;
  for (const k in l.enfriamiento) if (l.enfriamiento[k] > 0) l.enfriamiento[k]--;
  if (l.cancelLibre > 0) l.cancelLibre--;
  const obj = sim.objetivoDe(l);
  l.objetivoId = obj?.id ?? null;
  const m = l.def.movilidad;
  if (l.enSuelo && m.vuelo) l.combustible = Math.min(m.vuelo.combustible, l.combustible + m.vuelo.recargaSuelo);
  if (l.estado !== E.BLOQUEO && l.estado !== E.BLOQUEO_STUN) l.guardia = Math.min(COMBATE.guardiaMax, l.guardia + COMBATE.regenGuardia);

  if (sim.fase === "combate") l.energia = Math.min(COMBATE.energiaMax, l.energia + COMBATE.regenEnergia);

  let gravedad = 1;
  l.f++;

  switch (l.estado) {
    case E.IDLE: case E.MOVER: case E.CORRER: {
      if (!l.enSuelo) { setEstado(l, E.CAIDA); break; }
      if (intentarAccion(l, e, sim, obj)) { gravedad = gravedadActual(l); break; }
      if (e.bloqueo) { setEstado(l, E.BLOQUEO); friccion(l, m.friccion); break; }
      moverEnSuelo(l, e, obj);
      break;
    }
    case E.SALTO: case E.CAIDA: case E.VUELO: {
      if (l.enSuelo && l.estado === E.CAIDA) { setEstado(l, E.IDLE); break; }
      if (intentarAccion(l, e, sim, obj)) { gravedad = gravedadActual(l); break; }
      gravedad = moverEnAire(l, e, obj);
      break;
    }
    case E.ATAQUE:
      gravedad = procesarAtaque(l, e, sim, obj);
      break;
    case E.ESQUIVA: {
      const cfg = m.esquiva;
      const t = l.f / cfg.frames;
      const v = cfg.vel * (t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45));
      l.vel.x = l.esquivaDir.x * v; l.vel.z = l.esquivaDir.z * v;
      if (l.f >= cfg.frames - 3 && intentarAccion(l, e, sim, obj, { soloAtaques: true })) break;
      if (l.f >= cfg.frames) {
        const mag = Math.hypot(e.mx, e.mz);
        setEstado(l, e.correr && mag > 0.3 ? E.CORRER : E.IDLE);
      }
      break;
    }
    case E.DASH_AEREO: {
      const cfg = m.dashAereo;
      l.vel.x = l.esquivaDir.x * cfg.vel; l.vel.y = l.esquivaDir.y * cfg.vel; l.vel.z = l.esquivaDir.z * cfg.vel;
      gravedad = 0;
      // Se puede cancelar un dash de persecución en ataque aéreo.
      if (l.f >= 4 && intentarAccion(l, e, sim, obj, { soloAtaques: true })) { gravedad = gravedadActual(l); break; }
      if (l.f >= cfg.frames) {
        l.vel.x *= 0.45; l.vel.z *= 0.45; l.vel.y = Math.min(l.vel.y * 0.3, 1);
        setEstado(l, E.CAIDA);
      }
      break;
    }
    case E.BLOQUEO: {
      if (!l.enSuelo) { setEstado(l, E.CAIDA); break; }
      if (obj) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.3);
      friccion(l, m.friccion * 1.5);
      if (intentarAccion(l, e, sim, obj)) break;
      if (!e.bloqueo) setEstado(l, E.IDLE);
      break;
    }
    case E.BLOQUEO_STUN:
      friccion(l, 14);
      if (--l.hitstun <= 0) setEstado(l, e.bloqueo ? E.BLOQUEO : E.IDLE);
      break;
    case E.GOLPEADO:
      friccion(l, 16);
      if (!l.enSuelo) { setEstado(l, E.LANZADO); break; }
      if (--l.hitstun <= 0) { l.combo = 0; setEstado(l, E.IDLE); }
      break;
    case E.LANZADO:
      gravedad = COMBATE.gravedadLanzado;
      // Salvaguarda: un "lanzado" que está apoyado en el suelo se resuelve como aterrizaje.
      if (l.enSuelo && l.f > 2 && l.vel.y <= 0) { l.aterrizo = true; despuesDeFisica(l, sim); break; }
      l.hitstun--;
      if (l.hitstun <= 0 && !l.enSuelo && l.hp > 0 && !l.derribar) {
        l.combo = 0;
        setEstado(l, E.RECUPERACION_AEREA);
        const atras = adelante(l.yaw);
        l.vel.x = -atras.x * 3; l.vel.z = -atras.z * 3; l.vel.y = 4;
      }
      break;
    case E.RECUPERACION_AEREA:
      if (l.f >= 12) setEstado(l, E.CAIDA);
      break;
    case E.DERRIBADO:
      friccion(l, 18);
      if (l.f >= COMBATE.framesDerribado) {
        l.combo = 0;
        setEstado(l, l.hp <= 0 ? E.KO : E.LEVANTARSE);
      }
      break;
    case E.LEVANTARSE:
      friccion(l, 30);
      if (l.f >= COMBATE.framesLevantarse) setEstado(l, E.IDLE);
      break;
    case E.ATURDIDO:
      friccion(l, 18);
      if (--l.hitstun <= 0) { l.combo = 0; setEstado(l, l.enSuelo ? E.IDLE : E.CAIDA); }
      break;
    case E.ATERRIZAJE:
      friccion(l, m.friccion);
      if (l.f >= l.framesAterrizaje) setEstado(l, E.IDLE);
      break;
    case E.KO: case E.VICTORIA:
      friccion(l, 20);
      break;
  }

  for (const k in l.buffer) if (l.buffer[k] > 0) l.buffer[k]--;
  return gravedad;
}

// Transiciones que dependen del resultado de la física (aterrizajes).
export function despuesDeFisica(l, sim) {
  if (!l.aterrizo) return;
  l.saltosUsados = 0;
  l.dashesAereos = 0;
  switch (l.estado) {
    case E.SALTO: case E.CAIDA: case E.VUELO: case E.DASH_AEREO: case E.RECUPERACION_AEREA:
      l.framesAterrizaje = COMBATE.framesAterrizaje;
      setEstado(l, E.ATERRIZAJE);
      sim.emitir({ tipo: "aterrizaje", luchador: l.id, punto: copiar(l.pos) });
      break;
    case E.ATAQUE:
      if (l.ataque?.aereo && l.f > 2) {
        l.framesAterrizaje = COMBATE.framesAterrizaje + 5;
        l.ataque = null;
        setEstado(l, E.ATERRIZAJE);
      }
      break;
    case E.LANZADO:
      if (l.derribar || l.hp <= 0) {
        l.derribar = false;
        setEstado(l, E.DERRIBADO);
        sim.emitir({ tipo: "caida", luchador: l.id, punto: copiar(l.pos) });
      } else if (l.hitstun > 0) {
        setEstado(l, E.GOLPEADO); // aterriza en hitstun: el combo puede seguir (con decaimiento)
      } else {
        l.combo = 0;
        setEstado(l, E.IDLE);
      }
      break;
  }
}

function gravedadActual(l) {
  if (l.estado === E.ATAQUE) return l.ataque?.aereo || l.ataque?.avance3D ? l.ataque.gravedadAerea : 1;
  if (l.estado === E.DASH_AEREO) return 0;
  return 1;
}

// ---------------------------------------------------------------- movimiento
function moverEnSuelo(l, e, obj) {
  const m = l.def.movilidad;
  const mag = Math.min(1, Math.hypot(e.mx, e.mz));
  const moviendo = mag > 0.15;
  const corriendo = e.correr && mag > 0.3;
  const vmax = (corriendo ? m.correr : m.caminar) * mag;
  const nx = moviendo ? e.mx / Math.hypot(e.mx, e.mz) : 0;
  const nz = moviendo ? e.mz / Math.hypot(e.mx, e.mz) : 0;
  acelerarHacia(l, nx * vmax, nz * vmax, moviendo ? m.aceleracion : m.friccion);
  if (l.lockOn && obj && !corriendo) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.25);
  else if (moviendo) l.yaw = girarHacia(l.yaw, Math.atan2(nx, nz), 0.28);
  setEstado(l, moviendo ? (corriendo ? E.CORRER : E.MOVER) : E.IDLE);
}

function moverEnAire(l, e, obj) {
  const m = l.def.movilidad;
  const mag = Math.min(1, Math.hypot(e.mx, e.mz));
  let gravedad = 1;
  const vuelo = m.vuelo;
  const puedeVolar = vuelo && e.saltoMantener && l.combustible > 0 && l.saltosUsados >= m.saltos && (l.estado === E.VUELO || l.f > 4);
  if (puedeVolar) {
    setEstado(l, E.VUELO);
    l.vel.y = Math.min(vuelo.velSubidaMax, l.vel.y + vuelo.empuje * DT);
    l.combustible--;
  } else if (l.estado === E.VUELO && e.descender) {
    // Descenso controlado en vuelo (Ctrl): baja sin perder el control horizontal.
    if (l.vel.y > 0) l.vel.y *= 0.5;
    l.vel.y = Math.max(-vuelo.velSubidaMax * 1.4, l.vel.y - vuelo.empuje * 1.5 * DT);
    gravedad = 0;
  } else if (l.estado === E.VUELO && !(vuelo && e.descender && l.combustible > 0)) {
    setEstado(l, E.CAIDA);
  } else if (l.estado === E.SALTO && l.vel.y < 0) {
    setEstado(l, E.CAIDA);
  }
  if (e.descender && l.estado !== E.VUELO && l.vel.y < 2) gravedad = 2.2; // caída rápida
  if (mag > 0.15) {
    const ctrl = m.controlAereo + (l.estado === E.VUELO ? vuelo.controlAereoExtra : 0);
    const vmax = (l.estado === E.VUELO ? m.correr : m.caminar * 1.15) * mag;
    acelerarHacia(l, (e.mx / Math.hypot(e.mx, e.mz)) * vmax, (e.mz / Math.hypot(e.mx, e.mz)) * vmax, ctrl);
  }
  if (l.lockOn && obj) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.2);
  else if (mag > 0.15) l.yaw = girarHacia(l.yaw, Math.atan2(e.mx, e.mz), 0.2);
  return gravedad;
}

// ---------------------------------------------------------------- acciones
function intentarAccion(l, e, sim, obj, { soloAtaques = false } = {}) {
  const ctx = l.enSuelo ? "suelo" : "aire";
  for (const b of BOTONES_ATAQUE) {
    if (l.buffer[b] > 0) {
      const id = l.def.inicio[ctx][b];
      if (!id) continue;
      l.buffer[b] = 0;
      if (iniciarAtaque(l, id, sim, obj, b)) return true;
    }
  }
  if (soloAtaques) return false;
  if (l.buffer.esquiva > 0 && iniciarEsquiva(l, e, sim, obj)) { l.buffer.esquiva = 0; return true; }
  if (l.buffer.salto > 0 && saltar(l, e, sim, obj)) { l.buffer.salto = 0; return true; }
  return false;
}

export function iniciarAtaque(l, id, sim, obj, boton = null) {
  const a = l.def.ataques[id];
  if (!a) return false;
  const cd = boton && boton in l.enfriamiento ? boton : null;
  if (cd && l.enfriamiento[cd] > 0) {
    sim.emitir({ tipo: "enEnfriamiento", luchador: l.id, boton: cd, restante: l.enfriamiento[cd] });
    return false;
  }
  if (a.costo > l.energia) {
    sim.emitir({ tipo: "sinEnergia", luchador: l.id, ataque: id });
    return false;
  }
  l.energia -= a.costo;
  if (cd && a.cooldown) l.enfriamiento[cd] = a.cooldown;
  l.ataque = a;
  l.golpesHechos = [];
  l.conectado = false;
  l.lanzo = null;
  l.estado = E.ATAQUE;
  l.f = 0;
  if (a.aereo) {
    l.vel.y = Math.max(l.vel.y, 0) * 0.35;
    l.vel.x *= 0.5; l.vel.z *= 0.5;
  }
  orientarAtaque(l, obj);
  if (a.definitivo) {
    sim.iniciarCinematica(l, a);
  }
  sim.emitir({ tipo: "ataque", luchador: l.id, ataque: id });
  procesarAtaque(l, entradaNeutra, sim, obj); // procesa el frame 1 ahora: frame data exacta
  return true;
}
const entradaNeutra = { mx: 0, mz: 0 };

// Orientación al iniciar un ataque: hacia el rival si hay lock-on; si no, hacia la
// mira del jugador (con un ligero imán si un rival está dentro del cono de la mira).
function orientarAtaque(l, obj) {
  l.magnetizado = false;
  const haciaObj = obj ? anguloHacia(l.pos, obj.pos) : null;
  if (obj && l.lockOn) {
    l.yaw = haciaObj;
    l.magnetizado = true;
  } else if (l.apunte && (Math.abs(l.apunte.x) + Math.abs(l.apunte.z) > 1e-3)) {
    const yawMira = Math.atan2(l.apunte.x, l.apunte.z);
    l.yaw = yawMira;
    if (obj && distXZ(l.pos, obj.pos) < DIST_MAGNETISMO && Math.abs(difAngulo(yawMira, haciaObj)) < CONO_MAGNETISMO) {
      l.yaw = haciaObj;
      l.magnetizado = true;
    }
  } else if (obj && distXZ(l.pos, obj.pos) < 6) {
    l.yaw = haciaObj;
    l.magnetizado = true;
  }
  // Dirección 3D del ataque: la mira (si existe) o hacia el pecho del rival fijado.
  if (l.magnetizado && obj) {
    const dx = obj.pos.x - l.pos.x, dy = obj.pos.y - l.pos.y, dz = obj.pos.z - l.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    l.dirAtaque = { x: dx / d, y: dy / d, z: dz / d };
  } else if (l.apunte) {
    l.dirAtaque = { ...l.apunte };
  } else {
    l.dirAtaque = { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) };
  }
}

function procesarAtaque(l, e, sim, obj) {
  const a = l.ataque;
  if (l.estado !== E.ATAQUE || !a) return 1;
  // Al iniciar se procesa el frame 1 en el mismo tick; en ticks posteriores
  // l.f ya fue incrementado por actualizarLuchador.
  if (e === entradaNeutra) l.f = 1;
  const f = l.f;
  const m = l.def.movilidad;

  if (obj && l.magnetizado && f <= a.rastreo) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.3);

  const tramo = a.avance.find((t) => f >= t.desde && f <= t.hasta);
  if (tramo) {
    const cerca = obj && distXZ(l.pos, obj.pos) < l.def.hurtbox.radio + obj.def.hurtbox.radio + 0.15;
    const v = cerca ? 0 : tramo.vel;
    if (a.avance3D && l.dirAtaque) {
      // Habilidad de movilidad: sigue la mira en 3D (permite subir o bajar en el aire).
      const d = l.dirAtaque;
      l.vel.x = d.x * v; l.vel.z = d.z * v;
      l.vel.y = l.enSuelo ? Math.max(0, d.y * v) : d.y * v;
      if (l.vel.y > 0) l.enSuelo = false;
    } else {
      const fw = adelante(l.yaw);
      l.vel.x = fw.x * v; l.vel.z = fw.z * v;
    }
  } else if (a.movil > 0 && l.enSuelo && e !== entradaNeutra) {
    // El ataque no bloquea el movimiento: se conserva parte del control de desplazamiento.
    const mag = Math.min(1, Math.hypot(e.mx, e.mz));
    const vmax = m.caminar * a.movil * mag;
    const n = mag > 0.15 ? Math.hypot(e.mx, e.mz) : 1;
    acelerarHacia(l, mag > 0.15 ? (e.mx / n) * vmax : 0, mag > 0.15 ? (e.mz / n) * vmax : 0, m.aceleracion);
  } else if (l.enSuelo) {
    friccion(l, m.friccion * 1.2);
  } else {
    friccion(l, 4);
  }

  if (a.proyectil && f === a.proyectil.frame) sim.lanzarProyectil(l, a.proyectil, obj);

  // Cancelaciones: tras conectar (golpe o bloqueo) se puede encadenar.
  if (l.conectado && f > 1) {
    const ctx = l.enSuelo ? "suelo" : "aire";
    for (const b of BOTONES_ATAQUE) {
      if (l.buffer[b] <= 0) continue;
      const id = a.siguiente[b] ?? (a.cancelaEn.includes(b) ? l.def.inicio[ctx][b] : null);
      if (id) {
        l.buffer[b] = 0;
        if (iniciarAtaque(l, id, sim, obj, a.siguiente[b] ? null : b)) return gravedadActual(l);
      }
    }
    if (a.cancelaEn.includes("salto") && l.buffer.salto > 0) {
      const persecucion = l.lanzo ? sim.luchador(l.lanzo) : null;
      l.ataque = null;
      if (saltar(l, e, sim, obj, persecucion)) { l.buffer.salto = 0; return 1; }
      l.ataque = a;
    }
    if (a.cancelaEn.includes("esquiva") && l.buffer.esquiva > 0) {
      l.ataque = null;
      if (iniciarEsquiva(l, e, sim, obj)) { l.buffer.esquiva = 0; return 1; }
      l.ataque = a;
    }
  }

  // Cancelación universal a esquiva durante la recuperación (salvo definitivos).
  if (!a.definitivo && f > a.finActivo && l.buffer.esquiva > 0) {
    l.ataque = null;
    if (iniciarEsquiva(l, e, sim, obj)) { l.buffer.esquiva = 0; return 1; }
    l.ataque = a;
  }

  if (f >= a.duracion) {
    l.ataque = null;
    setEstado(l, l.enSuelo ? E.IDLE : E.CAIDA);
    return 1;
  }
  if (a.avance3D) return tramo ? 0 : 0.6;
  return a.aereo ? a.gravedadAerea : 1;
}

function iniciarEsquiva(l, e, sim, obj) {
  const m = l.def.movilidad;
  const mag = Math.hypot(e.mx ?? 0, e.mz ?? 0);
  if (l.enSuelo) {
    let dx, dz;
    if (mag > 0.2) { dx = e.mx / mag; dz = e.mz / mag; }
    else if (obj) { const ang = anguloHacia(obj.pos, l.pos); dx = Math.sin(ang); dz = Math.cos(ang); }
    else { const fw = adelante(l.yaw); dx = -fw.x; dz = -fw.z; }
    l.esquivaDir = { x: dx, y: 0, z: dz };
    l.ataque = null;
    l.estado = E.ESQUIVA; l.f = 0;
    l.estadisticas.esquivas++;
    sim.emitir({ tipo: "esquiva", luchador: l.id, punto: copiar(l.pos) });
    return true;
  }
  if (l.dashesAereos >= m.dashAereo.maxPorSalto) return false;
  let dir;
  if (mag > 0.2) dir = { x: e.mx / mag, y: 0.05, z: e.mz / mag };
  else if (obj) {
    // Persecución: dash aéreo dirigido al enemigo (incluye componente vertical).
    const objetivo = puntoLocal(obj.pos, 0, 0, 1.0);
    const origen = puntoLocal(l.pos, 0, 0, 1.0);
    const dx = objetivo.x - origen.x, dy = objetivo.y - origen.y, dz = objetivo.z - origen.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    dir = { x: dx / d, y: dy / d, z: dz / d };
  } else { const fw = adelante(l.yaw); dir = { x: fw.x, y: 0, z: fw.z }; }
  l.esquivaDir = dir;
  l.dashesAereos++;
  l.ataque = null;
  l.estado = E.DASH_AEREO; l.f = 0;
  if (Math.abs(dir.x) + Math.abs(dir.z) > 0.1) l.yaw = Math.atan2(dir.x, dir.z);
  sim.emitir({ tipo: "dashAereo", luchador: l.id, punto: copiar(l.pos) });
  return true;
}

function saltar(l, e, sim, obj, persecucion = null) {
  const m = l.def.movilidad;
  const enSuelo = l.enSuelo;
  if (!enSuelo && l.saltosUsados >= m.saltos) return false;
  const mag = Math.hypot(e.mx ?? 0, e.mz ?? 0);
  if (persecucion) {
    // Súper salto de persecución tras un lanzador.
    l.vel.y = m.salto * 1.12;
    const dx = persecucion.pos.x - l.pos.x, dz = persecucion.pos.z - l.pos.z;
    const d = Math.hypot(dx, dz);
    const v = Math.min(d / 0.5, 9);
    l.vel.x = d > 0.01 ? (dx / d) * v : 0; l.vel.z = d > 0.01 ? (dz / d) * v : 0;
  } else {
    l.vel.y = enSuelo ? m.salto : m.salto * 0.88;
    if (mag > 0.15) {
      const vh = m.caminar * Math.min(1, mag) * (e.correr ? 1.4 : 1);
      if (!enSuelo || Math.hypot(l.vel.x, l.vel.z) < vh) { l.vel.x = (e.mx / mag) * vh; l.vel.z = (e.mz / mag) * vh; }
    } else if (!enSuelo) { l.vel.x *= 0.5; l.vel.z *= 0.5; }
  }
  l.saltosUsados = enSuelo ? 1 : l.saltosUsados + 1;
  l.enSuelo = false;
  l.estado = E.SALTO; l.f = 0;
  sim.emitir({ tipo: enSuelo ? "salto" : "dobleSalto", luchador: l.id, punto: copiar(l.pos) });
  return true;
}

export const esLibre = (l) => ESTADOS_LIBRES.has(l.estado);
