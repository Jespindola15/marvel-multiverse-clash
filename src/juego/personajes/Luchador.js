import { COMBATE, DT, ESTADOS as E, ESTADOS_LIBRES } from "../motor/constantes.js";
import { adelante, anguloHacia, copiar, difAngulo, distXZ, girarHacia, puntoLocal } from "../motor/vec.js";
import { acelerarHacia, friccion, radioCuerpo } from "../fisicas/fisica.js";
import { actualizarRecurso, actualizarRegeneracion, recursoInicial } from "../mecanicas/recursos.js";
import { actualizarEfectos, efectosVacios, ejecutarAccion } from "../mecanicas/acciones.js";
import { controladosPor } from "../mecanicas/objetos.js";
import { deltaRaiz } from "../poderes/sockets.js";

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
    enSuelo: true, aterrizo: false, contraPared: false, velImpacto: 0,
    saltosUsados: 0, dashesAereos: 0,
    combustible: def.movilidad.vuelo?.combustible ?? 0,
    esquivaDir: { x: 0, y: 0, z: 0 },
    buffer: { L: 0, H: 0, S: 0, A: 0, M: 0, G: 0, U: 0, salto: 0, esquiva: 0 },
    apunte: null, dirAtaque: null, magnetizado: false,
    golpeFuerte: false, ladoGolpe: { x: 0, y: 1 },
    enfriamiento: { S: 0, A: 0, M: 0, G: 0, H: 0 }, esAsistencia: false,
    framesDesdeBloqueo: 99, bloqueoPrev: false,
    lockOn: true, objetivoId: null,
    combo: 0, danoCombo: 0, ultimoAtacante: null, cancelLibre: 0,
    lanzamientosCombo: 0, historialCombo: {},
    framesAterrizaje: COMBATE.framesAterrizaje,
    // 0.5: recursos, estados, vuelo, agarres, balanceo, paredes, cargas
    recurso: recursoInicial(def), framesSinDano: 999, framesSinCombate: 999, vidaRecuperable: 0,
    efectos: efectosVacios(),
    volando: false, agarrando: null, agarradoPor: null,
    ancla: null, largoCuerda: 0, balanceos: 0, dirBalanceo: null,
    normalPared: null, paredId: null, paredAlto: 0, paredReciente: 0,
    polaridad: "atraer", zona: null, objetivoSalto: null, carga: 0,
    // 0.6: armas lanzadas, escudo, munición y modo de arma.
    armaFuera: {}, escudoHp: 0, escudoClase: null, municion: def.municion ?? 0, armaActiva: def.armaInicial ?? null,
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
  if (l.trasEsquiva > 0 && l.estado !== E.ESQUIVA) l.trasEsquiva--;
  l.entradaMov = { x: e.mx ?? 0, z: e.mz ?? 0 };   // 0.10: para los remates direccionales

  l.framesDesdeBloqueo++;
  for (const k in l.enfriamiento) if (l.enfriamiento[k] > 0) l.enfriamiento[k]--;
  if (l.cancelLibre > 0) l.cancelLibre--;
  actualizarEfectos(l);
  actualizarRecurso(l, sim);
  actualizarRegeneracion(l, sim);
  const obj = sim.objetivoDe(l);
  l.objetivoId = obj?.id ?? null;
  const m = l.def.movilidad;
  if (l.enSuelo && m.vuelo) l.combustible = Math.min(m.vuelo.combustible, l.combustible + m.vuelo.recargaSuelo);
  // 0.7 · coste de pelear desde el aire: atacar mientras se vuela consume combustible extra.
  if (l.volando && l.estado === E.ATAQUE && m.vuelo) {
    l.combustible = Math.max(0, l.combustible - 1.5);
    if (l.combustible <= 0) { l.volando = false; l.efectos.sinVuelo = Math.max(l.efectos.sinVuelo ?? 0, 60); }
  }
  if (l.enSuelo) { l.balanceos = 0; if (l.volando && l.estado !== E.VUELO && l.estado !== E.ATAQUE) l.volando = false; }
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
      gravedad = moverEnAire(l, e, obj, sim);
      break;
    }
    case E.BALANCEO:
      gravedad = procesarBalanceo(l, e, sim, obj);
      break;
    case E.PARED:
      gravedad = procesarPared(l, e, sim, obj);
      break;
    case E.ATAQUE:
      gravedad = procesarAtaque(l, e, sim, obj);
      break;
    case E.ESQUIVA: {
      const cfg = m.esquiva;
      const t = l.f / cfg.frames;
      const v = cfg.vel * (t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45));
      l.vel.x = l.esquivaDir.x * v; l.vel.z = l.esquivaDir.z * v;
      l.trasEsquiva = 14;
      if (l.f >= cfg.frames - 5 && intentarAccion(l, e, sim, obj, { soloAtaques: true })) break;
      if (l.f >= cfg.frames) {
        const mag = Math.hypot(e.mx, e.mz);
        l.rodadaSuelo = false;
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
        setEstado(l, l.volando ? E.VUELO : E.CAIDA);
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
      if (l.volando) {
        // En vuelo los golpes ligeros empujan sin derribar.
        gravedad = 0; l.vel.y *= 0.8;
        if (--l.hitstun <= 0) { l.combo = 0; setEstado(l, E.VUELO); }
        break;
      }
      if (!l.enSuelo) { setEstado(l, E.LANZADO); break; }
      if (--l.hitstun <= 0) { l.combo = 0; setEstado(l, E.IDLE); }
      break;
    case E.AGARRADO: {
      // La posición la impone el agarre (Simulacion.actualizarAgarres).
      gravedad = 0;
      const quien = l.agarradoPor ? sim.luchador(l.agarradoPor) : null;
      if (!quien || quien.agarrando !== l.id || l.f > 300) {
        l.agarradoPor = null;
        l.estado = E.LANZADO; l.f = 0; l.hitstun = 18; l.vel.y = 3; l.enSuelo = false;
      }
      break;
    }
    case E.LANZADO:
      // 0.10: cuantos más golpes lleva el combo, más rápido cae (límite natural de malabares).
      gravedad = COMBATE.gravedadLanzado * (1 + 0.07 * Math.min(10, Math.max(0, (l.combo ?? 0) - 2)));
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
      // 0.10 · Recuperación activa: en el suelo, esquiva + dirección = rodar y levantarse
      // lejos (intangible). Sin dirección: se levanta en el sitio antes.
      if (l.f >= 8 && l.buffer.esquiva > 0 && l.hp > 0) {
        l.buffer.esquiva = 0; l.combo = 0;
        const mag = Math.hypot(e.mx ?? 0, e.mz ?? 0);
        if (mag > 0.3) {
          l.esquivaDir = { x: e.mx / mag, y: 0, z: e.mz / mag };
          setEstado(l, E.ESQUIVA); l.rodadaSuelo = true;
          sim.emitir({ tipo: "recuperacionActiva", luchador: l.id, punto: copiar(l.pos) });
        } else setEstado(l, E.LEVANTARSE);
        break;
      }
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

// Transiciones que dependen del resultado de la física (aterrizajes, cuerda del balanceo).
export function despuesDeFisica(l, sim) {
  if (l.estado === E.BALANCEO && l.ancla && !l.aterrizo) {
    // Restricción de cuerda: el tentáculo no se estira.
    const dx = l.pos.x - l.ancla.x, dy = l.pos.y - l.ancla.y, dz = l.pos.z - l.ancla.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > l.largoCuerda) {
      const nx = dx / d, ny = dy / d, nz = dz / d;
      l.pos.x = l.ancla.x + nx * l.largoCuerda; l.pos.y = l.ancla.y + ny * l.largoCuerda; l.pos.z = l.ancla.z + nz * l.largoCuerda;
      const vr = l.vel.x * nx + l.vel.y * ny + l.vel.z * nz;
      if (vr > 0) { l.vel.x -= vr * nx; l.vel.y -= vr * ny; l.vel.z -= vr * nz; }
    }
  }
  if (!l.aterrizo) return;
  l.saltosUsados = 0; l.saltoParedHecho = false;
  l.dashesAereos = 0;
  l.balanceos = 0;
  const pesado = l.def.movilidad.aterrizajePesado && l.velImpacto < -l.def.movilidad.aterrizajePesado;
  if (pesado) sim.emitir({ tipo: "temblor", fuerza: Math.min(1, -l.velImpacto / 30), punto: copiar(l.pos), aterrizaje: true, luchador: l.id });
  switch (l.estado) {
    case E.SALTO: case E.CAIDA: case E.VUELO: case E.DASH_AEREO: case E.RECUPERACION_AEREA: case E.BALANCEO: case E.PARED:
      l.volando = false; l.ancla = null;
      l.framesAterrizaje = COMBATE.framesAterrizaje + (pesado ? 6 : 0);
      setEstado(l, E.ATERRIZAJE);
      sim.emitir({ tipo: "aterrizaje", luchador: l.id, punto: copiar(l.pos), pesado });
      break;
    case E.ATAQUE: {
      const a = l.ataque;
      if (a?.alAterrizar && l.f > 2) {
        // Habilidades de salto: al tocar el suelo encadenan su ataque de impacto.
        l.volando = false;
        l.ataque = null;
        iniciarAtaque(l, a.alAterrizar, sim, sim.objetivoDe(l));
      } else if (a?.aereo && l.f > 2) {
        l.volando = false;
        l.framesAterrizaje = COMBATE.framesAterrizaje + 5;
        l.ataque = null;
        setEstado(l, E.ATERRIZAJE);
      }
      break;
    }
    case E.LANZADO:
      if (l.derribar || l.hp <= 0) {
        l.derribar = false;
        setEstado(l, E.DERRIBADO);
        sim.emitir({ tipo: "caida", luchador: l.id, punto: copiar(l.pos), fuerza: Math.min(1, -l.velImpacto / 18) });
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
  if (l.estado === E.ATAQUE) {
    if (l.volando && !l.ataque?.caeEnVuelo) return 0;
    return l.ataque?.aereo || l.ataque?.avance3D || l.ataque?.alAterrizar ? l.ataque.gravedadAerea : 1;
  }
  if (l.estado === E.DASH_AEREO) return 0;
  return 1;
}

// ---------------------------------------------------------------- movimiento
function factorVelocidad(l) {
  if (l.efectos.atrapado > 0) return 0;
  let k = l.efectos.lento > 0 ? 0.45 : 1;
  if (l.efectos.furiaGamma > 0) k *= 1.15;
  return k;
}

function moverEnSuelo(l, e, obj) {
  const m = l.def.movilidad;
  const mag = Math.min(1, Math.hypot(e.mx, e.mz));
  const moviendo = mag > 0.15;
  const corriendo = e.correr && mag > 0.3 && l.efectos.lento <= 0;
  const vmax = (corriendo ? m.correr : m.caminar) * mag * factorVelocidad(l);
  const nx = moviendo ? e.mx / Math.hypot(e.mx, e.mz) : 0;
  const nz = moviendo ? e.mz / Math.hypot(e.mx, e.mz) : 0;
  acelerarHacia(l, nx * vmax, nz * vmax, moviendo ? m.aceleracion : m.friccion);
  if (l.lockOn && obj && !corriendo) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.25 * (m.giro ?? 1));
  else if (moviendo) l.yaw = girarHacia(l.yaw, Math.atan2(nx, nz), 0.28 * (m.giro ?? 1));
  setEstado(l, moviendo && vmax > 0 ? (corriendo ? E.CORRER : E.MOVER) : E.IDLE);
}

function moverEnAire(l, e, obj, sim) {
  const m = l.def.movilidad;
  const mag = Math.min(1, Math.hypot(e.mx, e.mz));
  let gravedad = 1;
  const vuelo = m.vuelo;

  // --- Levitación (Magneto): vuelo continuo con hover, ascenso, descenso y aceleración.
  if (vuelo?.modo === "levitacion" && l.volando) {
    setEstado(l, E.VUELO);
    const objetivoVy = e.saltoMantener ? vuelo.velSubida : e.descender ? -vuelo.velBajada : 0;
    l.vel.y += (objetivoVy - l.vel.y) * 0.14;
    const vmax = vuelo.velHorizontal * (e.correr ? vuelo.multAceleracion : 1) * mag * factorVelocidad(l);
    if (mag > 0.15) acelerarHacia(l, (e.mx / Math.hypot(e.mx, e.mz)) * vmax, (e.mz / Math.hypot(e.mx, e.mz)) * vmax, vuelo.aceleracion);
    else friccion(l, vuelo.aceleracion * 0.6);
    l.combustible = Math.max(0, l.combustible - 1);
    if (l.combustible <= 0 || l.efectos.sinVuelo > 0 || (vuelo.requiereArma && l.armaFuera?.[vuelo.requiereArma] != null)) { l.volando = false; setEstado(l, E.CAIDA); sim.emitir({ tipo: "finVuelo", luchador: l.id, punto: copiar(l.pos) }); }
    if (l.lockOn && obj) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.2);
    else if (l.apunte) l.yaw = girarHacia(l.yaw, Math.atan2(l.apunte.x, l.apunte.z), 0.2);
    // Altura máxima de vuelo (techo del escenario).
    if (l.pos.y > (vuelo.alturaMax ?? 14) && l.vel.y > 0) l.vel.y = 0;
    return 0;
  }

  // --- Adherirse a una pared escalable (Venom).
  if (m.pared && l.paredReciente > 0 && l.paredId && l.normalPared && l.efectos.atrapado <= 0) {
    const n = l.normalPared;
    const haciaPared = mag > 0.2 ? -(e.mx * n.x + e.mz * n.z) / Math.max(mag, 1e-3) : 0;
    if (haciaPared > 0.45 && l.pos.y < l.paredAlto - 0.4) {
      setEstado(l, E.PARED);
      l.vel.x = 0; l.vel.y = 0; l.vel.z = 0;
      l.yaw = Math.atan2(-n.x, -n.z);
      l.saltosUsados = 1; l.dashesAereos = 0; l.balanceos = 0;
      sim.emitir({ tipo: "pared", luchador: l.id, punto: copiar(l.pos) });
      return 0;
    }
  }

  // --- 0.11 · Agarre de bordes (todos): en el aire, empujando contra un volumen cuyo tope
  // queda al alcance de las manos, sube a la cornisa (techos de salas, terrazas, contenedores,
  // podios). No vale para parapetos ni barandas (evita trepar hacia el vacío).
  if (l.paredReciente > 0 && l.normalPared && l.paredBorde && !l.volando && l.vel.y <= 4.5 && l.efectos.atrapado <= 0) {
    const n = l.normalPared;
    const hacia = mag > 0.2 ? -(e.mx * n.x + e.mz * n.z) / Math.max(mag, 1e-3) : 0;
    const falta = l.paredAlto - l.pos.y;
    if (hacia > 0.5 && falta > 0.45 && falta < l.def.hurtbox.alto * 0.72) {
      const r = l.def.hurtbox.radio + 0.3;
      l.pos.y = l.paredAlto + 0.05; l.pos.x -= n.x * r; l.pos.z -= n.z * r;
      l.vel.x = -n.x * 1.5; l.vel.y = 0; l.vel.z = -n.z * 1.5;
      l.normalPared = null; l.paredReciente = 0;
      setEstado(l, E.CAIDA);
      sim.emitir({ tipo: "bordeTrepado", luchador: l.id, punto: copiar(l.pos) });
      return 1;
    }
  }
  // --- 0.11 · Salto de pared (ágiles: Wolverine, Black Panther, Daredevil, Deadpool).
  if (m.saltoPared && l.paredReciente > 0 && l.normalPared && l.buffer.salto > 0 && !l.saltoParedHecho && !l.volando) {
    const n = l.normalPared;
    l.buffer.salto = 0; l.saltoParedHecho = true;
    l.vel.x = n.x * 5.5; l.vel.z = n.z * 5.5; l.vel.y = Math.max(l.vel.y, m.salto * 1.02);
    l.yaw = Math.atan2(n.x, n.z);
    setEstado(l, E.SALTO);
    sim.emitir({ tipo: "saltoPared", luchador: l.id, punto: copiar(l.pos) });
    return 1;
  }

  // --- Propulsión (Iron Man): mantener salto consume combustible y sube.
  const puedeVolar = vuelo && vuelo.modo !== "levitacion" && e.saltoMantener && l.combustible > 0 && l.saltosUsados >= m.saltos && (l.estado === E.VUELO || l.f > 4);
  if (puedeVolar) {
    setEstado(l, E.VUELO);
    l.vel.y = Math.min(vuelo.velSubidaMax, l.vel.y + vuelo.empuje * DT);
    l.combustible--;
  } else if (l.estado === E.VUELO && e.descender && vuelo) {
    // Descenso controlado en vuelo (Ctrl): baja sin perder el control horizontal.
    if (l.vel.y > 0) l.vel.y *= 0.5;
    l.vel.y = Math.max(-vuelo.velSubidaMax * 1.4, l.vel.y - vuelo.empuje * 1.5 * DT);
    gravedad = 0;
  } else if (l.estado === E.VUELO) {
    setEstado(l, E.CAIDA);
  } else if (l.estado === E.SALTO && l.vel.y < 0) {
    setEstado(l, E.CAIDA);
  }
  if (e.descender && l.estado !== E.VUELO && l.vel.y < 2) gravedad = 2.2; // caída rápida
  if (mag > 0.15) {
    const ctrl = m.controlAereo + (l.estado === E.VUELO ? vuelo.controlAereoExtra : 0);
    const vmax = (l.estado === E.VUELO ? m.correr : m.caminar * 1.15) * mag * Math.max(0.3, factorVelocidad(l));
    acelerarHacia(l, (e.mx / Math.hypot(e.mx, e.mz)) * vmax, (e.mz / Math.hypot(e.mx, e.mz)) * vmax, ctrl);
  }
  if (l.lockOn && obj) l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.2);
  else if (mag > 0.15) l.yaw = girarHacia(l.yaw, Math.atan2(e.mx, e.mz), 0.2);
  return gravedad;
}

