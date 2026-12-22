import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
import { idInicio, iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { ROSTER } from "../src/datos/personajes/roster.js";
import { medir } from "./_movilidad.mjs";

const MANIFIESTOS = ["spider_man", "venom", "hulk", "magneto", "thor", "iron_man", "wolverine", "black_panther", "doctor_strange", "human_torch", "deadpool", "daredevil", "ultron"];
const JUEGO = { spider_man: "spiderman", iron_man: "ironman" };

test("0.9: cada personaje tiene al menos 60 animaciones distintas (sin contar direcciones derivadas)", () => {
  for (const id of MANIFIESTOS) {
    const m = JSON.parse(fs.readFileSync(`public/animaciones/${id}.json`, "utf8"));
    const distintas = Object.values(m.ranuras).filter((v) => v.tipo !== "derivado");
    // Los clips propios del modelo que no están en ranuras también existen, pero aquí solo se
    // cuentan las ranuras de la biblioteca: es la cifra que se puede verificar en el Studio.
    assert.ok(distintas.length >= 60, `${id}: ${distintas.length} ranuras distintas`);
    assert.equal(m.errores.length, 0, `${id}: errores de construcción ${JSON.stringify(m.errores)}`);
  }
});

test("0.9: todos los ataques de los 13 usan clips que existen en su biblioteca", () => {
  for (const id of MANIFIESTOS) {
    const def = ROSTER[JUEGO[id] ?? id];
    const m = JSON.parse(fs.readFileSync(`public/animaciones/${id}.json`, "utf8"));
    const clips = new Set(Object.values(m.ranuras).map((v) => v.clip));
    const nativos = m.ranuras.idle?.tipo === "nativo" || Object.values(m.ranuras).some((v) => v.tipo === "nativo");
    for (const a of Object.values(def.ataques)) {
      for (const s of [a.anim].flat().filter(Boolean)) {
        if (s.clip.startsWith("MMC_")) assert.ok(clips.has(s.clip), `${id}.${a.id}: ${s.clip} no está en la biblioteca`);
        else assert.ok(nativos, `${id}.${a.id}: clip nativo ${s.clip} en un modelo sin clips propios`);
      }
    }
  }
});

test("0.9: el mismo botón da ataques distintos según el contexto (carrera, tras esquiva, atrás, aire)", () => {
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 3 });
  const l = sim.luchador(A), o = sim.luchador(B);
  const e0 = ent();
  assert.equal(idInicio(l, e0, o, "L"), "L1");
  l.estado = "correr"; l.vel = { x: 0, y: 0, z: 10 };
  assert.equal(idInicio(l, e0, o, "L"), "CL1");
  l.estado = "idle"; l.vel = { x: 0, y: 0, z: 0 }; l.trasEsquiva = 8;
  assert.equal(idInicio(l, e0, o, "L"), "XL1");
  l.trasEsquiva = 0;
  const atras = ent({ mx: 0, mz: -1 });
  assert.equal(idInicio(l, atras, o, "L"), "BL1");
  l.enSuelo = false; o.estado = "lanzado"; o.ultimoAtacante = l.id;
  assert.equal(idInicio(l, e0, o, "L"), "AP1");
});

test("0.9: una cadena completa desplaza a ambos luchadores por el escenario", () => {
  for (const id of ["spiderman", "venom", "hulk"]) {
    const sim = crearSim({ a: id, b: "venom", distancia: 2.2, semilla: 4 });
    const l = sim.luchador(A), o = sim.luchador(B);
    const p0 = { ...l.pos }, q0 = { ...o.pos };
    avanzar(sim, 200, (f) => ({ [A]: ent({ L: f % 8 === 0, ax: 0, az: 1 }) }));
    const dA = Math.hypot(l.pos.x - p0.x, l.pos.z - p0.z), dB = Math.hypot(o.pos.x - q0.x, o.pos.z - q0.z);
    assert.ok(dA > 1.2 && dB > 1.5, `${id}: atacante ${dA.toFixed(2)} m, víctima ${dB.toFixed(2)} m`);
  }
});

test("0.9: tras golpear, mover el stick saca al personaje de la recuperación", () => {
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 8 });
  const l = sim.luchador(A);
  iniciarAtaque(l, "LH2", sim, sim.luchador(B));
  const a = l.ataque;
  assert.ok(a, "inició el ataque");
  let salio = null;
  for (let f = 0; f < a.duracion + 5; f++) {
    sim.paso({ [A]: ent({ mx: f > 3 ? 1 : 0, ax: 0, az: 1 }) }); sim.drenarEventos();
    if (l.estado !== "ataque") { salio = f; break; }
  }
  assert.ok(salio != null && salio < a.duracion - 2, `salió en ${salio} de ${a.duracion}`);
});

test("0.9: golpe por la espalda se marca como tal y no gira a la víctima", () => {
  const sim = crearSim({ a: "spiderman", b: "venom", distancia: 1.5 });
  const l = sim.luchador(A), o = sim.luchador(B);
  o.yaw = l.yaw; o.lockOn = false;   // la víctima le da la espalda al atacante
  const yaw0 = o.yaw;
  avanzar(sim, 30, (f) => ({ [A]: ent({ L: f === 0, ax: 0, az: 1 }) }));
  assert.ok(o.golpeEspalda, "debería registrarse golpe por la espalda");
  assert.ok(Math.abs(Math.sin(o.yaw - yaw0)) < 0.2 && Math.cos(o.yaw - yaw0) > 0, "conserva la orientación");
});

test("0.9: la pelea CPU vs CPU se mueve (menos intercambio estático y menos hitstop)", () => {
  // Línea de base 0.8 (mismas semillas): intercambio estático 27 %, hitstop 10-13 %,
  // atacando sin moverse 59-67 %.
  const r = medir("spiderman", "venom", 3);
  assert.ok(r.pelea["intercambio estático%"] < 25, `intercambio estático ${r.pelea["intercambio estático%"]}%`);
  assert.ok(r.spiderman["hitstop%"] < 10.5 && r.venom["hitstop%"] < 10.5, `hitstop ${r.spiderman["hitstop%"]}% / ${r.venom["hitstop%"]}%`);
  assert.ok(r.spiderman["plantado%"] < 60 && r.venom["plantado%"] < 62, `plantado ${r.spiderman["plantado%"]}% / ${r.venom["plantado%"]}%`);
});
