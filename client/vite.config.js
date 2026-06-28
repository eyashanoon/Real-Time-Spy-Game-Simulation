import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode`
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    server: {
      host: true, // Listen on all network interfaces
      port: 5173,
      strictPort: true,
      open: true,
      cors: true,
      allowedHosts: ['192.168.1.6', 'localhost', '.local'], // Add your IP here
      hmr: {
        protocol: 'ws',
        host: 'localhost', // Change from 0.0.0.0 to localhost
        port: 5173,
        clientPort: 5173
      }
    },
    preview: {
      host: true,
      port: 5173,
      strictPort: true
    },
    define: {
      'import.meta.env.VITE_SERVER_IP': JSON.stringify(env.VITE_SERVER_IP || '192.168.1.6'),
      'import.meta.env.VITE_SERVER_PORT': JSON.stringify(env.VITE_SERVER_PORT || '5000'),
      'import.meta.env.VITE_CLIENT_PORT': JSON.stringify(env.VITE_CLIENT_PORT || '5173')
    }
  }
})