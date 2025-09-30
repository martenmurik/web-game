import React, { useState, useEffect } from "react";
import Lobby from "./components/Lobby";
import { io } from "socket.io-client";
import { GameProvider } from "./components/GameContext";
import Game from "./components/Game";
import ShowKeybinds from "./components/ShowKeybinds.jsx";
import FPSCounter from "./components/FpsCounter.jsx";

const socket = io(import.meta.env.VITE_SERVER_URL || "http://localhost:3001");

function App() {
  const [roomId, setRoomId] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState([]);
  const [playerName, setPlayerName] = useState("");
  const [gameStarted, setGameStarted] = useState(false);
  const [error, setError] = useState("");

  const resetLobbyState = () => {
    setRoomId(null);
    setIsHost(false);
    setPlayers([]);
    setGameStarted(false);
    setError("");
  };

  useEffect(() => {
    const handlePlayerUpdate = ({ players: playersArr }) => {
      setPlayers(playersArr);

      // If local player is no longer in the room, reset lobby state
      if (playerName && !playersArr.some((p) => p.name === playerName)) {
        resetLobbyState();
        setPlayerName("");
      }
    };

    const handleDisconnect = () => {
      console.log("Disconnected from server, returning to lobby.");
      resetLobbyState();
    };

    socket.on("player-update", handlePlayerUpdate);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("player-update", handlePlayerUpdate);
      socket.off("disconnect", handleDisconnect);
    };
  }, [playerName]);

  useEffect(() => {
    const handleGameStart = () => setGameStarted(true);
    socket.on("game-started", handleGameStart);
    return () => socket.off("game-started", handleGameStart);
  }, []);

  const gameContextValue = {
    socket,
    roomId,
    players,
    setPlayers,
    isHost,
    setIsHost,
    playerName,
    setPlayerName,
    setRoomId,
    setGameStarted,
  };

  //Wrap the entire app in GameProvider so that components wrapped in it can access the values in gameContextValue
  return (
    <GameProvider value={gameContextValue}>
      {!gameStarted ? (
        <Lobby
          socket={socket}
          setRoomId={setRoomId}
          setIsHost={setIsHost}
          players={players}
          roomId={roomId}
          isHost={isHost}
          setPlayerName={setPlayerName}
          error={error}
          setError={setError}
        />
      ) : (
        <>
          <ShowKeybinds />
          <Game />
          <FPSCounter />
        </>
      )}
    </GameProvider>
  );
}

export default App;
