import { entradaCombo } from "../../componentes/PowerLab.jsx";
import { PERFIL_VFX } from "../vfx/biblioteca.js";
import { useFrame, useThree } from "@react-three/fiber";
import { DT } from "./constantes.js";
import { sonar } from "../audio/sonido.js";
import { eventoPoder } from "../poderes/render/eventos.js";
import { entradaVacia } from "./comandos.js";
const entradaVaciaLab = entradaVacia();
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
    J.depuracion = useHud.getState().depuracion || !!J.lab?.hitboxes;

    const pad = entrada.sondearJoystick();
    // Cámara lenta tras el K.O. (solo afecta al ritmo de pasos, no a la lógica).
    J.escalaTiempo += (1 - J.escalaTiempo) * Math.min(1, delta * 1.2);
    // `congelado`: modo foto de depuración (detiene la simulación sin abrir el menú).
    const L = J.lab;
    if (!J.pausa && !J.congelado && !(L && L.pausado)) J.acumulado += Math.min(delta, 0.1) * J.escalaTiempo * (L ? L.escala : 1);
    // Power Lab en pausa: avanza exactamente los frames pedidos.
    if (L && L.pausado && L.pasos > 0) { J.acumulado = DT; L.pasos--; }

    let pasos = 0;
    const t0 = performance.now();
    while (J.acumulado >= DT && pasos < MAX_PASOS) {
      const jugador = sim.activo(0);
      const cpu = sim.activo(1);
      J.ia.id = cpu.id;
      // `J.iaJugador` (modo demostración / pruebas: ?cpu2): la CPU controla también al jugador.
      if (J.iaJugador) J.iaJugador.id = jugador.id;
      // Power Lab: el rival puede estar quieto, moverse de lado a lado o ser la CPU.
      const entradaRival = !L || L.rival === "cpu" ? J.ia.decidir(sim) : L.rival === "movil" ? { ...entradaVaciaLab, mx: Math.sin(sim.frame / 45), mz: 0 } : entradaVaciaLab;
      let entJugador = J.iaJugador ? J.iaJugador.decidir(sim) : entrada.leer(J.cam, pad);
      if (L?.combo) entJugador = entradaCombo(J, sim, entJugador);   // 0.9: prueba de combos del laboratorio
      const entradas = { [jugador.id]: entJugador, [cpu.id]: entradaRival };
      if (L && cpu.hp < cpu.def.vida * 0.3) cpu.hp = cpu.def.vida;
      if (L) sim.reloj = 99 * 60;
      sim.escalaHitstop = useHud.getState().config?.pausaImpacto ?? 1;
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

const BOTONES_HUD = ["L", "H", "S", "A", "M", "G", "U"];
function habilidades(def) {
  return BOTONES_HUD.map((b) => {
    const a = def.ataques[def.inicio.suelo[b]];
    return a ? { boton: b, nombre: a.nombre, costo: a.costo, costoRecurso: a.costoRecurso ?? 0, cooldown: a.cooldown, descripcion: def.habilidades?.[b] ?? null } : null;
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
      recurso: l.def.recurso ? { tipo: l.def.recurso, valor: l.recurso } : null, vidaRecuperable: l.vidaRecuperable,
      efectos: { coraza: l.efectos.coraza, campo: l.efectos.campo, furiaGamma: l.efectos.furiaGamma, atrapado: l.efectos.atrapado, lento: l.efectos.lento },
      polaridad: l.def.id === "magneto" ? l.polaridad : null, volando: l.volando,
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
    J.poderes?.evento(ev, sim);
    J.escena?.evento(ev, sim);
    eventoPoder(J, ev, sim, hud, ladoDe);
    switch (ev.tipo) {
      case "impacto": {
        const colorClase = { tentaculo: "#c9d4ff", gamma: "#9dff8a", sonica: "#e8fbff", magnetica: "#d6a8ff", metal: "#e6ecf5", sismica: "#ffe2b0" }[ev.clase];
        // Paleta propia del atacante (biblioteca VFX); el impacto genérico queda como estallido de cómic sin chispas.
        const propio = J.poderes?.vfx && PERFIL_VFX[sim.luchador(ev.atacante)?.def.id];
        fx?.impacto(ev.punto, { fuerte: ev.fuerte, color: colorClase, ligero: !!propio });
        sonar(ev.fuerte ? "golpeFuerte" : ev.clase === "metal" ? "metal" : "golpe", ev.fuerte ? 1 : 0.8);
        if (ev.comboRoto) hud.avisar("COMBO ROTO", "info", 1 - ladoDe(ev.atacante));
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
        sonar("bloqueo");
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
        sonar("definitivo");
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
      // ------------------------------------------------ 0.5: mecánicas de personaje
      case "onda": {
        const gp = J.efectosPersonajes;
        if (ev.clase === "sismica" || ev.clase === "sismicaGamma") {
          fx?.polvo(ev.punto, 16, 5.5); gp?.grieta(ev.punto, ev.radioMax * 0.45);
          sonar("sismo", ev.radioMax / 8);
        } else if (ev.clase === "sonica") sonar("aplauso");
        else if (ev.clase === "simbionte") { sonar("tentaculo"); fx?.polvo(ev.punto, 8, 3); }
        else if (ev.clase === "magnetica") sonar("magnetismo");
        else if (ev.clase === "explosion") { fx?.impacto(ev.punto, { fuerte: true, color: "#ffb25a" }); sonar("golpeFuerte", 1.3); J.flash = 0.8; }
        break;
      }
      case "temblor":
        J.cam.temblor = Math.max(J.cam.temblor, 0.18 + ev.fuerza * 0.32);
        if (ev.aterrizaje) { fx?.polvo(ev.punto, 10, 3.5); sonar("sismo", ev.fuerza * 0.6); if (ev.fuerza > 0.55) J.efectosPersonajes?.grieta(ev.punto, 1.6); }
        break;
      case "armadura":
        fx?.impacto(ev.punto, { bloqueo: true, color: "#d8f0ff" });
        sonar("metal", 0.6);
        break;
      case "agarre":
        sonar("golpe", 0.6);
        hud.avisar("¡AGARRE!", "info", ladoDe(ev.atacante));
        break;
      case "lanzamiento":
        J.cam.temblor = Math.max(J.cam.temblor, 0.25);
        sonar("golpeFuerte", 1.1);
        break;
      case "saltoApuntado":
        fx?.polvo(ev.desde, 10, 3.2);
        sonar("salto", 1.2);
        break;
      case "balanceo": case "saltoPared":
        sonar("tentaculo");
        break;
      case "pared":
        fx?.polvo(ev.punto, 3, 1.2);
        break;
      case "efecto":
        if (ev.efecto === "furiaGamma") { sonar("rugido"); J.flash = 0.7; hud.avisar("FURIA GAMMA", "grande", ladoDe(ev.luchador)); }
        if (ev.efecto === "coraza") { sonar("tentaculo"); hud.avisar("CORAZA SIMBIONTE", "info", ladoDe(ev.luchador)); }
        if (ev.efecto === "campo") sonar("magnetismo");
        break;
      case "magnetismo":
        sonar(ev.modo === "derribar" ? "golpeFuerte" : "magnetismo", ev.modo === "derribar" ? 1.2 : 1);
        if (ev.modo === "pulsoRepeler" || ev.modo === "pulsoAtraer") fx?.anillo({ ...ev.punto, y: ev.punto.y + 1 }, { suelo: false, color: "#c792ff", escala: ev.radio ?? 5 });
        break;
      case "absorcion":
        fx?.impacto(ev.punto, { bloqueo: true, color: "#c792ff" });
        sonar("zumbido");
        break;
      case "caidaVacio":
        hud.avisar("¡CAÍDA AL VACÍO!", "info", ladoDe(ev.luchador));
        fx?.polvo(ev.punto, 10, 3);
        break;
      case "bordeTrepado":
        fx?.polvo(ev.punto, 4, 1.4);
        break;
      case "metalArrancado":
        fx?.impacto(ev.punto, { fuerte: true, color: "#d6a8ff" });
        sonar("metal", 1);
        break;
      case "telequinesis":
        fx?.anillo({ ...ev.punto, y: ev.punto.y + 0.4 }, { suelo: false, color: "#ffb347", escala: 3.2 });
        break;
      case "conduccion":
        fx?.impacto(ev.punto, { fuerte: false, color: "#a8dcff" });
        sonar("electrico", 0.7);
        break;
      case "objetoDestruido":
        fx?.impacto(ev.punto, { fuerte: true, color: ev.madera ? "#c08a4a" : "#d0d4da" });
        fx?.polvo(ev.punto, 10, 3);
        sonar(ev.madera ? "madera" : "rotura", 1);
        break;
      case "objetoChoca":
        if (ev.fuerza > 9) { fx?.impacto(ev.punto, { bloqueo: true, color: ev.metalico ? "#ffd9a0" : "#c9b18a" }); sonar(ev.metalico ? "metal" : "madera", Math.min(1.2, ev.fuerza / 18)); }
        break;
      case "objetoGolpeado":
        sonar("metal", 0.5);
        break;
      case "zonaMarcada":
        hud.avisar("¡ZONA MARCADA!", "aviso", ladoDe(ev.duenio));
        break;
      case "zonaImpacto":
        J.flash = 1; J.cam.temblor = 0.9;
        fx?.polvo(ev.punto, 18, 6); J.efectosPersonajes?.grieta(ev.punto, ev.radio * 0.9);
        sonar("sismo", 1.4);
        break;
      case "vueloInterrumpido":
        hud.avisar("VUELO INTERRUMPIDO", "info", 1 - ladoDe(ev.luchador));
        break;
      case "despegue":
        fx?.anillo(ev.punto, { suelo: true, color: "#c792ff", escala: 2 });
        sonar("magnetismo");
        break;
      case "sinRecurso":
        if (ladoDe(ev.luchador) === 0) hud.avisar(`${{ biomasa: "BIOMASA", furia: "FURIA", magnetismo: "MAGNETISMO" }[ev.recurso] ?? "RECURSO"} INSUFICIENTE`, "aviso", 0);
        break;
      case "cargaCompleta":
        fx?.anillo({ ...ev.punto, y: ev.punto.y + 1.6 }, { suelo: false, color: "#d6a8ff", escala: 1.6 });
        break;
      case "relevo":
        if (ev.equipo === 0) { const n = sim.luchador(ev.entra); if (n) n.lockOn = !!useHud.getState().config?.lockInicial; }
        hud.avisar(ev.forzado ? "¡RELEVO!" : "RELEVO", "info", ev.equipo);
        onRelevo?.();
        break;
    }
  }
}
