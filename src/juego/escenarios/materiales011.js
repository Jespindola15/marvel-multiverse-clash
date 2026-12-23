import * as THREE from "three";
import { materialPBR } from "./recursos.js";

// 0.11 · Biblioteca de materiales PBR de la manzana de Midtown (Poly Haven y ambientCG, CC0).
// `tamano` = metros por repetición (las geometrías usan UV en metros). Todos comparten
// las mismas texturas (caché de recursos.js): un material por superficie, no por pieza.
const DEF = {
  suelo: ["concrete_floor_worn_001", 4], antideslizante: ["anti_slip_concrete", 2.5], grava: ["tarred_gravel", 3],
  deck: ["wood_floor_deck", 2.2], asfalto: ["asphalt_02", 7], vereda: ["pavement_03", 3],
  ladrillo: ["red_brick_03", 1.6], ladrilloFabrica: ["factory_brick", 2.2], ladrilloGrande: ["large_red_bricks", 2.4],
  ladrilloPintado: ["painted_worn_brick", 2.2], ladrilloBlanco: ["white_bricks", 2.0], ladrilloMuro: ["brick_wall_10", 2.4],
  hormigon: ["concrete_wall_008", 2.5], hormigonPrefab: ["precast_concrete_wall", 3], losetas: ["concrete_tile_facade", 3],
  revestimiento: ["rectangular_facade_tiles", 3],
  metal: ["metal_plate", 1.5], persiana: ["painted_metal_shutter", 2], chapa: ["box_profile_metal_sheet", 2],
  chapaOxidada: ["rusty_corrugated_iron", 2], oxido: ["rusty_metal_02", 2], rejillaOxidada: ["metal_grate_rusty", 1.2],
  rejilla: ["MetalWalkway010", 1.2], estriada: ["DiamondPlate008A", 1.2],
  madera: ["wood_planks_grey", 1.6], tablas: ["weathered_planks", 1.6], terciado: ["plywood", 1.2],
  grieta: ["cracked_concrete", 2.2], danado: ["concrete_floor_damaged_01", 3], varilla: ["rebar_reinforced_concrete", 1.5], escombro: ["concrete_debris", 1.2],
};
// Fachadas (ambientCG): las de oficinas con ventanas iluminadas llevan mapa de emisión.
export const FACHADAS = [
  ["Facade018A", 12, true], ["Facade020B", 12, true], ["Facade012", 16, true], ["Facade025B", 14, true], ["Facade019A", 12, true],
  ["Facade001", 14, false], ["Facade005", 14, false], ["Facade006", 12, false], ["Facade014", 12, true], ["Facade017", 14, true],
  ["Facade021A", 14, true], ["Facade023A", 14, true], ["Facade024B", 14, true],
];
// Fachadas de vidrio: reflejan el cielo HDRI (metal bajo rugosidad).
const VIDRIADAS = new Set(["Facade001", "Facade005", "Facade023A", "Facade024B"]);

let promesa = null;
export function materiales011(gl) {
  if (promesa) return promesa;
  const fallo = (nombre, color) => () => { console.warn(`[escenario] material ${nombre} no disponible`); return new THREE.MeshStandardMaterial({ color, roughness: 0.85 }); };
  const pares = Object.entries(DEF).map(([k, [n, t]]) => materialPBR(gl, n, { tamano: t }).catch(fallo(n, "#8a8580")).then((m) => [k, m]));
  const fach = FACHADAS.map(([n, t, e]) => materialPBR(gl, n, { tamano: t, emision: e }).catch(fallo(n, "#6a6e78")).then((m) => {
    if (VIDRIADAS.has(n)) { m.metalness = 0.45; m.roughness = 0.4; m.envMapIntensity = 1.5; m.color = new THREE.Color("#dfe8f2"); }
    m.userData.nombre = n;
    return m;
  }));
  promesa = Promise.all([Promise.all(pares), Promise.all(fach)]).then(([lista, fachadas]) => {
    const M = Object.fromEntries(lista);
    // Rejilla de pasarelas: el alfa recorta los huecos (se ve el callejón debajo).
    M.deck.color = new THREE.Color("#c2ab92");     // madera de exterior menos saturada
    M.rejilla.alphaTest = 0.5; M.rejilla.side = THREE.DoubleSide; M.rejilla.transparent = false;
    M.rejillaOxidada.side = THREE.DoubleSide;
    // Vidrio de claraboyas, penthouse y carteles (económico en calidad media/baja).
    M.vidrio = new THREE.MeshPhysicalMaterial({ color: "#a9c8e0", roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42, envMapIntensity: 1.6, depthWrite: false });
    M.vidrioRoto = new THREE.MeshStandardMaterial({ color: "#b8d4ea", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide, envMapIntensity: 1.6 });
    M.acero = new THREE.MeshStandardMaterial({ color: "#3a3e44", roughness: 0.45, metalness: 0.85 });
    M.aceroPintado = M.metal.clone(); M.aceroPintado.color = new THREE.Color("#5b6f86");
    M.amarillo = M.metal.clone(); M.amarillo.color = new THREE.Color("#d8a72a");
    M.fachadas = fachadas;
    M.porNombre = Object.fromEntries(fachadas.map((m) => [m.userData.nombre, m]));
    for (const m of Object.values(M)) if (m?.isMaterial) m.envMapIntensity ??= 1;
    return M;
  });
  return promesa;
}
