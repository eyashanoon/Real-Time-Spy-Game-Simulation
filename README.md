# Real-Time Spy Game Simulation

Multiplayer spy-themed party game with real-time sessions over WebSockets.

## Stack

- **Client:** React 18, Vite, Tailwind CSS, Socket.io-client
- **Server:** Node.js, Express, Socket.io

## Setup

```bash
# Server
cd server
npm install
npm start

# Client (separate terminal)
cd client
npm install
npm run dev
```

Configure environment variables in `server/.env` and `client/.env` as needed (not committed).

## Features

- Create and join game rooms with shareable codes
- Server-side role assignment and session management
- Real-time turn-based gameplay via Socket.io
