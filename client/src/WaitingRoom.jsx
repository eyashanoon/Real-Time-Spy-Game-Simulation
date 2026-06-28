import React, { useState, useEffect } from 'react';
import { socket } from './socket';

function WaitingRoom({ roomData, playerData, onBack, onStartGame }) {
  const [players, setPlayers] = useState(roomData?.players || []);
  const [copySuccess, setCopySuccess] = useState('');

  useEffect(() => {
    setPlayers(roomData?.players || []);
  }, [roomData]);

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomData.roomCode);
    setCopySuccess('Copied!');
    setTimeout(() => setCopySuccess(''), 2000);
  };

  const handleStartGame = () => {
    socket.emit('startGame', roomData.roomCode, (response) => {
      if (response.success) {
        onStartGame();
      } else {
        alert(response.error || 'Failed to start game');
      }
    });
  };

  const handleLeave = () => {
    if (confirm('Leave the room?')) {
      socket.disconnect();
      socket.connect();
      onBack();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold">⏳ Waiting Room</h2>
          <button
            onClick={handleLeave}
            className="text-red-300 hover:text-red-200 transition-colors"
          >
            ✕ Leave
          </button>
        </div>

        {/* Room Info */}
        <div className="bg-white/5 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-purple-200 text-sm">ROOM CODE</p>
              <p className="text-4xl font-mono font-bold tracking-wider">
                {roomData?.roomCode}
              </p>
            </div>
            <button
              onClick={copyRoomCode}
              className="btn-secondary py-2 px-4 text-sm"
            >
              {copySuccess || 'Copy Code'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-purple-200">Host</p>
              <p className="font-semibold">{roomData?.hostName}</p>
            </div>
            <div>
              <p className="text-purple-200">Players</p>
              <p className="font-semibold">{players.length}/{roomData?.maxPlayers}</p>
            </div>
            <div>
              <p className="text-purple-200">Session Time</p>
              <p className="font-semibold">{roomData?.sessionTime} minutes</p>
            </div>
          </div>
        </div>

        {/* Players List */}
        <div className="mb-6">
          <h3 className="text-xl mb-4">Players in room:</h3>
          <div className="space-y-2">
            {players.map((player, index) => (
              <div
                key={player.id}
                className="flex items-center justify-between bg-white/5 rounded-lg p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-purple-300">#{index + 1}</span>
                  <span className="font-semibold">{player.name}</span>
                  {player.isHost && (
                    <span className="bg-yellow-400 text-purple-900 text-xs px-2 py-1 rounded-full">
                      HOST
                    </span>
                  )}
                </div>
                {player.id === socket.id && (
                  <span className="text-green-400 text-sm">(You)</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Start Button (only for host) */}
        {playerData?.isHost ? (
          <button
            onClick={handleStartGame}
            disabled={players.length < 2}
            className={`w-full btn-primary py-4 text-xl ${
              players.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {players.length < 2 
              ? `Waiting for ${2 - players.length} more player${players.length < 2 ? 's' : ''}...`
              : '🎮 Start Game'}
          </button>
        ) : (
          <div className="text-center text-purple-200">
            Waiting for host to start the game...
          </div>
        )}
      </div>
    </div>
  );
}

export default WaitingRoom;