// ----------------------------------------------------------- balanceo (Venom)
function iniciarBalanceo(l, e, sim) {
  const b = l.def.movilidad.balanceo;
  const mag = Math.hypot(e.mx ?? 0, e.mz ?? 0);
  let dir;
  if (mag > 0.2) dir = { x: e.mx / mag, z: e.mz / mag };
  else if (l.apunte && Math.hypot(l.apunte.x, l.apunte.z) > 0.2) { const h = Math.hypot(l.apunte.x, l.apunte.z); dir = { x: l.apunte.x / h, z: l.apunte.z / h }; }
  else dir = adelante(l.yaw);
  // 0.7: se engancha a un punto real del escenario (torre, pasarela, depósito, cartel,
  // losas o muros de poder) si hay uno adelante y arriba; si no, a los edificios vecinos.
  const real = sim.mejorAncla?.(l, dir, { alcance: b.alcance, alturaMin: 2 });
  const ancla = real ? { ...real, real: true } : { x: l.pos.x + dir.x * b.alcance, y: Math.max(l.pos.y + b.altura, b.alturaMinima ?? 6), z: l.pos.z + dir.z * b.alcance };
  if (real) { const h = Math.hypot(real.x - l.pos.x, real.z - l.pos.z) || 1; dir = { x: (real.x - l.pos.x) / h, z: (real.z - l.pos.z) / h }; }
  l.ancla = ancla;
  l.dirBalanceo = dir;
  l.largoCuerda = Math.hypot(ancla.x - l.pos.x, ancla.y - l.pos.y, ancla.z - l.pos.z);
  l.balanceos++;
  l.vel.x = dir.x * Math.max(6, Math.hypot(l.vel.x, l.vel.z)); l.vel.z = dir.z * Math.max(6, Math.hypot(l.vel.x, l.vel.z));
  l.vel.y = Math.min(l.vel.y, 0);
  l.yaw = Math.atan2(dir.x, dir.z);
  l.estado = E.BALANCEO; l.f = 0;
  sim.emitir({ tipo: "balanceo", luchador: l.id, ancla: copiar(ancla), punto: copiar(l.pos) });
  return true;
}

