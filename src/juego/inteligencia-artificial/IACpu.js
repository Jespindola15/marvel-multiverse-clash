import { ESTADOS as E, ESTADOS_CASTIGO } from "../motor/constantes.js";
import { entradaVacia } from "../motor/comandos.js";
import { crearRng, distXZ } from "../motor/vec.js";
import { controladosPor } from "../mecanicas/objetos.js";
import { puntoDentroObstaculo } from "../fisicas/fisica.js";

const THREE_CLAMP = (v, a, b) => Math.max(a, Math.min(b, v));

const DIFICULTAD = {
  facil: { reaccion: 1.6, precision: 0.55, agresividad: 0.6 },
  normal: { reaccion: 1.0, precision: 0.8, agresividad: 1.0 },
  dificil: { reaccion: 0.7, precision: 0.95, agresividad: 1.2 },
};

// CPU basada en percepción con retardo + utilidades por estilo de personaje.
// Produce exactamente el mismo tipo de comando que un jugador humano, así que
// todas las reglas del combate (frame data, cancelaciones, energía) la limitan igual.
export class IACpu {
  constructor(id, { dificultad = "normal", semilla = 99 } = {}) {
    this.id = id;
    this.cfg = DIFICULTAD[dificultad] ?? DIFICULTAD.normal;
    this.rng = crearRng(semilla);
    this.historial = [];
    this.combo = null;
    this.defensa = 0;
    this.ultimoAtaqueEvaluado = null;
    this.strafe = 1;
    this.tStrafe = 0;
    this.tDecision = 0;
    this.cooldownEspecial = 0;
    this.bloqueosRecibidos = 0;
    this.huida = 0;
    this.intencion = "neutral"; // visible en el panel de depuración
  }

  percibir(op) {
    this.historial.push({ estado: op.estado, f: op.f, ataque: op.ataque, pos: { ...op.pos }, enSuelo: op.enSuelo, frame: op.f });
    if (this.historial.length > 40) this.historial.shift();
    const retardo = Math.round(this.yo.def.ia.reaccion * this.cfg.reaccion);
    return this.historial[Math.max(0, this.historial.length - 1 - retardo)];
  }

  decidir(sim) {
    const e = this.decidirInterno(sim);
    // La CPU "apunta" al pecho del rival (mismo canal de mira que el jugador).
    const yo = sim.luchador(this.id), op = yo && sim.objetivoDe(yo);
    if (yo && op) {
      const dx = op.pos.x - yo.pos.x, dy = op.pos.y + 1 - (yo.pos.y + 1.3), dz = op.pos.z - yo.pos.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      e.ax = dx / d; e.ay = dy / d; e.az = dz / d;
      this.evitarObstaculos(sim, e, yo, op);
    }
    return e;
  }

  // 0.8: navegación local. Si el camino de avance choca con un obstáculo que no conviene
  // trepar, la CPU lo rodea (prueba giros de 40°, 80° y 120° hacia el lado de su strafe), y
  // no lanza golpes cuerpo a cuerpo cuando hay una pared entre ella y el rival.
  evitarObstaculos(sim, e, yo, op) {
    const esc = sim.escenario; if (!esc?.obstaculos?.length) return;
    const y = yo.pos.y + 0.9;
    const libre = (x, z) => !puntoDentroObstaculo(esc, { x, y, z }, yo.def.hurtbox.radio + 0.15);
    const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z, d = Math.hypot(dx, dz);
    let tapado = false;
    for (let k = 0.25; k < 0.95 && d > 1.2; k += 0.2) if (!puntoDentroObstaculo(esc, { x: yo.pos.x + dx * k, y: Math.min(y, op.pos.y + 0.9), z: yo.pos.z + dz * k }, 0)) continue; else { tapado = true; break; }
    if (tapado) { e.L = e.H = e.G = false; this.navegacion = "rodea pared"; }
    const m = Math.hypot(e.mx, e.mz);
    if (m < 0.2 || !yo.enSuelo) return;
    const ux = e.mx / m, uz = e.mz / m;
    // Trepar sólo si el personaje sabe (Spider-Man, etc.) y el rival está arriba.
    if (yo.def.movilidad.pared && op.pos.y > yo.pos.y + 1.5) return;
    if (libre(yo.pos.x + ux * 1.1, yo.pos.z + uz * 1.1)) return;
    const lado = this.strafe || 1;
    for (const ang of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
      const a = ang * lado, c = Math.cos(a), sn = Math.sin(a);
      const vx = ux * c - uz * sn, vz = ux * sn + uz * c;
      if (libre(yo.pos.x + vx * 1.1, yo.pos.z + vz * 1.1)) { e.mx = vx * m; e.mz = vz * m; this.navegacion = "esquiva obstáculo"; return; }
    }
  }

