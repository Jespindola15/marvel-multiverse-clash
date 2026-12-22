import { COMBATE, ESTADOS, ESTADOS_CASTIGO } from "../motor/constantes.js";
import { adelante } from "../motor/vec.js";
import { alGolpear, alRecibir, multiplicadorDano, reduccionDano, resisteInterrupcion } from "../mecanicas/recursos.js";

// Resolución de un contacto hitbox→hurtbox. Devuelve el tipo de resultado
// ("impacto" | "bloqueo" | "parry" | "armadura" | "agarre" | "nada") y emite eventos.
// 0.8: escala de hitstop configurable (opciones → «Pausa de impacto»). Sólo se aplica a los
// golpes que congelan (≥ 2 frames); 0 lo desactiva, 1.5 lo alarga.
// 0.9: los golpes ligeros congelan menos (×0,6), los medios ×0,7 y los fuertes ×0,85;
// solo los impactos enormes (definitivos, ≥ 11 frames) conservan su pausa completa. Antes el combate pasaba el 10-13 % del
// tiempo congelado y se sentía trabado.
const hs = (sim, n) => {
  const base = n <= 5 ? n * 0.6 : n <= 7 ? n * 0.7 : n <= 10 ? n * 0.85 : n;
  return Math.max(n > 0 ? 1 : 0, Math.round(base * (sim.escalaHitstop ?? 1)));
};

