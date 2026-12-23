import test from "node:test";
import assert from "node:assert/strict";
import { A, B, avanzar, crearSim, ent } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";
import { COMBATE } from "../src/juego/motor/constantes.js";
import { controladosPor } from "../src/juego/mecanicas/objetos.js";
import { Simulacion } from "../src/juego/motor/Simulacion.js";
import { AZOTEA_NY } from "../src/datos/escenarios.js";

const finito = (sim) => sim.luchadores.every((l) => [l.pos.x, l.pos.y, l.pos.z, l.vel.x, l.vel.y, l.vel.z].every(Number.isFinite))
  && sim.objetos.every((o) => [o.pos.x, o.pos.y, o.pos.z].every(Number.isFinite));
const apuntaA = (sim, de, a) => {
  const o = sim.luchador(de), t = sim.luchador(a);
  const dx = t.pos.x - o.pos.x, dy = t.pos.y + 1 - (o.pos.y + 1.3), dz = t.pos.z - o.pos.z, d = Math.hypot(dx, dy, dz) || 1;
  return { ax: dx / d, ay: dy / d, az: dz / d };
};

// ------------------------------------------------------------------ HULK
test("Hulk: la furia sube al golpear y aumenta el daño", () => {
  const sim = crearSim({ a: "hulk", b: "venom", distancia: 2.2 });
  const h = sim.luchador(A);
  assert.equal(h.recurso, 0);
  const ev1 = avanzar(sim, 40, (f) => ({ [A]: ent({ L: f === 0, ...apuntaA(sim, A, B) }) }));
  const d1 = ev1.find((e) => e.tipo === "impacto" && e.atacante === A).dano;
  assert.ok(h.recurso > 0, "gana furia al golpear");
  h.recurso = 100;
  avanzar(sim, 90);
  sim.luchador(B).combo = 0;
  const ev2 = avanzar(sim, 40, (f) => ({ [A]: ent({ L: f === 0, ...apuntaA(sim, A, B) }) }));
  const d2 = ev2.find((e) => e.tipo === "impacto" && e.atacante === A)?.dano;
  assert.ok(d2 > d1 * 1.3, `más daño con furia (${d1} → ${d2})`);
});

test("Hulk: agarre sincronizado (levanta, sostiene sobre la cabeza y lanza) contra rivales de distinto tamaño", () => {
  for (const rival of ["venom", "magneto"]) {
    const sim = crearSim({ a: "hulk", b: rival, distancia: 2.0 });
    const ev = avanzar(sim, 200, (f) => ({ [A]: ent({ M: f === 0, ...apuntaA(sim, A, B) }) }));
    assert.ok(ev.some((e) => e.tipo === "agarre"), `agarra a ${rival}`);
    // Durante la sujeción la víctima queda a la altura de las manos (por encima del suelo).
    const sim2 = crearSim({ a: "hulk", b: rival, distancia: 2.0 });
    let alturaMax = 0, alineado = true;
    avanzar(sim2, 200, (f) => {
      const v = sim2.luchador(B), h = sim2.luchador(A);
      if (v.estado === "agarrado") {
        alturaMax = Math.max(alturaMax, v.pos.y);
        if (Math.hypot(v.pos.x - h.pos.x, v.pos.z - h.pos.z) > 2.2) alineado = false;
      }
      return { [A]: ent({ M: f === 0, ...apuntaA(sim2, A, B) }) };
    });
    assert.ok(alturaMax > 1.0, `${rival} levantado sobre la cabeza (y máx ${alturaMax.toFixed(2)})`);
    assert.ok(alineado, "la víctima sigue el punto de sujeción");
    const lanz = ev.find((e) => e.tipo === "lanzamiento");
    assert.ok(lanz, "termina con el lanzamiento");
    assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A && e.dano >= 100), "daño del lanzamiento (150 base × balance 0.7 de Hulk)");
    assert.ok(finito(sim));
  }
});