function procesarBalanceo(l, e, sim, obj) {
  const b = l.def.movilidad.balanceo;
  const dir = l.dirBalanceo;
  // Impulso en la parte baja del arco (bombeo) y control lateral leve.
  const mag = Math.hypot(e.mx, e.mz);
  if (mag > 0.15) { l.vel.x += (e.mx / mag) * 6 * DT; l.vel.z += (e.mz / mag) * 6 * DT; }
  l.vel.x += dir.x * b.empuje * DT; l.vel.z += dir.z * b.empuje * DT;
  if (Math.hypot(l.vel.x, l.vel.z) > 1) l.yaw = girarHacia(l.yaw, Math.atan2(l.vel.x, l.vel.z), 0.25);
  const pasado = (l.pos.x - l.ancla.x) * dir.x + (l.pos.z - l.ancla.z) * dir.z > b.alcance * 0.35;
  const soltar = l.f >= b.frames || pasado || (l.buffer.salto > 0 && l.f > 8);
  if (l.f > 6 && intentarAccion(l, e, sim, obj, { soloAtaques: true })) { l.ancla = null; sim.emitir({ tipo: "finBalanceo", luchador: l.id }); return gravedadActual(l); }
  if (soltar) {
    l.buffer.salto = 0;
    l.vel.x += dir.x * b.impulso * 0.45; l.vel.z += dir.z * b.impulso * 0.45; l.vel.y = Math.max(l.vel.y, 0) + b.impulso * 0.6;
    l.ancla = null;
    l.estado = E.SALTO; l.f = 0;
    sim.emitir({ tipo: "finBalanceo", luchador: l.id, punto: copiar(l.pos) });
    return 1;
  }
  return 1;
}

