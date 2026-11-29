import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))

// Les chemins OpenAPI contiennent déjà le préfixe /api/v1.
// En développement, la console passe par le mock Prism lancé par `npm run mock`.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ea/api-client': path.resolve(root, '../packages/api-client/src/index.ts'),
      '@ea/validation': path.resolve(root, '../packages/validation/src/index.ts'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4010',
        changeOrigin: true,
      },
    },
  },
})