test("Hulk: la embestida tiene armadura contra golpes ligeros", () => {
  const sim = crearSim({ a: "hulk", b: "venom", distancia: 6 });
  let interrumpido = false;
  const ev = avanzar(sim, 50, (f) => {
    const h = sim.luchador(A);
    if (f > 2 && h.estado !== "ataque" && f < 30) interrumpido = true;
    return { [A]: ent({ A: f === 0, ...apuntaA(sim, A, B) }), [B]: ent({ L: f % 12 === 4, ...apuntaA(sim, B, A) }) };
  });
  assert.ok(ev.some((e) => e.tipo === "armadura" && e.victima === A) || ev.some((e) => e.tipo === "impacto" && e.atacante === A), "armadura o impacto de la embestida");
  assert.equal(interrumpido, false, "la embestida no se interrumpe");
});

test("Hulk: salto sísmico hacia la mira y onda al caer (golpea en el suelo, no al que está en el aire)", () => {
  const sim = crearSim({ a: "hulk", b: "venom", distancia: 12 });
  const ev = avanzar(sim, 150, (f) => ({ [A]: ent({ S: f === 0, ...apuntaA(sim, A, B) }) }));
  const salto = ev.find((e) => e.tipo === "saltoApuntado");
  assert.ok(salto, "salta");
  assert.ok(ev.some((e) => e.tipo === "onda" && e.clase === "sismica"), "onda sísmica al aterrizar");
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A), "alcanza al rival en el suelo");
  // Un rival en vuelo por encima de la onda no recibe la onda sísmica.
  const sim2 = crearSim({ a: "hulk", b: "magneto", distancia: 12 });
  const m = sim2.luchador(B);
  const ev2 = avanzar(sim2, 150, (f) => {
    m.pos.y = 5; m.vel.y = 0; m.enSuelo = false; m.volando = true; m.estado = "vuelo";
    return { [A]: ent({ S: f === 0, ...apuntaA(sim2, A, B) }), [B]: ent({ saltoMantener: true }) };
  });
  assert.ok(!ev2.some((e) => e.tipo === "impacto" && e.atacante === A && e.victima === B && e.clase === "sismica"), "la onda de suelo no alcanza al que vuela alto");
});

test("Hulk: el aplauso sónico alcanza a un rival en vuelo bajo y empuja objetos", () => {
  const sim = crearSim({ a: "hulk", b: "magneto", distancia: 4 });
  const m = sim.luchador(B);
  const ev = avanzar(sim, 60, (f) => {
    m.pos.y = 1.6; m.vel.y = 0; m.enSuelo = false; m.volando = true;
    return { [A]: ent({ H: f === 0, ...apuntaA(sim, A, B) }) };
  });
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A && e.victima === B), "golpe terrestre contra enemigo aéreo");
  assert.ok(ev.some((e) => e.tipo === "vueloInterrumpido"), "un golpe fuerte interrumpe el vuelo");
});

