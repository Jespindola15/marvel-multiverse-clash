import { personaje } from "../../datos/personajes/roster.js";

// Un equipo tiene 4 miembros: 1 activo en arena + 3 en reserva (asistencias).
// La simulación solo instancia luchadores para los miembros en pantalla, pero
// el modelo de datos ya admite varios activos a la vez (combate simultáneo futuro).
export function crearEquipo(indice, miembros, nombre) {
  if (miembros.length !== 4) throw new Error("Un equipo necesita exactamente 4 miembros");
  return {
    indice,
    nombre,
    miembros: miembros.map((id) => {
      const def = personaje(id);
      return {
        personaje: id,
        nombre: def.nombre,
        jugable: !!def.jugable,
        hp: def.jugable ? def.vida : 0,
        vidaMax: def.vida ?? 1000,
        enArena: false,
        // Reservado para Fase 4: cooldown de asistencia, tipo (ofensiva/defensiva), sinergias.
        cooldownAsistencia: 0,
      };
    }),
    activos: [0],          // índices de miembros en arena
    energiaEquipo: 0,      // el medidor de energía es compartido por el equipo
  };
}

export const miembroActivo = (equipo) => equipo.miembros[equipo.activos[0]];

export function puedeRelevar(equipo, slot) {
  const m = equipo.miembros[slot];
  return !!m && m.jugable && m.hp > 0 && !equipo.activos.includes(slot);
}

export function quedanMiembros(equipo) {
  return equipo.miembros.some((m) => m.jugable && m.hp > 0);
}
