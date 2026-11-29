import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))

// Le contrat OpenAPI contient déjà le préfixe /api/v1.
// En développement, on proxifie vers le mock Prism lancé par `npm run mock`.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ea/api-client': path.resolve(root, '../packages/api-client/src/index.ts'),
      '@ea/validation': path.resolve(root, '../packages/validation/src/index.ts'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4010',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
