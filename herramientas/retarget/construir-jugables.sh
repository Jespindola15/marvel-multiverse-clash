#!/bin/bash
# Bibliotecas de los personajes jugables: añade los clips nuevos al GLB completo y
# regenera el GLB de partida (solo los clips que usa el juego).
cd "$(dirname "$0")/../.."
TRABAJO=${MMC_TRABAJO:-$(node -e "import('./herramientas/rutas.mjs').then(m=>console.log(m.TRABAJO_DIR))")}
mkdir -p "$TRABAJO"
for id in ${@:-venom hulk magneto}; do
  node herramientas/retarget/construir-biblioteca.mjs $id $TRABAJO/$id-biblioteca.glb || exit 1
  node herramientas/optimizar-personaje.mjs $TRABAJO/$id-biblioteca.glb public/modelos/$id-completo.glb --rapido > /dev/null 2>&1 || exit 1
  node herramientas/filtrar-clips.mjs public/modelos/$id-completo.glb public/modelos/$id.glb $id || exit 1
  echo "[$id] completo $(du -h public/modelos/$id-completo.glb | cut -f1) · partida $(du -h public/modelos/$id.glb | cut -f1)"
done