  decidirInterno(sim) {
    const e = entradaVacia();
    const yo = sim.luchador(this.id);
    if (!yo) return e;
    this.yo = yo;
    const op = sim.objetivoDe(yo);
    if (!op || sim.fase !== "combate" || yo.hp <= 0) return e;
    const ia = yo.def.ia;
    this.simActual = sim;
    const visto = this.percibir(op);
    const dist = distXZ(yo.pos, op.pos);
    const dist3 = Math.hypot(yo.pos.x - op.pos.x, yo.pos.y - op.pos.y, yo.pos.z - op.pos.z);
    const r = this.rng;
    if (this.cooldownEspecial > 0) this.cooldownEspecial--;
    if (this.tDecision > 0) this.tDecision--;
    if (--this.tStrafe <= 0) { this.strafe = r() < 0.5 ? -1 : 1; this.tStrafe = 40 + Math.floor(r() * 60); }

    // Registrar cuánto bloquea el rival para decidir agarres.
    if (op.estado === E.BLOQUEO_STUN && op.f === 1) this.bloqueosRecibidos++;

    // 1) Sin control: no hay nada que decidir.
    if (ESTADOS_CASTIGO.has(yo.estado) || [E.DERRIBADO, E.LEVANTARSE, E.BLOQUEO_STUN, E.ATERRIZAJE].includes(yo.estado)) {
      if (yo.estado === E.BLOQUEO_STUN) e.bloqueo = true;
      this.combo = null;
      return e;
    }

    // 2) Continuar un combo en curso.
    if (this.combo) {
      // 0.9: durante el combo sigue desplazándose en diagonal alrededor del rival (los
      // golpes que lo permiten se mueven con el luchador: la pelea cambia de sitio).
      if (yo.estado === E.ATAQUE && yo.ataque?.movil > 0) { this.lateral(e, yo, op, 0.7); if (dist > (ia.alcance ?? 2.4) * 0.8) this.hacia(e, yo, op, 0.8); }
      if (this.continuarCombo(e, yo, op, dist3)) { this.intencion = "combo"; return e; }
      this.combo = null;
    }

    // 3) Definitivo cuando el rival es castigable y está cerca.
    if (yo.energia >= 100 && (ESTADOS_CASTIGO.has(op.estado) || r() < 0.01) && dist < (ia.estilo === "zoner" ? 9 : 3.2) && op.estado !== E.DERRIBADO) {
      e.U = true; this.intencion = "definitivo"; return e;
    }

    // 4) Defensa reactiva (con retardo de percepción).
    if (this.defensa > 0) {
      this.defensa--;
      e.bloqueo = true;
      this.intencion = "defensa";
      return e;
    }
    const amenaza = this.evaluarAmenaza(sim, yo, op, visto, dist);
    // Defensa propia del personaje (campo magnético, coraza) ante una amenaza percibida.
    if (amenaza && this.usarHabilidad(e, sim, yo, op, dist, { amenaza: true })) { this.intencion = "defensa especial"; return e; }
    if (amenaza) {
      const tirada = r();
      // 0.9: los estilos móviles cambian parte de los bloqueos por esquivas laterales
      // (moverse en lugar de quedarse plantado cubriéndose).
      const movil = ia.tactica && (ia.tactica.vertical ?? 0) >= 0.25 && r() < 0.5;
      if (!movil && tirada < ia.probBloqueo * this.cfg.precision && yo.enSuelo) {
        this.defensa = amenaza.frames;
        e.bloqueo = true; this.intencion = "bloquear";
        return e;
      }
      if (tirada < (ia.probBloqueo + ia.probEsquiva) * this.cfg.precision) {
        this.lateral(e, yo, op, 1);
        // 0.7: los luchadores de cuerpo a cuerpo esquivan en diagonal hacia el rival
        // (cierran distancia en vez de alejarse de la presión a distancia).
        if (ia.estilo !== "zoner" && ia.estilo !== "magnetico" && dist > 2.5) { this.hacia(e, yo, op, 0.9); this.intencion = "esquivar hacia adelante"; }
        else this.intencion = "esquivar";
        e.esquiva = true;
        return e;
      }
      if (amenaza.proyectil && tirada < 0.9 && yo.enSuelo) { e.salto = true; this.intencion = "saltar proyectil"; return e; }
    }

    // 5) Castigo: el rival está en recovery, aturdido o aterrizando.
    const vulnerable = (visto.estado === E.ATAQUE && visto.ataque && visto.f > visto.ataque.finActivo) ||
      visto.estado === E.ATURDIDO || visto.estado === E.ATERRIZAJE;
    if (vulnerable && dist < 2.6 && yo.enSuelo) { this.iniciarCombo(e, ia, true); this.intencion = "castigo"; return e; }

    // 6) Habilidades propias (respetando enfriamientos, recursos y rango) y neutral según estilo.
    if (this.tDecision === 0 && this.cooldownEspecial === 0 && this.usarHabilidad(e, sim, yo, op, dist)) return e;
    // 0.6: los voladores de largo alcance (Iron Man, Torch, Strange, Ultron) usan el
    // neutral de levitación (kiting en el aire); el zoner de propulsión queda para el prototipo.
    if (ia.estilo === "magnetico" || (ia.vuela && yo.def.movilidad.vuelo?.modo === "levitacion")) this.neutralMagnetico(e, sim, yo, op, dist, ia);
    else if (ia.estilo === "zoner") this.neutralZoner(e, yo, op, dist, ia);
    else this.neutralRushdown(e, yo, op, dist, ia);
    return e;
  }

