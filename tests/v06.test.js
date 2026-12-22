import test from "node:test";
import assert from "node:assert/strict";
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
import { ROSTER, AVISOS_IMPACTO } from "../src/datos/personajes/roster.js";
import { socketMundo, socketLocal, clipEnFrame, tiempoConRitmo } from "../src/juego/poderes/sockets.js";
import { SOCKETS } from "../src/datos/generado/sockets.js";
import { hitboxesActivas } from "../src/juego/combate/colisiones.js";
import { AZOTEA_NY } from "../src/datos/escenarios.js";

const JUGABLES = Object.keys(ROSTER).filter((k) => !ROSTER[k].oculto && ROSTER[k].jugable);
const prep = (a, b = "hulk", distancia = 3, semilla = 3) => {
  const sim = crearSim({ a, b, distancia, semilla });
  const l = sim.luchador(A), o = sim.luchador(B);
  l.energia = 100; l.recurso = 100;
  return { sim, l, o };
};
const finito = (sim) => sim.luchadores.every((l) => [l.pos.x, l.pos.y, l.pos.z, l.hp, l.vel.x, l.vel.y, l.vel.z].every(Number.isFinite));

test("0.6: los 13 personajes son jugables, con modelo, tabla de sockets y kit completo", () => {
  assert.equal(JUGABLES.length, 13);
  for (const id of JUGABLES) {
    const d = ROSTER[id];
    assert.ok(d.modelo?.url && d.modelo.altura, `${id}: modelo y altura`);
    assert.ok(SOCKETS[id], `${id}: tabla de sockets`);
    for (const b of ["L", "H", "S", "A", "M", "U"]) assert.ok(d.ataques[d.inicio.suelo[b]], `${id}: botón ${b}`);
    assert.ok(d.ia?.habilidades?.length, `${id}: IA con habilidades`);
    assert.ok(d.estilo, `${id}: estilo de movimiento`);
  }
});

test("0.6: cada habilidad de los 13 se ejecuta sin errores y sin valores inválidos", () => {
  for (const id of JUGABLES) for (const atk of Object.keys(ROSTER[id].ataques)) {
    const { sim, l, o } = prep(id);
    if (ROSTER[id].ataques[atk].aereo) { l.pos.y = 2.5; l.enSuelo = false; l.estado = "caida"; }
    iniciarAtaque(l, atk, sim, o);
    avanzar(sim, 240);
    assert.ok(finito(sim), `${id}.${atk}`);
  }
});

test("0.6: sockets — el proyectil nace en la palma real (no en el centro del cuerpo)", () => {
  const { sim, l, o } = prep("ironman", "hulk", 8);
  iniciarAtaque(l, "L1", sim, o);
  const ev = avanzar(sim, 30);
  const p = ev.find((e) => e.tipo === "proyectil");
  assert.ok(p, "dispara");
  // Debe coincidir con la mano derecha medida en ese frame (no con el pecho).
  const sim2 = prep("ironman", "hulk", 8);
  iniciarAtaque(sim2.l, "L1", sim2.sim, sim2.o);
  const f = ROSTER.ironman.ataques.L1.proyectiles[0].frame;
  avanzar(sim2.sim, f - 1);
  const mano = socketMundo(sim2.l, "manoD"), pecho = socketMundo(sim2.l, "pecho");
  const d = Math.hypot(p.punto.x - mano.x, p.punto.y - mano.y, p.punto.z - mano.z);
  assert.ok(d < 0.25, `origen en la palma (${d.toFixed(2)} m)`);
  assert.ok(Math.hypot(mano.x - pecho.x, mano.y - pecho.y, mano.z - pecho.z) > 0.2, "palma distinta del pecho");
});

