// 0.11 · MANZANA DE MIDTOWN — tres edificios conectados a distintas alturas.
//
//   A  Edificio Hudson (azotea principal, y = 0): 40 × 32 m, despejada en el centro.
//      Sala de máquinas con interior y techo transitable, terraza este (+2 m), tanque de
//      agua sobre patas (+8,6 m), pasarela del cartel (+5 m), chimenea, claraboya de vidrio.
//   B  Torre Meridian (este, cruzando un callejón de 6 m): podio a +3 m y torre a +6 m con
//      escalera, penthouse de vidrio (interior) y antena. Se llega por un puente de acero
//      (desde la terraza) y por un puente de tablones de obra (destructible).
//   C  Bloque Ladrillo (norte, cruzando un callejón de 5 m): azotea baja (−3,5 m) con terraza
//      jardín (−2 m), bodega con techo, tanque de agua. Se llega por una escalera de incendio
//      y por un puente de tuberías.
//
// Superficie transitable ≈ 1.900 m² (0.10: anillo de 1.257 m²): +50 %, repartida en tres
// alturas. Los voladores no ganan espacio abierto en el centro (la azotea A conserva el
// tamaño del anillo anterior); lo nuevo son rutas, coberturas y alturas.
//
// Convenciones (ver fisicas/fisica.js): base = parte inferior del sólido (0 = apoyado en la
// azotea A), h = tope, rampa = tope inclinado entre h0 y h a lo largo de `eje`.
// `zona` agrupa superficies transitables para la navegación de la IA; los obstáculos sin
// zona heredan la del techo sobre el que se apoyan.
// `destructible: { material, vida }` → estados intacto / dañado / fracturado / destruido.

const caja = (id, x, z, ancho, prof, h, extra = {}) => ({ id, forma: "caja", x, z, ancho, prof, h, ...extra });
const rampa = (id, x, z, ancho, prof, h0, h, eje, extra = {}) => ({ id, forma: "rampa", x, z, ancho, prof, h0, h, eje, ...extra });
const cil = (id, x, z, r, h, extra = {}) => ({ id, x, z, r, h, ...extra });
const BAJO = -40;

// Parapeto a lo largo de un borde, con aberturas [desde, hasta] sobre el eje del borde.
function parapeto(prefijo, { eje, fijo, desde, hasta, base = 0, alto = 1.1, grosor = 0.45, aberturas = [] }) {
  const tramos = []; let ini = desde;
  for (const [a, b] of [...aberturas].sort((p, q) => p[0] - q[0])) { if (a > ini) tramos.push([ini, a]); ini = b; }
  if (hasta > ini) tramos.push([ini, hasta]);
  return tramos.map(([a, b], i) => {
    const largo = b - a, c = (a + b) / 2;
    return eje === "x"
      ? caja(`${prefijo}-${i}`, c, fijo, largo, grosor, base + alto, { base, parapeto: true, material: "ladrillo" })
      : caja(`${prefijo}-${i}`, fijo, c, grosor, largo, base + alto, { base, parapeto: true, material: "ladrillo" });
  });
}

// Escalera de N peldaños a lo largo de +x entre (x0, h0) y (x1, h1), ancho en z.
function escalera(prefijo, x0, x1, z, ancho, h0, h1, n) {
  const paso = (x1 - x0) / n, sube = (h1 - h0) / n;
  return Array.from({ length: n }, (_, i) => caja(`${prefijo}-${i}`, x0 + paso * (i + 0.5), z, paso, ancho, h0 + sube * (i + 1), { base: h0, escalon: true, material: "metal" }));
}

// Muros de una sala con techo: devuelve muros (con huecos de puerta) y la losa del techo.
function sala(id, { x0, x1, z0, z1, base, alto, grosor = 0.3, puertas = {}, destructibles = {}, material = "ladrillo", techo = {} }) {
  const h = base + alto, piezas = [];
  const lado = (nombre, eje, fijo, a, b) => {
    const p = parapeto(`${id}-${nombre}`, { eje, fijo, desde: a, hasta: b, base, alto, grosor, aberturas: puertas[nombre] ?? [] });
    for (const m of p) {
      m.parapeto = false; m.muro = true; m.material = material; m.escalable = true; m.sala = id;
      if (destructibles[nombre]) m.destructible = { ...destructibles[nombre] };
      piezas.push(m);
    }
  };
  lado("n", "x", z1, x0, x1); lado("s", "x", z0, x0, x1);
  lado("e", "z", x1, z0 + grosor / 2, z1 - grosor / 2); lado("o", "z", x0, z0 + grosor / 2, z1 - grosor / 2);
  const losa = caja(`${id}-techo`, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.4, z1 - z0 + 0.4, h + 0.3, { base: h, losa: true, material: "hormigon", sala: id, soporte: piezas.map((p) => p.id), ...techo });
  return [...piezas, losa];
}