// --------------------------------------------------------------- pared (Venom)
function procesarPared(l, e, sim, obj) {
  const n = l.normalPared;
  if (!n) { setEstado(l, E.CAIDA); return 1; }
  const mag = Math.hypot(e.mx, e.mz);
  const haciaPared = mag > 0.2 ? -(e.mx * n.x + e.mz * n.z) / mag : 0;
  const lateral = mag > 0.2 ? (e.mx * -n.z + e.mz * n.x) / mag : 0;
  // Trepar (empujar hacia la pared), bajar (alejarse suavemente) o desplazarse de lado.
  l.vel.y = haciaPared > 0.3 ? 4.8 : haciaPared < -0.6 ? -3 : -0.4;
  l.vel.x = -n.x * 1.2 + -n.z * lateral * 3;
  l.vel.z = -n.z * 1.2 + n.x * lateral * 3;
  l.yaw = Math.atan2(-n.x, -n.z);
  if (intentarAccion(l, e, sim, obj, { soloAtaques: true })) { l.normalPared = null; return gravedadActual(l); }
  if (l.buffer.salto > 0) {
    // Salto de pared: se impulsa hacia fuera y arriba.
    l.buffer.salto = 0;
    l.vel.x = n.x * 8; l.vel.z = n.z * 8; l.vel.y = 10.5;
    l.yaw = Math.atan2(n.x, n.z);
    l.saltosUsados = 1; l.normalPared = null;
    l.estado = E.SALTO; l.f = 0; l.enSuelo = false;
    sim.emitir({ tipo: "saltoPared", luchador: l.id, punto: copiar(l.pos) });
    return 1;
  }
  if (l.pos.y >= l.paredAlto - 0.35) {
    // Coronar: sube al techo del obstáculo.
    l.pos.y = l.paredAlto + 0.05;
    l.pos.x -= n.x * 0.9; l.pos.z -= n.z * 0.9;
    l.vel.x = 0; l.vel.y = 0; l.vel.z = 0; l.normalPared = null;
    l.estado = E.CAIDA; l.f = 0;
    return 1;
  }
  if (haciaPared < -0.6 && mag > 0.5 && l.f > 6) { l.normalPared = null; setEstado(l, E.CAIDA); return 1; }
  if (!(l.paredReciente > 0) && l.f > 2) { l.normalPared = null; setEstado(l, E.CAIDA); return 1; }
  if (l.f > 360) { l.normalPared = null; setEstado(l, E.CAIDA); return 1; }
  return 0;
}

