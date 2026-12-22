# Repertorio de combate 0.10 (generado)

Generado por `herramientas/listar-movimientos.mjs` a partir de los datos del juego. L = clic izquierdo, H = clic derecho, S/A/M/U = Q/E/F/R, G = agarre/esquiva ofensiva.

**0.10:** en los remates (fuerte, lanzador, barrido, giratorio) la dirección elige la salida del rival: lateral = despide hacia ese lado, atrás = lo levanta para perseguirlo. Derribado: esquiva + dirección = rodar y levantarse lejos; esquiva sola = levantarse rápido.

## SPIDER-MAN

Animaciones en biblioteca: 105 (sin contar direcciones derivadas). Ataques definidos: 26.

- **Cadena L**: Jab arácnido (L1) → H: Tirón de telaraña (H1) ⟶ Uno-dos (L2, ligero) → H: Patada de empuje (LH2, fuerte) ⟶ Patada circular (L3, medio) → H: Barrido arácnido (LH3, barrido) ⟶ Patada lateral (L4, medio) → H: Giro saltado (LH4, lanzador) ⟶ Patada acrobática (L5)
- **En carrera**: L = Doble patada en carrera (CL1, carrera) · H = Mortal con patada (CH1, lanzador)
- **Tras esquivar (contraataque)**: L = Contragolpe giratorio (XL1, contra) · H = Patada giratoria en salto (XH1, lanzador)
- **Alejándose del rival**: L = Patada baja (BL1, barrido) · H = Patada ascendente (BH1, ascendente)
- **En el aire**: L = Patada aérea (AL1) · H = Tirón aéreo (AH1)
- **Persecución (rival lanzado)**: L = Persecución con impulso (AP1, aereo)
- **Bajando (remate)**: L = Remate en picada (AR1, remate) · H = Remate en picada (AR1, remate)
- **IA táctica**: distancia 4.2 m · entradas carrera, salto, dash, habilidad, caminar · salidas saltoAtras, esquiva, lateral

## VENOM

Animaciones en biblioteca: 107 (sin contar direcciones derivadas). Ataques definidos: 27.

- **Cadena L**: Zarpazo (L1) → H: Tentáculo atrapador (H1) ⟶ Garra extendida (L2) → H: Mordida (LH2, fuerte) ⟶ Zarpazo bestial (L3, medio) → H: Azote doble (LH3, barrido) ⟶ Contrazarpazo (L4, medio) → H: Martillazo simbionte (LH4, fuerte) ⟶ Ráfaga simbionte (L5)
- **En carrera**: L = Embestida a ras del suelo (CL1, carrera) · H = Salto bestial (CH1, barrido)
- **Tras esquivar (contraataque)**: L = Zarpazo de oso (XL1, contra) · H = Latigazo de tentáculos (XH1, ascendente)
- **Alejándose del rival**: L = Garra de simio (BL1, barrido) · H = Volado simbionte (BH1, fuerte)
- **En el aire**: L = Tentáculo aéreo (AL1) · H = Caída frenética (AH1)
- **Persecución (rival lanzado)**: L = Tentáculo de persecución (AP1, aereo)
- **Bajando (remate)**: L = Caída frenética (AH1) · H = Caída frenética (AH1)
- **IA táctica**: distancia 3.4 m · entradas carrera, salto, habilidad, dash · salidas esquiva, lateral

## HULK

Animaciones en biblioteca: 106 (sin contar direcciones derivadas). Ataques definidos: 25.

- **Cadena L**: Puño gamma (L1) → H: Directo gamma (LH1, fuerte) ⟶ Revés demoledor (L2) → H: Aplastamiento a dos manos (LH2, barrido) ⟶ Gancho de furia (L3) → H: Lluvia de puños (LH3, fuerte) ⟶ Mazazo gamma (L4)
- **En carrera**: L = Embestida de hombro (CL1, carrera) · H = Martillazo en carrera (CH1, fuerte)
- **Tras esquivar (contraataque)**: L = Revés giratorio (XL1, contra) · H = Pisotón (XH1, barrido)
- **Alejándose del rival**: L = Barrido de brazo (BL1, giratorio) · H = Uppercut gamma (BH1, ascendente)
- **En el aire**: L = Puño aéreo (AL1) · H = Caída sísmica (AH1)
- **Bajando (remate)**: L = Caída sísmica (AH1) · H = Caída sísmica (AH1)
- **IA táctica**: distancia 3.8 m · entradas carrera, salto, habilidad, caminar · salidas lateral, esquiva

