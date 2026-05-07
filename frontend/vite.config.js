import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/users': 'http://localhost:4000',
      '/wallets': 'http://localhost:4000',
      '/transfer': 'http://localhost:4000',
      '/batches': 'http://localhost:4000',
    }
  }
})