const OBST = [
  // ------------------------------------------------------------------ A · Hudson (y = 0)
  caja("techo-a", 0, 0, 40, 32, 0, { base: BAJO, zona: "A", techo: true, material: "hormigon", escalable: true }),
  ...parapeto("parapeto-a-s", { eje: "x", fijo: -16, desde: -20.2, hasta: 20.2 }),
  ...parapeto("parapeto-a-o", { eje: "z", fijo: -20, desde: -15.8, hasta: 15.8 }),
  ...parapeto("parapeto-a-n", { eje: "x", fijo: 16, desde: -20.2, hasta: 20.2, aberturas: [[-13.2, -10.3], [0.8, 3.2]] }),
  ...parapeto("parapeto-a-e", { eje: "z", fijo: 20, desde: -15.8, hasta: 15.8, aberturas: [[-7, 7], [8.8, 11.2]] }),
  // Terraza este (+2 m) con rampa de acceso, barandas en su borde y en su frente.
  caja("terraza-este", 16, 0, 8, 14, 2.0, { zona: "AT", escalable: true, material: "ladrillo" }),
  rampa("rampa-terraza", 10, -5, 4, 3, 0, 2.0, "x", { zona: "ATR", material: "hormigon" }),
  ...parapeto("baranda-terraza-e", { eje: "z", fijo: 19.8, desde: -7, hasta: 7, base: 2.0, alto: 1.0, grosor: 0.12, aberturas: [[-2.1, 2.1]] }).map((p) => ({ ...p, material: "metal", baranda: true })),
  ...parapeto("baranda-terraza-n", { eje: "x", fijo: 6.94, desde: 12, hasta: 20, base: 2.0, alto: 1.0, grosor: 0.12 }).map((p) => ({ ...p, material: "metal", baranda: true })),
  // Sala de máquinas (interior pequeño, techo transitable a +3,5 m). Muros norte y este
  // de ladrillo destructibles; si caen los cuatro, la losa se derrumba.
  ...sala("sala-maquinas", {
    x0: -17, x1: -10.5, z0: -14, z1: -8.5, base: 0, alto: 3.2,
    puertas: { n: [[-15.2, -13.2]], e: [[-12.6, -10.8]] },
    destructibles: { n: { material: "ladrillo", vida: 520 }, e: { material: "ladrillo", vida: 520 } },
    techo: { zona: "A2" },
  }),
  caja("equipos-ac", -8.9, -13.4, 2.0, 2.4, 1.45, { escalable: true, material: "metal", destructible: { material: "metal", vida: 380 } }),
  // Tanque de agua sobre patas (se camina por debajo); tope a +8,6 m (anclaje y mirador).
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => cil(`tanque-pata-${i}`, 13 + sx * 1.15, -11.5 + sz * 1.15, 0.14, 4.2, { material: "metal" })),
  caja("tanque-plataforma", 13, -11.5, 3.0, 3.0, 4.45, { base: 4.2, material: "metal" }),
  cil("tanque-agua", 13, -11.5, 1.55, 8.6, { base: 4.45, zona: "A3", escalable: true, material: "madera" }),
  // Pasarela del cartel (+5 m) sobre dos columnas, con el cartel detrás.
  cil("cartel-col-o", -8.4, 14.3, 0.2, 5.0, { escalable: true, material: "metal" }),
  cil("cartel-col-e", -1.6, 14.3, 0.2, 5.0, { escalable: true, material: "metal" }),
  caja("pasarela-cartel", -5, 14.3, 8, 1.5, 5.25, { base: 5.0, zona: "A4", material: "metal" }),
  caja("cartel", -5, 15.25, 8, 0.3, 9.4, { base: 5.25, escalable: true, material: "metal" }),
  caja("chimenea", -11.4, 11.8, 1.5, 1.5, 3.6, { escalable: true, material: "ladrillo", destructible: { material: "ladrillo", vida: 420 } }),
  caja("conductos", -16.6, 4, 1.1, 6, 0.95, { material: "metal" }),
  caja("claraboya", 2.5, 10, 3.2, 2.2, 0.9, { material: "vidrio", destructible: { material: "vidrio", vida: 90 } }),
  caja("muro-ladrillo-s", -3.5, -11.2, 4.2, 0.45, 1.25, { material: "ladrillo", destructible: { material: "ladrillo", vida: 300 } }),
  caja("muro-ladrillo-o", -12.8, 2.5, 0.45, 4.2, 1.25, { material: "ladrillo", destructible: { material: "ladrillo", vida: 300 } }),
  caja("caja-electrica", -6.3, -15.4, 0.95, 0.5, 1.15, { material: "metal" }),
  caja("tuberias-sur", 8, -15.2, 7, 0.8, 0.7, { material: "metal", destructible: { material: "metal", vida: 320 } }),

  // ------------------------------------------------------------------ puentes A ↔ B
  rampa("puente-acero", 23, 0, 6, 4, 2.0, 3.0, "x", { base: 1.5, zona: "PA", material: "metal" }),
  rampa("puente-acero-bn", 23, 2.05, 6, 0.1, 3.0, 4.0, "x", { base: 2.0, material: "metal", baranda: true }),
  rampa("puente-acero-bs", 23, -2.05, 6, 0.1, 3.0, 4.0, "x", { base: 2.0, material: "metal", baranda: true }),
  rampa("puente-madera", 23, 10, 6, 2.2, 0, 3.0, "x", { base: -0.6, zona: "PM", material: "madera", destructible: { material: "madera", vida: 380 } }),

  // ------------------------------------------------------------------ B · Meridian
  caja("podio-b", 28.5, 0, 5, 24, 3.0, { base: BAJO, zona: "B", techo: true, escalable: true, material: "hormigon" }),
  caja("torre-b", 35.5, 0, 9, 24, 6.0, { base: BAJO, zona: "B2", techo: true, escalable: true, material: "vidrio" }),
  ...parapeto("parapeto-b-o", { eje: "z", fijo: 26.2, desde: -12, hasta: 12, base: 3.0, alto: 1.0, grosor: 0.4, aberturas: [[-2.1, 2.1], [8.8, 11.2]] }),
  ...parapeto("parapeto-b-s", { eje: "x", fijo: -11.8, desde: 26, hasta: 31, base: 3.0, alto: 1.0, grosor: 0.4 }),
  ...parapeto("parapeto-b-n", { eje: "x", fijo: 11.8, desde: 26, hasta: 31, base: 3.0, alto: 1.0, grosor: 0.4 }),
  ...escalera("escalera-b", 28.2, 31, 5.2, 2.6, 3.0, 6.0, 7),
  ...parapeto("parapeto-t-s", { eje: "x", fijo: -11.8, desde: 31, hasta: 40, base: 6.0, alto: 1.1, grosor: 0.4 }),
  ...parapeto("parapeto-t-n", { eje: "x", fijo: 11.8, desde: 31, hasta: 40, base: 6.0, alto: 1.1, grosor: 0.4 }),
  ...parapeto("parapeto-t-e", { eje: "z", fijo: 39.8, desde: -12, hasta: 12, base: 6.0, alto: 1.1, grosor: 0.4 }),
  ...sala("penthouse", {
    x0: 34, x1: 39.4, z0: -11.4, z1: -5, base: 6.0, alto: 3.0, material: "hormigon",
    puertas: { n: [[35.4, 37.4]] },
    destructibles: { o: { material: "vidrio", vida: 160 } },
    techo: { zona: "B3" },
  }).map((p) => (p.id.startsWith("penthouse-o") ? { ...p, material: "vidrio" } : p)),
  caja("cartel-neon", 35.5, 11.4, 6, 0.25, 9.0, { base: 6.6, material: "vidrio", escalable: true, destructible: { material: "vidrio", vida: 200 } }),
  caja("equipos-b", 33, 6, 2.2, 3.4, 1.5 + 6, { base: 6, escalable: true, material: "metal", destructible: { material: "metal", vida: 380 } }),

  // ------------------------------------------------------------------ puentes A ↔ C
  rampa("escalera-incendio", -11.75, 18.5, 2.5, 5, 0, -3.5, "z", { base: -4.2, zona: "EI", material: "metal" }),
  ...["o", "e"].map((s) => rampa(`escalera-incendio-b${s}`, -11.75 + (s === "o" ? -1.3 : 1.3), 18.5, 0.1, 5, 1.0, -2.5, "z", { base: -3.5, material: "metal", baranda: true })),
  rampa("puente-tuberias", 2, 18.5, 2.2, 5, 0, -3.5, "z", { base: -4.0, zona: "PT", material: "metal" }),
  ...["o", "e"].map((s) => rampa(`puente-tuberias-b${s}`, 2 + (s === "o" ? -1.15 : 1.15), 18.5, 0.1, 5, 1.0, -2.5, "z", { base: -3.5, material: "metal", baranda: true })),

  // ------------------------------------------------------------------ C · Bloque Ladrillo (y = −3,5)
  caja("techo-c", -5, 27, 26, 12, -3.5, { base: BAJO, zona: "C", techo: true, escalable: true, material: "ladrillo" }),
  ...parapeto("parapeto-c-n", { eje: "x", fijo: 32.8, desde: -18, hasta: 8, base: -3.5 }),
  ...parapeto("parapeto-c-o", { eje: "z", fijo: -17.8, desde: 21, hasta: 33 }).map((p) => ({ ...p, base: -3.5, h: -2.4 })),
  ...parapeto("parapeto-c-e", { eje: "z", fijo: 7.8, desde: 21, hasta: 33 }).map((p) => ({ ...p, base: -3.5, h: -2.4 })),
  ...parapeto("parapeto-c-s", { eje: "x", fijo: 21.2, desde: -18, hasta: 8, base: -3.5, aberturas: [[-13.1, -10.4], [0.8, 3.2]] }),
  caja("terraza-jardin", -14, 30, 8, 6, -2.0, { base: -3.5, zona: "CJ", escalable: true, material: "ladrillo" }),
  rampa("rampa-jardin", -8.5, 29.5, 3, 3, -2.0, -3.5, "x", { base: -3.6, zona: "CJR", material: "hormigon" }),
  ...sala("bodega", {
    x0: -3, x1: 4, z0: 25, z1: 30.5, base: -3.5, alto: 3.0,
    puertas: { s: [[-0.5, 1.5]] }, destructibles: { s: { material: "ladrillo", vida: 450 } },
    techo: { zona: "C2" },
  }),
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => cil(`tanque-c-pata-${i}`, 5.6 + sx * 0.95, 29.8 + sz * 0.95, 0.12, 1.5 - 3.5, { base: -3.5, material: "metal" })),
  cil("tanque-c", 5.6, 29.8, 1.35, 2.6, { base: -2.0, zona: "C3", escalable: true, material: "madera" }),
];

