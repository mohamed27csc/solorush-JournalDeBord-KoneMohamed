import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../backend', 'API_PORT')
  const port = process.env.API_PORT || env.API_PORT || '3000'
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: { '/sleep-logs': 'http://127.0.0.1:' + port },
    },
  }
})