  // ¿Puede usar ahora el botón? (mismas reglas que el jugador: enfriamiento, recurso, energía)
  puedeUsar(yo, boton, sim) {
    const id = yo.def.inicio[yo.enSuelo ? "suelo" : "aire"][boton];
    let a = id && yo.def.ataques[id];
    if (!a) return false;
    if (a.alternativa?.si === "tieneObjetos" && controladosPor(sim, yo).length) a = yo.def.ataques[a.alternativa.ataque] ?? a;
    if ((yo.enfriamiento[boton] ?? 0) > 0 && a.cooldown) return false;
    if ((a.costoRecurso ?? 0) > yo.recurso || a.costo > yo.energia) return false;
    return true;
  }

  // Elige una habilidad de la lista del personaje según distancia y situación.
  usarHabilidad(e, sim, yo, op, dist, { amenaza = false } = {}) {
    const lista = yo.def.ia.habilidades;
    if (!lista || yo.estado === E.ATAQUE) return false;
    const r = this.rng;
    const opBloquea = op.estado === E.BLOQUEO || op.estado === E.BLOQUEO_STUN || this.bloqueosRecibidos >= 2;
    const orden = [...lista].sort(() => r() - 0.5);
    // 0.6: distancia 3D (rivales voladores fuera del alcance horizontal aparente).
    const d3 = Math.hypot(dist, op.pos.y - yo.pos.y);
    for (const h of orden) {
      if (amenaza !== !!h.siAmenaza) continue;
      if (d3 < h.rango[0] || d3 > h.rango[1]) continue;
      if (h.siBloquea && !opBloquea && r() < 0.7) continue;
      if (h.siVidaBaja && yo.hp > yo.def.vida * 0.55) continue;
      if (h.siSinObjetos && controladosPor(sim, yo).length > 0) continue;
      if (h.siObjetos && controladosPor(sim, yo).length === 0) continue;
      if (h.siRecurso && yo.recurso < h.siRecurso) continue;
      if (h.siSinDrones && sim.entidades.some((x) => x.tipo === "dron" && x.duenio === yo.id)) continue;
      // 0.7: condiciones de arma (Deadpool) y de rival en el aire (herramientas anti-aéreas).
      if (h.siArma && (yo.armaActiva ?? "katanas") !== h.siArma) continue;
      if (h.siRivalVuela && !(op.volando || op.pos.y > 1.6)) continue;
      if (!this.puedeUsar(yo, h.boton, sim)) continue;
      if (r() > h.prob * this.cfg.agresividad) continue;
      e[h.boton] = true;
      this.cooldownEspecial = 45;
      this.tDecision = 20;
      if (h.siBloquea) this.bloqueosRecibidos = 0;
      this.intencion = `habilidad ${h.boton} (${yo.def.ataques[yo.def.inicio.suelo[h.boton]]?.nombre ?? ""})`;
      return true;
    }
    return false;
  }

