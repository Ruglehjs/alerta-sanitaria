// Sirve la misma edición estática para las pruebas y las capturas de documentación.
import { preview } from 'vite'
import { qaScope } from './qa-scope.mjs'
import { timelineAsset } from '../.pages/site/dist/_worker.js'

const server = await preview({
  configFile: false,
  plugins: [
    {
      name: 'cronologia-pages',
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const asset = timelineAsset(new URL(req.url, 'http://localhost'))
          if (asset) req.url = asset + '.html'
          next()
        })
      },
    },
  ],
  build: { outDir: '.pages/site/dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
try {
  process.env.PREVIEW_URL = server.resolvedUrls.local[0]
  process.env.PAGES_TEST = '1'
  if (process.argv[2] === 'readme') await import('./readme.mjs')
  else {
    const scope = await qaScope()
    console.log('Revisión de interfaz ·', scope)
    if (scope === 'completa') await import('../tests/browser.mjs')
    else {
      const { quickCheck } = await import('../tests/quick-browser.mjs')
      await quickCheck(process.env.PREVIEW_URL)
    }
  }
} finally {
  await server.close()
}
