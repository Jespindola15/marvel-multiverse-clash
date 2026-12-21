import { test } from "node:test";
import assert from "node:assert/strict";
import { A, B, avanzar, crearSim, ent } from "./utilidades.js";
import { codificar, decodificar } from "../src/juego/motor/comandos.js";
import spiderman from "../src/datos/personajes/pruebas/spidermanProto.js";

const pulsar = (id, props, enFrame = 0) => (f) => (f === enFrame ? { [id]: ent(props) } : {});

test("el jab conecta exactamente en su primer frame activo", () => {
  const sim = crearSim();
  const b = sim.luchador(B);
  const hp0 = b.hp;
  let frameImpacto = null;
  for (let f = 0; f < 20 && frameImpacto === null; f++) {
    sim.paso(f === 0 ? { [A]: ent({ L: true }) } : {});
    if (sim.drenarEventos().some((e) => e.tipo === "impacto")) frameImpacto = f + 1;
  }
  assert.equal(frameImpacto, spiderman.ataques.L1.golpes[0].desde, "frame de impacto = startup + 1");
  assert.equal(hp0 - b.hp, 35);
  assert.equal(b.estado, "golpeado");
});

test("fuera de alcance el ataque falla (no hay daño por distancia)", () => {
  const sim = crearSim({ distancia: 4 });
  const ev = avanzar(sim, 30, pulsar(A, { L: true }));
  assert.equal(ev.filter((e) => e.tipo === "impacto").length, 0);
  assert.equal(sim.luchador(B).hp, 1000);
});

test("cadena L-L-L conecta 3 golpes con buffer de entrada", () => {
  const sim = crearSim();
  const ev = avanzar(sim, 80, (f) => ({ [A]: ent({ L: f === 0 || f === 10 || f === 22 }) }));
  const hits = ev.filter((e) => e.tipo === "impacto");
  assert.equal(hits.length, 3);
  assert.equal(hits[2].combo, 3);
  assert.ok(hits[2].dano < 60, "escalado de daño en combo");
});

test("bloqueo frontal: solo chip y blockstun", () => {
  const sim = crearSim();
  // B bloquea desde el principio (ya pasó la ventana de parry cuando llega el golpe).
  const ev = avanzar(sim, 40, (f) => ({ [A]: ent({ L: f === 10 }), [B]: ent({ bloqueo: true }) }));
  assert.ok(ev.some((e) => e.tipo === "bloqueo"));
  assert.ok(!ev.some((e) => e.tipo === "impacto"));
  assert.ok(sim.luchador(B).hp >= 990);
});

test("bloquear no protege de un golpe por la espalda", () => {
  const sim = crearSim();
  sim.luchador(B).yaw += Math.PI; // de espaldas al atacante
  const ev = avanzar(sim, 30, (f) => ({ [A]: ent({ L: f === 0 }), [B]: ent({ bloqueo: true }) }));
  assert.ok(ev.some((e) => e.tipo === "impacto"), "el golpe por la espalda debe entrar");
  assert.ok(!ev.some((e) => e.tipo === "bloqueo" || e.tipo === "parry"));
});

test("contraataque perfecto: bloqueo pulsado justo antes del impacto aturde al atacante", () => {
  const sim = crearSim();
  // L1 impacta en el frame 5 de su ejecución; A ataca en f=0, B pulsa bloqueo en f=2.
  const ev = avanzar(sim, 12, (f) => ({ [A]: ent({ L: f === 0 }), [B]: ent({ bloqueo: f >= 2 }) }));
  assert.ok(ev.some((e) => e.tipo === "parry"), "debería haber parry");
  assert.equal(sim.luchador(A).estado, "aturdido");
  assert.equal(sim.luchador(B).hp, 1000);
});

test("la esquiva tiene frames de invulnerabilidad reales", () => {
  const sim = crearSim();
  const ev = avanzar(sim, 30, (f) => ({ [A]: ent({ L: f === 0 }), [B]: ent({ esquiva: f === 2, mx: 1 }) }));
  assert.ok(!ev.some((e) => e.tipo === "impacto"));
  assert.equal(sim.luchador(B).hp, 1000);
});