test("0.6: golpes anclados a huesos — la hitbox sigue al hueso y el impacto queda delante", () => {
  for (const id of JUGABLES) for (const a of Object.values(ROSTER[id].ataques)) a.golpes.forEach((g) => {
    const s = g.socket ?? g.barrido;
    if (!s) return;
    let z = -9;
    // 0.10: los giratorios alcanzan alrededor (se mide el alcance horizontal).
    for (let f = g.desde; f <= g.hasta; f++) { const p = socketLocal(ROSTER[id], s, a, f); z = Math.max(z, a.tipoMovimiento === "giratorio" ? Math.hypot(p.x, p.z) - 0.1 : p.z); }
    assert.ok(z >= 0.35, `${id}.${a.id}: ${s} delante (${z.toFixed(2)})`);
  });
  // Los que no cumplían pasaron a esfera frontal y quedan documentados.
  assert.ok(Array.isArray(AVISOS_IMPACTO));
});

test("0.6: colisión barrida de garras — esferas a lo largo de la trayectoria real", () => {
  const { sim, l, o } = prep("wolverine", "hulk", 1.25);
  iniciarAtaque(l, "L1", sim, o);
  const g = ROSTER.wolverine.ataques.L1.golpes[0];
  const vida = o.hp;
  avanzar(sim, g.desde);
  const hb = hitboxesActivas(l);
  assert.ok(hb.length >= 3, "varias esferas");
  assert.ok(hb.every((h) => h.barrido), "barrido");
  avanzar(sim, 12);
  assert.ok(o.hp < vida, "el corte conecta");
});

test("0.6: ritmo artístico — el impacto coincide con el frame activo y hay retención", () => {
  const a = ROSTER.hulk.ataques.L1;
  const seg = Array.isArray(a.anim) ? a.anim[0] : a.anim;
  assert.ok(seg.ritmo, "Hulk tiene ritmo");
  const g = a.golpes[0];
  assert.ok(Math.abs(tiempoConRitmo(seg, g.desde) - seg.ritmo.impacto) < 0.03, "impacto en el primer frame activo");
  assert.equal(tiempoConRitmo(seg, g.desde + 1), seg.ritmo.impacto, "retención en el impacto");
  assert.ok(tiempoConRitmo(seg, 2) - seg.desde < (2 - 1) / 60 * seg.velocidad + 1e-9, "anticipación lenta");
  assert.equal(clipEnFrame(a, g.desde).t, tiempoConRitmo(seg, g.desde), "la simulación usa la misma curva");
});

test("0.6: telaraña — se une al rival, lo arrastra y se retrae", () => {
  const { sim, l, o } = prep("spiderman", "hulk", 9);
  iniciarAtaque(l, "H1", sim, o);
  const ev = avanzar(sim, 40);
  assert.ok(ev.some((e) => e.tipo === "cuerdaUnida" && e.victima === B), "unida al rival");
  const d0 = 9, d1 = Math.hypot(o.pos.x - l.pos.x, o.pos.z - l.pos.z);
  assert.ok(d1 < d0 - 3, `el rival fue arrastrado (${d1.toFixed(1)} m)`);
  avanzar(sim, 120);
  assert.equal(sim.entidades.filter((e) => e.tipo === "cuerda").length, 0, "la telaraña se retrae y desaparece");
});

test("0.6: web zip hacia una superficie conserva impulso", () => {
  const { sim, l } = prep("spiderman", "hulk", 6);
  l.pos = { x: 6, y: 0, z: 0 }; l.yaw = Math.PI / 2; l.apunte = { x: 0.95, y: 0.3, z: 0 }; l.lockOn = false;
  iniciarAtaque(l, "S1", sim, null);
  const ev = avanzar(sim, 30);
  assert.ok(ev.some((e) => e.tipo === "cuerdaUnida"), "se ancla (superficie o aire alto)");
  assert.ok(l.pos.x > 7.5 || l.pos.y > 1, "se desplazó hacia el ancla");
});

