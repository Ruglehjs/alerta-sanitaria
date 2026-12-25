import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'
import { createServer } from 'vite'

// Cada archivo de pruebas puede iniciarse en paralelo y usar otro modo de
// Vite. Un caché compartido hacía que dos procesos intentaran reemplazarlo.
export async function testVite(mode) {
  const cacheDir = mkdtempSync(join(tmpdir(), 'alerta-prueba-'))
  let vite
  after(async () => {
    try {
      await vite?.close()
    } finally {
      rmSync(cacheDir, { recursive: true, force: true })
    }
  })
  vite = await createServer({
    mode,
    cacheDir,
    envFile: false,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  return vite
}
