import { COMBATE, DT, ESTADOS as E } from "./constantes.js";
import { copiar, crearRng, distXZ, puntoLocal } from "./vec.js";
import { entradaVacia } from "./comandos.js";
import { integrar, puntoDentroObstaculo, separar } from "../fisicas/fisica.js";
import { actualizarLuchador, crearLuchador, despuesDeFisica, esLibre } from "../personajes/Luchador.js";
import { esferaContraCapsula, hitboxesActivas, hurtbox } from "../combate/colisiones.js";
import { resolverContacto } from "../combate/impactos.js";
import { crearEquipo, miembroActivo, puedeRelevar, quedanMiembros } from "../equipos/Equipo.js";
import { personaje } from "../../datos/personajes/roster.js";

const VACIA = entradaVacia();

// Simulación autoritativa del combate: pura, determinista y sin dependencias
// de render. El cliente la avanza a 60 Hz fijos; un servidor podría hacer lo mismo.
export class Simulacion {
  constructor({ equipos, escenario, semilla = 1234, saltarIntro = false }) {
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
    this.equipos = this.configEquipos.map((cfg, i) => crearEquipo(i, cfg.miembros, cfg.nombre));
    this.reloj = COMBATE.framesRonda;
    this.ronda = 1;
    this.luchadores = this.equipos.map((eq, i) => this.instanciar(eq, eq.activos[0], this.escenario.aparicion[i]));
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

  emitir(ev) { ev.frame = this.frame; this.eventos.push(ev); }
  drenarEventos() { const e = this.eventos; this.eventos = []; return e; }

  iniciarCinematica(l, ataque) {
    this.cinematica = { luchador: l.id, congelar: ataque.startup, restante: ataque.duracion, ataque: ataque.id };
    this.emitir({ tipo: "definitivo", luchador: l.id, ataque: ataque.id, nombre: ataque.nombre, duracion: ataque.duracion });
  }

  // ------------------------------------------------------------------ paso
  paso(entradas = {}) {
    this.frame++;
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
      }
    }
    if (cin) {
      if (cin.congelar > 0) cin.congelar--;
      if (--cin.restante <= 0) this.cinematica = null;
    }

    for (let i = 0; i < this.luchadores.length; i++)
      for (let j = i + 1; j < this.luchadores.length; j++) separar(this.luchadores[i], this.luchadores[j]);

    this.detectarImpactos();
    this.actualizarProyectiles();
    this.actualizarAsistencias();
    if (this.relevoPendiente) {
      const r = this.relevoPendiente;
      if (this.relevar(r.equipo, r.slot) || this.frame > r.hasta) this.relevoPendiente = null;
    }
    this.sincronizarEquipos();
    if (this.fase === "combate" && !this.cinematica && this.reloj > 0) this.reloj--;
    this.comprobarFinal();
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
      const dx = v.pos.x - a.pos.x, dz = v.pos.z - a.pos.z;
      const d = Math.hypot(dx, dz);
      const direccion = d > 0.05 ? { x: dx / d, z: dz / d } : { x: Math.sin(a.yaw), z: Math.cos(a.yaw) };
      const r = resolverContacto(this, a, v, hb.golpe, { direccion, punto: hb.centro });
      if (r !== "nada") a.golpesHechos.push(clave);
      if (r === "bloqueo") v.estadisticas.bloqueos++;
      if (r === "parry") v.estadisticas.parries++;
    }
  }

  lanzarProyectil(l, cfg, obj) {
    const pos = puntoLocal(l.pos, l.yaw, cfg.adelante, cfg.alto);
    let dir = l.dirAtaque && !l.magnetizado ? { ...l.dirAtaque } : { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) };
    if (obj && l.magnetizado && (cfg.apuntaAlObjetivo || !l.enSuelo || obj.pos.y > 0.5)) {
      const dx = obj.pos.x - pos.x, dy = obj.pos.y + 1.0 - pos.y, dz = obj.pos.z - pos.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      dir = { x: dx / d, y: dy / d, z: dz / d };
    }
    const p = {
      id: this.sigIdProyectil++, duenio: l.id, equipo: l.equipo, tipo: cfg.tipo,
      pos, posPrevia: copiar(pos),
      vel: { x: dir.x * cfg.velocidad, y: dir.y * cfg.velocidad, z: dir.z * cfg.velocidad },
      vida: cfg.vida, vidaMax: cfg.vida, radio: cfg.radio, golpe: cfg.golpe, origen: copiar(pos),
    };
    this.proyectiles.push(p);
    this.emitir({ tipo: "proyectil", luchador: l.id, proyectil: p.id, clase: cfg.tipo, punto: copiar(pos) });
  }

  actualizarProyectiles() {
    const vivos = [];
    for (const p of this.proyectiles) {
      if (this.cinematica?.congelar > 0) { vivos.push(p); continue; }
      p.pos.x += p.vel.x * DT; p.pos.y += p.vel.y * DT; p.pos.z += p.vel.z * DT;
      p.vida--;
      let destruir = p.vida <= 0 || p.pos.y < 0.05 || Math.hypot(p.pos.x, p.pos.z) > this.escenario.radioArena;
      if (puntoDentroObstaculo(this.escenario, p.pos, p.radio * 0.5)) destruir = true;
      if (!destruir) {
        for (const v of this.luchadores) {
          if (v.equipo === p.equipo) continue;
          if (!esferaContraCapsula(p.pos, p.radio, hurtbox(v))) continue;
          const d = Math.hypot(p.vel.x, p.vel.z) || 1;
          const r = resolverContacto(this, this.luchador(p.duenio), v, p.golpe, {
            direccion: { x: p.vel.x / d, z: p.vel.z / d }, punto: copiar(p.pos), proyectil: true,
          });
          if (r === "bloqueo") v.estadisticas.bloqueos++;
          if (r === "parry") v.estadisticas.parries++;
          if (r !== "nada") { destruir = true; break; }
        }
      }
      if (destruir) this.emitir({ tipo: "proyectilFin", proyectil: p.id, clase: p.tipo, punto: copiar(p.pos) });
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
      luchadores: this.luchadores.map((l) => ({ ...l, def: l.def.id, ataque: l.ataque?.id ?? null })),
    }));
  }

  restaurar(s) {
    const c = JSON.parse(JSON.stringify(s));
    Object.assign(this, { frame: c.frame, fase: c.fase, tFase: c.tFase, ganador: c.ganador, reloj: c.reloj, ronda: c.ronda, sigIdProyectil: c.sigIdProyectil, cinematica: c.cinematica, equipos: c.equipos, proyectiles: c.proyectiles });
    this.rng.fijar(c.rng);
    this.luchadores = c.luchadores.map((l) => {
      const def = personaje(l.def);
      return { ...l, def, ataque: l.ataque ? def.ataques[l.ataque] : null };
    });
    this.eventos = [];
  }

  hash() {
    const r = (n) => Math.round(n * 1000);
    return this.luchadores.map((l) => [l.id, r(l.pos.x), r(l.pos.y), r(l.pos.z), r(l.yaw), l.hp, l.estado, l.f, Math.round(l.energia)].join(","))
      .concat(this.proyectiles.map((p) => [p.id, r(p.pos.x), r(p.pos.z)].join(","))).join("|") + `#${this.frame}`;
  }
}
