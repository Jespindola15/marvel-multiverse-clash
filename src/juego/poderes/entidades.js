// Signature Power Engine (0.6): poderes representados por entidades 3D que existen en
// la simulación, con origen en un hueso, trayectoria, colisión, estados y vida propia.
//
// Tipos de entidad:
//  - cuerda   telarañas, tentáculos, cable de Daredevil, ataduras místicas: sale de un
//             socket, viaja, se adhiere a un rival/superficie/objeto, tira o inmoviliza
//             y se retrae. Mientras está unida, la punta sigue al rival: el render dibuja
//             la cuerda entre el socket y esa punta.
//  - arma     Mjolnir, bastón de Daredevil: deja la mano, vuela, impacta (o rebota),
//             vuelve hacia la posición ACTUAL del dueño y se recupera en la mano.
//  - dron     drones de Ultron: posición, movimiento, colisiones, vida, objetivo, disparos.
//  - portal   portales de Strange: entrada y salida; transportan luchadores y proyectiles
//             conservando la velocidad relativa.
//  - area     zonas persistentes: fuego de Human Torch, tormenta de Thor, prisión dimensional.
//  - haz      rayos continuos (unibeam, láseres, chorro de llamas): raycast desde el socket
//             hasta el primer obstáculo o rival; el render usa el mismo largo.
//  - estructura (0.7) terreno creado por poderes: losas de techo que Hulk levanta, muros de
//             chatarra de Magneto. Es un obstáculo real del mundo (se pisa, bloquea el paso,
//             los proyectiles, los haces y los objetos), crece desde el suelo lanzando a
//             quien esté encima, tiene vida y se rompe en escombros persistentes.
//
// Todo es determinista (sin Math.random) y se guarda en el estado de rollback.

import { DT } from "../motor/constantes.js";
import { copiar, distXZ } from "../motor/vec.js";
import { esferaContraCapsula, hurtbox } from "../combate/colisiones.js";
import { dentroDeArena, distanciaBorde, normalFuera, obstaculoEnPunto, pisoEn, puntoDentroObstaculo } from "../fisicas/fisica.js";
import { controladosPor, crearObjeto, danarObjeto, impulsar, tomarControl } from "../mecanicas/objetos.js";
import { crearZona, puntoApuntado, puntoMira, registrarAcciones } from "../mecanicas/acciones.js";
import { golpe as golpeBase } from "../../datos/personajes/utilidades.js";
import { socketMundo } from "./sockets.js";

const norm = (v) => { const d = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / d, y: v.y / d, z: v.z / d }; };
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const pecho = (v, k = 0.58) => ({ x: v.pos.x, y: v.pos.y + v.def.hurtbox.alto * k, z: v.pos.z });
const vivo = (l) => l && l.hp > 0 && l.estado !== "ko";
const obstaculoEn = (esc, p, m = 0) => obstaculoEnPunto(esc, p, m);

export function nuevaEntidad(sim, tipo, l, props) {
  const e = { id: sim.sigIdEntidad++, tipo, duenio: l?.id ?? null, equipo: l?.equipo ?? -1, t: 0, ...props };
  sim.entidades.push(e);
  sim.emitir({ tipo: "entidad", entidad: e.id, clase: e.clase, subtipo: tipo, luchador: e.duenio, punto: copiar(e.pos ?? e.punta ?? l?.pos ?? { x: 0, y: 0, z: 0 }) });
  return e;
}

// Dirección de disparo desde un punto: al rival fijado o hacia la mira (3D).
export function direccionDesde(sim, l, origen, obj, distancia = 30) {
  const t = obj && (l.lockOn || l.magnetizado) ? pecho(obj, 0.55) : puntoMira(l, null, distancia);
  return norm({ x: t.x - origen.x, y: t.y - origen.y, z: t.z - origen.z });
}

// ---------------------------------------------------------------------- cuerdas
export function lanzarCuerda(sim, l, cfg, obj) {
  // Una cuerda activa por socket: lanzar otra retrae la anterior.
  for (const e of sim.entidades) if (e.tipo === "cuerda" && e.duenio === l.id && e.socket === cfg.socket && e.estado !== "retraer") e.estado = "retraer";
  const origen = socketMundo(l, cfg.socket);
  const dir = cfg.direccion === "arriba" ? norm({ x: Math.sin(l.yaw) * 0.55, y: 0.83, z: Math.cos(l.yaw) * 0.55 }) : direccionDesde(sim, l, origen, obj);
  return nuevaEntidad(sim, "cuerda", l, {
    clase: cfg.clase, socket: cfg.socket, estado: "extender", punta: origen, dir, vel: cfg.vel ?? 40,
    largoMax: cfg.largoMax ?? 14, radio: cfg.radio ?? 0.3, efecto: cfg.efecto ?? "atraer", fuerza: cfg.fuerza ?? 16,
    framesUnida: cfg.frames ?? 40, golpe: cfg.golpe ?? null, anclaSuperficie: !!cfg.anclaSuperficie, objetos: cfg.objetos !== false,
    victima: null, ancla: null, objeto: null, unida: 0, ataque: l.ataque?.id ?? null,
  });
}