test("el agarre vence al bloqueo", () => {
  const sim = crearSim({ distancia: 1.0 });
  const ev = avanzar(sim, 60, (f) => ({ [A]: ent({ G: f === 10 }), [B]: ent({ bloqueo: true }) }));
  const imp = ev.find((e) => e.tipo === "impacto");
  assert.ok(imp && imp.agarre, "el agarre debe impactar");
});

test("lanzador + súper salto de persecución + combo aéreo", () => {
  const sim = crearSim();
  // H1 conecta en frame 11. Cancelamos en salto y seguimos con aéreos.
  const plan = { 0: { H: true }, 14: { salto: true }, 26: { L: true }, 36: { L: true }, 48: { L: true }, 62: { H: true } };
  const ev = avanzar(sim, 120, (f) => ({ [A]: ent(plan[f] ?? {}) }));
  const hits = ev.filter((e) => e.tipo === "impacto" && e.atacante === A);
  assert.ok(hits[0].lanza, "el primer golpe debe ser el lanzador");
  assert.ok(hits.length >= 4, `combo aéreo de al menos 4 golpes (obtuvo ${hits.length})`);
  assert.ok(Math.max(...hits.map((h) => h.combo)) >= 4);
});

test("el tirón de telaraña es un proyectil que atrae al rival", () => {
  const sim = crearSim({ distancia: 6 });
  sim.luchador(A).energia = 100;
  const zAntes = sim.luchador(B).pos.z;
  const ev = avanzar(sim, 40, pulsar(A, { S: true }));
  assert.ok(ev.some((e) => e.tipo === "proyectil"));
  assert.ok(ev.some((e) => e.tipo === "impacto"));
  assert.ok(sim.luchador(B).pos.z < zAntes - 0.5, "B debería acercarse a A");
  assert.equal(sim.luchador(A).energia < 100, true);
});

test("sin energía no sale el especial", () => {
  const sim = crearSim({ distancia: 6 });
  const ev = avanzar(sim, 20, pulsar(A, { S: true }));
  assert.ok(ev.some((e) => e.tipo === "sinEnergia"));
  assert.ok(!ev.some((e) => e.tipo === "proyectil"));
});

test("Iron Man vuela manteniendo salto; Spider-Man tiene doble salto", () => {
  const sim = crearSim({ distancia: 8 });
  avanzar(sim, 70, (f) => ({ [B]: ent({ salto: f === 0, saltoMantener: f < 70 }) }));
  const iron = sim.luchador(B);
  assert.equal(iron.estado, "vuelo");
  assert.ok(iron.pos.y > 2.5, `Iron Man debería estar alto (y=${iron.pos.y.toFixed(2)})`);
  const sim2 = crearSim({ distancia: 8 });
  const ev = avanzar(sim2, 30, (f) => ({ [A]: ent({ salto: f === 0 || f === 15 }) }));
  assert.ok(ev.some((e) => e.tipo === "dobleSalto" && e.luchador === A));
});

test("definitivo: invulnerable al inicio y congela al rival (cinemática)", () => {
  const sim = crearSim({ distancia: 2.5 });
  sim.luchador(A).energia = 100;
  const ev = avanzar(sim, 110, (f) => ({ [A]: ent({ U: f === 0 }), [B]: ent({ L: f === 1 }) }));
  assert.ok(ev.some((e) => e.tipo === "definitivo"));
  const golpesA = ev.filter((e) => e.tipo === "impacto" && e.atacante === A);
  assert.ok(golpesA.length >= 3, `multigolpe (${golpesA.length})`);
  assert.equal(sim.luchador(A).hp, 1000);
});

