import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'busqueda-local',
      configureServer(server) {
        server.middlewares.use(
          '/series/busqueda.json',
          async (_req, res, next) => {
            try {
              const { searchIndex } = await server.ssrLoadModule(
                '/src/search/build.tsx',
              )
              const data = await readFile('public/data/snapshot.json', 'utf8')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(searchIndex(JSON.parse(data))))
            } catch (error) {
              next(error)
            }
          },
        )
      },
    },
  ],
  build: { copyPublicDir: !isSsrBuild },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
