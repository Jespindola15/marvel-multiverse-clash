import { COMBATE, DT, ESTADOS as E } from "./constantes.js";
import { alEventoEscena, actualizarIncendios } from "../mecanicas/interacciones.js";
import { iniciarEscena, obstaculosActivos, danarEscena, destructiblesEn, danarEscenaArea, estadoEscena } from "../mecanicas/destruccion.js";
import { copiar, crearRng, distXZ, puntoLocal } from "./vec.js";
import { entradaVacia } from "./comandos.js";
import { alturaSuelo, fijarEscenarioActivo, distanciaBorde, integrar, limitarArena, normalFuera, obstaculoEnPunto, puntoDentroObstaculo, resolverObstaculos, separar } from "../fisicas/fisica.js";
import { actualizarLuchador, crearLuchador, despuesDeFisica, esLibre } from "../personajes/Luchador.js";
import { esferaContraCapsula, hitboxesActivas, hurtbox } from "../combate/colisiones.js";
import { resolverContacto } from "../combate/impactos.js";
import { crearEquipo, miembroActivo, puedeRelevar, quedanMiembros } from "../equipos/Equipo.js";
import { personaje } from "../../datos/personajes/roster.js";
import { iniciarAtaque } from "../personajes/Luchador.js";
import { actualizarObjetos, crearObjetos, danarObjeto, impulsar } from "../mecanicas/objetos.js";
import { actualizarOndas, actualizarZonas, crearOnda, crearZona } from "../mecanicas/acciones.js";
import { sumarRecurso } from "../mecanicas/recursos.js";
import { actualizarEntidades, colisionadoresEstructuras, danarDron, mejorAncla, danarEstructura, escudoIntercepta, estructuraEn, golpesADrones } from "../poderes/entidades.js";
import { socketMundo } from "../poderes/sockets.js";

const VACIA = entradaVacia();

// Simulación autoritativa del combate: pura, determinista y sin dependencias
// de render. El cliente la avanza a 60 Hz fijos; un servidor podría hacer lo mismo.
export class Simulacion {
  constructor({ equipos, escenario, semilla = 1234, saltarIntro = false }) {
    // 0.7: `escenarioBase` es el escenario fijo; `escenario` es el mundo físico del frame
    // (escenario + estructuras creadas por poderes). Todo el código de física lo usa.
    this.escenarioBase = escenario;
    this.escenario = escenario;
    this.semilla = semilla;
    this.configEquipos = equipos;
    this.saltarIntro = saltarIntro;
    this.reiniciar();
  }

  reiniciar() {
    this.rng = crearRng(this.semilla);
    this.frame = 0;
    this.fase = this.saltarIntro ? "combate" : "intro";
    this.tFase = 0;
    this.ganador = null;
    this.eventos = [];
    this.proyectiles = [];
    this.sigIdProyectil = 1;
    this.cinematica = null;
    this.relevoPendiente = null;
    // 0.5: objetos dinámicos (magnéticos/destructibles), ondas expansivas y zonas retardadas.
    this.objetos = crearObjetos(this.escenario.objetos);
    // 0.11: estado de los elementos destructibles del escenario.
    iniciarEscena(this);
    this.ondas = [];
    this.zonas = [];
    this.sigIdOnda = 1;
    // 0.6: entidades de poderes (cuerdas, armas lanzadas, drones, portales, áreas, haces).
    this.entidades = [];
    this.sigIdEntidad = 1;
    this.equipos = this.configEquipos.map((cfg, i) => crearEquipo(i, cfg.miembros, cfg.nombre));
    this.reloj = COMBATE.framesRonda;
    this.ronda = 1;
    this.luchadores = this.equipos.map((eq, i) => this.instanciar(eq, eq.activos[0], this.escenario.aparicion[i]));
    this.actualizarMundo();
  }

  // Mundo físico del frame: obstáculos fijos + estructuras vivas (losas, muros de chatarra).
  actualizarMundo() {
    const est = colisionadoresEstructuras(this);
    const fijos = obstaculosActivos(this);
    if (!est.length && fijos === this.escenarioBase.obstaculos) { this.escenario = this.escenarioBase; return; }
    const m = Object.create(this.escenarioBase);
    m.obstaculos = est.length ? fijos.concat(est) : fijos;
    this.escenario = m;
  }

  instanciar(equipo, slot, pos) {
    const m = equipo.miembros[slot];
    const def = personaje(m.personaje);
    const l = crearLuchador(def, { id: `${equipo.indice}:${slot}`, equipo: equipo.indice, pos, yaw: 0 });
    l.hp = m.hp;
    l.energia = equipo.energiaEquipo;
    m.enArena = true;
    // Orientarse hacia el centro de la arena.
    l.yaw = Math.atan2(-pos.x, -pos.z);
    l.yawPrevio = l.yaw;
    return l;
  }

  luchador(id) { return this.luchadores.find((l) => l.id === id) ?? null; }
  // Luchador principal (controlado) de un equipo: excluye asistencias en pantalla.
  activo(equipo) { return this.luchadores.find((l) => l.equipo === equipo && !l.esAsistencia) ?? null; }

  objetivoDe(l) {
    let mejor = null, dMin = Infinity;
    for (const o of this.luchadores) {
      if (o.equipo === l.equipo) continue;
      const d = distXZ(l.pos, o.pos) + (o.hp <= 0 ? 100 : 0);
      if (d < dMin) { dMin = d; mejor = o; }
    }
    return mejor;
  }

