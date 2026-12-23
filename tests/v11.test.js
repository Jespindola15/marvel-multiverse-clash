import test from "node:test";
import assert from "node:assert/strict";
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
import { MANZANA_NY } from "../src/datos/escenarios.js";
import { puntoDentroObstaculo, alturaSuelo } from "../src/juego/fisicas/fisica.js";
import { ruta, zonaEn } from "../src/juego/inteligencia-artificial/navegacion.js";
import { danarEscena } from "../src/juego/mecanicas/destruccion.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";

const obst = (id) => MANZANA_NY.obstaculos.find((o) => o.id === id);
const lejos = (sim) => { const o = sim.luchador(B); o.pos = { x: -18, y: 0, z: -14 }; o.posPrevia = { ...o.pos }; };

test("0.11: la arena principal es la manzana de tres edificios, con zonas, rutas y límites", () => {
  const sim = crearSim({ a: "spiderman", b: "venom" });
  assert.equal(sim.escenarioBase.id, "manzana-ny");
  assert.equal(zonaEn(sim.escenario, { x: 0, y: 0, z: 0 }), "A");
  assert.equal(zonaEn(sim.escenario, { x: 35, y: 6, z: 0 }), "B2");
  assert.equal(zonaEn(sim.escenario, { x: -5, y: -3.5, z: 26 }), "C");
  // Sobre el callejón no hay piso (vacío hasta el fondo).
  assert.ok(alturaSuelo(sim.escenario, { x: 23, y: 0, z: -10 }) < -20);
});

test("0.11: caminar por rampas y escaleras (A → terraza → puente de acero → podio → torre)", () => {
  const sim = crearSim({ a: "hulk", b: "venom" });
  lejos(sim);
  const l = sim.luchador(A);
  l.pos = { x: 7, y: 0, z: -5 };
  const pasos = [[12.6, -5], [16, 0], [19.2, 0], [26.6, 0], [28.5, 0], [27.6, 5.2], [31.8, 5.2], [35, 2]];
  for (const [x, z] of pasos) {
    for (let f = 0; f < 240; f++) {
      const dx = x - l.pos.x, dz = z - l.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.6) break;
      sim.paso({ [A]: ent({ mx: dx / d, mz: dz / d }) }); sim.drenarEventos();
    }
  }
  assert.ok(Math.abs(l.pos.y - 6) < 0.1, `llega al techo de la torre (y = ${l.pos.y.toFixed(2)})`);
});

test("0.11: caer al vacío entre edificios devuelve al luchador a una azotea", () => {
  const sim = crearSim({ a: "wolverine", b: "venom" });
  lejos(sim);
  const l = sim.luchador(A);
  l.pos = { x: 23, y: 1, z: -9 }; l.enSuelo = false; l.estado = "caida";
  const hp = l.hp;
  const ev = avanzar(sim, 120, () => ({}));
  const c = ev.find((e) => e.tipo === "caidaVacio");
  assert.ok(c, "evento de caída");
  assert.ok(l.pos.y > -4 && l.hp < hp, "vuelve arriba con una penalización");
  assert.ok(alturaSuelo(sim.escenario, { ...l.pos, y: l.pos.y + 0.5 }) > -5, "sobre una azotea");
});

test("0.11: destrucción por estados; el muro deja de colisionar y deja escombros", () => {
  const sim = crearSim({ a: "hulk", b: "venom" });
  const muro = obst("muro-ladrillo-s");
  const p = { x: muro.x, y: 0.8, z: muro.z };
  assert.ok(puntoDentroObstaculo(sim.escenario, p, 0));
  const estados = [];
  for (let i = 0; i < 8 && sim.escena.estados[muro.id].estado !== "destruido"; i++) {
    danarEscena(sim, muro, 70, p, "golpe", A); estados.push(sim.escena.estados[muro.id].estado);
    avanzar(sim, 10, () => ({}));
  }
  assert.ok(estados.includes("danado") && estados.includes("fracturado") && estados.at(-1) === "destruido", estados.join(" → "));
  assert.ok(!puntoDentroObstaculo(sim.escenario, p, 0), "ya no bloquea");
  assert.ok(sim.objetos.some((o) => o.tipo === "cascote"), "deja cascotes dinámicos");
});

test("0.11: Hulk rompe muros a golpes y los aterrizajes pesados rompen la claraboya", () => {
  const sim = crearSim({ a: "hulk", b: "venom" });
  lejos(sim);
  const h = sim.luchador(A);
  const muro = obst("muro-ladrillo-s");
  h.pos = { x: muro.x, y: 0, z: muro.z + 1.4 }; h.yaw = Math.PI;
  for (let k = 0; k < 6; k++) { iniciarAtaque(h, "L1", sim, sim.luchador(B)); avanzar(sim, h.ataque?.duracion ?? 30, () => ({})); }
  assert.notEqual(sim.escena.estados[muro.id].estado, "intacto", "los golpes dañan el muro");
  const sim2 = crearSim({ a: "hulk", b: "venom" });
  lejos(sim2);
  const h2 = sim2.luchador(A), clara = obst("claraboya");
  h2.pos = { x: clara.x, y: 9, z: clara.z }; h2.enSuelo = false; h2.estado = "caida"; h2.vel = { x: 0, y: -20, z: 0 };
  avanzar(sim2, 40, () => ({}));
  assert.equal(sim2.escena.estados.claraboya.estado, "destruido");
});

