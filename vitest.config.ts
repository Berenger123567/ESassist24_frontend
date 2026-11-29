import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ea/api-client': path.join(root, 'packages', 'api-client', 'src', 'index.ts'),
      '@ea/validation': path.join(root, 'packages', 'validation', 'src', 'index.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.join(root, 'vitest.setup.ts')],
    include: [
      'packages/**/*.test.ts',
      'web/src/**/*.test.{ts,tsx}',
      'admin/src/**/*.test.{ts,tsx}',
    ],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
})