// ---------------------------------------------------------------- acciones
// 0.9 · Contextos de inicio: el mismo botón da ataques distintos según lo que esté
// haciendo el personaje. Orden de prioridad: tras esquiva (contraataque) → en carrera →
// alejándose del rival («atrás»: barridos/antiaéreos) → lanzador ya conectado en el aire
// (persecución) → contexto base (suelo/aire).
export function contextoInicio(l, e, obj) {
  const I = l.def.inicio;
  const ctxs = [];
  if (l.enSuelo) {
    if ((l.trasEsquiva ?? 0) > 0 && I.contra) ctxs.push("contra");
    const vh = Math.hypot(l.vel.x, l.vel.z);
    if (I.carrera && (l.estado === E.CORRER || vh > l.def.movilidad.caminar * 1.2)) ctxs.push("carrera");
    if (I.atras && obj && e && Math.hypot(e.mx ?? 0, e.mz ?? 0) > 0.5) {
      const dx = obj.pos.x - l.pos.x, dz = obj.pos.z - l.pos.z, d = Math.hypot(dx, dz) || 1;
      if (((e.mx ?? 0) * dx + (e.mz ?? 0) * dz) / d / Math.hypot(e.mx, e.mz) < -0.6 && d < 5) ctxs.push("atras");
    }
    ctxs.push("suelo");
  } else {
    if (I.persecucion && obj && (obj.estado === E.LANZADO) && obj.ultimoAtacante === l.id) ctxs.push("persecucion");
    if (I.descenso && e?.descender) ctxs.push("descenso");
    ctxs.push("aire");
  }
  return ctxs;
}
export function idInicio(l, e, obj, b) {
  for (const c of contextoInicio(l, e, obj)) { const id = l.def.inicio[c]?.[b]; if (id) return id; }
  return null;
}

