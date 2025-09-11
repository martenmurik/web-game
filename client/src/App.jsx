import React, { useState, useEffect } from "react";
import Lobby from "./components/Lobby";
import { io } from "socket.io-client";
import { GameProvider } from "./components/GameContext";
import Game from "./components/Game";

const socket = io(import.meta.env.VITE_SERVER_URL || "http://localhost:3001");

function App() {
  const [roomId, setRoomId] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState([]);
  const [playerName, setPlayerName] = useState("");
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    const handlePlayerUpdate = ({ players: playersArr }) => {
      setPlayers(playersArr);

      // If local player is no longer in the room, reset lobby state
      if (playerName && !playersArr.some((p) => p.name === playerName)) {
        setRoomId(null);
        setIsHost(false);
        setPlayers([]);
        setPlayerName("");
        setGameStarted(false);
      }
    };

    socket.on("player-update", handlePlayerUpdate);
    return () => {
      socket.off("player-update", handlePlayerUpdate);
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
        />
      ) : (
        <Game />
      )}
    </GameProvider>
  );
}

export default App;
