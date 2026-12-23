// Acciones de habilidades (0.5): efectos que un ataque dispara en un frame concreto
// (`ataque.acciones = [{ frame, tipo, ...parámetros }]`) o al aterrizar
// (`ataque.alAterrizar`). Los datos de cada personaje solo declaran qué acción y con
// qué parámetros: la lógica vive aquí, es determinista y no depende del render.
//
// También gestiona:
//  - ondas expansivas (anillos que crecen y golpean una vez a cada víctima),
//  - zonas de impacto retardado (el definitivo de Magneto),
//  - efectos de estado temporales en los luchadores (l.efectos).

import { DT } from "../motor/constantes.js";
import { copiar, distXZ, puntoLocal } from "../motor/vec.js";
import { golpe } from "../../datos/personajes/utilidades.js";
import {
  controladosPor, crearObjeto, danarObjeto, impulsar, lanzarObjeto, objetosMagneticosCerca, tomarControl,
} from "./objetos.js";
import { sumarRecurso } from "./recursos.js";
import { danarEscena } from "./destruccion.js";
import { arrancarMetalEscena } from "./interacciones.js";
import { distanciaBorde, pisoEn } from "../fisicas/fisica.js";

// ------------------------------------------------------------ efectos de estado
// 0.6: escudo (Strange/Iron Man), atadura (telarañas/ataduras visibles en el cuerpo), arrastrado
// (una cuerda tira de la víctima), sentido (sentido arácnido), radar (Daredevil),
// combustion (Human Torch encendido), berserker (Wolverine), electrico (Thor cargado).
export const EFECTOS = ["lento", "atrapado", "coraza", "campo", "furiaGamma", "sinVuelo", "escudo", "atadura", "arrastrado", "sentido", "radar", "combustion", "berserker", "electrico", "intangible"];
export const efectosVacios = () => Object.fromEntries(EFECTOS.map((k) => [k, 0]));

export function actualizarEfectos(l) {
  for (const k of EFECTOS) if (l.efectos[k] > 0) l.efectos[k]--;
  if (l.efectos.coraza > 0 && l.recurso <= 0) l.efectos.coraza = 0; // sin biomasa no hay coraza
}

// ------------------------------------------------------------ apuntado al suelo
// Punto del suelo al que apunta el luchador: rival fijado, o intersección de la mira
// con el plano del suelo (limitada a `alcanceMax`).
export function puntoApuntado(l, obj, alcanceMax = 16, alcanceMin = 3) {
  let p;
  if (obj && (l.lockOn || l.magnetizado)) p = { x: obj.pos.x, y: 0, z: obj.pos.z };
  else {
    const a = l.apunte ?? { x: Math.sin(l.yaw), y: -0.25, z: Math.cos(l.yaw) };
    const ojo = { x: l.pos.x, y: l.pos.y + 1.7, z: l.pos.z };
    let t = a.y < -0.05 ? ojo.y / -a.y : alcanceMax * 0.8;
    const h = Math.hypot(a.x, a.z) || 1;
    if (a.y >= -0.05) p = { x: ojo.x + (a.x / h) * t, y: 0, z: ojo.z + (a.z / h) * t };
    else p = { x: ojo.x + a.x * t, y: 0, z: ojo.z + a.z * t };
  }
  const dx = p.x - l.pos.x, dz = p.z - l.pos.z, d = Math.hypot(dx, dz) || 1;
  const dd = Math.max(alcanceMin, Math.min(alcanceMax, d));
  const x = l.pos.x + (dx / d) * dd, z = l.pos.z + (dz / d) * dd;
  // 0.11: sobre el piso real del punto (azoteas a distintas alturas).
  return { x, y: pisoEn(x, z, Math.max(l.pos.y, obj?.pos.y ?? -Infinity)), z };
}

