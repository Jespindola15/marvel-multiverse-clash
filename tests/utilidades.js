import { Simulacion } from "../src/juego/motor/Simulacion.js";
import { entradaVacia } from "../src/juego/motor/comandos.js";
import { AZOTEA_NY, ESCENARIO_PRINCIPAL } from "../src/datos/escenarios.js";

export const A = "0:0";
export const B = "1:0";

// Por defecto 1 contra 1: el resto de las plazas son "relleno" (no jugable, sin relevos).
const R = ["relleno", "relleno", "relleno"];
export function crearSim({ a = "spiderman_proto", b = "ironman_proto", distancia = 1.2, semilla = 7, intro = false, resto = [R, R], escenario: esc = process.env.ESC_TEST === "0.10" ? AZOTEA_NY : ESCENARIO_PRINCIPAL } = {}) {
  const escenario = { ...esc, aparicion: [{ x: 0, y: 0, z: -distancia / 2 }, { x: 0, y: 0, z: distancia / 2 }] };
  return new Simulacion({
    escenario, semilla, saltarIntro: !intro,
    equipos: [
      { nombre: "A", miembros: [a, ...resto[0]] },
      { nombre: "B", miembros: [b, ...resto[1]] },
    ],
  });
}

export const ent = (props = {}) => ({ ...entradaVacia(), ...props });

// Avanza n frames; `fn(frame)` devuelve {[id]: entrada}.
export function avanzar(sim, n, fn = () => ({})) {
  const eventos = [];
  for (let i = 0; i < n; i++) {
    sim.paso(fn(i));
    eventos.push(...sim.drenarEventos());
  }
  return eventos;
}
