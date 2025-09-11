import React, { useEffect, useState, useRef } from "react";
import { useGame } from "./GameContext";
import Player from "./Player";
import useKeyboard from "../hooks/useKeyboard";
import useMousePosition from "../hooks/useMousePosition";
import useMovement from "../hooks/useMovement";
import Shop from "./Shop";
import "./Game.css";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const RUN_SPEED = 6;
const WALK_SPEED = 4.5;
const PROJECTILE_HEIGHT = 6;
const PROJECTILE_WIDTH = 6;

function Game() {
  const { socket, playerName, roomId, players } = useGame();

  const [shootFrame, setShootFrame] = useState(null);

  //Shop states
  const [money, setMoney] = useState(500);

  // State
  const [allPlayers, setAllPlayers] = useState(players);
  const [projectiles, setProjectiles] = useState([]);
  const [localPlayer, setLocalPlayer] = useState(() => {
    const me = players.find((p) => p.name === playerName);
    return (
      me || {
        name: playerName,
        x: 100,
        y: 100,
        health: 100,
        weapon: "pistol",
        weaponAngle: 0,
        isMoving: 0,
        _shootFrame: null,
      }
    );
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

  useMovement(
    keysRef,
    localPlayerRef,
    setLocalPlayer,
    {
      MAP_WIDTH,
      MAP_HEIGHT,
      PLAYER_SIZE,
      RUN_SPEED,
      WALK_SPEED,
    },
    socket,
    roomId
  );

  // Calculate weapon angle based on mouse position
  useEffect(() => {
    const me = localPlayerRef.current;
    if (!me) return;

    const cx = me.x + PLAYER_SIZE / 2;
    const cy = me.y + PLAYER_SIZE / 2;
    const angle = Math.atan2(mousePos.y - cy, mousePos.x - cx);

    setLocalPlayer((prev) => {
      if (prev.weaponAngle === angle) return prev;
      return { ...prev, weaponAngle: angle };
    });
  }, [
    mousePos.x, // only re-run when mouse actually moves
    mousePos.y,
    localPlayer.x, // or when the player itself walks
    localPlayer.y,
  ]);

  // Shoot projectile
  const fireProjectile = () => {
    const me = localPlayerRef.current;
    if (!me) return;

    const startX = me.x + PLAYER_SIZE / 2;
    const startY = me.y + PLAYER_SIZE / 2;
    const dx = mousePos.x - startX;
    const dy = mousePos.y - startY;
    const len = Math.hypot(dx, dy) || 1;

    socket.emit("player-update", {
      roomId,
      x: me.x,
      y: me.y,
      weaponAngle: me.weaponAngle,
      projectile: {
        from: { x: startX, y: startY },
        dir: { x: dx / len, y: dy / len },
      },
    });
    setShootFrame(0);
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
        setLocalPlayer((prev) => ({
          ...prev,
          weapon: me.weapon,
          health: me.health,
        }));
      }
    };
    socket.on("player-update", handleUpdate);
    return () => socket.off("player-update", handleUpdate);
  }, [socket, playerName]);
  const me = allPlayers.find((p) => p.name === playerName) || {};
  return (
    <div className="game">
      <Shop money={money} setMoney={setMoney} currentWeapon={me.weapon} />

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
        {allPlayers.map((p) => {
          const isLocal = p.name === playerName;
          const playerData = isLocal ? localPlayer : p;

          return (
            <Player
              key={playerData.id}
              player={{
                id: playerData.id,
                position: { x: playerData.x, y: playerData.y },
                name: playerData.name,
                health: playerData.health,
                weapon: playerData.weapon,
                _shootFrame: playerData._shootFrame,
              }}
              isLocal={isLocal}
              weapon={playerData.weapon}
              weaponAngle={playerData.weaponAngle}
              isMoving={playerData.isMoving}
              keys={keysRef}
              shootFrame={isLocal ? shootFrame : null}
              setShootFrame={isLocal ? setShootFrame : () => {}}
            />
          );
        })}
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
              backgroundColor: "#ffea00", // yellow for a nice tracer effect
              borderRadius: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default Game;
