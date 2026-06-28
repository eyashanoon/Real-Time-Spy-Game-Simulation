import React, { useState, useEffect, useRef } from 'react';
import { socket } from './socket';

function GameRoom({ roomData, playerData, onBack }) {
  const [players, setPlayers] = useState(roomData?.players || []);
  const [turnIndex, setTurnIndex] = useState(roomData?.turnIndex || 0);
  const [speakingPair, setSpeakingPair] = useState(null);
  const [audioStream, setAudioStream] = useState(null);
  const [peerConnections, setPeerConnections] = useState({});
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micStatus, setMicStatus] = useState('prompt'); // 'prompt', 'granted', 'denied', 'unsupported'
  const [callActive, setCallActive] = useState(false);

  const localAudioRef = useRef();
  const remoteAudioRef = useRef();
  const containerRef = useRef();

  // Screen size detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Container size tracking
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [players.length]);

  // Check browser support
  useEffect(() => {
    const checkSupport = () => {
      // Check if WebRTC is supported
      const hasWebRTC = !!window.RTCPeerConnection;
      
      // Check if getUserMedia is supported
      const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || 
                              !!navigator.webkitGetUserMedia || 
                              !!navigator.mozGetUserMedia ||
                              !!navigator.getUserMedia;
      
      if (!hasGetUserMedia || !hasWebRTC) {
        setMicStatus('unsupported');
      }
    };
    
    checkSupport();
  }, []);

  // Socket listeners
  useEffect(() => {
    socket.on('voice-offer', handleVoiceOffer);
    socket.on('voice-answer', handleVoiceAnswer);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('playerSelected', ({ from, to }) => {
      setSpeakingPair({ from, to });
      setCallActive(true);
    });
    socket.on('speakingStopped', () => {
      setSpeakingPair(null);
      setCallActive(false);
    });

    return () => {
      socket.off('voice-offer');
      socket.off('voice-answer');
      socket.off('ice-candidate');
      socket.off('playerSelected');
      socket.off('speakingStopped');

      Object.values(peerConnections).forEach(pc => pc.close());
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [peerConnections, audioStream]);

  useEffect(() => {
    setPlayers(roomData?.players || []);
  }, [roomData]);

  useEffect(() => {
    setTurnIndex(roomData?.turnIndex || 0);
  }, [roomData?.turnIndex]);

  // Universal getUserMedia function (works on all browsers)
  const getUserMedia = (constraints, successCallback, errorCallback) => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      // Modern browsers
      navigator.mediaDevices.getUserMedia(constraints)
        .then(successCallback)
        .catch(errorCallback);
    } else if (navigator.webkitGetUserMedia) {
      // WebKit browsers (older Chrome, Safari)
      navigator.webkitGetUserMedia(constraints, successCallback, errorCallback);
    } else if (navigator.mozGetUserMedia) {
      // Firefox
      navigator.mozGetUserMedia(constraints, successCallback, errorCallback);
    } else if (navigator.getUserMedia) {
      // Fallback
      navigator.getUserMedia(constraints, successCallback, errorCallback);
    } else {
      errorCallback(new Error('getUserMedia not supported'));
    }
  };

  const enableMicrophone = () => {
    setMicStatus('prompt');
    
    getUserMedia({ audio: true }, 
      (stream) => {
        console.log("🎤 Microphone access granted");
        setAudioStream(stream);
        setMicEnabled(true);
        setMicStatus('granted');

        if (localAudioRef.current) {
          localAudioRef.current.srcObject = stream;
        }
        
        // For iOS Safari
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') {
          audioContext.resume();
        }
      },
      (err) => {
        console.error("❌ Microphone error:", err);
        setMicStatus('denied');
        
        let errorMessage = 'Could not access microphone. ';
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          errorMessage = 'Microphone access denied. Please allow microphone access in your browser settings.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          errorMessage = 'No microphone found. Please connect a microphone.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          errorMessage = 'Microphone is busy. Please close other apps using the microphone.';
        }
        
        alert(errorMessage);
      }
    );
  };

  const createPeerConnection = (targetId) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
      ]
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', {
          to: targetId,
          candidate: event.candidate,
          roomCode: roomData?.roomCode
        });
      }
    };

    pc.ontrack = (event) => {
      console.log('🔊 Received remote track');
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0];
        // Try to play (needed for some browsers)
        remoteAudioRef.current.play().catch(e => console.log('Play error:', e));
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('🔌 Connection state:', pc.connectionState);
    };

    if (audioStream) {
      audioStream.getTracks().forEach(track => {
        pc.addTrack(track, audioStream);
      });
    }

    setPeerConnections(prev => ({ ...prev, [targetId]: pc }));
    return pc;
  };

  const handleVoiceOffer = async ({ from, offer }) => {
    let pc = peerConnections[from];
    if (!pc) pc = createPeerConnection(from);

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('voice-answer', {
        to: from,
        answer,
        roomCode: roomData?.roomCode
      });
    } catch (err) {
      console.error('Error handling offer:', err);
    }
  };

  const handleVoiceAnswer = async ({ from, answer }) => {
    const pc = peerConnections[from];
    if (pc) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (err) {
        console.error('Error handling answer:', err);
      }
    }
  };

  const handleIceCandidate = async ({ from, candidate }) => {
    const pc = peerConnections[from];
    if (pc) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('Error adding ICE candidate:', err);
      }
    }
  };

  const initiateCall = async (targetId) => {
    if (!audioStream) return;
    
    // Close any existing connections
    Object.values(peerConnections).forEach(pc => pc.close());
    setPeerConnections({});

    const pc = createPeerConnection(targetId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    socket.emit('voice-offer', {
      to: targetId,
      offer,
      roomCode: roomData?.roomCode
    });
  };

  const handlePlayerClick = (player) => {
    if (player.id === socket.id) {
      alert("You can't select yourself!");
      return;
    }

    if (players[turnIndex]?.id !== socket.id) {
      alert("It's not your turn!");
      return;
    }

    if (!micEnabled) {
      if (micStatus === 'unsupported') {
        alert('Voice chat is not supported on this browser. You can still play without voice.');
      } else {
        alert('Please enable microphone first');
      }
      return;
    }

    socket.emit('playerSelected', {
      roomCode: roomData?.roomCode,
      from: socket.id,
      to: player.id
    });

    initiateCall(player.id);
  };

  const handleEndTurn = () => {
    socket.emit('nextTurn', roomData?.roomCode);
    socket.emit('stopSpeaking', { roomCode: roomData?.roomCode });
    
    Object.values(peerConnections).forEach(pc => pc.close());
    setPeerConnections({});
    setSpeakingPair(null);
    setCallActive(false);
  };

  const handleLeave = () => {
    if (window.confirm('Leave the game?')) {
      Object.values(peerConnections).forEach(pc => pc.close());
      socket.disconnect();
      socket.connect();
      onBack();
    }
  };

  // Square layout calculation
  const calculatePosition = (index, total) => {
    if (!containerSize.width) return { left: -9999, top: -9999, size: 60 };

    const circleSize = isMobile ? 60 : 96;
    const half = circleSize / 2;

    const cols = Math.ceil(Math.sqrt(total));
    const rows = Math.ceil(total / cols);

    const spacing = Math.min(
      (containerSize.width - 40) / cols,
      (containerSize.height - 40) / rows,
      isMobile ? 80 : 120
    );

    const startX = (containerSize.width - (cols - 1) * spacing) / 2;
    const startY = (containerSize.height - (rows - 1) * spacing) / 2;

    const row = Math.floor(index / cols);
    const col = index % cols;

    return {
      left: startX + col * spacing - half,
      top: startY + row * spacing - half,
      size: circleSize
    };
  };

  const currentPlayer = players[turnIndex];
  const isMyTurn = currentPlayer?.id === socket.id;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 to-blue-900 p-2 sm:p-4">
      <div className="max-w-4xl mx-auto pt-12">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-4 bg-white/10 backdrop-blur-lg rounded-lg p-4">
          <div>
            <h2 className="text-xl sm:text-3xl font-bold text-white">🎮 Game Room</h2>
            <p className="text-purple-200 text-xs sm:text-sm">
              Room: {roomData?.roomCode}
            </p>
          </div>
          <button
            onClick={handleLeave}
            className="text-red-300 hover:text-red-200 text-sm px-3 py-1 bg-red-500/20 rounded"
          >
            ✕ Leave
          </button>
        </div>

        {/* Microphone Section */}
        {micStatus === 'unsupported' && (
          <div className="mb-4 p-4 bg-yellow-500/20 rounded-lg text-center">
            <p className="text-white">🎤 Voice chat not supported on this browser</p>
            <p className="text-white/70 text-sm mt-1">You can still play without voice</p>
          </div>
        )}

        {!micEnabled && micStatus !== 'unsupported' && (
          <div className="mb-4 p-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg text-center shadow-lg">
            <p className="text-white text-lg mb-4">🎤 Enable microphone for voice chat</p>
            <button
              onClick={enableMicrophone}
              className="bg-white text-purple-900 font-bold py-3 px-8 rounded-lg text-lg hover:bg-gray-100 transition-colors w-full sm:w-auto"
            >
              Enable Microphone
            </button>
          </div>
        )}

        {micEnabled && (
          <div className="mb-4 p-3 bg-green-500/20 rounded-lg text-center">
            <span className="text-green-300">✅ Microphone ready</span>
            {callActive && <span className="ml-3 text-green-300 animate-pulse">🔊 Call active</span>}
          </div>
        )}

        {/* Turn Indicator */}
        {currentPlayer && (
          <div className={`text-center font-bold mb-4 text-white p-3 rounded-lg ${
            isMyTurn ? 'bg-green-500/20' : 'bg-white/5'
          }`}>
            {isMyTurn
              ? "🎤 YOUR TURN! Click on a player"
              : `🎯 ${currentPlayer.name}'s turn`}
          </div>
        )}

        {/* Player Grid Container */}
        <div
          ref={containerRef}
          className="relative bg-white/5 rounded-xl border-2 border-white/10 mx-auto"
          style={{
            height: isMobile ? '400px' : '500px',
            maxWidth: isMobile ? '400px' : '600px'
          }}
        >
          {players.map((player, index) => {
            const pos = calculatePosition(index, players.length);
            const isInSpeakingPair = speakingPair && (
              speakingPair.from === player.id || speakingPair.to === player.id
            );
            const isCurrentTurn = index === turnIndex;
            const isYou = player.id === socket.id;

            if (pos.left === -9999) return null;

            return (
              <div
                key={player.id}
                className="absolute rounded-lg flex items-center justify-center font-bold text-white shadow-lg cursor-pointer transition-all duration-300"
                style={{
                  left: pos.left,
                  top: pos.top,
                  width: pos.size,
                  height: pos.size,
                  transform: `scale(${isCurrentTurn ? 1.1 : 1})`,
                  zIndex: isCurrentTurn ? 10 : 1,
                  background: isYou
                    ? 'linear-gradient(135deg, #4ade80, #3b82f6)'
                    : 'linear-gradient(135deg, #a855f7, #ec4899)',
                  boxShadow: isCurrentTurn
                    ? '0 0 30px #fbbf24, 0 4px 15px rgba(0,0,0,0.5)'
                    : '0 4px 15px rgba(0,0,0,0.3)',
                  border: isInSpeakingPair ? '3px solid #4ade80' : (isCurrentTurn ? '3px solid #fbbf24' : 'none')
                }}
                onClick={() => handlePlayerClick(player)}
              >
                <span className="text-center px-1 text-xs sm:text-sm break-words">
                  {player.name}
                </span>
                
                {player.isHost && (
                  <span className="absolute -top-1 -right-1 bg-yellow-400 text-purple-900 text-xs font-bold px-1.5 py-0.5 rounded-full">
                    👑
                  </span>
                )}
                
                {isYou && (
                  <span className="absolute -bottom-5 left-1/2 transform -translate-x-1/2 text-[10px] text-white/70 whitespace-nowrap">
                    You
                  </span>
                )}
                
                {isInSpeakingPair && (
                  <span className="absolute -top-5 left-1/2 transform -translate-x-1/2 text-green-400 animate-pulse text-xs">
                    🎤
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Audio elements */}
        <audio ref={localAudioRef} autoPlay muted playsInline style={{ display: 'none' }} />
        <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />

        {/* End Turn Button */}
        {isMyTurn && (
          <div className="flex justify-center mt-4">
            <button
              onClick={handleEndTurn}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold py-2 px-6 rounded-lg hover:opacity-90 transition-opacity"
            >
              End Turn →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default GameRoom;