import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PERFIL_VFX, PRESETS_VFX } from "../src/juego/vfx/biblioteca.js";
import HOJAS from "../src/juego/vfx/hojas.js";
import { LightningStrike } from "../src/juego/vfx/externos/LightningStrike.js";
import * as THREE from "three";

const ROSTER = ["venom", "spiderman", "hulk", "thor", "ironman", "doctor_strange", "wolverine", "deadpool", "daredevil", "black_panther", "magneto", "human_torch", "ultron"];

test("VFX: los 13 personajes tienen paleta de impacto propia y distinta", () => {
  const firmas = new Set();
  for (const id of ROSTER) {
    const p = PERFIL_VFX[id];
    assert.ok(p, `sin perfil VFX: ${id}`);
    for (const k of ["golpe", "fuerte"]) for (const [preset] of p[k]) assert.ok(PRESETS_VFX.includes(preset), `${id}: preset inexistente ${preset}`);
    const firma = JSON.stringify([p.golpe, p.fuerte]);
    assert.ok(!firmas.has(firma), `${id} repite la combinación de otro personaje`);
    firmas.add(firma);
  }
});

test("VFX: cada textura y hoja animada existe en public/vfx con sus cuadros reales", () => {
  const src = fs.readFileSync("src/juego/vfx/biblioteca.js", "utf8");
  for (const [, tex] of src.matchAll(/tex: "([a-zA-Z0-9]+)"/g)) assert.ok(fs.existsSync(`public/vfx/${tex}.webp`), `falta public/vfx/${tex}.webp`);
  for (const [n, h] of Object.entries(HOJAS)) {
    assert.ok(h.cuadros > 4 && h.cuadros <= h.columnas * h.filas, `${n}: cuadros inválidos`);
    assert.ok(fs.existsSync(`public/${h.url}`), `falta ${h.url}`);
  }
});

test("Rayos: LightningStrike genera geometría ramificada que se propaga y se desvanece", () => {
  const params = { sourceOffset: new THREE.Vector3(0, 24, 0), destOffset: new THREE.Vector3(0, 0, 0), radius0: 0.2, radius1: 0.08, minRadius: 0.02, maxIterations: 7,
    isEternal: false, birthTime: 0, deathTime: 0.34, propagationTimeFactor: 0.12, vanishingTimeFactor: 0.8, maxSubrayRecursion: 3, ramification: 6, recursionProbability: 0.55 };
  const g = new LightningStrike(params);
  const visibles = (t) => { g.update(t); return g.drawRange.count === Infinity ? g.index.count : g.drawRange.count; };
  const inicio = visibles(0.005), medio = visibles(0.15);
  assert.ok(medio > inicio, `el rayo no se propaga (${inicio} → ${medio})`);
  g.update(0.5);
  assert.equal(g.state, LightningStrike.RAY_EXTINGUISHED, "el rayo no se extingue tras su vida");
});

test("Recursos externos integrados: GLB optimizados presentes y licencias registradas", () => {
  for (const f of ["public/escenario/modelos/ciudad_downtown.glb", "public/escenario/modelos/props_cc0.glb", "public/vfx/fuego_volumetrico.png"]) {
    assert.ok(fs.existsSync(f), `falta ${f}`);
  }
  assert.ok(fs.statSync("public/escenario/modelos/ciudad_downtown.glb").size < 8e6, "el kit de ciudad supera el presupuesto (8 MB)");
  const lic = fs.readFileSync("docs/LICENCIAS-RECURSOS.md", "utf8");
  for (const k of ["Quaternius", "3dmodelscc0", "Brackeys", "three.quarks", "postprocessing", "LightningStrike", "THREE.Fire"]) assert.ok(lic.includes(k), `licencia sin registrar: ${k}`);
});