// Navegación: nodos en las zonas y aristas caminables (con la estructura que las sostiene).
const N = (id, x, y, z, zona) => ({ id, x, y, z, zona });
const NODOS = [
  N("a-centro", 0, 0, 0, "A"), N("a-norte", -1.6, 0, 12.2, "A"), N("a-ne", 12, 0, 11, "A"), N("a-madera", 18.6, 0, 10, "A"), N("a-rampa", 7.2, 0, -5, "A"),
  N("a-incendio", -11.75, 0, 14.2, "A"), N("a-tuberias", 2, 0, 14.2, "A"), N("a-sala-n", -14.2, 0, -7.2, "A"), N("a-sala-e", -9.4, 0, -11.7, "A"),
  N("a2-sala", -13.6, 0, -11.2, "A"), // interior (misma zona que la azotea: el piso es el techo A)
  N("atr-arriba", 12.6, 2, -5, "ATR"), N("at-centro", 16, 2, 0, "AT"), N("at-puente", 19.2, 2, 0, "AT"),
  N("pa-b", 26.6, 3, 0, "PA"), N("pm-b", 26.6, 3, 10, "PM"), N("pm-a", 20.2, 0, 10, "PM"),
  N("b-centro", 28.5, 3, 0, "B"), N("b-norte", 28.5, 3, 9.6, "B"), N("b-escalera", 27.6, 3, 5.2, "B"),
  N("b2-escalera", 31.6, 6, 5.2, "B2"), N("b2-centro", 35.5, 6, 0, "B2"), N("b2-penthouse", 36.4, 6, -4.2, "B2"), N("b2-interior", 36.6, 6, -8.2, "B2"),
  N("ei-c", -11.75, -3.5, 22.2, "EI"), N("pt-c", 2, -3.5, 22.2, "PT"),
  N("c-o", -11.75, -3.5, 24, "C"), N("c-e", 2, -3.5, 23.4, "C"), N("c-centro", -6, -3.5, 25.5, "C"), N("c-jardin", -6.6, -3.5, 29.5, "C"),
  N("cjr-arriba", -10.4, -2, 29.5, "CJR"), N("cj-centro", -14, -2, 30, "CJ"), N("c-bodega", 0.5, -3.5, 24.2, "C"), N("c-bodega-int", 0.5, -3.5, 27.6, "C"),
];
const ARISTAS = [
  ["a-centro", "a-ne"], ["a-centro", "a-rampa"], ["a-centro", "a-incendio"], ["a-centro", "a-norte"], ["a-norte", "a-tuberias"], ["a-norte", "a-incendio"], ["a-centro", "a-sala-n"], ["a-centro", "a-sala-e"],
  ["a-ne", "a-madera"], ["a-ne", "a-tuberias"], ["a-sala-n", "a2-sala"], ["a-sala-e", "a2-sala"], ["a-incendio", "a-sala-n"],
  ["a-rampa", "atr-arriba"], ["atr-arriba", "at-centro"], ["at-centro", "at-puente"],
  ["at-puente", "pa-b"], ["pa-b", "b-centro"],
  ["a-madera", "pm-a", { requiere: "puente-madera" }], ["pm-a", "pm-b", { requiere: "puente-madera" }], ["pm-b", "b-norte", { requiere: "puente-madera" }],
  ["b-centro", "b-norte"], ["b-centro", "b-escalera"], ["b-norte", "b-escalera"], ["b-escalera", "b2-escalera"],
  ["b2-escalera", "b2-centro"], ["b2-centro", "b2-penthouse"], ["b2-penthouse", "b2-interior"],
  ["a-incendio", "ei-c"], ["ei-c", "c-o"], ["a-tuberias", "pt-c"], ["pt-c", "c-e"],
  ["c-o", "c-centro"], ["c-e", "c-centro"], ["c-centro", "c-jardin"], ["c-jardin", "cjr-arriba"], ["cjr-arriba", "cj-centro"],
  ["c-e", "c-bodega"], ["c-bodega", "c-bodega-int"], ["c-o", "c-jardin"],
  // Trepar (solo personajes que escalan paredes): paredes de los edificios y estructuras.
  ["a-sala-e", "a2-techo", { trepar: true }], ["b-centro", "b2-centro", { trepar: true }], ["b2-penthouse", "b3-techo", { trepar: true }],
  ["c-bodega", "c2-techo", { trepar: true }], ["a-ne", "a3-tanque", { trepar: true }],
];
NODOS.push(N("a2-techo", -13.7, 3.5, -11.2, "A2"), N("b3-techo", 36.7, 9.3, -8.2, "B3"), N("c2-techo", 0.5, -0.2, 27.7, "C2"), N("a3-tanque", 13, 8.6, -11.5, "A3"));

