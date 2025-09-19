import React, { useEffect, useState, useRef } from "react";
import { useGame } from "./GameContext";
import Player from "./Player";
import useKeyboard from "../hooks/useKeyboard";
import useMousePosition from "../hooks/useMousePosition";
import useMovement from "../hooks/useMovement";
import useWeaponShooting from "../hooks/useWeaponShooting";
import Shop from "./Shop";
import Tracers from "./Tracers";
import RespawnScreen from "./RespawnScreen";
import "./Game.css";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const RUN_SPEED = 6;
const WALK_SPEED = 4.5;

//Firerate delays in ms
const WEAPON_FIRERATES = {
  pistol: 500,
  rifle: 150,
  shotgun: 800,
};

function Game() {
  const { socket, playerName, roomId, players } = useGame();

  const [shootFrame, setShootFrame] = useState(null);

  const gameAreaRef = useRef(null);
  // States
  const [allPlayers, setAllPlayers] = useState(players);
  const [projectiles, setProjectiles] = useState([]);
  const [money, setMoney] = useState(500);
  const [localPlayer, setLocalPlayer] = useState(() => {
    const me = players.find((p) => p.name === playerName) || {};
    return {
      name: playerName,
      x: 100,
      y: 100,
      health: 100,
      weapon: "pistol",
      weaponAngle: 0,
      isMoving: 0,
      isDead: false,
      _shootFrame: null,
      ...me,
    };
  });
  // Mouse position from custom hook
  const mousePos = useMousePosition(gameAreaRef);

  // Refs
  const localPlayerRef = useRef(localPlayer);
  // Keyboard input from custom hook
  const keysRef = useKeyboard();
  const mousePosRef = useRef(mousePos);

  // Keep mousePosRef in sync
  useEffect(() => {
    mousePosRef.current = mousePos;
  }, [mousePos]);

  // Keep localPlayerRef in sync
  useEffect(() => {
    localPlayerRef.current = localPlayer;
  }, [localPlayer]);

  // Movement logic from the custom hook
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

  useWeaponShooting({
    gameAreaRef,
    localPlayerRef,
    weaponFireRates: WEAPON_FIRERATES,
    socket,
    roomId,
    mousePosRef,
  });

  // Calculate weapon angle based on mouse position
  useEffect(() => {
    const me = localPlayerRef.current;
    if (!me || me.isDead) return;

    const cx = me.x + PLAYER_SIZE / 2;
    const cy = me.y + PLAYER_SIZE / 2;
    const angle = Math.atan2(
      mousePosRef.current.y - cy,
      mousePosRef.current.x - cx
    );

    setLocalPlayer((prev) => {
      if (prev.weaponAngle === angle) return prev;
      return { ...prev, weaponAngle: angle };
    });
  }, [
    mousePos.x,
    mousePos.y,
    localPlayer.x,
    localPlayer.y,
  ]);

  // Handle respawn button click
  const handleRespawn = () => {
    socket.emit("player-respawn", { roomId });
  };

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
        setLocalPlayer((prev) => {
          const next = { 
            ...prev, 
            health: me.health,
            isDead: me.isDead
          };
          if (typeof me.weapon === "string") {
            next.weapon = me.weapon;
          }
          return next;
        });
      }
    };
    socket.on("player-update", handleUpdate);
    return () => socket.off("player-update", handleUpdate);
  }, [socket, playerName]);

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
        {allPlayers.map((p) => {
          if (p.isDead) return null;
          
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
                isDead: playerData.isDead,
                _shootFrame: playerData._shootFrame,
              }}
              isLocal={isLocal}
              weapon={playerData.weapon}
              weaponAngle={playerData.weaponAngle}
              isMoving={playerData.isMoving}
              keys={keysRef}
              shootFrame={isLocal ? shootFrame : null}
              setShootFrame={isLocal ? setShootFrame : () => {}}
              playerSize={PLAYER_SIZE}
            />
          );
        })}
        <Tracers projectiles={projectiles} />
        
        {/* Only show shop for living players */}
        {!localPlayer.isDead && (
          <Shop
            money={money}
            setMoney={setMoney}
            currentWeapon={localPlayerRef.current.weapon}
            keysRef={keysRef}
            onEquip={(w) => {
              setLocalPlayer((p) => ({ ...p, weapon: w }));
            }}
          />
        )}
        
        {localPlayer.isDead && (
          <RespawnScreen onRespawn={handleRespawn} />
        )}
      </div>
    </div>
  );
}

export default Game;