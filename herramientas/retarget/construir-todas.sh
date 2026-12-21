#!/bin/bash
# Construye y optimiza las bibliotecas de animación de los personajes indicados.
# Uso: bash herramientas/retarget/construir-todas.sh [id ...]
cd "$(dirname "$0")/../.."
mkdir -p public/modelos/roster /home/claude/trabajo
IDS=${@:-"spider_man iron_man daredevil deadpool doctor_strange ultron thor human_torch black_panther wolverine"}
for id in $IDS; do
  node herramientas/retarget/construir-biblioteca.mjs $id /home/claude/trabajo/$id-biblioteca.glb || continue
  node herramientas/optimizar-personaje.mjs /home/claude/trabajo/$id-biblioteca.glb public/modelos/roster/$id.glb --rapido > /dev/null 2>&1 && echo "[$id] optimizado: $(du -h public/modelos/roster/$id.glb | cut -f1)"
done
