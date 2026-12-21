import { test } from "node:test";
import assert from "node:assert/strict";
import { A, B, avanzar, crearSim, ent } from "./utilidades.js";
import { codificar, decodificar } from "../src/juego/motor/comandos.js";

const libre = (sim) => { sim.luchador(A).lockOn = false; return sim; };

test("sin lock-on el ataque sale hacia la mira (no hacia el rival)", () => {
  const sim = libre(crearSim({ distancia: 1.2 }));
  // Rival delante (+z); la mira apunta a +x (90°): fuera del cono de imán.
  avanzar(sim, 3, (f) => ({ [A]: ent({ L: f === 0, ax: 1, az: 0 }) }));
  assert.ok(Math.abs(sim.luchador(A).yaw - Math.PI / 2) < 0.05);
  const ev = avanzar(sim, 20);
  assert.ok(!ev.some((e) => e.tipo === "impacto"), "golpe al aire: no debe impactar");
});

test("imán de mira: un rival dentro del cono se golpea aunque la mira no sea exacta", () => {
  const sim = libre(crearSim({ distancia: 1.2 }));
  const ev = avanzar(sim, 20, (f) => ({ [A]: ent({ L: f === 0, ax: Math.sin(0.35), az: Math.cos(0.35) }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto"));
});

test("los ataques ligeros permiten desplazarse", () => {
  const sim = libre(crearSim({ distancia: 8 }));
  const x0 = sim.luchador(A).pos.x;
  avanzar(sim, 16, (f) => ({ [A]: ent({ L: f === 0, mx: 1, ax: 0, az: 1 }) }));
  assert.equal(sim.luchador(A).estado, "ataque");
  assert.ok(sim.luchador(A).pos.x - x0 > 0.3, "debe avanzar lateralmente durante el jab");
});

test("habilidad de área golpea alrededor (también por la espalda)", () => {
  const sim = crearSim({ distancia: 1.6 });
  sim.luchador(A).energia = 100;
  sim.luchador(A).yaw += Math.PI; sim.luchador(A).lockOn = false;
  const ev = avanzar(sim, 30, (f) => ({ [A]: ent({ A: f === 0, ax: 0, az: -1 }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A));
});

test("habilidad de movilidad sigue la mira en 3D", () => {
  const sim = libre(crearSim({ distancia: 10 }));
  sim.luchador(A).energia = 100;
  const p0 = { ...sim.luchador(A).pos };
  avanzar(sim, 18, (f) => ({ [A]: ent({ M: f === 0, ax: 0.8, ay: 0.6, az: 0 }) }));
  const p = sim.luchador(A).pos;
  assert.ok(p.x - p0.x > 2.5 && p.y > 1.5, `desplazamiento ${JSON.stringify(p)}`);
});

test("el proyectil sigue la inclinación de la mira", () => {
  const sim = libre(crearSim({ distancia: 10 }));
  sim.luchador(A).energia = 100;
  avanzar(sim, 12, (f) => ({ [A]: ent({ S: f === 0, ax: 0, ay: 0.5, az: Math.sqrt(0.75) }) }));
  const p = sim.proyectiles[0];
  assert.ok(p && p.vel.y > 5, "debería subir");
});

test("cancelación a esquiva durante la recuperación aunque el golpe falle", () => {
  const sim = libre(crearSim({ distancia: 8 }));
  const ev = avanzar(sim, 40, (f) => ({ [A]: ent({ H: f === 0, esquiva: f === 16, mx: -1, ax: 0, az: 1 }) }));
  assert.ok(ev.some((e) => e.tipo === "esquiva" && e.luchador === A));
});

test("codificación con mira", () => {
  const e = ent({ ax: 0.6, ay: 0.0, az: 0.8, S: true, A: true });
  const d = decodificar(codificar(e));
  assert.ok(Math.abs(d.ax - 0.6) < 0.03 && Math.abs(d.az - 0.8) < 0.03 && d.S && d.A && !d.M);
});
