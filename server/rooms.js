const { v4: uuidv4 } = require('uuid');

const rooms = {};

function generateRoomCode() {
  // Generate a 6-character alphanumeric code
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function createRoom(hostName, maxPlayers, sessionTime, socketId) {
  const roomCode = generateRoomCode();
  const roomId = uuidv4();
  
  rooms[roomCode] = {
    id: roomId,
    code: roomCode,
    host: socketId,
    hostName: hostName,
    maxPlayers: parseInt(maxPlayers),
    sessionTime: parseInt(sessionTime),
    state: 'waiting', // waiting, playing
    players: [{
      id: socketId,
      name: hostName,
      isHost: true,
      joinedAt: Date.now()
    }],
    turnIndex: 0,
    createdAt: Date.now()
  };
  
  return rooms[roomCode];
}

function getRoom(roomCode) {
  return rooms[roomCode];
}

function joinRoom(roomCode, playerName, socketId) {
  const room = rooms[roomCode];
  if (!room) {
    return { success: false, error: 'Room not found' };
  }
  
  if (room.state !== 'waiting') {
    return { success: false, error: 'Game already started' };
  }
  
  if (room.players.length >= room.maxPlayers) {
    return { success: false, error: 'Room is full' };
  }
  
  // Check if player name already exists
  if (room.players.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
    return { success: false, error: 'Name already taken' };
  }
  
  const player = {
    id: socketId,
    name: playerName,
    isHost: false,
    joinedAt: Date.now()
  };
  
  room.players.push(player);
  return { success: true, room, player };
}

function removePlayer(roomCode, socketId) {
  const room = rooms[roomCode];
  if (!room) return;
  
  const playerIndex = room.players.findIndex(p => p.id === socketId);
  if (playerIndex === -1) return;
  
  // If host leaves, assign new host
  if (room.players[playerIndex].isHost) {
    if (room.players.length > 1) {
      // Assign new host to the next player
      const newHostIndex = playerIndex === 0 ? 1 : 0;
      room.players[newHostIndex].isHost = true;
      room.host = room.players[newHostIndex].id;
      room.hostName = room.players[newHostIndex].name;
    }
  }
  
  room.players.splice(playerIndex, 1);
  
  // If no players left, delete room
  if (room.players.length === 0) {
    delete rooms[roomCode];
    return null;
  }
  
  return room;
}

function startGame(roomCode) {
  const room = rooms[roomCode];
  if (!room) return false;
  
  if (room.players.length < 2) {
    return false;
  }
  
  room.state = 'playing';
  room.turnIndex = 0;
  return room;
}

function nextTurn(roomCode) {
  const room = rooms[roomCode];
  if (!room) return null;
  
  room.turnIndex = (room.turnIndex + 1) % room.players.length;
  return room.turnIndex;
}

function cleanupInactiveRooms() {
  const now = Date.now();
  const timeout = 30 * 60 * 1000; // 30 minutes
  
  Object.keys(rooms).forEach(roomCode => {
    if (now - rooms[roomCode].createdAt > timeout) {
      delete rooms[roomCode];
    }
  });
}

// Run cleanup every hour
setInterval(cleanupInactiveRooms, 60 * 60 * 1000);

module.exports = {
  createRoom,
  getRoom,
  joinRoom,
  removePlayer,
  startGame,
  nextTurn,
  rooms
};