import React, { useState, useEffect } from 'react';
import { socket } from './socket';
import { getServerInfo } from './config/serverConfig';
import CreateRoom from './CreateRoom';
import JoinRoom from './JoinRoom';
import WaitingRoom from './WaitingRoom';
import GameRoom from './GameRoom';

function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [roomData, setRoomData] = useState(null);
  const [playerData, setPlayerData] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [error, setError] = useState(null);
  const [serverInfo, setServerInfo] = useState(getServerInfo());
  const [debug, setDebug] = useState('');

  useEffect(() => {
    // Update server info when env changes
    setServerInfo(getServerInfo());

    // Connection event listeners
    socket.on('connect', () => {
      console.log('✅ Connected to server');
      setConnectionStatus('connected');
      setError(null);
      setDebug('Connected to server');
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Connection error:', err);
      setConnectionStatus('error');
      setDebug(`Connection error: ${err.message}`);
      setError({
        message: `Failed to connect to server: ${err.message}`,
        details: {
          url: serverInfo.url,
          ip: serverInfo.ip,
          port: serverInfo.port
        }
      });
    });

    socket.on('disconnect', (reason) => {
      console.log('📴 Disconnected:', reason);
      setConnectionStatus('disconnected');
      setDebug(`Disconnected: ${reason}`);
    });

    // Game event listeners
    socket.on('gameStarted', (data) => {
      console.log('🎮 GAME STARTED EVENT RECEIVED!', data);
      console.log('Current screen before:', currentScreen);
      console.log('Room data before:', roomData);
      
      setRoomData(prev => {
        console.log('Updating room data:', prev, data);
        return { ...prev, ...data };
      });
      
      console.log('Setting screen to game');
      setCurrentScreen('game');
      setDebug('Game started! Switching to game screen');
    });

    socket.on('playerJoined', (data) => {
      console.log('Player joined:', data);
      setRoomData(prev => ({ ...prev, players: data.players }));
      setDebug(`Player joined: ${data.newPlayer?.name || 'unknown'}`);
    });

    socket.on('playerLeft', (data) => {
      console.log('Player left:', data);
      setRoomData(prev => ({ ...prev, players: data.players }));
      setDebug('Player left');
    });

    socket.on('turnChanged', (turnIndex) => {
      console.log('Turn changed:', turnIndex);
      setRoomData(prev => ({ ...prev, turnIndex }));
      setDebug(`Turn changed to ${turnIndex}`);
    });

    return () => {
      socket.off('connect');
      socket.off('connect_error');
      socket.off('disconnect');
      socket.off('gameStarted');
      socket.off('playerJoined');
      socket.off('playerLeft');
      socket.off('turnChanged');
    };
  }, []);

  // Debug Panel Component - FIXED TO STAY VISIBLE
  const DebugPanel = () => {
    // Force re-render every second to update time
    const [time, setTime] = useState(new Date().toLocaleTimeString());
    
    useEffect(() => {
      const timer = setInterval(() => {
        setTime(new Date().toLocaleTimeString());
      }, 1000);
      return () => clearInterval(timer);
    }, []);

    return (
      <div style={{
        position: 'fixed',
        top: '5px',
        left: '5px',
        right: '5px',
        background: 'rgba(0,0,0,0.95)',
        color: '#00ff00',
        padding: '8px 12px',
        zIndex: 99999,
        borderRadius: '30px',
        fontSize: '13px',
        fontFamily: 'monospace',
        border: '2px solid #00ff00',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 0 20px rgba(0,255,0,0.5)',
        pointerEvents: 'none' // This makes it not block clicks
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ 
            fontWeight: 'bold', 
            fontSize: '14px', 
            background: '#00ff00', 
            color: 'black', 
            padding: '4px 10px', 
            borderRadius: '20px'
          }}>
            🐛 DEBUG
          </span>
          <span>📱 <span style={{ color: '#ff0' }}>{currentScreen}</span></span>
          <span>🔌 <span style={{ color: socket.connected ? '#0f0' : '#f00' }}>
            {socket.connected ? 'Connected' : 'Disconnected'}
          </span></span>
          <span>👥 <span style={{ color: '#ff0' }}>{roomData?.players?.length || 0}</span></span>
          {roomData?.roomCode && (
            <span>🏠 <span style={{ color: '#0ff' }}>{roomData.roomCode}</span></span>
          )}
          <span>🕐 <span style={{ color: '#ff0' }}>{time}</span></span>
        </div>
        <div style={{ 
          color: '#ff0', 
          fontSize: '12px', 
          maxWidth: '200px', 
          overflow: 'hidden', 
          textOverflow: 'ellipsis', 
          whiteSpace: 'nowrap',
          background: 'rgba(255,255,0,0.1)',
          padding: '2px 8px',
          borderRadius: '12px'
        }}>
          {debug || 'Waiting...'}
        </div>
      </div>
    );
  };

  // Connection error screen
  if (connectionStatus === 'error' && error) {
    return (
      <>
         <div className="min-h-screen flex items-center justify-center p-4">
          <div className="card w-full max-w-md text-center">
            <div className="text-6xl mb-4">🔌</div>
            <h2 className="text-3xl font-bold text-red-400 mb-4">Connection Error</h2>
            <p className="text-white/70 mb-4">{error.message}</p>
            
            <div className="bg-black/30 rounded-lg p-4 mb-6 text-left">
              <p className="text-cyan-400 text-sm mb-2">Connection Details:</p>
              <p className="text-white/60 text-xs font-mono">Server URL: {error.details.url}</p>
              <p className="text-white/60 text-xs font-mono">Server IP: {error.details.ip}</p>
              <p className="text-white/60 text-xs font-mono">Port: {error.details.port}</p>
            </div>

            <div className="text-left text-white/50 text-sm mb-6 p-4 bg-white/5 rounded-lg">
              <p className="font-bold mb-2">🔧 Troubleshooting Steps:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Check if server is running: <span className="font-mono text-cyan-400">cd server && npm run dev</span></li>
                <li>Update IP in <span className="font-mono text-cyan-400">client/.env</span> file</li>
                <li>Make sure phone and computer are on same WiFi</li>
                <li>Check firewall: ports 5000 and 5173 should be open</li>
                <li>Try pinging {error.details.ip} from your phone</li>
              </ol>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 btn-primary"
              >
                Retry Connection
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(error.details.url);
                  alert('Server URL copied to clipboard!');
                }}
                className="flex-1 btn-secondary"
              >
                Copy URL
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Connecting screen
  if (connectionStatus === 'connecting') {
    return (
      <>
         <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <h2 className="text-2xl text-white/80">Connecting to server...</h2>
            <p className="text-white/50 text-sm mt-4">{serverInfo.url}</p>
          </div>
        </div>
      </>
    );
  }

  // Home screen
  if (currentScreen === 'home') {
    return (
      <>
         <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-6xl font-bold mb-4 text-white drop-shadow-lg">
              🎮 Spy Game
            </h1>
            <p className="text-purple-200 mb-8">Connected to: {serverInfo.url}</p>
            
            <div className="flex gap-6">
              <button
                onClick={() => {
                  console.log('Create room clicked');
                  setCurrentScreen('create');
                  setDebug('Going to create room');
                }}
                className="btn-primary text-2xl px-10 py-5 transform hover:scale-105"
              >
                🎯 Create Room
              </button>
              
              <button
                onClick={() => {
                  console.log('Join room clicked');
                  setCurrentScreen('join');
                  setDebug('Going to join room');
                }}
                className="btn-secondary text-2xl px-10 py-5 transform hover:scale-105"
              >
                🔑 Join Room
              </button>
            </div>

            <p className="mt-8 text-purple-300 text-sm">
              {socket.connected ? '✅ Connected' : '⚠️ Not connected'}
            </p>
          </div>
        </div>
      </>
    );
  }

  // Create room screen
  if (currentScreen === 'create') {
    return (
      <>
         <CreateRoom 
          onCreateRoom={(data) => {
            console.log('Create room data:', data);
            setDebug(`Room created: ${data.roomCode}`);
            setRoomData(data);
            setPlayerData({ name: data.name, isHost: true });
            setCurrentScreen('waiting');
          }} 
          onBack={() => {
            console.log('Back from create');
            setDebug('Back to home');
            setCurrentScreen('home');
          }} 
        />
      </>
    );
  }

  // Join room screen
  if (currentScreen === 'join') {
    return (
      <>
         <JoinRoom 
          onJoinRoom={(data) => {
            console.log('Join room data:', data);
            setDebug(`Joined room: ${data.room.roomCode}`);
            setRoomData(data.room);
            setPlayerData(data.player);
            setCurrentScreen('waiting');
          }} 
          onBack={() => {
            console.log('Back from join');
            setDebug('Back to home');
            setCurrentScreen('home');
          }} 
        />
      </>
    );
  }

  // Waiting room screen
  if (currentScreen === 'waiting') {
    return (
      <>
         <WaitingRoom
          roomData={roomData}
          playerData={playerData}
          onBack={() => {
            console.log('Leaving waiting room');
            setDebug('Leaving waiting room');
            setCurrentScreen('home');
          }}
          onStartGame={() => {
            console.log('🎮 onStartGame called from WaitingRoom');
            setDebug('Starting game...');
            // Force immediate state update
            setTimeout(() => {
              console.log('Setting screen to game');
              setCurrentScreen('game');
              setDebug('Game screen activated');
            }, 100);
          }}
        />
      </>
    );
  }

  // Game room screen
  if (currentScreen === 'game') {
    console.log('🟢 RENDERING GAME ROOM with data:', roomData);
    console.log('🟢 Player data:', playerData);
    return (
      <>
         <GameRoom
          roomData={roomData}
          playerData={playerData}
          onBack={() => {
            console.log('Leaving game room');
            setDebug('Leaving game room');
            setCurrentScreen('home');
          }}
        />
      </>
    );
  }

  return null;
}

export default App;