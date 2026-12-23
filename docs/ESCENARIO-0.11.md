# Manzana de Nueva York (escenario 0.11)

Datos: `src/datos/escenarios/manzana.js` (`MANZANA_NY`). Render: `src/juego/escenarios/ArenaManzana.jsx`.
La azotea de la 0.10 sigue disponible con `?arena=0.10`.

![mapa](capturas-0.11/mapa-manzana.png)

## Edificios y niveles

| Zona | Altura | Contenido |
|---|---|---|
| **A · azotea principal** (40 × 32 m) | 0 | parapetos con aberturas, claraboya de vidrio, chimenea y muros de ladrillo, equipos de aire, caja eléctrica, tuberías, conductos |
| A · terraza este | +2 | rampa y barandas, conecta con el puente de acero |
| A · sala de máquinas | interior; techo +3,2 | puertas, paredes de ladrillo destructibles, losa caminable |
| A · tanque de agua | +8,6 | sobre patas; punto alto para tiradores, se trepa |
| A · pasarela del cartel | +5,25 | detrás del cartel publicitario |
| **B · podio y torre** | +3 / +6 | escalera de 7 peldaños, penthouse con frente de vidrio rompible, cartel de neón, equipos |
| **C · edificio de ladrillo** | −3,5 | terraza jardín (−2), bodega interior con pared rompible, tanque |
| Puente de acero A↔B | +2 → +3 | indestructible, con barandas |
| Puente de tablones A↔B | 0 → +3 | madera: se rompe y se quema; la IA busca otra ruta |
| Escalera de incendio y puente de tuberías A↔C | 0 → −3,5 | dos accesos al edificio bajo |

Huella caminable: unos 2 000 m² repartidos en cinco niveles. La 0.10 limitaba el combate a un círculo de 20 m de radio, unos 1 250 m² casi todos a la misma altura. Es un aumento de alrededor del 60 %, compensado con más coberturas y rutas.
El vacío entre edificios es real: quien cae al callejón vuelve al punto de retorno más
cercano con un 4 % de vida menos y medio segundo intangible.

## Por qué no favorece a voladores ni tiradores

- Los tiradores no tienen líneas largas: la sala, el tanque, el cartel y la torre cortan la
  visión en la diagonal larga de A.
- Los personajes cuerpo a cuerpo tienen saltos de pared, trepar bordes y atajos (escalera de
  incendio, pasarela de tuberías, tablones). Spider-Man y Venom suben a cualquier techo.
- La IA voladora no se retira sobre el vacío y la terrestre persigue por la ruta más corta
  del grafo de 37 nodos (`navegacion.js`).
- Resultado medido en `RENDIMIENTO-0.11.md`.

## Destrucción

Estados intacto / dañado (< 66 %) / fracturado (< 33 %) / destruido, con multiplicadores por
material (hormigón, ladrillo, vidrio, metal, madera, asfalto) y por fuente (golpe, proyectil,
onda, objeto, fuego, rayo). Al destruirse, una pieza se cambia por fragmentos prefracturados
con física, deja escombros con colisión (cascotes, chatarra, tablones) y marcas en el suelo
que duran toda la ronda. Las colisiones y el grafo de navegación se actualizan en el mismo
frame. Si una losa pierde todos sus apoyos, se derrumba.

Destructibles: claraboya, muros de ladrillo (sur y oeste), chimenea, paredes de la sala de
máquinas, equipos de aire de A y B, tuberías sur, cartel de neón, frente del penthouse, pared
de la bodega, puente de tablones y la mayoría de los objetos sueltos.

## Interacción por personaje (movimientos propios, no copiados)

| Personaje | Con el escenario |
|---|---|
| Hulk | rompe muros a golpes, arranca losas, el aterrizaje pesado rompe la claraboya y daña el piso |
| Magneto | si no hay metal suelto, arranca equipos de aire, barandas, tuberías y generadores y los usa como proyectiles |
| Spider-Man | telarañas en 13 anclajes (tanque, cartel, mástiles, torre), trepa paredes |
| Venom | tentáculos que agarran objetos y escombros, trepa y se impulsa |
| Thor | el rayo se conduce por estructuras y objetos metálicos (arcos eléctricos y daño en zona) |
| Human Torch | incendios controlados que se propagan por la madera y queman el puente de tablones |
| Doctor Strange | sus ondas místicas levantan objetos y escombros (telequinesis) |
| Iron Man / Ultron | vuelo entre torres; sus rayos dañan destructibles |
| Wolverine / Black Panther | salto de pared, trepar bordes, ataques desde altura |
| Deadpool / Daredevil | salto de pared, cobertura detrás de sala, chimenea y equipos |

## Recursos

Modelos Poly Haven (tanques, conductos, tuberías, escaleras de incendio, generadores, barandas,
mástiles, cajas eléctricas, contenedores, luces), fachadas y materiales ambientCG y Poly Haven,
cielo HDRI `kloppenheim_06_puresky` y piezas Quaternius. Todo CC0; ver `LICENCIAS-RECURSOS.md`.
La ciudad (skyline instanciado con ventanas encendidas por celda, calles, tráfico, helicópteros,
vapor) está en `Ciudad011.jsx`.
