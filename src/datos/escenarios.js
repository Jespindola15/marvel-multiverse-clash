// Datos de colisión de escenarios: la simulación solo conoce estos volúmenes y el
// render los decora con mallas propias (visual ≠ collider). Formas:
//   cilindro: { x, z, r, h }      caja alineada a ejes: { forma: "caja", x, z, ancho, prof, h }
// Se puede chocar contra sus lados y pararse encima (plataformas).
// 0.11: la arena principal pasa a ser la manzana de tres edificios (escenarios/manzana.js);
// la azotea 0.10 se conserva para comparar métricas y como respaldo.
export { MANZANA_NY } from "./escenarios/manzana.js";
import { MANZANA_NY } from "./escenarios/manzana.js";
export const ESCENARIO_PRINCIPAL = MANZANA_NY;

export const AZOTEA_NY = {
  id: "azotea-ny",
  nombre: "AZOTEA · NUEVA YORK",
  // 0.6: superficie útil ×1,78 (radio 15 → 20) con azoteas conectadas a distintas
  // alturas (terraza este, torre oeste, pasarela norte) y coberturas. El tamaño se fijó
  // con combates CPU contra CPU (ver docs/ESCENARIO-0.6.md): con radio 22 los zoners
  // aéreos alargaban demasiado las rondas; con 18 los voladores no tenían espacio.
  radioArena: 20,
  ladoAzotea: 48,
  // 0.7: mástiles de iluminación junto al parapeto (fuera del anillo de combate):
  // puntos de anclaje reales para telarañas, tentáculos y cables (además de los topes de
  // la torre, la pasarela, el depósito y las estructuras de poder).
  anclajes: [
    { id: "mastil-e", x: 22.6, y: 9.2, z: -11 }, { id: "mastil-o", x: -22.6, y: 9.2, z: -12 },
    { id: "mastil-n", x: -11, y: 9.2, z: 22.6 }, { id: "mastil-s", x: 16, y: 9.2, z: -22.6 },
    { id: "cartel-torre", x: -19.1, y: 9.2, z: 5.5 },
  ],
  aparicion: [
    { x: 0, y: 0, z: -4.5 },
    { x: 0, y: 0, z: 4.5 },
  ],
  // 0.8: torre, terraza y pasarela llegan hasta el borde del anillo: antes quedaba detrás
  // de ellas una franja más angosta que un cuerpo donde los luchadores quedaban atrapados.
  obstaculos: [
    { id: "caseta-escalera", escalable: true, forma: "caja", x: -9.5, z: -8.5, ancho: 4.2, prof: 3.2, h: 3.0 },
    { id: "tanque-agua", escalable: true, x: 9.2, z: -9.0, r: 1.7, h: 3.6 },
    { id: "equipos-ac", forma: "caja", x: 10.2, z: 4.6, ancho: 2.0, prof: 3.8, h: 1.45 },
    { id: "conductos", forma: "caja", x: -10.6, z: 4.4, ancho: 1.1, prof: 5.2, h: 0.95 },
    { id: "chimenea", escalable: true, forma: "caja", x: -4.0, z: 10.8, ancho: 1.5, prof: 1.5, h: 4.4 },
    { id: "claraboya", forma: "caja", x: 4.2, z: 10.2, ancho: 2.8, prof: 1.9, h: 0.8 },
    { id: "caja-electrica", forma: "caja", x: -6.3, z: -10.3, ancho: 0.95, prof: 0.5, h: 1.15 },
    // --- 0.6: azoteas conectadas
    { id: "terraza-este", escalable: true, forma: "caja", x: 16.7, z: 0, ancho: 7.4, prof: 13, h: 2.6 },
    { id: "escalon-este-n", forma: "caja", x: 12.3, z: -4.6, ancho: 1.4, prof: 2.6, h: 1.25 },
    { id: "escalon-este-s", forma: "caja", x: 12.3, z: 4.8, ancho: 1.4, prof: 2.6, h: 1.25 },
    { id: "torre-oeste", escalable: true, forma: "caja", x: -16.5, z: 5.5, ancho: 6.0, prof: 6.0, h: 5.4 },
    { id: "plataforma-oeste", escalable: true, forma: "caja", x: -14.6, z: -3.2, ancho: 4.0, prof: 4.6, h: 2.7 },
    { id: "escalon-oeste", forma: "caja", x: -11.9, z: -3.4, ancho: 1.4, prof: 2.4, h: 1.3 },
    { id: "pasarela-norte", escalable: true, forma: "caja", x: 4.6, z: 17.65, ancho: 11.5, prof: 3.9, h: 3.2 },
    { id: "escalon-norte", forma: "caja", x: 11.4, z: 16.6, ancho: 2.2, prof: 2.0, h: 1.6 },
    { id: "deposito-sur", escalable: true, x: 3.5, z: -16.4, r: 2.1, h: 4.2 },
    { id: "muro-sur", forma: "caja", x: -6.0, z: -16.4, ancho: 5.0, prof: 0.7, h: 1.4 },
  ],
  // Objetos dinámicos (0.5): metálicos/magnéticos, destructibles y lanzables.
  // Propiedades por tipo en src/juego/mecanicas/objetos.js (TIPOS_OBJETO).
  objetos: [
    { tipo: "bidon", x: 6.5, z: -6.2 }, { tipo: "bidon", x: 7.3, z: -5.4 }, { tipo: "bidon", x: -7.6, z: 7.6 },
    { tipo: "viga", x: -3.2, z: -11.4, rotY: 0.3 }, { tipo: "viga", x: 11.6, z: 0.8, rotY: 1.4 },
    { tipo: "placa", x: 3.0, z: 6.8, rotY: 0.8 }, { tipo: "placa", x: -11.4, z: -2.6, rotY: 1.9 },
    { tipo: "tanqueGas", x: 8.2, z: 7.6 },
    { tipo: "caja", x: -6.2, z: -6.0 }, { tipo: "caja", x: -5.4, z: -6.8 }, { tipo: "caja", x: 1.8, z: -9.8 },
    // 0.6: coberturas destructibles y más metal en la zona ampliada.
    { tipo: "barrera", x: 0.0, z: -12.6, rotY: 0 }, { tipo: "barrera", x: -12.8, z: -10.6, rotY: 0.8 }, { tipo: "barrera", x: 7.4, z: 12.6, rotY: -0.3 },
    { tipo: "barrera", x: 13.6, z: 10.8, rotY: 1.2 },
    { tipo: "tubo", x: -3.0, z: 13.6, rotY: 0.2 }, { tipo: "tubo", x: 14.0, z: -10.6, rotY: 1.1 },
    { tipo: "bidon", x: 15.4, z: -10.4 }, { tipo: "bidon", x: -15.6, z: -9.0 }, { tipo: "tanqueGas", x: -13.2, z: 11.2 },
    { tipo: "viga", x: 9.6, z: -14.2, rotY: 0.6 }, { tipo: "placa", x: -9.0, z: 14.4, rotY: 0.4 },
    { tipo: "caja", x: 10.4, z: 14.4 }, { tipo: "caja", x: -17.0, z: -1.4 },
  ],
};
