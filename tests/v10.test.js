import test from "node:test";
import assert from "node:assert/strict";
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
import { ROSTER, AVISOS_IMPACTO } from "../src/datos/personajes/roster.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { deltaRaiz, recorridoRaiz } from "../src/juego/poderes/sockets.js";
import { medir } from "./_movilidad.mjs";

test("0.10: ningún golpe cuerpo a cuerpo usa la esfera frontal genérica", () => {
  assert.deepEqual(AVISOS_IMPACTO, []);
});

test("0.10: root motion — la animación desplaza al luchador en la simulación", () => {
  // Patada con desplazamiento de mocap (Spider-Man XL1): recorre la distancia del clip.
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 12 });
  const l = sim.luchador(A);
  const a = ROSTER.spiderman.ataques.XL1;
  const esperado = recorridoRaiz(ROSTER.spiderman, a);
  assert.ok(esperado.total > 0.5, `el clip recorre ${esperado.total.toFixed(2)} m`);
  const p0 = { ...l.pos };
  iniciarAtaque(l, "XL1", sim, sim.luchador(B));
  avanzar(sim, a.duracion - 1, () => ({ [A]: ent() }));
  const d = Math.hypot(l.pos.x - p0.x, l.pos.z - p0.z);
  assert.ok(d > esperado.total * 0.5, `se desplazó ${d.toFixed(2)} m (clip ${esperado.total.toFixed(2)} m)`);
  assert.ok(deltaRaiz(ROSTER.spiderman, a, 1) === null, "sin salto en el primer frame");
});

test("0.10: recuperación activa — rodar desde el suelo lejos del rival", () => {
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 2 });
  const l = sim.luchador(A);
  l.estado = "derribado"; l.f = 0; l.enSuelo = true;
  const p0 = { ...l.pos };
  avanzar(sim, 30, (f) => ({ [A]: ent({ esquiva: f === 9, mx: 0, mz: -1 }) }));
  assert.ok(Math.hypot(l.pos.x - p0.x, l.pos.z - p0.z) > 1.2, "rodó");
});

test("0.10: remate direccional — con el stick hacia un lado el rival sale despedido hacia ese lado", () => {
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 1.6 });
  const l = sim.luchador(A), o = sim.luchador(B);
  l.yaw = Math.atan2(o.pos.x - l.pos.x, o.pos.z - l.pos.z);
  l.entradaMov = { x: Math.cos(l.yaw), z: -Math.sin(l.yaw) };   // stick a la izquierda del atacante
  iniciarAtaque(l, "LH2", sim, o);
  const x0 = o.pos.x;
  avanzar(sim, 60, () => ({ [A]: ent() }));
  assert.equal(o.remate, "lado");
});

test("0.10: los 13 pelean sin intercambio estático excesivo (< 10 % la referencia, < 12 % el resto)", () => {
  for (const [a, b] of [["spiderman", "venom"], ["hulk", "magneto"], ["thor", "daredevil"], ["wolverine", "black_panther"], ["deadpool", "ironman"], ["doctor_strange", "human_torch"], ["ultron", "spiderman"]]) {
    const r = medir(a, b, 3);
    // Objetivo < 10 % (Spider-Man/Venom, referencia de la 0.8-0.9). En los espejos de cuerpo a
    // cuerpo (Wolverine/Black Panther) ronda el 10 % porque los definitivos cuentan como
    // intercambio estático; margen hasta 12 % para no ocultar regresiones grandes.
    const lim = a === "spiderman" && b === "venom" ? 10 : 12;
    assert.ok(r.pelea["intercambio estático%"] < lim, `${a}-${b}: ${r.pelea["intercambio estático%"]}%`);
  }
});
