import { test } from "node:test";
import assert from "node:assert/strict";
import { A, B, crearSim } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";

export function partida(semilla, { a = "spiderman_proto", b = "ironman_proto", max = 60 * 240 } = {}) {
  const sim = crearSim({ a, b, distancia: 9, semilla });
  const ias = [new IACpu(A, { semilla: semilla * 3 + 1 }), new IACpu(B, { semilla: semilla * 7 + 2 })];
  const conteo = { impacto: 0, bloqueo: 0, parry: 0, esquiva: 0, proyectil: 0, definitivo: 0, salto: 0, dashAereo: 0, guardBreak: 0 };
  const intenciones = {};
  let mejorCombo = 0;
  for (let f = 0; f < max && sim.fase !== "fin"; f++) {
    const ent = {};
    for (const ia of ias) { ent[ia.id] = ia.decidir(sim); intenciones[ia.intencion] = (intenciones[ia.intencion] ?? 0) + 1; }
    sim.paso(ent);
    for (const ev of sim.drenarEventos()) {
      if (ev.tipo in conteo) conteo[ev.tipo]++;
      if (ev.tipo === "impacto") mejorCombo = Math.max(mejorCombo, ev.combo);
    }
    for (const l of sim.luchadores) for (const k of ["x", "y", "z"]) assert.ok(Number.isFinite(l.pos[k]), "posición NaN");
  }
  return { sim, conteo, intenciones, mejorCombo, frames: sim.frame };
}

test("CPU vs CPU: las partidas terminan, sin NaN, con comportamiento variado", () => {
  const ganadores = [0, 0];
  for (let s = 1; s <= 8; s++) {
    const r = partida(s);
    if (process.env.VERBOSE) console.log(s, r.frames, r.sim.ganador, r.mejorCombo, JSON.stringify(r.conteo));
    assert.equal(r.sim.fase, "fin", `la partida ${s} debería terminar (frames ${r.frames})`);
    ganadores[r.sim.ganador]++;
    assert.ok(r.conteo.bloqueo > 0 || r.conteo.esquiva > 0 || r.conteo.parry > 0, "la CPU debería defenderse");
    assert.ok(r.conteo.proyectil > 0, "Iron Man debería usar repulsores");
    assert.ok(r.mejorCombo >= 3, "debería haber combos");
  }
  if (process.env.VERBOSE) console.log("ganadores", ganadores);
});
