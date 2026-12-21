// Datos de colisión de escenarios: la simulación solo conoce estos volúmenes y el
// render los decora con mallas propias (visual ≠ collider). Formas:
//   cilindro: { x, z, r, h }      caja alineada a ejes: { forma: "caja", x, z, ancho, prof, h }
// Se puede chocar contra sus lados y pararse encima (plataformas).
export const AZOTEA_NY = {
  id: "azotea-ny",
  nombre: "AZOTEA · NUEVA YORK",
  radioArena: 15,
  ladoAzotea: 36,
  aparicion: [
    { x: 0, y: 0, z: -4.5 },
    { x: 0, y: 0, z: 4.5 },
  ],
  obstaculos: [
    { id: "caseta-escalera", forma: "caja", x: -9.5, z: -8.5, ancho: 4.2, prof: 3.2, h: 3.0 },
    { id: "tanque-agua", x: 9.2, z: -9.0, r: 1.7, h: 3.6 },
    { id: "equipos-ac", forma: "caja", x: 10.2, z: 4.6, ancho: 2.0, prof: 3.8, h: 1.45 },
    { id: "conductos", forma: "caja", x: -10.6, z: 4.4, ancho: 1.1, prof: 5.2, h: 0.95 },
    { id: "chimenea", forma: "caja", x: -4.0, z: 10.8, ancho: 1.5, prof: 1.5, h: 4.4 },
    { id: "claraboya", forma: "caja", x: 4.2, z: 10.2, ancho: 2.8, prof: 1.9, h: 0.8 },
    { id: "caja-electrica", forma: "caja", x: -6.3, z: -10.3, ancho: 0.95, prof: 0.5, h: 1.15 },
  ],
};
