import React, { useEffect, useState, useRef, useCallback } from "react";
import { useGame } from "./GameContext";
import Player from "./Player";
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
import "./Game.css";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const RUN_SPEED = 6;
const WALK_SPEED = 4.5;
const GAME_DURATION = 1 * 60;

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
  const lastAngleUpdateTime = useRef(0);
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

  // Game timer logic
  useEffect(() => {
    if (timeLeft <= 0) {
      setGameEnded(true);
      socket.emit("game-ended", { roomId });
      return;
    }
    
    const timerId = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    
    return () => clearInterval(timerId);
  }, [timeLeft, socket, roomId]);

  // Tab key listener for scoreboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setShowScoreboard(true);
      }
    };
    
    const handleKeyUp = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setShowScoreboard(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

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
    weaponFireRates: WEAPON_FIRERATES,
    socket,
    roomId,
    mousePosRef,
    isPaused: isPaused || isMenuOpen
  });

  // Calculate weapon angle based on mouse position
  useEffect(() => {
    const now = Date.now();
    if (now - lastAngleUpdateTime.current < 16) {
      return; // Exit early if we updated too recently
    }
    const me = localPlayerRef.current;
    if (!me || me.isDead) return;

    const cx = me.x + PLAYER_SIZE / 2;
    const cy = me.y + PLAYER_SIZE / 2;
    const angle = Math.atan2(
      mousePosRef.current.y - cy,
      mousePosRef.current.x - cx
    );

    if (localPlayerRef.current.weaponAngle !== angle) {
      // 1. Update the local state immediately for a responsive feel.
      setLocalPlayer((prev) => ({ ...prev, weaponAngle: angle }));

      // 2. **FIX:** Emit the new angle to the server so other players can see it.
      socket.emit("player-update", {
        roomId,
        weaponAngle: angle,
      });
      
      lastAngleUpdateTime.current = now;
    }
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

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle server updates
  useEffect(() => {
    const showNotification = (msg) => {
        notificationId.current += 1;
        setNotificationMessage(`${msg}#${notificationId.current}`);
    }
  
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
            isDead: me.isDead,
            kills: me.kills || prev.kills || 0,
            deaths: me.deaths || prev.deaths || 0
          };
          if (typeof me.weapon === "string") {
            next.weapon = me.weapon;
          }
          return next;
        });
      }
    };

    const handleGamePaused = ({ playerName: pauser }) => {
      setIsPaused(true);
      showNotification(`${pauser} paused the game.`);
    };

    const handleGameResumed = ({ playerName: resumer }) => {
      setIsPaused(false);
      setIsMenuOpen(false);
      showNotification(`${resumer} resumed the game.`);
    };

    const handlePlayerQuit = ({ playerName: quitter }) => {
      showNotification(`${quitter} has left the game.`);
    };

    socket.on("player-update", handleUpdate);
    
    const handleGameEnded = () => {
      setGameEnded(true);
    };
    socket.on("game-ended", handleGameEnded);
    
    socket.on("game-paused", handleGamePaused);
    socket.on("game-resumed", handleGameResumed);
    socket.on("player-quit", handlePlayerQuit);

    return () => {
      {
      socket.off("player-update", handleUpdate);
      socket.off("game-ended", handleGameEnded);
    };
      socket.off("game-paused", handleGamePaused);
      socket.off("game-resumed", handleGameResumed);
      socket.off("player-quit", handlePlayerQuit);
    };
  }, [socket, playerName]);

  useEffect(() => {
    const handleGameRestart = () => {
      // Reset timer
      setTimeLeft(GAME_DURATION);
      // Reset game ended state
      setGameEnded(false);
      // Hide scoreboard
      setShowScoreboard(false);
      
      // Reset player state
      setLocalPlayer(prev => ({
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

  const handlePause = useCallback(() => socket.emit("pause-game", { roomId, playerName }), [socket, roomId, playerName]);
  const handleResume = useCallback(() => socket.emit("resume-game", { roomId, playerName }), [socket, roomId, playerName]);
  const handleQuit = useCallback(() => {
    socket.disconnect();
  }, [socket]);
  
  const pauseOverlay = isPaused && !isMenuOpen && (
    <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2rem', zIndex: 99 }}>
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
        <div className="game-timer">
          {formatTime(timeLeft)}
        </div>
        
        {isMenuOpen && <InGameMenu isPaused={isPaused} onPause={handlePause} onResume={handleResume} onQuit={handleQuit} />}
        {pauseOverlay}
        <Notification message={notificationMessage} />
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
                kills: playerData.kills || 0,
                deaths: playerData.deaths || 0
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
      </div>
    </div>
  );
}

export default Game;