// Punto 3D al que apunta la mira (para lanzar objetos/proyectiles hacia él).
export function puntoMira(l, obj, distancia = 30) {
  if (obj && (l.lockOn || l.magnetizado)) return { x: obj.pos.x, y: obj.pos.y + obj.def.hurtbox.alto * 0.55, z: obj.pos.z };
  const a = l.apunte ?? { x: Math.sin(l.yaw), y: 0, z: Math.cos(l.yaw) };
  return { x: l.pos.x + a.x * distancia, y: l.pos.y + 1.6 + a.y * distancia, z: l.pos.z + a.z * distancia };
}

const normal = (v) => { const d = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / d, y: v.y / d, z: v.z / d }; };

// ------------------------------------------------------------ ondas expansivas
export function crearOnda(sim, cfg) {
  const o = {
    id: sim.sigIdOnda++, centro: copiar(cfg.centro), radio: cfg.radioInicial ?? 0.3, radioMax: cfg.radioMax,
    paso: (cfg.radioMax - (cfg.radioInicial ?? 0.3)) / Math.max(1, cfg.frames), alto: cfg.alto ?? 1.4,
    golpe: cfg.golpe, equipo: cfg.equipo, duenio: cfg.duenio, golpeados: [], objetosGolpeados: [],
    cono: cfg.cono ?? null, clase: cfg.clase ?? "sismica", rompe: cfg.rompe ?? 0, grosor: cfg.grosor ?? 1.0,
  };
  sim.ondas.push(o);
  sim.emitir({ tipo: "onda", clase: o.clase, punto: copiar(o.centro), radioMax: o.radioMax, frames: cfg.frames, cono: o.cono, duenio: o.duenio });
  return o;
}

function enCono(o, x, z) {
  if (!o.cono) return true;
  const dx = x - o.centro.x, dz = z - o.centro.z, d = Math.hypot(dx, dz) || 1;
  return (dx * o.cono.x + dz * o.cono.z) / d >= Math.cos(o.cono.angulo);
}

export function actualizarOndas(sim) {
  const vivas = [];
  for (const o of sim.ondas) {
    o.radio += o.paso;
    for (const v of sim.luchadores) {
      if (v.equipo === o.equipo || o.golpeados.includes(v.id) || v.hp <= 0) continue;
      const d = Math.hypot(v.pos.x - o.centro.x, v.pos.z - o.centro.z);
      if (d > o.radio + v.def.hurtbox.radio || d < o.radio - o.grosor - 0.6) continue;
      if (v.pos.y - o.centro.y > o.alto) continue;          // las ondas de suelo se esquivan saltando
      if (!enCono(o, v.pos.x, v.pos.z)) continue;
      o.golpeados.push(v.id);
      const n = d > 0.05 ? { x: (v.pos.x - o.centro.x) / d, z: (v.pos.z - o.centro.z) / d } : { x: 0, z: 1 };
      sim.resolver(sim.luchador(o.duenio), v, o.golpe, { direccion: n, punto: { x: v.pos.x, y: v.pos.y + 0.6, z: v.pos.z }, proyectil: true });
    }
    for (const ob of sim.objetos) {
      if (ob.estado === "destruido" || o.objetosGolpeados.includes(ob.id)) continue;
      const d = Math.hypot(ob.pos.x - o.centro.x, ob.pos.z - o.centro.z);
      if (Math.abs(d - o.radio) > o.grosor + ob.radio || ob.pos.y - o.centro.y > o.alto + 0.5 || !enCono(o, ob.pos.x, ob.pos.z)) continue;
      o.objetosGolpeados.push(ob.id);
      const n = d > 0.05 ? { x: (ob.pos.x - o.centro.x) / d, z: (ob.pos.z - o.centro.z) / d } : { x: 0, z: 1 };
      const f = (o.golpe.empuje.h + 4) * 3;
      impulsar(ob, n.x * f, o.golpe.empuje.v * 2 + 6, n.z * f, o.equipo, o.duenio);
      if (o.rompe) danarObjeto(sim, ob, o.rompe, ob.pos);
    }
    // 0.7: las ondas con poder de rotura dañan estructuras (no las del mismo equipo).
    if (o.rompe) for (const e of sim.entidades) {
      if (e.tipo !== "estructura" || e.equipo === o.equipo || (o.estructurasGolpeadas ??= []).includes(e.id)) continue;
      const d = Math.hypot(e.pos.x - o.centro.x, e.pos.z - o.centro.z);
      if (Math.abs(d - o.radio) > o.grosor + e.r || !enCono(o, e.pos.x, e.pos.z)) continue;
      o.estructurasGolpeadas.push(e.id);
      sim.danarEstructura?.(e, o.rompe, { x: e.pos.x, y: Math.min(e.h, 1), z: e.pos.z });
    }
    // 0.11: también dañan los elementos destructibles del escenario que alcanzan.
    if (o.rompe || (o.golpe?.dano ?? 0) >= 40) {
      for (const ob of sim.escenario.obstaculos) {
        if (!ob.destructible || (o.escenaGolpeada ??= []).includes(ob.id)) continue;
        const d = Math.max(0, distanciaBorde(ob, o.centro.x, o.centro.z));
        if (d > o.radio || ob.h < o.centro.y - 0.5 || (ob.base ?? 0) > o.centro.y + o.alto || !enCono(o, ob.x, ob.z)) continue;
        o.escenaGolpeada.push(ob.id);
        danarEscena(sim, ob, (o.rompe || o.golpe.dano * 0.8), { x: ob.x, y: Math.min(ob.h, o.centro.y + 0.8), z: ob.z }, "onda", o.duenio);
      }
    }
    if (o.radio < o.radioMax) vivas.push(o);
  }
  sim.ondas = vivas;
}

