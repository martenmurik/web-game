import React, { useEffect, useState, useRef } from "react";
import { useGame } from "./GameContext";
import { Player } from "./Player";
import useKeyboard from "../hooks/useKeyboard";
import useMousePosition from "../hooks/useMousePosition";
import useMovement from "../hooks/useMovement";
import "./Game.css";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const RUN_SPEED = 9;
const WALK_SPEED = 5;
const PROJECTILE_HEIGHT = 6;
const PROJECTILE_WIDTH = 6;

function Game() {
  const { socket, playerName, roomId, players } = useGame();

  // State
  const [allPlayers, setAllPlayers] = useState(players);
  const [projectiles, setProjectiles] = useState([]);
  const [localPlayer, setLocalPlayer] = useState(() => {
    const me = players.find((p) => p.name === playerName);
    return me ? { ...me } : { name: playerName, x: 100, y: 100, health: 100 };
  });

  // Refs
  const localPlayerRef = useRef(localPlayer);
  const gameAreaRef = useRef(null);
  const keysRef = useKeyboard();
  const mousePos = useMousePosition(gameAreaRef);

  // Keep localPlayerRef in sync
  useEffect(() => {
    localPlayerRef.current = localPlayer;
  }, [localPlayer]);

  useMovement(keysRef, localPlayerRef, setLocalPlayer, {
    MAP_WIDTH,
    MAP_HEIGHT,
    PLAYER_SIZE,
    RUN_SPEED,
    WALK_SPEED,
  });

  // Server update loop
  useEffect(() => {
    const interval = setInterval(() => {
      const { x, y } = localPlayerRef.current;
      socket.emit("player-update", { roomId, x, y });
    }, 50);
    return () => clearInterval(interval);
  }, [socket, roomId]);

  // Handle server updates
  useEffect(() => {
    const handleUpdate = ({
      players: updatedPlayers,
      projectiles: updatedProjectiles,
    }) => {
      setAllPlayers(updatedPlayers);
      setProjectiles(updatedProjectiles || []);
      const me = updatedPlayers.find((p) => p.name === playerName);
      if (me) {
        setLocalPlayer((prev) => ({ ...prev, health: me.health }));
      }
    };
    socket.on("player-update", handleUpdate);
    return () => socket.off("player-update", handleUpdate);
  }, [socket, playerName]);

  // Shoot projectile
  const fireProjectile = () => {
    const startX = localPlayer.x + PLAYER_SIZE / 2;
    const startY = localPlayer.y + PLAYER_SIZE / 2;
    const dx = mousePos.current.x - startX;
    const dy = mousePos.current.y - startY;
    const length = Math.hypot(dx, dy) || 1;

    socket.emit("player-update", {
      roomId,
      x: localPlayer.x,
      y: localPlayer.y,
      projectile: {
        from: { x: startX, y: startY },
        dir: { x: dx / length, y: dy / length },
      },
    });
  };

  // Mouse click to fire
  useEffect(() => {
    const click = (e) => {
      if (!gameAreaRef.current?.contains(e.target)) return;
      fireProjectile();
    };
    window.addEventListener("mousedown", click);
    return () => window.removeEventListener("mousedown", click);
  }, [localPlayer]);

  return (
    <div className="game">
      <div
        className="game-area"
        ref={gameAreaRef}
        style={{
          width: MAP_WIDTH,
          height: MAP_HEIGHT,
          backgroundImage: 'url("/assets/DungeonMap.png")',
          backgroundRepeat: "no-repeat",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Local player */}
        <div
          className="player local"
          style={{ left: `${localPlayer.x}px`, top: `${localPlayer.y}px` }}
        >
          {localPlayer.name}
        </div>
        <div
          className="health-display local"
          style={{
            left: `${localPlayer.x + PLAYER_SIZE / 2 - 20}px`,
            top: `${localPlayer.y - 18}px`,
          }}
        >
          {localPlayer.health} HP
        </div>

        {/* Other players */}
        {allPlayers
          .filter((p) => p.name !== playerName)
          .map((p) => (
            <React.Fragment key={p.id}>
              <div
                className="player other"
                style={{ left: `${p.x}px`, top: `${p.y}px` }}
              >
                {p.name}
              </div>
              <div
                className="health-display other"
                style={{
                  left: `${p.x + PLAYER_SIZE / 2 - 20}px`,
                  top: `${p.y - 18}px`,
                }}
              >
                {p.health} HP
              </div>
            </React.Fragment>
          ))}

        {/* Projectiles */}
        {projectiles.map((proj, idx) => (
          <div
            key={idx}
            className="projectile"
            style={{
              position: "absolute",
              left: `${proj.x - PROJECTILE_WIDTH / 2}px`,
              top: `${proj.y - PROJECTILE_HEIGHT / 2}px`,
              width: `${PROJECTILE_WIDTH}px`,
              height: `${PROJECTILE_HEIGHT}px`,
              backgroundColor: "#ffea00", // a nice yellow
              borderRadius: 0, // no rounding
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default Game;
