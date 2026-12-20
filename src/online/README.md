# Online (Fase 7)
La base ya está preparada: la simulación es determinista y avanza a paso fijo; el único
canal de control es el comando por frame (`juego/motor/comandos.js`, 5 bytes codificados);
`Simulacion.guardar()/restaurar()/hash()` permiten rollback y verificación de desincronía.
Próximo paso: servidor autoritativo que ejecute `Simulacion` en Node y reciba comandos.
