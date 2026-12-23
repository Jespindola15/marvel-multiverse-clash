import test from "node:test";
import assert from "node:assert/strict";
import { crearSim, avanzar, ent, A, B } from "./utilidades.js";
import { iniciarAtaque } from "../src/juego/personajes/Luchador.js";
import { crearEstructura, estructuraEn, mejorAncla } from "../src/juego/poderes/entidades.js";
import { alturaSuelo } from "../src/juego/fisicas/fisica.js";

const prep = (a, b = "hulk", distancia = 4, semilla = 3) => {
  const sim = crearSim({ a, b, distancia, semilla });
  const l = sim.luchador(A), o = sim.luchador(B);
  l.energia = 100; l.recurso = 100; o.energia = 0;
  return { sim, l, o };
};
const estructuras = (sim) => sim.entidades.filter((e) => e.tipo === "estructura");

test("0.7: Hulk al caer del salto sísmico alza losas que son obstáculos reales del mundo", () => {
  const { sim, l } = prep("hulk", "venom", 12);
  l.apunte = { x: 0, y: 0, z: 1 };
  iniciarAtaque(l, "S1", sim, sim.luchador(B));
  avanzar(sim, 150);
  const est = estructuras(sim);
  assert.ok(est.length >= 3, `losas alzadas: ${est.length}`);
  const e = est[0];
  assert.ok(e.h > 1.2, "crecieron hasta su altura");
  // Se puede pararse encima: el suelo sobre la losa es su tope.
  assert.ok(Math.abs(alturaSuelo(sim.escenario, { x: e.pos.x, y: e.h + 0.1, z: e.pos.z }, 0.4) - e.h) < 1e-6, "la losa es plataforma");
  // Y bloquea el paso: un luchador empujado contra ella no la atraviesa.
  const v = sim.luchador(B);
  v.estado = "idle"; v.pos = { x: e.pos.x - 3, y: 0, z: e.pos.z }; v.enSuelo = true;
  for (let i = 0; i < 40; i++) { v.vel.x = 8; sim.paso({}); }
  assert.ok(Math.hypot(v.pos.x - e.pos.x, v.pos.z - e.pos.z) >= e.r + v.def.hurtbox.radio * 0.9, "no atraviesa la losa");
});

test("0.7: las estructuras detienen proyectiles, reciben su daño y se rompen en escombros", () => {
  const { sim, l, o } = prep("magneto", "ironman", 10);
  const e = crearEstructura(sim, o, { clase: "losaAlzada", r: 0.8, h: 2.5, hp: 60, subir: 1 }, 0, 0);
  avanzar(sim, 3);
  // Proyectil directo hacia la estructura (que está entre ambos).
  sim.proyectiles.push({ id: 999, duenio: l.id, equipo: l.equipo, tipo: "metal", pos: { x: 0, y: 1.2, z: -3 }, posPrevia: { x: 0, y: 1.2, z: -3 }, vel: { x: 0, y: 0, z: 30 }, vida: 60, vidaMax: 60, radio: 0.3,
    golpe: { dano: 40, hitstun: 10, blockstun: 5, empuje: { h: 1, v: 0 } }, origen: { x: 0, y: 1.2, z: -3 }, guiado: 0, velocidad: 30, arco: 0, gravedad: 0, inmoviliza: 0, area: null });
  const hpAntes = o.hp;
  const ev = avanzar(sim, 20);
  assert.ok(ev.some((x) => x.tipo === "estructuraGolpe" && x.entidad === e.id), "la estructura recibió el proyectil");
  assert.equal(o.hp, hpAntes, "el proyectil no atravesó la cobertura");
  e.hp = 10;
  sim.danarEstructura(e, 30, null);
  const ev2 = sim.drenarEventos();
  assert.ok(ev2.some((x) => x.tipo === "estructuraRota"), "se rompe al quedarse sin vida");
  assert.equal(estructuraEn(sim, { x: 0, y: 1, z: 0 }), null, "deja de existir en el mundo físico");
});

test("0.7: Hulk arranca una losa del techo, la sostiene sobre la cabeza y la arroja contra el rival", () => {
  const { sim, l, o } = prep("hulk", "venom", 9);
  l.apunte = { x: 0, y: 0.05, z: 1 };
  iniciarAtaque(l, "G1", sim, o);
  let losa = null, maxY = 0, golpeado = false;
  for (let i = 0; i < 200; i++) {
    sim.paso({});
    for (const ev of sim.drenarEventos()) if (ev.tipo === "impacto" && ev.victima === o.id) golpeado = true;
    losa ??= sim.objetos.find((x) => x.tipo === "losa");
    if (losa?.estado === "controlado") maxY = Math.max(maxY, losa.pos.y);
  }
  assert.ok(losa, "se creó la losa");
  assert.ok(maxY > l.def.hurtbox.alto, `la sostuvo sobre la cabeza (y=${maxY.toFixed(2)})`);
  assert.ok(golpeado || o.hp < o.def.vida, "la losa arrojada golpeó al rival");
});

