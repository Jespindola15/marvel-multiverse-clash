#!/bin/bash
# Bibliotecas de los personajes jugables: añade los clips nuevos al GLB completo y
# regenera el GLB de partida (solo los clips que usa el juego).
cd "$(dirname "$0")/../.."
for id in ${@:-venom hulk magneto}; do
  node herramientas/retarget/construir-biblioteca.mjs $id /home/claude/trabajo/$id-biblioteca.glb || exit 1
  node herramientas/optimizar-personaje.mjs /home/claude/trabajo/$id-biblioteca.glb public/modelos/$id-completo.glb --rapido > /dev/null 2>&1 || exit 1
  node herramientas/filtrar-clips.mjs public/modelos/$id-completo.glb public/modelos/$id.glb $id || exit 1
  echo "[$id] completo $(du -h public/modelos/$id-completo.glb | cut -f1) · partida $(du -h public/modelos/$id.glb | cut -f1)"
done
