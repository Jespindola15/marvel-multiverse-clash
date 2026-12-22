import { sonar } from "../../audio/sonido.js";

// Sonido, avisos del HUD e impactos visuales de los eventos de poderes (0.6).
// Cada poder suena distinto (síntesis propia) y los impactos usan el color de su clase.
const COLOR_CLASE = {
  telarana: "#ffffff", electrico: "#bfe4ff", fuego: "#ff8a2a", mistico: "#ffb347", atadura: "#ffa83a", dimensional: "#ffb347",
  repulsor: "#9ff1ff", unibeam: "#9ff1ff", propulsor: "#9ff1ff", laser: "#ff4b4b", disruptiva: "#ff4b4b", corte: "#c68bff", cinetica: "#b07bff",
  adamantium: "#dbe8ff", katana: "#ffffff", bala: "#ffe27a", baston: "#ff4a4a", cable: "#dddddd",
};
const SONIDO_PROY = { telaranaBola: "telarana", repulsor: "repulsor", misil: "misil", bolaFuego: "fuego", mistico: "mistico", misticoPesado: "mistico", bala: "bala", laserUltron: "laser", laserDron: "dron", repulsorTorreta: "laser" };

export function eventoPoder(J, ev, sim, hud, ladoDe) {
  const fx = J.efectos;
  switch (ev.tipo) {
    case "impacto":
      // El color de clase solo se usa si la biblioteca VFX no tiene perfil para el atacante.
      if (COLOR_CLASE[ev.clase] && !J.poderes?.vfx) fx?.impacto?.(ev.punto, { fuerte: ev.fuerte, color: COLOR_CLASE[ev.clase] });
      if (ev.clase === "electrico") sonar("electrico");
      else if (ev.clase === "katana") sonar("katana");
      else if (ev.clase === "adamantium" || ev.clase === "corte") sonar("garra");
      else if (ev.clase === "baston") sonar("baston");
      break;
    case "estructuraGolpe": sonar(ev.clase === "chatarra" ? "metal" : "golpe", 0.45); break;
    case "estructuraRota": sonar("derrumbe", ev.clase === "chatarra" ? 0.6 : 0.9); if (ev.clase === "chatarra") sonar("metal", 0.6); break;
    case "losaArrancada": sonar("arrancar"); break;
    case "pegadoPared": sonar("telarana"); hud.avisar("¡PEGADO A LA PARED!", "info", ladoDe(ev.luchador)); break;
    case "proyectil": if (SONIDO_PROY[ev.clase]) sonar(SONIDO_PROY[ev.clase], 0.8); break;
    case "proyectilFin": if (ev.clase === "misil" || ev.clase === "bolaFuego") sonar(ev.clase === "misil" ? "explosion" : "fuego", 0.7); break;
    case "entidad":
      if (ev.subtipo === "cuerda") sonar(ev.clase === "cable" ? "cable" : ev.clase === "tentaculo" ? "tentaculo" : ev.clase === "atadura" ? "mistico" : "telarana");
      else if (ev.subtipo === "arma") sonar(ev.clase === "mjolnir" ? "electrico" : "baston");
      else if (ev.subtipo === "dron") sonar("dron");
      else if (ev.subtipo === "portal") { sonar("portal"); hud.avisar("PORTAL", "info", ladoDe(ev.luchador)); }
      else if (ev.subtipo === "estructura") sonar(ev.clase === "chatarra" ? "metal" : "brotar", 0.7);
      else if (ev.subtipo === "area") sonar(ev.clase === "tormenta" ? "trueno" : ev.clase === "dimensional" ? "portal" : "fuego", 0.7);
      else if (ev.subtipo === "haz") sonar(ev.clase === "llamas" ? "fuego" : "repulsor", 1);
      break;
    case "cuerdaUnida": sonar(ev.clase === "atadura" ? "mistico" : "telarana", 0.6); break;
    case "armaRetorno": sonar(ev.clase === "mjolnir" ? "electrico" : "baston", 0.6); break;
    case "armaRecuperada": fx?.anillo?.(ev.punto, { suelo: false, color: ev.clase === "mjolnir" ? "#bfe4ff" : "#ff6464", escala: 0.8 }); sonar("metal", 0.5); break;
    case "armaImpacto": sonar(ev.clase === "mjolnir" ? "trueno" : "baston", ev.clase === "mjolnir" ? 0.7 : 1); if (ev.clase === "mjolnir") J.flash = 0.5; break;
    case "zonaImpacto": if (ev.clase === "rayo") { sonar("trueno", 1.1); J.flash = 0.9; fx?.polvo?.(ev.punto, 10, 3); } break;
    case "zonaMarcada": if (ev.clase === "rayo") sonar("electrico"); break;
    case "escudo": sonar("escudo"); hud.avisar(ev.clase === "nano" ? "ESCUDO NANO" : "ESCUDO MÍSTICO", "info", ladoDe(ev.luchador)); break;
    case "escudoImpacto": fx?.impacto?.(ev.punto, { bloqueo: true, color: ev.clase === "nano" ? "#ffcf4a" : "#ffae3a" }); sonar("escudo"); if (ev.roto) hud.avisar("ESCUDO ROTO", "aviso", ladoDe(ev.luchador)); break;
    case "portalCruce": fx?.anillo?.(ev.punto, { suelo: false, color: "#ffb347", escala: 1.4 }); sonar("portal"); break;
    case "dronDestruido": if (ev.destruido) sonar("explosion", 0.6); break;
    case "dronGolpeado": sonar("metal", 0.4); break;
    case "descarga": sonar("cinetica", 0.6 + ev.carga); J.flash = 0.4 + ev.carga * 0.5; hud.avisar(`DESCARGA CINÉTICA ${Math.round(ev.carga * 100)}%`, "info", ladoDe(ev.luchador)); break;
    case "contraataque": sonar("bloqueo"); sonar(ev.clase === "cinetica" ? "cinetica" : "baston", 0.6); fx?.impacto?.(ev.punto, { bloqueo: true, color: ev.clase === "cinetica" ? "#b07bff" : "#ff4a4a" }); hud.avisar(ev.clase === "cinetica" ? "¡ABSORCIÓN!" : "¡CONTRAATAQUE!", "info", ladoDe(ev.luchador)); break;
    case "curacion": sonar(ev.clase === "reparacion" ? "reparacion" : "zumbido"); break;
    case "sentidoAracnido": if (ladoDe(ev.luchador) === 0) sonar("sentido"); break;
    case "esquivaPerfecta": hud.avisar("¡SENTIDO ARÁCNIDO!", "info", ladoDe(ev.luchador)); J.escalaTiempo = Math.min(J.escalaTiempo ?? 1, 0.4); break;
    case "cambioArma": sonar("metal", 0.7); hud.avisar(ev.arma === "pistolas" ? "PISTOLAS" : "KATANAS", "info", ladoDe(ev.luchador)); break;
    case "recarga": sonar("metal", 0.5); break;
    case "efecto":
      if (ev.efecto === "radar") { sonar("radar"); hud.avisar("SENTIDO RADAR", "info", ladoDe(ev.luchador)); }
      if (ev.efecto === "berserker") { sonar("rugido"); hud.avisar("FURIA BERSERKER", "grande", ladoDe(ev.luchador)); }
      if (ev.efecto === "combustion") { sonar("fuego", 1.2); hud.avisar("¡LLAMAS!", "info", ladoDe(ev.luchador)); }
      if (ev.efecto === "electrico") sonar("electrico");
      if (ev.efecto === "intangible") sonar("mistico");
      break;
    case "impactoSuperficie": if (ev.clase === "telarana") sonar("telarana", 0.4); break;
    default:
  }
}
