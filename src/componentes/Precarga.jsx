import { useEffect, useState } from "react";
import MANIFIESTO from "virtual:precarga";
import { ROSTER } from "../datos/personajes/roster.js";
import "../estilos/precarga.css";

// Precarga 0.6: antes de la selección se descargan todos los recursos del juego
// (13 personajes, escenario, ciudad, VFX). Quedan en la caché HTTP del navegador: la
// selección y el combate los leen localmente (revalidación 304), sin esperas ni modelos a
// medio cargar. No se usa THREE.Cache: devolver archivos al instante dentro de un render de
// React dispara actualizaciones anidadas del progreso de drei.
// Si falta un archivo (p. ej. un despliegue sin public/modelos/roster) se informa
// con su ruta en vez de mostrar cápsulas grises.

const WEB = import.meta.env?.VITE_FORMATO_RECURSOS === "web";
const urlsPersonajes = [...new Set(Object.values(ROSTER).filter((d) => d.jugable && !d.oculto).map((d) => d.modelo?.url).filter(Boolean))];

// 0.10 · Carga diferida opcional (?precarga=minima o Opciones): solo escenario y VFX antes
// del menú; cada personaje se descarga al elegirlo (el combate espera a sus dos modelos).
// Por defecto se mantiene la precarga completa pedida en la 0.6.
const MINIMA = typeof location !== "undefined" && (new URLSearchParams(location.search).get("precarga") === "minima" || (() => { try { return JSON.parse(localStorage.getItem("mmc.config") ?? "{}").precargaMinima; } catch { return false; } })());
function lista() {
  const m = new Map();
  for (const a of MANIFIESTO) {
    if (WEB && /\.(ktx2|hdr)$/i.test(a.url)) continue;
    if (MINIMA && a.url.includes("/modelos/")) continue;
    m.set(a.url, a.bytes);
  }
  if (!MINIMA) for (const u of urlsPersonajes) if (!m.has(u)) m.set(u, 0); // falta en el build: se intentará y se informará
  return [...m.entries()].map(([url, bytes]) => ({ url, bytes }));
}

let promesa = null;
export function precargar(progreso) {
  if (promesa) return promesa;
  const archivos = lista();
  const total = archivos.reduce((s, a) => s + (a.bytes || 2e6), 0);
  let hechos = 0, cargados = 0;
  const faltan = [];
  const uno = async (a) => {
    try {
      const r = await fetch(a.url, { cache: "force-cache" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const tipo = r.headers.get("content-type") ?? "";
      if (tipo.includes("text/html")) throw new Error("no encontrado"); // fallback SPA del hosting
      const lector = r.body.getReader();
      let n = 0;
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        n += value.length; cargados += value.length;
        progreso?.({ cargados, total, hechos, cantidad: archivos.length, actual: a.url });
      }
    } catch (e) {
      faltan.push({ url: a.url, motivo: e.message });
    }
    hechos++;
    progreso?.({ cargados, total, hechos, cantidad: archivos.length, actual: a.url });
  };
  promesa = (async () => {
    const cola = [...archivos];
    await Promise.all(Array.from({ length: 4 }, async () => { while (cola.length) await uno(cola.shift()); }));
    return { faltan, total: cargados };
  })();
  return promesa;
}

export function Precarga({ children }) {
  const [p, setP] = useState({ cargados: 0, total: 1, hechos: 0, cantidad: 1, actual: "" });
  const [fin, setFin] = useState(null);
  const [seguir, setSeguir] = useState(false);
  useEffect(() => {
    let vivo = true;
    let ultimo = 0;
    precargar((x) => { const t = performance.now(); if (vivo && (t - ultimo > 80 || x.hechos === x.cantidad)) { ultimo = t; setP({ ...x }); } }).then((r) => vivo && setFin(r));
    return () => { vivo = false; };
  }, []);
  if (fin && (fin.faltan.length === 0 || seguir)) return children;
  const pct = Math.min(100, Math.round((p.cargados / Math.max(1, p.total)) * 100));
  const mb = (b) => (b / 1e6).toFixed(0);
  return (
    <div className="precarga">
      <h1>MARVEL MULTIVERSE CLASH <small>0.6</small></h1>
      {!fin && <>
        <div className="barra"><b style={{ width: `${pct}%` }} /></div>
        <p>CARGANDO TODO EL JUEGO · {pct}% · {mb(p.cargados)} / {mb(p.total)} MB · {p.hechos}/{p.cantidad} archivos</p>
        <small>{p.actual.replace("./", "")}</small>
      </>}
      {fin && fin.faltan.length > 0 && (
        <div className="faltan">
          <p><b>Faltan {fin.faltan.length} archivo(s).</b> Esos personajes o piezas se verán como cápsulas grises.</p>
          <ul>{fin.faltan.slice(0, 16).map((f) => <li key={f.url}><code>public/{f.url.replace("./", "")}</code> — {f.motivo}</li>)}</ul>
          {fin.faltan.some((f) => f.url.includes("modelos/roster/")) && (
            <p className="nota">Los modelos de <code>public/modelos/roster/</code> no están en el repositorio (.gitignore): son modelos de prueba internos y no se publican. En un despliegue web (Netlify) no existen; el juego completo se prueba en local con <code>npm run dev</code>.</p>
          )}
          <button onClick={() => setSeguir(true)}>CONTINUAR IGUAL</button>
        </div>
      )}
    </div>
  );
}
