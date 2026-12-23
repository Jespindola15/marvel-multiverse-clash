import { aplicarRitmo, ajustarImpactos } from "./utilidades.js";
import { aplicarBalance } from "./balance.js";
import { socketEnTiempo, socketLocal } from "../../juego/poderes/sockets.js";
import spiderman from "./spiderman.js";
import ironman from "./ironman.js";
import venom from "./venom.js";
import hulk from "./hulk.js";
import magneto from "./magneto.js";
import thor from "./thor.js";
import human_torch from "./humantorch.js";
import black_panther from "./blackpanther.js";
import wolverine from "./wolverine.js";
import doctor_strange from "./doctorstrange.js";
import deadpool from "./deadpool.js";
import daredevil from "./daredevil.js";
import ultron from "./ultron.js";
// Prototipos 0.3 (rig procedural): solo para las pruebas de mecánicas del motor.
import spiderman_proto from "./pruebas/spidermanProto.js";
import ironman_proto from "./pruebas/ironmanProto.js";
import relleno from "./pruebas/relleno.js";

// Roster completo 0.6: los 13 personajes son jugables, cada uno con su kit de poderes.
export const ROSTER = {
  venom, hulk, magneto,
  spiderman, ironman, thor, human_torch, black_panther,
  wolverine, doctor_strange, deadpool, daredevil, ultron,
  spiderman_proto, ironman_proto, relleno,
};

// Ritmo artístico de los golpes (anticipación / impacto / retención / recuperación).
// Antes, el impacto de cada golpe anclado a un hueso se mueve a su máxima extensión.
export const AVISOS_IMPACTO = [];
// 0.11: movilidad vertical de los ágiles (salto de pared: rebote contra muros y edificios).
for (const id of ["wolverine", "black_panther", "daredevil", "deadpool"]) if (ROSTER[id]) ROSTER[id].movilidad.saltoPared = true;

// 0.10: contraataques y ataques en carrera sin continuación propia enlazan con la cadena
// básica (segundo golpe de la cadena L y su remate H), así no cortan el combo.
for (const def of Object.values(ROSTER)) if (def.ataques && def.inicio?.suelo?.L) {
  const L1 = def.ataques[def.inicio.suelo.L], L2 = L1?.siguiente?.L;
  if (!L2 || !def.ataques[L2]) continue;
  for (const a of Object.values(def.ataques)) if (["contra", "carrera"].includes(a.tipoMovimiento) && !a.siguiente?.L && !a.siguiente?.H) {
    a.siguiente = { L: L2, ...(L1.siguiente?.H ? { H: def.ataques[L2]?.siguiente?.H ?? L1.siguiente.H } : {}) };
    if (!a.cancelaEn?.includes("esquiva")) a.cancelaEn = [...(a.cancelaEn ?? []), "esquiva"];
  }
}
for (const def of Object.values(ROSTER)) if (def.ataques && def.modelo?.url) { AVISOS_IMPACTO.push(...ajustarImpactos(def, socketEnTiempo, socketLocal)); aplicarRitmo(def); aplicarBalance(def); }

export const personaje = (id) => {
  const p = ROSTER[id];
  if (!p) throw new Error(`Personaje desconocido: ${id}`);
  return p;
};
