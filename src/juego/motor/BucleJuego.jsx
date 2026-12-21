import { useFrame, useThree } from "@react-three/fiber";
import { DT } from "./constantes.js";
import { useHud } from "../../store/gameStore.js";

const MAX_PASOS = 5; // evita la espiral de la muerte si el navegador se atasca

// Bucle de paso fijo: acumula tiempo real y avanza la simulación a 60 Hz,
// independiente de la tasa de refresco. Drena eventos hacia efectos y HUD.
export function BucleJuego({ juego, onRelevo }) {
  const { gl } = useThree();
  useFrame((_, delta) => {
    const J = juego.current;
    const { sim, entrada } = J;
    if (!sim) return;
    const hud = useHud.getState();

    for (const accion of entrada.consumirAcciones()) {
      if ((accion === "pausa" || accion === "escape") && sim.fase !== "fin") {
        if (useHud.getState().pausa) J.reanudar?.(); else { hud.set({ pausa: true }); entrada.liberarBloqueo(); }
      }
      if (accion === "ayuda") hud.alternar("ayuda");
      if (accion === "depuracion") hud.alternar("depuracion");
      if (accion === "hombro") J.cam.hombro *= -1;
      if (accion.startsWith("relevo") && sim.fase === "combate") {
        if (!sim.solicitarRelevo(0, Number(accion.slice(6)) - 1)) hud.avisar("RELEVO NO DISPONIBLE", "aviso", 0);
      }
      if (accion.startsWith("asistencia") && sim.fase === "combate") {
        if (!sim.llamarAsistencia(0, Number(accion.slice(10)) - 1)) hud.avisar("ASISTENCIA NO DISPONIBLE", "aviso", 0);
      }
    }
    J.pausa = useHud.getState().pausa;
    J.depuracion = useHud.getState().depuracion;

    const pad = entrada.sondearJoystick();
    // Cámara lenta tras el K.O. (solo afecta al ritmo de pasos, no a la lógica).
    J.escalaTiempo += (1 - J.escalaTiempo) * Math.min(1, delta * 1.2);
    // `congelado`: modo foto de depuración (detiene la simulación sin abrir el menú).
    if (!J.pausa && !J.congelado) J.acumulado += Math.min(delta, 0.1) * J.escalaTiempo;

    let pasos = 0;
    const t0 = performance.now();
    while (J.acumulado >= DT && pasos < MAX_PASOS) {
      const jugador = sim.activo(0);
      const cpu = sim.activo(1);
      J.ia.id = cpu.id;
      const entradas = { [jugador.id]: entrada.leer(J.cam, pad), [cpu.id]: J.ia.decidir(sim) };
      sim.paso(entradas);
      procesarEventos(J, sim.drenarEventos(), onRelevo);
      J.acumulado -= DT;
      pasos++;
    }
    if (pasos === MAX_PASOS) J.acumulado = 0;
    J.alpha = J.acumulado / DT;
    J.msSim = J.msSim * 0.9 + (performance.now() - t0) * 0.1;

    // Capa de cómic (DOM): flash de impact frame y líneas de velocidad.
    J.flash = Math.max(0, J.flash - delta * 9);
    const yo = sim.activo(0);
    const veloz = ["correr", "esquiva", "dashAereo", "vuelo"].includes(yo?.estado) ? 1 : 0;
    J.lineas += (veloz - J.lineas) * Math.min(1, delta * 10);
    if (J.dom.flash) J.dom.flash.style.opacity = J.flash > 0.5 ? 1 : 0;
    if (J.dom.lineas) J.dom.lineas.style.opacity = (J.lineas * 0.55).toFixed(3);

    // Benchmark (Pausa → Medir rendimiento): 10 s de juego real con la escena completa.
    if (J.benchmark) {
      const B = J.benchmark;
      B.muestras.push(delta * 1000);
      B.llamadas = Math.max(B.llamadas, gl.info.render.calls);
      B.triangulos = Math.max(B.triangulos, gl.info.render.triangles);
      if (performance.now() - B.inicio > 10000) {
        const m = [...B.muestras].sort((a, b) => a - b);
        const prom = m.reduce((t, x) => t + x, 0) / m.length;
        const p99 = m[Math.floor(m.length * 0.99)];
        const res = {
          fps: +(1000 / prom).toFixed(1), fpsBajo1: +(1000 / p99).toFixed(1), msPromedio: +prom.toFixed(2), msP99: +p99.toFixed(2),
          cuadros: m.length, llamadas: B.llamadas, triangulos: B.triangulos,
          resolucion: `${gl.domElement.width}×${gl.domElement.height}`, pixelRatio: +gl.getPixelRatio().toFixed(2),
          texturasGPU: gl.info.memory.textures, geometrias: gl.info.memory.geometries,
          memoriaJS: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + " MB" : "n/d",
          gpu: (() => { const c = gl.getContext(); const e = c.getExtension("WEBGL_debug_renderer_info"); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : "n/d"; })(),
        };
        J.benchmark = null;
        useHud.getState().set({ benchmark: res });
        console.info("[benchmark]", res);
      }
    }

    // Instantánea para el HUD a ~20 Hz.
    J.tPublicar += delta;
    if (J.tPublicar > 0.05) {
      J.tPublicar = 0;
      J.fps = J.fps * 0.8 + (1 / Math.max(delta, 1e-3)) * 0.2;
      J.msFrame = delta * 1000;
      publicar(J, sim, gl);
    }
  }, -1);
  return null;
}

