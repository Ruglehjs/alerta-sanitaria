import { strict as assert } from 'node:assert'
import test from 'node:test'
import { writeNetworkPages } from '../scripts/network-pages.mjs'
import {
  allTowns,
  buildIndex,
  checkIndex,
  checkPage,
  indexPath,
  latestPath,
  latestReadings,
  pagePath,
  pageSize,
} from '../src/networkPages.ts'
import document from '../public/data/potable.json' with { type: 'json' }
import report from '../public/data/resumen-potable.json' with { type: 'json' }

function generate(data = document) {
  const files = new Map()
  writeNetworkPages(data, (path, contents) => {
    assert.match(path, /^series\/red\/(?:[0-9a-f]{64}\/)?[a-z0-9-]+\.json$/)
    assert(!files.has(path), path)
    files.set(path, JSON.parse(contents))
  })
  return files
}

test('Cada página de la red contiene ocho filas como máximo y reproduce el orden de la planilla', () => {
  const files = generate()
  const index = checkIndex(files.get(indexPath))
  const { version } = index
  assert(!('readings' in index))
  assert.equal(pageSize, 8)
  const first = files.get(pagePath(version, allTowns, 'mn', 1))
  assert(Buffer.byteLength(JSON.stringify([index, first])) < 4096)
  const local = buildIndex(document)
  assert.deepEqual(index.stats, local.stats)
  let expectedFiles = 2
  for (const town of [allTowns, ...report.comunas]) {
    for (const metal of Object.keys(report.metales)) {
      const expected = document.readings.filter(
        (r) => (town === allTowns || r.town === town) && r.metal === metal,
      )
      const measured = expected.filter((r) => r.op === '=').map((r) => r.value)
      assert.deepEqual(index.stats[town][metal], {
        resultados: expected.length,
        conSignoMenor: expected.length - measured.length,
        maximoCuantificado: measured.length ? Math.max(...measured) : null,
      })
      const collected = []
      for (let page = 1; page <= Math.ceil(expected.length / 8); page++) {
        const current = files.get(pagePath(version, town, metal, page))
        checkPage(current, index, town, metal, page)
        assert(current.rows.length > 0 && current.rows.length <= 8)
        collected.push(...current.rows)
        expectedFiles++
      }
      assert.deepEqual(collected, expected)
    }
  }
  assert.equal(files.size, expectedFiles)
  assert.equal(index.stats.Vitacura.mn.maximoCuantificado, null)
})

test('Mi comuna recibe solo las últimas tomas de manganeso disponibles en cada comuna', () => {
  const last = generate().get(latestPath)
  const rows = latestReadings(last)
  assert.deepEqual(rows, last.readings)
  assert(rows.length < document.readings.length)
  for (const town of report.comunas) {
    const entries = document.readings.filter(
      (r) => r.metal === 'mn' && r.town === town,
    )
    const day = entries[0].date.slice(0, 10)
    assert.deepEqual(
      rows.filter((r) => r.town === town),
      entries.filter((r) => r.date.startsWith(day)),
    )
  }
})

test('Las páginas de una corrección, otra comuna u otro metal no se mezclan con la selección', () => {
  const files = generate()
  const index = files.get(indexPath)
  const path = pagePath(index.version, 'Vitacura', 'mn', 1)
  const current = files.get(path)
  const correction = structuredClone(document)
  const row = correction.readings.find((r) => r.row === current.rows[0].row)
  row.value /= 2
  const updated = generate(correction)
  const revision = updated.get(indexPath)
  assert.equal(revision.published, index.published)
  assert.notEqual(revision.version, index.version)
  assert(!updated.has(path))
  assert.throws(() => checkPage(current, revision, 'Vitacura', 'mn', 1))
  assert.throws(() => checkPage(current, index, 'Vitacura', 'mn', 2))
  assert.throws(() => checkPage(current, index, 'Vitacura', 'cu', 1))
  current.rows[0].town = 'Las Condes'
  assert.throws(() => checkPage(current, index, 'Vitacura', 'mn', 1))
})

test('Se detiene la generación si cambian la unidad, el resumen, la fila o los campos públicos', () => {
  for (const change of [
    (doc) => {
      doc.unit = 'g/L'
    },
    (doc) => {
      doc.readings.find((r) => r.op === '=').value = 1000
    },
    (doc) => {
      doc.readings[0].row = doc.readings[1].row
    },
    (doc) => {
      doc.readings[0].direccion = 'omitida'
    },
  ]) {
    const copy = structuredClone(document)
    change(copy)
    const paths = []
    assert.throws(
      () => writeNetworkPages(copy, (path) => paths.push(path)),
      /inconsistentes/,
    )
    assert.deepEqual(paths, [])
  }
})
