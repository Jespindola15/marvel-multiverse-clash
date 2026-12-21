import { COMBATE, ESTADOS, ESTADOS_CASTIGO } from "../motor/constantes.js";
import { adelante } from "../motor/vec.js";

// Resolución de un contacto hitbox→hurtbox. Devuelve el tipo de resultado
// ("impacto" | "bloqueo" | "parry" | "nada") y emite eventos en la simulación.
export function resolverContacto(sim, atacante, victima, g, { direccion, punto, proyectil = false }) {
  if (esInvulnerable(victima)) return "nada";
  if (g.agarre && (!victima.enSuelo || ESTADOS_CASTIGO.has(victima.estado) || victima.estado === ESTADOS.ESQUIVA)) {
    return "nada";
  }

  const bloqueando = (victima.estado === ESTADOS.BLOQUEO || victima.estado === ESTADOS.BLOQUEO_STUN) && victima.enSuelo;
  const frente = adelante(victima.yaw);
  // Dirección hacia el origen del golpe: si el golpe viene de delante, se puede bloquear.
  const haciaOrigen = { x: -direccion.x, z: -direccion.z };
  const deFrente = frente.x * haciaOrigen.x + frente.z * haciaOrigen.z > 0;

  if (bloqueando && deFrente && !g.agarre) {
    // Contraataque perfecto: bloqueo pulsado justo antes del impacto.
    if (victima.estado === ESTADOS.BLOQUEO && victima.framesDesdeBloqueo <= COMBATE.ventanaParry) {
      victima.hitstop = 8;
      victima.estado = ESTADOS.IDLE; victima.f = 0;
      victima.cancelLibre = 14;      // puede actuar al instante
      victima.energia = Math.min(COMBATE.energiaMax, victima.energia + 12);
      victima.guardia = Math.min(COMBATE.guardiaMax, victima.guardia + 20);
      if (!proyectil && atacante) {
        atacante.hitstop = 8;
        aturdir(atacante, COMBATE.framesAturdidoParry);
      }
      if (atacante) atacante.conectado = true;
      sim.emitir({ tipo: "parry", victima: victima.id, atacante: atacante?.id, punto });
      return "parry";
    }
    const chip = Math.round(g.dano * g.chip);
    victima.hp = Math.max(1, victima.hp - chip); // el chip no mata en esta fase
    victima.guardia -= g.desgasteGuardia;
    victima.hitstop = Math.max(2, g.hitstop - 2);
    if (atacante && !proyectil) atacante.hitstop = victima.hitstop;
    victima.estado = ESTADOS.BLOQUEO_STUN; victima.f = 0;
    victima.hitstun = g.blockstun;
    const e = Math.abs(g.empuje.h) * 0.7 + 1.5;
    victima.vel.x = direccion.x * e; victima.vel.z = direccion.z * e;
    if (atacante) {
      atacante.conectado = true;
      atacante.energia = Math.min(COMBATE.energiaMax, atacante.energia + 2);
    }
    sim.emitir({ tipo: "bloqueo", victima: victima.id, atacante: atacante?.id, punto, dano: chip });
    if (victima.guardia <= 0) {
      victima.guardia = COMBATE.guardiaMax * 0.5;
      aturdir(victima, COMBATE.framesGuardBreak);
      sim.emitir({ tipo: "guardBreak", victima: victima.id, punto });
    }
    return "bloqueo";
  }

  // --- Impacto limpio ---
  const enCombo = ESTADOS_CASTIGO.has(victima.estado) || victima.estado === ESTADOS.LANZADO;
  victima.combo = enCombo ? victima.combo + 1 : 1;
  if (!enCombo) victima.danoCombo = 0;
  const counter = victima.estado === ESTADOS.ATAQUE && victima.f <= victima.ataque.startup;
  const minEsc = atacante?.ataque?.definitivo ? 0.55 : COMBATE.escaladoDanoMin;
  const escala = Math.max(minEsc, 1 - COMBATE.escaladoDanoPorGolpe * (victima.combo - 1));
  const multCounter = counter ? COMBATE.multiplicadorCounter : 1;
  const dano = Math.round(g.dano * escala * multCounter);
  const hitstun = Math.round(g.hitstun * Math.max(COMBATE.hitstunMinFactor, 1 - COMBATE.decaimientoHitstun * (victima.combo - 1)) * multCounter);

  victima.hp = Math.max(0, victima.hp - dano);
  victima.danoCombo += dano;
  victima.hitstop = g.hitstop;
  if (atacante && !proyectil) atacante.hitstop = g.hitstop;
  victima.hitstun = hitstun;
  victima.derribar = g.derriba || victima.hp <= 0;
  victima.ataque = null;
  victima.ultimoAtacante = atacante?.id ?? null;

  const peso = victima.def.movilidad.peso;
  victima.vel.x = (direccion.x * g.empuje.h) / peso;
  victima.vel.z = (direccion.z * g.empuje.h) / peso;
  let vy = g.empuje.v;
  if (!victima.enSuelo && vy === 0) vy = 2.5; // mantener a la víctima en el aire
  if (victima.hp <= 0 && vy <= 0 && victima.enSuelo) vy = 4.5; // el golpe final siempre levanta y derriba
  if (vy !== 0) victima.vel.y = vy / Math.sqrt(peso);

  // Datos para la reacción visual: intensidad y lado del golpe (antes de reorientar).
  victima.golpeFuerte = g.hitstop >= 8 || Math.abs(g.empuje.h) >= 5 || g.lanza || g.derriba;
  {
    const s = Math.sin(victima.yaw), c = Math.cos(victima.yaw);
    // dirección DESDE la que llega el golpe, en coordenadas locales (x + = izquierda, y + = delante)
    const ox = -direccion.x, oz = -direccion.z;
    victima.ladoGolpe = { x: ox * c - oz * s, y: ox * s + oz * c };
  }
  // Orientar a la víctima hacia el golpe para que las reacciones se lean bien.
  victima.yaw = Math.atan2(-direccion.x, -direccion.z);

  if (vy > 0 || !victima.enSuelo || victima.hp <= 0) {
    victima.estado = ESTADOS.LANZADO;
    if (vy > 0) victima.enSuelo = false;
  } else {
    victima.estado = ESTADOS.GOLPEADO;
  }
  victima.f = 0;

  if (atacante) {
    atacante.conectado = true;
    if (g.lanza) atacante.lanzo = victima.id;
    atacante.energia = Math.min(COMBATE.energiaMax, atacante.energia + (atacante.ataque?.ganancia ?? 4));
    atacante.estadisticas.golpes++;
    atacante.estadisticas.mejorCombo = Math.max(atacante.estadisticas.mejorCombo, victima.combo);
  }
  victima.energia = Math.min(COMBATE.energiaMax, victima.energia + dano * 0.04);

  sim.emitir({
    tipo: "impacto", victima: victima.id, atacante: atacante?.id, punto, dano,
    fuerte: g.hitstop >= 8, counter, combo: victima.combo, lanza: g.lanza, agarre: g.agarre,
  });
  if (victima.hp <= 0) sim.emitir({ tipo: "ko", victima: victima.id, atacante: atacante?.id });
  return "impacto";
}

export function aturdir(l, frames) {
  l.estado = ESTADOS.ATURDIDO;
  l.f = 0;
  l.hitstun = frames;
  l.ataque = null;
}

export function esInvulnerable(l) {
  if (l.estado === ESTADOS.KO || l.estado === ESTADOS.DERRIBADO || l.estado === ESTADOS.LEVANTARSE) return true;
  if (l.estado === ESTADOS.RECUPERACION_AEREA) return true;
  if (l.estado === ESTADOS.ESQUIVA) {
    const [a, b] = l.def.movilidad.esquiva.invulnerable;
    return l.f >= a && l.f <= b;
  }
  if (l.estado === ESTADOS.ATAQUE && l.ataque?.invulnerable) {
    const [a, b] = l.ataque.invulnerable;
    return l.f >= a && l.f <= b;
  }
  return false;
}
