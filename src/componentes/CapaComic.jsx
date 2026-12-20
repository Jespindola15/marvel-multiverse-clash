// Capa 2D sobre el canvas: flash de impact frame (inversión de color estilo
// cómic durante 1-2 frames) y líneas de velocidad radiales. El bucle de juego
// escribe directamente su opacidad para no provocar renders de React.
export function CapaComic({ juego }) {
  return (
    <>
      <div className="capa-lineas" ref={(el) => (juego.current.dom.lineas = el)} />
      <div className="capa-flash" ref={(el) => (juego.current.dom.flash = el)} />
    </>
  );
}
