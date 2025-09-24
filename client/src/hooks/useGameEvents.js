import { useEffect } from "react";

export default function useGameEvents({
  socket,
  playerName,
  setAllPlayers,
  setProjectiles,
  setLocalPlayer,
  setChestLocations,
  setGameEnded,
  setIsPaused,
  setIsMenuOpen,
  notificationId,
  setNotificationMessage,
}) {
  // Handle server updates
  useEffect(() => {
    const showNotification = (msg) => {
      notificationId.current += 1;
      setNotificationMessage(`${msg}#${notificationId.current}`);
    };

    const handleUpdate = ({
      players: updatedPlayers,
      projectiles: updatedProjectiles,
    }) => {
      setAllPlayers(updatedPlayers);
      setProjectiles(updatedProjectiles || []);

      const me = updatedPlayers.find((p) => p.id === socket.id);

      if (me) {
        setLocalPlayer((prev) => {
          const next = {
            ...prev,
            x: me.x,
            y: me.y,
            health: me.health,
            isDead: me.isDead,
            kills: me.kills || prev.kills || 0,
            deaths: me.deaths || prev.deaths || 0,
            isMoving: me.isMoving,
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

    socket.on("chest-update", (locations) => {
      setChestLocations(locations.chestLocations || []);
    });

    const handleGameEnded = () => {
      setGameEnded(true);
    };
    socket.on("game-ended", handleGameEnded);

    socket.on("game-paused", handleGamePaused);
    socket.on("game-resumed", handleGameResumed);
    socket.on("player-quit", handlePlayerQuit);

    return () => {
      socket.off("player-update", handleUpdate);
      socket.off("game-ended", handleGameEnded);
      socket.off("chest-update");
      socket.off("game-paused", handleGamePaused);
      socket.off("game-resumed", handleGameResumed);
      socket.off("player-quit", handlePlayerQuit);
    };
  }, [socket, playerName]);
}