export function resolverContacto(sim, atacante, victima, g, { direccion, punto, proyectil = false }) {
  if (esInvulnerable(victima)) return "nada";
  if (victima.estado === ESTADOS.AGARRADO && victima.agarradoPor !== atacante?.id) return "nada";
  if (g.agarre && (ESTADOS_CASTIGO.has(victima.estado) || victima.estado === ESTADOS.ESQUIVA || (!victima.enSuelo && !g.agarreAereo))) {
    return "nada";
  }

  const bloqueando = (victima.estado === ESTADOS.BLOQUEO || victima.estado === ESTADOS.BLOQUEO_STUN) && victima.enSuelo;
  const frente = adelante(victima.yaw);
  // Dirección hacia el origen del golpe: si el golpe viene de delante, se puede bloquear.
  const haciaOrigen = { x: -direccion.x, z: -direccion.z };
  const deFrente = frente.x * haciaOrigen.x + frente.z * haciaOrigen.z > 0;

  if (bloqueando && deFrente && !g.agarre && !g.imbloqueable) {
    // Contraataque perfecto: bloqueo pulsado justo antes del impacto.
    if (victima.estado === ESTADOS.BLOQUEO && victima.framesDesdeBloqueo <= COMBATE.ventanaParry * (victima.efectos?.radar > 0 ? 2.5 : 1)) {
      victima.hitstop = hs(sim, 8);
      victima.estado = ESTADOS.IDLE; victima.f = 0;
      victima.cancelLibre = 14;      // puede actuar al instante
      victima.energia = Math.min(COMBATE.energiaMax, victima.energia + 12);
      victima.guardia = Math.min(COMBATE.guardiaMax, victima.guardia + 20);
      if (!proyectil && atacante) {
        atacante.hitstop = hs(sim, 8);
        aturdir(atacante, COMBATE.framesAturdidoParry);
      }
      if (atacante) atacante.conectado = true;
      sim.emitir({ tipo: "parry", victima: victima.id, atacante: atacante?.id, punto });
      return "parry";
    }
    const chip = Math.round(g.dano * g.chip * (atacante ? multiplicadorDano(atacante) : 1));
    victima.hp = Math.max(1, victima.hp - chip); // el chip no mata en esta fase
    victima.guardia -= g.desgasteGuardia * (atacante?.efectos?.furiaGamma > 0 ? 1.5 : 1);
    victima.hitstop = hs(sim, Math.max(2, g.hitstop - 2));
    if (atacante && !proyectil) atacante.hitstop = victima.hitstop;
    victima.estado = ESTADOS.BLOQUEO_STUN; victima.f = 0;
    victima.hitstun = g.blockstun;
    const e = (Math.abs(g.empuje.h) * 0.7 + 1.5) / Math.sqrt(victima.def.movilidad.peso);
    victima.vel.x = direccion.x * e; victima.vel.z = direccion.z * e;
    if (atacante) {
      atacante.conectado = true;
      atacante.energia = Math.min(COMBATE.energiaMax, atacante.energia + 2);
    }
    sim.emitir({ tipo: "bloqueo", victima: victima.id, atacante: atacante?.id, punto, dano: chip });
    if (victima.guardia <= 0) {
      victima.guardia = COMBATE.guardiaMax * 0.5;
      aturdir(victima, Math.round(COMBATE.framesGuardBreak * (victima.def.resistenciaAturdimiento ?? 1)));
      sim.emitir({ tipo: "guardBreak", victima: victima.id, punto });
    }
    return "bloqueo";
  }

  // --- Agarre: la víctima queda sujeta y el atacante pasa a su secuencia de agarre.
  if (g.agarre && atacante?.ataque?.agarre) {
    victima.combo = 1; victima.danoCombo = 0; victima.lanzamientosCombo = 0; victima.historialCombo = {};
    victima.estado = ESTADOS.AGARRADO; victima.f = 0;
    victima.agarradoPor = atacante.id;
    victima.ataque = null; victima.volando = false;
    victima.hitstun = 999; victima.hitstop = hs(sim, g.hitstop);
    atacante.agarrando = victima.id;
    atacante.hitstop = hs(sim, g.hitstop);
    atacante.conectado = true;
    sim.emitir({ tipo: "agarre", victima: victima.id, atacante: atacante.id, punto });
    return "agarre";
  }

  // --- Multiplicadores de daño (furia, coraza, campo) y armadura.
  const mult = (atacante ? multiplicadorDano(atacante) : 1) * reduccionDano(victima, { proyectil });
  if (resisteInterrupcion(victima, g)) {
    const dano = Math.round(g.dano * mult * 0.75);
    victima.hp = Math.max(0, victima.hp - dano);
    victima.hitstop = hs(sim, Math.max(2, Math.round(g.hitstop * 0.5)));
    if (atacante && !proyectil) { atacante.hitstop = victima.hitstop; atacante.conectado = true; }
    alRecibir(victima, dano);
    if (atacante) alGolpear(atacante, dano);
    sim.emitir({ tipo: "armadura", victima: victima.id, atacante: atacante?.id, punto, dano });
    if (victima.hp <= 0) { victima.estado = ESTADOS.LANZADO; victima.f = 0; victima.vel.y = 4.5; victima.enSuelo = false; victima.derribar = true; sim.emitir({ tipo: "ko", victima: victima.id, atacante: atacante?.id }); }
    return "armadura";
  }

  // --- Impacto limpio ---
  const enCombo = ESTADOS_CASTIGO.has(victima.estado) || victima.estado === ESTADOS.LANZADO;
  victima.combo = enCombo ? victima.combo + 1 : 1;
  if (!enCombo) { victima.danoCombo = 0; victima.lanzamientosCombo = 0; victima.historialCombo = {}; }
  const idAtaque = atacante?.ataque?.id ?? "proyectil";
  victima.historialCombo[idAtaque] = (victima.historialCombo[idAtaque] ?? 0) + 1;
  const counter = victima.estado === ESTADOS.ATAQUE && victima.ataque && victima.f <= victima.ataque.startup;
  const minEsc = atacante?.ataque?.definitivo ? 0.55 : COMBATE.escaladoDanoMin;
  const escala = Math.max(minEsc, 1 - COMBATE.escaladoDanoPorGolpe * (victima.combo - 1));
  const multCounter = counter ? COMBATE.multiplicadorCounter : 1;
  // 0.7 · castigo aéreo: un golpe cuerpo a cuerpo limpio a quien vuela o levita hace +20 % y
  // siempre corta el vuelo (los voladores pagan el riesgo de dejarse alcanzar).
  const castigoAereo = !proyectil && !!victima.volando;
  const dano = Math.round(g.dano * escala * multCounter * mult * (castigoAereo ? 1.2 : 1));
  // Anti-infinitos: repetir el mismo ataque dentro de un combo reduce su hitstun.
  const repetido = victima.historialCombo[idAtaque] > COMBATE.repeticionesMax ? 0.5 : 1;
  const resistencia = victima.def.resistenciaGolpes ?? 1;   // Hulk: los golpes lo desestabilizan menos
  let hitstun = Math.round(g.hitstun * Math.max(COMBATE.hitstunMinFactor, 1 - COMBATE.decaimientoHitstun * (victima.combo - 1)) * multCounter * repetido * resistencia);

  victima.hp = Math.max(0, victima.hp - dano);
  victima.danoCombo += dano;
  victima.hitstop = hs(sim, g.hitstop);
  if (atacante && !proyectil) atacante.hitstop = victima.hitstop;
  victima.hitstun = hitstun;
  let lanza = g.lanza;
  if (lanza) victima.lanzamientosCombo++;
  // Límite del combo: demasiados golpes o lanzadores → la víctima cae y se recupera.
  const romper = victima.combo >= COMBATE.maxGolpesCombo || victima.lanzamientosCombo > COMBATE.maxLanzamientosCombo;
  victima.derribar = g.derriba || victima.hp <= 0 || romper;
  victima.ataque = null;
  victima.ultimoAtacante = atacante?.id ?? null;
  if (victima.agarrando) victima.agarrando = null;   // si sujetaba a alguien, lo suelta

  const peso = victima.def.movilidad.peso;
  let dir = direccion;
  if (g.atrae && atacante) {
    // Tentáculo/atracción: trae a la víctima hasta quedar a ~1,7 m del atacante.
    const dx = atacante.pos.x - victima.pos.x, dz = atacante.pos.z - victima.pos.z, d = Math.hypot(dx, dz) || 1;
    dir = { x: dx / d, z: dz / d };
    const v = Math.max(0, d - 1.7) / (16 / 60);
    victima.vel.x = dir.x * v; victima.vel.z = dir.z * v;
    victima.hitstun = Math.max(hitstun, 26);
    // 0.6: el tentáculo queda unido a la víctima mientras la arrastra (lo dibuja el render).
    victima.efectos.arrastrado = 18; victima.arrastradoPor = atacante.id;
  } else {
    // 0.10 · Remates direccionales: en los remates (fuerte/lanzador/barrido/giratorio) el
    // stick elige la salida: hacia un lado lo despide en esa dirección; hacia atrás lo
    // levanta en vertical (para perseguirlo en el aire); hacia delante, recto.
    const tipoAt = atacante?.ataque?.tipoMovimiento;
    if (atacante?.dirRemate && ["fuerte", "lanzador", "barrido", "giratorio"].includes(tipoAt) && !proyectil) {
      const fw = { x: Math.sin(atacante.yaw), z: Math.cos(atacante.yaw) }, d = atacante.dirRemate;
      const dot = d.x * fw.x + d.z * fw.z;
      if (dot < -0.4) { g = { ...g, empuje: { h: Math.min(g.empuje.h, 1.5), v: Math.max(g.empuje.v, 12) }, lanza: true }; victima.remate = "arriba"; }
      else if (dot < 0.7) { const mx = d.x + fw.x * 0.6, mz = d.z + fw.z * 0.6, n = Math.hypot(mx, mz) || 1; direccion = { ...direccion, x: mx / n, z: mz / n }; victima.remate = "lado"; }
    }
    // 0.9: empuje mínimo en suelo para que los combos desplacen a ambos luchadores (el
    // atacante acompaña con su avance) en lugar de intercambiar golpes en el sitio.
    const h = g.empuje.h > 0 && victima.enSuelo && !g.sinEmpujeMin ? Math.max(g.empuje.h, 2.6) : g.empuje.h;
    victima.vel.x = (direccion.x * h) / peso;
    victima.vel.z = (direccion.z * h) / peso;
  }
  let vy = g.empuje.v;
  if (romper && vy <= 0) vy = 3;
  // Mantener a la víctima en el aire; 0.10: decae con la longitud del combo y los proyectiles
  // casi no la sostienen (evita malabares interminables con disparos o rayos).
  if (!victima.enSuelo && vy === 0) vy = proyectil ? 0.8 : 2.5 * Math.max(0.25, 1 - 0.12 * (victima.combo - 1));
  if (victima.hp <= 0 && vy <= 0 && victima.enSuelo) vy = 4.5; // el golpe final siempre levanta y derriba
  if (vy !== 0) victima.vel.y = vy / Math.sqrt(peso);

  // Interrupción del vuelo: golpes fuertes derriban a quien vuela/levita.
  const fuerte = g.hitstop >= 8 || Math.abs(g.empuje.h) >= 5 || g.lanza || g.derriba;
  if (victima.volando && (fuerte || romper || castigoAereo)) {
    victima.volando = false;
    victima.efectos.sinVuelo = castigoAereo ? 100 : 75;
    sim.emitir({ tipo: "vueloInterrumpido", luchador: victima.id, punto });
  }
  // Efectos de estado sobre la víctima (tentáculos que atrapan, ralentizan…).
  if (g.efectoVictima) for (const [k, fr] of Object.entries(g.efectoVictima)) victima.efectos[k] = Math.max(victima.efectos[k] ?? 0, fr);

  // Datos para la reacción visual: intensidad y lado del golpe (antes de reorientar).
  victima.golpeFuerte = fuerte;
  {
    const s = Math.sin(victima.yaw), c = Math.cos(victima.yaw);
    // dirección DESDE la que llega el golpe, en coordenadas locales (x + = izquierda, y + = delante)
    const ox = -dir.x, oz = -dir.z;
    victima.ladoGolpe = { x: ox * c - oz * s, y: ox * s + oz * c };
  }
  // Orientar a la víctima hacia el golpe para que las reacciones se lean bien, salvo los
  // golpes por la espalda (0.9): conserva la orientación y reacciona hacia delante.
  victima.golpeEspalda = victima.ladoGolpe.y < -0.45 && !g.lanza && victima.enSuelo;
  if (!victima.golpeEspalda) victima.yaw = Math.atan2(-direccion.x, -direccion.z);
  victima.nivelGolpe = g.lanza || g.derriba || g.dano >= 70 ? 3 : g.dano >= 45 || Math.abs(g.empuje.h) >= 3 ? 2 : 1;

  const quedaEnAire = victima.volando && !fuerte && !castigoAereo;
  if (quedaEnAire) {
    victima.estado = ESTADOS.GOLPEADO;     // en vuelo: retrocede sin caer
    victima.vel.y = 0;
  } else if (vy > 0 || !victima.enSuelo || victima.hp <= 0) {
    victima.estado = ESTADOS.LANZADO;
    if (vy > 0) victima.enSuelo = false;
  } else {
    victima.estado = ESTADOS.GOLPEADO;
  }
  victima.f = 0;

  if (atacante) {
    atacante.conectado = true;
    if (lanza) atacante.lanzo = victima.id;
    atacante.energia = Math.min(COMBATE.energiaMax, atacante.energia + (atacante.ataque?.ganancia ?? 4));
    atacante.estadisticas.golpes++;
    atacante.estadisticas.mejorCombo = Math.max(atacante.estadisticas.mejorCombo, victima.combo);
    alGolpear(atacante, dano);
  }
  victima.energia = Math.min(COMBATE.energiaMax, victima.energia + dano * 0.04);
  alRecibir(victima, dano);

  sim.emitir({
    tipo: "impacto", victima: victima.id, atacante: atacante?.id, punto, dano,
    fuerte: g.hitstop >= 8, counter, combo: victima.combo, lanza, agarre: g.agarre, clase: g.clase ?? null,
    comboRoto: romper,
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
  if (l.efectos?.intangible > 0) return true;
  if (l.estado === ESTADOS.KO || l.estado === ESTADOS.DERRIBADO || l.estado === ESTADOS.LEVANTARSE) return true;
  if (l.estado === ESTADOS.RECUPERACION_AEREA) return true;
  if (l.estado === ESTADOS.ESQUIVA) {
    const [a, b] = l.def.movilidad.esquiva.invulnerable;
    return l.f >= a && l.f <= b;
  }
  if (l.estado === ESTADOS.DASH_AEREO && l.def.movilidad.dashAereo.invulnerable) {
    const [a, b] = l.def.movilidad.dashAereo.invulnerable;
    return l.f >= a && l.f <= b;
  }
  if (l.estado === ESTADOS.ATAQUE && l.ataque?.invulnerable) {
    const [a, b] = l.ataque.invulnerable;
    return l.f >= a && l.f <= b;
  }
  return false;
}