  danarEstructura(e, dano, punto) { danarEstructura(this, e, dano, punto); }
  mejorAncla(l, dir, opts) { return mejorAncla(this, l, dir, opts); }

  emitir(ev) { ev.frame = this.frame; this.eventos.push(ev); alEventoEscena(this, ev); }
  crearZonaEscena(cfg) { return crearZona(this, cfg); }
  // Herramienta (laboratorio y demostraciones): daña un elemento del escenario por su id.
  danarEscenaPorId(id, dano, punto = null, fuente = "golpe", atacante = null) {
    const o = this.escenarioBase.obstaculos.find((x) => x.id === id);
    return o ? danarEscena(this, o, dano, punto, fuente, atacante) : false;
  }
  drenarEventos() { const e = this.eventos; this.eventos = []; return e; }

  iniciarCinematica(l, ataque) {
    // Pausa de súper: congela al resto como mucho `congelar` frames (definitivos sin golpe propio, p. ej. Magneto).
    this.cinematica = { luchador: l.id, congelar: Math.min(ataque.startup, ataque.congelar ?? 45), restante: ataque.duracion, ataque: ataque.id };
    this.emitir({ tipo: "definitivo", luchador: l.id, ataque: ataque.id, nombre: ataque.nombre, duracion: ataque.duracion });
  }

  // ------------------------------------------------------------------ paso
  paso(entradas = {}) {
    this.frame++;
    fijarEscenarioActivo(this.escenario);
    this.actualizarMundo();
    fijarEscenarioActivo(this.escenario);
    this.tFase++;
    for (const l of this.luchadores) { l.posPrevia = copiar(l.pos); l.yawPrevio = l.yaw; l.contraPared = false; }
    for (const p of this.proyectiles) p.posPrevia = copiar(p.pos);

    if (this.fase === "intro" && this.tFase >= COMBATE.framesIntro) {
      this.fase = "combate"; this.tFase = 0;
      this.emitir({ tipo: "inicio" });
    }

    const cin = this.cinematica;
    for (const l of this.luchadores) {
      if (cin && cin.congelar > 0 && l.id !== cin.luchador) continue; // pausa de súper
      const e = this.fase !== "combate" ? VACIA : l.esAsistencia ? this.guionAsistencia(l) : (entradas[l.id] ?? VACIA);
      const g = actualizarLuchador(l, e, this);
      if (g !== null) {
        integrar(l, this.escenario, g);
        despuesDeFisica(l, this);
        if (l.aterrizo) this.aterrizajeEscena(l);
      }
      if (this.escenario.alturaCaida != null && l.pos.y < this.escenario.alturaCaida) this.recuperarCaida(l);
    }
    if (cin) {
      if (cin.congelar > 0) cin.congelar--;
      if (--cin.restante <= 0) this.cinematica = null;
    }

    this.actualizarAgarres();
    for (let i = 0; i < this.luchadores.length; i++)
      for (let j = i + 1; j < this.luchadores.length; j++) {
        const a = this.luchadores[i], b = this.luchadores[j];
        if (a.agarrando === b.id || b.agarrando === a.id) continue;
        separar(a, b);
      }

    this.detectarImpactos();
    this.actualizarProyectiles();
    if (!(cin && cin.congelar > 0)) {
      actualizarEntidades(this);
      this.actualizarMundo();
      actualizarObjetos(this);
      actualizarOndas(this);
      actualizarZonas(this);
      actualizarIncendios(this);
    }
    // 0.7: los empujes entre cuerpos y de objetos contra luchadores no pueden dejar a nadie
    // dentro de un obstáculo o una estructura: se vuelve a resolver al final del paso.
    for (const l of this.luchadores) { if (l.estado !== E.AGARRADO) { resolverObstaculos(l, this.escenario); limitarArena(l, this.escenario); } }
    this.actualizarAsistencias();
    if (this.relevoPendiente) {
      const r = this.relevoPendiente;
      if (this.relevar(r.equipo, r.slot) || this.frame > r.hasta) this.relevoPendiente = null;
    }
    this.sincronizarEquipos();
    if (this.fase === "combate" && !this.cinematica && this.reloj > 0) this.reloj--;
    this.comprobarFinal();
  }

  // 0.11 · Caída al vacío entre edificios: vuelve a la azotea más cercana (sin quedar fuera
  // de la pelea), con una penalización pequeña e invulnerabilidad breve.
  recuperarCaida(l) {
    const pts = this.escenarioBase.puntosRetorno ?? [{ x: 0, y: 0, z: 0 }];
    const op = this.objetivoDe(l);
    // La más cercana en planta, evitando aparecer encima del rival.
    let mejor = pts[0], dMin = Infinity;
    for (const p of pts) {
      const d = Math.hypot(p.x - l.pos.x, p.z - l.pos.z) + (op && Math.hypot(p.x - op.pos.x, p.z - op.pos.z) < 2.5 ? 30 : 0);
      if (d < dMin) { dMin = d; mejor = p; }
    }
    const desde = copiar(l.pos);
    l.pos = { x: mejor.x, y: mejor.y + 1.2, z: mejor.z }; l.posPrevia = copiar(l.pos);
    l.vel = { x: 0, y: 0, z: 0 }; l.enSuelo = false; l.volando = false;
    if (l.agarradoPor) { const a = this.luchador(l.agarradoPor); if (a) a.agarrando = null; l.agarradoPor = null; }
    const pen = Math.round(l.def.vida * 0.04);
    if (l.hp > pen + 1) l.hp -= pen;
    l.efectos.intangible = Math.max(l.efectos.intangible ?? 0, 45);
    l.estado = E.CAIDA; l.f = 0; l.ataque = null;
    l.estadisticas.caidasVacio = (l.estadisticas.caidasVacio ?? 0) + 1;
    this.emitir({ tipo: "caidaVacio", luchador: l.id, desde, punto: copiar(l.pos), dano: pen });
  }

