import React, { useState } from 'react';
import { socket } from './socket';

function CreateRoom({ onCreateRoom, onBack }) {
  const [formData, setFormData] = useState({
    name: '',
    maxPlayers: '6',
    sessionTime: '30'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('Please enter your name');
      return;
    }

    if (formData.maxPlayers < 2 || formData.maxPlayers > 12) {
      setError('Players must be between 2 and 12');
      return;
    }

    if (formData.sessionTime < 5 || formData.sessionTime > 120) {
      setError('Session time must be between 5 and 120 minutes');
      return;
    }

    setLoading(true);
    setError('');

    socket.emit('createRoom', formData, (response) => {
      setLoading(false);
      
      if (response.success) {
        onCreateRoom({
          ...response,
          name: formData.name,
          maxPlayers: formData.maxPlayers,
          sessionTime: formData.sessionTime
        });
      } else {
        setError(response.error || 'Failed to create room');
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-8">🎯 Create Room</h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-6">
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-purple-200 mb-2">Your Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              className="input-field"
              maxLength="20"
              required
            />
          </div>

          <div>
            <label className="block text-purple-200 mb-2">
              Maximum Players (2-12)
            </label>
            <input
              type="number"
              name="maxPlayers"
              value={formData.maxPlayers}
              onChange={handleChange}
              min="2"
              max="12"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-purple-200 mb-2">
              Session Time (minutes)
            </label>
            <input
              type="number"
              name="sessionTime"
              value={formData.sessionTime}
              onChange={handleChange}
              min="5"
              max="120"
              className="input-field"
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
              className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateRoom;