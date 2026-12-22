// Constantes globales de la simulación. Todo el combate corre a paso fijo
// para que la frame data (startup/active/recovery) sea exacta y para que
// el mismo código pueda ejecutarse en un servidor autoritativo.
export const FPS = 60;
export const DT = 1 / FPS;

export const ESTADOS = Object.freeze({
  IDLE: "idle",
  MOVER: "mover",
  CORRER: "correr",
  SALTO: "salto",
  CAIDA: "caida",
  ATERRIZAJE: "aterrizaje",
  ESQUIVA: "esquiva",
  DASH_AEREO: "dashAereo",
  VUELO: "vuelo",
  BLOQUEO: "bloqueo",
  BLOQUEO_STUN: "bloqueoStun",
  ATAQUE: "ataque",
  GOLPEADO: "golpeado",
  LANZADO: "lanzado",
  RECUPERACION_AEREA: "recuperacionAerea",
  DERRIBADO: "derribado",
  LEVANTARSE: "levantarse",
  ATURDIDO: "aturdido",
  AGARRADO: "agarrado",
  PARED: "pared",            // adherido a una pared escalable (Venom)
  BALANCEO: "balanceo",      // columpio con tentáculo/telaraña
  KO: "ko",
  VICTORIA: "victoria",
});

// Estados desde los que el luchador puede actuar libremente.
export const ESTADOS_LIBRES = new Set([
  ESTADOS.IDLE, ESTADOS.MOVER, ESTADOS.CORRER, ESTADOS.SALTO, ESTADOS.CAIDA, ESTADOS.VUELO,
  ESTADOS.PARED, ESTADOS.BALANCEO,
]);

// Estados en los que el luchador está recibiendo daño (para el contador de combo).
export const ESTADOS_CASTIGO = new Set([
  ESTADOS.GOLPEADO, ESTADOS.LANZADO, ESTADOS.AGARRADO, ESTADOS.ATURDIDO,
]);

export const COMBATE = Object.freeze({
  bufferEntrada: 8,          // frames que se recuerda una pulsación de ataque
  ventanaParry: 6,           // frames antes del impacto en los que pulsar bloqueo = contraataque
  framesDerribado: 34,
  framesLevantarse: 30,      // con invulnerabilidad (0.9: 16 → 30, levantadas animadas)
  framesAterrizaje: 4,
  framesAturdidoParry: 26,
  framesGuardBreak: 48,
  guardiaMax: 100,
  regenGuardia: 0.35,        // por frame sin bloquear
  escaladoDanoPorGolpe: 0.075,
  escaladoDanoMin: 0.3,
  decaimientoHitstun: 0.05,
  hitstunMinFactor: 0.45,
  gravedadLanzado: 0.72,     // los lanzados flotan un poco más para permitir juggles
  multiplicadorCounter: 1.25,
  energiaMax: 100,
  regenEnergia: 0.05,        // por frame (~3/s): permite usar especiales en neutral
  framesIntro: 100,
  framesRonda: 99 * 60,        // temporizador de ronda
  framesAsistencia: 130,       // tiempo máximo en pantalla de una asistencia
  cooldownAsistencia: 600,
  framesFin: 150,
  // Protección contra combos infinitos (0.5)
  maxGolpesCombo: 18,          // al superarlo la víctima cae y queda invulnerable al levantarse
  maxLanzamientosCombo: 3,     // lanzadores por combo; el siguiente derriba
  repeticionesMax: 2,          // el mismo ataque repetido más veces en un combo reduce el hitstun a la mitad
  framesRegenerarTrasDano: 150,
});
