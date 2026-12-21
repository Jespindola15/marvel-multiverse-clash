import { ACCIONES_INTERFAZ, JOYSTICK } from "../../datos/controles.js";
import { BOTONES_FLANCO, entradaVacia } from "./comandos.js";

const UMBRAL_CORRER = 140;   // ms: la esquiva sale al pulsar; mantener pasa a carrera
const RAD_POR_PIXEL = 0.0024;

// Entrada de teclado + ratón (pointer lock) + joystick, con mapeo configurable.
// Produce un comando de combate por tick de simulación; las pulsaciones que caen
// entre dos ticks se acumulan (no se pierden) y la simulación las bufferiza.
export class Entrada {
  constructor({ objetivo = window, lienzo = null, config, onBloqueoPuntero } = {}) {
    this.objetivo = objetivo;
    this.lienzo = lienzo;
    this.config = config;
    this.onBloqueoPuntero = onBloqueoPuntero;
    this.activos = new Set();      // códigos pulsados (teclas y "MouseN")
    this.flancos = new Set();
    this.acciones = new Set();
    this.camara = { dx: 0, dy: 0, zoom: 0 };
    this.esquivaDesde = 0;
    this.padPrevio = [];
    this.capturando = null;        // callback de remapeo
    this.bloqueado = false;
    this.ultimoDispositivo = "teclado";
    this.reconstruirMapa();

    const pulsar = (codigo, ev) => {
      if (this.capturando) { ev?.preventDefault(); const cb = this.capturando; this.capturando = null; cb(codigo); return; }
      this.activos.add(codigo);
      for (const accion of this.mapa.get(codigo) ?? []) {
        if (accion === "esquiva") this.esquivaDesde = performance.now();
        if (ACCIONES_INTERFAZ.includes(accion)) this.acciones.add(accion);
        else this.flancos.add(accion);
      }
    };
    const soltar = (codigo) => {
      this.activos.delete(codigo);
      if ((this.mapa.get(codigo) ?? []).includes("esquiva") && !this.pulsada("esquiva")) this.esquivaDesde = 0;
    };

    this.onKeyDown = (e) => {
      if (this.mapa.has(e.code) || this.capturando || e.code === "Space" || e.code === "Tab") e.preventDefault();
      if (e.repeat) return;
      this.ultimoDispositivo = "teclado";
      if (e.code === "Escape" && !this.capturando) { this.acciones.add("escape"); return; }
      pulsar(e.code, e);
    };
    this.onKeyUp = (e) => soltar(e.code);
    this.onBlur = () => { this.activos.clear(); this.esquivaDesde = 0; };
    this.onMouseDown = (e) => {
      if (e.target !== this.lienzo && !this.capturando) return;
      e.preventDefault();
      // El primer clic sobre el lienzo solo captura el puntero (no dispara).
      if (!this.capturando && !this.bloqueado && !this.sinBloqueo) { this.pedirBloqueo(); return; }
      pulsar(`Mouse${e.button}`, e);
    };
    this.onMouseUp = (e) => {
      if (e.button === 3 || e.button === 4) e.preventDefault(); // evita navegar atrás/adelante
      soltar(`Mouse${e.button}`);
    };
    this.onMouseMove = (e) => {
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; // pico espurio al capturar el puntero
      // Sin pointer lock (p. ej. dentro de un iframe que no lo permite) el ratón
      // sobre el lienzo sigue moviendo la cámara.
      if (!this.bloqueado && !(this.sinBloqueo && e.target === this.lienzo)) return;
      this.camara.dx += e.movementX * RAD_POR_PIXEL * this.config.sensibilidadX * (this.config.invertirX ? -1 : 1);
      this.camara.dy += e.movementY * RAD_POR_PIXEL * this.config.sensibilidadY * (this.config.invertirY ? -1 : 1);
    };
    this.onWheel = (e) => { if (this.bloqueado || this.sinBloqueo) this.camara.zoom += Math.sign(e.deltaY) * 0.5; };
    this.onContext = (e) => e.preventDefault();
    this.onCambioBloqueo = () => {
      this.bloqueado = !!this.lienzo && document.pointerLockElement === this.lienzo;
      if (!this.bloqueado) { this.activos.clear(); this.esquivaDesde = 0; }
      this.onBloqueoPuntero?.(this.bloqueado);
    };

    objetivo.addEventListener("keydown", this.onKeyDown);
    objetivo.addEventListener("keyup", this.onKeyUp);
    objetivo.addEventListener("blur", this.onBlur);
    objetivo.addEventListener("mousedown", this.onMouseDown);
    objetivo.addEventListener("mouseup", this.onMouseUp);
    objetivo.addEventListener("mousemove", this.onMouseMove);
    objetivo.addEventListener("wheel", this.onWheel, { passive: true });
    objetivo.addEventListener("contextmenu", this.onContext);
    document.addEventListener("pointerlockchange", this.onCambioBloqueo);
  }

  destruir() {
    const o = this.objetivo;
    o.removeEventListener("keydown", this.onKeyDown);
    o.removeEventListener("keyup", this.onKeyUp);
    o.removeEventListener("blur", this.onBlur);
    o.removeEventListener("mousedown", this.onMouseDown);
    o.removeEventListener("mouseup", this.onMouseUp);
    o.removeEventListener("mousemove", this.onMouseMove);
    o.removeEventListener("wheel", this.onWheel);
    o.removeEventListener("contextmenu", this.onContext);
    document.removeEventListener("pointerlockchange", this.onCambioBloqueo);
  }