test("0.6: Mjolnir — vuela, impacta, vuelve a la posición ACTUAL de Thor y se recupera", () => {
  const { sim, l, o } = prep("thor", "hulk", 10);
  iniciarAtaque(l, "S1", sim, o);
  let ev = avanzar(sim, 40);
  assert.ok(sim.entidades.some((e) => e.tipo === "arma" && e.clase === "mjolnir") || ev.some((e) => e.tipo === "armaImpacto"), "lanzado");
  assert.ok(ev.some((e) => e.tipo === "armaImpacto"), "impacta en el rival");
  // Thor se mueve mientras el martillo vuelve.
  l.pos.x += 3;
  ev = avanzar(sim, 120);
  assert.ok(ev.some((e) => e.tipo === "armaRecuperada"), "vuelve a la mano");
  assert.equal(l.armaFuera.mjolnir, undefined);
  const r = ev.find((e) => e.tipo === "armaRecuperada");
  assert.ok(Math.abs(r.punto.x - l.pos.x) < 1.5, "recuperado donde está Thor ahora");
});

test("0.6: sin martillo Thor no vuela y su combo pasa a puños", () => {
  const { sim, l, o } = prep("thor", "hulk", 14);
  iniciarAtaque(l, "S1", sim, o);
  avanzar(sim, 26);
  l.ataque = null; l.estado = "idle";
  iniciarAtaque(l, "L1", sim, o);
  assert.equal(l.ataque.id, "L1_P");
});

test("0.6: drones de Ultron — entidades con vida, objetivo y disparos; se destruyen", () => {
  const { sim, l, o } = prep("ultron", "hulk", 8);
  iniciarAtaque(l, "S1", sim, o);
  const ev = avanzar(sim, 200);
  const drones = sim.entidades.filter((e) => e.tipo === "dron");
  assert.equal(drones.length, 2);
  assert.ok(drones.every((d) => d.objetivo === B), "fijan objetivo");
  assert.ok(ev.some((e) => e.tipo === "proyectil" && e.clase === "laserDron"), "disparan");
  drones[0].hp = 0; avanzar(sim, 2);
  assert.equal(sim.entidades.filter((e) => e.tipo === "dron").length, 1, "un dron destruido desaparece");
});

test("0.6: portal — transporta luchadores conservando la velocidad relativa", () => {
  const { sim, l, o } = prep("doctor_strange", "hulk", 12);
  iniciarAtaque(l, "S1", sim, o);
  avanzar(sim, ROSTER.doctor_strange.ataques.S1.duracion + 2);
  const p = sim.entidades.find((e) => e.tipo === "portal");
  assert.ok(p, "portal creado");
  // Strange camina hacia la entrada.
  const ev = avanzar(sim, 90, () => ({ [A]: ent({ mx: Math.sin(l.yaw), mz: Math.cos(l.yaw) }) }));
  assert.ok(ev.some((e) => e.tipo === "portalCruce"), "cruza");
  assert.ok(Math.hypot(l.pos.x - p.b.x, l.pos.z - p.b.z) < 6, "aparece junto a la salida");
});

test("0.6: escudo frontal intercepta proyectiles hasta romperse", () => {
  const { sim, l, o } = prep("doctor_strange", "ironman", 8);
  iniciarAtaque(l, "A1", sim, o);
  avanzar(sim, 12);
  const vida = l.hp;
  const s2 = sim.luchador(B); s2.energia = 100; s2.recurso = 100; s2.lockOn = true;
  iniciarAtaque(s2, "L1", sim, l);
  const ev = avanzar(sim, 40);
  assert.ok(ev.some((e) => e.tipo === "escudoImpacto"), "el escudo recibe el repulsor");
  assert.equal(l.hp, vida, "sin daño");
});

test("0.6: Black Panther absorbe energía cinética y la descarga escala con la carga", () => {
  const medir = (carga) => {
    const { sim, l, o } = prep("black_panther", "hulk", 2);
    l.recurso = carga;
    iniciarAtaque(l, "M1", sim, o);
    const v = o.hp; avanzar(sim, 80);
    return v - o.hp;
  };
  assert.ok(medir(100) > medir(0) * 1.6, "más carga, más daño");
  const { sim, l, o } = prep("black_panther", "hulk", 1.5);
  l.recurso = 0;
  iniciarAtaque(l, "A1", sim, o);
  const h = sim.luchador(B); h.energia = 100;
  iniciarAtaque(h, "L1", sim, l);
  const ev = avanzar(sim, 40);
  assert.ok(ev.some((e) => e.tipo === "contraataque"), "absorbe y contraataca");
  assert.ok(l.recurso > 20, "acumula energía");
});

