import React, { useEffect, useState, useRef, useCallback } from "react";
import { useGame } from "./GameContext";
import Player from "./Player";
import useGameEvents from "../hooks/useGameEvents";
import useKeyboard from "../hooks/useKeyboard";
import useMousePosition from "../hooks/useMousePosition";
import useMovement from "../hooks/useMovement";
import useWeaponShooting from "../hooks/useWeaponShooting";
import Shop from "./Shop";
import Tracers from "./Tracers";
import RespawnScreen from "./RespawnScreen";
import Scoreboard from "./Scoreboard";
import InGameMenu from "./InGameMenu";
import Notification from "./Notification";
import Chest from "./Chest";
import coinSound from "/assets/coin.mp3?url";
import { playGameMusic, stopMusic } from "../utils/musicManager";
import "./Game.css";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const RUN_SPEED = 6;
const WALK_SPEED = 4.5;
const GAME_DURATION = 3 * 60;
const MAX_CHESTS = 5;

const coinAudio = new Audio(coinSound);

//Firerate delays in ms
const WEAPON_FIRERATES = {
  pistol: 500,
  rifle: 150,
  shotgun: 800,
};

function Game() {
  const { socket, playerName, roomId, players } = useGame();

  const [shootFrame, setShootFrame] = useState(null);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [gameEnded, setGameEnded] = useState(false);

  const gameAreaRef = useRef(null);
  // States
  const [allPlayers, setAllPlayers] = useState(players);
  const [chestLocations, setChestLocations] = useState([]);
  const [projectiles, setProjectiles] = useState([]);
  const [money, setMoney] = useState(0);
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
      kills: 0,
      deaths: 0,
      ...me,
    };
  });

  const [isPaused, setIsPaused] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");
  const notificationId = useRef(0);

  // Mouse position from custom hook
  const mousePos = useMousePosition(gameAreaRef);

  // Refs
  const localPlayerRef = useRef(localPlayer);
  // Keyboard input from custom hook
  const { keysRef, tick } = useKeyboard();
  const mousePosRef = useRef(mousePos);

  // Keep mousePosRef in sync
  useEffect(() => {
    mousePosRef.current = mousePos;
  }, [mousePos]);

  // Keep localPlayerRef in sync
  useEffect(() => {
    localPlayerRef.current = localPlayer;
  }, [localPlayer]);

  useEffect(() => {
    playGameMusic(0.6); //60% Loudness
    return () => {
      stopMusic();
    };
  }, []);

  // Game timer logic
  useEffect(() => {
    if (chestLocations.length !== MAX_CHESTS) {
      socket.emit("request-chests", { roomId });
    }
    if (timeLeft <= 0) {
      setGameEnded(true);
      socket.emit("game-ended", { roomId });
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, socket, roomId]);

  // Tab key listener for scoreboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        setShowScoreboard(true);
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        setShowScoreboard(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useGameEvents({
    socket,
    playerName,
    notificationId,
    gameEnded,
    setAllPlayers,
    setProjectiles,
    setLocalPlayer,
    setChestLocations,
    setGameEnded,
    setIsPaused,
    setIsMenuOpen,
    setNotificationMessage,
  });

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
    roomId,
    isPaused || isMenuOpen
  );

  useWeaponShooting({
    gameAreaRef,
    localPlayerRef,
    localPlayer,
    weaponFireRates: WEAPON_FIRERATES,
    socket,
    roomId,
    mousePosRef,
    isPaused: isPaused || isMenuOpen,
    setLocalPlayer,
  });

  //If player presses E near a chest, remove it and give money
  useEffect(() => {
    if (localPlayer.isDead || isPaused || isMenuOpen) return;
    const keys = keysRef.current;
    if (keys.keye) {
      const me = localPlayerRef.current;
      const chestIndex = chestLocations.findIndex((chest) => {
        const dist = Math.hypot(
          me.x + PLAYER_SIZE / 2 - (chest.x + 16),
          me.y + PLAYER_SIZE / 2 - (chest.y + 16)
        );
        return dist < 50 && chest.state === 1; // Only interact with open chests
      });
      // If near a chest remove it and give money
      if (chestIndex !== -1) {
        const clone = coinAudio.cloneNode();
        clone.play().catch(() => {});
        const newChests = [...chestLocations];
        newChests.splice(chestIndex, 1);
        setChestLocations(newChests);
        setMoney((prev) => prev + 12.5);
        socket.emit("request-chests", { roomId, chestLocations: newChests });
      }
    }
  }, [tick]);

  // Handle respawn button click
  const handleRespawn = () => {
    socket.emit("player-respawn", { roomId });
  };

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  useEffect(() => {
    const handleGameRestart = () => {
      // Reset timer
      setTimeLeft(GAME_DURATION);
      // Reset game ended state
      setGameEnded(false);
      // Hide scoreboard
      setShowScoreboard(false);
      setMoney(0);

      // Reset player state
      setLocalPlayer((prev) => ({
        ...prev,
        health: 100,
        isDead: false,
        kills: 0,
        deaths: 0,
      }));
    };

    socket.on("game-restarted", handleGameRestart);

    return () => {
      socket.off("game-restarted", handleGameRestart);
    };
  }, [socket, GAME_DURATION]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Escape") setIsMenuOpen((prev) => !prev);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handlePause = useCallback(
    () => socket.emit("pause-game", { roomId, playerName }),
    [socket, roomId, playerName]
  );
  const handleResume = useCallback(
    () => socket.emit("resume-game", { roomId, playerName }),
    [socket, roomId, playerName]
  );
  const handleQuit = useCallback(() => {
    socket.emit("leave-room", { roomId });
  }, [socket]);

  const pauseOverlay = isPaused && !isMenuOpen && (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.5)",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "2rem",
        zIndex: 99,
      }}
    >
      Game Paused
    </div>
  );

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
        {/* Game Timer */}
        <div className="game-timer">{formatTime(timeLeft)}</div>

        {isMenuOpen && (
          <InGameMenu
            isPaused={isPaused}
            onPause={handlePause}
            onResume={handleResume}
            onQuit={handleQuit}
          />
        )}
        {pauseOverlay}
        <Notification message={notificationMessage} />
        {allPlayers.map((p) => {
          // use server field to decide visibility
          if (p.isDead) return null;

          // identify local player by socket id (not by name)
          const isLocal = p.id === socket.id;

          // take authoritative position and core state from server's player object
          const authoritative = p;

          // apply local-only overrides (if any) but NOT position/health/isDead
          const playerData = {
            ...authoritative,
            // only override non-authoritative, purely local fields:
            weaponAngle: isLocal
              ? localPlayer.weaponAngle
              : authoritative.weaponAngle,
            _shootFrame: isLocal
              ? localPlayer._shootFrame
              : authoritative._shootFrame,
          };

          return (
            <Player
              key={authoritative.id}
              player={{
                id: playerData.id,
                position: isLocal
                  ? { x: localPlayer.x, y: localPlayer.y } // Use the locations gotten from useMovement.js
                  : { x: playerData.x, y: playerData.y }, // server interpolated locations for other players
                name: playerData.name,
                health: playerData.health,
                weapon: playerData.weapon,
                isDead: playerData.isDead,
                _shootFrame: playerData._shootFrame,
                kills: playerData.kills || 0,
                deaths: playerData.deaths || 0,
              }}
              isLocal={isLocal}
              weapon={playerData.weapon}
              weaponAngle={playerData.weaponAngle}
              isMoving={isLocal ? localPlayer.isMoving : playerData.isMoving}
              keys={keysRef}
              shootFrame={isLocal ? shootFrame : null}
              setShootFrame={isLocal ? setShootFrame : () => {}}
              playerSize={PLAYER_SIZE}
            />
          );
        })}
        <Tracers projectiles={projectiles} />
        {/* Only show shop for living players */}
        {!localPlayer.isDead && !gameEnded && (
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

        {localPlayer.isDead && !gameEnded && (
          <RespawnScreen onRespawn={handleRespawn} />
        )}

        {/* Show scoreboard when Tab is pressed or game has ended */}
        <Scoreboard
          players={allPlayers}
          isVisible={showScoreboard || gameEnded}
          gameEnded={gameEnded}
        />
        <Chest chestLocations={chestLocations} />
      </div>
    </div>
  );
}

export default Game;
