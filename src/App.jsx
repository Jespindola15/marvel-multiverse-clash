import { Juego } from "./componentes/Juego.jsx";

// App solo compone la pantalla: la lógica vive en src/juego, los datos en
// src/datos y el estado de interfaz en src/store.
export default function App() {
  return (
    <main className="app-shell">
      <Juego />
    </main>
  );
}