  // Magneto: mantiene distancia, levita sobre los cuerpo a cuerpo y controla el espacio.
  neutralMagnetico(e, sim, yo, op, dist, ia) {
    const r = this.rng;
    const [min, max] = ia.rangoPreferido;
    const rivalCuerpoACuerpo = !op.def.movilidad.vuelo;
    if (yo.volando) {
      // Altura de combate: por encima del alcance de los golpes de suelo.
      if (yo.pos.y < 3.2) e.saltoMantener = true;
      else if (yo.pos.y > 6) e.descender = true;
      if (dist < min) { this.hacia(e, yo, op, -1); if (dist < 3 && r() < 0.15) e.esquiva = true; this.intencion = "vuelo: alejarse"; }
      else if (dist > max) { this.hacia(e, yo, op, 0.8); this.intencion = "vuelo: acercarse"; }
      else { this.lateral(e, yo, op, 0.8); this.intencion = "vuelo: rodear"; }
      if (this.tDecision === 0) {
        this.tDecision = 14 + Math.floor(r() * 14);
        if (r() < 0.55) { this.iniciarCombo(e, ia); this.intencion = "fragmentos desde el aire"; }
      }
      return;
    }
    // En el suelo: despegar si el rival es de cuerpo a cuerpo y está cerca o tras saltar.
    if (!yo.enSuelo && yo.saltosUsados >= yo.def.movilidad.saltos && yo.combustible > 120 && yo.estado !== E.ATAQUE) { e.salto = true; this.intencion = "despegue"; return; }
    if (rivalCuerpoACuerpo && dist < 7 && yo.enSuelo && yo.combustible > 200 && r() < 0.04) { e.salto = true; this.intencion = "saltar para volar"; return; }
    if (dist < min) {
      this.hacia(e, yo, op, -1); this.lateral(e, yo, op, 0.4); this.intencion = "abrir distancia";
      if (dist < 2.5 && r() < 0.06) e.esquiva = true;
      else if (this.tDecision === 0 && yo.def.inicio.atras && r() < 0.3) { e.L = true; this.tDecision = 14; this.intencion = "retirada disparando"; }
      if ((yo.trasEsquiva ?? 0) > 0 && dist < 3 && yo.def.inicio.contra) { e.L = true; this.intencion = "repulsión"; }
    }
    else if (dist > max) { this.hacia(e, yo, op, 1); this.intencion = "acercarse"; }
    else { this.lateral(e, yo, op, 0.8); this.intencion = "rodear"; }
    if (this.tDecision === 0) {
      this.tDecision = 16 + Math.floor(r() * 16);
      if (r() < 0.6) { this.iniciarCombo(e, ia); this.intencion = "fragmentos"; }
    }
  }

