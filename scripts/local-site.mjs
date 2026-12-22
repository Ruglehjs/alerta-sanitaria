// Sirve la misma edición estática para las pruebas y las capturas de documentación.
import { preview } from 'vite'

const server = await preview({
  configFile: false,
  build: { outDir: '.pages/site/dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
try {
  process.env.PREVIEW_URL = server.resolvedUrls.local[0]
  process.env.PAGES_TEST = '1'
  if (process.argv[2] === 'readme') await import('./readme.mjs')
  else await import('../tests/browser.mjs')
} finally {
  await server.close()
}