  // 0.11 · Aterrizajes pesados: rompen vidrios y tablones bajo los pies y agrietan el piso.
  aterrizajeEscena(l) {
    const v = -(l.velImpacto ?? 0);
    const pesado = (l.def.movilidad.peso ?? 1) >= 1.3 || (l.def.rompeObjetos ?? 1) > 1.5;
    if (v < (pesado ? 12 : 19)) return;
    const fuerza = (v - 8) * (pesado ? 9 : 4) * (l.def.rompeObjetos ?? 1);
    const apoyo = l.apoyoAterrizaje && this.escenario.obstaculos.find((o) => o.id === l.apoyoAterrizaje);
    if (apoyo?.destructible) danarEscena(this, apoyo, fuerza * 1.5, copiar(l.pos), "golpe", l.id);
    if (pesado) danarEscenaArea(this, l.pos, 2.2, fuerza * 0.5, "onda", l.id, 1.5);
    this.emitir({ tipo: "aterrizajePesado", luchador: l.id, punto: copiar(l.pos), fuerza: Math.min(1, v / 26), superficie: apoyo?.material ?? apoyo?.destructible?.material ?? "hormigon" });
  }

  detectarImpactos() {
    const contactos = [];
    for (const a of this.luchadores) {
      if (a.hitstop > 0) continue;
      const hbs = hitboxesActivas(a);
      if (!hbs.length) continue;
      for (const v of this.luchadores) {
        if (v.equipo === a.equipo) continue;
        const cap = hurtbox(v);
        for (const hb of hbs) {
          const clave = `${hb.indice}:${v.id}`;
          if (a.golpesHechos.includes(clave)) continue;
          if (esferaContraCapsula(hb.centro, hb.radio, cap)) contactos.push({ a, v, hb, clave });
        }
      }
    }
    // Se resuelven después de detectar todos: permite intercambios (trades) simultáneos.
    for (const { a, v, hb, clave } of contactos) {
      if (a.golpesHechos.includes(clave)) continue;
      const dx = v.pos.x - a.pos.x, dz = v.pos.z - a.pos.z;
      const d = Math.hypot(dx, dz);
      const direccion = d > 0.05 ? { x: dx / d, z: dz / d } : { x: Math.sin(a.yaw), z: Math.cos(a.yaw) };
      const r = this.resolver(a, v, hb.golpe, { direccion, punto: hb.centro });
      if (r !== "nada") a.golpesHechos.push(clave);
    }
    this.golpesAObjetos();
    for (const a of this.luchadores) if (a.hitstop <= 0) { const hbs = hitboxesActivas(a); if (hbs.length) golpesADrones(this, a, hbs); }
  }

  // Golpes cuerpo a cuerpo contra objetos: los empujan y los rompen (Hulk destruye más).
  golpesAObjetos() {
    for (const a of this.luchadores) {
      if (a.hitstop > 0) continue;
      const hbs = hitboxesActivas(a);
      if (!hbs.length) continue;
      // 0.7: golpes contra estructuras de poder (rivales o propias: Hulk rompe las suyas).
      for (const e of this.entidades) {
        if (e.tipo !== "estructura") continue;
        for (const hb of hbs) {
          const clave = `${hb.indice}:est:${e.id}`;
          if (a.golpesHechos.includes(clave)) continue;
          const dh = Math.hypot(hb.centro.x - e.pos.x, hb.centro.z - e.pos.z);
          if (dh > hb.radio + e.r || hb.centro.y > e.h + hb.radio || hb.centro.y < -hb.radio) continue;
          if (e.equipo === a.equipo && !(a.def.rompeObjetos > 1.5)) continue;
          a.golpesHechos.push(clave);
          danarEstructura(this, e, hb.golpe.dano * (a.def.rompeObjetos ?? 1), hb.centro);
        }
      }
      // 0.11: golpes contra muros, vidrios, tablones y chimeneas del escenario.
      for (const hb of hbs) {
        for (const ob of destructiblesEn(this, hb.centro, hb.radio)) {
          const clave = `${hb.indice}:esc:${ob.id}`;
          if (a.golpesHechos.includes(clave)) continue;
          a.golpesHechos.push(clave);
          const mult = (a.def.rompeObjetos ?? 1) * (a.efectos?.furiaGamma > 0 ? 1.4 : 1);
          danarEscena(this, ob, hb.golpe.dano * mult, hb.centro, "golpe", a.id);
          a.hitstop = Math.max(a.hitstop, Math.min(6, hb.golpe.hitstop ?? 4));
        }
      }
      for (const o of this.objetos) {
        if (o.estado === "destruido" || (o.estado === "controlado" && o.controlador === a.id)) continue;
        for (const hb of hbs) {
          const clave = `${hb.indice}:obj:${o.id}`;
          if (a.golpesHechos.includes(clave)) continue;
          // Tolerancia vertical: los golpes alcanzan objetos bajos (cajas, bidones caídos).
          const dh = Math.hypot(hb.centro.x - o.pos.x, hb.centro.z - o.pos.z), dv = Math.abs(hb.centro.y - o.pos.y);
          if (dh > hb.radio + o.radio || dv > hb.radio + o.radio + 1.1) continue;
          a.golpesHechos.push(clave);
          const dx = o.pos.x - a.pos.x, dz = o.pos.z - a.pos.z, n = Math.hypot(dx, dz) || 1;
          const g = hb.golpe, f = (Math.abs(g.empuje.h) + 3) * (a.def.fuerzaObjetos ?? 1) * 2.4;
          impulsar(o, (dx / n) * f, Math.max(3, g.empuje.v * 1.5) * (a.def.fuerzaObjetos ?? 1), (dz / n) * f, a.equipo, a.id);
          if (o.estado === "controlado") o.estado = "libre";
          danarObjeto(this, o, g.dano * (a.def.rompeObjetos ?? 1), hb.centro);
          this.emitir({ tipo: "objetoGolpeado", objeto: o.id, atacante: a.id, punto: copiar(hb.centro) });
        }
      }
    }
  }