  evaluarAmenaza(sim, yo, op, visto, dist) {
    if (visto.estado === E.ATAQUE && visto.ataque && visto.ataque.golpes.length) {
      const clave = `${visto.ataque.id}@${op.id}`;
      const enStartup = visto.f <= visto.ataque.finActivo;
      if (enStartup && dist < visto.ataque.alcance + 1.4 && this.ultimoAtaqueEvaluado !== clave) {
        this.ultimoAtaqueEvaluado = clave; // una sola tirada por ataque observado
        return { frames: visto.ataque.duracion - visto.f + 6 };
      }
    } else if (visto.estado !== E.ATAQUE) {
      this.ultimoAtaqueEvaluado = null;
    }
    for (const p of sim.proyectiles) {
      if (p.equipo === yo.equipo || p.evaluadoPor?.includes(this.id)) continue;
      const dx = yo.pos.x - p.pos.x, dz = yo.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      const hacia = (p.vel.x * dx + p.vel.z * dz) / (d * Math.hypot(p.vel.x, p.vel.z) + 1e-6);
      if (d < 9 && hacia > 0.85) {
        p.evaluadoPor = [...(p.evaluadoPor ?? []), this.id];
        return { frames: Math.ceil((d / Math.hypot(p.vel.x, p.vel.z)) * 60) + 8, proyectil: true };
      }
    }
    return null;
  }

  iniciarCombo(e, ia, castigo = false) {
    const opciones = ia.combos.filter((c) => c[0] !== "S" || this.yo.energia >= 20);
    // 0.9: memoria de los últimos combos: los usados hace poco pesan menos (no repite).
    this.recientes ??= [];
    const peso = (c) => { const k = this.recientes.indexOf(c.join(",")); return k < 0 ? 1 : 0.15 + 0.2 * k; };
    let total = opciones.reduce((a, c) => a + peso(c), 0), x = this.rng() * total;
    let seq = opciones[0] ?? ["L"];
    for (const c of opciones) { x -= peso(c); if (x <= 0) { seq = c; break; } }
    this.recientes.unshift(seq.join(",")); if (this.recientes.length > 3) this.recientes.pop();
    if (castigo) seq = ia.combos[0];
    if (this.bloqueosRecibidos >= 2 && this.rng() < 0.5) { seq = ["G"]; this.bloqueosRecibidos = 0; }
    this.combo = { seq, i: 1, espera: 0 };
    e[seq[0]] = true;
  }

  continuarCombo(e, yo, op, dist3) {
    const c = this.combo;
    if (c.i >= c.seq.length) return yo.estado === E.ATAQUE;
    const paso = c.seq[c.i];
    c.espera++;
    if (c.espera > 70) return false;
    if (yo.estado === E.ATAQUE) {
      if (yo.conectado && yo.f >= (yo.ataque.golpes[0]?.hasta ?? 1)) {
        if (paso === "salto" && !yo.lanzo) return false;
        e[paso] = true; c.i++; c.espera = 0;
      }
      return true;
    }
    // En el aire tras el súper salto: atacar cuando el rival está cerca.
    if (!yo.enSuelo && (yo.estado === E.SALTO || yo.estado === E.CAIDA)) {
      e.mx = op.pos.x - yo.pos.x; e.mz = op.pos.z - yo.pos.z;
      const n = Math.hypot(e.mx, e.mz) || 1; e.mx /= n; e.mz /= n;
      if (dist3 < 1.7 || (yo.vel.y < 1 && dist3 < 2.6)) { e[paso] = true; c.i++; c.espera = 0; }
      return true;
    }
    return false;
  }

  lateral(e, yo, op, escala) {
    const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    e.mx = (-dz / d) * this.strafe * escala; e.mz = (dx / d) * this.strafe * escala;
  }

  hacia(e, yo, op, escala) {
    const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    e.mx += (dx / d) * escala; e.mz += (dz / d) * escala;
  }

  // ------------------------------------------------------------------ 0.9 · neutral táctico
  // Ciclo de combate por fases para los luchadores de cuerpo a cuerpo:
  //   ACECHO   rodea al rival a su distancia preferida, cambia de lado, amaga entradas.
  //   ENTRADA  elige cómo entrar (carrera + ataque en carrera, salto, dash con
  //            contraataque, habilidad de acercamiento o caminando) sin repetir la última.
  //   PRESIÓN  combos (elegidos con memoria para no repetir la misma secuencia) moviéndose
  //            entre ellos; dura un tiempo propio del personaje.
  //   SALIDA   se va: esquiva en diagonal, salto atrás o carrera lateral, y vuelve a acechar.
  // Así la pelea cambia de sitio todo el tiempo en lugar de quedarse pegada intercambiando.
  tactica(ia) {
    const t = ia.tactica ?? {};
    return {
      distancia: t.distancia ?? (ia.rangoPreferido?.[1] ?? 4) * 0.9,
      presion: t.presion ?? [60, 130], acecho: t.acecho ?? [30, 80],
      entradas: t.entradas ?? ["carrera", "dash", "caminar", "salto"],
      salidas: t.salidas ?? ["esquiva", "lateral", "saltoAtras"],
      vertical: t.vertical ?? 0.25,
    };
  }

