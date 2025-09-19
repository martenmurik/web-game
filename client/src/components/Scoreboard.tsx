import React, { useState, useEffect } from "react";
import "./Scoreboard.css";
import { useGame } from "./GameContext";

interface Player {
  id: string;
  name: string;
  kills?: number;
  deaths?: number;
  votedContinue?: boolean;
}

interface ScoreboardProps {
  players: Player[];
  isVisible: boolean;
  gameEnded?: boolean;
}

export default function Scoreboard({ players, isVisible, gameEnded = false }: ScoreboardProps) {
  const { socket, roomId, playerName } = useGame();
  const [hasVoted, setHasVoted] = useState(false);
  const [votesCount, setVotesCount] = useState(0);
  
  // Calculate votes
  useEffect(() => {
    if (players && players.length > 0) {
      const votes = players.filter(p => p.votedContinue).length;
      setVotesCount(votes);
      
      // Check if current player has already voted
      const currentPlayer = players.find(p => p.name === playerName);
      if (currentPlayer?.votedContinue) {
        setHasVoted(true);
      } else {
        setHasVoted(false); // Reset when player's vote is reset
      }
    }
  }, [players, playerName]);
  
  // Reset vote status when game restarts
  useEffect(() => {
    const handleGameRestart = () => {
      setHasVoted(false);
    };
    
    socket.on("game-restarted", handleGameRestart);
    
    return () => {
      socket.off("game-restarted", handleGameRestart);
    };
  }, [socket]);

    // Handle return to lobby
  const handleReturnToLobby = () => {
    if (socket && roomId) {
      socket.emit("leave-room", { roomId });
    }
    window.location.reload();
  };
  
  // Handle vote to continue
  const handleContinueVote = () => {
    if (socket && roomId) {
      socket.emit("player-continue-vote", { roomId });
      setHasVoted(true);
    }
  };
  
  if (!isVisible) return null;
  
  // Sort players by kills (highest first)
  const sortedPlayers = [...players].sort((a, b) => 
    (b.kills || 0) - (a.kills || 0)
  );
  
  return (
    <div className="scoreboard-overlay">
      <div className="scoreboard-container">
        {gameEnded && (
          <div className="game-over-banner">
            <h1>Game Over!</h1>
            <p>Time's up!</p>
          </div>
        )}
        
        <div className="scoreboard">
          <h2>Scoreboard</h2>
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Kills</th>
                <th>Deaths</th>
                <th>K/D</th>
                {gameEnded && <th>Vote</th>}
              </tr>
            </thead>
            <tbody>
              {sortedPlayers.map((player, index) => (
                <tr key={player.id} className={index === 0 && gameEnded ? "winner" : ""}>
                  <td>{index + 1}</td>
                  <td>{player.name}</td>
                  <td>{player.kills || 0}</td>
                  <td>{player.deaths || 0}</td>
                  <td>
                    {player.deaths ? 
                      ((player.kills || 0) / player.deaths).toFixed(2) : 
                      player.kills || 0}
                  </td>
                  {gameEnded && (
                    <td>
                      {player.votedContinue ? 
                        <span className="voted-yes">✓</span> : 
                        <span className="voted-no">·</span>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          
          {gameEnded && (
            <div className="game-over-controls">
              <button 
                className={`continue-button ${hasVoted ? 'voted' : ''}`}
                onClick={handleContinueVote}
                disabled={hasVoted}
              >
                Keep Playing ({votesCount}/{players.length})
              </button>
              <button className="return-button" onClick={handleReturnToLobby}>
                Return to Lobby
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}