const BOTONES_HUD = ["L", "H", "S", "A", "M", "U"];
function habilidades(def) {
  return BOTONES_HUD.map((b) => {
    const a = def.ataques[def.inicio.suelo[b]];
    return a ? { boton: b, nombre: a.nombre, costo: a.costo, cooldown: a.cooldown } : null;
  }).filter(Boolean);
}

function publicar(J, sim, gl) {
  const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
  useHud.getState().publicar({
    fase: sim.fase, tFase: sim.tFase, ganador: sim.ganador, reloj: sim.reloj, ronda: sim.ronda,
    cinematica: sim.cinematica ? sim.luchador(sim.cinematica.luchador)?.ataque?.nombre ?? null : null,
    equipos: sim.equipos.map((eq) => {
      const reservas = sim.reservasDisponibles(eq.indice);
      return {
        nombre: eq.nombre,
        miembros: eq.miembros.map((m, i) => ({
          nombre: m.nombre, hp: m.hp, vidaMax: m.vidaMax, jugable: m.jugable, activo: eq.activos.includes(i),
          enfriamientoAsistencia: m.cooldownAsistencia, asistencia: reservas.indexOf(i),
        })),
      };
    }),
    luchadores: sim.luchadores.filter((l) => !l.esAsistencia).map((l) => ({
      id: l.id, equipo: l.equipo, defId: l.def.id, nombre: l.def.nombre, arquetipo: l.def.arquetipo,
      hp: l.hp, vidaMax: l.def.vida, energia: l.energia, guardia: l.guardia,
      estado: l.estado, f: l.f, lockOn: l.lockOn, enfriamiento: { ...l.enfriamiento },
      combustible: l.combustible, combustibleMax: l.def.movilidad.vuelo?.combustible ?? 0,
      habilidades: habilidades(l.def),
      ataque: l.ataque ? { id: l.ataque.id, nombre: l.ataque.nombre, startup: l.ataque.startup, activo: l.ataque.finActivo - l.ataque.startup, recovery: l.ataque.recovery, duracion: l.ataque.duracion } : null,
      estadisticas: { ...l.estadisticas },
    })),
    intencionIA: J.ia.intencion,
    punteroBloqueado: J.entrada.bloqueado || !!J.entrada.sinBloqueo,
    rendimiento: { fps: Math.round(J.fps), msSim: J.msSim, msFrame: J.msFrame, llamadas: gl.info.render.calls, triangulos: gl.info.render.triangles, geometrias: gl.info.memory.geometries, texturas: gl.info.memory.textures, memoriaMB: mem },
  });
}