function actualizarCuerda(sim, e) {
  const l = sim.luchador(e.duenio);
  if (!vivo(l)) { sim.entidades = sim.entidades.filter((x) => x !== e); return false; }
  const o = socketMundo(l, e.socket);
  e.origen = o;
  // El dueño interrumpido (golpeado, derribado) suelta lo que sujete.
  const interrumpido = l.estado === "golpeado" || l.estado === "lanzado" || l.estado === "derribado" || l.estado === "agarrado";
  if (interrumpido && e.estado !== "retraer") romper(sim, e, "interrumpida");

  if (e.estado === "extender") {
    for (let paso = 0; paso < 2; paso++) {
      e.punta.x += e.dir.x * e.vel * DT / 2; e.punta.y += e.dir.y * e.vel * DT / 2; e.punta.z += e.dir.z * e.vel * DT / 2;
      if (contactoCuerda(sim, l, e)) return true;
      if (dist3(o, e.punta) >= e.largoMax) {
        // Sin superficie al alcance: las cuerdas de desplazamiento se anclan en el aire alto (edificios lejanos).
        if (e.efecto === "zip" && e.dir.y > 0.25) { e.ancla = copiar(e.punta); unir(sim, e); }
        else e.estado = "retraer";
        return true;
      }
    }
    return true;
  }
  if (e.estado === "unida") {
    e.unida++;
    if (e.victima != null) {
      const v = sim.luchador(e.victima);
      if (!vivo(v) || v.estado === "esquiva") { romper(sim, e, "liberado"); return true; }
      e.punta = pecho(v);
      const d = dist3(o, e.punta);
      // 0.7 · anti-aéreo: una telaraña, tentáculo o cable enganchado corta el vuelo del rival.
      if (v.volando && e.efecto !== "zip") { v.volando = false; v.efectos.sinVuelo = Math.max(v.efectos.sinVuelo ?? 0, 110); sim.emitir({ tipo: "vueloInterrumpido", luchador: v.id, punto: copiar(e.punta) }); }
      if (e.efecto === "atraer" || e.efecto === "tirar") {
        // Arrastre: la víctima vuela hacia el dueño (estado de golpe mantenido).
        if (d < 1.7 || e.unida > e.framesUnida) { romper(sim, e, "fin"); return true; }
        const dir = norm({ x: o.x - e.punta.x, y: o.y - e.punta.y + 0.4, z: o.z - e.punta.z });
        v.vel.x = dir.x * e.fuerza; v.vel.y = Math.max(dir.y * e.fuerza, v.enSuelo ? 2 : -4); v.vel.z = dir.z * e.fuerza;
        v.enSuelo = false;
        if (v.estado === "golpeado" || v.estado === "lanzado") v.hitstun = Math.max(v.hitstun, 6);
        v.efectos.arrastrado = 4;
      } else if (e.efecto === "atrapar") {
        v.efectos.atrapado = Math.max(v.efectos.atrapado, 3);
        v.efectos.atadura = Math.max(v.efectos.atadura ?? 0, 3);
        v.vel.x *= 0.5; v.vel.z *= 0.5;
        // La tensión rompe la atadura si el dueño se aleja demasiado.
        if (e.unida > e.framesUnida || d > e.largoMax * 1.25) { romper(sim, e, "fin"); return true; }
      } else if (e.efecto === "sujetar") {
        // La cuerda queda unida mientras la víctima sale despedida (lanzamientos con telaraña).
        if (e.unida > e.framesUnida) { romper(sim, e, "fin"); return true; }
      } else if (e.efecto === "zip") {
        // El dueño se lanza hacia el rival.
        if (d < 1.6 || e.unida > e.framesUnida) { romper(sim, e, "fin"); return true; }
        impulsarDueno(l, e.punta, e.fuerza);
      }
      return true;
    }
    if (e.objeto != null) {
      const ob = sim.objetos.find((x) => x.id === e.objeto);
      if (!ob || ob.estado === "destruido") { romper(sim, e, "fin"); return true; }
      e.punta = copiar(ob.pos);
      const d = dist3(o, ob.pos);
      if (d < 2 || e.unida > e.framesUnida) { romper(sim, e, "fin"); return true; }
      const dir = norm({ x: o.x - ob.pos.x, y: o.y - ob.pos.y + 1, z: o.z - ob.pos.z });
      ob.vel.x = dir.x * e.fuerza; ob.vel.y = dir.y * e.fuerza; ob.vel.z = dir.z * e.fuerza;
      ob.equipo = l.equipo; ob.lanzadoPor = l.id; ob.estado = "libre";
      return true;
    }
    if (e.ancla) {
      e.punta = copiar(e.ancla);
      const d = dist3(o, e.ancla);
      if (e.efecto === "zip") {
        if (d < 1.4 || e.unida > e.framesUnida) { romper(sim, e, "fin"); return true; }
        impulsarDueno(l, e.ancla, e.fuerza);
      } else if (e.unida > e.framesUnida) romper(sim, e, "fin");
      return true;
    }
    romper(sim, e, "fin");
    return true;
  }
  // Retracción hacia el socket.
  const dir = norm({ x: o.x - e.punta.x, y: o.y - e.punta.y, z: o.z - e.punta.z });
  const paso = e.vel * 1.4 * DT;
  if (dist3(o, e.punta) <= paso + 0.2) { sim.entidades = sim.entidades.filter((x) => x !== e); return false; }
  e.punta.x += dir.x * paso; e.punta.y += dir.y * paso; e.punta.z += dir.z * paso;
  return true;
}

function impulsarDueno(l, destino, vel) {
  const d = norm({ x: destino.x - l.pos.x, y: destino.y - (l.pos.y + 1) , z: destino.z - l.pos.z });
  l.vel.x = d.x * vel; l.vel.y = d.y * vel + 1.5; l.vel.z = d.z * vel;
  l.enSuelo = false;
  l.yaw = Math.atan2(d.x, d.z);
}

function unir(sim, e) {
  e.estado = "unida"; e.unida = 0;
  sim.emitir({ tipo: "cuerdaUnida", entidad: e.id, clase: e.clase, punto: copiar(e.punta), victima: e.victima, luchador: e.duenio });
}

function romper(sim, e, motivo) {
  if (e.estado === "retraer") return;
  e.estado = "retraer";
  e.victima = null; e.objeto = null;
  sim.emitir({ tipo: "cuerdaSuelta", entidad: e.id, clase: e.clase, motivo, punto: copiar(e.punta) });
}

