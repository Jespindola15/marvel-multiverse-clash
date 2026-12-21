import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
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
