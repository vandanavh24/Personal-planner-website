import http from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Disable keep-alive socket pooling on dev proxy to prevent Node 20+/26+ ECONNRESET
// when the backend restarts via `node --watch` or resets an idle socket.
const devProxyAgent = new http.Agent({ keepAlive: false })

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        agent: devProxyAgent,
        timeout: 60000,
        proxyTimeout: 60000,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        agent: devProxyAgent,
      },
    },
  },
})