  entrarFase(fase, T) {
    const r = this.rng;
    this.fase = fase; this.tFase = 0;
    if (fase === "acecho") this.durFase = T.acecho[0] + Math.floor(r() * (T.acecho[1] - T.acecho[0]));
    if (fase === "presion") { this.durFase = T.presion[0] + Math.floor(r() * (T.presion[1] - T.presion[0])); this.golpesRecibidosPresion = 0; }
    if (fase === "entrada") {
      const opciones = T.entradas.filter((o) => o !== this.ultimaEntrada);
      this.entrada = opciones[Math.floor(r() * opciones.length)] ?? "caminar";
      this.ultimaEntrada = this.entrada; this.durFase = 110;
    }
    if (fase === "salida") {
      const opciones = T.salidas.filter((o) => o !== this.ultimaSalida);
      this.salida = opciones[Math.floor(r() * opciones.length)] ?? "lateral";
      this.ultimaSalida = this.salida; this.durFase = 24 + Math.floor(r() * 20);
    }
  }

  neutralRushdown(e, yo, op, dist, ia) {
    const r = this.rng;
    const T = this.tactica(ia);
    const alc = ia.alcance ?? 2.4;
    const dy = op.pos.y - yo.pos.y;
    if (!this.fase) this.entrarFase("acecho", T);
    this.tFase++;
    // Golpes recibidos durante la presión: si lo castigan, se va.
    if (yo.estado === E.GOLPEADO && yo.f === 1) this.golpesRecibidosPresion = (this.golpesRecibidosPresion ?? 0) + 1;

    // Contra voladores — disputar el aire.
    if (yo.enSuelo && dy > 2.2 && dist < 9 && this.tDecision === 0 && r() < 0.5) { e.salto = true; this.tDecision = 18; this.intencion = "saltar al volador"; return; }
    if (!yo.enSuelo) {
      this.hacia(e, yo, op, 1);
      if (dy > 1.2 && yo.saltosUsados < yo.def.movilidad.saltos && yo.vel.y < 2) e.salto = true;
      if (dist < 2.2 && Math.abs(dy) < 1.8) { this.iniciarCombo(e, { combos: [["L", "L", "L"], ["L", "L", "H"]] }); this.intencion = "ataque aéreo"; }
      else if (dist < 3 && dy < -1.2 && yo.def.inicio.descenso && r() < 0.25) { e.descender = true; e.L = true; this.intencion = "remate en picada"; }
      else if (dist > 6 && yo.def.movilidad.balanceo && yo.saltosUsados >= yo.def.movilidad.saltos && yo.balanceos < yo.def.movilidad.balanceo.max && yo.vel.y < 1 && r() < 0.12) { e.salto = true; this.intencion = "balanceo"; }
      else if (dist > 4 && yo.dashesAereos < yo.def.movilidad.dashAereo.maxPorSalto && r() < 0.08) { e.mx = 0; e.mz = 0; e.esquiva = true; this.intencion = "persecución"; }
      return;
    }
    if (!op.enSuelo && dist < 2.4 && op.pos.y > 0.6 && r() < 0.3) { this.atrasDe(e, yo, op); e.H = true; this.intencion = "antiaéreo"; return; }

    switch (this.fase) {
      case "acecho": {
        // Distancia preferida ± 0,7 m, rodeando; cambia de sentido a veces y amaga.
        const err = dist - T.distancia;
        this.lateral(e, yo, op, 0.85);
        if (Math.abs(err) > 0.7) this.hacia(e, yo, op, THREE_CLAMP(err * 0.6, -1, 1));
        if (err < -T.distancia * 0.4) e.correr = true;   // demasiado cerca: se abre corriendo
        if (this.tDecision === 0) {
          this.tDecision = 12 + Math.floor(r() * 20);
          const t = r();
          if (t < 0.12) { this.strafe *= -1; this.intencion = "cambiar de lado"; }
          else if (t < 0.22) { this.hacia(e, yo, op, 1); e.mx *= 1.4; e.mz *= 1.4; this.intencion = "amago"; }
          else if (t < 0.28 && dist < alc + 0.8) { this.defensa = 10 + Math.floor(r() * 10); this.intencion = "guardia"; }
          else if (t < 0.28 + T.vertical * 0.25) { e.salto = true; this.intencion = "salto de reposicionamiento"; }
          else this.intencion = "acechar";
        }
        if (dist < alc * 0.75 && r() < 0.15) { this.entrarFase("presion", T); }
        else if (this.tFase > this.durFase) this.entrarFase("entrada", T);
        return;
      }
      case "entrada": {
        if (this.tFase > this.durFase) { this.entrarFase("acecho", T); return; }
        const en = this.entrada;
        if (en === "habilidad") {
          if (this.cooldownEspecial === 0 && this.usarHabilidad(e, this.simActual, yo, op, dist)) { this.entrarFase("presion", T); return; }
          this.entrada = "carrera";
        }
        if (en === "carrera") {
          this.hacia(e, yo, op, 1); e.correr = true; this.intencion = "entrar corriendo";
          if (dist < alc + 1.4 && yo.estado === E.CORRER) { e.L = r() < 0.7; e.H = !e.L; this.combo = { seq: [e.L ? "L" : "H", "L", "L"], i: 1, espera: 0 }; this.entrarFase("presion", T); }
          return;
        }
        if (en === "dash") {
          this.hacia(e, yo, op, 0.8); this.lateral(e, yo, op, 0.6); this.intencion = "dash de entrada";
          if (dist < 5 && this.tDecision === 0) { e.esquiva = true; this.tDecision = 10; this.trasDash = 18; }
          if (this.trasDash > 0 && --this.trasDash < 8 && dist < alc + 1.2) { e.L = true; this.combo = { seq: ["L", "L", "L"], i: 1, espera: 0 }; this.trasDash = 0; this.entrarFase("presion", T); }
          return;
        }
        if (en === "salto") {
          this.hacia(e, yo, op, 1); this.intencion = "entrar saltando";
          if (dist < 6.5) { e.salto = true; this.entrarFase("presion", T); }
          return;
        }
        // caminando
        this.hacia(e, yo, op, 1); this.lateral(e, yo, op, 0.3); this.intencion = "acercarse";
        if (dist < alc) this.entrarFase("presion", T);
        return;
      }
      case "presion": {
        if (this.tFase > this.durFase || (this.golpesRecibidosPresion ?? 0) >= 2 || this.bloqueosRecibidos >= 3) { this.bloqueosRecibidos = 0; this.entrarFase("salida", T); return; }
        if (dist > alc + 2.5) { this.entrarFase("entrada", T); return; }
        // Entre combos no se queda quieto: se reacomoda en diagonal.
        this.lateral(e, yo, op, 0.5);
        if (dist > alc * 0.9) this.hacia(e, yo, op, 0.9);
        else if (dist < alc * 0.45) this.hacia(e, yo, op, -0.6);
        if (this.tDecision === 0) {
          this.tDecision = 6 + Math.floor(r() * 12);
          if (dist < alc) { this.iniciarCombo(e, ia); this.intencion = "presión"; }
          else if (r() < 0.3 && yo.def.inicio.atras) { this.atrasDe(e, yo, op); e.L = true; this.intencion = "golpe al retroceder"; }
        }
        return;
      }
      case "salida": {
        if ((this.tFase > this.durFase && dist > T.distancia * 0.75) || dist > T.distancia * 1.25) { this.entrarFase("acecho", T); return; }
        const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z, d = Math.hypot(dx, dz) || 1;
        const sx = (-dx / d) * 0.8 + (-dz / d) * this.strafe * 0.6, sz = (-dz / d) * 0.8 + (dx / d) * this.strafe * 0.6;
        e.mx = sx; e.mz = sz;
        if (this.tFase === 1) {
          if (this.salida === "esquiva") e.esquiva = true;
          else if (this.salida === "saltoAtras") e.salto = true;
        }
        // Sale corriendo en diagonal hasta recuperar su distancia (no caminando: lo alcanzarían).
        e.correr = dist < T.distancia * 0.9;
        if (this.salida === "lateral") { this.lateral(e, yo, op, 1); this.hacia(e, yo, op, -0.7); }
        if (this.salida === "saltoAtras" && !yo.enSuelo && yo.saltosUsados < yo.def.movilidad.saltos && yo.vel.y < 1) e.salto = true;
        // Si lo persigue de cerca, castiga al retroceder (barrido / antiaéreo «atrás»).
        if (dist < alc * 0.8 && op.estado !== E.ATAQUE && yo.def.inicio.atras && r() < 0.06) { e.L = true; this.intencion = "barrido al retroceder"; }
        else this.intencion = "salir";
        if (this.tFase > 90) this.entrarFase("acecho", T);
        return;
      }
    }
  }