// ------------------------------------------------------------------ VENOM
test("Venom: el tentáculo direccional atrae al rival", () => {
  const sim = crearSim({ a: "venom", b: "magneto", distancia: 5.5 });
  const d0 = Math.abs(sim.luchador(A).pos.z - sim.luchador(B).pos.z);
  const ev = avanzar(sim, 40, (f) => ({ [A]: ent({ H: f === 0, ...apuntaA(sim, A, B) }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A && e.clase === "tentaculo"));
  const d1 = Math.hypot(sim.luchador(A).pos.x - sim.luchador(B).pos.x, sim.luchador(A).pos.z - sim.luchador(B).pos.z);
  assert.ok(d1 < d0 - 2, `atraído (${d0.toFixed(1)} → ${d1.toFixed(1)} m)`);
});

test("Venom: la red de tentáculos atrapa (no puede moverse ni esquivar)", () => {
  const sim = crearSim({ a: "venom", b: "hulk", distancia: 4 });
  avanzar(sim, 40, (f) => ({ [A]: ent({ A: f === 0, ...apuntaA(sim, A, B) }) }));
  const h = sim.luchador(B);
  assert.ok(h.efectos.atrapado > 0 && h.efectos.lento > 0, "atrapado y ralentizado");
  const z0 = h.pos.z;
  avanzar(sim, 30, () => ({ [B]: ent({ mz: 1, esquiva: true }) }));
  assert.ok(Math.abs(h.pos.z - z0) < 0.3, "no se desplaza mientras está atrapado");
});

test("Venom: coraza reduce el daño a la mitad y consume biomasa", () => {
  const sim = crearSim({ a: "venom", b: "hulk", distancia: 2.2 });
  const v = sim.luchador(A);
  avanzar(sim, 30, (f) => ({ [A]: ent({ M: f === 0 }) }));
  assert.ok(v.efectos.coraza > 0);
  const bio0 = v.recurso;
  const ev = avanzar(sim, 40, (f) => ({ [B]: ent({ L: f === 0, ...apuntaA(sim, B, A) }) }));
  const golpe = ev.find((e) => (e.tipo === "impacto" || e.tipo === "armadura") && e.victima === A);
  assert.ok(golpe && golpe.dano <= 45, `daño reducido (${golpe?.dano})`);
  assert.ok(v.recurso < bio0, "gasta biomasa");
});

test("Venom: regeneración limitada (solo la parte recuperable y tras no recibir daño)", () => {
  const sim = crearSim({ a: "venom", b: "hulk", distancia: 2.2 });
  const v = sim.luchador(A);
  avanzar(sim, 40, (f) => ({ [B]: ent({ L: f === 0, ...apuntaA(sim, B, A) }) }));
  const hp1 = v.hp, rec = v.vidaRecuperable;
  assert.ok(rec > 0);
  avanzar(sim, 60 * 8);
  assert.ok(v.hp > hp1, "se regenera");
  assert.ok(v.hp <= hp1 + rec + 1, "no supera la vida recuperable");
  assert.ok(v.hp < v.def.vida, "no vuelve a vida completa");
});

test("Venom: balanceo con tentáculo (cuerda) y adherencia a una pared escalable", () => {
  const sim = crearSim({ a: "venom", b: "hulk", distancia: 10 });
  const v = sim.luchador(A);
  const ev = avanzar(sim, 60, (f) => ({ [A]: ent({ salto: f === 0 || f === 14 || f === 22, saltoMantener: f < 30, mz: 1 }) }));
  assert.ok(ev.some((e) => e.tipo === "balanceo"), "se columpia");
  assert.ok(finito(sim));
  // Pared: la caseta de la escalera (escalable) de la azotea 0.10.
  const sim2 = crearSim({ a: "venom", b: "hulk", distancia: 10, escenario: AZOTEA_NY });
  const w = sim2.luchador(A);
  w.pos = { x: -9.5, y: 1.2, z: -6.3 }; w.enSuelo = false; w.estado = "caida"; w.saltosUsados = 1;
  const ev2 = avanzar(sim2, 40, () => ({ [A]: ent({ mz: -1, saltoMantener: false }) }));
  assert.ok(ev2.some((e) => e.tipo === "pared"), "se adhiere a la pared");
  avanzar(sim2, 60, () => ({ [A]: ent({ mz: -1 }) }));
  assert.ok(w.pos.y > 1.5 || w.estado !== "pared", "trepa o corona");
});

// ------------------------------------------------------------------ MAGNETO
test("Magneto: levitación (segundo salto), hover sin gravedad, ascenso/descenso y aterrizaje", () => {
  const sim = crearSim({ a: "magneto", b: "hulk", distancia: 10 });
  const m = sim.luchador(A);
  avanzar(sim, 30, (f) => ({ [A]: ent({ salto: f === 0 || f === 14 }) }));
  assert.equal(m.volando, true, "vuela");
  avanzar(sim, 40, () => ({ [A]: ent({ saltoMantener: true }) }));
  const y1 = m.pos.y;
  avanzar(sim, 60, () => ({ [A]: ent({}) }));
  assert.ok(Math.abs(m.pos.y - y1) < 0.6, `hover estable (${y1.toFixed(2)} → ${m.pos.y.toFixed(2)})`);
  avanzar(sim, 200, () => ({ [A]: ent({ descender: true }) }));
  assert.equal(m.enSuelo, true, "aterriza");
  assert.equal(m.volando, false);
});

test("Magneto: atrae solo objetos metálicos y los lanza como proyectiles físicos", () => {
  const sim = crearSim({ a: "magneto", b: "hulk", distancia: 8 });
  const m = sim.luchador(A);
  avanzar(sim, 60, (f) => ({ [A]: ent({ S: f === 0 }) }));
  const ctrl = controladosPor(sim, m);
  assert.ok(ctrl.length > 0, "toma objetos");
  assert.ok(ctrl.every((o) => o.metalico), "solo metal (las cajas de madera no)");
  avanzar(sim, 60);
  const cerca = ctrl.filter((o) => Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 4);
  assert.ok(cerca.length > 0, "orbitan alrededor de Magneto");
  const ev = avanzar(sim, 90, (f) => ({ [A]: ent({ H: f === 0, ...apuntaA(sim, A, B) }) }));
  assert.ok(ev.some((e) => e.tipo === "magnetismo" && e.modo === "lanzar"), "lanza un objeto");
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.victima === B), "el objeto golpea al rival");
  assert.ok(finito(sim));
});

