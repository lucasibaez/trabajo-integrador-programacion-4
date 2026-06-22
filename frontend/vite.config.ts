import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/auth': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/productos': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/categorias': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/pedidos': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/direcciones': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ingredientes': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/roles': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/usuarios': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/formas-pago': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/imagenes': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/pagos': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})