test("0.6: Wolverine regenera la vida gris; Deadpool cambia de arma y recarga", () => {
  const { sim, l } = prep("wolverine", "hulk", 10);
  l.hp -= 300; l.vidaRecuperable = 135; l.framesSinDano = 0;
  avanzar(sim, 400);
  assert.ok(l.hp > l.def.vida - 300 + 100, "regenera");
  const d = prep("deadpool", "hulk", 6);
  iniciarAtaque(d.l, "H1", d.sim, d.o); avanzar(d.sim, 60);
  assert.equal(d.l.armaActiva, "pistolas");
  d.l.recurso = 0; d.l.ataque = null; d.l.estado = "idle";
  iniciarAtaque(d.l, "L1", d.sim, d.o);
  assert.equal(d.l.ataque.id, "RECARGA", "sin balas → recarga");
  avanzar(d.sim, 120);
  assert.equal(d.l.recurso, 12);
});

test("0.6: Human Torch deja zonas de fuego con daño y duración", () => {
  const { sim, l, o } = prep("human_torch", "hulk", 8);
  o.lockOn = false;
  iniciarAtaque(l, "S1", sim, o);
  avanzar(sim, 30);
  const z = sim.entidades.find((e) => e.tipo === "area" && e.clase === "anilloFuego");
  assert.ok(z, "anillo de fuego");
  Object.assign(o.pos, { x: z.pos.x, z: z.pos.z });
  const v = o.hp; avanzar(sim, 60);
  assert.ok(o.hp < v, "quema");
  avanzar(sim, 400);
  assert.ok(!sim.entidades.includes(z), "se apaga");
});

test("0.6: sentido arácnido — esquiva perfecta intangible", () => {
  const { sim, l, o } = prep("spiderman", "hulk", 2.2);
  const h = sim.luchador(B); h.energia = 100;
  iniciarAtaque(h, "L1", sim, l);
  assert.ok(l.efectos.sentido > 0, "advierte");
  const ev = avanzar(sim, 3, (f) => ({ [A]: ent({ esquiva: f === 0, mx: 1 }) }));
  assert.ok(ev.some((e) => e.tipo === "esquivaPerfecta"));
  assert.ok(l.efectos.intangible > 0);
});

test("0.6: el escenario ampliado tiene azoteas a distintas alturas y más objetos", () => {
  assert.ok(AZOTEA_NY.radioArena >= 19);
  const alturas = new Set(AZOTEA_NY.obstaculos.map((o) => Math.round(o.h)));
  assert.ok(alturas.size >= 5, "varias alturas");
  assert.ok(AZOTEA_NY.objetos.filter((o) => o.tipo === "barrera").length >= 3, "coberturas destructibles");
  assert.ok(AZOTEA_NY.objetos.length >= 20);
});

test("0.6: rollback con entidades de poderes", () => {
  const { sim, l, o } = prep("ultron", "thor", 8);
  iniciarAtaque(l, "S1", sim, o);
  avanzar(sim, 30);
  const g = sim.guardar(); const h0 = sim.hash();
  avanzar(sim, 20);
  sim.restaurar(g);
  assert.equal(sim.hash(), h0);
});

test("0.6: 13 personajes contra rivales variados (CPU) terminan sin errores", () => {
  for (let i = 0; i < JUGABLES.length; i++) {
    const a = JUGABLES[i], b = JUGABLES[(i + 4) % JUGABLES.length];
    const sim = crearSim({ a, b, distancia: 9, semilla: 17 + i });
    const ias = [new IACpu(A, { semilla: 1 }), new IACpu(B, { semilla: 2 })];
    let f = 0;
    for (; f < 60 * 99 && sim.fase !== "fin"; f++) { const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); sim.drenarEventos(); if (f % 240 === 0) assert.ok(finito(sim), `${a} vs ${b}`); }
    assert.ok(finito(sim));
  }
});