// ------------------------------------------------------------ zonas retardadas
export function crearZona(sim, cfg) {
  const z = { id: sim.sigIdOnda++, pos: copiar(cfg.pos), radio: cfg.radio, restante: cfg.retardo, golpe: cfg.golpe, equipo: cfg.equipo, duenio: cfg.duenio, clase: cfg.clase ?? "zona" };
  sim.zonas.push(z);
  sim.emitir({ tipo: "zonaMarcada", clase: z.clase, punto: copiar(z.pos), radio: z.radio, retardo: z.restante, duenio: z.duenio });
  return z;
}

export function actualizarZonas(sim) {
  const vivas = [];
  for (const z of sim.zonas) {
    if (--z.restante > 0) { vivas.push(z); continue; }
    for (const v of sim.luchadores) {
      if (v.equipo === z.equipo || v.hp <= 0) continue;
      const d = distXZ(v.pos, z.pos);
      if (d > z.radio + v.def.hurtbox.radio || v.pos.y > z.pos.y + 4.5) continue;
      const n = d > 0.05 ? { x: (v.pos.x - z.pos.x) / d, z: (v.pos.z - z.pos.z) / d } : { x: 0, z: 1 };
      sim.resolver(sim.luchador(z.duenio), v, z.golpe, { direccion: n, punto: { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, proyectil: true });
    }
    for (const ob of sim.objetos) {
      if (ob.estado === "destruido" || ob.estado === "controlado") continue;
      const d = distXZ(ob.pos, z.pos);
      if (d > z.radio + 1.5) continue;
      const n = d > 0.05 ? { x: (ob.pos.x - z.pos.x) / d, z: (ob.pos.z - z.pos.z) / d } : { x: 0, z: 1 };
      impulsar(ob, n.x * 30, 18, n.z * 30);
    }
    sim.emitir({ tipo: "zonaImpacto", clase: z.clase, punto: copiar(z.pos), radio: z.radio, duenio: z.duenio });
  }
  sim.zonas = vivas;
}

// ------------------------------------------------------------ despachador
// Los módulos de poderes (src/juego/poderes) registran sus propias acciones.
export function registrarAcciones(nuevas) { Object.assign(ACCIONES, nuevas); }

export function ejecutarAccion(sim, l, ac, obj) {
  const f = ACCIONES[ac.tipo];
  if (!f) throw new Error(`Acción desconocida: ${ac.tipo}`);
  return f(sim, l, ac, obj);
}

const golpeDe = (ac, l) => {
  // Escalado por carga (ataques mantenidos) y por furia se aplican al resolver.
  if (!ac.golpe) return null;
  const k = 1 + (l.carga ?? 0) * (ac.escalaCarga ?? 0);
  return k === 1 ? ac.golpe : { ...ac.golpe, dano: Math.round(ac.golpe.dano * k), empuje: { h: ac.golpe.empuje.h * (0.7 + 0.3 * k), v: ac.golpe.empuje.v } };
};

const ACCIONES = {
  // Salto balístico hacia el punto apuntado (Hulk: salto sísmico, Venom: salto ofensivo).
  saltoApuntado(sim, l, ac, obj) {
    const p = puntoApuntado(l, obj, ac.alcanceMax ?? 16, ac.alcanceMin ?? 3);
    const T = (ac.vuelo ?? 40) / 60;
    const g = l.def.movilidad.gravedad * (l.ataque?.gravedadAerea ?? 1);
    l.vel.x = (p.x - l.pos.x) / T; l.vel.z = (p.z - l.pos.z) / T;
    l.vel.y = (p.y - l.pos.y + 0.5 * g * T * T) / T;
    l.enSuelo = false;
    l.objetivoSalto = p;
    l.yaw = Math.atan2(p.x - l.pos.x, p.z - l.pos.z);
    sim.emitir({ tipo: "saltoApuntado", luchador: l.id, desde: copiar(l.pos), hasta: p });
  },

  onda(sim, l, ac) {
    const fw = { x: Math.sin(l.yaw), z: Math.cos(l.yaw) };
    const centro = puntoLocal(l.pos, l.yaw, ac.adelante ?? 0, ac.altura ?? 0.05);
    crearOnda(sim, {
      centro, radioMax: ac.radioMax * (1 + (l.carga ?? 0) * (ac.escalaCarga ?? 0)), frames: ac.frames, golpe: golpeDe(ac, l), alto: ac.alto,
      equipo: l.equipo, duenio: l.id, clase: ac.clase, rompe: ac.rompe ?? 0, grosor: ac.grosor,
      cono: ac.cono ? { x: fw.x, z: fw.z, angulo: ac.cono } : null, radioInicial: ac.radioInicial,
    });
    if (ac.temblor) sim.emitir({ tipo: "temblor", fuerza: ac.temblor, punto: copiar(centro) });
  },

  efecto(sim, l, ac) {
    l.efectos[ac.efecto] = ac.frames;
    sim.emitir({ tipo: "efecto", luchador: l.id, efecto: ac.efecto, frames: ac.frames });
  },

  furiaGamma(sim, l, ac) {
    l.efectos.furiaGamma = ac.frames;
    sumarRecurso(l, 100);
    sim.emitir({ tipo: "efecto", luchador: l.id, efecto: "furiaGamma", frames: ac.frames });
  },

  temblor(sim, l, ac) { sim.emitir({ tipo: "temblor", fuerza: ac.fuerza, punto: copiar(l.pos) }); },

  // ---------------------------------------------------------------- Magneto
  // Q: toma el control de hasta `max` objetos metálicos cercanos (o arranca placas del
  // techo si no hay ninguno). Los objetos vuelan hacia él: golpean a quien se cruce.
  magnetoAtraer(sim, l, ac) {
    const ya = controladosPor(sim, l).length;
    let libres = objetosMagneticosCerca(sim, l.pos, ac.radio, (o) => o.estado !== "controlado" || o.controlador !== l.id);
    libres = libres.filter((o) => !(o.estado === "controlado" && o.controlador !== l.id)).slice(0, Math.max(0, ac.max - ya));
    if (!libres.length && ya === 0 && arrancarMetalEscena(sim, l, ac.radio + 2)) {
      // 0.11: arranca maquinaria real del escenario (equipos de aire, tuberías): su chatarra.
      libres = objetosMagneticosCerca(sim, l.pos, ac.radio + 3, (o) => o.estado !== "controlado").slice(0, ac.max);
    }
    if (!libres.length && ya === 0) {
      // Sin metal cerca: arranca dos placas del techo junto a él.
      for (let i = 0; i < 2; i++) {
        const a = l.yaw + (i ? 1.2 : -1.2);
        const o = crearObjeto({ tipo: "placa", x: l.pos.x + Math.sin(a) * 2.2, y: l.pos.y + 0.1, z: l.pos.z + Math.cos(a) * 2.2 }, `placa-forjada-${sim.frame}-${i}`, { temporal: 900 });
        sim.objetos.push(o); libres.push(o);
      }
    }
    libres.forEach((o, i) => { tomarControl(o, l, ya + i); o.vel.y += 4; });
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: "atraer", objetos: libres.map((o) => o.id), punto: copiar(l.pos) });
  },

  // Forma un núcleo de metal entre las manos (si no tiene objetos bajo control).
  formarPieza(sim, l, ac) {
    if (controladosPor(sim, l).length) return;
    const p = puntoLocal(l.pos, l.yaw, 1.1, 2.0);
    const o = crearObjeto({ tipo: "nucleo", x: p.x, y: p.y, z: p.z }, `nucleo-${sim.frame}-${l.id}`);
    sim.objetos.push(o);
    tomarControl(o, l, 0, puntoLocal(l.pos, l.yaw, 1.1, 2.0));
    o.formado = sim.frame;
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: "formar", objetos: [o.id], punto: p });
  },

  // Mantiene el objeto formado delante de las manos mientras se carga el ataque.
  sostenerPieza(sim, l) {
    const p = puntoLocal(l.pos, l.yaw, 1.2, 2.1);
    for (const o of controladosPor(sim, l)) if (o.objetivo) o.objetivo = p;
  },

  // Lanza la pieza más pesada bajo control hacia la mira (proyectil físico real).
  lanzarPieza(sim, l, ac, obj) {
    const lista = controladosPor(sim, l).sort((a, b) => b.masa - a.masa || (a.objetivo ? -1 : 1));
    const o = lista[0];
    if (!o) return;
    const destino = puntoMira(l, obj, 30);
    const dir = normal({ x: destino.x - o.pos.x, y: destino.y - o.pos.y, z: destino.z - o.pos.z });
    const vel = (ac.vel ?? 26) * (1 + (l.carga ?? 0) * 0.35);
    lanzarObjeto(o, l, dir, vel);
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: "lanzar", objetos: [o.id], punto: copiar(o.pos) });
  },

  // F: pulso de polaridad. Atracción: trae al rival y a los objetos libres.
  // Repulsión: los expulsa (los objetos salen como proyectiles). Luego alterna.
  polaridad(sim, l, ac) {
    const atraer = l.polaridad !== "repeler";
    for (const v of sim.luchadores) {
      if (v.equipo === l.equipo || v.hp <= 0) continue;
      const dx = v.pos.x - l.pos.x, dz = v.pos.z - l.pos.z, d = Math.hypot(dx, dz);
      if (d > ac.radio || d < 0.1) continue;
      const n = { x: dx / d, z: dz / d };
      const k = v.def.metalico ? 1.6 : 1;   // entidades metálicas (Iron Man, Ultron, Wolverine): más afectadas
      const g = atraer
        ? { ...ac.golpeAtraer, empuje: { h: -Math.min(14, (d - 1.8) * 3.2) * k, v: ac.golpeAtraer.empuje.v } }
        : { ...ac.golpeRepeler, empuje: { h: ac.golpeRepeler.empuje.h * k, v: ac.golpeRepeler.empuje.v } };
      sim.resolver(l, v, g, { direccion: n, punto: { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, proyectil: true });
    }
    for (const o of sim.objetos) {
      if (o.estado === "destruido" || !o.metalico || (o.estado === "controlado" && o.controlador === l.id)) continue;
      const dx = o.pos.x - l.pos.x, dy = o.pos.y - (l.pos.y + 1.2), dz = o.pos.z - l.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > ac.radio * 1.3 || d < 0.1) continue;
      if (o.estado === "controlado") o.estado = "libre";
      const s = atraer ? -1 : 1, f = atraer ? 22 : 40;
      impulsar(o, (dx / d) * f * s, atraer ? 10 : 8, (dz / d) * f * s, l.equipo, l.id);
    }
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: atraer ? "pulsoAtraer" : "pulsoRepeler", punto: copiar(l.pos), radio: ac.radio });
    l.polaridad = atraer ? "repeler" : "atraer";
  },

  // R (1): marca la zona y eleva todo el metal (más vigas arrancadas de la estructura)
  // formando una estructura flotante sobre la zona.
  estructura(sim, l, ac, obj) {
    const zona = puntoApuntado(l, obj, ac.alcance ?? 20, 2);
    l.zona = zona;
    const extra = [];
    for (let i = 0; i < (ac.vigasExtra ?? 4); i++) {
      const a = (i / (ac.vigasExtra ?? 4)) * Math.PI * 2 + sim.frame * 0.1;
      extra.push(crearObjeto({ tipo: "viga", x: l.pos.x + Math.cos(a) * 3, y: 0.3, z: l.pos.z + Math.sin(a) * 3, rotY: a }, `viga-forjada-${sim.frame}-${i}`, { temporal: 600 }));
    }
    sim.objetos.push(...extra);
    const piezas = sim.objetos.filter((o) => o.estado !== "destruido" && o.magnetico && !(o.estado === "controlado" && o.controlador !== l.id));
    piezas.forEach((o, i) => {
      const a = (i / piezas.length) * Math.PI * 2, r = 1.2 + (i % 3) * 0.9;
      tomarControl(o, l, i, { x: zona.x + Math.cos(a) * r, y: 7.5 + (i % 4) * 0.8, z: zona.z + Math.sin(a) * r });
      o.velAng = { x: 1.5, y: 2.5, z: 0.8 };
    });
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: "estructura", objetos: piezas.map((o) => o.id), punto: copiar(zona) });
    crearZona(sim, { pos: zona, radio: ac.radio ?? 4.5, retardo: ac.retardo ?? 60, golpe: ac.golpe, equipo: l.equipo, duenio: l.id, clase: "magnetica" });
  },

  // R (2): la estructura cae sobre la zona marcada.
  derribarEstructura(sim, l) {
    const zona = l.zona;
    if (!zona) return;
    for (const o of controladosPor(sim, l)) {
      if (!o.objetivo) continue;
      const dir = normal({ x: zona.x - o.pos.x, y: -o.pos.y, z: zona.z - o.pos.z });
      lanzarObjeto(o, l, dir, 34);
    }
    sim.emitir({ tipo: "magnetismo", luchador: l.id, modo: "derribar", punto: copiar(zona) });
  },

  // Agarres: suelta a la víctima sujeta aplicándole el golpe de lanzamiento/azote.
  //   direccion: "mira" (hacia donde apunta el jugador), "adelante" o "abajo" (azote).
  soltarAgarre(sim, l, ac, obj) {
    const v = l.agarrando ? sim.luchador(l.agarrando) : null;
    l.agarrando = null;
    if (!v) return;
    v.agarradoPor = null;
    v.estado = "lanzado"; v.f = 0; v.hitstun = 1;
    let dir;
    if (ac.direccion === "mira") {
      const p = puntoMira(l, obj && obj.id !== v.id ? obj : null, 20);
      const dx = p.x - l.pos.x, dz = p.z - l.pos.z, d = Math.hypot(dx, dz) || 1;
      dir = { x: dx / d, z: dz / d };
      l.yaw = Math.atan2(dir.x, dir.z);
    } else dir = { x: Math.sin(l.yaw), z: Math.cos(l.yaw) };
    sim.resolver(l, v, golpeDe(ac, l), { direccion: dir, punto: { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, forzado: true });
    if (ac.direccion === "abajo") { v.vel.y = -14; }
    sim.emitir({ tipo: "lanzamiento", atacante: l.id, victima: v.id, punto: copiar(v.pos), azote: ac.direccion === "abajo" });
  },

  // Venom: la coraza simbionte (consume biomasa mientras dura).
  coraza(sim, l, ac) {
    l.efectos.coraza = ac.frames;
    sim.emitir({ tipo: "efecto", luchador: l.id, efecto: "coraza", frames: ac.frames });
  },
};

export const TIPOS_ACCION = Object.keys(ACCIONES);