## MAGNETO

Animaciones en biblioteca: 110 (sin contar direcciones derivadas). Ataques definidos: 17.

- **Cadena L**: Fragmentos de metal (L1) → H: Núcleo forjado (H1) ⟶ Lluvia de esquirlas (L2) → H: Núcleo forjado (H1) ⟶ Lanza de acero (L3) ⟶ Torbellino de esquirlas (L4) → H: Aplastamiento magnético (LH4)
- **En carrera**: L = Estela de acero (CL1)
- **Tras esquivar (contraataque)**: L = Repulsión (XL1) · H = Repulsión (XL1)
- **Alejándose del rival**: L = Retirada magnética (BL1) · H = Elevación (BH1)
- **En el aire**: L = Fragmentos de metal (L1) · H = Núcleo forjado (H1)
- **Bajando (remate)**: L = Aplastamiento magnético (LH4)

## THOR

Animaciones en biblioteca: 89 (sin contar direcciones derivadas). Ataques definidos: 22.

- **Cadena L**: Golpe de Mjolnir (L1) ⟶ Revés atronador (L2) → H: Martillazo giratorio (LH2, giratorio) ⟶ Martillazo descendente (L3) → H: Martillo ascendente (LH3, ascendente)
- **En carrera**: L = Embestida del trueno (CL1, carrera) · H = Martillazo doble (CH1, barrido)
- **Tras esquivar (contraataque)**: L = Contragolpe asgardiano (XL1, contra)
- **Alejándose del rival**: L = Barrido de Mjolnir (BL1, barrido) · H = Uppercut asgardiano (BH1, ascendente)
- **En el aire**: L = Martillazo aéreo (AL1) · H = Caída del trueno (AH1)
- **Bajando (remate)**: L = Martillazo descendente (AR1, remate) · H = Martillazo descendente (AR1, remate)
- **IA táctica**: distancia 3.6 m · entradas carrera, salto, habilidad, caminar · salidas lateral, saltoAtras

## IRON MAN

Animaciones en biblioteca: 82 (sin contar direcciones derivadas). Ataques definidos: 15.

- **Cadena L**: Repulsor derecho (L1) ⟶ Repulsor izquierdo (L2) → H: Directo blindado (LH2, medio) ⟶ Puño propulsado (L3)
- **Tras esquivar (contraataque)**: L = Patada propulsada (XL1, contra) · H = Uppercut propulsado (XH1, ascendente)
- **Alejándose del rival**: L = Ráfaga en retirada (BL1) · H = Sobrecarga corta (BH1)
- **En el aire**: L = Repulsor aéreo (AL1) · H = Unibeam (H1)

## WOLVERINE

Animaciones en biblioteca: 70 (sin contar direcciones derivadas). Ataques definidos: 21.

- **Cadena L**: Corte derecho (L1) ⟶ Corte izquierdo (L2) → H: Remolino de garras (LH2, giratorio) ⟶ Tijera de adamantium (L3) → H: Garra ascendente (LH3, ascendente) ⟶ Ráfaga salvaje (L4) ⟶ Furia de garras (L5, fuerte)
- **En carrera**: L = Salto con garras (CL1, carrera) · H = Caída feroz (CH1, barrido)
- **Tras esquivar (contraataque)**: L = Contragarra (XL1, contra) · H = Doble garra (XH1, lanzador)
- **Alejándose del rival**: L = Zarpa de oso (BL1, barrido) · H = Gancho salvaje (BH1, fuerte)
- **En el aire**: L = Corte aéreo (AL1) · H = Embestida de garras (H1)
- **IA táctica**: distancia 2.8 m · entradas carrera, dash, salto, caminar · salidas esquiva, lateral

## BLACK PANTHER

Animaciones en biblioteca: 75 (sin contar direcciones derivadas). Ataques definidos: 21.

- **Cadena L**: Zarpazo derecho (L1) ⟶ Zarpazo izquierdo (L2) → H: Patada circular felina (LH2, medio) ⟶ Garras cruzadas (L3) → H: Giro con patada (LH3, lanzador) ⟶ Patada lateral de vibranium (L4, fuerte)
- **En carrera**: L = Salto de pantera (CL1, carrera) · H = Rueda ofensiva (CH1, lanzador)
- **Tras esquivar (contraataque)**: L = Contrazarpazo (XL1, contra) · H = Patada invertida (XH1, ascendente)
- **Alejándose del rival**: L = Garra de acecho (BL1, barrido) · H = Mortal ascendente (BH1, ascendente)
- **En el aire**: L = Zarpazo aéreo (AL1) · H = Embestida felina (H1)
- **IA táctica**: distancia 3.4 m · entradas carrera, dash, salto, habilidad · salidas esquiva, saltoAtras, lateral

