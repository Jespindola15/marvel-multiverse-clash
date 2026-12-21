import { test } from "node:test";
import assert from "node:assert/strict";
import { A, B, avanzar, crearSim, ent } from "./utilidades.js";
import { COMBATE } from "../src/juego/motor/constantes.js";

test("cooldown: una habilidad no se repite hasta que termina su enfriamiento", () => {
  const sim = crearSim({ distancia: 8 });
  sim.luchador(A).energia = 100;
  const ev = avanzar(sim, 120, (f) => ({ [A]: ent({ S: f === 0 || f === 60 }) }));
  assert.equal(ev.filter((e) => e.tipo === "proyectil" && e.luchador === A).length, 1);
  assert.ok(ev.some((e) => e.tipo === "enEnfriamiento" && e.boton === "S"));
  assert.ok(sim.luchador(A).enfriamiento.S > 0);
});

test("asistencia: entra un miembro de la reserva, ataca de verdad y se retira", () => {
  const sim = crearSim({ distancia: 4 });
  sim.configEquipos[0].miembros = ["spiderman_proto", "venom", "thor", "wolverine"];
  sim.reiniciar();
  avanzar(sim, 2);
  assert.equal(sim.llamarAsistencia(0, 0), true);
  assert.equal(sim.luchadores.filter((l) => l.equipo === 0).length, 2);
  assert.equal(sim.activo(0).def.id, "spiderman_proto", "el activo sigue siendo el controlado");
  const ev = avanzar(sim, 200);
  assert.ok(ev.some((e) => e.tipo === "ataque" && e.luchador === "0:1" && e.ataque === "A1"), "Venom asistencia lanza su red de tentáculos");
  assert.ok(ev.some((e) => e.tipo === "asistenciaFin"));
  assert.equal(sim.luchadores.filter((l) => l.equipo === 0).length, 1);
  assert.equal(sim.llamarAsistencia(0, 0), false, "en enfriamiento");
});

test("temporizador: al llegar a 0 gana el equipo con más vida", () => {
  const sim = crearSim({ distancia: 8 });
  sim.reloj = 3;
  sim.luchador(A).hp = 500;
  avanzar(sim, 5);
  assert.equal(sim.fase, "fin");
  assert.equal(sim.ganador, 1);
  assert.ok(COMBATE.framesRonda > 60 * 60);
});

test("Ctrl: descenso en vuelo y caída rápida", () => {
  const sim = crearSim({ distancia: 8 });
  avanzar(sim, 50, (f) => ({ [B]: ent({ salto: f === 0, saltoMantener: f < 50 }) }));
  const y0 = sim.luchador(B).pos.y;
  avanzar(sim, 15, () => ({ [B]: ent({ descender: true }) }));
  assert.ok(sim.luchador(B).pos.y < y0 - 0.8, "Iron Man baja con Ctrl");
  const s2 = crearSim({ distancia: 8 });
  const s3 = crearSim({ distancia: 8 });
  avanzar(s2, 30, (f) => ({ [A]: ent({ salto: f === 0 }) }));
  avanzar(s3, 30, (f) => ({ [A]: ent({ salto: f === 0, descender: f > 10 }) }));
  assert.ok(s3.luchador(A).pos.y < s2.luchador(A).pos.y, "caída rápida");
});

test("relevo con buffer: la orden pedida durante el aterrizaje se ejecuta al quedar libre", () => {
  const sim = crearSim({ distancia: 8 });
  sim.configEquipos[0].miembros = ["venom", "spiderman_proto", "hulk", "thor"];
  sim.reiniciar();
  avanzar(sim, 2);
  assert.equal(sim.relevar(0, 1), true);
  // Spider-Man entra cayendo; pedimos volver a Venom enseguida.
  assert.equal(sim.solicitarRelevo(0, 0), true);
  avanzar(sim, 60);
  assert.equal(sim.activo(0).def.id, "venom");
});
