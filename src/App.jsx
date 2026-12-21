import { Juego } from "./componentes/Juego.jsx";
import { SeleccionPersonajes } from "./componentes/SeleccionPersonajes.jsx";
import { useHud } from "./store/gameStore.js";
import { Precarga } from "./componentes/Precarga.jsx";

// App solo compone la pantalla: la lógica vive en src/juego, los datos en
// src/datos y el estado de interfaz en src/store.
export default function App() {
  const pantalla = useHud((s) => s.pantalla);
  const jugador = useHud((s) => s.jugador), rival = useHud((s) => s.rival);
  // ?combate=1 salta la selección (pruebas automatizadas / enlaces directos).
  const directo = typeof location !== "undefined" && new URLSearchParams(location.search).has("combate");
  return (
    <main className="app-shell">
      <Precarga>
        {pantalla === "seleccion" && !directo ? <SeleccionPersonajes /> : <Juego key={`${jugador}-${rival}`} />}
      </Precarga>
    </main>
  );
}
