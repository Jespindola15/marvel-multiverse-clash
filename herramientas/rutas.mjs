// 0.10 · Rutas de los recursos de origen (portables). Sin rutas absolutas del entorno de
// desarrollo: todo es relativo a la raíz del proyecto y configurable.
//
// Orden de prioridad: variable de entorno → herramientas/rutas.json → valores por defecto.
//   MMC_FUENTES   carpeta con las fuentes de animación (por defecto ./recursos-fuente)
//   MMC_TRABAJO   carpeta de trabajo para bibliotecas intermedias (por defecto ./recursos-fuente/trabajo)
//   MMC_BLENDER   ejecutable de Python con bpy o de Blender (solo para convertir BVH → GLB)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archivo = path.join(RAIZ, "herramientas", "rutas.json");
const cfg = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, "utf8")) : {};
const abs = (p) => (path.isAbsolute(p) ? p : path.join(RAIZ, p));

export const FUENTES_DIR = abs(process.env.MMC_FUENTES ?? cfg.fuentes ?? "recursos-fuente");
export const TRABAJO_DIR = abs(process.env.MMC_TRABAJO ?? cfg.trabajo ?? path.join(FUENTES_DIR, "trabajo"));
export const RUTAS = {
  ual1: abs(cfg.ual1 ?? path.join(FUENTES_DIR, "ual/ual1/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb")),
  ual2: abs(cfg.ual2 ?? path.join(FUENTES_DIR, "ual/ual2/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb")),
  cmuGlb: abs(cfg.cmuGlb ?? path.join(FUENTES_DIR, "cmu-glb")),
  cmuBvh: abs(cfg.cmuBvh ?? path.join(FUENTES_DIR, "cmu")),
  modelos: abs(cfg.modelos ?? "assets-fuente"),
  blender: process.env.MMC_BLENDER ?? cfg.blender ?? null,
};
export const cmuGlb = (id) => path.join(RUTAS.cmuGlb, `cmu_${id}.glb`);
export const trabajo = (nombre) => { fs.mkdirSync(TRABAJO_DIR, { recursive: true }); return path.join(TRABAJO_DIR, nombre); };