export const MANZANA_NY = {
  id: "manzana-ny",
  version: "0.11",
  nombre: "MANZANA DE MIDTOWN · NUEVA YORK",
  // Límite exterior (paredes invisibles sobre la calle) y radio de referencia para poderes y
  // proyectiles. Entre los edificios hay vacío: `fondo` es el piso del callejón y por debajo
  // de `alturaCaida` el luchador vuelve a la azotea más cercana.
  limite: { x0: -20.4, x1: 40.4, z0: -16.4, z1: 33.4 },
  radioArena: 46,
  ladoAzotea: 40,
  fondo: -30,
  alturaCaida: -9,
  centro: { x: 0, z: 0 },
  puntosRetorno: [
    { x: -14, y: 0, z: 0 }, { x: 0, y: 0, z: -12 }, { x: 0, y: 0, z: 12 }, { x: 14, y: 0, z: 11 }, { x: 15, y: 0, z: -6 }, { x: 16, y: 2, z: 0 },
    { x: 28.5, y: 3, z: -7 }, { x: 28.5, y: 3, z: 7 }, { x: 36, y: 6, z: 2 },
    { x: -9, y: -3.5, z: 24 }, { x: 3, y: -3.5, z: 23.5 }, { x: -14, y: -2, z: 30 },
  ],
  anclajes: [
    { id: "mastil-so", x: -19.6, y: 9.2, z: -15.6 }, { id: "mastil-se", x: 19.6, y: 9.2, z: -15.6 }, { id: "mastil-no", x: -19.6, y: 9.2, z: 15.6 },
    { id: "cartel-a", x: -5, y: 9.4, z: 15.25 }, { id: "tanque-a", x: 13, y: 9.3, z: -11.5 },
    { id: "antena-b", x: 37.6, y: 15.5, z: -8.2 }, { id: "neon-b", x: 35.5, y: 9.0, z: 11.4 },
    { id: "torre-b-so", x: 31.2, y: 7.1, z: -11.8 }, { id: "torre-b-no", x: 31.2, y: 7.1, z: 11.8 }, { id: "torre-b-ne", x: 39.8, y: 7.1, z: 11.8 },
    { id: "tanque-c", x: 5.6, y: 3.3, z: 29.8 }, { id: "puente-acero", x: 23, y: 6.2, z: 0 }, { id: "grua", x: 16, y: 13, z: 26 },
  ],
  aparicion: [{ x: 0, y: 0, z: -4.5 }, { x: 0, y: 0, z: 4.5 }],
  obstaculos: OBST,
  nav: { nodos: NODOS, aristas: ARISTAS },
  // Objetos dinámicos (física propia, magnéticos, lanzables, destructibles).
  objetos: [
    { tipo: "bidon", x: 6.5, z: -8.2 }, { tipo: "bidon", x: 7.3, z: -7.4 }, { tipo: "bidon", x: -7.6, z: 8.6 },
    { tipo: "viga", x: -3.2, z: -13.4, rotY: 0.3 }, { tipo: "viga", x: 10.2, z: 12.8, rotY: 1.4 },
    { tipo: "placa", x: 4.0, z: -12.8, rotY: 0.8 }, { tipo: "placa", x: -15.4, z: -3.6, rotY: 1.9 },
    { tipo: "tanqueGas", x: 9.2, z: 8.6 }, { tipo: "generador", x: -6.8, z: -13.6, rotY: 0.2 },
    { tipo: "caja", x: -6.4, z: -7.6 }, { tipo: "caja", x: -5.6, z: -8.4 }, { tipo: "caja", x: 1.8, z: -12.6 },
    { tipo: "barrera", x: 0.0, z: -9.6, rotY: 0 }, { tipo: "barrera", x: -10.6, z: -3.8, rotY: 0.8 }, { tipo: "barrera", x: 8.4, z: 6.2, rotY: -0.3 },
    { tipo: "tubo", x: -3.0, z: 12.6, rotY: 0.2 }, { tipo: "tubo", x: 16.2, z: -13.6, rotY: 1.1 },
    { tipo: "bidon", x: 15.4, z: 13.4 }, { tipo: "tanqueGas", x: -15.6, z: 12.2 },
    { tipo: "caja", x: -13.6, z: -12.6 }, { tipo: "caja", x: -14.6, z: -12.0 },
    // B y C
    { tipo: "bidon", x: 27.6, y: 3, z: -9.6 }, { tipo: "placa", x: 29.4, y: 3, z: -5.4, rotY: 0.4 }, { tipo: "generador", x: 37.6, y: 6, z: 4.6, rotY: 1.6 },
    { tipo: "caja", x: 33.2, y: 6, z: -2.4 }, { tipo: "viga", x: 37.2, y: 6, z: 8.8, rotY: 0.1 },
    { tipo: "caja", x: -2.0, y: -3.5, z: 28.6 }, { tipo: "caja", x: 2.8, y: -3.5, z: 29.2 }, { tipo: "bidon", x: -15.4, y: -2, z: 31.6 },
    { tipo: "barrera", x: -6.4, y: -3.5, z: 23.4, rotY: 0.2 }, { tipo: "tubo", x: 5.2, y: -3.5, z: 24.6, rotY: 1.3 },
  ],
};