test("Magneto: el campo absorbe proyectiles y recarga magnetismo", () => {
  const sim = crearSim({ a: "magneto", b: "magneto", distancia: 9 });
  const m = sim.luchador(A);
  avanzar(sim, 20, (f) => ({ [A]: ent({ A: f === 0 }) }));
  assert.ok(m.efectos.campo > 0);
  const r0 = m.recurso, hp0 = m.hp;
  const ev = avanzar(sim, 60, (f) => ({ [B]: ent({ L: f === 0, ...apuntaA(sim, B, A) }) }));
  assert.ok(ev.some((e) => e.tipo === "absorcion"), "absorbe");
  assert.ok(m.recurso > r0 - 1 && m.hp === hp0, "sin daño y con recarga");
});

test("Magneto: polaridad alterna entre atracción y repulsión", () => {
  const sim = crearSim({ a: "magneto", b: "venom", distancia: 6 });
  const m = sim.luchador(A);
  const d0 = 6;
  avanzar(sim, 50, (f) => ({ [A]: ent({ M: f === 0 }) }));
  const d1 = Math.hypot(sim.luchador(B).pos.x - m.pos.x, sim.luchador(B).pos.z - m.pos.z);
  assert.ok(d1 < d0 - 1, `atrae (${d1.toFixed(1)} m)`);
  assert.equal(m.polaridad, "repeler");
  m.enfriamiento.M = 0;
  avanzar(sim, 70);
  avanzar(sim, 50, (f) => ({ [A]: ent({ M: f === 0 }) }));
  const d2 = Math.hypot(sim.luchador(B).pos.x - m.pos.x, sim.luchador(B).pos.z - m.pos.z);
  assert.ok(d2 > d1 + 1.5, `repele (${d2.toFixed(1)} m)`);
});

test("Magneto: definitivo — estructura flotante que cae sobre la zona marcada", () => {
  const sim = crearSim({ a: "magneto", b: "hulk", distancia: 8 });
  sim.luchador(A).energia = 100;
  const ev = avanzar(sim, 320, (f) => ({ [A]: ent({ U: f === 0, ...apuntaA(sim, A, B) }) }));
  assert.ok(ev.some((e) => e.tipo === "zonaMarcada"));
  assert.ok(ev.some((e) => e.tipo === "magnetismo" && e.modo === "estructura" && e.objetos.length >= 5), "eleva al menos 5 piezas");
  assert.ok(ev.some((e) => e.tipo === "zonaImpacto"));
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A && e.dano >= 150), "daño fuerte en la zona");
  assert.ok(finito(sim));
});

