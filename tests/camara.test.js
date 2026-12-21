import { test } from "node:test";
import assert from "node:assert/strict";
import { adelanteCamara, derechaCamara, girarPitch, girarYaw } from "../src/juego/camara/controlCamara.js";
import { Entrada } from "../src/juego/motor/Entrada.js";

const dot = (a, b) => a.x * b.x + a.z * b.z;

test("ratón a la derecha gira la vista hacia la derecha de la pantalla", () => {
  for (const yaw0 of [0, 1, -2, 3]) {
    const derecha = derechaCamara(yaw0);
    const nuevo = adelanteCamara(girarYaw(yaw0, 0.2));
    assert.ok(dot(nuevo, derecha) > 0.1, `yaw0=${yaw0}`);
    const izq = adelanteCamara(girarYaw(yaw0, -0.2));
    assert.ok(dot(izq, derecha) < -0.1);
  }
});

test("ratón abajo mira hacia abajo; arriba, hacia arriba", () => {
  assert.ok(adelanteCamara(0, girarPitch(0, 0.3)).y < 0);
  assert.ok(adelanteCamara(0, girarPitch(0, -0.3)).y > 0);
});

test("WASD coherente con la cámara: W = adelante de la cámara, D = derecha de la pantalla", () => {
  const fake = { addEventListener() {}, removeEventListener() {} };
  globalThis.document ??= { addEventListener() {}, removeEventListener() {} };
  const en = new Entrada({ objetivo: fake, config: { teclas: { arriba: ["KeyW"], derecha: ["KeyD"] }, sensibilidadX: 1, sensibilidadY: 1 } });
  for (const yaw of [0, 0.7, -2.4]) {
    en.activos = new Set(["KeyW"]);
    let e = en.leer({ yaw });
    const fw = adelanteCamara(yaw);
    assert.ok(Math.abs(e.mx - fw.x) < 1e-9 && Math.abs(e.mz - fw.z) < 1e-9);
    en.activos = new Set(["KeyD"]);
    e = en.leer({ yaw });
    const d = derechaCamara(yaw);
    assert.ok(Math.abs(e.mx - d.x) < 1e-9 && Math.abs(e.mz - d.z) < 1e-9);
  }
});

test("invertir X / Y por separado (sin invertir por defecto)", () => {
  const fake = { addEventListener() {}, removeEventListener() {} };
  const cfg = { teclas: {}, sensibilidadX: 1, sensibilidadY: 1, invertirX: false, invertirY: false };
  const en = new Entrada({ objetivo: fake, config: cfg });
  en.bloqueado = true;
  en.onMouseMove({ movementX: 10, movementY: 10 });
  let c = en.consumirCamara();
  assert.ok(c.dx > 0 && c.dy > 0);
  en.setConfig({ ...cfg, invertirX: true });
  en.onMouseMove({ movementX: 10, movementY: 10 });
  c = en.consumirCamara();
  assert.ok(c.dx < 0 && c.dy > 0);
  en.onMouseMove({ movementX: 900, movementY: 0 });
  assert.equal(en.consumirCamara().dx, 0, "pico espurio filtrado");
});
