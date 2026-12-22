// 0.10 · Versión de escritorio (Electron). Sirve el build web (dist/) con un protocolo
// propio app:// —fetch de archivos locales, GLB, KTX2 y HDR funcionan igual que en la web—
// en una ventana a pantalla completa con aceleración por GPU.
//   F11: pantalla completa · F12: herramientas · Ctrl+R: recargar
//   --ventana            arrancar en ventana (1600×900)
//   --resolucion=WxH     tamaño de ventana
//   --prueba-humo=N      abre, espera N s, guarda captura y registro en userData y cierra (QA)
const { app, BrowserWindow, protocol, net, Menu, globalShortcut } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");

const DIST = app.isPackaged ? path.join(process.resourcesPath, "app", "dist") : path.join(__dirname, "..", "dist");
const args = process.argv.slice(1);
const arg = (n) => args.find((a) => a.startsWith(`--${n}`))?.split("=")[1];

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("force_high_performance_gpu");   // portátiles con gráfica dedicada (RTX 3050)

function crear() {
  const [w, h] = (arg("resolucion") ?? "1600x900").split("x").map(Number);
  const ventana = new BrowserWindow({
    width: w, height: h, fullscreen: !args.includes("--ventana") && !arg("prueba-humo"), backgroundColor: "#0b0e14", show: false,
    title: "Marvel Multiverse Clash", autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  ventana.once("ready-to-show", () => ventana.show());
  ventana.loadURL("app://juego/index.html");
  const log = [];
  ventana.webContents.on("console-message", (_e, nivel, mensaje) => log.push(`[${nivel}] ${mensaje}`));
  ventana.webContents.on("render-process-gone", (_e, d) => log.push(`[render-process-gone] ${JSON.stringify(d)}`));
  globalShortcut.register("F11", () => ventana.setFullScreen(!ventana.isFullScreen()));
  globalShortcut.register("F12", () => ventana.webContents.toggleDevTools());
  const humo = +(arg("prueba-humo") ?? 0);
  if (humo) setTimeout(async () => {
    const dir = app.getPath("userData");
    const img = await ventana.webContents.capturePage();
    fs.writeFileSync(path.join(dir, "prueba-humo.png"), img.toPNG());
    const gpu = await app.getGPUInfo("basic").catch(() => ({}));
    fs.writeFileSync(path.join(dir, "prueba-humo.txt"), [`gpu: ${JSON.stringify(gpu.gpuDevice ?? gpu)}`, ...log].join("\n"));
    console.log("prueba-humo:", dir);
    app.quit();
  }, humo * 1000);
}

app.whenReady().then(() => {
  protocol.handle("app", (req) => {
    const u = new URL(req.url);
    const archivo = path.normalize(path.join(DIST, decodeURIComponent(u.pathname)));
    if (!archivo.startsWith(DIST)) return new Response("prohibido", { status: 403 });
    return net.fetch(pathToFileURL(archivo).toString());
  });
  crear();
});
app.on("window-all-closed", () => app.quit());
