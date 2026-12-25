// Ejecutar sobre el snapshot validado por worker.refresh. El resto de las
// campañas y estudios se resuelve desde la misma versión que publica la web.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { positionals, values } = parseArgs({
  options: { editorial: { type: 'boolean' } },
  allowPositionals: true,
})
if (positionals.length !== 1)
  throw Error(
    'Uso: node scripts/export-database.mjs [--editorial] snapshot.json',
  )

const snapshot = JSON.parse(readFileSync(positionals[0], 'utf8'))
if (!snapshot.batches?.length) throw Error('Faltan las jornadas de la SMA')

async function exportData(vite) {
  const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
  const { parameter, unit } = await vite.ssrLoadModule('/src/explorer/model.ts')
  const studies = catalog(snapshot)
  for (const study of studies) {
    if (!study.points.length)
      throw Error('Estudio sin resultados · ' + study.id)
    for (const point of study.points) {
      const label = parameter(point.parameter)
      // El modelo devuelve la clave y una unidad por defecto si no la conoce.
      if (!label || label === point.parameter)
        throw Error('Parámetro desconocido · ' + point.parameter)
      if (
        !point.site ||
        !point.day ||
        !point.published ||
        !point.source ||
        !point.url
      )
        throw Error('Lectura sin trazabilidad · ' + study.id)
      point.parameterLabel = label
      point.unit = unit(point.parameter)
    }
  }
  if (!values.editorial) return { studies }
  const { events } = await vite.ssrLoadModule('/src/events.ts')
  const { newsRows } = await vite.ssrLoadModule('/src/reports.ts')
  const reports = newsRows('Todas')
  if (!events.length || !reports.length) throw Error('Faltan hitos o noticias')
  return { studies, events, reports }
}

// Sin puertos, lectura de archivos .env ni escrituras en la versión publicada.
const root = fileURLToPath(new URL('../', import.meta.url))
const cacheDir = mkdtempSync(join(tmpdir(), 'alerta-catalogo-'))
try {
  const vite = await createServer({
    root,
    cacheDir,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'silent',
    resolve: { alias: { '@': join(root, 'src') } },
    server: {
      host: '127.0.0.1',
      middlewareMode: true,
      hmr: false,
      ws: false,
      watch: null,
    },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const result = await exportData(vite)
    process.stdout.write(JSON.stringify(result) + '\n')
  } finally {
    await vite.close()
  }
} finally {
  rmSync(cacheDir, { recursive: true, force: true })
}
