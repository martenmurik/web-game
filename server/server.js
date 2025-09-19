const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// Match the client-side constants
const MAP_WIDTH = 960;
const MAP_HEIGHT = 640;
const PLAYER_SIZE = 40;
const PROJECTILE_SPEED = 40;
const GAME_DURATION = 1 * 60;

const rooms = {}; // { roomId: { hostId, players: [...], projectiles: [...], gameStartTime: timestamp } }

// Generate random spawn position
function getRandomSpawnPosition() {
  return {
    x: Math.random() * (MAP_WIDTH - 128) + 64,
    y: Math.random() * (MAP_HEIGHT - 160) + 96,
  };
}

// Helper for projectile movement and collision
function updateProjectiles(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  room.projectiles = room.projectiles || [];

  // Move projectiles
  room.projectiles.forEach((proj) => {
    proj.x += proj.dir.x * PROJECTILE_SPEED;
    proj.y += proj.dir.y * PROJECTILE_SPEED;
  });

  // Collision detection with current player positions
  room.projectiles.forEach((proj) => {
    room.players.forEach((p) => {
      if (
        !p.isDead &&
        p.id !== proj.ownerId &&
        Math.hypot(
          p.x + PLAYER_SIZE / 2 - proj.x,
          p.y + PLAYER_SIZE / 2 - proj.y
        ) < 25
      ) {
        const prevHealth = p.health || 100;
        p.health = Math.max(0, prevHealth - 20);
        proj.hit = true;
        console.log(`Player ${p.name} hit! Health: ${p.health}`);
        
        // Mark player as dead if health reaches 0
        if (p.health <= 0) {
          p.isDead = true;
          p.deaths = (p.deaths || 0) + 1;
          console.log(`Player ${p.name} died!`);
          
          // Find shooter and increment kills
          const shooter = room.players.find(shooter => shooter.id === proj.ownerId);
          if (shooter) {
            shooter.kills = (shooter.kills || 0) + 1;
            console.log(`Player ${shooter.name} got a kill! Kills: ${shooter.kills}`);
          }
        }
      }
    });
  });

  // Remove projectiles that hit or are out of bounds
  room.projectiles = room.projectiles.filter(
    (proj) =>
      !proj.hit &&
      proj.x >= 0 &&
      proj.x <= MAP_WIDTH &&
      proj.y >= 0 &&
      proj.y <= MAP_HEIGHT
  );
}

// Helper to emit player state
const emitPlayers = (roomId) => {
  const room = rooms[roomId];
  if (room) {
    io.to(roomId).emit("player-update", {
      players: room.players,
      projectiles: room.projectiles || [],
    });
  }
};

// Helper to restart game
function restartGame(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  // Reset game time
  room.gameStartTime = Date.now();
  
  // Reset player states
  room.players.forEach(p => {
    const spawnPos = getRandomSpawnPosition();
    p.x = spawnPos.x;
    p.y = spawnPos.y;
    p.health = 100;
    p.isDead = false;
    p.kills = 0;
    p.deaths = 0;
    p.votedContinue = false; // Reset votes
  });
  
  // Clear projectiles
  room.projectiles = [];
  
  // Notify clients that game is restarting
  console.log(`Game restarted in room ${roomId}`);
  io.to(roomId).emit("game-restarted");
  emitPlayers(roomId);
}

