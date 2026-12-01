import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { alphaTab } from '@coderline/alphatab-vite'

const proxy = {
  '/api': {
    target: process.env.TABONLINE_API_TARGET ?? 'http://127.0.0.1:8081',
    changeOrigin: false,
  },
}

export default defineConfig({
  plugins: [react(), alphaTab()],
  server: { proxy, host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { proxy, host: '127.0.0.1', port: 5173, strictPort: true },
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
})
