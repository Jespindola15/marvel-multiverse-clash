import { test } from "node:test";
import assert from "node:assert/strict";
import { BoxGeometry, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, Group, Texture } from "three";
import { extensionSpecGloss, EXT_SPEC_GLOSS, prepararMallas } from "../src/juego/animaciones/cargadorPersonajes.js";
import { diagnosticar } from "../herramientas/diagnosticar-modelos.mjs";

test("Compatibilidad general spec/gloss: recupera color y textura difusa", async()=>{
  const llamadas=[];
  const parser={json:{materials:[{extensions:{[EXT_SPEC_GLOSS]:{diffuseFactor:[.2,.4,.6,.8],diffuseTexture:{index:0},glossinessFactor:.7}}},{}]},assignTexture:async(p,k,v,c)=>{llamadas.push([k,v.index,c]);}};
  const ext=extensionSpecGloss(parser);
  assert.equal(ext.getMaterialType(0), MeshPhysicalMaterial);
  assert.equal(ext.getMaterialType(1), null);
  const p={};
  await ext.extendMaterialParams(0,p);
  assert.equal(p.color.r,.2);
  assert.equal(p.opacity,.8);
  assert.ok(Math.abs(p.roughness-.3)<1e-6);
  assert.equal(p.metalness,0);
  assert.deepEqual(llamadas,[["map",0,"srgb"]]);
});
test("Materiales de instancia y UV: corrige canales ausentes sin mutar el original",()=>{
  const m=new MeshStandardMaterial();
  m.map=new Texture();m.map.channel=4;
  const root=new Group();const mesh=new Mesh(new BoxGeometry(),m);root.add(mesh);
  prepararMallas(root);
  assert.notEqual(mesh.material,m);
  assert.notEqual(mesh.material.map,m.map);
  assert.equal(mesh.material.map.channel,0);
  assert.equal(m.map.channel,4);
  assert.equal(mesh.frustumCulled,false);
});
test("Diagnóstico local: 13 referencias registradas y GLB válidos cuando están disponibles",()=>{
  const f=diagnosticar();
  assert.equal(f.length,13);
  for (const r of f) if(r.estado!=="ERROR")assert.ok(r.animaciones>0 && r.esqueletos>0 && r.mallas>0);
});