function contactoCuerda(sim, l, e) {
  for (const v of sim.luchadores) {
    if (v.equipo === l.equipo || !vivo(v)) continue;
    if (!esferaContraCapsula(e.punta, e.radio, hurtbox(v))) continue;
    const g = e.golpe ?? golpeBase(0, 0, { dano: 10, hitstun: 30, empuje: { h: 0, v: 0 } });
    const h = Math.hypot(e.dir.x, e.dir.z) || 1;
    const r = sim.resolver(l, v, g, { direccion: { x: e.dir.x / h, z: e.dir.z / h }, punto: copiar(e.punta), proyectil: true });
    if (r === "impacto" || r === "armadura") {
      if (r === "armadura" && e.efecto !== "atrapar") { e.estado = "retraer"; return true; }
      e.victima = v.id;
      if (e.efecto === "atrapar") { v.efectos.atrapado = Math.max(v.efectos.atrapado, e.framesUnida); v.efectos.atadura = e.framesUnida; v.ataduraClase = e.clase; }
      unir(sim, e);
    } else if (r !== "nada") e.estado = "retraer";
    return true;
  }
  if (e.objetos) for (const ob of sim.objetos) {
    if (ob.estado === "destruido" || ob.estado === "controlado") continue;
    if (dist3(e.punta, ob.pos) > ob.radio + e.radio) continue;
    e.objeto = ob.id; unir(sim, e);
    return true;
  }
  const obs = obstaculoEn(sim.escenario, e.punta, e.radio * 0.4);
  const pisoP = pisoEn(e.punta.x, e.punta.z, e.punta.y);
  if (obs || e.punta.y <= pisoP + 0.05) {
    if (e.anclaSuperficie) { e.ancla = copiar(e.punta); if (e.punta.y < pisoP + 0.05) e.ancla.y = pisoP + 0.05; unir(sim, e); }
    else e.estado = "retraer";
    sim.emitir({ tipo: "impactoSuperficie", clase: e.clase, punto: copiar(e.punta) });
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------- armas lanzables
export function lanzarArma(sim, l, cfg, obj) {
  const origen = socketMundo(l, cfg.socket);
  const dir = direccionDesde(sim, l, origen, obj, cfg.alcance ?? 18);
  l.armaFuera = l.armaFuera ?? {};
  const e = nuevaEntidad(sim, "arma", l, {
    clase: cfg.clase, socket: cfg.socket, estado: "vuelo", pos: origen, vel: { x: dir.x * cfg.vel, y: dir.y * cfg.vel, z: dir.z * cfg.vel },
    rapidez: cfg.vel, alcance: cfg.alcance ?? 18, recorrido: 0, radio: cfg.radio ?? 0.45, golpe: cfg.golpe, golpeRetorno: cfg.golpeRetorno ?? cfg.golpe,
    rebotes: cfg.rebotes ?? 0, velRetorno: cfg.velRetorno ?? cfg.vel * 1.1, impacto: 0, golpeados: [], giro: 0, electrico: !!cfg.electrico,
  });
  l.armaFuera[cfg.clase] = e.id;
  return e;
}

export function llamarArma(sim, l, clase) {
  const id = l.armaFuera?.[clase];
  const e = id != null && sim.entidades.find((x) => x.id === id);
  if (!e) return false;
  if (e.estado !== "retorno") { e.estado = "retorno"; e.golpeados = []; sim.emitir({ tipo: "armaRetorno", entidad: e.id, clase, punto: copiar(e.pos) }); }
  return true;
}

function actualizarArma(sim, e) {
  const l = sim.luchador(e.duenio);
  if (!l) { sim.entidades = sim.entidades.filter((x) => x !== e); return false; }
  e.giro += 0.45;
  if (e.estado === "impacto") {
    if (--e.impacto <= 0) { e.estado = "retorno"; e.golpeados = []; sim.emitir({ tipo: "armaRetorno", entidad: e.id, clase: e.clase, punto: copiar(e.pos) }); }
    return true;
  }
  if (e.estado === "retorno") {
    const mano = socketMundo(l, e.socket);
    const d = dist3(mano, e.pos);
    if (d < 0.7 || !vivo(l)) {
      sim.entidades = sim.entidades.filter((x) => x !== e);
      if (l.armaFuera) delete l.armaFuera[e.clase];
      sim.emitir({ tipo: "armaRecuperada", entidad: e.id, clase: e.clase, luchador: l.id, punto: copiar(mano) });
      return false;
    }
    const dir = norm({ x: mano.x - e.pos.x, y: mano.y - e.pos.y, z: mano.z - e.pos.z });
    // Curva suave hacia el dueño (sigue su posición actual).
    const k = 0.22;
    const vx = e.vel.x * (1 - k) + dir.x * e.velRetorno * k, vy = e.vel.y * (1 - k) + dir.y * e.velRetorno * k, vz = e.vel.z * (1 - k) + dir.z * e.velRetorno * k;
    const n = Math.hypot(vx, vy, vz) || 1, vel = Math.min(e.velRetorno, d / DT);
    e.vel.x = (vx / n) * vel; e.vel.y = (vy / n) * vel; e.vel.z = (vz / n) * vel;
  }
  e.pos.x += e.vel.x * DT; e.pos.y += e.vel.y * DT; e.pos.z += e.vel.z * DT;
  e.recorrido += Math.hypot(e.vel.x, e.vel.y, e.vel.z) * DT;
  // Golpe a rivales (una vez por fase de vuelo).
  for (const v of sim.luchadores) {
    if (v.equipo === e.equipo || !vivo(v) || e.golpeados.includes(v.id)) continue;
    if (!esferaContraCapsula(e.pos, e.radio, hurtbox(v))) continue;
    e.golpeados.push(v.id);
    const h = Math.hypot(e.vel.x, e.vel.z) || 1;
    const r = sim.resolver(l, v, e.estado === "retorno" ? e.golpeRetorno : e.golpe, { direccion: { x: e.vel.x / h, z: e.vel.z / h }, punto: copiar(e.pos), proyectil: true });
    if (r !== "nada" && e.estado === "vuelo") {
      if (e.clase === "mjolnir") { e.estado = "impacto"; e.impacto = 10; e.vel = { x: 0, y: 0, z: 0 }; }
      else { e.estado = "retorno"; e.golpeados = [v.id]; e.vel.x *= -0.6; e.vel.z *= -0.6; e.vel.y = 4; }
      sim.emitir({ tipo: "armaImpacto", entidad: e.id, clase: e.clase, punto: copiar(e.pos), luchador: v.id });
      return true;
    }
  }
  // Objetos del escenario: los empuja y daña (el martillo rompe cajas).
  for (const ob of sim.objetos) {
    if (ob.estado === "destruido" || e.golpeados.includes(`o${ob.id}`)) continue;
    if (dist3(e.pos, ob.pos) > ob.radio + e.radio) continue;
    e.golpeados.push(`o${ob.id}`);
    impulsar(ob, e.vel.x * 0.6, 5, e.vel.z * 0.6, e.equipo, e.duenio);
    danarObjeto(sim, ob, (e.golpe?.dano ?? 50) * 1.2, e.pos);
  }
  if (e.estado !== "vuelo") return true;
  // Superficies: rebote (bastón) o impacto (martillo).
  const obs = obstaculoEn(sim.escenario, e.pos, e.radio * 0.5);
  const suelo = e.pos.y <= e.radio * 0.6;
  if (obs || suelo) {
    sim.emitir({ tipo: "impactoSuperficie", clase: e.clase, punto: copiar(e.pos), arma: true });
    if (e.rebotes > 0) {
      e.rebotes--;
      if (suelo) { e.vel.y = Math.abs(e.vel.y) * 0.8 + 2; e.pos.y = e.radio * 0.7; }
      else {
        const n = normalFuera(obs, e.pos.x, e.pos.z);
        const p = e.vel.x * n.x + e.vel.z * n.z;
        e.vel.x -= 2 * p * n.x; e.vel.z -= 2 * p * n.z;
        e.pos.x += n.x * 0.3; e.pos.z += n.z * 0.3;
      }
      e.golpeados = [];
      // Tras rebotar busca al rival más cercano (si lo hay a la vista).
      const obj = sim.objetivoDe(l);
      if (obj && distXZ(obj.pos, e.pos) < 12) {
        const d = norm({ x: obj.pos.x - e.pos.x, y: obj.pos.y + 1.1 - e.pos.y, z: obj.pos.z - e.pos.z });
        const s = Math.hypot(e.vel.x, e.vel.y, e.vel.z);
        e.vel = { x: d.x * s, y: d.y * s, z: d.z * s };
      }
    } else { e.estado = "impacto"; e.impacto = e.clase === "mjolnir" ? 14 : 4; e.vel = { x: 0, y: 0, z: 0 }; if (suelo) e.pos.y = Math.max(e.pos.y, 0.3); }
    return true;
  }
  if (e.recorrido >= e.alcance) { e.estado = "impacto"; e.impacto = 6; e.vel = { x: 0, y: 0, z: 0 }; }
  return true;
}

// ---------------------------------------------------------------------- drones
export function crearDrones(sim, l, cfg) {
  const propios = sim.entidades.filter((e) => e.tipo === "dron" && e.duenio === l.id);
  const max = cfg.max ?? 4;
  // Si hay demasiados, el más viejo se autodestruye.
  for (let i = 0; i < propios.length + (cfg.cantidad ?? 2) - max; i++) propios[i].hp = 0;
  const o = socketMundo(l, cfg.socket ?? "pecho");
  for (let i = 0; i < (cfg.cantidad ?? 2); i++) {
    const a = l.yaw + (i - ((cfg.cantidad ?? 2) - 1) / 2) * 1.1;
    nuevaEntidad(sim, "dron", l, {
      clase: cfg.clase ?? "ultron", proyectil: cfg.clase === "torreta" ? "repulsorTorreta" : "laserDron", pos: { x: o.x + Math.sin(a) * 0.6, y: o.y + 0.2, z: o.z + Math.cos(a) * 0.6 }, vel: { x: Math.sin(a) * 6, y: 4, z: Math.cos(a) * 6 },
      hp: cfg.hp ?? 110, hpMax: cfg.hp ?? 110, vida: cfg.vida ?? 720, cadencia: cfg.cadencia ?? 55, cadenciaBase: cfg.cadencia ?? 55, recarga: 20 + i * 12,
      rango: cfg.rango ?? 6, golpe: cfg.golpe, indice: i, objetivo: null, rafaga: 0,
    });
  }
}

function actualizarDron(sim, e) {
  const l = sim.luchador(e.duenio);
  e.vida--;
  if (!l || e.vida <= 0 || e.hp <= 0) {
    sim.entidades = sim.entidades.filter((x) => x !== e);
    sim.emitir({ tipo: "dronDestruido", entidad: e.id, punto: copiar(e.pos), destruido: e.hp <= 0 });
    return false;
  }
  // Objetivo: el rival del dueño si está a menos de 20 m; si no, escolta.
  const obj = sim.objetivoDe(l);
  const atacar = obj && vivo(obj) && distXZ(obj.pos, e.pos) < 20;
  e.objetivo = atacar ? obj.id : null;
  let dest;
  const ang = sim.frame * 0.02 + e.indice * 2.1;
  if (atacar) {
    // Órbita de ataque alrededor del rival, a `rango` metros y algo más alto.
    dest = { x: obj.pos.x + Math.sin(ang) * e.rango, y: obj.pos.y + 2.4 + (e.indice % 2) * 0.8, z: obj.pos.z + Math.cos(ang) * e.rango };
  } else dest = { x: l.pos.x + Math.sin(ang) * 1.8, y: l.pos.y + 2.6, z: l.pos.z + Math.cos(ang) * 1.8 };
  const d = { x: dest.x - e.pos.x, y: dest.y - e.pos.y, z: dest.z - e.pos.z };
  const acel = 14, vmax = 9;
  e.vel.x += d.x * acel * DT - e.vel.x * 2.2 * DT; e.vel.y += d.y * acel * DT - e.vel.y * 2.2 * DT; e.vel.z += d.z * acel * DT - e.vel.z * 2.2 * DT;
  const s = Math.hypot(e.vel.x, e.vel.y, e.vel.z);
  if (s > vmax) { e.vel.x *= vmax / s; e.vel.y *= vmax / s; e.vel.z *= vmax / s; }
  // Separación entre drones y salida de obstáculos.
  for (const o of sim.entidades) {
    if (o === e || o.tipo !== "dron") continue;
    const dd = dist3(o.pos, e.pos);
    if (dd < 1.1 && dd > 1e-3) { e.vel.x += (e.pos.x - o.pos.x) / dd * 3; e.vel.z += (e.pos.z - o.pos.z) / dd * 3; }
  }
  e.pos.x += e.vel.x * DT; e.pos.y = Math.max(1.2, e.pos.y + e.vel.y * DT); e.pos.z += e.vel.z * DT;
  const obs = obstaculoEn(sim.escenario, e.pos, 0.4);
  if (obs) { const n = normalFuera(obs, e.pos.x, e.pos.z); e.pos.x += n.x * 0.15; e.pos.z += n.z * 0.15; e.vel.y += 1.5; }
  // Disparo hacia el pecho del objetivo (la ráfaga coordinada dura `rafagaHasta`).
  if (e.rafagaHasta && sim.frame > e.rafagaHasta) { e.cadencia = e.cadenciaBase ?? e.cadencia; e.rafagaHasta = 0; }
  if (e.recarga > 0) e.recarga--;
  if (atacar && e.recarga <= 0) {
    const dir = norm({ x: obj.pos.x - e.pos.x, y: obj.pos.y + obj.def.hurtbox.alto * 0.55 - e.pos.y, z: obj.pos.z - e.pos.z });
    sim.lanzarProyectilDesde(l, e.pos, dir, { tipo: e.proyectil ?? "laserDron", velocidad: 30, vida: 50, radio: 0.22, golpe: e.golpe });
    e.recarga = e.cadencia;
  }
  return true;
}

// Orden coordinada: todos los drones disparan una ráfaga a la vez.
function ordenDrones(sim, l, ac) {
  for (const e of sim.entidades) if (e.tipo === "dron" && e.duenio === l.id) { e.recarga = 0; e.cadencia = ac.cadencia ?? 12; e.rafagaHasta = sim.frame + (ac.frames ?? 60); }
}

// Los drones reciben golpes cuerpo a cuerpo y proyectiles.
export function golpesADrones(sim, a, hbs) {
  for (const e of sim.entidades) {
    if (e.tipo !== "dron" || e.equipo === a.equipo) continue;
    for (const hb of hbs) {
      const clave = `${hb.indice}:dron:${e.id}`;
      if (a.golpesHechos.includes(clave) || dist3(hb.centro, e.pos) > hb.radio + 0.45) continue;
      a.golpesHechos.push(clave);
      danarDron(sim, e, hb.golpe.dano, hb.centro);
    }
  }
}
export function danarDron(sim, e, dano, punto) {
  e.hp -= dano;
  sim.emitir({ tipo: "dronGolpeado", entidad: e.id, punto: copiar(punto ?? e.pos) });
}

// ---------------------------------------------------------------------- portales
export function crearPortales(sim, l, cfg, obj) {
  for (const e of sim.entidades) if (e.tipo === "portal" && e.duenio === l.id) e.vida = Math.min(e.vida, 10);
  const ya = l.yaw;
  const a = { x: l.pos.x + Math.sin(ya) * 2.2, y: 1.35, z: l.pos.z + Math.cos(ya) * 2.2, yaw: ya + Math.PI };
  const dest = puntoApuntado(l, obj, cfg.distancia ?? 12, cfg.distanciaMin ?? 5);
  // La salida mira hacia el rival (o en la dirección de la mira): se sale "de frente".
  const haciaObj = obj ? Math.atan2(obj.pos.x - dest.x, obj.pos.z - dest.z) : ya;
  const b = { x: dest.x - Math.sin(haciaObj) * 1.5, y: 1.35, z: dest.z - Math.cos(haciaObj) * 1.5, yaw: haciaObj };
  // Ninguna boca dentro de un obstáculo.
  for (const p of [a, b]) for (let i = 0; i < 6 && puntoDentroObstaculo(sim.escenario, p, 1.3); i++) { p.x -= Math.sin(p.yaw) * 0.6; p.z -= Math.cos(p.yaw) * 0.6; }
  return nuevaEntidad(sim, "portal", l, { clase: "mistico", a, b, radio: cfg.radio ?? 1.25, vida: cfg.vida ?? 480, vidaMax: cfg.vida ?? 480, cruces: {} });
}

// Transforma posición y velocidad al atravesar una boca: entra por el frente de A y
// sale por el frente de B (la orientación relativa se conserva).
function transportar(p, vel, desde, hacia) {
  const rot = hacia.yaw - desde.yaw + Math.PI;
  const s = Math.sin(rot), c = Math.cos(rot);
  const rx = p.x - desde.x, rz = p.z - desde.z;
  const nx = rx * c + rz * s, nz = -rx * s + rz * c;
  const out = { x: hacia.x + nx, y: hacia.y + (p.y - desde.y), z: hacia.z + nz };
  const v = vel ? { x: vel.x * c + vel.z * s, y: vel.y, z: -vel.x * s + vel.z * c } : null;
  return { pos: out, vel: v, giro: rot };
}

const ladoPortal = (b, p) => (p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw);
const dentroDisco = (b, p, r) => {
  const lx = (p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw);
  return Math.abs(lx) < r && Math.abs(p.y - b.y) < r * 1.25;
};

function actualizarPortal(sim, e) {
  if (--e.vida <= 0) { sim.entidades = sim.entidades.filter((x) => x !== e); sim.emitir({ tipo: "portalCierra", entidad: e.id, punto: copiar(e.a) }); return false; }
  for (const k in e.cruces) if (--e.cruces[k] <= 0) delete e.cruces[k];
  const cruzar = (clave, previo, actual, vel, aplicar) => {
    if (e.cruces[clave]) return;
    for (const [desde, hacia] of [[e.a, e.b], [e.b, e.a]]) {
      const s0 = ladoPortal(desde, previo), s1 = ladoPortal(desde, actual);
      if (s0 > 0 && s1 <= 0 && dentroDisco(desde, actual, e.radio)) {
        const t = transportar(actual, vel, desde, hacia);
        // Se aparece un poco por delante de la salida.
        t.pos.x += Math.sin(hacia.yaw) * 0.6; t.pos.z += Math.cos(hacia.yaw) * 0.6;
        aplicar(t);
        e.cruces[clave] = 12;
        sim.emitir({ tipo: "portalCruce", entidad: e.id, punto: copiar(t.pos), clave });
        return;
      }
    }
  };
  for (const l of sim.luchadores) {
    const c0 = { x: l.posPrevia.x, y: l.posPrevia.y + 1, z: l.posPrevia.z }, c1 = { x: l.pos.x, y: l.pos.y + 1, z: l.pos.z };
    cruzar(`l${l.id}`, c0, c1, l.vel, (t) => {
      const piso = pisoEn(t.pos.x, t.pos.z, t.pos.y - 1);
      l.pos = { x: t.pos.x, y: Math.max(piso, t.pos.y - 1), z: t.pos.z }; l.posPrevia = copiar(l.pos);
      l.vel = t.vel; l.yaw += t.giro; l.yawPrevio = l.yaw; l.enSuelo = l.pos.y <= piso + 0.01;
    });
  }
  for (const p of sim.proyectiles) {
    cruzar(`p${p.id}`, p.posPrevia, p.pos, p.vel, (t) => { p.pos = t.pos; p.posPrevia = copiar(t.pos); p.vel = t.vel; p.origen = copiar(t.pos); p.vida = Math.max(p.vida, 30); });
  }
  return true;
}

// ---------------------------------------------------------------------- áreas persistentes
export function crearArea(sim, l, cfg, obj) {
  const centro = cfg.centro === "apuntado" ? puntoApuntado(l, obj, cfg.alcance ?? 12, cfg.alcanceMin ?? 0)
    : cfg.centro === "rival" && obj ? { x: obj.pos.x, y: pisoEn(obj.pos.x, obj.pos.z, obj.pos.y), z: obj.pos.z }
    : { x: l.pos.x + Math.sin(l.yaw) * (cfg.adelante ?? 0), y: pisoEn(l.pos.x + Math.sin(l.yaw) * (cfg.adelante ?? 0), l.pos.z + Math.cos(l.yaw) * (cfg.adelante ?? 0), l.pos.y), z: l.pos.z + Math.cos(l.yaw) * (cfg.adelante ?? 0) };
  return nuevaEntidad(sim, "area", l, {
    clase: cfg.clase, pos: centro, radio: cfg.radio, vida: cfg.vida, vidaMax: cfg.vida, cadencia: cfg.cadencia ?? 20,
    golpe: cfg.golpe, alto: cfg.alto ?? 2.5, sigue: !!cfg.sigue, rayos: cfg.rayos ?? null, ralentiza: cfg.ralentiza ?? 0, atrapa: cfg.atrapa ?? 0,
  });
}

function actualizarArea(sim, e) {
  const l = sim.luchador(e.duenio);
  if (--e.vida <= 0 || !l) { sim.entidades = sim.entidades.filter((x) => x !== e); sim.emitir({ tipo: "areaFin", entidad: e.id, clase: e.clase, punto: copiar(e.pos) }); return false; }
  if (e.sigue && l) { e.pos.x = l.pos.x; e.pos.z = l.pos.z; }
  // Tormenta: rayos periódicos sobre rivales dentro del área (impacto retardado visible).
  if (e.rayos && e.t % e.rayos.cadencia === 0) {
    for (const v of sim.luchadores) {
      if (v.equipo === e.equipo || !vivo(v) || distXZ(v.pos, e.pos) > e.radio) continue;
      crearZona(sim, { pos: { x: v.pos.x + v.vel.x * 0.25, y: pisoEn(v.pos.x, v.pos.z, v.pos.y), z: v.pos.z + v.vel.z * 0.25 }, radio: e.rayos.radio ?? 1.6, retardo: e.rayos.retardo ?? 22, golpe: e.rayos.golpe, equipo: e.equipo, duenio: e.duenio, clase: "rayo" });
    }
  }
  for (const v of sim.luchadores) {
    if (v.equipo === e.equipo || !vivo(v)) continue;
    if (distXZ(v.pos, e.pos) > e.radio + v.def.hurtbox.radio * 0.5 || v.pos.y > e.pos.y + e.alto) continue;
    if (e.ralentiza) v.efectos.lento = Math.max(v.efectos.lento, e.ralentiza);
    if (e.atrapa) { v.efectos.atrapado = Math.max(v.efectos.atrapado, e.atrapa); v.efectos.atadura = Math.max(v.efectos.atadura ?? 0, e.atrapa); v.ataduraClase = "atadura"; }
    if (e.golpe && e.t % e.cadencia === 0) {
      const d = distXZ(v.pos, e.pos), n = d > 0.05 ? { x: (v.pos.x - e.pos.x) / d, z: (v.pos.z - e.pos.z) / d } : { x: 0, z: 1 };
      sim.resolver(l, v, e.golpe, { direccion: n, punto: pecho(v, 0.4), proyectil: true });
    }
  }
  if (e.clase === "fuego" && e.t % 30 === 0) for (const ob of sim.objetos) {
    if (ob.estado !== "destruido" && distXZ(ob.pos, e.pos) < e.radio) danarObjeto(sim, ob, 18, ob.pos);
  }
  return true;
}

// ---------------------------------------------------------------------- haces continuos
export function crearHaz(sim, l, cfg) {
  for (const e of sim.entidades) if (e.tipo === "haz" && e.duenio === l.id && e.socket === cfg.socket) e.vida = 0;
  return nuevaEntidad(sim, "haz", l, {
    clase: cfg.clase, socket: cfg.socket, largoMax: cfg.largo ?? 20, radio: cfg.radio ?? 0.35, radioFin: cfg.radioFin ?? cfg.radio ?? 0.35,
    vida: cfg.frames, vidaMax: cfg.frames, cadencia: cfg.cadencia ?? 6, golpe: cfg.golpe, largo: 0, origen: socketMundo(l, cfg.socket), dir: l.dirAtaque ?? { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) },
    crecer: cfg.crecer ?? 6, ataque: l.ataque?.id ?? null, golpeados: {},
  });
}

function actualizarHaz(sim, e) {
  const l = sim.luchador(e.duenio);
  const activo = l && vivo(l) && l.estado === "ataque" && l.ataque?.id === e.ataque;
  if (--e.vida <= 0 || !activo) { sim.entidades = sim.entidades.filter((x) => x !== e); sim.emitir({ tipo: "hazFin", entidad: e.id, clase: e.clase }); return false; }
  e.origen = socketMundo(l, e.socket);
  e.dir = norm(l.dirAtaque ?? { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) });
  const objetivoLargo = Math.min(e.largoMax, e.largoMax * (e.t + 1) / e.crecer);
  // Raycast por pasos: se detiene en el primer obstáculo, el suelo o el primer rival.
  let largo = objetivoLargo, golpeado = null;
  for (let s = 0.3; s <= objetivoLargo; s += 0.3) {
    const p = { x: e.origen.x + e.dir.x * s, y: e.origen.y + e.dir.y * s, z: e.origen.z + e.dir.z * s };
    const r = e.radio + (e.radioFin - e.radio) * (s / e.largoMax);
    if (p.y <= pisoEn(p.x, p.z, p.y) + 0.02 || puntoDentroObstaculo(sim.escenario, p, 0)) {
      largo = s;
      const est = estructuraEn(sim, p, 0.05);
      if (est && e.t % e.cadencia === 0) danarEstructura(sim, est, e.golpe.dano * 0.8, p);
      break;
    }
    const v = sim.luchadores.find((x) => x.equipo !== e.equipo && vivo(x) && esferaContraCapsula(p, r, hurtbox(x)));
    if (v) { largo = s; golpeado = v; break; }
  }
  e.largo = largo;
  e.punta = { x: e.origen.x + e.dir.x * largo, y: e.origen.y + e.dir.y * largo, z: e.origen.z + e.dir.z * largo };
  if (golpeado && e.t % e.cadencia === 0) {
    const h = Math.hypot(e.dir.x, e.dir.z) || 1;
    sim.resolver(l, golpeado, e.golpe, { direccion: { x: e.dir.x / h, z: e.dir.z / h }, punto: copiar(e.punta), proyectil: true });
  }
  if (!golpeado && e.t % 10 === 0) for (const ob of sim.objetos) {
    if (ob.estado !== "destruido" && dist3(ob.pos, e.punta) < ob.radio + e.radioFin + 0.3) { danarObjeto(sim, ob, e.golpe.dano * 0.8, e.punta); impulsar(ob, e.dir.x * 8, 3, e.dir.z * 8, e.equipo, e.duenio); }
  }
  return true;
}

