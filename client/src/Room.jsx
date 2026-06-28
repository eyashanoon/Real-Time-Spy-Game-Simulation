import { useState, useEffect } from "react";
import { socket } from "./socket";

function Room({ setRoomId, setPlayer }) {
  const [mode, setMode] = useState(null);
  const [name, setName] = useState("");
  const [roomIdInput, setRoomIdInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Matrix rain effect in canvas (optional cool effect)
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '1';
    canvas.style.opacity = '0.1';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const columns = canvas.width / 20;
    const drops = [];

    for (let i = 0; i < columns; i++) {
      drops[i] = Math.floor(Math.random() * canvas.height);
    }

    function draw() {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#0f0';
      ctx.font = '15px monospace';

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * 20, drops[i] * 20);

        if (drops[i] * 20 > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    }

    const interval = setInterval(draw, 35);

    return () => {
      clearInterval(interval);
      document.body.removeChild(canvas);
    };
  }, []);

  const createRoom = () => {
    if (!name.trim()) {
      setError("AGENT IDENTIFICATION REQUIRED");
      return;
    }

    setIsLoading(true);
    setError("");

    socket.emit("createRoom", name, (roomId) => {
      setPlayer({ name });
      setRoomId(roomId);
      setIsLoading(false);
    });
  };

  const joinRoom = () => {
    if (!name.trim() || !roomIdInput.trim()) {
      setError("AGENT ID AND ROOM CODE REQUIRED");
      return;
    }

    setIsLoading(true);
    setError("");

    socket.emit("joinRoom", { roomId: roomIdInput, name }, (res) => {
      if (res.success) {
        setPlayer({ name });
        setRoomId(roomIdInput);
      } else {
        setError(res.error || "ACCESS DENIED");
        setIsLoading(false);
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-cyan-500/10 rounded-full filter blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/10 rounded-full filter blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="futuristic-card p-8 w-full max-w-md relative z-20">
        {/* Header with glitch effect */}
        <div className="text-center mb-8">
          <h1 className="text-5xl mb-2 relative glitch" data-text="SPY.NET">
            SPY.NET
          </h1>
          <div className="flex justify-center gap-2 text-xs">
            <span className="text-cyan-400">SECURE</span>
            <span className="text-gray-600">|</span>
            <span className="text-purple-400">ENCRYPTED</span>
            <span className="text-gray-600">|</span>
            <span className="text-cyan-400">CLASSIFIED</span>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 border border-red-500/50 bg-red-500/10 rounded-lg">
            <p className="text-red-400 text-center font-mono text-sm">⚠ {error} ⚠</p>
          </div>
        )}

        {/* Mode selection */}
        {!mode && (
          <div className="space-y-4">
            <button
              onClick={() => setMode("create")}
              className="cyber-button w-full group relative overflow-hidden"
              disabled={isLoading}
            >
              <span className="relative z-10">CREATE MISSION ROOM</span>
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 opacity-0 group-hover:opacity-20 transition-opacity"></div>
            </button>

            <button
              onClick={() => setMode("join")}
              className="cyber-button w-full group relative overflow-hidden"
              disabled={isLoading}
            >
              <span className="relative z-10">JOIN EXISTING MISSION</span>
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-cyan-500 opacity-0 group-hover:opacity-20 transition-opacity"></div>
            </button>

            <div className="mt-6 text-center text-xs text-cyan-400/50">
              <p>🔒 256-BIT ENCRYPTION ENABLED</p>
              <p className="mt-1">🕒 ALL ACTIVITIES ARE MONITORED</p>
            </div>
          </div>
        )}

        {/* Create room mode */}
        {mode === "create" && (
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="ENTER AGENT IDENTIFICATION"
                className="neon-input w-full pr-10"
                onChange={(e) => setName(e.target.value)}
                value={name}
                disabled={isLoading}
                autoFocus
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-cyan-400">▶</span>
            </div>

            <button
              onClick={createRoom}
              className="cyber-button w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="loading-dots">INITIALIZING MISSION</span>
              ) : (
                "LAUNCH MISSION"
              )}
            </button>

            <button
              onClick={() => setMode(null)}
              className="w-full text-cyan-400/50 hover:text-cyan-400 transition-colors text-sm py-2"
              disabled={isLoading}
            >
              ⟨ ABORT MISSION
            </button>
          </div>
        )}

        {/* Join room mode */}
        {mode === "join" && (
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="ENTER AGENT ID"
                className="neon-input w-full pr-10"
                onChange={(e) => setName(e.target.value)}
                value={name}
                disabled={isLoading}
                autoFocus
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-400">▶</span>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="ENTER ROOM ACCESS CODE"
                className="neon-input w-full pr-10"
                onChange={(e) => setRoomIdInput(e.target.value)}
                value={roomIdInput}
                disabled={isLoading}
                maxLength={6}
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-400">🔑</span>
            </div>

            <button
              onClick={joinRoom}
              className="cyber-button w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="loading-dots">ACCESSING SECURE CHANNEL</span>
              ) : (
                "ACCESS MISSION"
              )}
            </button>

            <button
              onClick={() => setMode(null)}
              className="w-full text-purple-400/50 hover:text-purple-400 transition-colors text-sm py-2"
              disabled={isLoading}
            >
              ⟨ RETURN TO BASE
            </button>
          </div>
        )}

        {/* Decorative elements */}
        <div className="mt-6 flex justify-between text-cyan-400/30 text-xs border-t border-cyan-500/20 pt-4">
          <span>v2.0.1</span>
          <span>CLASSIFIED</span>
          <span>AGENT: {name || "ANONYMOUS"}</span>
        </div>
      </div>
    </div>
  );
}

export default Room;