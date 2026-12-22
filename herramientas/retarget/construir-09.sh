#!/bin/bash
# 0.9 · Reconstrucción completa: bibliotecas de los 13 → perfiles generados → GLB de partida.
cd "$(dirname "$0")/../.."
TRABAJO=${MMC_TRABAJO:-$(node -e "import('./herramientas/rutas.mjs').then(m=>console.log(m.TRABAJO_DIR))")}
mkdir -p "$TRABAJO"
set -o pipefail
for id in venom hulk magneto; do
  node herramientas/retarget/construir-biblioteca.mjs $id $TRABAJO/$id-biblioteca.glb || exit 1
  node herramientas/optimizar-personaje.mjs $TRABAJO/$id-biblioteca.glb public/modelos/$id-completo.glb --rapido > /dev/null 2>&1 || exit 1
done
bash herramientas/retarget/construir-todas.sh ${HUMANOS:-spider_man iron_man daredevil deadpool doctor_strange ultron thor human_torch black_panther wolverine}
node herramientas/generar-perfiles.mjs || exit 1
for id in venom hulk magneto; do
  node herramientas/filtrar-clips.mjs public/modelos/$id-completo.glb public/modelos/$id.glb $id || exit 1
  echo "[$id] completo $(du -h public/modelos/$id-completo.glb | cut -f1) · partida $(du -h public/modelos/$id.glb | cut -f1)"
done
echo LISTO
