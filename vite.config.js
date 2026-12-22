import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve, join, relative } from "node:path";
import fs from "node:fs";

// Manifiesto de precarga: lista (en tiempo de build) los recursos del escenario, VFX y
// personajes que existen en public/, con su tamaño. La pantalla de precarga los descarga
// todos antes de la selección y avisa de los que falten.
function precarga() {
  const ID = "virtual:precarga";
  const listar = (dir) => {
    const out = [];
    const rec = (d) => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const r = join(d, f); const st = fs.statSync(r); if (st.isDirectory()) rec(r); else if (/\.(glb|ktx2|hdr|webp|png)$/i.test(f)) out.push({ url: "./" + relative("public", r).split("\\").join("/"), bytes: st.size }); } };
    rec(dir); return out;
  };
  return {
    name: "mmc-precarga",
    resolveId: (id) => (id === ID ? "\0" + ID : null),
    load(id) {
      if (id !== "\0" + ID) return null;
      const archivos = [...listar("public/escenario"), ...listar("public/vfx"), ...listar("public/modelos").filter((a) => !/-completo(\.glb$|\/)/.test(a.url))];
      return `export default ${JSON.stringify(archivos)};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), precarga()],
  base: "./", // rutas relativas: el mismo build funciona en web y empaquetado en Electron
  server: { host: "0.0.0.0" },
  build: {
    chunkSizeWarningLimit: 1600,
    target: "es2022",
    rollupOptions: {
      input: { juego: resolve(__dirname, "index.html"), visor: resolve(__dirname, "visor.html"), contactos: resolve(__dirname, "contactos.html"), studio: resolve(__dirname, "studio.html") },
      output: { manualChunks: { three: ["three"], r3f: ["@react-three/fiber", "@react-three/drei"] } },
    },
  },
});
