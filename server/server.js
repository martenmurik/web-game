const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const rooms = {}; // { roomId: { hostId, players: [...] } }
io.on("connection", (socket) => {
  console.log("New client:", socket.id);

  // Create a new room
  socket.on("create-room", ({ playerName }, callback) => {
    if (!playerName) {
      callback({ error: "Player name is required" });
      return;
    }
    const roomId = Math.random().toString(36).substr(2, 6);
    rooms[roomId] = {
      hostId: socket.id,
      players: [
        {
          id: socket.id,
          name: playerName,
          isHost: true,
        },
      ],
    };
    socket.join(roomId);
    callback({ roomId });
    io.to(roomId).emit("update-players", rooms[roomId].players);
  });

  // Join an existing room
  socket.on("join-room", ({ roomId, playerName }, callback) => {
    if (!playerName) {
      callback({ error: "Player name is required" });
      return;
    }
    if (!roomId) {
      callback({ error: "Room id is required" });
      return;
    }
    const room = rooms[roomId];
    if (!room) return callback({ error: "Room not found" });
    if (room.players.find((p) => p.name === playerName)) {
      return callback({ error: "Name taken" });
    }
    if (room.players.length >= 4) {
      return callback({ error: "Room is full" });
    }

    room.players.push({
      id: socket.id,
      name: playerName,
      isHost: false,
    });
    socket.join(roomId);
    io.to(roomId).emit("update-players", room.players);
    callback({});
  });

  // When host emits 'start-game'
  socket.on("start-game", (roomId) => {
    // Broadcast to everyone in the room that the game started
    io.to(roomId).emit("game-started");
  });

  // Handle disconnection
  socket.on("disconnect", () => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      room.players = room.players.filter((p) => p.id !== socket.id);

      if (room.players.length === 0) {
        delete rooms[roomId]; // Clean up empty rooms
      } else {
        io.to(roomId).emit("update-players", room.players);
      }
    }
  });
});

server.listen(3001, () => console.log("Server running on port 3001"));
