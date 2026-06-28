// Server configuration file
// TEMPORARY: Hardcoded IP for testing

// Use your actual IP address here
const SERVER_IP = '192.168.1.6'; // HARDCODED - CHANGE THIS TO YOUR IP
const SERVER_PORT = '5000';

// Construct the server URL
export const SERVER_URL = `http://${SERVER_IP}:${SERVER_PORT}`;
export const SOCKET_URL = SERVER_URL;

// Socket.IO connection options
export const SOCKET_OPTIONS = {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 30000,
  transports: ['polling', 'websocket'],
  forceNew: true
};

// Get server information
export const getServerInfo = () => ({
  ip: SERVER_IP,
  port: SERVER_PORT,
  url: SERVER_URL
});

console.log('🔧 Server configured to connect to:', SERVER_URL);