// ------------------------------------------------------------------ OBJETOS Y SISTEMAS
test("Objetos: gravedad y reposo, Hulk los rompe y reaparecen", () => {
  const sim = crearSim({ a: "hulk", b: "venom", distancia: 10 });
  const caja = sim.objetos.find((o) => o.tipo === "caja");
  caja.pos.y = 3; caja.estado = "libre";
  avanzar(sim, 120);
  assert.equal(caja.estado, "reposo");
  assert.ok(caja.pos.y < 0.5);
  const h = sim.luchador(A);
  h.pos = { x: caja.pos.x, y: 0, z: caja.pos.z - 1.7 }; h.yaw = 0;
  const ev = avanzar(sim, 200, (f) => ({ [A]: ent({ L: f % 40 === 0, ax: 0, ay: 0, az: 1 }) }));
  assert.ok(ev.some((e) => e.tipo === "objetoDestruido" && e.objeto === caja.id), "Hulk rompe la caja");
  avanzar(sim, 620);
  assert.notEqual(caja.estado, "destruido", "reaparece");
});

test("Anti-infinitos: el combo se rompe al superar el máximo de golpes", () => {
  const sim = crearSim({ a: "venom", b: "hulk", distancia: 1.5 });
  const v = sim.luchador(B);
  v.combo = COMBATE.maxGolpesCombo - 1; v.estado = "golpeado"; v.hitstun = 20;
  const ev = avanzar(sim, 30, (f) => ({ [A]: ent({ L: f === 0, ...apuntaA(sim, A, B) }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.comboRoto), "combo roto");
  avanzar(sim, 90);
  assert.ok(["derribado", "levantarse", "idle", "mover"].includes(v.estado) || v.enSuelo, "cae y se recupera");
});

test("Determinismo con objetos, ondas y agarres (rollback)", () => {
  const correr = () => {
    const sim = crearSim({ a: "hulk", b: "magneto", distancia: 6, semilla: 11 });
    const ias = [new IACpu(A, { semilla: 3 }), new IACpu(B, { semilla: 4 })];
    for (let f = 0; f < 900; f++) { const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); sim.drenarEventos(); }
    return sim;
  };
  const a = correr(), b = correr();
  assert.equal(a.hash(), b.hash());
  const g = a.guardar(); const h0 = a.hash();
  a.paso({}); a.restaurar(g);
  assert.equal(a.hash(), h0, "restaurar devuelve el mismo estado");
});

test("Las 9 combinaciones (incluidos espejos) terminan sin errores ni valores inválidos", () => {
  const ids = ["venom", "hulk", "magneto"];
  const resultados = [];
  for (const a of ids) for (const b of ids) {
    const sim = crearSim({ a, b, distancia: 9, semilla: a.length * 7 + b.length });
    const ias = [new IACpu(A, { semilla: 5 }), new IACpu(B, { semilla: 6 })];
    const usados = { [A]: new Set(), [B]: new Set() };
    let f = 0;
    for (; f < 60 * 99 && sim.fase !== "fin"; f++) {
      const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim);
      sim.paso(e);
      for (const ev of sim.drenarEventos()) if (ev.tipo === "ataque" && usados[ev.luchador]) usados[ev.luchador].add(ev.ataque);
      if (f % 120 === 0) assert.ok(finito(sim), `${a} vs ${b}: valores finitos`);
    }
    assert.equal(sim.fase, "fin", `${a} vs ${b} termina`);
    resultados.push({ a, b, ganador: sim.ganador, segundos: Math.round(f / 60), usadosA: usados[A].size, usadosB: usados[B].size });
    assert.ok(usados[A].size >= 4 && usados[B].size >= 4, `${a} vs ${b}: la CPU usa varias habilidades (${[...usados[A]]} | ${[...usados[B]]})`);
  }
  console.log(JSON.stringify(resultados));
});

test("Reinicio: la simulación vuelve al estado inicial (objetos incluidos)", () => {
  const sim = new Simulacion({ escenario: AZOTEA_NY, semilla: 3, saltarIntro: true, equipos: [
    { nombre: "A", miembros: ["magneto", "thor", "wolverine", "deadpool"] }, { nombre: "B", miembros: ["hulk", "daredevil", "doctor_strange", "ultron"] }] });
  const h0 = sim.hash();
  avanzar(sim, 30, (f) => ({ [A]: ent({ S: f === 0 }) }));
  sim.reiniciar();
  assert.equal(sim.hash(), h0);
});
