import spiderman from "./spiderman.js";
import ironman from "./ironman.js";
import venom from "./venom.js";
import hulk from "./hulk.js";
import magneto from "./magneto.js";

// Roster completo. Solo los personajes con `jugable: true` tienen frame data;
// el resto ocupa su lugar en equipos/HUD hasta la Fase 3.
const pendiente = (id, nombre, arquetipo) => ({ id, nombre, arquetipo, jugable: false, biblioteca: `./modelos/roster/${id}.glb` });

export const ROSTER = {
  spiderman,
  ironman,
  venom,
  hulk,
  magneto,
  // Los diez restantes ya tienen biblioteca de animación preparada (pipeline 0.5);
  // su kit jugable llega en las etapas siguientes.
  thor: pendiente("thor", "THOR", "Vuelo · rayo"),
  human_torch: pendiente("human_torch", "HUMAN TORCH", "Vuelo · fuego"),
  black_panther: pendiente("black_panther", "BLACK PANTHER", "Acrobacia · garras"),
  wolverine: pendiente("wolverine", "WOLVERINE", "Rushdown · regeneración"),
  doctor_strange: pendiente("doctor_strange", "DOCTOR STRANGE", "Portales · control"),
  deadpool: pendiente("deadpool", "DEADPOOL", "Armas · caos"),
  daredevil: pendiente("daredevil", "DAREDEVIL", "Artes marciales · bastones"),
  ultron: pendiente("ultron", "ULTRON", "Vuelo · drones"),
};

export const personaje = (id) => {
  const p = ROSTER[id];
  if (!p) throw new Error(`Personaje desconocido: ${id}`);
  return p;
};