io.on("connection", (socket) => {
  console.log("New client:", socket.id);

  // Create a new room
  socket.on("create-room", ({ playerName }, callback) => {
    if (!playerName) return callback({ error: "Player name is required" });

    const roomId = Math.random().toString(36).substr(2, 6);
    rooms[roomId] = {
      hostId: socket.id,
      players: [
        {
          id: socket.id,
          name: playerName,
          isHost: true,
          x: 100,
          y: 100,
          health: 100,
          isDead: false,
          kills: 0,
          deaths: 0,
          votedContinue: false,
        },
      ],
      projectiles: [],
    };
    socket.join(roomId);
    callback({ roomId });
    emitPlayers(roomId);
  });

  // Join an existing room
  socket.on("join-room", ({ roomId, playerName }, callback) => {
    if (!playerName) return callback({ error: "Player name is required" });
    if (!roomId) return callback({ error: "Room id is required" });

    const room = rooms[roomId];
    if (!room) return callback({ error: "Room not found" });
    if (room.players.find((p) => p.name === playerName))
      return callback({ error: "Name taken" });
    if (room.players.length >= 4) return callback({ error: "Room is full" });

    const spawnPos = getRandomSpawnPosition();
    
    room.players.push({
      id: socket.id,
      name: playerName,
      isHost: false,
      x: spawnPos.x,
      y: spawnPos.y,
      health: 100,
      isDead: false,
      weapon: "pistol",
      weaponAngle: 0,
      isMoving: 0,
      _shootFrame: null,
      kills: 0,
      deaths: 0,
      votedContinue: false,
    });
    socket.join(roomId);
    emitPlayers(roomId);
    callback({});
  });

  // Handle player respawn
  socket.on("player-respawn", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;
    
    const spawnPos = getRandomSpawnPosition();
    
    player.isDead = false;
    player.health = 100;
    player.x = spawnPos.x;
    player.y = spawnPos.y;
    
    console.log(`Player ${player.name} respawned at ${player.x}, ${player.y}`);
    emitPlayers(roomId);
  });

  // Start game
  socket.on("start-game", (roomId) => {
    const room = rooms[roomId];
    if (room) {
      // Reset any previous votes
      room.players.forEach(p => {
        p.votedContinue = false;
      });
      
      room.gameStartTime = Date.now();
      io.to(roomId).emit("game-started");
    }
  });

  // End game
  socket.on("game-ended", ({ roomId }) => {
    io.to(roomId).emit("game-ended");
  });

  // Player votes to continue
  socket.on("player-continue-vote", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    // Mark this player as voted
    player.votedContinue = true;
    console.log(`Player ${player.name} voted to continue in room ${roomId}`);
    
    // Check if all players have voted
    const allVoted = room.players.every(p => p.votedContinue);
    
    // If everyone has voted, restart the game
    if (allVoted) {
      console.log(`All players voted to continue in room ${roomId}. Restarting game.`);
      restartGame(roomId);
    } else {
      // Just update player states to show the vote
      emitPlayers(roomId);
    }
  });

  // Leave room
  socket.on("leave-room", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;
    
    // Remove player from room
    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex !== -1) {
      const leavingPlayer = room.players[playerIndex];
      console.log(`Player ${leavingPlayer.name} left room ${roomId} manually`);
      
      room.players.splice(playerIndex, 1);
      
      // If room is now empty, delete it
      if (room.players.length === 0) {
        console.log(`Room ${roomId} deleted - no players remaining after leave`);
        delete rooms[roomId];
      } else {
        // Reassign host if needed
        if (leavingPlayer.isHost && room.players.length > 0) {
          room.players[0].isHost = true;
          room.hostId = room.players[0].id;
          console.log(`${room.players[0].name} is now host of room ${roomId} after leave`);
        }
        
        // Check if everyone remaining has voted to continue
        if (room.players.length > 0 && room.players.every(p => p.votedContinue)) {
          restartGame(roomId);
        } else {
          // Just broadcast player update
          emitPlayers(roomId);
        }
      }
    }
    
    socket.leave(roomId);
  });

  // Pause game
  socket.on("pause-game", ({ roomId, playerName }) => {
    const room = rooms[roomId];
    if (room && !room.paused) {
      room.paused = true;
      room.pausedBy = playerName;
      io.to(roomId).emit("game-paused", { playerName });
    }
  });

  // Resume Game
  socket.on("resume-game", ({ roomId, playerName }) => {
    const room = rooms[roomId];
    if (room && room.paused) {
      room.paused = false;
      room.pausedBy = null;
      io.to(roomId).emit("game-resumed", { playerName });
    }
  });

  // Unified player update: movement, shooting, projectile, animation
  socket.on(
    "player-update",
    ({ roomId, x, y, projectiles = [], isMoving, weaponAngle, weapon }) => {
      const room = rooms[roomId];
      if (!room || room.paused) return;

      const player = room.players.find((p) => p.id === socket.id);
      if (!player) return;
      
      // Don't process movement updates for dead players
      if (player.isDead) return;

      let shouldBroadcast = false;

      // 1) Update position
      if (typeof x === "number" && typeof y === "number") {
        player.x = Math.max(32, Math.min(MAP_WIDTH - PLAYER_SIZE - 32, x));
        player.y = Math.max(64, Math.min(MAP_HEIGHT - PLAYER_SIZE - 32, y));
        shouldBroadcast = true;
      }

      // 2) Update movement state (for feet animation)
      if (typeof isMoving === "number" && player.isMoving !== isMoving) {
        player.isMoving = isMoving;
        shouldBroadcast = true;
      }

      // 3) Update weapon angle (for torso rotation)
      if (
        typeof weaponAngle === "number" &&
        player.weaponAngle !== weaponAngle
      ) {
        player.weaponAngle = weaponAngle;
        shouldBroadcast = true;
      }

      // 4) Handle projectile firing
      if (Array.isArray(projectiles) && projectiles.length) {
        room.projectiles = room.projectiles || [];
        projectiles.forEach((p) => {
          room.projectiles.push({
            x: p.from.x,
            y: p.from.y,
            dir: p.dir,
            ownerId: socket.id,
          });
        });
        shouldBroadcast = true;
      }

      // 5) Update weapon
      if (typeof weapon === "string" && player.weapon !== weapon) {
        player.weapon = weapon;
        shouldBroadcast = true;
      }

      // 6) Broadcast out if any state changed
      if (shouldBroadcast) {
        emitPlayers(roomId);
      }
    }
  );

  // Disconnect
  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const playerIndex = room.players.findIndex((p) => p.id === socket.id);

      if (playerIndex !== -1) {
        const disconnectedPlayer = room.players[playerIndex];
        console.log(`Player ${disconnectedPlayer.name} left room ${roomId} (disconnected)`);

        // Notify remaining players that someone quit
        socket.to(roomId).emit("player-quit", { playerName: disconnectedPlayer.name });

        room.players.splice(playerIndex, 1);

        if (room.players.length === 0) {
          console.log(`Room ${roomId} deleted - no players remaining`);
          delete rooms[roomId];
        } else {
          // If host disconnected, make first remaining player the host
          if (disconnectedPlayer.isHost && room.players.length > 0) {
            room.players[0].isHost = true;
            room.hostId = room.players[0].id;
            console.log(
              `${room.players[0].name} is now host of room ${roomId}`
            );
          }
          
          // Check if everyone remaining has voted to continue
          if (room.players.length > 0 && room.players.every(p => p.votedContinue)) {
            console.log(`After player disconnected, all remaining players had voted to continue. Restarting game.`);
            restartGame(roomId);
          } else {
            emitPlayers(roomId);
          }
        }
        break;
      }
    }
  });
});

// Periodically update and broadcast projectiles for all rooms
setInterval(() => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    if (room && !room.paused && room.projectiles && room.projectiles.length > 0) {
      updateProjectiles(roomId);
      emitPlayers(roomId);
    }
  }
}, 33);

// Log room status periodically for debugging
setInterval(() => {
  const roomCount = Object.keys(rooms).length;
  if (roomCount > 0) {
    console.log(`Active rooms: ${roomCount}`);
    Object.entries(rooms).forEach(([roomId, room]) => {
      console.log(
        `  Room ${roomId}: ${room.players.length} players, ${room.projectiles.length} projectiles, votes: ${room.players.filter(p => p.votedContinue).length}/${room.players.length}`
      );
    });
  }
}, 10000); // Every 10 seconds

server.listen(3001, () => console.log("Server running on port 3001"));