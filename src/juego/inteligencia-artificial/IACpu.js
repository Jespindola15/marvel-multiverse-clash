import { ESTADOS as E, ESTADOS_CASTIGO } from "../motor/constantes.js";
import { entradaVacia } from "../motor/comandos.js";
import { crearRng, distXZ } from "../motor/vec.js";
import { controladosPor } from "../mecanicas/objetos.js";
import { puntoDentroObstaculo } from "../fisicas/fisica.js";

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
      if (tirada < ia.probBloqueo * this.cfg.precision && yo.enSuelo) {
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
    if (dist < min) { this.hacia(e, yo, op, -1); this.lateral(e, yo, op, 0.4); this.intencion = "abrir distancia"; if (dist < 2.5 && r() < 0.06) e.esquiva = true; }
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
    let seq = opciones[Math.floor(this.rng() * opciones.length)] ?? ["L"];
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

  neutralRushdown(e, yo, op, dist, ia) {
    const r = this.rng;
    const [min, max] = ia.rangoPreferido;
    const agres = ia.agresividad * this.cfg.agresividad;
    const dy = op.pos.y - yo.pos.y;
    // 0.6: contra voladores — saltar para disputar el aire en vez de rodear por debajo.
    if (yo.enSuelo && dy > 2.2 && dist < 9 && this.tDecision === 0 && r() < 0.5) { e.salto = true; this.tDecision = 18; this.intencion = "saltar al volador"; return; }
    if (!yo.enSuelo) {
      // Aproximación aérea: dash de persecución y ataque.
      this.hacia(e, yo, op, 1);
      if (!yo.enSuelo && dy > 1.2 && yo.saltosUsados < yo.def.movilidad.saltos && yo.vel.y < 2) e.salto = true;
      if (dist < 2.2 && Math.abs(dy) < 1.8) { this.iniciarCombo(e, { combos: [["L", "L", "H"]] }); this.intencion = "ataque aéreo"; }
      else if (dist > 6 && yo.def.movilidad.balanceo && yo.saltosUsados >= yo.def.movilidad.saltos && yo.balanceos < yo.def.movilidad.balanceo.max && yo.vel.y < 1 && r() < 0.12) { e.salto = true; this.intencion = "balanceo"; }
      else if (dist > 4 && yo.dashesAereos < yo.def.movilidad.dashAereo.maxPorSalto && r() < 0.08) { e.mx = 0; e.mz = 0; e.esquiva = true; this.intencion = "persecución"; }
      return;
    }
    if (!op.enSuelo && dist < 2.4 && op.pos.y > 0.6 && r() < 0.3) { e.H = true; this.intencion = "antiaéreo"; return; }
    if (dist > max) {
      this.hacia(e, yo, op, 1);
      e.correr = dist > 6;
      if (this.tDecision === 0) {
        this.tDecision = 30;
        const t = r();
        if (t < ia.probSalto) { e.salto = true; this.intencion = "salto de entrada"; }
        else if (t < ia.probSalto + 0.2 && dist < 7) { e.esquiva = true; this.intencion = "dash de entrada"; }
        else if (!ia.habilidades && yo.energia >= 20 && dist > 5 && t > 0.85) { e.S = true; this.intencion = "telaraña"; }
        else if (!ia.habilidades && yo.energia >= 15 && dist > 4.5 && dist < 11 && t > 0.6) { e.M = true; this.intencion = "impulso"; }
        else this.intencion = "acercarse";
      }
      return;
    }
    // 0.8 · acróbata (Spider-Man): golpea y sale. No se queda intercambiando golpes con un
    // peso pesado: ante su ataque o tras su propio combo se aleja con una esquiva en diagonal y
    // vuelve a entrar con telarañas o con un salto.
    if (ia.estilo === "acrobata" && dist < (ia.alcance ?? 2.4) + 0.4 && this.tDecision === 0) {
      const amenaza = op.estado === E.ATAQUE && op.f <= (op.ataque?.golpes?.[0]?.desde ?? 6);
      if ((amenaza && r() < 0.55) || (op.peso ?? op.def.movilidad.peso) > 1.1 && r() < 0.18) {
        const dx = op.pos.x - yo.pos.x, dz = op.pos.z - yo.pos.z, d = Math.hypot(dx, dz) || 1;
        e.mx = (-dx / d) * 0.8 + (-dz / d) * this.strafe * 0.6; e.mz = (-dz / d) * 0.8 + (dx / d) * this.strafe * 0.6;
        if (r() < 0.6) e.esquiva = true; else e.salto = true;
        this.tDecision = 16; this.intencion = "golpea y sale"; return;
      }
    }
    if (dist < min * 0.7) { this.hacia(e, yo, op, -0.6); }
    this.lateral(e, yo, op, 0.6);
    if (this.tDecision === 0) {
      this.tDecision = 8 + Math.floor(r() * 18);
      const t = r();
      // 0.7: el combo empieza dentro del alcance real del básico de cada personaje.
      if (t < 0.55 * agres && dist < (ia.alcance ?? 2.4)) { this.iniciarCombo(e, ia); this.intencion = "presión"; }
      else if (dist > (ia.alcance ?? 2.4) && t < 0.75 * agres) { this.hacia(e, yo, op, 1); this.intencion = "entrar en alcance"; }
      else if (t < 0.65 * agres) { this.hacia(e, yo, op, 1); this.intencion = "acercarse"; }
      else if (!ia.habilidades && t < 0.72 && yo.energia >= 25 && dist < 2.2) { e.A = true; this.intencion = "área"; }
      else if (t < 0.8) { this.defensa = 14 + Math.floor(r() * 16); this.intencion = "guardia"; }
      else if (t < 0.9) { e.salto = true; this.intencion = "salto"; }
      else { this.intencion = "rodear"; }
    }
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
    if (dist < min) { this.hacia(e, yo, op, -1); this.lateral(e, yo, op, 0.4); this.intencion = "abrir distancia"; }
    else if (dist > max) { this.hacia(e, yo, op, 1); this.intencion = "acercarse"; }
    else { this.lateral(e, yo, op, 0.8); this.intencion = "rodear"; }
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
