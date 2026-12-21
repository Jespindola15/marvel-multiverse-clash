import { Simulacion } from "../src/juego/motor/Simulacion.js";
import { entradaVacia } from "../src/juego/motor/comandos.js";
import { AZOTEA_NY } from "../src/datos/escenarios.js";

export const A = "0:0";
export const B = "1:0";

export function crearSim({ a = "spiderman", b = "ironman", distancia = 1.2, semilla = 7, intro = false } = {}) {
  const escenario = { ...AZOTEA_NY, aparicion: [{ x: 0, y: 0, z: -distancia / 2 }, { x: 0, y: 0, z: distancia / 2 }] };
  return new Simulacion({
    escenario, semilla, saltarIntro: !intro,
    equipos: [
      { nombre: "A", miembros: [a, "thor", "wolverine", "deadpool"] },
      { nombre: "B", miembros: [b, "daredevil", "doctor_strange", "ultron"] },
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