// ---------------------------------------------------------------------- estructuras (0.7)
const MAX_ESTRUCTURAS = 14;
export function crearEstructura(sim, l, cfg, x, z, extra = {}) {
  // Límite global: la más vieja se derrumba (presupuesto de colisión y render).
  const propias = sim.entidades.filter((e) => e.tipo === "estructura");
  if (propias.length >= MAX_ESTRUCTURAS) romperEstructura(sim, propias[0], "limite");
  const r = Math.max(0.3, Math.min(2, cfg.r ?? 0.6));
  return nuevaEntidad(sim, "estructura", l, {
    clase: cfg.clase, pos: { x, y: pisoEn(x, z, l?.pos.y ?? 0), z }, r, hMax: cfg.h ?? 1.8, h: 0, subir: cfg.subir ?? 8,
    hp: cfg.hp ?? 150, hpMax: cfg.hp ?? 150, vida: cfg.vida ?? 900, golpe: cfg.golpe ?? null, golpeados: [],
    rotY: extra.rotY ?? 0, inclina: extra.inclina ?? 0, semilla: (sim.frame * 31 + sim.sigIdEntidad * 17) % 997,
  });
}

function actualizarEstructura(sim, e) {
  if (e.h < e.hMax) {
    e.h = Math.min(e.hMax, (e.hMax * e.t) / e.subir);
    // Al brotar, lanza a los rivales que estén encima o pegados (no a su dueño).
    if (e.golpe) for (const v of sim.luchadores) {
      if (v.equipo === e.equipo || !vivo(v) || e.golpeados.includes(v.id)) continue;
      const d = Math.hypot(v.pos.x - e.pos.x, v.pos.z - e.pos.z);
      if (d > e.r + v.def.hurtbox.radio * 0.8 || v.pos.y > e.h + 0.3) continue;
      e.golpeados.push(v.id);
      const n = d > 0.05 ? { x: (v.pos.x - e.pos.x) / d, z: (v.pos.z - e.pos.z) / d } : { x: 0, z: 1 };
      sim.resolver(sim.luchador(e.duenio), v, e.golpe, { direccion: n, punto: { x: v.pos.x, y: v.pos.y + 0.3, z: v.pos.z }, proyectil: true });
    }
  }
  if (--e.vida <= 0) romperEstructura(sim, e, "tiempo");
}

