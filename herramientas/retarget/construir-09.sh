#!/bin/bash
# 0.9 · Reconstrucción completa: bibliotecas de los 13 → perfiles generados → GLB de partida.
cd "$(dirname "$0")/../.."
set -o pipefail
for id in venom hulk magneto; do
  node herramientas/retarget/construir-biblioteca.mjs $id /home/claude/trabajo/$id-biblioteca.glb || exit 1
  node herramientas/optimizar-personaje.mjs /home/claude/trabajo/$id-biblioteca.glb public/modelos/$id-completo.glb --rapido > /dev/null 2>&1 || exit 1
done
bash herramientas/retarget/construir-todas.sh ${HUMANOS:-spider_man iron_man daredevil deadpool doctor_strange ultron thor human_torch black_panther wolverine}
node herramientas/generar-perfiles.mjs || exit 1
for id in venom hulk magneto; do
  node herramientas/filtrar-clips.mjs public/modelos/$id-completo.glb public/modelos/$id.glb $id || exit 1
  echo "[$id] completo $(du -h public/modelos/$id-completo.glb | cut -f1) · partida $(du -h public/modelos/$id.glb | cut -f1)"
done
echo LISTO
