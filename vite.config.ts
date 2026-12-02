import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Forward API calls to the Express backend so the refresh cookie stays same-origin in dev.
      '/api': { target: 'http://localhost:5000', changeOrigin: false },
    },
  },
})
