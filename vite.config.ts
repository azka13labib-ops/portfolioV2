import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Three.js + drei are intentionally a single, cacheable bundle for this
  // one-page 3D experience; the default 500 kB warning is just noise here.
  build: {
    chunkSizeWarningLimit: 1500,
  },
})
