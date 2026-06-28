 import { io } from 'socket.io-client';
import { SOCKET_URL, SOCKET_OPTIONS, getServerInfo } from './config/serverConfig';

// Log connection info
console.log('🚀 Initializing socket connection...');
console.log('📡 Server URL:', SOCKET_URL);
console.log('📱 Browser URL:', window.location.href);

// Create socket instance with centralized config
export const socket = io(SOCKET_URL, {
  ...SOCKET_OPTIONS,
  // Add extra debug in development
  ...(import.meta.env.DEV && {
    debug: true
  })
});

// Connection event handlers
socket.on('connect', () => {
  console.log('✅ Socket connected!');
  console.log('🆔 Socket ID:', socket.id);
  console.log('🌐 Connected to:', SOCKET_URL);
});

socket.on('connect_error', (error) => {
  console.error('❌ Socket connection error:', error.message);
  console.error('🔍 Attempted URL:', SOCKET_URL);
  console.error('📋 Server Info:', getServerInfo());
  
  // Try polling transport if WebSocket fails
  if (socket.io.opts.transports[0] === 'websocket') {
    console.log('🔄 Falling back to polling transport...');
    socket.io.opts.transports = ['polling', 'websocket'];
  }
});

socket.on('disconnect', (reason) => {
  console.log('📴 Socket disconnected. Reason:', reason);
});

socket.on('reconnect', (attemptNumber) => {
  console.log('🔄 Reconnected after', attemptNumber, 'attempts');
});

socket.on('reconnect_attempt', (attemptNumber) => {
  console.log('🔄 Reconnection attempt #', attemptNumber);
});

// Export socket instance and helper functions
export const checkConnection = () => ({
  connected: socket.connected,
  id: socket.id,
  url: SOCKET_URL
});

export default socket;