export function danarEstructura(sim, e, dano, punto = null) {
  if (!sim.entidades.includes(e) || dano <= 0) return;
  e.hp -= dano;
  sim.emitir({ tipo: "estructuraGolpe", entidad: e.id, clase: e.clase, dano, punto: copiar(punto ?? { x: e.pos.x, y: e.h * 0.6, z: e.pos.z }) });
  if (e.hp <= 0) romperEstructura(sim, e, "rota");
}

export function romperEstructura(sim, e, motivo) {
  if (!sim.entidades.includes(e)) return;
  sim.entidades = sim.entidades.filter((x) => x !== e);
  sim.emitir({ tipo: "estructuraRota", entidad: e.id, clase: e.clase, motivo, r: e.r, h: e.h, semilla: e.semilla, punto: { x: e.pos.x, y: e.h * 0.5, z: e.pos.z } });
}

// Estructura que contiene el punto (con margen), o null.
export function estructuraEn(sim, p, margen = 0) {
  for (const e of sim.entidades) {
    if (e.tipo !== "estructura" || p.y > e.pos.y + e.h || p.y < e.pos.y - 0.1) continue;
    if (Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < e.r + margen) return e;
  }
  return null;
}

// Colisionadores de las estructuras (cilindros) para el mundo físico de este frame.
export function colisionadoresEstructuras(sim) {
  const out = [];
  for (const e of sim.entidades) if (e.tipo === "estructura" && e.h > 0.05) out.push({ id: `est-${e.id}`, x: e.pos.x, z: e.pos.z, r: e.r, base: e.pos.y, h: e.pos.y + e.h, estructura: e.id, escalable: false });
  return out;
}

