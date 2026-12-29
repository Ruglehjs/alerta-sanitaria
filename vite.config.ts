import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
// La copia opcional se prepara con python -m scripts.edicion_local.
// Una copia antigua nunca debe ocultar una revisión más reciente de Git.
function localEdition() {
  const folder = '.cache/edicion-local'
  const revision = (path: string) =>
    JSON.parse(readFileSync(join(path, 'revision.json'), 'utf8')).checkedAt
  if (
    existsSync(join(folder, 'revision.json')) &&
    Date.parse(revision(folder)) >= Date.parse(revision('public/data'))
  )
    return folder
}

export default defineConfig(({ isSsrBuild, mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'busqueda-local',
      configureServer(server) {
        // El histórico público se actualiza fuera de Git. Vite y Pages
        // aceptan el mismo corte verificado, también para buscar y descargar.
        const folder =
          process.env.ALERTA_DATA ||
          (server.config.mode === 'development' &&
          !server.config.server.middlewareMode
            ? localEdition()
            : undefined)
        if (folder) {
          server.config.logger.info('Mediciones y buscador · ' + folder)
          server.middlewares.use('/data', async (req, res, next) => {
            const file = req.url?.split('?')[0].slice(1)
            if (
              !file ||
              !['snapshot.json', 'revision.json', 'mediciones.csv'].includes(
                file,
              )
            )
              return next()
            try {
              const content = await readFile(join(folder, file))
              const type = file.endsWith('.csv')
                ? 'text/csv'
                : 'application/json'
              res.setHeader('Cache-Control', 'no-cache')
              res.setHeader('Content-Type', type + '; charset=utf-8')
              res.end(content)
            } catch (error) {
              next(error)
            }
          })
        }
        server.middlewares.use(
          '/series/busqueda.json',
          async (_req, res, next) => {
            try {
              const { searchIndex } = await server.ssrLoadModule(
                '/src/search/build.tsx',
              )
              const data = await readFile(
                join(folder || 'public/data', 'snapshot.json'),
                'utf8',
              )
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
  // Pages incorpora los archivos públicos una sola vez al armar la edición.
  build: { copyPublicDir: !isSsrBuild && mode !== 'pages' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
