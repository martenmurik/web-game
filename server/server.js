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
const PROJECTILE_SPEED = 40; // Consistent projectile speed

const rooms = {}; // { roomId: { hostId, players: [...], projectiles: [...] } }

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
        p.id !== proj.ownerId &&
        Math.hypot(
          p.x + PLAYER_SIZE / 2 - proj.x,
          p.y + PLAYER_SIZE / 2 - proj.y
        ) < 25
      ) {
        p.health = Math.max(0, (p.health || 100) - 20);
        proj.hit = true;
        console.log(`Player ${p.name} hit! Health: ${p.health}`);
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

    room.players.push({
      id: socket.id,
      name: playerName,
      isHost: false,
      x: Math.random() * (960 - 64) + 32, // Random spawns for players. Margin: 960 -  (32 left + 32 right)
      y: Math.random() * (640 - 96) + 64, // Margin: 640 - (64 top + 32 bottom)
      health: 100, // New players start with full health
      weapon: "pistol", // Currently equipped weapon
      weaponAngle: 0, // Keep weapon angles in sync between clients
      isMoving: 0, // We need this to trigger walking animation 0 == standing, 1 == walking, 2 == running
      _shootFrame: null, //We need this to trigger shooting animation on other clients
    });
    socket.join(roomId);
    emitPlayers(roomId);
    callback({});
  });

  // Start game
  socket.on("start-game", (roomId) => {
    io.to(roomId).emit("game-started");
  });

  // Unified player update: movement, shooting, projectile, animation
  socket.on(
    "player-update",
    ({ roomId, x, y, projectiles = [], isMoving, weaponAngle, weapon }) => {
      const room = rooms[roomId];
      if (!room) return;

      const player = room.players.find((p) => p.id === socket.id);
      if (!player) return;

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
        console.log(`Player ${disconnectedPlayer.name} left room ${roomId}`);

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
          emitPlayers(roomId);
        }
        break; // Player found and processed, no need to check other rooms
      }
    }
  });
});

// Periodically update and broadcast projectiles for all rooms
setInterval(() => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    if (room && room.projectiles && room.projectiles.length > 0) {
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
        `  Room ${roomId}: ${room.players.length} players, ${room.projectiles.length} projectiles`
      );
    });
  }
}, 10000); // Every 10 seconds

server.listen(3001, () => console.log("Server running on port 3001"));
