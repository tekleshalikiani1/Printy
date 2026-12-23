import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': dir('./src'), '@shared': dir('./shared') } },
  // @ts-expect-error vitest option (this file is not type-checked by tsc)
  test: { exclude: ['e2e/**', 'node_modules/**', 'dist*/**'] },
})