test("determinismo y rollback: guardar/restaurar reproduce el mismo estado", () => {
  const entradas = (f) => ({ [A]: ent({ L: f % 9 === 0, mx: Math.sin(f / 10) }), [B]: ent({ H: f % 23 === 0, mz: -1 }) });
  const s1 = crearSim(); avanzar(s1, 50, entradas);
  const foto = s1.guardar();
  avanzar(s1, 80, (f) => entradas(f + 50));
  const h1 = s1.hash();
  s1.restaurar(foto);
  avanzar(s1, 80, (f) => entradas(f + 50));
  assert.equal(s1.hash(), h1);
  const s2 = crearSim(); avanzar(s2, 130, entradas);
  assert.equal(s2.hash(), h1);
});

test("codificación compacta de entradas ida y vuelta", () => {
  const e = ent({ mx: 0.5, mz: -1, L: true, bloqueo: true, saltoMantener: true });
  const d = decodificar(codificar(e));
  assert.ok(Math.abs(d.mx - 0.5) < 0.01 && d.mz === -1 && d.L && d.bloqueo && d.saltoMantener && !d.H);
});

test("relevo de equipo (arquitectura 4v4)", () => {
  const sim = crearSim({ a: "spiderman_proto" });
  // Equipo con dos jugables para probar el relevo.
  sim.configEquipos[0].miembros = ["spiderman_proto", "ironman_proto", "thor", "hulk"];
  sim.reiniciar();
  avanzar(sim, 5);
  assert.equal(sim.relevar(0, 1), true);
  const nuevo = sim.luchadores.find((l) => l.equipo === 0);
  assert.equal(nuevo.def.id, "ironman_proto");
  // 0.6: Thor ya es jugable — el relevo hacia él funciona cuando el activo está libre.
  avanzar(sim, 60);
  assert.equal(sim.relevar(0, 2), true, "Thor es jugable desde la 0.6");
  assert.equal(sim.luchadores.find((l) => l.equipo === 0).def.id, "thor");
});

test("relevo automático cuando cae el activo y quedan miembros; fin cuando no queda nadie", () => {
  const sim = crearSim();
  sim.configEquipos[0].miembros = ["venom", "spiderman_proto", "hulk", "thor"];
  sim.reiniciar();
  sim.luchadores[0].hp = 1;
  const ev = avanzar(sim, 200, (f) => ({ [B]: ent({ L: f % 15 === 0 }) }));
  const r = ev.find((e) => e.tipo === "relevo");
  assert.ok(r && r.forzado, "debe entrar el siguiente miembro");
  assert.equal(sim.luchadores.find((l) => l.equipo === 0).def.id, "spiderman_proto");
  assert.equal(sim.fase, "combate");
});

test("un K.O. por golpe ligero en el suelo termina en estado ko (no queda lanzado para siempre)", () => {
  const sim = crearSim();
  sim.configEquipos[0].miembros = ["spiderman_proto", "relleno", "relleno", "relleno"];
  sim.reiniciar();
  sim.luchador(B).hp = 10;
  avanzar(sim, 150, (f) => ({ [A]: ent({ L: f === 0 }) }));
  assert.equal(sim.luchador(B).estado, "ko");
  assert.equal(sim.fase, "fin");
});

test("colisionadores de caja: no se atraviesan y se puede subir encima", async () => {
  const { resolverObstaculos, alturaSuelo } = await import("../src/juego/fisicas/fisica.js");
  const esc = { obstaculos: [{ forma: "caja", x: 0, z: 0, ancho: 2, prof: 4, h: 1 }] };
  const l = { pos: { x: 0.9, y: 0, z: 0.5 }, vel: { x: -3, y: 0, z: 0 }, def: { hurtbox: { radio: 0.4 } } };
  resolverObstaculos(l, esc);
  assert.ok(l.pos.x >= 1.4 - 1e-9, `empujado fuera por el lado corto (x=${l.pos.x})`);
  assert.equal(l.vel.x, 0);
  assert.equal(alturaSuelo(esc, { x: 0.5, y: 1.1, z: 1 }, 0.4), 1, "encima de la caja");
  assert.equal(alturaSuelo(esc, { x: 3, y: 1.1, z: 1 }, 0.4), 0);
});
