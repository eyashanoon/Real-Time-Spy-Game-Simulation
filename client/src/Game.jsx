import { useEffect, useState } from "react";
import { socket } from "./socket";

function Game({ roomId, player }) {
  const [players, setPlayers] = useState([]);
  const [spyIds, setSpyIds] = useState([]);
  const [location, setLocation] = useState("");
  const [turnIndex, setTurnIndex] = useState(0);
  const [showRole, setShowRole] = useState(false);
  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    socket.on("roomUpdate", (room) => {
      setPlayers(room.players);
    });

    socket.on("gameStarted", (data) => {
      setPlayers(data.players);
      setSpyIds(data.spyIds);
      setLocation(data.location);
      setShowRole(true);
      setCountdown(5);
    });

    socket.on("turnChanged", (index) => {
      setTurnIndex(index);
    });

    return () => {
      socket.off("roomUpdate");
      socket.off("gameStarted");
      socket.off("turnChanged");
    };
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const startGame = () => {
    socket.emit("startGame", roomId);
  };

  const nextTurn = () => {
    socket.emit("nextTurn", roomId);
  };

  const isSpy = spyIds.includes(socket.id);
  const currentPlayer = players[turnIndex];
  const isMyTurn = currentPlayer?.id === socket.id;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-cyan-500/5 to-purple-500/5 rounded-full filter blur-3xl animate-pulse"></div>
      </div>

      <div className="futuristic-card p-8 w-full max-w-4xl relative z-20">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b border-cyan-500/20 pb-4">
          <div>
            <h2 className="text-3xl">ACTIVE MISSION</h2>
            <p className="text-cyan-400/60 font-mono text-sm mt-1">ROOM: {roomId}</p>
          </div>
          <div className="text-right">
            <p className="text-purple-400">AGENT: {player?.name}</p>
            <p className="text-xs text-cyan-400/40">STATUS: {isSpy ? 'UNDERCOVER' : 'ACTIVE'}</p>
          </div>
        </div>

        {/* Countdown animation for role reveal */}
        {countdown > 0 && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/80 backdrop-blur-sm">
            <div className="text-center">
              <div className="text-8xl font-bold text-cyan-400 animate-pulse mb-4">{countdown}</div>
              <p className="text-2xl text-purple-400">DECRYPTING MISSION BRIEF</p>
            </div>
          </div>
        )}

        {/* Main game area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Players list */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-xl border-b border-cyan-500/20 pb-2">AGENTS IN FIELD</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className={`${spyIds.includes(p.id) ? 'spy-tag' : 'player-tag'} 
                    ${i === turnIndex ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-black/50' : ''}
                    transition-all duration-300 hover:scale-105 cursor-pointer`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono">{p.name}</span>
                    <div className="flex items-center gap-2">
                      {spyIds.includes(p.id) && (
                        <span className="text-xs bg-purple-500/20 px-2 py-1 rounded">🕵️ SPY</span>
                      )}
                      {i === turnIndex && (
                        <span className="text-xs bg-cyan-500/20 px-2 py-1 rounded animate-pulse">TURN</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Game play area */}
          <div className="lg:col-span-2 space-y-6">
            {spyIds.length === 0 ? (
              /* Pre-game lobby */
              <div className="text-center py-12">
                <div className="text-6xl mb-6 animate-pulse">🎯</div>
                <h3 className="text-2xl mb-4">MISSION ROOM READY</h3>
                <p className="text-cyan-400/60 mb-8">{players.length} AGENTS DEPLOYED</p>
                <button
                  onClick={startGame}
                  className="cyber-button px-12 py-4 text-2xl"
                  disabled={players.length < 2}
                >
                  {players.length < 2 ? (
                    <span className="text-red-400">MINIMUM 2 AGENTS REQUIRED</span>
                  ) : (
                    "INITIATE MISSION"
                  )}
                </button>
              </div>
            ) : (
              /* Active game */
              <>
                {/* Role display */}
                <div className={`text-center p-8 rounded-xl ${isSpy ? 'bg-purple-500/10' : 'bg-cyan-500/10'} border-2 ${isSpy ? 'border-purple-500/30' : 'border-cyan-500/30'}`}>
                  {isSpy ? (
                    <>
                      <h2 className="text-4xl mb-2 text-purple-400 animate-pulse">🕵️ UNDERCOVER SPY</h2>
                      <p className="text-purple-400/60">BLEND IN. IDENTIFY THE LOCATION.</p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-4xl mb-2 text-cyan-400">📍 MISSION LOCATION</h2>
                      <p className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                        {location}
                      </p>
                    </>
                  )}
                </div>

                {/* Turn indicator */}
                <div className="text-center">
                  <p className="text-lg text-cyan-400/60 mb-2">CURRENT TURN</p>
                  <div className={`text-3xl font-bold turn-indicator ${isMyTurn ? 'text-green-400' : 'text-cyan-400'}`}>
                    {currentPlayer?.name}
                    {isMyTurn && " (YOUR TURN)"}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex justify-center gap-4 pt-4">
                  <button
                    onClick={nextTurn}
                    className="cyber-button px-8"
                    disabled={!isMyTurn}
                  >
                    {isMyTurn ? "END TURN →" : "WAITING FOR AGENT"}
                  </button>
                </div>

                {/* Mission timer (optional) */}
                <div className="text-center text-sm text-cyan-400/40">
                  <p>⏱️ MISSION TIME: {new Date().toLocaleTimeString()}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-cyan-500/20 flex justify-between text-xs text-cyan-400/40">
          <span>🔒 ENCRYPTED CHANNEL</span>
          <span>🔄 REAL-TIME SYNC</span>
          <span>🎮 {players.length} ACTIVE AGENTS</span>
        </div>
      </div>
    </div>
  );
}

export default Game;