// Puntos de anclaje (telarañas, tentáculos, cables): topes de obstáculos altos del
// escenario y de estructuras de poder. Se elige el mejor hacia adelante y arriba.
export function mejorAncla(sim, l, dir, { alcance = 12, alturaMin = 2 } = {}) {
  let mejor = null, puntaje = -Infinity;
  const considerar = (x, y, z) => {
    const dx = x - l.pos.x, dz = z - l.pos.z, dh = Math.hypot(dx, dz), dy = y - l.pos.y;
    if (dh < 3 || dh > alcance * 1.6 || dy < alturaMin) return;
    const alineado = (dx * dir.x + dz * dir.z) / dh;
    if (alineado < 0.45) return;
    const p = alineado * 3 - Math.abs(dh - alcance) * 0.25 + Math.min(dy, 10) * 0.15;
    if (p > puntaje) { puntaje = p; mejor = { x, y, z }; }
  };
  for (const o of sim.escenario.obstaculos) if (o.h - (o.base ?? 0) >= 2.4 && !o.estructura && !o.techo && !o.muro && !o.losa) considerar(o.x, o.h, o.z);
  for (const a of sim.escenario.anclajes ?? []) considerar(a.x, a.y, a.z);
  return mejor;
}

// ---------------------------------------------------------------------- pasivas
// Estela de fuego de Human Torch en combustión: deja zonas ardientes al desplazarse.
function pasivas(sim) {
  for (const l of sim.luchadores) {
    const est = l.def.estelaFuego;
    if (!est || !(l.efectos.combustion > 0) || sim.frame % est.cada !== 0) continue;
    if (Math.hypot(l.vel.x, l.vel.z) < 4 || l.pos.y - (l.piso ?? 0) > 4) continue;
    const propias = sim.entidades.filter((e) => e.tipo === "area" && e.duenio === l.id && e.clase === "estela");
    if (propias.length >= est.max) propias[0].vida = 1;
    nuevaEntidad(sim, "area", l, { clase: "estela", pos: { x: l.pos.x, y: l.piso ?? 0, z: l.pos.z }, radio: est.radio, vida: est.vida, vidaMax: est.vida, cadencia: 24, golpe: est.golpe, alto: 2, sigue: false, rayos: null, ralentiza: 0, atrapa: 0 });
  }
}

