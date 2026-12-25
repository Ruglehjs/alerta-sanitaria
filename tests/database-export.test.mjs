import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const script = fileURLToPath(
  new URL('../scripts/export-database.mjs', import.meta.url),
)
const dir = mkdtempSync(join(tmpdir(), 'prueba-catalogo-'))
after(() => rmSync(dir, { recursive: true, force: true }))

function run(data, ...args) {
  const path = join(dir, 'snapshot.json')
  writeFileSync(path, JSON.stringify(data))
  return spawnSync(process.execPath, [script, ...args, path], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
}

function exported(data, ...args) {
  const { stdout, stderr, status } = run(data, ...args)
  assert.equal(status, 0, stderr)
  const result = JSON.parse(stdout)
  assert.equal(stdout, JSON.stringify(result) + '\n')
  return result
}

test('El respaldo conserva cada lectura, hito y noticia del sitio', async () => {
  const vite = await testVite()
  const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
  const { unit, parameter } = await vite.ssrLoadModule('/src/explorer/model.ts')
  const { events } = await vite.ssrLoadModule('/src/events.ts')
  const { newsRows } = await vite.ssrLoadModule('/src/reports.ts')
  const result = exported(snapshot, '--editorial')
  assert.deepEqual(result.events, events)
  assert.deepEqual(result.reports, newsRows('Todas'))
  for (const study of result.studies) {
    for (const point of study.points) {
      assert.equal(point.unit, unit(point.parameter))
      assert.equal(point.parameterLabel, parameter(point.parameter))
      delete point.unit
      delete point.parameterLabel
    }
  }
  // Como en el JSON público, las propiedades opcionales ausentes se omiten.
  assert.deepEqual(
    result.studies,
    JSON.parse(JSON.stringify(catalog(snapshot))),
  )
})

test('La serie SMA se lee del corte solicitado, independiente del directorio actual', () => {
  const batch = snapshot.batches[0]
  const result = exported({ ...snapshot, batches: [batch] })
  assert.deepEqual(Object.keys(result), ['studies'])
  const { points } = result.studies.find((study) => study.id === 'sma')
  assert.equal(
    points.length,
    batch.samples.reduce((n, s) => n + Object.keys(s.results).length, 0),
  )
  assert(points.every((p) => p.day === batch.day))
  assert(
    points.some(
      (p) => p.raw.startsWith('<') && p.value === null && p.limit > 0,
    ),
  )
  const maxima = result.studies.find((study) => study.id === 'peak')
  assert(maxima.points.every((p) => p.time === ''))
})

test('Una serie vacía o sin fuente se rechaza sin emitir una copia parcial', () => {
  const batch = { ...snapshot.batches[0], published: '' }
  for (const batches of [[], [batch]]) {
    const { stdout, stderr, status } = run({ ...snapshot, batches })
    assert.equal(status, 1)
    assert.equal(stdout, '')
    assert.match(stderr, /Faltan las jornadas|Lectura sin trazabilidad/)
  }
})
