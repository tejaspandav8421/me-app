import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

const ui = fileURLToPath(new URL('./src/ui', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@s4s\/ui$/, replacement: `${ui}/index.ts` },
      { find: /^@s4s\/ui\//, replacement: `${ui}/` },
      { find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
  },
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        proxyTimeout: 10000,
      },
    },
  },
  // the S4S icon set is inlined in the main chunk (~125 KB gzipped); split routes with React.lazy if you want a smaller first load
  build: { chunkSizeWarningLimit: 1200 },
})
