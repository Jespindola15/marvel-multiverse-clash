// 0.9 · Métrica de movilidad en combates CPU vs CPU.
// Mide por luchador:
//  quieto%      en el suelo, sin moverse (<0,5 m/s) y fuera de ataque/reacción
//  plantado%    atacando sin desplazarse (<0,5 m/s)
//  m/s          velocidad horizontal media
//  recorrido    metros recorridos por minuto
//  ángulo/min   grados que gira la línea entre ambos (lo que «rodean» la pelea)
//  aire%        tiempo fuera del suelo
//  hitstop%     tiempo congelado por pausas de impacto
//  repetición   % de ataques iguales al anterior
//  tras ataque  frames medios quieto después de terminar un ataque
// Uso: node tests/_movilidad.mjs a b n
import { crearSim, A, B } from "./utilidades.js";
import { IACpu } from "../src/juego/inteligencia-artificial/IACpu.js";

const [a = "spiderman", b = "venom", n = 4] = process.argv.slice(2);
const ESTADOS_REACCION = new Set(["golpeado", "lanzado", "derribado", "levantarse", "agarrado", "aturdido", "bloqueoStun", "ko"]);

export function medir(a, b, n = 4, { semillaBase = 11 } = {}) {
  const tot = {};
  const nuevo = () => ({ corriendo: 0, netoAtk: [], posAtk: null, f: 0, quieto: 0, plantado: 0, ataque: 0, vel: 0, aire: 0, hitstop: 0, atk: 0, rep: 0, ultimo: null, tras: [], contTras: null, distCombate: 0 });
  const acum = { [A]: nuevo(), [B]: nuevo(), angulo: 0, f: 0, intercambio: 0, cerca: 0 };
  for (let s = 0; s < n; s++) {
    const sim = crearSim({ a, b, distancia: 9, semilla: semillaBase + s * 7 });
    const ias = [new IACpu(A, { semilla: 5 + s }), new IACpu(B, { semilla: 6 + s })];
    let angPrev = null;
    const prevEstado = {};
    for (let f = 0; f < 60 * 99 && sim.fase !== "fin"; f++) {
      const e = {}; for (const ia of ias) e[ia.id] = ia.decidir(sim); sim.paso(e); sim.drenarEventos();
      if (sim.fase !== "combate" && sim.fase !== "lucha" && sim.fase != null && f < 30) continue;
      const la = sim.luchador(A), lb = sim.luchador(B);
      const ang = Math.atan2(lb.pos.x - la.pos.x, lb.pos.z - la.pos.z);
      if (angPrev != null) { let d = ang - angPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); acum.angulo += Math.abs(d); }
      angPrev = ang; acum.f++;
      const sep = Math.hypot(lb.pos.x - la.pos.x, lb.pos.z - la.pos.z);
      const ocupado = (l) => l.estado === "ataque" || ESTADOS_REACCION.has(l.estado) || l.estado === "bloqueo";
      if (sep < 3) { acum.cerca++; if (ocupado(la) && ocupado(lb) && Math.hypot(la.vel.x, la.vel.z) < 1 && Math.hypot(lb.vel.x, lb.vel.z) < 1) { acum.intercambio++; if (process.env.REP) { const k = la.estado + (la.ataque ? "/" + la.ataque.id : "") + " · " + lb.estado + (lb.ataque ? "/" + lb.ataque.id : ""); (globalThis.__est ??= {})[k] = (globalThis.__est[k] ?? 0) + 1; } } }
      for (const l of [la, lb]) {
        const m = acum[l.id]; m.f++;
        const vh = Math.hypot(l.vel.x, l.vel.z);
        m.vel += vh;
        if (!l.enSuelo) m.aire++;
        if (l.estado === "correr") m.corriendo++;
        if (ESTADOS_REACCION.has(l.estado)) m.reac = (m.reac ?? 0) + 1;
        if (l.hitstop > 0) m.hitstop++;
        const reac = ESTADOS_REACCION.has(l.estado);
        if (l.estado === "ataque") {
          m.ataque++; if (vh < 0.5 && l.enSuelo) m.plantado++;
          if (prevEstado[l.id]?.atk !== l.ataque?.id || prevEstado[l.id]?.f > l.f) {
            if (m.posAtk && l.enSuelo) m.netoAtk.push(Math.hypot(l.pos.x - m.posAtk.x, l.pos.z - m.posAtk.z));
            m.posAtk = { x: l.pos.x, z: l.pos.z };
            m.atk++; if (m.ultimo === l.ataque?.id) { m.rep++; if (process.env.REP) (globalThis.__rep ??= {})[l.def.id + ":" + l.ataque.id] = (globalThis.__rep[l.def.id + ":" + l.ataque.id] ?? 0) + 1; } m.ultimo = l.ataque?.id;
          }
          m.contTras = 0;
        } else if (!reac && l.enSuelo && vh < 0.5 && l.hitstop <= 0) {
          m.quieto++;
          if (m.contTras != null) m.contTras++;
        } else if (m.contTras != null) { if (m.contTras > 0) m.tras.push(m.contTras); m.contTras = null; }
        prevEstado[l.id] = { atk: l.estado === "ataque" ? l.ataque?.id : null, f: l.f };
      }
    }
  }
  const res = {};
  for (const [id, nombre] of [[A, a], [B, b]]) {
    const m = acum[id];
    res[nombre + (id === B && a === b ? "²" : "")] = {
      "quieto%": +(100 * m.quieto / m.f).toFixed(1),
      "ataque%": +(100 * m.ataque / m.f).toFixed(1),
      "reacción%": +(100 * (m.reac ?? 0) / m.f).toFixed(1),
      "plantado%": +(100 * m.plantado / Math.max(1, m.ataque)).toFixed(1),
      "m/s": +(m.vel / m.f).toFixed(2),
      "aire%": +(100 * m.aire / m.f).toFixed(1),
      "corriendo%": +(100 * m.corriendo / m.f).toFixed(1),
      // Desplazamiento real entre el inicio de un ataque y el del siguiente (m): distingue
      // moverse peleando de vibrar en el sitio.
      "neto entre ataques (m)": +(m.netoAtk.reduce((a, b) => a + b, 0) / Math.max(1, m.netoAtk.length)).toFixed(2),
      "hitstop%": +(100 * m.hitstop / m.f).toFixed(1),
      "repetición%": +(100 * m.rep / Math.max(1, m.atk)).toFixed(1),
      "tras ataque (f)": +(m.tras.reduce((x, y) => x + y, 0) / Math.max(1, m.tras.length)).toFixed(1),
    };
  }
  res.pelea = { "grados/min": +((acum.angulo * 180 / Math.PI) / (acum.f / 3600)).toFixed(0), "cerca%": +(100 * acum.cerca / acum.f).toFixed(1), "intercambio estático%": +(100 * acum.intercambio / acum.f).toFixed(1) };
  return res;
}

if (import.meta.url === `file://${process.argv[1]}`) console.table(medir(a, b, +n));