function intentarAccion(l, e, sim, obj, { soloAtaques = false } = {}) {
  for (const b of BOTONES_ATAQUE) {
    if (l.buffer[b] > 0) {
      const id = idInicio(l, e, obj, b);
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

// Condiciones de las variantes de un ataque (`alternativa`).
// El arma está fuera solo si su entidad sigue existiendo (si no, se limpia la marca).
function armaFueraValida(l, sim, clase) {
  const id = l.armaFuera?.[clase];
  if (id == null) return false;
  if (sim.entidades.some((e) => e.id === id)) return true;
  delete l.armaFuera[clase];
  return false;
}

const CONDICIONES = {
  tieneObjetos: (l, sim) => controladosPor(sim, l).length > 0,
  sinObjetos: (l, sim) => controladosPor(sim, l).length === 0,
  volando: (l) => l.volando,
  // 0.6: armas que dejan la mano (Mjolnir, bastón), modo de arma (Deadpool), munición.
  sinMartillo: (l, sim) => armaFueraValida(l, sim, "mjolnir"),
  sinBaston: (l, sim) => armaFueraValida(l, sim, "baston"),
  pistolas: (l) => l.armaActiva === "pistolas",
  sinMunicion: (l) => l.def.recurso === "municion" && l.recurso < 1,
  conDrones: (l, sim) => sim.entidades.some((e) => e.tipo === "dron" && e.duenio === l.id),
  sinDrones: (l, sim) => !sim.entidades.some((e) => e.tipo === "dron" && e.duenio === l.id),
  enCombustion: (l) => l.efectos.combustion > 0,
  cargaLlena: (l) => l.recurso >= 60,
};

export function iniciarAtaque(l, id, sim, obj, boton = null) {
  let a = l.def.ataques[id];
  if (!a) return false;
  // Alternativas encadenadas (p. ej. Deadpool: pistolas → sin munición → recarga).
  for (let i = 0; i < 3 && a.alternativa && CONDICIONES[a.alternativa.si]?.(l, sim); i++) a = l.def.ataques[a.alternativa.ataque] ?? a;

  const cd = boton && boton in l.enfriamiento && a.cooldown ? boton : null;
  if (cd && l.enfriamiento[cd] > 0) {
    sim.emitir({ tipo: "enEnfriamiento", luchador: l.id, boton: cd, restante: l.enfriamiento[cd] });
    return false;
  }
  if (a.costo > l.energia) {
    sim.emitir({ tipo: "sinEnergia", luchador: l.id, ataque: a.id });
    return false;
  }
  if (a.costoRecurso && l.recurso < a.costoRecurso) {
    sim.emitir({ tipo: "sinRecurso", luchador: l.id, ataque: a.id, recurso: l.def.recurso });
    return false;
  }
  l.energia -= a.costo;
  if (a.costoRecurso) l.recurso -= a.costoRecurso;

  if (cd && a.cooldown) l.enfriamiento[cd] = a.cooldown;
  // 0.10: el golpe que sigue a un contraataque o a un ataque en carrera también entra guiado.
  l.entradaGuiada = !!l.ataque && ['contra', 'carrera'].includes(l.ataque.tipoMovimiento);
  l.ataque = a;
  // 0.10 · Remate direccional: la dirección del stick al iniciar decide hacia dónde sale el rival.
  { const m = l.entradaMov ?? { x: 0, z: 0 }, n = Math.hypot(m.x, m.z); l.dirRemate = n > 0.5 ? { x: m.x / n, z: m.z / n } : null; }
  l.golpesHechos = [];
  l.conectado = false;
  l.lanzo = null;
  l.carga = 0;
  l.estado = E.ATAQUE;
  l.f = 0;
  if (a.aereo && !l.volando) {
    l.vel.y = Math.max(l.vel.y, 0) * 0.35;
    l.vel.x *= 0.5; l.vel.z *= 0.5;
  } else if (l.volando) {
    l.vel.y *= 0.3;
  }
  orientarAtaque(l, obj);
  if (a.definitivo) {
    sim.iniciarCinematica(l, a);
  }
  sim.emitir({ tipo: "ataque", luchador: l.id, ataque: a.id });
  // Sentido arácnido: los rivales con ese sentido perciben el inicio de un ataque cercano.
  if (a.startup > 0) for (const v of sim.luchadores) {
    if (v.equipo === l.equipo || !v.def.sentidoAracnido || v.hp <= 0) continue;
    if (distXZ(v.pos, l.pos) > (a.alcance > 4 ? 18 : 7)) continue;
    v.efectos.sentido = Math.max(v.efectos.sentido, Math.min(30, a.startup + 6));
    sim.emitir({ tipo: "sentidoAracnido", luchador: v.id, amenaza: l.id });
  }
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
    const dx = obj.pos.x - l.pos.x, dy = obj.pos.y + obj.def.hurtbox.alto * 0.5 - (l.pos.y + l.def.hurtbox.alto * 0.62), dz = obj.pos.z - l.pos.z;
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
  // Ataques cargados: mientras se mantiene el botón, el ataque se queda en la
  // ventana de carga (hasta `carga.frames`); al soltar continúa con más daño/alcance.
  if (a.carga && e !== entradaNeutra && e.pesadoMantener && l.f > a.carga.desde && l.carga < 1) {
    l.f = a.carga.desde;
    l.carga = Math.min(1, l.carga + 1 / a.carga.frames);
    if (l.carga >= 1) sim.emitir({ tipo: "cargaCompleta", luchador: l.id, punto: copiar(l.pos) });
  }
  const f = l.f;
  const m = l.def.movilidad;

  if (obj && l.magnetizado && f <= a.rastreo) {
    l.yaw = girarHacia(l.yaw, anguloHacia(l.pos, obj.pos), 0.3);
    // La dirección 3D también sigue al rival mientras dura el rastreo.
    const dx = obj.pos.x - l.pos.x, dy = obj.pos.y + obj.def.hurtbox.alto * 0.5 - (l.pos.y + l.def.hurtbox.alto * 0.62), dz = obj.pos.z - l.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    l.dirAtaque = { x: dx / d, y: dy / d, z: dz / d };
  } else if (a.sigueMira && l.apunte && e !== entradaNeutra) {
    // Tentáculos/láseres sostenidos: la dirección sigue a la mira en tiempo real.
    l.dirAtaque = { ...l.apunte };
    l.yaw = girarHacia(l.yaw, Math.atan2(l.apunte.x, l.apunte.z), 0.25);
  }

  const tramo = a.avance.find((t) => f >= t.desde && f <= t.hasta);
  // 0.10 · Root motion controlado: el desplazamiento horizontal que recorre la pelvis en el
  // clip (tabla de sockets) mueve al luchador en la simulación (con colisiones). El render
  // ancla la pelvis a la raíz, así que el movimiento no se aplica dos veces y los pies no
  // patinan. Los tramos de `avance` fijan una velocidad mínima hacia delante (embestidas,
  // ataques en carrera) cuando el clip no avanza lo suficiente.
  const rm = !a.avance3D && !a.sinRootMotion && l.enSuelo ? deltaRaiz(l.def, a, f) : null;
  const fw = adelante(l.yaw), lat = { x: fw.z, z: -fw.x };   // izquierda del personaje
  let vAdel = rm ? rm.z * 60 * (a.escalaRaiz ?? 1) : null, vLat = rm ? rm.x * 60 * (a.escalaRaiz ?? 1) : 0;
  if (tramo && !a.avance3D) vAdel = Math.max(vAdel ?? 0, tramo.vel);
  // 0.10 · Entrada guiada: contraataques y ataques en carrera cierran la distancia hasta el
  // rival que tienen delante, para que el primer golpe llegue en el frame que se ve.
  const g0 = a.golpes[0];
  if (obj && g0 && l.enSuelo && !a.avance3D && (a.tipoMovimiento === "contra" || a.tipoMovimiento === "carrera" || a.acercar || l.entradaGuiada) && f < g0.desde) {
    const dx = obj.pos.x - l.pos.x, dz = obj.pos.z - l.pos.z, d = Math.hypot(dx, dz) || 1;
    const alinea = (dx * fw.x + dz * fw.z) / d;
    const alcance = radioCuerpo(l.def) + radioCuerpo(obj.def) + (l.entradaGuiada && !["contra", "carrera"].includes(a.tipoMovimiento) ? 0.8 : 0.45);
    if (alinea > 0.65 && d < 7 && d > alcance && Math.abs(obj.pos.y - l.pos.y) < 1.5) {
      const vNec = Math.min(13, ((d - alcance) * 60) / Math.max(1, g0.desde - f));
      vAdel = Math.max(vAdel ?? 0, vNec);
    }
  }
  if (vAdel != null && obj && !a.atraviesa) {
    // 0.10: cerca del rival no se frena en seco: puede empujar (la separación de cuerpos
    // resuelve) y acompaña a la víctima si retrocede por el golpe.
    const d = distXZ(l.pos, obj.pos), contacto = radioCuerpo(l.def) + radioCuerpo(obj.def) + 0.1;
    if (d < contacto) vAdel = Math.min(vAdel, Math.max(0, obj.vel.x * fw.x + obj.vel.z * fw.z) + 1.2);
  }
  if (tramo && a.avance3D && l.dirAtaque) {
    // Habilidad de movilidad: sigue la mira en 3D (permite subir o bajar en el aire).
    const d = l.dirAtaque, v = tramo.vel;
    l.vel.x = d.x * v; l.vel.z = d.z * v;
    l.vel.y = l.enSuelo ? Math.max(0, d.y * v) : d.y * v;
    if (l.vel.y > 0) l.enSuelo = false;
  } else if (vAdel != null && (Math.abs(vAdel) > 0.05 || Math.abs(vLat) > 0.05 || tramo)) {
    let vx = fw.x * vAdel + lat.x * vLat, vz = fw.z * vAdel + lat.z * vLat;
    // El jugador conserva parte del control: dirección del stick sumada (ataques móviles).
    if (a.movil > 0 && e !== entradaNeutra) {
      const mag = Math.min(1, Math.hypot(e.mx, e.mz)), n = Math.hypot(e.mx, e.mz) || 1;
      const vm = m.caminar * a.movil * mag * factorVelocidad(l);
      if (mag > 0.15) { vx += (e.mx / n) * vm; vz += (e.mz / n) * vm; }
    }
    l.vel.x = vx; l.vel.z = vz;
  } else if (a.movil > 0 && (l.enSuelo || l.volando) && e !== entradaNeutra) {
    // El ataque no bloquea el movimiento: se conserva parte del control de desplazamiento.
    const mag = Math.min(1, Math.hypot(e.mx, e.mz));
    const base = l.volando ? m.vuelo.velHorizontal : m.caminar;
    const vmax = base * a.movil * mag * factorVelocidad(l);
    const n = mag > 0.15 ? Math.hypot(e.mx, e.mz) : 1;
    acelerarHacia(l, mag > 0.15 ? (e.mx / n) * vmax : 0, mag > 0.15 ? (e.mz / n) * vmax : 0, m.aceleracion);
    if (l.volando) l.vel.y *= 0.9;
  } else if (l.enSuelo) {
    friccion(l, m.friccion * 1.2);
  } else if (!a.alAterrizar) {
    friccion(l, 4);
  }

  if (a.proyectil && f === a.proyectil.frame) sim.lanzarProyectil(l, a.proyectil, obj);
  if (a.proyectiles) for (const p of a.proyectiles) if (p.frame === f) sim.lanzarProyectil(l, p, obj);
  if (a.acciones) for (const ac of a.acciones) {
    if (ac.frame === f || (ac.desde != null && f >= ac.desde && f <= ac.hasta)) ejecutarAccion(sim, l, ac, obj);
  }

  // Cancelaciones: tras conectar (golpe o bloqueo) se puede encadenar.
  if (l.conectado && f > 1 && !l.agarrando) {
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
  // Cadena sin conectar: algunas cadenas (proyectiles de Magneto) siguen aunque fallen.
  if (!l.conectado && a.cadenaLibre && f >= a.cadenaLibre) {
    for (const b of ["L", "H"]) {
      if (l.buffer[b] <= 0 || !a.siguiente[b]) continue;
      l.buffer[b] = 0;
      if (iniciarAtaque(l, a.siguiente[b], sim, obj)) return gravedadActual(l);
    }
  }

  // 0.9 · Salida con movimiento: pasada la mitad de la recuperación, mover el stick
  // cancela el ataque (no se queda plantado tras golpear). Saltar también.
  if (!a.definitivo && !l.agarrando && !a.sinSalida && !(a.movil > 0) && e !== entradaNeutra && !BOTONES_ATAQUE.some((b) => l.buffer[b] > 0) && f > a.finActivo + Math.max(3, Math.round(a.recovery * 0.45))) {
    if (Math.hypot(e.mx ?? 0, e.mz ?? 0) > 0.5 && l.enSuelo) {
      l.ataque = null; setEstado(l, E.MOVER); return 1;
    }
    if (l.buffer.salto > 0 && l.enSuelo) {
      l.ataque = null;
      if (saltar(l, e, sim, obj)) { l.buffer.salto = 0; return 1; }
      l.ataque = a;
    }
  }
  // Cancelación universal a esquiva durante la recuperación (salvo definitivos y agarres).
  if (!a.definitivo && !l.agarrando && f > a.finActivo && l.buffer.esquiva > 0) {
    l.ataque = null;
    if (iniciarEsquiva(l, e, sim, obj)) { l.buffer.esquiva = 0; return 1; }
    l.ataque = a;
  }

  if (f >= a.duracion) {
    if (a.alAterrizar && !l.enSuelo) {
      // Habilidad de salto todavía en el aire: mantiene el último segmento (caída).
      l.f = a.duracion - 1;
      return a.gravedadAerea;
    }
    l.ataque = null;
    if (l.agarrando) { const v = sim.luchador(l.agarrando); if (v) v.agarradoPor = null; l.agarrando = null; }
    setEstado(l, l.enSuelo ? E.IDLE : l.volando ? E.VUELO : E.CAIDA);
    return 1;
  }
  if (a.avance3D) return tramo ? 0 : 0.6;
  if (l.volando && !a.caeEnVuelo) return 0;
  return a.aereo || a.alAterrizar ? a.gravedadAerea : 1;
}

function iniciarEsquiva(l, e, sim, obj) {
  const m = l.def.movilidad;
  if (l.efectos.atrapado > 0) return false;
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
    // Esquiva perfecta con el sentido arácnido activo: intangible toda la esquiva.
    if (l.efectos.sentido > 0 && l.def.sentidoAracnido) {
      l.efectos.intangible = m.esquiva.frames + 6; l.efectos.sentido = 0;
      sim.emitir({ tipo: "esquivaPerfecta", luchador: l.id, punto: copiar(l.pos) });
    }
    return true;
  }
  // En vuelo continuo los dashes se recargan con el tiempo (reposicionamiento aéreo).
  if (l.volando && l.dashesAereos >= m.dashAereo.maxPorSalto && l.f > 30) l.dashesAereos = 0;
  if (l.dashesAereos >= m.dashAereo.maxPorSalto) return false;
  let dir;
  if (mag > 0.2) dir = { x: e.mx / mag, y: l.volando ? (e.saltoMantener ? 0.45 : e.descender ? -0.45 : 0) : 0.05, z: e.mz / mag };
  else if (obj && !l.volando) {
    // Persecución: dash aéreo dirigido al enemigo (incluye componente vertical).
    const objetivo = puntoLocal(obj.pos, 0, 0, 1.0);
    const origen = puntoLocal(l.pos, 0, 0, 1.0);
    const dx = objetivo.x - origen.x, dy = objetivo.y - origen.y, dz = objetivo.z - origen.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    dir = { x: dx / d, y: dy / d, z: dz / d };
  } else if (l.volando) {
    // Sin dirección en vuelo: retrocede (mantener distancia).
    const fw = adelante(l.yaw); dir = { x: -fw.x, y: 0.1, z: -fw.z };
  } else { const fw = adelante(l.yaw); dir = { x: fw.x, y: 0, z: fw.z }; }
  const n = Math.hypot(dir.x, dir.y, dir.z) || 1;
  dir = { x: dir.x / n, y: dir.y / n, z: dir.z / n };
  l.esquivaDir = dir;
  l.dashesAereos++;
  l.ataque = null;
  l.estado = E.DASH_AEREO; l.f = 0;
  if (Math.abs(dir.x) + Math.abs(dir.z) > 0.1 && !l.volando) l.yaw = Math.atan2(dir.x, dir.z);
  sim.emitir({ tipo: "dashAereo", luchador: l.id, punto: copiar(l.pos) });
  return true;
}

function saltar(l, e, sim, obj, persecucion = null) {
  const m = l.def.movilidad;
  const enSuelo = l.enSuelo;
  if (l.efectos.atrapado > 0) return false;
  if (!enSuelo && l.saltosUsados >= m.saltos) {
    // Recursos aéreos propios cuando se agotan los saltos.
    if (m.vuelo?.modo === "levitacion" && !l.volando && l.efectos.sinVuelo <= 0 && l.combustible > 30 && !(m.vuelo.requiereArma && l.armaFuera?.[m.vuelo.requiereArma] != null)) {
      l.volando = true;
      l.vel.y = Math.max(l.vel.y, 3.5);
      l.estado = E.VUELO; l.f = 0;
      sim.emitir({ tipo: "despegue", luchador: l.id, punto: copiar(l.pos) });
      return true;
    }
    if (m.balanceo && l.balanceos < m.balanceo.max) return iniciarBalanceo(l, e, sim);
    return false;
  }
  if (l.volando) return false;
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
      const vh = (m.saltoHorizontal ?? m.caminar) * Math.min(1, mag) * (e.correr ? 1.4 : 1);
      if (!enSuelo || Math.hypot(l.vel.x, l.vel.z) < vh) { l.vel.x = (e.mx / mag) * vh; l.vel.z = (e.mz / mag) * vh; }
    } else if (!enSuelo) { l.vel.x *= 0.5; l.vel.z *= 0.5; }
  }
  l.saltosUsados = enSuelo ? 1 : l.saltosUsados + 1;
  l.enSuelo = false;
  l.estado = E.SALTO; l.f = 0;
  sim.emitir({ tipo: enSuelo ? "salto" : "dobleSalto", luchador: l.id, punto: copiar(l.pos), pesado: !!m.aterrizajePesado });
  return true;
}

export const esLibre = (l) => ESTADOS_LIBRES.has(l.estado);
