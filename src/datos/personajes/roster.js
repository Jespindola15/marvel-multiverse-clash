import spiderman from "./spiderman.js";
import ironman from "./ironman.js";
import venom from "./venom.js";

// Roster completo. Solo los personajes con `jugable: true` tienen frame data;
// el resto ocupa su lugar en equipos/HUD hasta la Fase 3.
const pendiente = (id, nombre, arquetipo) => ({ id, nombre, arquetipo, jugable: false });

export const ROSTER = {
  spiderman,
  ironman,
  venom,
  hulk: pendiente("hulk", "HULK", "Pesado · armadura"),
  thor: pendiente("thor", "THOR", "Vuelo · rayo"),
  capitan: pendiente("capitan", "CAPTAIN AMERICA", "Escudo · contraataques"),
  wolverine: pendiente("wolverine", "WOLVERINE", "Rushdown · regeneración"),
  strange: pendiente("strange", "DOCTOR STRANGE", "Portales · control"),
  thanos: pendiente("thanos", "THANOS", "Jefe · gemas"),
};

export const personaje = (id) => {
  const p = ROSTER[id];
  if (!p) throw new Error(`Personaje desconocido: ${id}`);
  return p;
};
