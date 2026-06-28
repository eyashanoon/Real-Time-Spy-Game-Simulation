import React, { useState, useEffect } from 'react';
import { socket } from './socket';

function MinimalGameRoom({ roomData, playerData, onBack }) {
  const [players, setPlayers] = useState(roomData?.players || []);
  const [turnIndex, setTurnIndex] = useState(roomData?.turnIndex || 0);

  useEffect(() => {
    console.log('✅ MinimalGameRoom mounted');
    console.log('Room data:', roomData);
    console.log('Player data:', playerData);
  }, []);

  useEffect(() => {
    setPlayers(roomData?.players || []);
  }, [roomData]);

  useEffect(() => {
    setTurnIndex(roomData?.turnIndex || 0);
  }, [roomData?.turnIndex]);

  const handleLeave = () => {
    if (confirm('Leave the game?')) {
      onBack();
    }
  };

  const currentPlayer = players[turnIndex];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
      color: 'white'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '15px',
        borderRadius: '10px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between'
      }}>
        <div>
          <h1 style={{ fontSize: '24px', margin: 0 }}>🎮 Game Room</h1>
          <p>Room: {roomData?.roomCode}</p>
        </div>
        <button
          onClick={handleLeave}
          style={{
            background: 'rgba(255,0,0,0.3)',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Leave
        </button>
      </div>

      {/* Turn indicator */}
      {currentPlayer && (
        <div style={{
          background: 'rgba(255,255,255,0.1)',
          padding: '15px',
          borderRadius: '10px',
          marginBottom: '20px',
          textAlign: 'center',
          fontSize: '18px'
        }}>
          {currentPlayer.id === socket.id 
            ? "🎤 YOUR TURN!" 
            : `🎯 ${currentPlayer.name}'s turn`}
        </div>
      )}

      {/* Simple player list */}
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '15px',
        borderRadius: '10px'
      }}>
        <h3>Players ({players.length})</h3>
        {players.map((player, index) => (
          <div
            key={player.id}
            style={{
              padding: '15px',
              margin: '10px 0',
              background: player.id === socket.id ? 'rgba(0,255,0,0.2)' : 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              border: index === turnIndex ? '2px solid yellow' : 'none'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                <strong>{index + 1}. {player.name}</strong> {player.isHost && '👑'}
              </span>
              <span>{player.id === socket.id ? '(You)' : ''}</span>
            </div>
          </div>
        ))}
      </div>

      {/* End turn button */}
      {currentPlayer?.id === socket.id && (
        <button
          onClick={() => socket.emit('nextTurn', roomData?.roomCode)}
          style={{
            width: '100%',
            padding: '15px',
            marginTop: '20px',
            fontSize: '18px',
            background: 'linear-gradient(90deg, #3b82f6, #06b6d4)',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          End Turn →
        </button>
      )}
    </div>
  );
}

export default MinimalGameRoom;