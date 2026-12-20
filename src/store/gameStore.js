import { create } from "zustand";

export const useGameStore = create((set, get) => ({
  playerHp: 100,
  enemyHp: 100,
  energy: 0,
  combo: 0,
  message: "¡Que comience el combate!",
  lastHit: 0,
  setMessage: (message) => set({ message }),
  damageEnemy: (amount) => {
    const next = Math.max(0, get().enemyHp - amount);
    set((s) => ({
      enemyHp: next,
      energy: Math.min(100, s.energy + 12),
      combo: s.combo + 1,
      lastHit: Date.now(),
      message: next === 0 ? "¡VICTORIA! Iron Man queda fuera de combate." : "¡Impacto confirmado!"
    }));
  },
  damagePlayer: (amount) => {
    const next = Math.max(0, get().playerHp - amount);
    set({
      playerHp: next,
      message: next === 0 ? "Derrota. Pulsa REINICIAR para volver a intentarlo." : "¡Te han alcanzado!"
    });
  },
  useSpecial: () => {
    if (get().energy < 40) {
      set({ message: "Necesitás 40 puntos de energía para el especial." });
      return false;
    }
    set((s) => ({ energy: s.energy - 40, message: "¡REPULSOR MULTIVERSAL!" }));
    return true;
  },
  reset: () => set({
    playerHp: 100, enemyHp: 100, energy: 0, combo: 0,
    message: "¡Que comience el combate!", lastHit: 0
  })
}));