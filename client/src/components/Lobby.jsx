import React, { useState, useEffect } from "react";
import "./Lobby.css";
import click from "/assets/click.wav?url";
import { playLobbyMusic, stopMusic, fadeInMusic } from "../utils/musicManager";

const clickAudio = new Audio(click);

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
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    playLobbyMusic(); // starts muted
    const unlock = () => {
      fadeInMusic();
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("click", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      stopMusic();
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const playClickSound = (audio) => {
    const clone = audio.cloneNode();
    clone.play().catch(() => {});
  };

  const createRoom = () => {
    playClickSound(clickAudio);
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
    playClickSound(clickAudio);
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
    playClickSound(clickAudio);
    socket.emit("start-game", roomId);
  };

  const leaveRoom = () => {
    playClickSound(clickAudio);
    socket.emit("leave-room", { roomId });
    setRoomId(null);
    setIsHost(false);
    setPlayerName("");
    setError("");
  };

  const copyRoomId = () => {
    playClickSound(clickAudio);
    if (roomId) {
      navigator.clipboard.writeText(roomId).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
    }
  };

  return (
    <div className="lobby-container">
      <h1 className="lobby-title"> Lobby</h1>
      <h2 className="lobby-subtitle">
        {roomId ? (
          <>
            Room ID: <span className="room-id">{roomId}</span>
            <button className="lobby-btn copy" onClick={copyRoomId}>
              {copied ? "Copied!" : "Copy ID"}
            </button>
          </>
        ) : (
          <></>
        )}
      </h2>

      {!roomId && (
        <div className="lobby-actions">
          <input
            className="lobby-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name..."
          />
          <button
            className="lobby-btn create"
            onClick={createRoom}
            disabled={!name.trim()}
          >
            Create Room
          </button>

          <input
            className="lobby-input"
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value)}
            placeholder="Enter Room ID"
          />
          <button
            className="lobby-btn join"
            onClick={joinRoom}
            disabled={!name.trim() || !joinRoomId.trim()}
          >
            Join Room
          </button>
        </div>
      )}

      {error && <p className="lobby-error">{error}</p>}

      {roomId && (
        <div className="lobby-room">
          <h3 className="players-title">List of players:</h3>
          <ul className="players-list">
            {players.map((p) => (
              <li key={p.id} className="player-item">
                {p.name}
              </li>
            ))}
          </ul>

          <div className="lobby-buttons">
            {isHost && players.length >= 2 && (
              <button className="lobby-btn start" onClick={startGame}>
                Start game
              </button>
            )}
            <button className="lobby-btn leave" onClick={leaveRoom}>
              Leave
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Lobby;