  // Punto único de resolución de golpes (cuerpo a cuerpo, proyectiles, ondas, objetos, agarres).
  resolver(a, v, g, opts) {
    // Escudo frontal (Strange, Iron Man): absorbe el golpe hasta romperse.
    if (escudoIntercepta(v, opts.direccion) && !g.agarre) {
      v.escudoHp -= g.dano * (g.imbloqueable ? 2 : 1);
      if (a && !opts.proyectil) { a.hitstop = Math.max(a.hitstop, 6); }
      this.emitir({ tipo: "escudoImpacto", luchador: v.id, punto: copiar(opts.punto ?? v.pos), roto: v.escudoHp <= 0, clase: v.escudoClase });
      if (v.escudoHp <= 0) v.efectos.escudo = 0;
      return "bloqueo";
    }
    // Ventana de contraataque/absorción (Black Panther, Daredevil): el golpe se anula y
    // se responde con el ataque indicado.
    const c = v.estado === E.ATAQUE && v.ataque?.contra;
    if (c && v.f >= c.desde && v.f <= c.hasta && !g.agarre && (c.proyectiles || !opts.proyectil)) {
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      if (c.todas || fx * -opts.direccion.x + fz * -opts.direccion.z > -0.2) {
        if (c.recurso) sumarRecurso(v, c.recurso + g.dano * (c.recursoPorDano ?? 0));
        if (a && !opts.proyectil) a.hitstop = Math.max(a.hitstop, 10);
        this.emitir({ tipo: "contraataque", luchador: v.id, atacante: a?.id ?? null, punto: copiar(opts.punto ?? v.pos), clase: c.clase ?? "contra" });
        v.ataque = null;
        iniciarAtaque(v, c.ataque, this, a && a.hp > 0 ? a : this.objetivoDe(v));
        return "parry";
      }
    }
    const r = resolverContacto(this, a, v, g, opts);
    if (r === "bloqueo" && v.def.cineticaAlBloquear) sumarRecurso(v, g.dano * v.def.cineticaAlBloquear);
    if (r === "bloqueo") v.estadisticas.bloqueos++;
    if (r === "parry") v.estadisticas.parries++;
    if (r === "agarre" && a?.ataque?.agarre) {
      // El atacante pasa a la secuencia de agarre (levantar, sostener, lanzar/azotar).
      const secuencia = a.ataque.agarre.ataque;
      a.ataque = null;
      iniciarAtaque(a, secuencia, this, v);
    }
    return r;
  }

  crearOnda(cfg) { return crearOnda(this, cfg); }

  // Agarres sincronizados: la víctima sigue el punto de sujeción del atacante, que se
  // interpola entre claves por frame (`ataque.sujecion`) y se ajusta a la altura de la
  // víctima (personajes de tamaños distintos quedan sujetos por el torso).
  actualizarAgarres() {
    for (const l of this.luchadores) {
      if (!l.agarrando) continue;
      const v = this.luchador(l.agarrando);
      const a = l.ataque;
      if (!v || l.estado !== E.ATAQUE || !a?.sujecion) {
        if (v && v.agarradoPor === l.id) v.agarradoPor = null;
        l.agarrando = null;
        continue;
      }
      const k = a.sujecion;
      let i = 0;
      while (i < k.length - 1 && l.f >= k[i + 1].f) i++;
      const k0 = k[i], k1 = k[Math.min(i + 1, k.length - 1)];
      const t = k1.f === k0.f ? 0 : Math.max(0, Math.min(1, (l.f - k0.f) / (k1.f - k0.f)));
      const s = t * t * (3 - 2 * t);
      const mezcla = (c) => (k0[c] ?? 0) + ((k1[c] ?? 0) - (k0[c] ?? 0)) * s;
      const escala = l.def.hurtbox.alto / 2.2;
      const p = puntoLocal(l.pos, l.yaw, mezcla("adelante") * escala, mezcla("alto") * escala, mezcla("lateral") * escala);
      v.pos.x = p.x; v.pos.z = p.z;
      const piso = alturaSuelo(this.escenario, { x: p.x, y: l.pos.y + 0.3, z: p.z }, 0, 0.5);
      v.pos.y = Math.max(piso, p.y - v.def.hurtbox.alto * (mezcla("agarreAltura") || 0.5));
      v.vel.x = 0; v.vel.y = 0; v.vel.z = 0;
      v.yaw = l.yaw + Math.PI + mezcla("giro");
      v.enSuelo = v.pos.y <= piso + 0.01;
      v.estado = E.AGARRADO;
    }
  }

