import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  build: { copyPublicDir: !isSsrBuild },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
