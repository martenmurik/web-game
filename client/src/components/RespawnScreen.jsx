import React, { useEffect, useState } from "react";
import "./RespawnScreen.css";
import { useGame } from "./GameContext";

export default function RespawnScreen({ onRespawn }) {
  const { playerName } = useGame();
  const [cooldown, setCooldown] = useState(5.0);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setInterval(() => {
        setCooldown((prev) => Math.max(0, +(prev - 0.01).toFixed(3)));
      }, 10);
      return () => clearInterval(timer);
    } else {
      onRespawn();
    }
  }, [cooldown, onRespawn]);

  // Dynamic style for color and glow
  const getTimerStyle = () => {
    const intensity = 1 - cooldown / 5; // 0 → 1

    // Limit scale to 1.3 max
    const scale = 1 + intensity * 0.3;

    // Color gradient: yellow -> orange -> red
    const r = 245 + intensity * 10;
    const g = Math.max(0, 196 - intensity * 146);
    const b = 66 - intensity * 66;
    const shadowBlur = 5 + intensity * 15;

    return {
      transform: `scale(${scale})`,
      color: `rgb(${r}, ${g}, ${b})`,
      textShadow: `0 0 ${shadowBlur}px rgb(${r}, ${g}, ${b})`,
      transition: "transform 0.05s, color 0.05s, text-shadow 0.05s",
    };
  };

  return (
    <div className="respawn-overlay">
      <div className="respawn-container">
        <h2>You Died!</h2>
        <p className="respawn-timer" style={getTimerStyle()}>
          Respawning in {cooldown.toFixed(3)}s...
        </p>
      </div>
    </div>
  );
}