  // Proyectil disparado por una entidad (drones) desde un punto arbitrario.
  lanzarProyectilDesde(l, pos, dir, cfg) {
    const p = {
      id: this.sigIdProyectil++, duenio: l.id, equipo: l.equipo, tipo: cfg.tipo, pos: copiar(pos), posPrevia: copiar(pos),
      vel: { x: dir.x * cfg.velocidad, y: dir.y * cfg.velocidad, z: dir.z * cfg.velocidad },
      vida: cfg.vida, vidaMax: cfg.vida, radio: cfg.radio, golpe: cfg.golpe, origen: copiar(pos), guiado: 0, velocidad: cfg.velocidad,
    };
    this.proyectiles.push(p);
    this.emitir({ tipo: "proyectil", luchador: l.id, proyectil: p.id, clase: cfg.tipo, punto: copiar(pos) });
    return p;
  }

  lanzarProyectil(l, cfg, obj) {
    // 0.6: con `socket` el proyectil nace en el hueso (palma, muñeca, reactor, cañón…).
    const pos = cfg.socket ? socketMundo(l, cfg.socket) : puntoLocal(l.pos, l.yaw, cfg.adelante, cfg.alto, cfg.lateral ?? 0);
    let dir = l.dirAtaque && !l.magnetizado ? { ...l.dirAtaque } : { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) };
    if (cfg.socket && !l.magnetizado) {
      // Desde el socket hacia el punto de mira (no paralelo a la mira desde el pecho).
      const ojo = { x: l.pos.x, y: l.pos.y + 1.6, z: l.pos.z }, a = l.apunte ?? dir;
      const t = { x: ojo.x + a.x * 30, y: ojo.y + a.y * 30, z: ojo.z + a.z * 30 };
      const d = Math.hypot(t.x - pos.x, t.y - pos.y, t.z - pos.z) || 1;
      dir = { x: (t.x - pos.x) / d, y: (t.y - pos.y) / d, z: (t.z - pos.z) / d };
    }
    if (obj && l.magnetizado && (cfg.apuntaAlObjetivo || !l.enSuelo || obj.pos.y > 0.5)) {
      const dx = obj.pos.x - pos.x, dy = obj.pos.y + 1.0 - pos.y, dz = obj.pos.z - pos.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      dir = { x: dx / d, y: dy / d, z: dz / d };
    }
    // 0.9: metal que cae sobre el rival (desdeArriba) o que brota bajo sus pies (desdeAbajo).
    if (obj && (cfg.desdeArriba || cfg.desdeAbajo)) {
      const alto = cfg.desdeArriba ? (cfg.altura ?? 5) : 0.1;
      pos.x = obj.pos.x; pos.y = obj.pos.y + alto; pos.z = obj.pos.z;
      dir = { x: 0, y: cfg.desdeArriba ? -1 : 1, z: 0 };
    }
    const p = {
      id: this.sigIdProyectil++, duenio: l.id, equipo: l.equipo, tipo: cfg.tipo,
      pos, posPrevia: copiar(pos),
      vel: { x: dir.x * cfg.velocidad, y: dir.y * cfg.velocidad, z: dir.z * cfg.velocidad },
      vida: cfg.vida, vidaMax: cfg.vida, radio: cfg.radio, golpe: cfg.golpe, origen: copiar(pos),
      guiado: cfg.guiado ?? 0, velocidad: cfg.velocidad, arco: cfg.arco ?? 0, gravedad: cfg.gravedad ?? 0,
      inmoviliza: cfg.inmoviliza ?? 0, area: cfg.area ?? null,
    };
    if (cfg.arco) p.vel.y += cfg.arco;
    // Dispersión lateral (abanico de fragmentos).
    if (cfg.abanico) {
      const c = Math.cos(cfg.abanico), sn = Math.sin(cfg.abanico);
      const vx = p.vel.x * c + p.vel.z * sn, vz = -p.vel.x * sn + p.vel.z * c;
      p.vel.x = vx; p.vel.z = vz;
    }
    this.proyectiles.push(p);
    this.emitir({ tipo: "proyectil", luchador: l.id, proyectil: p.id, clase: cfg.tipo, punto: copiar(pos) });
  }

  actualizarProyectiles() {
    const vivos = [];
    for (const p of this.proyectiles) {
      if (this.cinematica?.congelar > 0) { vivos.push(p); continue; }
      // Proyectiles guiados con la mira: giran hacia el punto que apunta su dueño.
      const duenio = p.guiado ? this.luchador(p.duenio) : null;
      if (duenio && duenio.apunte && duenio.hp > 0) {
        const recorrido = Math.hypot(p.pos.x - p.origen.x, p.pos.y - p.origen.y, p.pos.z - p.origen.z);
        const obj = duenio.lockOn ? this.objetivoDe(duenio) : null;
        const t = obj ? { x: obj.pos.x, y: obj.pos.y + 1.1, z: obj.pos.z }
          : { x: duenio.pos.x + duenio.apunte.x * (recorrido + 8), y: duenio.pos.y + 1.6 + duenio.apunte.y * (recorrido + 8), z: duenio.pos.z + duenio.apunte.z * (recorrido + 8) };
        const dx = t.x - p.pos.x, dy = t.y - p.pos.y, dz = t.z - p.pos.z, d = Math.hypot(dx, dy, dz) || 1;
        const k = p.guiado;
        const nx = p.vel.x / p.velocidad * (1 - k) + (dx / d) * k, ny = p.vel.y / p.velocidad * (1 - k) + (dy / d) * k, nz = p.vel.z / p.velocidad * (1 - k) + (dz / d) * k;
        const n = Math.hypot(nx, ny, nz) || 1;
        p.vel.x = (nx / n) * p.velocidad; p.vel.y = (ny / n) * p.velocidad; p.vel.z = (nz / n) * p.velocidad;
      }
      if (p.gravedad) p.vel.y -= p.gravedad * DT;
      p.pos.x += p.vel.x * DT; p.pos.y += p.vel.y * DT; p.pos.z += p.vel.z * DT;
      p.vida--;
      let destruir = p.vida <= 0 || p.pos.y < alturaSuelo(this.escenario, p.pos, 0, 0.05) + 0.05 || Math.hypot(p.pos.x, p.pos.z) > this.escenario.radioArena;
      const choca = obstaculoEnPunto(this.escenario, p.pos, p.radio * 0.5);
      if (choca) {
        destruir = true;
        // 0.11: daña muros, vidrios y estructuras del escenario.
        if (choca.destructible) danarEscena(this, choca, p.golpe.dano * (p.area ? 1.6 : 1), p.pos, "proyectil", p.duenio);
        // Las estructuras de poder reciben el daño del proyectil (se agrietan y rompen).
        const est = estructuraEn(this, p.pos, p.radio * 0.5 + 0.05);
        if (est && est.equipo !== p.equipo) danarEstructura(this, est, p.golpe.dano * (p.area ? 1.6 : 1), p.pos);
      }
      if (!destruir) {
        for (const v of this.luchadores) {
          if (v.equipo === p.equipo) continue;
          // Campo magnético: absorbe proyectiles enemigos y recarga magnetismo.
          if (v.efectos.campo > 0 && Math.hypot(p.pos.x - v.pos.x, p.pos.y - (v.pos.y + 1.2), p.pos.z - v.pos.z) < 2.7) {
            destruir = true; sumarRecurso(v, 8);
            this.emitir({ tipo: "absorcion", luchador: v.id, punto: copiar(p.pos) });
            break;
          }
          if (!esferaContraCapsula(p.pos, p.radio, hurtbox(v))) continue;
          const d = Math.hypot(p.vel.x, p.vel.z) || 1;
          const r = this.resolver(this.luchador(p.duenio), v, p.golpe, {
            direccion: { x: p.vel.x / d, z: p.vel.z / d }, punto: copiar(p.pos), proyectil: true,
          });
          // Telaraña/atadura: el rival queda pegado (visible en su cuerpo).
          if (r === "impacto" && p.inmoviliza) {
            // 0.7: cerca de una pared, columna o estructura la telaraña lo deja pegado a ella
            // (más tiempo y sin poder caminar), y lo arrastra hasta la superficie.
            let frames = p.inmoviliza;
            if (p.tipo === "telaranaBola") {
              const pared = this.escenario.obstaculos.find((o) => o.h > v.pos.y + 0.8 && distanciaBorde(o, v.pos.x, v.pos.z) < 1.4);
              if (pared) {
                frames = Math.round(p.inmoviliza * 1.6);
                const n = normalFuera(pared, v.pos.x, v.pos.z), d = distanciaBorde(pared, v.pos.x, v.pos.z) - v.def.hurtbox.radio;
                v.pos.x -= n.x * Math.max(0, d); v.pos.z -= n.z * Math.max(0, d); v.vel.x = 0; v.vel.z = 0;
                this.emitir({ tipo: "pegadoPared", luchador: v.id, punto: { x: v.pos.x - n.x * v.def.hurtbox.radio, y: v.pos.y + 1.1, z: v.pos.z - n.z * v.def.hurtbox.radio }, normal: n });
              }
            }
            v.efectos.atrapado = Math.max(v.efectos.atrapado, frames); v.efectos.atadura = Math.max(v.efectos.atadura, frames); v.ataduraClase = p.tipo === "telaranaBola" ? "telarana" : "atadura";
          }
          if (r !== "nada") { destruir = true; break; }
        }
      }
      if (!destruir) for (const e of this.entidades) {
        if (e.tipo !== "dron" || e.equipo === p.equipo) continue;
        if (Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y, p.pos.z - e.pos.z) > p.radio + 0.45) continue;
        danarDron(this, e, p.golpe.dano, p.pos); destruir = true; break;
      }
      if (!destruir) for (const o of this.objetos) {
        if (o.estado === "destruido" || (o.estado === "controlado" && o.equipo === p.equipo)) continue;
        if (Math.hypot(p.pos.x - o.pos.x, p.pos.y - o.pos.y, p.pos.z - o.pos.z) > p.radio + o.radio) continue;
        const k = p.golpe.dano * 0.12;
        impulsar(o, p.vel.x / p.velocidad * k * 6, 2, p.vel.z / p.velocidad * k * 6);
        danarObjeto(this, o, p.golpe.dano * 0.6, p.pos);
        destruir = true; break;
      }
      if (destruir) {
        this.emitir({ tipo: "proyectilFin", proyectil: p.id, clase: p.tipo, punto: copiar(p.pos) });
        // Proyectiles con área (misiles, bolas de fuego): explotan al impactar.
        if (p.area && p.vida > 0) this.crearOnda({ centro: p.pos, radioMax: p.area.radio, radioInicial: 0.3, frames: p.area.frames ?? 8, alto: p.area.alto ?? 2.4, equipo: p.equipo, duenio: p.duenio, golpe: p.area.golpe, clase: p.area.clase ?? "explosion", rompe: p.area.rompe ?? 40 });
      }
      else vivos.push(p);
    }
    // Choque entre proyectiles de equipos distintos: se anulan (el haz gana).
    for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) {
      const a = vivos[i], b = vivos[j];
      if (!a || !b || a.equipo === b.equipo) continue;
      const d = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y, a.pos.z - b.pos.z);
      if (d < a.radio + b.radio) {
        if (a.tipo !== "haz") vivos[i] = null;
        if (b.tipo !== "haz") vivos[j] = null;
        this.emitir({ tipo: "choqueProyectiles", punto: copiar(a.pos) });
      }
    }
    this.proyectiles = vivos.filter(Boolean);
  }

  // El estado persistente de cada miembro (vida) y la energía compartida viven en el equipo.
  sincronizarEquipos() {
    for (const eq of this.equipos) {
      let energia = 0;
      for (const l of this.luchadores) {
        if (l.equipo !== eq.indice) continue;
        const slot = Number(l.id.split(":")[1]);
        eq.miembros[slot].hp = l.hp;
        if (!l.esAsistencia) energia = Math.max(energia, l.energia);
      }
      eq.energiaEquipo = energia;
    }
  }

  // Relevo: el miembro en reserva entra cayendo desde arriba en la posición del activo.
  relevar(indiceEquipo, slot, { forzado = false } = {}) {
    const eq = this.equipos[indiceEquipo];
    const actual = this.activo(indiceEquipo);
    if (!actual || (!forzado && !esLibre(actual)) || !puedeRelevar(eq, slot) || this.fase !== "combate") return false;
    if (this.luchadores.some((l) => l.esAsistencia && l.id === `${indiceEquipo}:${slot}`)) return false;
    const slotActual = Number(actual.id.split(":")[1]);
    eq.miembros[slotActual].enArena = false;
    eq.activos = [slot];
    const pos = { x: actual.pos.x, y: actual.pos.y + 3, z: actual.pos.z };
    const nuevo = this.instanciar(eq, slot, pos);
    nuevo.energia = actual.energia;
    nuevo.enSuelo = false; nuevo.estado = E.CAIDA; nuevo.yaw = actual.yaw;
    this.luchadores = this.luchadores.map((l) => (l === actual ? nuevo : l));
    this.emitir({ tipo: "relevo", equipo: indiceEquipo, sale: actual.id, entra: nuevo.id, forzado });
    return true;
  }

  // Relevo con buffer: si el activo no puede salir ahora (aterrizando, atacando),
  // la orden se guarda unos frames y se ejecuta en cuanto sea posible.
  solicitarRelevo(indiceEquipo, slot, ventana = 40) {
    if (this.relevar(indiceEquipo, slot)) return true;
    const eq = this.equipos[indiceEquipo];
    if (!puedeRelevar(eq, slot)) return false;
    this.relevoPendiente = { equipo: indiceEquipo, slot, hasta: this.frame + ventana };
    return true;
  }

  // ------------------------------------------------------------ asistencias
  // Un miembro en reserva entra junto al activo, ejecuta su ataque de asistencia
  // y se retira. Es un luchador real: puede golpear y ser golpeado (su vida se
  // conserva en el equipo). `n` = 0 primera reserva, 1 segunda reserva.
  reservasDisponibles(indiceEquipo) {
    const eq = this.equipos[indiceEquipo];
    return eq.miembros.map((m, i) => i).filter((i) => eq.miembros[i].jugable && eq.miembros[i].hp > 0 && !eq.activos.includes(i));
  }

  llamarAsistencia(indiceEquipo, n) {
    if (this.fase !== "combate") return false;
    const eq = this.equipos[indiceEquipo];
    const slot = this.reservasDisponibles(indiceEquipo)[n];
    const ancla = this.activo(indiceEquipo);
    if (slot == null || !ancla) return false;
    if (eq.miembros[slot].cooldownAsistencia > 0 || this.luchadores.some((l) => l.id === `${indiceEquipo}:${slot}`)) return false;
    const def = personaje(eq.miembros[slot].personaje);
    const cfg = def.asistencia ?? { boton: "S" };
    const lado = n === 0 ? 1 : -1;
    const pos = { x: ancla.pos.x + Math.cos(ancla.yaw) * 1.6 * lado - Math.sin(ancla.yaw) * 1.2, y: ancla.pos.y + (cfg.aereo ? 3.5 : 0), z: ancla.pos.z - Math.sin(ancla.yaw) * 1.6 * lado - Math.cos(ancla.yaw) * 1.2 };
    const l = this.instanciar(eq, slot, pos);
    l.esAsistencia = true;
    l.tiempoAsistencia = COMBATE.framesAsistencia;
    l.guion = { boton: cfg.boton, pulsado: false };
    l.energia = 100; // la asistencia no consume la energía del equipo
    l.yaw = ancla.yaw;
    if (cfg.aereo) { l.enSuelo = false; l.estado = E.CAIDA; }
    this.luchadores.push(l);
    eq.miembros[slot].cooldownAsistencia = COMBATE.cooldownAsistencia;
    this.emitir({ tipo: "asistencia", equipo: indiceEquipo, luchador: l.id, nombre: def.nombre, ataque: cfg.nombre ?? null });
    return true;
  }

  guionAsistencia(l) {
    const e = { ...VACIA };
    const obj = this.objetivoDe(l);
    if (obj) {
      const dx = obj.pos.x - l.pos.x, dy = obj.pos.y + 1 - (l.pos.y + 1.2), dz = obj.pos.z - l.pos.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      e.ax = dx / d; e.ay = dy / d; e.az = dz / d;
    }
    if (!l.guion.pulsado && esLibre(l) && l.f > 3) { e[l.guion.boton] = true; l.guion.pulsado = true; }
    return e;
  }

  actualizarAsistencias() {
    for (const eq of this.equipos) for (const m of eq.miembros) if (m.cooldownAsistencia > 0) m.cooldownAsistencia--;
    const salen = [];
    for (const l of this.luchadores) {
      if (!l.esAsistencia) continue;
      l.tiempoAsistencia--;
      const termino = l.guion.pulsado && esLibre(l) && l.f > 8;
      if (l.tiempoAsistencia <= 0 || termino || l.estado === E.KO) salen.push(l);
    }
    for (const l of salen) {
      // Si fue golpeada, no desaparece en pleno castigo: espera a recuperarse (o al K.O.).
      if (l.estado !== E.KO && !esLibre(l) && l.tiempoAsistencia > -90) continue;
      this.sincronizarEquipos();
      this.equipos[l.equipo].miembros[Number(l.id.split(":")[1])].enArena = false;
      this.luchadores = this.luchadores.filter((x) => x !== l);
      this.emitir({ tipo: "asistenciaFin", luchador: l.id, equipo: l.equipo });
    }
  }

  comprobarFinal() {
    if (this.fase === "combate") {
      // Relevo automático: si el activo cae y quedan miembros, entra el siguiente.
      for (const l of [...this.luchadores]) {
        if (l.estado !== E.KO || l.esAsistencia) continue;
        const eq = this.equipos[l.equipo];
        const slot = eq.miembros.findIndex((m, i) => m.jugable && m.hp > 0 && !eq.activos.includes(i));
        if (slot >= 0) this.relevar(l.equipo, slot, { forzado: true });
      }
      if (this.reloj <= 0) {
        // Tiempo: gana el equipo con más vida total (en proporción).
        const vida = this.equipos.map((eq) => eq.miembros.filter((m) => m.jugable).reduce((t, m) => t + m.hp / m.vidaMax, 0));
        this.fase = "fin"; this.tFase = 0;
        this.ganador = vida[0] === vida[1] ? 0 : vida[0] > vida[1] ? 0 : 1;
        this.emitir({ tipo: "fin", ganador: this.ganador, porTiempo: true });
        return;
      }
      for (const eq of this.equipos) {
        const activos = this.luchadores.filter((l) => l.equipo === eq.indice && !l.esAsistencia);
        const caidos = activos.every((l) => l.hp <= 0);
        if (caidos && !quedanMiembros(eq)) {
          this.fase = "fin"; this.tFase = 0;
          this.ganador = 1 - eq.indice;
          this.emitir({ tipo: "fin", ganador: this.ganador });
        }
      }
    } else if (this.fase === "fin") {
      for (const l of this.luchadores) {
        if (l.equipo === this.ganador && l.hp > 0 && l.enSuelo && esLibre(l)) { l.estado = E.VICTORIA; l.f = 0; }
      }
    }
  }

  // ------------------------------------------------------- rollback / red
  guardar() {
    return JSON.parse(JSON.stringify({
      frame: this.frame, fase: this.fase, tFase: this.tFase, ganador: this.ganador, reloj: this.reloj, ronda: this.ronda,
      rng: this.rng.estado(), sigIdProyectil: this.sigIdProyectil, cinematica: this.cinematica,
      equipos: this.equipos, proyectiles: this.proyectiles,
      objetos: this.objetos, ondas: this.ondas, zonas: this.zonas, sigIdOnda: this.sigIdOnda,
      entidades: this.entidades, sigIdEntidad: this.sigIdEntidad, escena: this.escena, incendios: this.incendios ?? [],
      luchadores: this.luchadores.map((l) => ({ ...l, def: l.def.id, ataque: l.ataque?.id ?? null })),
    }));
  }

  restaurar(s) {
    const c = JSON.parse(JSON.stringify(s));
    Object.assign(this, { frame: c.frame, fase: c.fase, tFase: c.tFase, ganador: c.ganador, reloj: c.reloj, ronda: c.ronda, sigIdProyectil: c.sigIdProyectil, cinematica: c.cinematica, equipos: c.equipos, proyectiles: c.proyectiles, objetos: c.objetos, ondas: c.ondas, zonas: c.zonas, sigIdOnda: c.sigIdOnda, entidades: c.entidades ?? [], sigIdEntidad: c.sigIdEntidad ?? 1, ...(c.escena ? { escena: c.escena } : {}), incendios: c.incendios ?? [] });
    this._cacheObst = null;
    this.rng.fijar(c.rng);
    this.actualizarMundo();
    this.luchadores = c.luchadores.map((l) => {
      const def = personaje(l.def);
      return { ...l, def, ataque: l.ataque ? def.ataques[l.ataque] : null };
    });
    this.eventos = [];
  }

  hash() {
    const r = (n) => Math.round(n * 1000);
    return this.luchadores.map((l) => [l.id, r(l.pos.x), r(l.pos.y), r(l.pos.z), r(l.yaw), l.hp, l.estado, l.f, Math.round(l.energia)].join(","))
      .concat(this.proyectiles.map((p) => [p.id, r(p.pos.x), r(p.pos.z)].join(",")))
      .concat(this.objetos.map((o) => [o.id, o.estado, r(o.pos.x), r(o.pos.y), r(o.pos.z)].join(",")))
      .concat(Object.entries(this.escena?.estados ?? {}).map(([k, v]) => `${k}:${Math.round(v.vida)}`))
      .concat(this.entidades.map((e) => [e.id, e.tipo, e.estado ?? "", r((e.pos ?? e.punta ?? { x: 0 }).x), r((e.pos ?? e.punta ?? { z: 0 }).z)].join(","))).join("|") + `#${this.frame}`;
  }
}
