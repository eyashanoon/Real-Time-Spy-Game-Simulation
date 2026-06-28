import React, { useState } from 'react';
import { socket } from './socket';

function JoinRoom({ onJoinRoom, onBack }) {
  const [formData, setFormData] = useState({
    roomCode: '',
    name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value.toUpperCase()
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('Please enter your name');
      return;
    }

    if (!formData.roomCode.trim() || formData.roomCode.length !== 6) {
      setError('Please enter a valid 6-character room code');
      return;
    }

    setLoading(true);
    setError('');

    socket.emit('joinRoom', formData, (response) => {
      setLoading(false);
      
      if (response.success) {
        onJoinRoom(response);
      } else {
        setError(response.error || 'Failed to join room');
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-8">🔑 Join Room</h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-6">
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-purple-200 mb-2">Room Code</label>
            <input
              type="text"
              name="roomCode"
              value={formData.roomCode}
              onChange={handleChange}
              placeholder="Enter 6-digit code"
              className="input-field text-center text-2xl font-bold tracking-widest"
              maxLength="6"
              required
            />
          </div>

          <div>
            <label className="block text-purple-200 mb-2">Your Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Enter your name"
              className="input-field"
              maxLength="20"
              required
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onBack}
              className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              disabled={loading}
            >
              Back
            </button>
            
            <button
              type="submit"
              className="flex-1 btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? 'Joining...' : 'Join Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default JoinRoom; 