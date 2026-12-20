import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useGameStore } from "./store/gameStore.js";
import Arena from "./game/Arena.jsx";

function HealthBar({ label, value, color, reverse = false }) {
  return (
    <div className={`fighter-card ${reverse ? "right" : ""}`}>
      <div className="fighter-label"><span>{label}</span><strong>{Math.ceil(value)}%</strong></div>
      <div className="health-track"><div className="health-fill" style={{ width: `${value}%`, background: color }} /></div>
    </div>
  );
}

export default function App() {
  const playerHp = useGameStore((s) => s.playerHp);
  const enemyHp = useGameStore((s) => s.enemyHp);
  const energy = useGameStore((s) => s.energy);
  const combo = useGameStore((s) => s.combo);
  const message = useGameStore((s) => s.message);
  const reset = useGameStore((s) => s.reset);

  return (
    <main className="app-shell">
      <Canvas shadows dpr={[1, 1.6]}>
        <PerspectiveCamera makeDefault position={[0, 7.8, 13.5]} fov={43} />
        <Arena />
      </Canvas>

      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><div><b>MARVEL MULTIVERSE CLASH</b><small>COMBAT PROTOTYPE · BUILD 0.1</small></div></div>
        <div className="match-tag">TRAINING ARENA <i /></div>
      </header>

      <section className="hud">
        <div className="team-panel">
          <div className="team-name">TEAM MULTIVERSE <span>01</span></div>
          <HealthBar label="SPIDER-MAN" value={playerHp} color="linear-gradient(90deg,#e33b50,#f18b62)" />
          <div className="energy-label">ENERGÍA ESPECIAL</div>
          <div className="energy-track"><div style={{ width: `${energy}%` }} /></div>
          <div className="assist-row"><span>ASISTENCIAS</span><b>IRON MAN · HULK · THOR</b></div>
        </div>
        <div className="versus">VS</div>
        <div className="team-panel enemy">
          <div className="team-name">TEAM STARK <span>02</span></div>
          <HealthBar label="IRON MAN" value={enemyHp} color="linear-gradient(90deg,#d59c38,#f1d27a)" reverse />
          <div className="energy-label">ENERGÍA ESPECIAL</div>
          <div className="energy-track"><div style={{ width: "28%" }} /></div>
          <div className="assist-row"><span>ASISTENCIAS</span><b>CAPTAIN · WOLVERINE · STRANGE</b></div>
        </div>
      </section>

      <div className="center-message">{message}</div>
      {combo > 1 && <div className="combo-counter"><b>{combo}</b><span>HITS</span></div>}

      <aside className="controls">
        <div className="controls-title">CONTROLES</div>
        <div><kbd>W A S D</kbd> Movimiento 3D</div>
        <div><kbd>J</kbd> Ataque básico</div>
        <div><kbd>K</kbd> Especial (40 energía)</div>
        <div className="controls-note">Acercate al rival para conectar golpes.</div>
      </aside>

      <button className="reset-button" onClick={reset}>REINICIAR COMBATE</button>
      <footer>PROTOTIPO DE MECÁNICAS · PERSONAJES TEMPORALES DE PRUEBA</footer>
    </main>
  );
}