const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { createRoom, getRoom, joinRoom, removePlayer, startGame, nextTurn } = require('./rooms');
const os = require('os');

require('dotenv').config();

const app = express();

const getLocalIPs = () => {
  const nets = os.networkInterfaces();
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        results.push(net.address);
      }
    }
  }
  return results;
};

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({
  origin: corsOrigin === '*' ? '*' : corsOrigin.split(','),
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true
}));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: corsOrigin === '*' ? '*' : corsOrigin.split(','),
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

const socketToRoom = {};

io.on('connection', (socket) => {
  const clientIP = socket.handshake.address;
  console.log(`🔌 New client connected: ${socket.id} from ${clientIP}`);

  socket.on('createRoom', ({ name, maxPlayers, sessionTime }, callback) => {
    try {
      const room = createRoom(name, maxPlayers, sessionTime, socket.id);
      socketToRoom[socket.id] = room.code;
      socket.join(room.code);
      
      callback({
        success: true,
        roomCode: room.code,
        roomId: room.id,
        players: room.players
      });
      
      console.log(`✅ Room created: ${room.code} by ${name}`);
    } catch (error) {
      callback({ success: false, error: error.message });
    }
  });

  socket.on('joinRoom', ({ roomCode, name }, callback) => {
    try {
      const result = joinRoom(roomCode, name, socket.id);
      
      if (result.success) {
        socketToRoom[socket.id] = roomCode;
        socket.join(roomCode);
        
        io.to(roomCode).emit('playerJoined', {
          players: result.room.players,
          newPlayer: result.player
        });
        
        callback({
          success: true,
          room: result.room,
          player: result.player
        });
        
        console.log(`✅ ${name} joined room ${roomCode}`);
      } else {
        callback({ success: false, error: result.error });
      }
    } catch (error) {
      callback({ success: false, error: error.message });
    }
  });

  socket.on('startGame', (roomCode, callback) => {
    try {
      const room = getRoom(roomCode);
      if (!room) {
        callback({ success: false, error: 'Room not found' });
        return;
      }
      
      if (room.host !== socket.id) {
        callback({ success: false, error: 'Only the host can start the game' });
        return;
      }
      
      const startedRoom = startGame(roomCode);
      if (startedRoom) {
        io.to(roomCode).emit('gameStarted', {
          players: startedRoom.players,
          turnIndex: startedRoom.turnIndex
        });
        callback({ success: true });
        console.log(`🎯 Game started in room ${roomCode}`);
      } else {
        callback({ success: false, error: 'Need at least 2 players to start' });
      }
    } catch (error) {
      callback({ success: false, error: error.message });
    }
  });

  socket.on('nextTurn', (roomCode) => {
    try {
      const newTurnIndex = nextTurn(roomCode);
      if (newTurnIndex !== null) {
        io.to(roomCode).emit('turnChanged', newTurnIndex);
      }
    } catch (error) {
      console.error('Error changing turn:', error);
    }
  });

  // Voice signaling
  socket.on('voice-offer', ({ to, offer, roomCode }) => {
    socket.to(to).emit('voice-offer', {
      from: socket.id,
      offer,
      roomCode
    });
  });

  socket.on('voice-answer', ({ to, answer, roomCode }) => {
    socket.to(to).emit('voice-answer', {
      from: socket.id,
      answer
    });
  });

  socket.on('ice-candidate', ({ to, candidate, roomCode }) => {
    socket.to(to).emit('ice-candidate', {
      from: socket.id,
      candidate
    });
  });

  // Player selection sync
  socket.on('playerSelected', ({ roomCode, from, to }) => {
    io.to(roomCode).emit('playerSelected', { from, to });
  });

  socket.on('stopSpeaking', ({ roomCode }) => {
    io.to(roomCode).emit('speakingStopped');
  });

  socket.on('disconnect', () => {
    const roomCode = socketToRoom[socket.id];
    if (roomCode) {
      const updatedRoom = removePlayer(roomCode, socket.id);
      
      if (updatedRoom) {
        io.to(roomCode).emit('playerLeft', {
          players: updatedRoom.players,
          newHost: updatedRoom.host
        });
      }
      
      delete socketToRoom[socket.id];
    }
    console.log(`📴 Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log('\n🚀 Server running at:');
  console.log(`   Local: http://localhost:${PORT}`);
  
  const localIPs = getLocalIPs();
  localIPs.forEach(ip => {
    console.log(`   Network: http://${ip}:${PORT}`);
  });
  console.log('\n');
});