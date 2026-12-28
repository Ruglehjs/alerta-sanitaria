import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
import {
  localQuestionEnv,
  localRequest,
  prepareLocalAI,
} from './scripts/ia-local'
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
        if (
          server.config.command === 'serve' &&
          !server.config.server.middlewareMode
        )
          void prepareLocalAI().catch(() => {})
        server.middlewares.use('/api/preguntar', async (req, res) => {
          if (!localRequest(req.socket.remoteAddress, req.headers.host)) {
            res.writeHead(403)
            res.end()
            return
          }
          try {
            const worker = await server.ssrLoadModule('/cloudflare/worker.mjs')
            const request = new Request(
              'http://' + req.headers.host + '/api/preguntar',
              {
                method: req.method,
                headers: new Headers(req.headers as Record<string, string>),
                ...(req.method === 'POST' && { body: req, duplex: 'half' }),
              } as RequestInit,
            )
            const response = await worker.default.fetch(
              request,
              await localQuestionEnv(),
            )
            res.writeHead(response.status, Object.fromEntries(response.headers))
            res.end(await response.text())
          } catch {
            res.writeHead(503)
            res.end()
          }
        })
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
