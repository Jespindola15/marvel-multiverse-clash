import { create } from "zustand";
import { cargarConfiguracion } from "../juego/motor/configuracion.js";

// Estado de INTERFAZ únicamente. La lógica del combate vive en la simulación;
// el bucle publica aquí instantáneas a ~20 Hz y avisos puntuales.
let sigAviso = 1;
const URLP = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();

export const useHud = create((set) => ({
  fase: "intro",
  tFase: 0,
  ganador: null,
  equipos: [],
  luchadores: [],
  cinematica: null,
  combo: null,          // { lado, hits, dano, hasta }
  avisos: [],           // { id, texto, tipo, lado }
  pausa: false,
  ayuda: false,
  depuracion: false,
  dificultad: "normal",
  pantalla: "seleccion",     // "seleccion" | "combate"
  jugador: URLP.get("jugador") ?? "venom",
  rival: URLP.get("rival") ?? "hulk",
  config: cargarConfiguracion(), // se inicializa fuera del render; persistida en localStorage
  punteroBloqueado: false,
  rendimiento: { fps: 0, msSim: 0, llamadas: 0 },
  reloj: 0,
  benchmark: null,
  ronda: 1,

  publicar: (instantanea) => set(instantanea),
  avisar: (texto, tipo = "info", lado = null) => {
    const id = sigAviso++;
    set((s) => ({ avisos: [...s.avisos.slice(-3), { id, texto, tipo, lado }] }));
    setTimeout(() => set((s) => ({ avisos: s.avisos.filter((a) => a.id !== id) })), tipo === "grande" ? 1200 : 750);
  },
  setCombo: (combo) => set({ combo }),
  alternar: (clave) => set((s) => ({ [clave]: !s[clave] })),
  set: (parcial) => set(parcial),
}));