// ---------------------------------------------------------------------- bucle
export function actualizarEntidades(sim) {
  pasivas(sim);
  for (const e of [...sim.entidades]) {
    if (!sim.entidades.includes(e)) continue;
    e.t++;
    if (e.tipo === "cuerda") actualizarCuerda(sim, e);
    else if (e.tipo === "arma") actualizarArma(sim, e);
    else if (e.tipo === "dron") actualizarDron(sim, e);
    else if (e.tipo === "portal") actualizarPortal(sim, e);
    else if (e.tipo === "area") actualizarArea(sim, e);
    else if (e.tipo === "haz") actualizarHaz(sim, e);
    else if (e.tipo === "estructura") actualizarEstructura(sim, e);
  }
}

// Escudos (Strange, Iron Man): disco frontal que intercepta proyectiles y golpes de frente.
export function escudoIntercepta(v, direccionGolpe) {
  if (!(v.efectos?.escudo > 0) || !(v.escudoHp > 0)) return false;
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
  return fx * -direccionGolpe.x + fz * -direccionGolpe.z > 0.35;
}

const sobreCabeza = (l) => ({ x: l.pos.x + Math.sin(l.yaw) * 0.2, y: l.pos.y + l.def.hurtbox.alto + 0.75, z: l.pos.z + Math.cos(l.yaw) * 0.2 });