  reconstruirMapa() {
    this.mapa = new Map();
    for (const [accion, codigos] of Object.entries(this.config.teclas)) {
      for (const c of codigos) this.mapa.set(c, [...(this.mapa.get(c) ?? []), accion]);
    }
  }

  setConfig(config) { this.config = config; this.reconstruirMapa(); }
  capturar(cb) { this.capturando = cb; }
  cancelarCaptura() { this.capturando = null; }

  pedirBloqueo() {
    const l = this.lienzo;
    const sinSoporte = () => { this.sinBloqueo = true; this.onBloqueoPuntero?.(false, true); };
    if (!l?.requestPointerLock) return sinSoporte();
    const plan = () => { try { const r = l.requestPointerLock(); r?.catch?.(sinSoporte); } catch { sinSoporte(); } };
    try {
      const r = l.requestPointerLock({ unadjustedMovement: true });
      r?.catch?.(plan);
    } catch { plan(); }
    // Algunos iframes ignoran la petición sin error: si no se bloqueó en 600 ms, modo libre.
    setTimeout(() => { if (!this.bloqueado) sinSoporte(); }, 600);
  }
  liberarBloqueo() { if (document.pointerLockElement) document.exitPointerLock(); }

  pulsada(accion) { return (this.config.teclas[accion] ?? []).some((c) => this.activos.has(c)); }

  sondearJoystick() {
    const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = [...pads].find((p) => p && p.connected);
    if (!pad) return null;
    const b = JOYSTICK.botones;
    const actual = pad.buttons.map((x) => x.pressed || x.value > 0.5);
    actual.forEach((p, i) => {
      if (p && !this.padPrevio[i]) {
        this.ultimoDispositivo = "joystick";
        const accion = Object.keys(b).find((k) => b[k] === i);
        if (accion === "pausa" || accion?.startsWith("asistencia")) this.acciones.add(accion);
        else if (accion === "descender") { /* mantenido */ }
        else if (accion) {
          if (accion === "esquiva") this.padEsquivaDesde = performance.now();
          this.flancos.add(accion);
        }
      }
      if (!p && this.padPrevio[i] && i === b.esquiva) this.padEsquivaDesde = 0;
    });
    this.padPrevio = actual;
    const zm = JOYSTICK.zonaMuerta;
    const eje = (i) => { const v = pad.axes[i] ?? 0; return Math.abs(v) < zm ? 0 : v; };
    this.camara.dx += eje(JOYSTICK.ejes.cx) * 0.05 * this.config.sensibilidadX * (this.config.invertirX ? -1 : 1);
    this.camara.dy += eje(JOYSTICK.ejes.cy) * 0.035 * this.config.sensibilidadY * (this.config.invertirY ? -1 : 1);
    return {
      x: eje(JOYSTICK.ejes.mx), y: -eje(JOYSTICK.ejes.my),
      bloqueo: actual[b.bloqueo], salto: actual[b.salto], descender: actual[b.descender], pesado: actual[b.H],
      correr: actual[b.esquiva] && this.padEsquivaDesde && performance.now() - this.padEsquivaDesde >= UMBRAL_CORRER,
    };
  }

  consumirAcciones() { const a = [...this.acciones]; this.acciones.clear(); return a; }

  consumirCamara() {
    const c = { ...this.camara };
    this.camara.dx = 0; this.camara.dy = 0; this.camara.zoom = 0;
    return c;
  }

  // Comando del tick. `cam.yaw`: orientación de la cámara; `cam.apunte`: vector de la mira.
  leer(cam, pad = null) {
    const e = entradaVacia();
    let x = (this.pulsada("derecha") ? 1 : 0) - (this.pulsada("izquierda") ? 1 : 0);
    let y = (this.pulsada("arriba") ? 1 : 0) - (this.pulsada("abajo") ? 1 : 0);
    if (pad && (pad.x || pad.y)) { x = pad.x; y = pad.y; }
    const mag = Math.hypot(x, y);
    if (mag > 1) { x /= mag; y /= mag; }
    // Movimiento relativo a la cámara: adelante = (sin, cos), derecha = (-cos, sin).
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    e.mx = s * y - c * x;
    e.mz = c * y + s * x;
    if (cam.apunte) { e.ax = cam.apunte.x; e.ay = cam.apunte.y; e.az = cam.apunte.z; }
    for (const f of this.flancos) if (BOTONES_FLANCO.includes(f)) e[f] = true;
    this.flancos.clear();
    e.bloqueo = this.pulsada("bloqueo") || !!pad?.bloqueo;
    e.saltoMantener = this.pulsada("salto") || !!pad?.salto;
    e.descender = this.pulsada("descender") || !!pad?.descender;
    e.pesadoMantener = this.pulsada("H") || !!pad?.pesado;
    e.correr = (this.esquivaDesde && performance.now() - this.esquivaDesde >= UMBRAL_CORRER) || !!pad?.correr;
    return e;
  }
}
