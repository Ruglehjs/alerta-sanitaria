import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
const file = (name) => readFileSync('public/' + name, 'utf8')
const json = (name) => JSON.parse(file(name + '.json'))
const snap = json('data/snapshot')
test('Valid snapshot, revision and CSV from the same review', () => {
  const ajv = new Ajv({ strict: true })
  addFormats(ajv)
  const valid = ajv.compile(json('data/schema'))
  assert(valid(snap), JSON.stringify(valid.errors))
  assert(!valid({ ...snap, foo: 'X' }))
  assert.equal(
    json('data/revision').version,
    createHash('sha256').update(file('data/snapshot.json')).digest('hex'),
  )
  assert.equal(
    file('data/mediciones.csv').trim().split('\n').length,
    snap.batches.length * 35 + 1,
  )
})
test('Every station has one confirmed reading per parameter and day', () => {
  const ids = new Set()
  let previous = ''
  for (const b of snap.batches) {
    assert(previous < b.day && b.day <= b.published)
    previous = b.day
    assert.equal(new Set(b.samples.map((s) => s.station)).size, 5)
    for (const s of b.samples) {
      assert(!ids.has(s.sample))
      ids.add(s.sample)
      for (const r of Object.values(s.results)) {
        assert(r.ld <= r.lq)
        assert(r.op === '<' ? r.value === r.lq : r.value >= r.lq)
      }
    }
  }
})
test('The map covers all RM communes and the matching address indexes', () => {
  const { zones, dams } = json('geo/map')
  assert.equal(Object.keys(zones).length, 52)
  const areas = json('geo/water')
  for (const town of Object.values(zones)) {
    assert.equal(
      town.indexed,
      existsSync('public/geo/streets/' + town.code + '.json'),
    )
    assert(town.polygons.length > 0)
    assert(town.providers.every((c) => Object.hasOwn(areas, c)))
  }
  assert(
    dams.every(
      (d) => d.id && d.point.length === 2 && d.point.every(Number.isFinite),
    ),
  )
  assert.deepEqual(readdirSync('public/photos').sort(), [
    'bachelet.jpg',
    'boric.jpg',
    'kast.jpg',
    'lagos.jpg',
    'los-bronces.webp',
    'mapocho-680.webp',
    'mapocho.jpg',
    'mapocho.webp',
    'pinera.jpg',
    'san-francisco.jpg',
    'yerba-loca.jpg',
    'yerba-loca.webp',
  ])
})
test('Separate GORE data has no invented time or fraction', () => {
  const regional = json('data/gore')
  assert.equal(new URL(regional.source).hostname, 'www.gobiernosantiago.cl')
  assert.equal(regional.time, null)
  assert.equal(regional.fraction, null)
  assert.deepEqual(
    regional.points.map((p) => p.value),
    [18.772, 14.446],
  )
})
test('Separate archive preserves qualifiers, unit and individual rows and excludes daily coverage', () => {
  const names = readdirSync('public/data/archivo')
  assert.equal(names.length, 35)
  const seen = new Set()
  for (const name of names) {
    const a = JSON.parse(file('data/archivo/' + name))
    assert.equal(a.station + '-' + a.metal + '.json', name)
    assert.equal(a.document, '2071200009393')
    assert.equal(a.method, null)
    assert.equal(a.unit, 'mg/L')
    for (const r of a.readings) {
      assert(!seen.has(r.row))
      seen.add(r.row)
      assert(
        r.at.slice(0, 10) < snap.batches[0].day && r.at.startsWith('2026-'),
      )
      assert(
        ['017-01', '023-01'].includes(r.lab) &&
          ['<', '='].includes(r.op) &&
          r.value > 0,
      )
    }
  }
  assert.equal(seen.size, 2899)
})
test('SISS potable data is anonymized and separate from the river', () => {
  const file = json('data/potable')
  assert.deepEqual(Object.keys(file).sort(), [
    'method',
    'published',
    'readings',
    'sheet',
    'source',
    'timeZone',
    'unit',
  ])
  assert.equal(file.readings.length, 622)
  assert.equal(new Set(file.readings.map((r) => r.row)).size, 622)
  for (const r of file.readings) {
    assert.deepEqual(Object.keys(r).sort(), [
      'date',
      'metal',
      'op',
      'row',
      'town',
      'value',
    ])
    assert(['Las Condes', 'Lo Barnechea', 'Vitacura'].includes(r.town))
    assert(['<', '='].includes(r.op))
    assert.match(r.date, /^2026-(11|12)-\d{2}T\d{2}:\d{2}$/)
    assert(r.date < '2026-12-20' && r.value > 0)
  }
})
test('SISS summary matches Detalle, preserving censored results and the field-only cutoff', () => {
  const file = json('data/potable')
  const { metales, ...metadata } = json('data/resumen-potable')
  assert.deepEqual(metadata, {
    fuente: file.source,
    hoja: 'Detalle',
    publicacion: '2026-12-21',
    comunas: ['Las Condes', 'Lo Barnechea', 'Vitacura'],
    inicio: '2026-11-01',
    soloTerreno: '2026-12-20',
    resultados: 2063,
    muestras: 541,
    ultimoMuestreoMetales: '2026-12-19',
    unidad: 'mg/L',
  })
  assert.equal(file.published, metadata.publicacion)
  assert.equal(file.sheet, metadata.hoja)
  assert.equal(file.unit, metadata.unidad)
  assert.deepEqual(Object.keys(metales), ['mn', 'as', 'cu'])
  for (const [key, name, n, lt, max, ref] of [
    ['mn', 'Manganeso total', 233, 232, 0.078, 0.1],
    ['as', 'Arsénico total', 219, 4, 0.00752, 0.01],
    ['cu', 'Cobre total', 170, 2, 0.147, 2],
  ]) {
    assert.deepEqual(metales[key], {
      nombre: name,
      resultados: n,
      conSignoMenor: lt,
      maximoCuantificado: max,
      referencia: ref,
    })
    const rows = file.readings.filter((r) => r.metal === key)
    assert.equal(rows.length, n)
    assert.equal(rows.filter((r) => r.op === '<').length, lt)
    const days = rows.map((r) => r.date.slice(0, 10)).sort()
    assert.equal(days.at(0), metadata.inicio)
    assert.equal(days.at(-1), metadata.ultimoMuestreoMetales)
    assert.equal(
      Math.max(...rows.filter((r) => r.op === '=').map((r) => r.value)),
      max,
    )
  }
})
