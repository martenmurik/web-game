import React, { useState } from "react";

function Lobby({
  socket,
  setRoomId,
  setIsHost,
  players,
  roomId,
  isHost,
  setPlayerName,
}) {
  const [name, setName] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [error, setError] = useState("");

  const createRoom = () => {
    socket.emit("create-room", { playerName: name }, ({ roomId, error }) => {
      if (error) setError(error);
      else {
        setRoomId(roomId);
        setIsHost(true);
        setPlayerName(name);
        setError("");
      }
    });
  };

  const joinRoom = () => {
    socket.emit(
      "join-room",
      { roomId: joinRoomId, playerName: name },
      ({ error }) => {
        if (error) setError(error);
        else {
          setRoomId(joinRoomId);
          setIsHost(false);
          setPlayerName(name);
          setError("");
        }
      }
    );
  };

  const startGame = () => {
    socket.emit("start-game", roomId);
  };

  return (
    <div>
      <h2>{roomId ? `Room ID: ${roomId}` : "Join or Create a Room"}</h2>

      {!roomId && (
        <>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
          <button onClick={createRoom} disabled={!name.trim()}>
            Create Room
          </button>
          <input
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value)}
            placeholder="Room ID"
          />
          <button
            onClick={joinRoom}
            disabled={!name.trim() || !joinRoomId.trim()}
          >
            Join Room
          </button>
        </>
      )}

      {error && <p style={{ color: "red" }}>{error}</p>}

      {roomId && (
        <>
          <h3>Players:</h3>
          <ul>
            {players.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
          {isHost && players.length >= 2 && (
            <button onClick={startGame}>Start Game</button>
          )}
        </>
      )}
    </div>
  );
}

export default Lobby;
