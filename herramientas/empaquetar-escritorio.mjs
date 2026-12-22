// 0.10 · Empaqueta la versión de escritorio (Electron) para Windows x64 (o la plataforma
// indicada). Uso: npm run build && node herramientas/empaquetar-escritorio.mjs [win32|linux] [salida]
// Requiere @electron/packager y electron (devDependencies o `npx`). No necesita Wine:
// no se reescriben los metadatos del .exe (icono/versión) desde Linux.
import fs from "node:fs";
import path from "node:path";
import { RAIZ } from "./rutas.mjs";
const { packager } = await import("@electron/packager");
const [plataforma = "win32", salida = path.join(RAIZ, "dist-escritorio")] = process.argv.slice(2);
const etapa = path.join(salida, "_etapa");
fs.rmSync(etapa, { recursive: true, force: true });
fs.mkdirSync(etapa, { recursive: true });
fs.copyFileSync(path.join(RAIZ, "escritorio/main.cjs"), path.join(etapa, "main.cjs"));
fs.copyFileSync(path.join(RAIZ, "escritorio/package.json"), path.join(etapa, "package.json"));
fs.cpSync(path.join(RAIZ, "dist"), path.join(etapa, "dist"), { recursive: true });
// El Animation Studio no viaja en el ejecutable (bibliotecas completas solo para desarrollo).
fs.rmSync(path.join(etapa, "dist/modelos/roster-completo"), { recursive: true, force: true });
for (const f of fs.readdirSync(path.join(etapa, "dist/modelos"))) if (/-completo\.glb$/.test(f)) fs.rmSync(path.join(etapa, "dist/modelos", f));
const rutas = await packager({ dir: etapa, out: salida, platform: plataforma, arch: "x64", overwrite: true, asar: false, prune: false, name: "MarvelMultiverseClash", electronVersion: process.env.ELECTRON_VERSION ?? "33.4.11" });
fs.rmSync(etapa, { recursive: true, force: true });
for (const r of rutas) fs.copyFileSync(path.join(RAIZ, "escritorio/LEEME-WINDOWS.txt"), path.join(r, "LEEME-WINDOWS.txt"));
console.log("listo:", rutas.join(", "));
