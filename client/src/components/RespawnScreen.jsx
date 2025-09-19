import React from "react";
import "./RespawnScreen.css";
import { useGame } from "./GameContext";

export default function RespawnScreen({ onRespawn }) {
  const { playerName } = useGame();
  
  return (
    <div className="respawn-overlay">
      <div className="respawn-container">
        <h2>You Died!</h2>
        <p>Player {playerName} has been eliminated</p>
        <button className="respawn-button" onClick={onRespawn}>
          Respawn
        </button>
      </div>
    </div>
  );
}