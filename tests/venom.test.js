import { test } from "node:test";
import assert from "node:assert/strict";
import { A, B, avanzar, crearSim, ent } from "./utilidades.js";
import venom, { clipsUsados } from "../src/datos/personajes/venom.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";

test("Venom: el primer frame activo coincide con el impacto medido en la animación", () => {
  // Attack01: impacto (pico de velocidad de hand_r) a 0.28 s; ventana desde 0.08 s a velocidad 1.15.
  const L1 = venom.ataques.L1;
  const esperado = Math.round(((0.28 - 0.08) / 1.15) * 60);
  assert.equal(L1.golpes[0].desde, esperado);
  assert.equal(L1.duracion, Math.round(((0.62 - 0.08) / 1.15) * 60), "la duración del ataque = la ventana del clip reescalada");
  const sim = crearSim({ a: "venom", distancia: 1.6 });
  let frame = null;
  for (let f = 0; f < 40 && frame === null; f++) {
    sim.paso(f === 0 ? { [A]: ent({ L: true }) } : {});
    if (sim.drenarEventos().some((e) => e.tipo === "impacto")) frame = f + 1;
  }
  assert.equal(frame, L1.golpes[0].desde);
});

test("Venom: cadena L-L-L-H con multigolpe y lanzador", () => {
  const sim = crearSim({ a: "venom", distancia: 1.6 });
  const ev = avanzar(sim, 200, (f) => ({ [A]: ent({ L: f % 6 === 0 && f < 80, H: f > 80 && f % 6 === 0 && f < 140 }) }));
  const golpes = ev.filter((e) => e.tipo === "impacto" && e.atacante === A);
  assert.ok(golpes.length >= 5, `golpes: ${golpes.length}`);
  assert.ok(golpes.some((g) => g.lanza));
});

test("Venom: definitivo invulnerable mientras está hundido y golpe de área al emerger", () => {
  const sim = crearSim({ a: "venom", distancia: 3 });
  sim.luchador(A).energia = 100;
  const ev = avanzar(sim, 140, (f) => ({ [A]: ent({ U: f === 0 }), [B]: ent({ L: f === 60 }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto" && e.atacante === A && e.dano >= 120));
});

test("Venom: todas las animaciones declaradas existen en el modelo", async () => {
  const fs = await import("node:fs");
  const nombres = JSON.parse(fs.readFileSync(new URL("../datos-dev/venom-clips.json", import.meta.url))).map((c) => c.nombre);
  // 0.9: más los clips generados de la biblioteca (MMC_*).
  nombres.push(...Object.values(JSON.parse(fs.readFileSync(new URL("../public/animaciones/venom.json", import.meta.url))).ranuras).map((v) => v.clip));
  const faltan = clipsUsados(venom).filter((c) => !nombres.includes(c));
  assert.deepEqual(faltan, []);
});

test("Venom vs Iron Man (CPU vs CPU) termina sin errores", () => {
  for (const s of [3, 9]) {
    const sim = crearSim({ a: "venom", b: "ironman_proto", distancia: 9, semilla: s });
    const ias = [new IACpu(A, { semilla: s }), new IACpu(B, { semilla: s + 1 })];
    for (let f = 0; f < 60 * 240 && sim.fase !== "fin"; f++) {
      const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim);
      sim.paso(e); sim.drenarEventos();
    }
    assert.equal(sim.fase, "fin");
  }
});
