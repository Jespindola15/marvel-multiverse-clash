// 0.9 · Catálogo de movimientos de mocap (CMU) segmentados para el roster.
//
// Cada entrada es una ranura de biblioteca: { r: "CMU:toma", desde, hasta } o
// { r, auto: dur, en: [a, b] } (ventana automática de `dur` s con más movimiento dentro
// de [a, b]). Las ventanas de los golpes salen de los picos de velocidad de manos y pies
// (herramientas/retarget/analizar-mocap.mjs) y se revisaron en tiras de poses
// (tira-mocap.mjs + tira.py): ~0,45 s de anticipación, el impacto y ~0,4 s de recuperación.
//
// Licencia de todo el catálogo: CMU Graphics Lab Motion Capture Database, uso libre
// (también comercial). Conversión BVH: cgspeed / B. Hahne (repositorio Shriinivas/cmubvh).
// El frame 0 de cada toma es una pose T añadida por la conversión: ninguna ventana empieza
// antes de 0,6 s.

const cmu = (toma, desde, hasta, extra = {}) => ({ r: `CMU:${toma}`, desde, hasta, ...extra });
const auto = (toma, dur, en, extra = {}) => ({ r: `CMU:${toma}`, auto: dur, en, ...extra });

export const CATALOGO = {
  // ------------------------------------------------------------- puños (boxeo y karate)
  p_jab: cmu("13_17", 1.5, 2.35),
  p_unoDos: cmu("13_17", 2.6, 3.65),
  p_ganchoCuerpo: cmu("13_17", 10.5, 11.35),
  p_cross: cmu("14_01", 23.3, 24.25),
  p_uppercut: cmu("14_02", 14.5, 15.45),
  p_volado: cmu("79_08", 2.15, 3.2),
  p_rafaga: cmu("80_10", 1.0, 5.6),
  p_martillazo: cmu("56_03", 14.95, 16.0),
  p_tresGolpes: cmu("141_14", 0.55, 2.0),
  p_oizuki: cmu("135_09", 5.85, 6.75),
  p_dobleKata: cmu("135_01", 5.65, 6.65),
  p_giroBajo: cmu("135_01", 9.05, 9.95),
  p_potente: cmu("17_10", 17.6, 18.5),
  p_directo: cmu("14_03", 20.25, 21.15),
  p_gancho: cmu("13_18", 11.5, 12.4),
  // ------------------------------------------------------------- patadas
  k_circularD: cmu("135_07", 0.4, 1.45),
  k_circularI: cmu("135_07", 3.1, 4.15),
  k_frontalD: cmu("135_04", 2.6, 3.6),
  k_frontalI: cmu("135_04", 4.35, 5.3),
  k_lateralD: cmu("135_11", 2.35, 3.4),
  k_lateralI: cmu("135_11", 10.4, 11.35),
  k_alta: cmu("113_13", 7.7, 8.7),
  k_kata: cmu("135_01", 30.85, 31.8),
  k_baja: cmu("135_03", 1.0, 1.9),
  k_giroSaltado: cmu("135_02", 36.35, 37.3),   // patada con giro y salto (no es un barrido)
  k_dobles: cmu("141_14", 1.8, 3.8),
  k_frontal2: cmu("86_06", 26.6, 27.55),
  // ------------------------------------------------------------- acrobacias
  a_saltoGiroPatada: cmu("88_06", 0.6, 1.93, { apoyo: "libre" }),
  a_patadaGiroSalto: auto("87_01", 1.6, [0.6, 5.1], { apoyo: "libre" }),
  a_mortalAtras: cmu("87_03", 0.75, 2.07, { apoyo: "libre" }),
  a_mortalAtras2: cmu("88_01", 0.6, 1.69, { apoyo: "libre" }),
  a_ruedaMortal: cmu("88_05", 0.6, 1.25, { apoyo: "libre" }),
  a_flipManos: cmu("90_09", 0.7, 2.55, { apoyo: "libre" }),
  a_mortalTwist: auto("90_12", 1.6, [3, 6], { apoyo: "libre" }),
  a_kickflip: auto("85_06", 1.6, [4.5, 7.9], { apoyo: "libre" }),
  a_patadasMano: auto("85_05", 2.0, [5, 11], { apoyo: "libre" }),
  a_breakGiro: auto("85_14", 1.8, [8, 14], { apoyo: "libre" }),
  a_flipAtrasManos: cmu("88_08", 0.6, 2.42, { apoyo: "libre" }),
  a_rueda: auto("49_06", 2.0, [0.6, 4.0], { apoyo: "libre" }),
  a_patadaSalto3: auto("90_07", 1.5, [4.5, 7.4], { apoyo: "libre" }),
  a_giros: auto("89_04", 1.5, [0.6, 5.0]),
  a_rodadaPiernas: auto("90_34", 1.6, [2, 5], { apoyo: "libre" }),
  // ------------------------------------------------------------- saltos
  s_180: auto("75_06", 1.3, [0.6, 6], { apoyo: "libre" }),
  s_360: auto("75_08", 1.3, [1.5, 4], { apoyo: "libre" }),
  s_alto: auto("16_03", 1.6, [0.6, 3.4], { apoyo: "libre" }),
  s_adelante: auto("16_05", 1.4, [0.6, 2.47], { apoyo: "libre" }),
  s_giro: auto("91_46", 1.3, [0.6, 2.69], { apoyo: "libre" }),
  s_lateral: auto("143_07", 1.3, [0.6, 4.6], { apoyo: "libre" }),
  s_twist: auto("141_06", 1.3, [0.6, 5.4], { apoyo: "libre" }),
  // ------------------------------------------------------------- locomoción de combate
  l_frenado: cmu("16_08", 0.6, 2.0, { enSitio: true }),
  l_paraCarrera: cmu("143_02", 0.6, 1.74, { enSitio: true }),
  l_arranque: cmu("143_03", 0.6, 2.0, { enSitio: true }),
  l_giroRapidoI: cmu("78_13", 0.6, 1.46, { enSitio: true }),
  l_giroRapidoD: cmu("78_17", 0.6, 1.5, { enSitio: true }),
  l_evasiva: cmu("78_18", 0.6, 1.78, { enSitio: true }),
  l_finta: cmu("78_20", 0.6, 1.93, { enSitio: true }),
  l_defensaLateral: cmu("78_29", 0.6, 1.43, { enSitio: true }),
  l_giro180: auto("69_16", 1.2, [0.6, 9], { enSitio: true }),
  // ------------------------------------------------------------- reacciones y suelo
  r_tambaleo: auto("91_59", 1.5, [0.6, 2.6], { enSitio: true }),
  r_trastabillar: auto("22_12", 1.4, [0.6, 2.54], { enSitio: true }),
  r_tropiezo: auto("104_13", 1.5, [0.6, 4.5], { enSitio: true }),
  r_caidaCara: auto("90_16", 1.4, [2.4, 4.6], { enSitio: true }),
  r_caidaEspalda: auto("90_18", 1.4, [0.6, 3.29], { enSitio: true }),
  r_caidaGiro: auto("85_15", 1.4, [2.2, 4.4], { enSitio: true }),
  r_levantarseEspalda: auto("111_07", 2.0, [11.5, 15.5], { enSitio: true }),  // revisado: termina de pie
  r_levantarseCara: cmu("111_08", 5.2, 7.6, { enSitio: true }),
  r_levantarseLado: cmu("111_06", 6.0, 8.6, { enSitio: true }),
  r_rodarSuelo: auto("111_21", 1.5, [0.6, 18], { enSitio: true }),
  // ------------------------------------------------------------- lanzar y criaturas
  t_lanzar: auto("113_24", 1.4, [0.6, 9.2]),
  t_lanzar2: auto("111_33", 1.4, [0.6, 17]),
  c_oso: auto("79_45", 1.6, [0.6, 7.2]),
  c_mono: auto("79_49", 1.6, [0.6, 8.6]),
  c_mono2: auto("80_54", 1.6, [0.6, 13.5]),
  // ------------------------------------------------------------- gestos (tai chi) y espada
  g_taichi1: auto("12_04", 2.0, [5, 30]),
  g_taichi2: auto("12_04", 2.0, [30, 60]),
  g_taichi3: auto("12_04", 2.0, [60, 90]),
  g_taichi4: auto("12_04", 2.0, [90, 120]),
  g_giroDanza: auto("05_02", 1.5, [0.6, 9]),
  e_espada1: auto("02_07", 1.4, [1, 6]),
  e_espada2: auto("02_07", 1.4, [6, 12]),
  e_espada3: auto("02_07", 1.4, [12, 18]),
  e_espada4: auto("02_08", 1.4, [1, 12]),
};

// Subconjunto común de locomoción de combate y reacciones (lo comparten todos: no cuenta
// como animación exclusiva de nadie).
export const COMUN = [
  "l_frenado", "l_arranque", "l_giroRapidoI", "l_giroRapidoD", "l_evasiva", "l_finta", "l_defensaLateral", "l_giro180",
  "r_tambaleo", "r_trastabillar", "r_caidaCara", "r_caidaEspalda", "r_levantarseEspalda", "r_levantarseCara", "r_levantarseLado",
  "s_adelante", "s_lateral",
];

export const tomar = (...nombres) => Object.fromEntries(nombres.flat().map((n) => {
  if (!CATALOGO[n]) throw new Error(`catálogo sin ${n}`);
  return [n, CATALOGO[n]];
}));