## DOCTOR STRANGE

Animaciones en biblioteca: 83 (sin contar direcciones derivadas). Ataques definidos: 14.

- **Cadena L**: Rayo de Vishanti (L1) ⟶ Rayo de Vishanti (izq.) (L2) ⟶ Sello de Hoggoth (L3)
- **Tras esquivar (contraataque)**: L = Latigazo místico (XL1, contra) · H = Mandala defensivo (XH1, giratorio)
- **Alejándose del rival**: L = Retirada arcana (BL1) · H = Elevación arcana (BH1)
- **En el aire**: L = Rayo aéreo (AL1) · H = Ataduras de Cyttorak (H1)

## HUMAN TORCH

Animaciones en biblioteca: 79 (sin contar direcciones derivadas). Ataques definidos: 14.

- **Cadena L**: Bola de fuego (L1) ⟶ Lanzallamas corto (L2) ⟶ Fuego doble (L3)
- **Tras esquivar (contraataque)**: L = Patada ígnea (XL1, contra) · H = Estallido corporal (XH1, fuerte)
- **Alejándose del rival**: L = Llamas en retirada (BL1) · H = Columna de fuego (BH1, ascendente)
- **En el aire**: L = Bola de fuego aérea (AL1) · H = Chorro de llamas (H1)

## DEADPOOL

Animaciones en biblioteca: 73 (sin contar direcciones derivadas). Ataques definidos: 21.

- **Cadena L**: Tajo de katana (L1) ⟶ Revés doble (L2) → H: Katana giratoria (LH2, giratorio) ⟶ Corte ascendente (L3) → H: Tajo ascendente (LH3, lanzador)
- **En carrera**: L = Patada en carrera (CL1, carrera) · H = Mortal con tajo (CH1, lanzador)
- **Tras esquivar (contraataque)**: L = Contratajo (XL1, contra) · H = Rueda y tajo (XH1, fuerte)
- **Alejándose del rival**: L = Tajo bajo (BL1, barrido) · H = Provocación con jab (BH1, medio)
- **En el aire**: L = Tajo aéreo (AL1) · H = Cambio de arma (H1)
- **IA táctica**: distancia 3.2 m · entradas carrera, dash, caminar, habilidad · salidas esquiva, lateral, saltoAtras

## DAREDEVIL

Animaciones en biblioteca: 80 (sin contar direcciones derivadas). Ataques definidos: 24.

- **Cadena L**: Jab (L1) ⟶ Directo (L2) → H: Uno-dos ciego (LH2, medio) ⟶ Bastonazo (L3) → H: Uppercut del Diablo (LH3, lanzador) ⟶ Patada giratoria (L4) ⟶ Patada giratoria en salto (L5, fuerte)
- **En carrera**: L = Patada voladora (CL1, carrera) · H = Bastón giratorio (CH1, barrido)
- **Tras esquivar (contraataque)**: L = Contragancho (XL1, contra) · H = Patada circular (XH1, lanzador)
- **Alejándose del rival**: L = Patada lateral baja (BL1, barrido) · H = Bastonazo ascendente (BH1, ascendente)
- **En el aire**: L = Bastonazo aéreo (AL1) · H = Bastón boomerang (H1)
- **Bajando (remate)**: L = Bastonazo descendente (AR1, remate) · H = Bastonazo descendente (AR1, remate)
- **IA táctica**: distancia 3 m · entradas dash, carrera, caminar, salto · salidas esquiva, lateral

## ULTRON

Animaciones en biblioteca: 79 (sin contar direcciones derivadas). Ataques definidos: 14.

- **Cadena L**: Puño de vibranium (L1) ⟶ Martillo de puño (L2) → H: Directo de vibranium (LH2, medio) ⟶ Ráfaga encefálica (L3)
- **Tras esquivar (contraataque)**: L = Puño de adamantio (XL1, contra) · H = Doble martillo (XH1, barrido)
- **Alejándose del rival**: L = Ráfaga en retirada (BL1) · H = Pulso de repulsión (BH1)
- **En el aire**: L = Disparo aéreo (AL1) · H = Rayo de aniquilación (H1)
