# Marvel Multiverse Clash — Prototype 0.1

Prototipo técnico inicial de combate 3D en navegador.

## Requisitos
- Node.js 20 o superior
- npm

## Ejecutar
```bash
npm install
npm run dev
```
Abrí la URL que muestra Vite (normalmente http://localhost:5173).

## Controles
- WASD / flechas: movimiento en el plano 3D
- J: ataque básico
- K: ataque especial (consume 40 de energía)
- Botón Reiniciar combate: reinicia la partida

## Qué incluye
- Arena 3D con iluminación, niebla, grilla y elementos de escenario.
- Spider-Man como personaje controlable de prueba.
- Iron Man como rival con IA muy básica de aproximación y ataque.
- Barras de vida, energía, contador de impactos y reinicio.
- Base modular para separar arena, combatientes, estado y HUD.

## Limitaciones deliberadas
Este es un greybox funcional, no una demo visual final. Los personajes son geometrías temporales para validar escala, cámara, movimiento y loop de combate. No incluye todavía modelos Marvel, animaciones esqueléticas, hitboxes profesionales, bloqueo, esquiva, asistencias 4v4, destrucción ni online.

## Próximos hitos recomendados
1. Añadir sistema de orientación, lock-on y cámara que mantenga a ambos luchadores en cuadro.
2. Sustituir el daño por hitboxes/hurtboxes y ventanas de startup/active/recovery.
3. Incorporar animaciones GLB con AnimationMixer.
4. Añadir esquiva, bloqueo, salto, launcher y combate aéreo.
5. Crear el sistema de equipos: un activo + tres asistencias y relevos.
6. Empaquetar para PC con Electron después de estabilizar la versión web.