  // Dirección de movimiento alejándose del rival (contexto «atrás» de los ataques).
  atrasDe(e, yo, op) {
    const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z, d = Math.hypot(dx, dz) || 1;
    e.mx = -dx / d; e.mz = -dz / d;
  }

  neutralZoner(e, yo, op, dist, ia) {
    const r = this.rng;
    const [min, max] = ia.rangoPreferido;
    const costo = yo.def.ataques.S1.costo;
    if (!yo.enSuelo) {
      // Mantener altura con propulsión y disparar desde el aire.
      e.saltoMantener = yo.pos.y < 3.2 && yo.combustible > 30;
      this.lateral(e, yo, op, 0.7);
      if (yo.energia >= costo && this.cooldownEspecial === 0 && dist > 3) { e.S = true; this.cooldownEspecial = 30; this.intencion = "repulsor aéreo"; }
      else this.intencion = "propulsión";
      return;
    }
    if (dist < 2.2) {
      if (this.tDecision === 0) {
        this.tDecision = 10;
        const t = r();
        if (t < 0.2 && yo.energia >= 25) { e.A = true; this.intencion = "pulso"; }
        else if (t < 0.6) { this.iniciarCombo(e, ia); this.intencion = "presión corta"; }
        else if (t < 0.78) { this.hacia(e, yo, op, -1); e.esquiva = true; this.intencion = "escapar"; }
        else if (t < 0.85) { e.salto = true; this.intencion = "despegar"; }
        else { this.defensa = 18; this.intencion = "guardia"; }
      }
      return;
    }
    if (dist < min) {
      this.hacia(e, yo, op, -1); this.lateral(e, yo, op, 0.4); this.intencion = "abrir distancia";
      // 0.9: dispara mientras retrocede (contexto «atrás») o contraataca tras esquivar.
      if (this.tDecision === 0 && yo.def.inicio.atras && r() < 0.35) { e.L = true; this.tDecision = 14; this.intencion = "disparar al retroceder"; return; }
      if ((yo.trasEsquiva ?? 0) > 0 && dist < 2.6 && yo.def.inicio.contra) { e.L = true; this.intencion = "contraataque"; return; }
    }
    else if (dist > max) { this.hacia(e, yo, op, 1); this.intencion = "acercarse"; }
    else { this.lateral(e, yo, op, 0.8); if (this.tStrafe % 50 === 0) this.strafe *= -1; this.intencion = "rodear"; }
    if (this.tDecision === 0) {
      this.tDecision = 20 + Math.floor(r() * 20);
      const t = r();
      if (yo.energia >= costo && this.cooldownEspecial === 0 && t < 0.6) { e.S = true; this.cooldownEspecial = 30; this.intencion = "repulsor"; }
      else if (t < 0.7) { e.salto = true; this.intencion = "vuelo"; }
      else if (t < 0.78 && dist > max && yo.energia >= 15) { e.M = true; this.intencion = "embestida"; }
      else if (t < 0.85 && dist < 4.5) { e.L = true; this.intencion = "tantear"; }
    }
  }
}
