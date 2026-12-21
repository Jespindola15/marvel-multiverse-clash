// Datos de colisión de escenarios: la simulación solo conoce estos volúmenes,
// el render los decora. Obstáculos = cilindros (x, z, r, h). Se puede chocar
// contra sus lados y pararse encima (plataformas).
export const AZOTEA_NY = {
  id: "azotea-ny",
  nombre: "AZOTEA · NUEVA YORK",
  radioArena: 15,
  aparicion: [
    { x: 0, y: 0, z: -4.5 },
    { x: 0, y: 0, z: 4.5 },
  ],
  obstaculos: [
    { id: "tanque-agua", tipo: "tanque", x: -8.5, z: -7.5, r: 1.6, h: 3.2 },
    { id: "ac-1", tipo: "caja", x: 8.2, z: -6.2, r: 1.1, h: 1.2 },
    { id: "ac-2", tipo: "caja", x: 9.5, z: 4.5, r: 1.0, h: 1.0 },
    { id: "chimenea", tipo: "pilar", x: -9.8, z: 5.8, r: 0.8, h: 4.5 },
    { id: "claraboya", tipo: "caja", x: -2.8, z: 9.6, r: 1.3, h: 0.7 },
  ],
};