// ---------------------------------------------------------------------- acciones
const ACCIONES_PODER = {
  cuerda(sim, l, ac, obj) { lanzarCuerda(sim, l, ac, obj); },
  lanzarArma(sim, l, ac, obj) {
    if (l.armaFuera?.[ac.clase] != null) { llamarArma(sim, l, ac.clase); return; }
    lanzarArma(sim, l, ac, obj);
  },
  llamarArma(sim, l, ac) { llamarArma(sim, l, ac.clase); },
  drones(sim, l, ac) { crearDrones(sim, l, ac); },
  ordenDrones,
  portal(sim, l, ac, obj) { crearPortales(sim, l, ac, obj); },
  area(sim, l, ac, obj) { crearArea(sim, l, ac, obj); },
  haz(sim, l, ac) { crearHaz(sim, l, ac); },
  escudo(sim, l, ac) { l.efectos.escudo = ac.frames; l.escudoHp = ac.hp ?? 300; l.escudoClase = ac.clase ?? "mistico"; sim.emitir({ tipo: "escudo", luchador: l.id, clase: l.escudoClase }); },
  // Rayo del cielo sobre el punto apuntado o el rival (Thor): impacto retardado visible.
  rayoCielo(sim, l, ac, obj) {
    const p = ac.sobreRival && obj ? { x: obj.pos.x, y: pisoEn(obj.pos.x, obj.pos.z, obj.pos.y), z: obj.pos.z } : puntoApuntado(l, obj, ac.alcance ?? 14, ac.alcanceMin ?? 2);
    crearZona(sim, { pos: p, radio: ac.radio ?? 1.8, retardo: ac.retardo ?? 20, golpe: ac.golpe, equipo: l.equipo, duenio: l.id, clase: "rayo" });
  },
  // Curación/autorreparación inmediata y regeneración en el tiempo.
  curar(sim, l, ac) {
    const cura = Math.min(ac.cantidad, l.def.vida - l.hp);
    l.hp += cura; if (l.vidaRecuperable) l.vidaRecuperable = Math.max(0, l.vidaRecuperable - cura);
    sim.emitir({ tipo: "curacion", luchador: l.id, cantidad: cura, clase: ac.clase ?? "regeneracion", punto: copiar(l.pos) });
  },
  estado(sim, l, ac) { l.efectos[ac.efecto] = Math.max(l.efectos[ac.efecto] ?? 0, ac.frames); sim.emitir({ tipo: "efecto", luchador: l.id, efecto: ac.efecto, frames: ac.frames }); },
  // Cambio de arma (Deadpool): katanas ↔ pistolas.
  cambiarArma(sim, l) { l.armaActiva = l.armaActiva === "pistolas" ? "katanas" : "pistolas"; sim.emitir({ tipo: "cambioArma", luchador: l.id, arma: l.armaActiva }); },
  // ---- 0.7: terreno de poder
  // Levanta estructuras: "anillo" alrededor del luchador (Hulk al caer) o "linea"
  // perpendicular a la mira delante de él (muro de chatarra de Magneto).
  alzarEstructuras(sim, l, ac, obj) {
    const n = ac.n ?? 5;
    const yaw = ac.patron === "linea" && l.apunte ? Math.atan2(l.apunte.x, l.apunte.z) : l.yaw;
    for (let i = 0; i < n; i++) {
      const j = ((sim.frame * 13 + i * 29) % 17) / 17;   // variación determinista
      let x, z;
      if (ac.patron === "linea") {
        const lado = (i - (n - 1) / 2) * (ac.separacion ?? 1.15);
        x = l.pos.x + Math.sin(yaw) * (ac.adelante ?? 2.4) + Math.cos(yaw) * lado;
        z = l.pos.z + Math.cos(yaw) * (ac.adelante ?? 2.4) - Math.sin(yaw) * lado;
      } else {
        const a = yaw + (i / n) * Math.PI * 2 + j * 0.4;
        const r = (ac.radio ?? 2.8) + j * 0.6;
        x = l.pos.x + Math.sin(a) * r; z = l.pos.z + Math.cos(a) * r;
      }
      if (!dentroDeArena(sim.escenario, x, z, 0.8)) continue;
      // 0.11: sobre el mismo piso que Hulk/Magneto (no en el vacío ni dentro de un muro).
      const piso = pisoEn(x, z, l.pos.y);
      if (Math.abs(piso - (l.piso ?? piso)) > 0.6) continue;
      if (sim.escenario.obstaculos.some((o) => o.h > piso + 0.5 && (o.base ?? 0) < piso + 1.5 && distanciaBorde(o, x, z) < (ac.r ?? 0.6))) continue;
      crearEstructura(sim, l, { ...ac, h: (ac.h ?? 1.8) * (0.8 + j * 0.4), r: (ac.r ?? 0.6) * (0.85 + j * 0.3) }, x, z, { rotY: yaw + j * 2.4, inclina: (j - 0.5) * (ac.clase === "chatarra" ? 0.15 : 0.5) });
    }
    sim.emitir({ tipo: "grieta", clase: ac.clase, punto: { x: l.pos.x, y: l.piso ?? 0, z: l.pos.z }, radio: (ac.radio ?? 2.8) + 1.2 });
  },
  // Hulk: toma el objeto lanzable más cercano delante; si no hay, arranca una losa del
  // techo (deja un cráter persistente). La pieza queda sobre su cabeza hasta arrojarla.
  arrancarLosa(sim, l, ac) {
    const fx = Math.sin(l.yaw), fz = Math.cos(l.yaw);
    let o = sim.objetos.filter((x) => x.estado !== "destruido" && x.estado !== "controlado" && x.lanzable)
      .map((x) => ({ x, d: Math.hypot(x.pos.x - (l.pos.x + fx * 1.2), x.pos.z - (l.pos.z + fz * 1.2)) }))
      .filter(({ x, d }) => d < (ac.alcance ?? 2.6) && x.pos.y < 2).sort((a, b) => a.d - b.d)[0]?.x;
    if (!o) {
      // Máximo 4 losas vivas: la más vieja se deshace.
      const losas = sim.objetos.filter((x) => x.tipo === "losa" && x.estado !== "destruido");
      if (losas.length >= 4) danarObjeto(sim, losas[0], 9999, losas[0].pos);
      const p = { x: l.pos.x + fx * 1.5, y: 0.2, z: l.pos.z + fz * 1.5 };
      o = crearObjeto({ tipo: "losa", x: p.x, y: p.y, z: p.z, rotY: l.yaw }, `losa-${sim.frame}-${l.id}`);
      sim.objetos.push(o);
      sim.emitir({ tipo: "grieta", clase: "losa", punto: { x: p.x, y: pisoEn(p.x, p.z, l.pos.y), z: p.z }, radio: 1.5, crater: true });
    }
    tomarControl(o, l, 0, sobreCabeza(l));
    o.equipo = l.equipo;
    sim.emitir({ tipo: "losaArrancada", luchador: l.id, objeto: o.id, clase: o.tipo, punto: copiar(o.pos) });
  },
  sostenerSobreCabeza(sim, l) { for (const o of controladosPor(sim, l)) o.objetivo = sobreCabeza(l); },
  // Magneto: funde los objetos que controla en un muro de chatarra delante de él.
  muroChatarra(sim, l, ac, obj) {
    const lista = controladosPor(sim, l);
    if (!lista.length) return;
    for (const o of lista) { o.estado = "destruido"; o.reaparece = o.temporal ? 0 : 600; sim.emitir({ tipo: "objetoDisuelto", objeto: o.id, punto: copiar(o.pos) }); }
    ACCIONES_PODER.alzarEstructuras(sim, l, { ...ac, n: Math.min(5, 2 + lista.length) }, obj);
  },
  recargar(sim, l, ac) { l.recurso = ac.cantidad ?? 12; sim.emitir({ tipo: "recarga", luchador: l.id }); },
  // Descarga de energía almacenada (Black Panther): radio y daño escalan con la carga.
  descarga(sim, l, ac) {
    const k = Math.max(0, Math.min(1, l.recurso / 100));
    const g = { ...ac.golpe, dano: Math.round(ac.golpe.dano * (1 + k * (ac.escala ?? 1.6))), empuje: { h: ac.golpe.empuje.h * (1 + k), v: ac.golpe.empuje.v * (1 + k * 0.6) }, lanza: k > 0.45 || ac.golpe.lanza };
    sim.crearOnda({ centro: { x: l.pos.x, y: l.pos.y, z: l.pos.z }, radioMax: ac.radioMin + (ac.radioMax - ac.radioMin) * k, radioInicial: 0.4, frames: 12, alto: 2.8, equipo: l.equipo, duenio: l.id, golpe: g, clase: ac.clase ?? "cinetica", rompe: 60 + 140 * k });
    sim.emitir({ tipo: "descarga", luchador: l.id, carga: k, punto: copiar(l.pos) });
    l.recurso = 0;
  },
};
registrarAcciones(ACCIONES_PODER);