test("0.7: Magneto con objetos bajo control levanta un muro de chatarra delante", () => {
  const { sim, l, o } = prep("magneto", "ironman", 9);
  l.apunte = { x: 0, y: 0, z: 1 };
  iniciarAtaque(l, "S1", sim, o);    // atrae metal
  avanzar(sim, 80);
  assert.ok(sim.objetos.some((x) => x.estado === "controlado" && x.controlador === l.id), "controla objetos");
  iniciarAtaque(l, "A1", sim, o);    // con objetos → muro
  avanzar(sim, 40);
  const muro = estructuras(sim).filter((e) => e.clase === "chatarra");
  assert.ok(muro.length >= 2, `piezas del muro: ${muro.length}`);
  assert.ok(muro.every((e) => e.pos.z > l.pos.z + 1.5), "el muro está delante, hacia la mira");
});

test("0.7: el balanceo se engancha a un punto real del escenario cuando hay uno adelante", () => {
  const { sim, l } = prep("spiderman", "hulk", 6);
  l.pos = { x: -10, y: 2, z: 6 };
  const ancla = mejorAncla(sim, l, { x: -1, z: 0 }, { alcance: 10, alturaMin: 2 });
  assert.ok(ancla, "hay un ancla hacia la torre oeste");
  assert.ok(ancla.x < -12, "el ancla está en la torre o el cartel");
});

test("0.7: en combates CPU con terreno de poder nadie atraviesa el suelo, los obstáculos ni las estructuras", async () => {
  const { IACpu } = await import("../src/juego/inteligencia-artificial/IACpu.js");
  const { distanciaBorde, alturaEn, alturaSuelo } = await import("../src/juego/fisicas/fisica.js");
  const pares = [["hulk", "magneto"], ["venom", "spiderman"], ["hulk", "venom"], ["magneto", "spiderman"]];
  let peor = 0, bajoSuelo = 0, frames = 0, racha = 0, peorRacha = 0;
  for (const [a, b] of pares) {
    const sim = crearSim({ a, b, distancia: 8, semilla: 21 });
    const ias = [new IACpu(A, { semilla: 3 }), new IACpu(B, { semilla: 4 })];
    for (let f = 0; f < 60 * 25 && sim.fase !== "fin"; f++) {
      const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim);
      sim.paso(e); sim.drenarEventos(); frames++;
      let dentro = false;
      for (const l of sim.luchadores) {
        // 0.11: suelo del lugar (azoteas a distintas alturas; el vacío entre edificios no cuenta).
        const piso = alturaSuelo(sim.escenario, { x: l.pos.x, y: l.pos.y + 0.5, z: l.pos.z }, 0, 0.6);
        if (l.pos.y < piso - 0.05 && piso > (sim.escenario.fondo ?? 0)) bajoSuelo++;
        if (l.estado === "agarrado" || l.estado === "ko") continue;
        for (const o of sim.escenario.obstaculos) {
          if (l.pos.y >= alturaEn(o, l.pos.x, l.pos.z) - 0.35 || l.pos.y + l.def.hurtbox.alto * 0.9 <= (o.base ?? 0)) continue;
          const pen = l.def.hurtbox.radio - distanciaBorde(o, l.pos.x, l.pos.z);
          if (pen > peor) peor = pen;
          if (pen > 0.1) dentro = true;
        }
      }
      racha = dentro ? racha + 1 : 0; peorRacha = Math.max(peorRacha, racha);
    }
  }
  assert.equal(bajoSuelo, 0, "nadie por debajo del suelo");
  // Margen: el avance de un ataque contra una pared puede meter la cápsula ~0,3 m durante
  // uno o dos frames antes de que la física la empuje fuera; nunca más que eso.
  assert.ok(peor < 0.4, `penetración máxima en obstáculos/estructuras: ${peor.toFixed(3)} m en ${frames} frames`);
  assert.ok(peorRacha <= 3, `penetración sostenida ${peorRacha} frames`);
  assert.ok(peor < 0.4 && frames > 3000);
});
