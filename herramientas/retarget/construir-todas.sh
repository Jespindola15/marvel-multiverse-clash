#!/bin/bash
# Construye y optimiza las bibliotecas de animación de los personajes indicados.
# Uso: bash herramientas/retarget/construir-todas.sh [id ...]
cd "$(dirname "$0")/../.."
TRABAJO=${MMC_TRABAJO:-$(node -e "import('./herramientas/rutas.mjs').then(m=>console.log(m.TRABAJO_DIR))")}
mkdir -p "$TRABAJO"
mkdir -p public/modelos/roster public/modelos/roster-completo
IDS=${@:-"spider_man iron_man daredevil deadpool doctor_strange ultron thor human_torch black_panther wolverine"}
for id in $IDS; do
  node herramientas/retarget/construir-biblioteca.mjs $id $TRABAJO/$id-biblioteca.glb || continue
  # 0.10: biblioteca completa para el Animation Studio y GLB de combate con solo los clips usados.
  node herramientas/optimizar-personaje.mjs $TRABAJO/$id-biblioteca.glb public/modelos/roster-completo/$id.glb --rapido > /dev/null 2>&1 || continue
  node herramientas/filtrar-clips.mjs public/modelos/roster-completo/$id.glb public/modelos/roster/$id.glb $id > /dev/null 2>&1 || echo "[$id] FALLO al filtrar"
  case $id in thor|human_torch|black_panther) node herramientas/optimizar-personaje.mjs public/modelos/roster/$id.glb public/modelos/roster/$id.glb --rapido --max-tex=1024 > /dev/null 2>&1;; esac
  echo "[$id] studio $(du -h public/modelos/roster-completo/$id.glb | cut -f1) · combate $(du -h public/modelos/roster/$id.glb | cut -f1)"
done