function procesarEventos(J, eventos, onRelevo) {
  const hud = useHud.getState();
  const fx = J.efectos;
  const sim = J.sim;
  const ladoDe = (id) => sim.luchador(id)?.equipo ?? 0;
  for (const ev of eventos) {
    switch (ev.tipo) {
      case "impacto": {
        fx?.impacto(ev.punto, { fuerte: ev.fuerte });
        J.cam.temblor = Math.max(J.cam.temblor, ev.fuerte ? 0.32 : 0.1);
        if (ev.fuerte) J.flash = 1;
        const lado = ladoDe(ev.atacante);
        if (ev.counter) hud.avisar("COUNTER", "counter", lado);
        if (ev.lanza) hud.avisar("¡LANZADOR!", "info", lado);
        if (ev.agarre) hud.avisar("AGARRE", "info", lado);
        const v = sim.luchador(ev.victima);
        hud.setCombo({ lado, hits: ev.combo, dano: v?.danoCombo ?? ev.dano, hasta: performance.now() + 1400 });
        break;
      }
      case "bloqueo":
        fx?.impacto(ev.punto, { bloqueo: true });
        J.cam.temblor = Math.max(J.cam.temblor, 0.05);
        break;
      case "parry":
        fx?.impacto(ev.punto, { parry: true });
        J.flash = 1;
        J.cam.temblor = 0.25;
        hud.avisar("¡CONTRAATAQUE!", "parry", ladoDe(ev.victima));
        break;
      case "guardBreak":
        fx?.impacto(ev.punto, { fuerte: true });
        hud.avisar("GUARD BREAK", "counter", 1 - ladoDe(ev.victima));
        break;
      case "definitivo":
        J.flash = 1;
        hud.avisar(ev.nombre.toUpperCase(), "grande", ladoDe(ev.luchador));
        break;
      case "ko":
        J.flash = 1;
        J.escalaTiempo = 0.25;
        J.cam.temblor = 0.5;
        hud.avisar("K.O.", "grande");
        break;
      case "asistencia":
        hud.avisar(ev.nombre, "asistencia", ev.equipo);
        onRelevo?.();
        break;
      case "asistenciaFin":
        onRelevo?.();
        break;
      case "enEnfriamiento":
        break;
      case "inicio":
        hud.avisar("¡A PELEAR!", "grande");
        break;
      case "salto": case "esquiva":
        fx?.polvo(ev.punto, 5, 2.2);
        break;
      case "dobleSalto": case "dashAereo":
        fx?.anillo({ ...ev.punto, y: ev.punto.y + 0.6 }, { suelo: false, color: "#cfe3ff", escala: 1.4 });
        break;
      case "aterrizaje":
        fx?.polvo(ev.punto, 6, 2.6);
        break;
      case "caida":
        fx?.polvo(ev.punto, 12, 3.6);
        fx?.anillo(ev.punto, { suelo: true, color: "#e8e0d0", escala: 2.6 });
        J.cam.temblor = Math.max(J.cam.temblor, 0.18);
        break;
      case "proyectilFin": case "choqueProyectiles":
        fx?.impacto(ev.punto, { bloqueo: true });
        break;
      case "sinEnergia":
        if (ladoDe(ev.luchador) === 0) hud.avisar("ENERGÍA INSUFICIENTE", "aviso", 0);
        break;
      case "relevo":
        if (ev.equipo === 0) { const n = sim.luchador(ev.entra); if (n) n.lockOn = !!useHud.getState().config?.lockInicial; }
        hud.avisar(ev.forzado ? "¡RELEVO!" : "RELEVO", "info", ev.equipo);
        onRelevo?.();
        break;
    }
  }
}
