# Demostración de combos 0.10 (generado)

`node tests/_combos.mjs` ejecuta cada combo con la simulación real, contra Venom (Venom contra Spider-Man) a 1,8 m, con la misma lógica que el probador del Power Lab.

**Cómo leer las secuencias:**

- `carrera:` empieza corriendo desde 7 m;
- `contra:` empieza con una esquiva lateral;
- `lado:` y `atrasR:` indican la dirección del stick en el remate;
- `salto L` es la persecución aérea.

**Columnas:**

- **Ataques:** lo que salió realmente;
- **Avance** y **desplazamiento:** metros recorridos por el atacante y por el rival;
- **Remate:** el efecto direccional aplicado.

**Las celdas con 0 golpes son fallos reales**, no se ocultaron. Ultron, Iron Man, Doctor Strange y Human Torch no tienen ataque en carrera en el suelo: al correr, despegan.

| Personaje | Combo | Ataques | Golpes | Daño | Avance atacante (m) | Desplazamiento rival (m) | Altura máx. rival (m) | Remate |
|---|---|---|---|---|---|---|---|---|
| spiderman | L L L L | L1>L2>L3>L4 | 4 | 189 | 1.24 | 0.83 | 0 | - |
| spiderman | L L H | L1>L2>LH2 | 3 | 150 | 1.4 | 3.07 | 0.11 | - |
| spiderman | L H | L1>H1 | 2 | 66 | 0.47 | 0.12 | 0 | - |
| spiderman | carrera:L L H | CL1>L3>LH3 | 3 | 178 | 8.13 | 3.35 | 0.37 | - |
| spiderman | contra:L L H | XL1>L4>LH4 | 3 | 179 | 1.69 | 3.48 | 2.89 | - |
| spiderman | L L lado:H | L1>L2>LH2 | 3 | 150 | 1.41 | 2.93 | 0.11 | lado |
| spiderman | L L atrasR:H salto L | L1>L2>LH2 | 3 | 150 | 1.26 | 3.3 | 3.03 | arriba |
| venom | L L L L | L1>L2>L3>L4 | 4 | 218 | 1.68 | 1.6 | 0 | - |
| venom | L L H | L1>L2>LH2 | 3 | 185 | 1.86 | 5.29 | 0.15 | - |
| venom | L H | L1>H1 | 2 | 98 | 0.83 | 0.4 | 0.02 | - |
| venom | carrera:L L H | CL1>L3 | 1 | 72 | 7.11 | 3.76 | 0.24 | - |
| venom | contra:L L H | XL1>L2>LH2 | 3 | 201 | 2.89 | 7.68 | 0.89 | - |
| venom | L L lado:H | L1>L2>LH2 | 3 | 185 | 1.75 | 5.06 | 0.15 | lado |
| venom | L L atrasR:H salto L | L1>L2>LH2 | 3 | 185 | 1.39 | 4.27 | 4.03 | arriba |
| hulk | L L L L | L1>L2>L3>L4 | 4 | 164 | 0.89 | 5.67 | 0.4 | - |
| hulk | L L H | L1>L2>LH2 | 4 | 140 | 1.05 | 3.32 | 0.62 | - |
| hulk | L H | L1>LH1 | 2 | 86 | 1.17 | 5.13 | 0.16 | - |
| hulk | carrera:L L H | CL1>L2>LH2 | 4 | 157 | 7.89 | 5.62 | 0.69 | - |
| hulk | contra:L L H | XH1 | 2 | 47 | 1.95 | 1.94 | 0.71 | - |
| hulk | L L lado:H | L1>L2>LH2 | 4 | 140 | 0.99 | 3.27 | 0.62 | lado |
| hulk | L L atrasR:H salto L | L1>L2>LH2 | 4 | 140 | 0.9 | 3.38 | 1.06 | arriba |
| magneto | L L L L | L1>L2>L3>L4 | 10 | 116 | 0.02 | 2.47 | 0.12 | - |
| magneto | L L H | L1>L2>H1 | 6 | 156 | 2 | 8.05 | 1.07 | - |
| magneto | L H | L1>H1 | 4 | 138 | 2 | 8.05 | 1.07 | - |
| magneto | carrera:L L H | CL1>L3>H1 | 3 | 153 | 2.92 | 9.05 | 1.1 | - |
| magneto | contra:L L H | XL1>L1>H1 | 5 | 168 | 3.69 | 9.6 | 1.1 | - |
| magneto | L L lado:H | L1>L2>H1 | 6 | 156 | 2.09 | 8.05 | 1.07 | - |
| magneto | L L atrasR:H salto L | L1>L2>H1 | 6 | 156 | 2.45 | 7.65 | 1.07 | - |
| thor | L L L L | L1>L2>L3 | 4 | 105 | 1.17 | 3.68 | 2.08 | - |
| thor | L L H | L1>L2>LH2 | 3 | 90 | 1.24 | 1.32 | 0.03 | - |
| thor | L H | L1>H1 | 4 | 84 | 1.02 | 2.77 | 0.89 | - |
| thor | carrera:L L H | CL1>L2 | 1 | 40 | 6.47 | 2.08 | 0.16 | - |
| thor | contra:L L H | XL1>L2>LH2 | 3 | 94 | 1.8 | 2.75 | 0.46 | - |
| thor | L L lado:H | L1>L2>LH2 | 3 | 90 | 1.3 | 1.22 | 0.03 | lado |
| thor | L L atrasR:H salto L | L1>L2>LH2 | 3 | 90 | 0.95 | 2.88 | 2.72 | arriba |
| ironman | L L L L | L1>L2>L3 | 3 | 59 | 0.76 | 3.27 | 0.15 | - |
| ironman | L L H | L1>L2>LH2 | 3 | 57 | 0.64 | 0.46 | 0 | - |
| ironman | L H | L1>H1 | 14 | 75 | 0 | 1.5 | 0 | - |
| ironman | carrera:L L H | L1>L2>LH2 | 3 | 57 | 5.36 | 0.41 | 0 | - |
| ironman | contra:L L H | XL1>L2>LH2 | 2 | 48 | 1.68 | 2.18 | 0.46 | - |
| ironman | L L lado:H | L1>L2>LH2 | 3 | 57 | 0.66 | 0.48 | 0 | - |
| ironman | L L atrasR:H salto L | L1>L2>LH2>L3 | 4 | 97 | 0.99 | 3.67 | 0.16 | - |
| wolverine | L L L L | L1 | 4 | 107 | 1.01 | 0.7 | 0 | - |
| wolverine | L L H | L1>H1 | 3 | 98 | 3.79 | 3.86 | 0.07 | - |
| wolverine | L H | L1>H1 | 2 | 71 | 3.61 | 3.67 | 0.07 | - |
| wolverine | carrera:L L H | CL1>L2>LH2 | 3 | 131 | 7.15 | 2.37 | 0.18 | - |
| wolverine | contra:L L H | XL1>L2>LH2 | 2 | 73 | 1.79 | 2.23 | 0.62 | - |
| wolverine | L L lado:H | L1>H1 | 3 | 98 | 3.67 | 3.82 | 0.07 | - |
| wolverine | L L atrasR:H salto L | L1>BH1 | 2 | 77 | 0.56 | 3.24 | 3.03 | arriba |
| black_panther | L L L L | L1>L2>L3>L4 | 4 | 116 | 2.03 | 2.55 | 1.08 | - |
| black_panther | L L H | L1>L2>LH2 | 3 | 114 | 1.18 | 0.72 | 0 | - |
| black_panther | L H | L1>H1 | 3 | 96 | 3.3 | 3.28 | 0.07 | - |
| black_panther | carrera:L L H | CL1>L2>H1 | 3 | 112 | 9.88 | 4.67 | 0.16 | - |
| black_panther | contra:L L H | XL1>L2>LH2 | 3 | 127 | 2.63 | 4.1 | 0.61 | - |
| black_panther | L L lado:H | L1>L2>LH2 | 3 | 114 | 1.27 | 0.71 | 0 | - |
| black_panther | L L atrasR:H salto L | L1>L2>LH2>L3 | 5 | 157 | 1.14 | 2.68 | 1.04 | - |
| doctor_strange | L L L L | L1>L2>L3 | 3 | 66 | 0.04 | 2.04 | 0.16 | - |
| doctor_strange | L L H | L1>L2>H1 | 3 | 48 | 0.04 | 0.22 | 0 | - |
| doctor_strange | L H | L1>H1 | 2 | 32 | 0.02 | 0.11 | 0 | - |
| doctor_strange | carrera:L L H | L1>L2>H1 | 3 | 48 | 2.97 | 0.22 | 0 | - |
| doctor_strange | contra:L L H | XL1>L2>H1 | 3 | 63 | 1.41 | 1.06 | 0.46 | - |
| doctor_strange | L L lado:H | L1>L2>H1 | 3 | 48 | 0.39 | 0.22 | 0 | - |
| doctor_strange | L L atrasR:H salto L | L1>L2>H1>L1 | 4 | 62 | 0.43 | 0.22 | 0 | - |
| human_torch | L L L L | L1>L2>L3 | 5 | 53 | 0.09 | 1.41 | 0.28 | - |
| human_torch | L L H | L1>L2>H1 | 16 | 68 | 0.09 | 1.48 | 0 | - |
| human_torch | L H | L1>H1 | 15 | 57 | 0.05 | 1.36 | 0 | - |
| human_torch | carrera:L L H | L1>L2>H1 | 16 | 68 | 3.37 | 1.48 | 0 | - |
| human_torch | contra:L L H | XL1>L2>H1 | 10 | 72 | 1.47 | 3.54 | 0.59 | - |
| human_torch | L L lado:H | L1>L2>H1 | 16 | 68 | 0.4 | 1.48 | 0 | - |
| human_torch | L L atrasR:H salto L | L1>L2>H1 | 16 | 68 | 0.54 | 1.48 | 0 | - |
| deadpool | L L L L | L1>L2>L3 | 3 | 151 | 1.08 | 3.62 | 2.51 | - |
| deadpool | L L H | L1>L2>LH2 | 3 | 149 | 1.82 | 1.43 | 0.03 | - |
| deadpool | L H | L1>H1 | 1 | 51 | 0.67 | 0.24 | 0 | - |
| deadpool | carrera:L L H | CL1>L2>H1 | 1 | 65 | 6.57 | 2.12 | 0.16 | - |
| deadpool | contra:L L H | XL1>L2>H1 | 1 | 68 | 1.56 | 2.62 | 0.46 | - |
| deadpool | L L lado:H | L1>L2>LH2 | 3 | 149 | 1.71 | 1.39 | 0.03 | lado |
| deadpool | L L atrasR:H salto L | L1>L2>H1 | 1 | 51 | 0.11 | 0.24 | 0 | - |
| daredevil | L L L L | L1>L2>L3>L4 | 4 | 249 | 1.1 | 3.48 | 2.13 | - |
| daredevil | L L H | L1>L2>LH2 | 4 | 153 | 0.74 | 0.62 | 0 | - |
| daredevil | L H | L1>H1 | 2 | 85 | 0.48 | 0.79 | 0.07 | - |
| daredevil | carrera:L L H | CL1>L2 | 1 | 70 | 6.43 | 2.11 | 0.16 | - |
| daredevil | contra:L L H | XL1>L2>LH2 | 4 | 176 | 1.77 | 3.97 | 0.71 | - |
| daredevil | L L lado:H | L1>L2>LH2 | 4 | 153 | 0.87 | 0.61 | 0 | - |
| daredevil | L L atrasR:H salto L | L1>L2>LH2>L3 | 4 | 182 | 1.05 | 0.61 | 0 | - |
| ultron | L L L L | L1>L2>L3 | 3 | 71 | 0.44 | 2.09 | 0.16 | - |
| ultron | L L H | L1>L2>LH2 | 3 | 85 | 0.82 | 0.6 | 0 | - |
| ultron | L H | L1>H1 | 15 | 80 | 0.45 | 0.85 | 0 | - |
| ultron | carrera:L L H | L1 | 0 | 0 | 3.1 | 0 | 0 | - |
| ultron | contra:L L H | XL1>L2>LH2 | 3 | 94 | 1.93 | 3.88 | 0.53 | - |
| ultron | L L lado:H | L1>L2>LH2 | 3 | 85 | 0.81 | 0.6 | 0 | - |
| ultron | L L atrasR:H salto L | L1>L2>LH2>L3 | 4 | 103 | 0.85 | 2.33 | 0.16 | - |