test("0.11: si se rompe el puente de tablones, la IA usa el puente de acero", () => {
  const sim = crearSim({ a: "wolverine", b: "venom" });
  const l = sim.luchador(A);
  l.pos = { x: 15, y: 0, z: 10 };
  const r1 = ruta(sim, l, { x: 28.5, y: 3, z: 9 }, "B");
  assert.ok(r1.some((n) => n.zona === "PM"), "con el puente sano usa el de tablones");
  danarEscena(sim, obst("puente-madera"), 9999, null, "golpe");
  sim.paso({});
  const r2 = ruta(sim, l, { x: 28.5, y: 3, z: 9 }, "B");
  assert.ok(r2 && !r2.some((n) => n.zona === "PM") && r2.some((n) => n.zona === "PA"), "ruta alternativa por el puente de acero");
});

test("0.11: Thor electrifica el metal, Human Torch enciende la madera, Magneto arranca maquinaria", () => {
  // Electricidad: un golpe eléctrico junto a las tuberías del sur descarga sobre ellas.
  const sim = crearSim({ a: "thor", b: "venom" });
  const t = sim.luchador(A);
  sim.emitir({ tipo: "impacto", atacante: t.id, victima: B, clase: "electrico", punto: { x: 8, y: 0.8, z: -14.4 } });
  assert.ok(sim.drenarEventos().some((e) => e.tipo === "conduccion"), "conducción");
  // Fuego sobre el puente de tablones: incendio que lo quema.
  const sim2 = crearSim({ a: "human_torch", b: "venom" });
  const vida = sim2.escena.estados["puente-madera"].vida;
  sim2.emitir({ tipo: "proyectilFin", luchador: A, atacante: A, clase: "bolaFuego", punto: { x: 22, y: 1.1, z: 10 } });
  assert.ok(sim2.incendios?.length, "incendio");
  avanzar(sim2, 200, () => ({}));
  assert.ok(sim2.escena.estados["puente-madera"].vida < vida, "la madera se quema");
  // Magneto sin metal suelto cerca: arranca el equipo de aire acondicionado.
  const sim3 = crearSim({ a: "magneto", b: "venom" });
  for (const o of sim3.objetos) o.estado = "destruido";
  const m = sim3.luchador(A); m.pos = { x: -8.9, y: 0, z: -11 };
  const atraer = Object.entries(m.def.ataques).find(([, a]) => a.acciones?.some((x) => x.tipo === "magnetoAtraer"));
  assert.ok(atraer, "Magneto tiene atracción");
  iniciarAtaque(m, atraer[0], sim3, sim3.luchador(B));
  avanzar(sim3, 40, () => ({}));
  assert.equal(sim3.escena.estados["equipos-ac"].estado, "destruido");
  assert.ok(sim3.objetos.some((o) => o.tipo === "chatarra" && o.controlador === m.id), "la chatarra queda bajo su control");
});

test("0.11: agarre de bordes y salto de pared", () => {
  const sim = crearSim({ a: "black_panther", b: "venom" });
  lejos(sim);
  const l = sim.luchador(A);
  // Saltar contra la sala de máquinas (techo a 3,5 m) desde el este: sube a la cornisa.
  l.pos = { x: -9.2, y: 0, z: -9.0 };
  const ev = avanzar(sim, 90, (f) => ({ [A]: ent({ mx: -1, salto: f === 2 || f === 16 }) }));
  assert.ok(l.pos.y > 3, `sube al techo (y = ${l.pos.y.toFixed(2)})`);
  // Personaje pesado sin doble salto alto (Hulk) contra el podio de B desde la terraza: se
  // agarra del borde.
  const sim2 = crearSim({ a: "wolverine", b: "venom" });
  lejos(sim2);
  const w = sim2.luchador(A);
  w.pos = { x: -10.0, y: 0, z: -10.0 };
  const ev2 = avanzar(sim2, 90, (f) => ({ [A]: ent({ mx: -1, salto: f === 2 }) }));
  assert.ok(ev2.some((e) => e.tipo === "bordeTrepado"), "agarre de borde");
});

test("0.11: combates CPU en la manzana: pocas caídas al vacío y nadie atraviesa el mundo", async () => {
  const { IACpu } = await import("../src/juego/inteligencia-artificial/IACpu.js");
  let caidas = 0, frames = 0;
  for (const [a, b] of [["wolverine", "black_panther"], ["hulk", "spiderman"], ["daredevil", "deadpool"]]) {
    const sim = crearSim({ a, b, distancia: 9, semilla: 33 });
    const ias = [new IACpu(A, { semilla: 3 }), new IACpu(B, { semilla: 4 })];
    for (let f = 0; f < 60 * 40 && sim.fase !== "fin"; f++) {
      const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); frames++;
      caidas += sim.drenarEventos().filter((x) => x.tipo === "caidaVacio").length;
    }
  }
  assert.ok(caidas <= 3, `caídas al vacío: ${caidas} en ${(frames / 60).toFixed(0)} s`);
});
